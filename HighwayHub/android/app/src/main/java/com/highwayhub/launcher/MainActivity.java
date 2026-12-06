package com.highwayhub.launcher;

import android.app.Activity;
import android.app.DownloadManager;
import android.database.Cursor;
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
import android.os.Build;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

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
        @JavascriptInterface public String getAppVersionCode() {
            try { return Integer.toString(getPackageManager().getPackageInfo(getPackageName(), 0).versionCode); }
            catch (Exception e) { return "0"; }
        }
        @JavascriptInterface public String getUpdateManifest() {
            HttpURLConnection connection = null;
            try {
                URL url = new URL("https://gkqludtxqahnpmzhwfkn.supabase.co/storage/v1/object/public/game-downloads/updates.json?refresh=" + System.currentTimeMillis());
                connection = (HttpURLConnection) url.openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(15000);
                connection.setUseCaches(false);
                connection.setRequestProperty("Cache-Control", "no-cache");
                connection.setRequestProperty("Accept", "application/json");
                int status = connection.getResponseCode();
                if (status < 200 || status >= 300) {
                    return new JSONObject().put("_error", "Update service returned HTTP " + status).toString();
                }
                try (InputStream input = connection.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[8192];
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        output.write(buffer, 0, count);
                        if (output.size() > 2 * 1024 * 1024) throw new Exception("Update catalog is unexpectedly large.");
                    }
                    return output.toString("UTF-8");
                }
            } catch (Exception error) {
                try { return new JSONObject().put("_error", "Could not reach Highway Hub updates: " + (error.getMessage() == null ? "network error" : error.getMessage())).toString(); }
                catch (Exception ignored) { return "{\"_error\":\"Update check failed.\"}"; }
            } finally {
                if (connection != null) connection.disconnect();
            }
        }
        @JavascriptInterface public String getInstalledVersion(String packageName) {
            try { PackageInfo info=getPackageManager().getPackageInfo(packageName,0); return info.versionName==null?"":info.versionName; }
            catch (PackageManager.NameNotFoundException e) { return ""; }
        }
        @JavascriptInterface public String getInstalledVersionCode(String packageName) {
            try { PackageInfo info=getPackageManager().getPackageInfo(packageName,0); return Integer.toString(info.versionCode); }
            catch (PackageManager.NameNotFoundException e) { return "0"; }
        }
        @JavascriptInterface public String startApkDownload(String url, String title) {
            try {
                Uri uri = Uri.parse(url);
                if (!"https".equalsIgnoreCase(uri.getScheme()) ||
                    !"gkqludtxqahnpmzhwfkn.supabase.co".equalsIgnoreCase(uri.getHost())) {
                    return "ERROR:Only verified Highway Hub Supabase downloads are allowed.";
                }
                DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                if (manager == null) return "ERROR:Android Download Manager is unavailable.";
                DownloadManager.Request request = new DownloadManager.Request(uri);
                request.setTitle((title == null || title.trim().isEmpty() ? "Highway game" : title.trim()) + " APK");
                request.setDescription("Downloaded by Highway Hub. Tap the completed download to install.");
                request.setMimeType("application/vnd.android.package-archive");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setAllowedOverMetered(true);
                request.setAllowedOverRoaming(false);
                long id = manager.enqueue(request);
                return Long.toString(id);
            } catch (Exception error) {
                return "ERROR:" + (error.getMessage() == null ? "Could not queue APK download." : error.getMessage());
            }
        }
        @JavascriptInterface public String getDownloadStatus(String downloadId) {
            Cursor cursor = null;
            try {
                long id = Long.parseLong(downloadId);
                DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                if (manager == null) return new JSONObject().put("status", "failed").put("reason", "download_manager_unavailable").toString();
                cursor = manager.query(new DownloadManager.Query().setFilterById(id));
                if (cursor == null || !cursor.moveToFirst()) return new JSONObject().put("status", "failed").put("reason", "download_not_found").toString();
                int state = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long downloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                int reason = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
                String label = "pending";
                if (state == DownloadManager.STATUS_RUNNING) label = "running";
                else if (state == DownloadManager.STATUS_PAUSED) label = "paused";
                else if (state == DownloadManager.STATUS_SUCCESSFUL) label = "successful";
                else if (state == DownloadManager.STATUS_FAILED) label = "failed";
                JSONObject result = new JSONObject();
                result.put("status", label);
                result.put("downloaded", downloaded);
                result.put("total", total);
                result.put("reason", reason);
                return result.toString();
            } catch (Exception error) {
                try { return new JSONObject().put("status", "failed").put("reason", "status_unavailable").toString(); }
                catch (Exception ignored) { return "{}"; }
            } finally {
                if (cursor != null) cursor.close();
            }
        }
        @JavascriptInterface public String installDownloadedApk(String downloadId) {
            try {
                long id = Long.parseLong(downloadId);
                DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                if (manager == null) return "ERROR:Android Download Manager is unavailable.";
                Uri apkUri = manager.getUriForDownloadedFile(id);
                if (apkUri == null) return "ERROR:The APK download is not complete yet.";
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                    Intent settingsIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName()));
                    settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(settingsIntent);
                    return "permission_required";
                }
                Intent install = new Intent(Intent.ACTION_VIEW);
                install.setDataAndType(apkUri, "application/vnd.android.package-archive");
                install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(install);
                return "launched";
            } catch (Exception error) {
                return "ERROR:" + (error.getMessage() == null ? "Could not open Android's installer." : error.getMessage());
            }
        }
        @JavascriptInterface public void focusChatInput() {
            runOnUiThread(() -> {
                if (web == null) return;
                web.requestFocus(View.FOCUS_DOWN);
                InputMethodManager keyboard = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
                if (keyboard != null) keyboard.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT);
            });
        }
        @JavascriptInterface public void openDownloads() {
            try {
                Intent intent = new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS);
                startActivity(intent);
            } catch (Exception ignored) { }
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
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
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
