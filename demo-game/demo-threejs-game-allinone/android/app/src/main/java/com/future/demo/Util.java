package com.future.demo;

import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class Util {

    /**
     * WebView 加载远程资源的 ip 地址
     */
    public final static String RemoteHost = "192.168.1.182";
    /**
     * WebView 加载远程资源的端口
     */
    public final static int RemotePort = 5500;

    /**
     * 初始化 WebView
     *
     * @param webView
     */
    public static void setupWebView(WebView webView,
                                    String url) {
        WebSettings webSettings = webView.getSettings();
        WebView.setWebContentsDebuggingEnabled(true);
        webSettings.setUseWideViewPort(true);
        webSettings.setLoadWithOverviewMode(true);
        webSettings.setJavaScriptEnabled(true);
        webSettings.setDomStorageEnabled(true);

        webView.setWebViewClient(new WebViewClient());
        webView.loadUrl(url);
    }
}
