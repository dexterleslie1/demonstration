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

  function updateCaptured() {
    capturedRedEl.textContent = capturedRed.length ? capturedRed.join(" ") : "无";
    capturedBlackEl.textContent = capturedBlack.length ? capturedBlack.join(" ") : "无";
  }

  function updateUi() {
    statusEl.textContent = statusText;
    undoBtn.disabled = board.history.length === 0 || aiThinking || busy;
    restartBtn.disabled = busy;
    updateCaptured();
  }

  function refreshView() {
    view.setHighlights({
      selected,
      legalTargets,
      lastMove,
      board,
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
    statusText = "红方行棋";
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
    refreshView();
  }

  function onKeyDown(event) {
    if (event.code === "Escape") onExit();
  }

  view.onCellClick(onCellClicked);
  restartBtn.addEventListener("click", restart);
  undoBtn.addEventListener("click", undo);
  exitBtn.addEventListener("click", onExit);
  window.addEventListener("keydown", onKeyDown);
  view.resize();
  view.rebuildPieces(board);
  refreshView();

  return {
    dispose() {
      disposed = true;
      if (thinkTimer) clearTimeout(thinkTimer);
      restartBtn.removeEventListener("click", restart);
      undoBtn.removeEventListener("click", undo);
      exitBtn.removeEventListener("click", onExit);
      window.removeEventListener("keydown", onKeyDown);
      view.dispose();
    },
  };
}
