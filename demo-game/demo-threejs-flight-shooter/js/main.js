import { PlaneGame } from "./game.js";
import { PlaneScene } from "./scene.js";

const canvas = document.getElementById("game-canvas");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const waveEl = document.getElementById("wave");
const statusEl = document.getElementById("status");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startBtn = document.getElementById("start-btn");
const restartBtn = document.getElementById("restart-btn");

const game = new PlaneGame();
const view = new PlaneScene(canvas);
const keys = new Set();

function pressed(...codes) {
  return codes.some((code) => keys.has(code));
}

function readInput() {
  return {
    left: pressed("ArrowLeft", "KeyA"),
    right: pressed("ArrowRight", "KeyD"),
    up: pressed("ArrowUp", "KeyW"),
    down: pressed("ArrowDown", "KeyS"),
    fire: true,
  };
}

function refreshHud() {
  scoreEl.textContent = String(game.score);
  livesEl.textContent = String(game.lives);
  waveEl.textContent = String(game.wave);

  if (game.phase === "ready") {
    statusEl.textContent = "准备出击";
    overlay.classList.remove("hidden");
    overlayTitle.textContent = "飞机射击游戏";
    overlayText.textContent = "驾驶战机，击落来袭敌机。";
    startBtn.textContent = "开始游戏";
  } else if (game.phase === "playing") {
    statusEl.textContent = "作战中";
    overlay.classList.add("hidden");
  } else {
    statusEl.textContent = "任务失败";
    overlay.classList.remove("hidden");
    overlayTitle.textContent = "任务失败";
    overlayText.textContent = `本局得分 ${game.score}。再出击一次？`;
    startBtn.textContent = "再来一局";
  }
}

function startGame() {
  game.start();
  refreshHud();
}

function restartGame() {
  game.reset();
  refreshHud();
}

window.addEventListener("keydown", (event) => {
  keys.add(event.code);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === "Enter" && game.phase !== "playing") startGame();
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  game.update(dt, readInput());
  view.sync(game, dt);
  view.render();
  refreshHud();
  requestAnimationFrame(frame);
}

refreshHud();
requestAnimationFrame(frame);
