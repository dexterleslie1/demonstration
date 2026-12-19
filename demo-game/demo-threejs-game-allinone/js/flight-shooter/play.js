import { PlaneGame } from "./game.js";
import { PlaneScene } from "./scene.js";

export function startFlightShooter({ onExit }) {
  const canvas = document.getElementById("flight-canvas");
  const scoreEl = document.getElementById("flight-score");
  const livesEl = document.getElementById("flight-lives");
  const waveEl = document.getElementById("flight-wave");
  const statusEl = document.getElementById("flight-status");
  const overlay = document.getElementById("flight-overlay");
  const overlayTitle = document.getElementById("flight-overlay-title");
  const overlayText = document.getElementById("flight-overlay-text");
  const startBtn = document.getElementById("flight-start-btn");
  const restartBtn = document.getElementById("flight-restart-btn");
  const exitBtn = document.getElementById("flight-exit-btn");

  const game = new PlaneGame();
  const view = new PlaneScene(canvas);
  const keys = new Set();
  let raf = 0;
  let running = true;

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

  function onKeyDown(event) {
    keys.add(event.code);
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === "Enter" && game.phase !== "playing") startGame();
    if (event.code === "Escape") onExit();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", restartGame);
  exitBtn.addEventListener("click", onExit);

  view.resize();
  let last = performance.now();
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    game.update(dt, readInput());
    view.sync(game, dt);
    view.render();
    refreshHud();
    raf = requestAnimationFrame(frame);
  }

  refreshHud();
  raf = requestAnimationFrame(frame);

  return {
    dispose() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      startBtn.removeEventListener("click", startGame);
      restartBtn.removeEventListener("click", restartGame);
      exitBtn.removeEventListener("click", onExit);
      view.dispose();
      keys.clear();
    },
  };
}
