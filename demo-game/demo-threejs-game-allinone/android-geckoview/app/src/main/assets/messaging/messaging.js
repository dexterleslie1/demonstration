(function () {
    if (window.__androidBridgeInjected) {
        return;
    }
    window.__androidBridgeInjected = true;

    var script = document.createElement("script");
    script.textContent = "(" + function () {
        function send(method, message) {
            window.postMessage({
                source: "AndroidBridge",
                method: method,
                message: message == null ? "" : String(message)
            }, "*");
        }

        window.AndroidBridge = {
            makeToast: function (message) {
                send("makeToast", message);
                return "成功弹窗";
            }
        };

        window.AndroidApp = {
            exitApp: function () {
                send("exitApp", "");
            }
        };

        window.__nativeBackRequest = function () {
            var handled = false;
            try {
                handled = !!(window.__handleTvBack && window.__handleTvBack());
            } catch (e) {
                handled = false;
            }
            if (!handled) {
                send("unhandledBack", "");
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
