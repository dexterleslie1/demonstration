import * as THREE from "three";

function needsLegacyCanvasDisplay() {
  const match = navigator.userAgent.match(/Chrome\/(\d+)/);
  return Boolean(match && Number(match[1]) <= 66);
}

function attachDisplayBlit(renderer) {
  const source = renderer.domElement;
  const parent = source.parentNode;
  const old = parent.querySelector(".gl-display");
  if (old) old.remove();

  const display = document.createElement("img");
  display.className = "gl-display";
  display.alt = "";
  parent.insertBefore(display, source.nextSibling);
  source.style.opacity = "0";
  source.style.position = "absolute";
  source.style.top = "0";
  source.style.right = "0";
  source.style.bottom = "0";
  source.style.left = "0";

  const rawRender = renderer.render.bind(renderer);
  renderer.render = function (scene, camera) {
    rawRender(scene, camera);
    display.src = source.toDataURL("image/jpeg", 0.72);
  };

  const rawDispose = renderer.dispose.bind(renderer);
  renderer.dispose = function () {
    display.remove();
    rawDispose();
  };
}

export function createRenderer(canvas) {
  // 这台 Android TV 模拟器的 WebGL2 会在创建上下文时崩溃，固定走 WebGL1。
  const attrs = {
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    failIfMajorPerformanceCaveat: false,
  };
  const context =
    canvas.getContext("webgl", attrs) ||
    canvas.getContext("experimental-webgl", attrs);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: context || undefined,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // WebGL 已经画进 canvas，但这台旧 WebView 合成不到屏幕上，改把帧转到图片显示。
  if (needsLegacyCanvasDisplay()) {
    attachDisplayBlit(renderer);
  }
  return renderer;
}
