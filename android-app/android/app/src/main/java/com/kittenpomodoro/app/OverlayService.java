package com.kittenpomodoro.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowMetrics;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Mèo đi ra ngoài app: dịch vụ chạy nền đếm chu kỳ làm / nghỉ (do app gửi sang).
 * Tới giờ nghỉ, mở một cửa sổ "hiển thị trên ứng dụng khác" CHỈ TO BẰNG VÙNG CÓ MÈO, độ đậm 100%.
 * WebView bên trong vẫn có kích thước cả màn hình và được dịch ngược lại, nên cửa sổ như một "ô nhìn" bám theo mèo;
 * phần còn lại của màn hình không có cửa sổ nào che nên app bên dưới dùng bình thường (Android 12+ chặn chạm
 * xuyên qua cửa sổ đậm hơn 80%, nên không thể dùng cửa sổ phủ kín). Nút 🐾 và menu là view native riêng.
 */
public class OverlayService extends Service {
    static final String CH = "kitten-break";
    static final int NID = 7;
    static final long EXIT_MS = 9000;

    private final Handler h = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private WebView web;
    private FrameLayout root;
    private WindowManager.LayoutParams rootLp;
    private Rect area = new Rect();
    private String lastSpec = "";
    private long breakAt, endAt, noCountAt = -1;
    private int workMin = 25, breakMin = 5;
    private String lastNote = "";

