package com.future.demo;

import androidx.appcompat.app.AppCompatActivity;

import org.json.JSONObject;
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
    public final static String RemoteHost = "192.168.1.182";
    /**
     * GeckoView 加载远程资源的端口
     */
    public final static int RemotePort = 5500;

    private static final String EXTENSION_LOCATION = "resource://android/assets/messaging/";
    private static final String NATIVE_APP = "browser";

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

        session.setContentDelegate(new GeckoSession.ContentDelegate() {
        });

        session.open(runtime);
        geckoView.setSession(session);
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
                    String method = json.optString("method");
                    if ("exitApp".equals(method) || "unhandledBack".equals(method)) {
                        activity.runOnUiThread(() -> {
                            if (!activity.isFinishing()) {
                                activity.finish();
                            }
                        });
                    }
                }
                return null;
            }
        };

        runtime.getWebExtensionController()
                .installBuiltIn(EXTENSION_LOCATION)
                .accept(extension -> activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || !session.isOpen()) {
                        return;
                    }
                    extension.setMessageDelegate(messageDelegate, NATIVE_APP);
                    session.getWebExtensionController()
                            .setMessageDelegate(extension, messageDelegate, NATIVE_APP);
                    session.loadUri(url);
                }), e -> activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || !session.isOpen()) {
                        return;
                    }
                    session.loadUri(url);
                }));

        return session;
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
