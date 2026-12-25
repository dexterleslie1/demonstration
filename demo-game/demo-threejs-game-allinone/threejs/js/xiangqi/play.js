import { XiangqiAI } from "./xiangqi-ai.js";
import { BLACK, RED, XiangqiBoard } from "./xiangqi-board.js";
import { XiangqiScene } from "./scene.js";

export function startXiangqi({ onExit }) {
  const canvas = document.getElementById("xiangqi-canvas");
  const statusEl = document.getElementById("xiangqi-status");
  const restartBtn = document.getElementById("xiangqi-restart-btn");
  const undoBtn = document.getElementById("xiangqi-undo-btn");
  const exitBtn = document.getElementById("xiangqi-exit-btn");
  const capturedRedEl = document.getElementById("xiangqi-captured-red");
  const capturedBlackEl = document.getElementById("xiangqi-captured-black");

  const board = new XiangqiBoard();
  const ai = new XiangqiAI();
  const view = new XiangqiScene(canvas);

  let selected = null;
  let legalTargets = [];
  let lastMove = null;
  let gameOver = false;
  let aiThinking = false;
  let busy = false;
  let capturedRed = [];
  let capturedBlack = [];
  let statusText = "红方行棋";
  let disposed = false;
  let thinkTimer = 0;
  let cursor = { row: 9, col: 4 };
  let focusArea = "board";
  let actionIndex = 0;
  const actionButtons = [restartBtn, undoBtn, exitBtn];

  function updateCaptured() {
    capturedRedEl.textContent = capturedRed.length ? capturedRed.join(" ") : "无";
    capturedBlackEl.textContent = capturedBlack.length ? capturedBlack.join(" ") : "无";
  }

  function enabledActionIndexes() {
    const indexes = [];
    for (let i = 0; i < actionButtons.length; i++) {
      if (!actionButtons[i].disabled) indexes.push(i);
    }
    return indexes;
  }

  function setActionTabIndex(enabled) {
    for (let i = 0; i < actionButtons.length; i++) {
      actionButtons[i].tabIndex = enabled && !actionButtons[i].disabled ? 0 : -1;
    }
  }

  function focusBoard() {
    focusArea = "board";
    setActionTabIndex(false);
    canvas.focus();
  }

  function focusAction(index) {
    const enabled = enabledActionIndexes();
    if (!enabled.length) {
      focusBoard();
      return;
    }
    let next = index;
    if (actionButtons[next].disabled) next = enabled[0];
    actionIndex = next;
    focusArea = "actions";
    setActionTabIndex(true);
    actionButtons[actionIndex].focus();
  }

  function updateUi() {
    statusEl.textContent = statusText;
    undoBtn.disabled = board.history.length === 0 || aiThinking || busy;
    restartBtn.disabled = busy;
    updateCaptured();
    if (focusArea === "actions") focusAction(actionIndex);
    else setActionTabIndex(false);
  }

  function refreshView() {
    view.setHighlights({
      selected,
      legalTargets,
      lastMove,
      board,
      cursor: focusArea === "board" ? cursor : null,
    });
    updateUi();
  }

  function clearSelection() {
    selected = null;
    legalTargets = [];
  }

  function selectPiece(row, col) {
    selected = { row, col };
    legalTargets = board.getLegalMoves(row, col);
    refreshView();
  }

  function onCellClicked(row, col) {
    if (disposed || gameOver || aiThinking || busy || view.animating) return;
    if (board.sideToMove !== RED) return;
    cursor = { row, col };
    focusBoard();
    const p = board.board[row][col];
    if (selected) {
      const hit = legalTargets.some((t) => t.row === row && t.col === col);
      if (hit) {
        doPlayerMove(selected.row, selected.col, row, col);
        return;
      }
      if (p !== 0 && board.pieceSide(p) === RED) {
        selectPiece(row, col);
      } else {
        clearSelection();
        refreshView();
      }
      return;
    }
    if (p !== 0 && board.pieceSide(p) === RED) selectPiece(row, col);
    else refreshView();
  }

  async function playMove(fr, fc, tr, tc) {
    const captured = board.board[tr][tc];
    busy = true;
    updateUi();
    await view.animateMove(fr, fc, tr, tc);
    if (disposed) return;
    const record = board.makeMove(fr, fc, tr, tc);
    lastMove = { fr, fc, tr, tc };
    if (captured !== 0) {
      const name = board.pieceName(captured);
      if (record.side === RED) capturedBlack.push(name);
      else capturedRed.push(name);
    }
    if (record.side === RED) cursor = { row: tr, col: tc };
    clearSelection();
    busy = false;
    await afterMove();
  }

  async function doPlayerMove(fr, fc, tr, tc) {
    await playMove(fr, fc, tr, tc);
  }

  async function afterMove() {
    if (disposed) return;
    const result = board.gameResult();
    if (result !== 0) {
      endGame(result);
      return;
    }
    if (board.isInCheck(board.sideToMove)) {
      statusText = board.sideToMove === BLACK ? "将军！黑方思考中…" : "将军！红方行棋";
    } else {
      statusText = board.sideToMove === BLACK ? "黑方思考中…" : "红方行棋";
    }
    refreshView();
    if (board.sideToMove === BLACK && !gameOver) {
      aiThinking = true;
      updateUi();
      await new Promise((resolve) => {
        thinkTimer = setTimeout(resolve, 80);
      });
      if (disposed) return;
      await aiMove();
    }
  }

  async function aiMove() {
    if (disposed || gameOver) {
      aiThinking = false;
      return;
    }
    const move = ai.chooseMove(board);
    aiThinking = false;
    if (!move) {
      endGame(RED);
      return;
    }
    await playMove(move.fr, move.fc, move.tr, move.tc);
  }

  function endGame(winner) {
    gameOver = true;
    aiThinking = false;
    busy = false;
    statusText = winner === RED ? "红方胜利！" : "黑方胜利！";
    refreshView();
  }

  function restart() {
    if (busy || disposed) return;
    board.reset();
    view.rebuildPieces(board);
    clearSelection();
    lastMove = null;
    capturedRed = [];
    capturedBlack = [];
    gameOver = false;
    aiThinking = false;
    cursor = { row: 9, col: 4 };
    statusText = "红方行棋";
    focusBoard();
    refreshView();
  }

  function undo() {
    if (disposed || aiThinking || busy || board.history.length === 0) return;
    let steps = 1;
    if (board.sideToMove === RED && board.history.length >= 2) steps = 2;
    if (board.sideToMove === BLACK) steps = 1;
    for (let i = 0; i < steps; i++) {
      if (board.history.length === 0) break;
      const rec = board.history[board.history.length - 1];
      board.undoMove();
      if (rec.captured !== 0) {
        if (rec.side === RED) capturedBlack.pop();
        else capturedRed.pop();
      }
    }
    gameOver = false;
    aiThinking = false;
    lastMove = null;
    if (board.history.length) {
      const h = board.history[board.history.length - 1];
      lastMove = { fr: h.fr, fc: h.fc, tr: h.tr, tc: h.tc };
    }
    clearSelection();
    view.rebuildPieces(board);
    statusText = "红方行棋";
    focusBoard();
    refreshView();
  }

  function keyCode(event) {
    return event.keyCode || event.which || 0;
  }

  function arrowDirection(event) {
    const key = event.key || "";
    const code = keyCode(event);
    if (key === "ArrowUp" || key === "Up" || code === 38) return "up";
    if (key === "ArrowDown" || key === "Down" || code === 40) return "down";
    if (key === "ArrowLeft" || key === "Left" || code === 37) return "left";
    if (key === "ArrowRight" || key === "Right" || code === 39) return "right";
    return "";
  }

  function isConfirmKey(event) {
    const key = event.key || "";
    const code = keyCode(event);
    return key === "Enter" || key === "NumpadEnter" || key === " " || key === "Select" || key === "Accept"
      || code === 13 || code === 23 || code === 66;
  }

  function moveBoardCursor(direction) {
    if (direction === "up") {
      if (cursor.row === 0) {
        focusAction(0);
        refreshView();
        return;
      }
      cursor.row -= 1;
    } else if (direction === "down") {
      if (cursor.row < 9) cursor.row += 1;
    } else if (direction === "left") {
      if (cursor.col > 0) cursor.col -= 1;
    } else if (direction === "right") {
      if (cursor.col < 8) cursor.col += 1;
    }
    refreshView();
  }

  function moveActionFocus(direction) {
    const enabled = enabledActionIndexes();
    if (!enabled.length) {
      focusBoard();
      refreshView();
      return;
    }
    if (direction === "down") {
      focusBoard();
      refreshView();
      return;
    }
    if (direction !== "left" && direction !== "right") return;
    let pos = enabled.indexOf(actionIndex);
    if (pos < 0) pos = 0;
    pos = direction === "right" ? (pos + 1) % enabled.length : (pos - 1 + enabled.length) % enabled.length;
    focusAction(enabled[pos]);
    refreshView();
  }

  function activateRemoteControl() {
    if (focusArea === "actions") {
      const button = actionButtons[actionIndex];
      if (button && !button.disabled) button.click();
      return;
    }
    onCellClicked(cursor.row, cursor.col);
  }

  function onKeyDown(event) {
    if (event.code === "Escape") {
      onExit();
      return;
    }
    const direction = arrowDirection(event);
    if (direction) {
      event.preventDefault();
      if (focusArea === "actions") moveActionFocus(direction);
      else moveBoardCursor(direction);
      return;
    }
    if (!isConfirmKey(event)) return;
    event.preventDefault();
    if (event.repeat) return;
    activateRemoteControl();
  }

  view.onCellClick(onCellClicked);
  restartBtn.addEventListener("click", restart);
  undoBtn.addEventListener("click", undo);
  exitBtn.addEventListener("click", onExit);
  window.addEventListener("keydown", onKeyDown);
  canvas.tabIndex = 0;
  view.resize();
  view.rebuildPieces(board);
  focusBoard();
  refreshView();

  return {
    dispose() {
      disposed = true;
      if (thinkTimer) clearTimeout(thinkTimer);
      restartBtn.removeEventListener("click", restart);
      undoBtn.removeEventListener("click", undo);
      exitBtn.removeEventListener("click", onExit);
      window.removeEventListener("keydown", onKeyDown);
      setActionTabIndex(true);
      view.dispose();
    },
  };
}
