
package com.highwaypursuit.game;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.Manifest;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.JavascriptInterface;

public class MainActivity extends Activity {
    private WebView web;
    private static final int GACHA_PERMISSION = 7314;
    private static final String PREFS = "hp_gacha_notifications";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new GachaBridge(), "HighwayPursuitNative");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        web.requestFocus();
    }

    public class GachaBridge {
        @JavascriptInterface public void requestGachaNotificationPermission() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, GACHA_PERMISSION);
            });
        }
        @JavascriptInterface public void scheduleGachaNotification(long whenMillis, String carName) {
            SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
            p.edit().putBoolean("enabled", true).putLong("when", whenMillis).putString("car", carName).apply();
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
                    GachaAlarmReceiver.schedule(MainActivity.this, whenMillis, carName);
                else requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, GACHA_PERMISSION);
            });
        }
        @JavascriptInterface public void cancelGachaNotification() {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean("enabled", false).apply();
            GachaAlarmReceiver.cancel(MainActivity.this);
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == GACHA_PERMISSION && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
            if (p.getBoolean("enabled", false)) GachaAlarmReceiver.schedule(this, p.getLong("when", 0), p.getString("car", "a new car"));
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override public void onBackPressed() {
        if (web != null) web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))", null);
    }
    @Override protected void onPause() {
        if (web != null) { web.evaluateJavascript("dispatchEvent(new Event('blur'))", null); web.onPause(); }
        super.onPause();
    }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
}
