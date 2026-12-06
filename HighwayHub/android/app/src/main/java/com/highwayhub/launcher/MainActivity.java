package com.highwayhub.launcher;

import android.app.Activity;
import android.app.DownloadManager;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.graphics.Color;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.database.Cursor;
import android.provider.Settings;
import android.os.Environment;
import java.io.InputStream;
import java.security.MessageDigest;
import java.net.URL;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private String pendingAuthLink;
    private boolean pageReady = false;
    private DownloadManager downloads;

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
        @JavascriptInterface public String downloadApk(String url, String title) {
            try {
                URL parsed = new URL(url);
                String host = parsed.getHost();
                if (!"https".equalsIgnoreCase(parsed.getProtocol()) ||
                    !(host.equals("gkqludtxqahnpmzhwfkn.supabase.co") || host.equals("github.com") || host.endsWith(".githubusercontent.com")))
                    return "";
                DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                request.setTitle(title == null ? "Highway Hub update" : title);
                request.setDescription("Downloading update package");
                request.setMimeType("application/vnd.android.package-archive");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setAllowedOverMetered(true);
                request.setAllowedOverRoaming(false);
                long id = downloads.enqueue(request);
                return Long.toString(id);
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public String getDownloadStatus(String id) {
            JSONObject result = new JSONObject();
            Cursor cursor = null;
            try {
                cursor = downloads.query(new DownloadManager.Query().setFilterById(Long.parseLong(id)));
                if (cursor != null && cursor.moveToFirst()) {
                    int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                    int soFar = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                    int total = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                    result.put("status", status == DownloadManager.STATUS_SUCCESSFUL ? "complete" :
                        status == DownloadManager.STATUS_FAILED ? "failed" :
                        status == DownloadManager.STATUS_PAUSED ? "paused" : "downloading");
                    result.put("progress", total > 0 ? Math.round(100f * soFar / total) : 0);
                    result.put("reason", cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)));
                } else result.put("status", "missing");
            } catch (Exception e) { try { result.put("status","error"); result.put("message",e.getMessage()); } catch(Exception ignored){} }
            finally { if (cursor != null) cursor.close(); }
            return result.toString();
        }
        @JavascriptInterface public boolean installDownloaded(String id, String expectedSha256) {
            try {
                long downloadId = Long.parseLong(id);
                Uri apk = downloads.getUriForDownloadedFile(downloadId);
                if (apk == null) return false;
                if (expectedSha256 != null && !expectedSha256.trim().isEmpty()) {
                    MessageDigest digest = MessageDigest.getInstance("SHA-256");
                    try (InputStream input = getContentResolver().openInputStream(apk)) {
                        if (input == null) return false;
                        byte[] buffer = new byte[8192]; int count;
                        while ((count = input.read(buffer)) > 0) digest.update(buffer, 0, count);
                    }
                    StringBuilder hex = new StringBuilder();
                    for (byte b : digest.digest()) hex.append(String.format("%02x", b & 0xff));
                    if (!hex.toString().equalsIgnoreCase(expectedSha256.trim())) return false;
                }
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(apk, "application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(intent);
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void openUrl(String url) {
            try { Intent intent=new Intent(Intent.ACTION_VIEW, Uri.parse(url)); startActivity(intent); }
            catch (Exception ignored) { }
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        downloads = (DownloadManager)getSystemService(DOWNLOAD_SERVICE);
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
        web.setWebChromeClient(new WebChromeClient());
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
    @Override protected void onNewIntent(Intent intent) { super.onNewIntent(intent);setIntent(intent);handleAuthIntent(intent); }
    @Override protected void onSaveInstanceState(Bundle out) { if (web != null) web.saveState(out);super.onSaveInstanceState(out); }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack();else super.onBackPressed(); }
    @Override protected void onPause() { if (web != null) web.onPause();super.onPause(); }
    @Override protected void onResume() { super.onResume();if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy();web=null; }super.onDestroy(); }
}
