package com.future.demo;

import android.net.Uri;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;
import org.mozilla.geckoview.AllowOrDeny;
import org.mozilla.geckoview.GeckoResult;
import org.mozilla.geckoview.GeckoRuntime;
import org.mozilla.geckoview.GeckoRuntimeSettings;
import org.mozilla.geckoview.GeckoSession;
import org.mozilla.geckoview.GeckoView;
import org.mozilla.geckoview.WebExtension;

public class Util {

    /**
     * GeckoView 加载远程资源的 ip 地址
     */
    public final static String RemoteHost = "192.168.1.x";
    /**
     * GeckoView 加载远程资源的端口
     */
    public final static int RemotePort = 44900;

    private static final String EXTENSION_LOCATION = "resource://android/assets/messaging/";
    private static final String NATIVE_APP = "browser";
    /**
     * 使用该地址时，加载内置扩展中的测试页面。扩展页面才能直接调用 native messaging。
     */
    public static final String EXTENSION_TEST_PAGE = "extension:js_test.html";

    /**
     * GeckoRuntime 每个进程只能创建一次
     */
    private static GeckoRuntime sRuntime;

    /**
     * 初始化 GeckoView，并加载指定页面
     *
     * @param activity  当前页面
     * @param geckoView GeckoView 控件
     * @param url       要加载的地址
     * @return 当前页面对应的 GeckoSession
     */
    public static GeckoSession setupGeckoView(AppCompatActivity activity,
                                              GeckoView geckoView,
                                              String url) {
        GeckoRuntime runtime = getRuntime(activity);
        GeckoSession session = new GeckoSession();

        // Workaround for Bug 1758212
        session.setContentDelegate(new GeckoSession.ContentDelegate() {
        });

        // URL 加载拦截，对应原 WebView 的 shouldOverrideUrlLoading
        session.setNavigationDelegate(new GeckoSession.NavigationDelegate() {
            @Override
            public GeckoResult<AllowOrDeny> onLoadRequest(GeckoSession session,
                                                          LoadRequest request) {
                Uri uri = Uri.parse(request.uri);
                if ("wx".equals(uri.getScheme()) && "myUrl".equals(uri.getAuthority())) {
                    String message = "URL 加载拦截：" + uri.getScheme() + "://" + uri.getAuthority();
                    String query = "";
                    for (String name : uri.getQueryParameterNames()) {
                        query += "&" + name + "=" + uri.getQueryParameter(name);
                    }
                    if (!query.isEmpty()) {
                        query = query.substring(1);
                        message += "?" + query;
                    }
                    Toast.makeText(activity, message, Toast.LENGTH_LONG).show();
                    return GeckoResult.fromValue(AllowOrDeny.DENY);
                }
                return GeckoResult.fromValue(AllowOrDeny.ALLOW);
            }
        });

        session.open(runtime);
        geckoView.setSession(session);
        // 电视没有触摸屏，遥控器按键要先落到 GeckoView 上
        geckoView.setFocusable(true);
        geckoView.setFocusableInTouchMode(true);
        geckoView.requestFocus();

        WebExtension.MessageDelegate messageDelegate = new WebExtension.MessageDelegate() {
            @Override
            public GeckoResult<Object> onMessage(String nativeApp,
                                                 Object message,
                                                 WebExtension.MessageSender sender) {
                if (message instanceof JSONObject) {
                    JSONObject json = (JSONObject) message;
                    if ("makeToast".equals(json.optString("method"))) {
                        new JsInterface(activity).makeToast(json.optString("message"));
                    }
                }
                return null;
            }
        };

        // 安装内置扩展，建立 JS 调用 Android 的桥梁后再加载页面
        runtime.getWebExtensionController()
                .installBuiltIn(EXTENSION_LOCATION)
                .accept(extension -> activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || !session.isOpen()) {
                        return;
                    }
                    // 扩展页面消息走 extension delegate，普通网页消息走 session delegate
                    extension.setMessageDelegate(messageDelegate, NATIVE_APP);
                    session.getWebExtensionController()
                            .setMessageDelegate(extension, messageDelegate, NATIVE_APP);
                    session.loadUri(resolveUrl(url, extension));
                }), e -> activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || !session.isOpen()) {
                        return;
                    }
                    // 扩展安装失败时仍然加载页面，保证网页可以显示
                    session.loadUri(url);
                }));

        return session;
    }

    private static String resolveUrl(String url, WebExtension extension) {
        if (EXTENSION_TEST_PAGE.equals(url) && extension.metaData != null
                && extension.metaData.baseUrl != null) {
            String baseUrl = extension.metaData.baseUrl;
            if (!baseUrl.endsWith("/")) {
                baseUrl += "/";
            }
            return baseUrl + "js_test.html";
        }
        return url;
    }

    private static GeckoRuntime getRuntime(AppCompatActivity activity) {
        if (sRuntime == null) {
            GeckoRuntimeSettings settings = new GeckoRuntimeSettings.Builder()
                    .javaScriptEnabled(true)
                    .remoteDebuggingEnabled(true)
                    .build();
            sRuntime = GeckoRuntime.create(activity.getApplicationContext(), settings);
        }
        return sRuntime;
    }
}
