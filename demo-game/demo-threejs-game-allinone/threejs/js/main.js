import "./legacy-polyfill.js";
import { startFlightShooter } from "./flight-shooter/play.js";
import { LobbyScene } from "./lobby-scene.js";
import { startMaze } from "./maze/play.js";
import { startXiangqi } from "./xiangqi/play.js";

const lobbyView = document.getElementById("lobby-view");
const flightView = document.getElementById("flight-view");
const mazeView = document.getElementById("maze-view");
const xiangqiView = document.getElementById("xiangqi-view");
const enterFlightBtn = document.getElementById("enter-flight");
const enterMazeBtn = document.getElementById("enter-maze");
const enterXiangqiBtn = document.getElementById("enter-xiangqi");
const exitConfirm = document.getElementById("exit-confirm");
const exitCancelBtn = document.getElementById("exit-cancel-btn");
const exitOkBtn = document.getElementById("exit-ok-btn");

const loading = document.getElementById("loading");
const lobbyCanvas = document.getElementById("lobby-canvas");

let lobby = null;
let currentGame = null;
let lobbyRaf = 0;
let lobbyRunning = true;
let switching = false;

function remountCanvas(id) {
  const old = document.getElementById(id);
  const parent = old.parentNode;
  const display = parent.querySelector(".gl-display");
  if (display) display.remove();
  const canvas = document.createElement("canvas");
  canvas.id = id;
  old.replaceWith(canvas);
  return canvas;
}

function showView(view) {
  lobbyView.classList.toggle("hidden", view !== "lobby");
  flightView.classList.toggle("hidden", view !== "flight");
  mazeView.classList.toggle("hidden", view !== "maze");
  xiangqiView.classList.toggle("hidden", view !== "xiangqi");
}

function startLobbyLoop() {
  if (!lobby) return;
  lobbyRunning = true;
  lobby.resize();
  let last = performance.now();
  function frame(now) {
    if (!lobbyRunning) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    lobby.update(dt);
    lobby.render();
    lobbyRaf = requestAnimationFrame(frame);
  }
  lobbyRaf = requestAnimationFrame(frame);
}

function stopLobbyLoop() {
  lobbyRunning = false;
  if (lobbyRaf) cancelAnimationFrame(lobbyRaf);
  lobbyRaf = 0;
}

function isExitConfirmOpen() {
  return !exitConfirm.classList.contains("hidden");
}

function showExitConfirm() {
  exitConfirm.classList.remove("hidden");
  exitCancelBtn.focus();
}

function hideExitConfirm() {
  exitConfirm.classList.add("hidden");
}

function exitApp() {
  if (window.AndroidApp && typeof window.AndroidApp.exitApp === "function") {
    window.AndroidApp.exitApp();
    return;
  }
  hideExitConfirm();
}

function enterGame(kind) {
  if (switching || currentGame || isExitConfirmOpen()) return;
  switching = true;
  stopLobbyLoop();
  try {
    if (kind === "flight") {
      remountCanvas("flight-canvas");
      showView("flight");
      flightView.offsetWidth;
      currentGame = startFlightShooter({ onExit: exitToLobby });
    } else if (kind === "maze") {
      remountCanvas("maze-canvas");
      showView("maze");
      mazeView.offsetWidth;
      currentGame = startMaze({ onExit: exitToLobby });
    } else {
      remountCanvas("xiangqi-canvas");
      showView("xiangqi");
      xiangqiView.offsetWidth;
      currentGame = startXiangqi({ onExit: exitToLobby });
    }
  } catch (err) {
    currentGame = null;
    showView("lobby");
    startLobbyLoop();
    throw err;
  } finally {
    switching = false;
  }
}

function exitToLobby() {
  if (switching || !currentGame) return;
  switching = true;
  try {
    currentGame.dispose();
    currentGame = null;
    remountCanvas("flight-canvas");
    remountCanvas("maze-canvas");
    remountCanvas("xiangqi-canvas");
    showView("lobby");
    startLobbyLoop();
  } finally {
    switching = false;
  }
}

function handleTvBack() {
  if (switching) return true;
  if (currentGame) {
    exitToLobby();
    return true;
  }
  if (isExitConfirmOpen()) {
    hideExitConfirm();
    return true;
  }
  showExitConfirm();
  return true;
}

function onAppKeyDown(event) {
  const isBack =
    event.key === "GoBack" ||
    event.key === "BrowserBack" ||
    event.keyCode === 4 ||
    event.keyCode === 461;
  if (!isBack) return;
  if (handleTvBack()) event.preventDefault();
}

function startApp() {
  try {
    lobby = new LobbyScene(lobbyCanvas);
    enterFlightBtn.addEventListener("click", () => enterGame("flight"));
    enterMazeBtn.addEventListener("click", () => enterGame("maze"));
    enterXiangqiBtn.addEventListener("click", () => enterGame("xiangqi"));
    exitCancelBtn.addEventListener("click", hideExitConfirm);
    exitOkBtn.addEventListener("click", exitApp);
    window.addEventListener("keydown", onAppKeyDown);
    window.__handleTvBack = handleTvBack;
    showView("lobby");
    startLobbyLoop();
    loading.classList.add("hidden");
  } catch (err) {
    loading.textContent = "载入失败，请通过 Vite 开发服务器或构建后的页面打开。";
    console.error(err);
  }
}

function teardownApp() {
  stopLobbyLoop();
  window.removeEventListener("keydown", onAppKeyDown);
  exitCancelBtn.removeEventListener("click", hideExitConfirm);
  exitOkBtn.removeEventListener("click", exitApp);
  hideExitConfirm();
  if (window.__handleTvBack === handleTvBack) {
    window.__handleTvBack = null;
  }
  if (currentGame) {
    currentGame.dispose();
    currentGame = null;
  }
  if (lobby) {
    lobby.dispose();
    lobby = null;
  }
}

startApp();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    teardownApp();
  });
}