    private TextView fab;
    private WindowManager.LayoutParams fabLp;
    private LinearLayout menu;
    private WindowManager.LayoutParams menuLp;
    private TextView[] menuBtns;
    private boolean fabRight = true;
    private float fabY = 0.55f;
    private final Runnable dimFab = () -> { if (fab != null && menu == null) fab.setAlpha(0.55f); };
    private final Runnable closeMenu = this::hideMenu;
    private String curTool = "hand";
    private int curTreats = 3;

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
            noCountAt = in.getBooleanExtra("count", true) ? -1 : breakAt;
        }
        lastNote = "";
        Notification n = note("Đang đếm giờ làm việc");
        if (Build.VERSION.SDK_INT >= 34) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(NID, n);
        h.removeCallbacks(tick); h.post(tick);
        return START_REDELIVER_INTENT;
    }

    @Override public void onDestroy() { h.removeCallbacksAndMessages(null); hide(); super.onDestroy(); }

    // xoay màn hình: WebView đổi theo kích thước mới, trang tự tính lại tầng
    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (web == null) return;
        h.postDelayed(() -> {
            if (web == null) return;
            area = usable();
            web.setLayoutParams(new FrameLayout.LayoutParams(area.width(), area.height()));
            applyHits(lastSpec); placeFab(); if (menu != null) placeMenu();
        }, 120);
    }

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
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /** Vùng màn hình mèo được đi: trừ thanh trạng thái, thanh điều hướng, tai thỏ. */
    private Rect usable() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowMetrics m = wm.getCurrentWindowMetrics();
            Insets i = m.getWindowInsets().getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            Rect b = m.getBounds();
            return new Rect(b.left + i.left, b.top + i.top, b.right - i.right, b.bottom - i.bottom);
        }
        Point p = new Point(); wm.getDefaultDisplay().getRealSize(p);
        int st = barSize("status_bar_height"), nav = barSize("navigation_bar_height");
        return p.x > p.y ? new Rect(0, st, p.x - nav, p.y) : new Rect(0, st, p.x, p.y - nav);
    }
    private int barSize(String name) {
        int r = getResources().getIdentifier(name, "dimen", "android");
        return r > 0 ? getResources().getDimensionPixelSize(r) : 0;
    }

    private WindowManager.LayoutParams winLp(int w, int h) {
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(w, h, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
            PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        if (Build.VERSION.SDK_INT >= 30) { lp.setFitInsetsTypes(0); lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS; }
        else if (Build.VERSION.SDK_INT >= 28) lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        return lp;
    }

    private void show(long end) {
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) return;
        endAt = end; lastSpec = ""; area = usable();
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        // vẽ cả trang vào lớp riêng: cửa sổ chỉ là "ô nhìn", nếu không WebView sẽ bỏ vẽ phần nằm ngoài ô và mèo bị cắt / biến mất
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 23) s.setOffscreenPreRaster(true);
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
        root = new FrameLayout(this) {
            // dùng toạ độ tuyệt đối của ngón tay: cửa sổ có thể đang dời giữa lúc kéo
            @Override public boolean dispatchTouchEvent(MotionEvent ev) {
                if (web == null) return false;
                MotionEvent c = MotionEvent.obtain(ev); c.setLocation(ev.getRawX() - area.left, ev.getRawY() - area.top);
                boolean r = web.dispatchTouchEvent(c); c.recycle();
                return r;
            }
        };
        root.setClipChildren(true);
        root.addView(web, new FrameLayout.LayoutParams(area.width(), area.height()));
        rootLp = winLp(1, 1); rootLp.x = area.left; rootLp.y = area.top;
        wm.addView(root, rootLp);
        web.loadUrl("https://localhost/index.html?mode=overlay&until=" + end + "&at=" + breakAt + "&count=" + (breakAt == noCountAt ? 0 : 1));
        SharedPreferences p = getSharedPreferences("overlay", Context.MODE_PRIVATE);
        fabRight = p.getBoolean("right", true); fabY = p.getFloat("y", 0.55f);
        addFab();
    }

    private void hide() {
        hideMenu();
        if (fab != null) { try { wm.removeView(fab); } catch (Exception ignored) {} fab = null; }
        if (root != null) { try { wm.removeView(root); } catch (Exception ignored) {} root = null; }
        if (web != null) { web.destroy(); web = null; }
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

    /** Trang mèo báo vùng cửa sổ: "" (ẩn), "all" (cả màn hình: cần câu, đang xách mèo), hoặc "x,y,w,h" (px CSS). */
    class Bridge {
        @JavascriptInterface public void hits(String spec) { h.post(() -> applyHits(spec)); }
        @JavascriptInterface public void ui(String tool, int treats, String left) { h.post(() -> applyUi(tool, treats, left)); }
    }

    private void applyHits(String spec) {
        if (web == null || root == null) return;
        lastSpec = spec;
        int x = 0, y = 0, w = 1, ht = 1;
        if ("all".equals(spec)) { w = area.width(); ht = area.height(); }
        else if (!spec.isEmpty()) {
            String[] n = spec.split(",");
            float d = getResources().getDisplayMetrics().density;
            x = Math.max(0, Math.round(Float.parseFloat(n[0]) * d)); y = Math.max(0, Math.round(Float.parseFloat(n[1]) * d));
            w = Math.max(1, Math.min(area.width() - x, Math.round(Float.parseFloat(n[2]) * d)));
            ht = Math.max(1, Math.min(area.height() - y, Math.round(Float.parseFloat(n[3]) * d)));
        }
        rootLp.x = area.left + x; rootLp.y = area.top + y; rootLp.width = w; rootLp.height = ht;
        web.setTranslationX(-x); web.setTranslationY(-y);
        try { wm.updateViewLayout(root, rootLp); } catch (Exception ignored) {}
        web.invalidate();
    }

    // ---------- Nút 🐾 và menu (native, cửa sổ nhỏ riêng) ----------
    private GradientDrawable pill(int color, float radiusDp) {
        GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(radiusDp)); return g;
    }

    private void addFab() {
        fab = new TextView(this);
        fab.setGravity(Gravity.CENTER); fab.setTextColor(0xFF6A564E); fab.setTextSize(11); fab.setText("🐾");
        GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(0xF2FFFFFF); g.setStroke(dp(1), 0x22000000);
        fab.setBackground(g); fab.setAlpha(0.8f); fab.setContentDescription("Công cụ của mèo");
        fabLp = winLp(dp(56), dp(56));
        placeFabLp();
        wm.addView(fab, fabLp);
        fab.setOnTouchListener(new View.OnTouchListener() {
            float dx, dy, sx, sy; boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        sx = e.getRawX(); sy = e.getRawY(); dx = fabLp.x - sx; dy = fabLp.y - sy; moved = false; wakeFab(); return true;
                    case MotionEvent.ACTION_MOVE:
                        if (!moved && Math.hypot(e.getRawX() - sx, e.getRawY() - sy) > dp(6)) { moved = true; hideMenu(); }
                        if (moved) { fabLp.x = Math.round(e.getRawX() + dx); fabLp.y = Math.round(e.getRawY() + dy); wm.updateViewLayout(fab, fabLp); }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (moved) {
                            fabRight = e.getRawX() > area.centerX();
                            fabY = Math.max(0f, Math.min(1f, (e.getRawY() - area.top - dp(28)) / Math.max(1, area.height() - dp(56))));
                            getSharedPreferences("overlay", Context.MODE_PRIVATE).edit().putBoolean("right", fabRight).putFloat("y", fabY).apply();
                            placeFab();
                        } else if (menu != null) hideMenu(); else showMenu();
                        wakeFab(); return true;
                    default: return true;
                }
            }
        });
        wakeFab();
    }
    private void wakeFab() { if (fab == null) return; fab.setAlpha(1f); h.removeCallbacks(dimFab); h.postDelayed(dimFab, 3000); }
    private void placeFabLp() {
        int s = dp(56), m = dp(8);
        fabLp.x = fabRight ? area.right - s - m : area.left + m;
        fabLp.y = area.top + Math.round(fabY * Math.max(1, area.height() - s));
    }
    private void placeFab() {
        if (fab == null) return; placeFabLp();
        try { wm.updateViewLayout(fab, fabLp); } catch (Exception ignored) {}
        if (menu != null) placeMenu();
    }

    private void showMenu() {
        menu = new LinearLayout(this); menu.setOrientation(LinearLayout.HORIZONTAL); menu.setPadding(dp(6), dp(6), dp(6), dp(6));
        menu.setBackground(pill(0xF7FFFFFF, 30));
        String[][] items = {{"🖐", "Bàn tay"}, {"🪶", "Cần câu"}, {"🐟", "Thả bánh"}};
        menuBtns = new TextView[3];
        for (int i = 0; i < 3; i++) {
            final int k = i; TextView b = new TextView(this);
            b.setGravity(Gravity.CENTER); b.setTextColor(0xFF3B2F2F); b.setTextSize(11); b.setTag(items[i]);
            LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(dp(68), dp(60)); if (i > 0) l.leftMargin = dp(6);
            b.setOnClickListener(v -> {
                if (web != null) web.evaluateJavascript(k == 0 ? "K2.setTool('hand')" : k == 1 ? "K2.setTool('feather')" : "document.querySelector('#treatBtn').click()", null);
                h.removeCallbacks(closeMenu); h.postDelayed(closeMenu, 2500); wakeFab();
            });
            menu.addView(b, l); menuBtns[i] = b;
        }
        renderMenu();
        menuLp = winLp(dp(68) * 3 + dp(6) * 4, dp(72));
        placeMenuLp();
        wm.addView(menu, menuLp);
        h.removeCallbacks(closeMenu); h.postDelayed(closeMenu, 6000);
    }
    private void placeMenuLp() {
        int mw = menuLp.width, s = dp(56), gap = dp(8);
        menuLp.x = fabRight ? fabLp.x - mw - gap : fabLp.x + s + gap;
        menuLp.x = Math.max(area.left, Math.min(area.right - mw, menuLp.x));
        menuLp.y = Math.max(area.top, Math.min(area.bottom - menuLp.height, fabLp.y - dp(8)));
    }
    private void placeMenu() { placeMenuLp(); try { wm.updateViewLayout(menu, menuLp); } catch (Exception ignored) {} }
    private void hideMenu() {
        h.removeCallbacks(closeMenu);
        if (menu != null) { try { wm.removeView(menu); } catch (Exception ignored) {} menu = null; menuBtns = null; }
    }
    private void renderMenu() {
        if (menuBtns == null) return;
        for (int i = 0; i < 3; i++) {
            String[] it = (String[]) menuBtns[i].getTag();
            menuBtns[i].setText(it[0] + "\n" + it[1] + (i == 2 ? " " + curTreats : ""));
            boolean on = (i == 0 && "hand".equals(curTool)) || (i == 1 && "feather".equals(curTool));
            menuBtns[i].setBackground(pill(on ? 0xFFF4A9A0 : 0xFFF3E4DB, 20));
        }
    }
    private void applyUi(String tool, int treats, String left) {
        curTool = tool; curTreats = treats; renderMenu();
        if (fab == null) return;
        if (left.isEmpty()) { hideMenu(); fab.setVisibility(View.GONE); return; }
        fab.setVisibility(View.VISIBLE); fab.setText("🐾\n" + left);
    }
}
