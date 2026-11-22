package com.kittenpomodoro.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Cầu nối JS <-> lớp phủ mèo: quyền "hiển thị trên ứng dụng khác", hẹn giờ nghỉ, tắt. */
@CapacitorPlugin(name = "KittenOverlay")
public class KittenOverlayPlugin extends Plugin {
    @PluginMethod public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("canDraw", Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(getContext()));
        r.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(r);
    }

    @PluginMethod public void openAppSettings(PluginCall call) {     // trang app: có mục ⋮ "Cho phép cài đặt bị hạn chế"
        Context c = getContext();
        c.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        call.resolve();
    }

    @PluginMethod public void requestPermission(PluginCall call) {
        Context c = getContext();
        Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + c.getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        c.startActivity(i);
        call.resolve();
    }

    @PluginMethod public void schedule(PluginCall call) {
        Context c = getContext();
        Intent i = new Intent(c, OverlayService.class)
            .putExtra("breakAt", (long) (double) call.getDouble("breakAt", (double) System.currentTimeMillis()))
            .putExtra("workMin", call.getInt("workMin", 25))
            .putExtra("breakMin", call.getInt("breakMin", 5))
            .putExtra("count", call.getBoolean("count", true));      // false: giờ nghỉ thử / app đã tự tính phiên này
        ContextCompat.startForegroundService(c, i);
        call.resolve();
    }

    @PluginMethod public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), OverlayService.class));
        call.resolve();
    }

    @PluginMethod public void home(PluginCall call) {       // về màn hình chính để thấy mèo đi trên đó
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }
}
