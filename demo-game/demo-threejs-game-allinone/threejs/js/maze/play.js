import { LEVELS, boneKey, canMove, createMaze, sameCell } from "./maze.js";
import { MazeScene } from "./scene.js";

export function startMaze({ onExit }) {
  const canvas = document.getElementById("maze-canvas");
  const levelEl = document.getElementById("maze-level");
  const boneEl = document.getElementById("maze-bones");
  const statusEl = document.getElementById("maze-status");
  const restartBtn = document.getElementById("maze-restart-btn");
  const exitBtn = document.getElementById("maze-exit-btn");
  const overlay = document.getElementById("maze-overlay");
  const overlayTitle = document.getElementById("maze-overlay-title");
  const overlayText = document.getElementById("maze-overlay-text");
  const startBtn = document.getElementById("maze-start-btn");

  const view = new MazeScene(canvas);
  let levelIndex = 0;
  let maze = null;
  let player = { c: 0, r: 0 };
  let collected = {};
  let collectedCount = 0;
  let phase = "ready";
  let moving = null;
  let raf = 0;
  let running = true;
  let lastTime = 0;

  function remainingBones() {
    return maze.bones.length - collectedCount;
  }

  function refreshHud() {
    const level = LEVELS[levelIndex];
    levelEl.textContent = level.name;
    boneEl.textContent = collectedCount + "/" + maze.bones.length;
    if (phase === "ready") statusEl.textContent = "准备出发";
    else if (phase === "won") statusEl.textContent = "回到小窝啦";
    else if (phase === "clear") statusEl.textContent = "全部闯过";
    else if (remainingBones() === 0) statusEl.textContent = "骨头找齐了，快回小窝";
    else statusEl.textContent = "帮小狗找骨头";
  }

  function showOverlay(title, text, buttonText) {
    overlay.classList.remove("hidden");
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startBtn.textContent = buttonText;
    startBtn.focus();
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
    canvas.focus();
  }

  function loadLevel(index) {
    levelIndex = index;
    const level = LEVELS[levelIndex];
    maze = createMaze(level.cols, level.rows, level.bones);
    player = { c: maze.start.c, r: maze.start.r };
    collected = {};
    collectedCount = 0;
    moving = null;
    view.loadMaze(maze);
    refreshHud();
  }

  function beginLevel() {
    phase = "playing";
    hideOverlay();
    refreshHud();
  }

  function tryCollect() {
    const key = boneKey(player);
    if (collected[key]) return;
    for (let i = 0; i < maze.bones.length; i++) {
      if (sameCell(maze.bones[i], player)) {
        collected[key] = true;
        collectedCount += 1;
        view.removeBoneAt(player.c, player.r);
        if (remainingBones() === 0) view.setExitReady(true);
        refreshHud();
        return;
      }
    }
  }

  function tryExit() {
    if (!sameCell(player, maze.exit)) return false;
    if (remainingBones() > 0) {
      statusEl.textContent = "还有 " + remainingBones() + " 根骨头没找到";
      return true;
    }
    if (levelIndex >= LEVELS.length - 1) {
      phase = "clear";
      refreshHud();
      showOverlay("全部闯过啦", "小狗找到了所有骨头，也平安回到了小窝。", "再玩一次");
      return true;
    }
    phase = "won";
    refreshHud();
    showOverlay("这一关完成", "骨头都找到了，小狗回到了小窝。", "下一关");
    return true;
  }

  function finishMove() {
    player = { c: moving.tc, r: moving.tr };
    moving = null;
    view.placeDog(player.c, player.r, 0, 0);
    tryCollect();
    if (!tryExit() && phase === "playing") refreshHud();
  }

  function requestMove(dc, dr) {
    if (phase !== "playing" || moving) return;
    if (!canMove(maze, player.c, player.r, dc, dr)) return;
    const from = view.cellWorld(player.c, player.r);
    const to = view.cellWorld(player.c + dc, player.r + dr);
    moving = {
      tc: player.c + dc,
      tr: player.r + dr,
      dc: dc,
      dr: dr,
      t: 0,
      from: from,
      to: to,
    };
  }

  function directionFromEvent(event) {
    const key = event.key || "";
    const code = event.code || "";
    const keyCode = event.keyCode || event.which || 0;
    if (key === "ArrowUp" || key === "Up" || code === "KeyW" || keyCode === 38) return { dc: 0, dr: -1 };
    if (key === "ArrowDown" || key === "Down" || code === "KeyS" || keyCode === 40) return { dc: 0, dr: 1 };
    if (key === "ArrowLeft" || key === "Left" || code === "KeyA" || keyCode === 37) return { dc: -1, dr: 0 };
    if (key === "ArrowRight" || key === "Right" || code === "KeyD" || keyCode === 39) return { dc: 1, dr: 0 };
    return null;
  }

  function isConfirmKey(event) {
    const key = event.key || "";
    const code = event.keyCode || event.which || 0;
    return key === "Enter" || key === "NumpadEnter" || key === " " || key === "Select" || key === "Accept"
      || code === 13 || code === 23 || code === 66;
  }

  function onOverlayAction() {
    if (phase === "ready") {
      beginLevel();
      return;
    }
    if (phase === "won") {
      loadLevel(levelIndex + 1);
      beginLevel();
      return;
    }
    if (phase === "clear") {
      loadLevel(0);
      showOverlay("小狗迷宫", "帮小狗找齐骨头，再回到小窝。方向键就能走路。", "开始冒险");
      phase = "ready";
      refreshHud();
    }
  }

  function restartLevel() {
    loadLevel(levelIndex);
    phase = "playing";
    hideOverlay();
    refreshHud();
  }

  function onKeyDown(event) {
    if (event.code === "Escape") {
      onExit();
      return;
    }
    const dir = directionFromEvent(event);
    if (dir) {
      event.preventDefault();
      requestMove(dir.dc, dir.dr);
      return;
    }
    if (!isConfirmKey(event) || event.repeat) return;
    if (phase !== "playing") {
      event.preventDefault();
      onOverlayAction();
    }
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.033, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    if (moving) {
      moving.t += dt / 0.16;
      const t = Math.min(1, moving.t);
      const ease = 1 - (1 - t) * (1 - t);
      const x = moving.from.x + (moving.to.x - moving.from.x) * ease;
      const z = moving.from.z + (moving.to.z - moving.from.z) * ease;
      view.setDogWorld(x, z, moving.dc, moving.dr);
      if (t >= 1) finishMove();
    }
    view.update(dt);
    view.render();
    raf = requestAnimationFrame(frame);
  }

  startBtn.addEventListener("click", onOverlayAction);
  restartBtn.addEventListener("click", restartLevel);
  exitBtn.addEventListener("click", onExit);
  window.addEventListener("keydown", onKeyDown);
  canvas.tabIndex = 0;
  view.resize();
  loadLevel(0);
  phase = "ready";
  showOverlay("小狗迷宫", "帮小狗找齐骨头，再回到小窝。方向键就能走路。", "开始冒险");
  refreshHud();
  lastTime = performance.now();
  raf = requestAnimationFrame(frame);

  return {
    dispose() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      startBtn.removeEventListener("click", onOverlayAction);
      restartBtn.removeEventListener("click", restartLevel);
      exitBtn.removeEventListener("click", onExit);
      window.removeEventListener("keydown", onKeyDown);
      view.dispose();
    },
  };
}
