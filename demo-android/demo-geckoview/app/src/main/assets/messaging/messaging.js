(function () {
    if (window.__androidBridgeInjected) {
        return;
    }
    window.__androidBridgeInjected = true;

    // 向页面上下文注入 AndroidBridge，保持与原 WebView 示例相同的调用方式
    var script = document.createElement("script");
    script.textContent = "(" + function () {
        window.AndroidBridge = {
            makeToast: function (message) {
                window.postMessage({
                    source: "AndroidBridge",
                    method: "makeToast",
                    message: String(message)
                }, "*");
                return "成功弹窗";
            }
        };
    }.toString() + ")();";
    (document.documentElement || document.head || document.body).appendChild(script);
    script.remove();

    window.addEventListener("message", function (event) {
        if (event.source !== window) {
            return;
        }
        var data = event.data;
        if (!data || data.source !== "AndroidBridge") {
            return;
        }
        browser.runtime.sendNativeMessage("browser", {
            method: data.method,
            message: data.message
        });
    });
})();
