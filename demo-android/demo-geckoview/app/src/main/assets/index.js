// 等待 document 准备就绪后写入页面内容，不依赖远程 jQuery
document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("displayDiv").innerHTML = "从本地或者远程加载 html 和 js 资源";
});
