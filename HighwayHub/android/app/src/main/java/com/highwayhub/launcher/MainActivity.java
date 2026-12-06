package com.highwayhub.launcher;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.webkit.JavascriptInterface;
import android.graphics.Color;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private String pendingAuthLink;
    private boolean pageReady = false;
    private static final int FILE_CHOOSER_REQUEST = 7301;
    private ValueCallback<Uri[]> pendingFileChooser;

    public class HighwayHubBridge {
        @JavascriptInterface public String getAppVersion() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (Exception e) { return "0.0.0"; }
        }
        @JavascriptInterface public String getInstalledVersion(String packageName) {
            try { PackageInfo info=getPackageManager().getPackageInfo(packageName,0); return info.versionName==null?"":info.versionName; }
            catch (PackageManager.NameNotFoundException e) { return ""; }
        }
        @JavascriptInterface public String getInstalledVersionCode(String packageName) {
            try { PackageInfo info=getPackageManager().getPackageInfo(packageName,0); return Integer.toString(info.versionCode); }
            catch (PackageManager.NameNotFoundException e) { return "0"; }
        }
        @JavascriptInterface public void openUrl(String url) {
            try { Intent intent=new Intent(Intent.ACTION_VIEW, Uri.parse(url)); startActivity(intent); }
            catch (Exception ignored) { }
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(9,13,22));
        getWindow().setNavigationBarColor(Color.rgb(9,13,22));
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        web.addJavascriptInterface(new HighwayHubBridge(), "HighwayHubNative");
        web.setBackgroundColor(Color.rgb(9,13,22));
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageReady = true;
                deliverPendingAuthLink();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view,
                    ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (pendingFileChooser != null) pendingFileChooser.onReceiveValue(null);
                pendingFileChooser = filePathCallback;
                try {
                    Intent chooser = fileChooserParams.createIntent();
                    startActivityForResult(chooser, FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception error) {
                    pendingFileChooser = null;
                    filePathCallback.onReceiveValue(null);
                    return false;
                }
            }
        });
        setContentView(web);
        handleAuthIntent(getIntent());
        if (state == null) web.loadUrl("file:///android_asset/index.html");
        else web.restoreState(state);
    }

    private void handleAuthIntent(Intent intent) {
        if (intent != null && intent.getData() != null) {
            Uri data = intent.getData();
            if ("highwayhub".equals(data.getScheme()) && "auth".equals(data.getHost())) {
                pendingAuthLink = data.toString();
                deliverPendingAuthLink();
            }
        }
    }
    private void deliverPendingAuthLink() {
        if (web == null || !pageReady || pendingAuthLink == null) return;
        final String link = pendingAuthLink;
        pendingAuthLink = null;
        String encoded = JSONObject.quote(link);
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('highwayhub-auth-link',{detail:" + encoded + "}));", null);
    }
    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (pendingFileChooser != null) {
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
                pendingFileChooser.onReceiveValue(results);
                pendingFileChooser = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }
    @Override protected void onNewIntent(Intent intent) { super.onNewIntent(intent);setIntent(intent);handleAuthIntent(intent); }
    @Override protected void onSaveInstanceState(Bundle out) { if (web != null) web.saveState(out);super.onSaveInstanceState(out); }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack();else super.onBackPressed(); }
    @Override protected void onPause() { if (web != null) web.onPause();super.onPause(); }
    @Override protected void onResume() { super.onResume();if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (pendingFileChooser != null) { pendingFileChooser.onReceiveValue(null); pendingFileChooser=null; } if (web != null) { web.destroy();web=null; }super.onDestroy(); }
}
