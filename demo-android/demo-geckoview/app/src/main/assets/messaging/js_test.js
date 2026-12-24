document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("buttonJsCallAndroidApi").addEventListener("click", function () {
        // 扩展页面可以直接通过 native messaging 调用 Android
        browser.runtime.sendNativeMessage("browser", {
            method: "makeToast",
            message: "JS调用Android接口触发的Toast弹窗"
        });
    });

    document.getElementById("buttonOverrideUrlLoading").addEventListener("click", function () {
        document.location = "wx://myUrl?p1=v1&p2=v2";
    });
});
