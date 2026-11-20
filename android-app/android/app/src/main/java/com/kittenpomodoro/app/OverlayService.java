package com.kittenpomodoro.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Mèo đi ra ngoài app: dịch vụ chạy nền đếm chu kỳ làm / nghỉ (do app gửi sang).
 * Tới giờ nghỉ, mở một cửa sổ "hiển thị trên ứng dụng khác" phủ màn hình, trong suốt, chạm xuyên qua,
 * chứa WebView chạy engine mèo (index.html?mode=overlay). Chỗ có mèo / nút 🐾 được phủ thêm cửa sổ nhỏ
 * vô hình nhận chạm rồi chuyển vào WebView. Hết giờ nghỉ, mèo đi ra rồi cửa sổ được gỡ.
 */
public class OverlayService extends Service {
    static final String CH = "kitten-break";
    static final int NID = 7;
    static final long EXIT_MS = 9000;

    private final Handler h = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private WebView web;
    private WindowManager.LayoutParams webLp;
    private final List<View> hits = new ArrayList<>();
    private long breakAt, endAt;
    private int workMin = 25, breakMin = 5;
    private boolean grabAll;
    private String lastNote = "";

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CH, "Giờ nghỉ với mèo", NotificationManager.IMPORTANCE_LOW);
            getSystemService(NotificationManager.class).createNotificationChannel(c);
        }
    }

    @Override public int onStartCommand(Intent in, int flags, int id) {
        if (in != null && "stop".equals(in.getAction())) { stopSelf(); return START_NOT_STICKY; }
        if (in != null) {
            breakAt = in.getLongExtra("breakAt", System.currentTimeMillis());
            workMin = Math.max(1, in.getIntExtra("workMin", 25));
            breakMin = Math.max(1, in.getIntExtra("breakMin", 5));
        }
        lastNote = "";
        Notification n = note("Đang đếm giờ làm việc");
        if (Build.VERSION.SDK_INT >= 34) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(NID, n);
        h.removeCallbacks(tick); h.post(tick);
        return START_REDELIVER_INTENT;
    }

    @Override public void onDestroy() { h.removeCallbacksAndMessages(null); hide(); super.onDestroy(); }

    // kiểm tra theo đồng hồ thật mỗi giây (Handler.postDelayed bị chậm khi máy ngủ)
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            long now = System.currentTimeMillis(), cycle = (workMin + breakMin) * 60000L, len = breakMin * 60000L;
            while (breakAt + len + EXIT_MS <= now) breakAt += cycle;
            long end = breakAt + len;
            boolean inBreak = now >= breakAt && now < end;
            if (inBreak && web == null) show(end);
            if (web != null && now >= endAt + EXIT_MS) hide();          // chờ EXIT_MS cho mèo đi ra rồi mới gỡ
            String t = new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(inBreak ? end : breakAt));
            updateNote(inBreak ? "Mèo đang chơi, tới " + t : "Mèo tới lúc " + t);
            h.postDelayed(this, 1000);
        }
    };

    private Notification note(String text) {
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, OverlayService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        return b.setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Kitten Pomodoro").setContentText(text)
            .setContentIntent(pi).setOngoing(true).addAction(0, "Tắt mèo", stop).build();
    }
    private void updateNote(String t) {
        if (t.equals(lastNote)) return; lastNote = t;
        getSystemService(NotificationManager.class).notify(NID, note(t));
    }

    private int overlayType() { return Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE; }

    private void show(long end) {
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) return;
        endAt = end;
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "kittenAndroid");
        web.setWebViewClient(new WebViewClient() {
            // phục vụ trang + clip từ assets/public (cùng gốc https://localhost với app => dùng chung độ thân thiết)
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!"localhost".equals(r.getUrl().getHost())) return null;
                String p = r.getUrl().getPath(); if (p == null || p.equals("/")) p = "/index.html";
                try {
                    InputStream is = getAssets().open("public" + p);
                    WebResourceResponse res = new WebResourceResponse(mime(p), null, is);
                    java.util.Map<String, String> hd = new java.util.HashMap<>(); hd.put("Access-Control-Allow-Origin", "*"); res.setResponseHeaders(hd);
                    return res;
                } catch (Exception e) { return new WebResourceResponse("text/plain", null, 404, "Not Found", null, null); }
            }
        });
        int flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED;
        webLp = new WindowManager.LayoutParams(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, overlayType(), flags, PixelFormat.TRANSLUCENT);
        webLp.gravity = Gravity.TOP | Gravity.START;
        // Android 12+: chạm chỉ xuyên qua cửa sổ của app khác khi cửa sổ đó có alpha <= 0.8
        if (Build.VERSION.SDK_INT >= 31) webLp.alpha = 0.8f;
        if (Build.VERSION.SDK_INT >= 28) webLp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        grabAll = false;
        wm.addView(web, webLp);
        web.loadUrl("https://localhost/index.html?mode=overlay&until=" + end);
    }

    private void hide() {
        for (View v : hits) try { wm.removeView(v); } catch (Exception ignored) {}
        hits.clear();
        if (web != null) { try { wm.removeView(web); } catch (Exception ignored) {} web.destroy(); web = null; }
    }

    private static String mime(String p) {
        String e = p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (e) {
            case "html": return "text/html"; case "js": return "text/javascript"; case "json": return "application/json";
            case "webm": return "video/webm"; case "webp": return "image/webp"; case "mp3": return "audio/mpeg";
            case "svg": return "image/svg+xml"; case "png": return "image/png"; case "css": return "text/css";
            default: return "application/octet-stream";
        }
    }

    /** Trang mèo báo vùng cần nhận chạm: "" (không), "all" (cả màn hình: cần câu, đang xách mèo), hoặc "x,y,w,h;x,y,w,h" (px CSS). */
    class Bridge {
        @JavascriptInterface public void hits(String spec) { h.post(() -> applyHits(spec)); }
    }

    private void applyHits(String spec) {
        if (web == null) return;
        boolean all = "all".equals(spec);
        if (all != grabAll) {
            grabAll = all;
            if (all) webLp.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE; else webLp.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            try { wm.updateViewLayout(web, webLp); } catch (Exception ignored) {}
        }
        String[] parts = all || spec.isEmpty() ? new String[0] : spec.split(";");
        float d = getResources().getDisplayMetrics().density;
        int[] o = new int[2]; web.getLocationOnScreen(o);
        while (hits.size() < parts.length) {
            View v = new View(this);
            v.setOnTouchListener(this::forward);
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(1, 1, overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START;
            if (Build.VERSION.SDK_INT >= 28) lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            wm.addView(v, lp); hits.add(v);
        }
        for (int i = 0; i < hits.size(); i++) {
            View v = hits.get(i);
            WindowManager.LayoutParams lp = (WindowManager.LayoutParams) v.getLayoutParams();
            if (i < parts.length) {
                String[] n = parts[i].split(",");
                lp.x = o[0] + Math.round(Float.parseFloat(n[0]) * d); lp.y = o[1] + Math.round(Float.parseFloat(n[1]) * d);
                lp.width = Math.max(1, Math.round(Float.parseFloat(n[2]) * d)); lp.height = Math.max(1, Math.round(Float.parseFloat(n[3]) * d));
                v.setVisibility(View.VISIBLE);
            } else { lp.width = 1; lp.height = 1; v.setVisibility(View.GONE); }
            try { wm.updateViewLayout(v, lp); } catch (Exception ignored) {}
        }
    }

    // chạm vào cửa sổ nhỏ trên mèo => chuyển sang WebView (đổi toạ độ)
    private boolean forward(View v, MotionEvent ev) {
        if (web == null) return false;
        // dùng toạ độ tuyệt đối của ngón tay: vị trí cửa sổ nhỏ có thể vừa đổi mà View chưa cập nhật
        int[] b = new int[2]; web.getLocationOnScreen(b);
        MotionEvent c = MotionEvent.obtain(ev); c.offsetLocation(ev.getRawX() - ev.getX() - b[0], ev.getRawY() - ev.getY() - b[1]);
        web.dispatchTouchEvent(c); c.recycle();
        return true;
    }
}
