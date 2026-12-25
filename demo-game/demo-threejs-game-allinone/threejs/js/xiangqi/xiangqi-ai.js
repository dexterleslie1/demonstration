import { BLACK, PIECE_VALUE, RED } from "./xiangqi-board.js";

const MAX_DEPTH = 2;

export class XiangqiAI {
  chooseMove(board) {
    const moves = board.getAllLegalMoves(board.sideToMove);
    if (moves.length === 0) return null;

    moves.sort((a, b) => this._captureValue(board, b) - this._captureValue(board, a));

    let bestMove = moves[0];
    const maximizing = board.sideToMove === RED;
    let bestScore = maximizing ? -999999 : 999999;
    let alpha = -999999;
    let beta = 999999;

    for (const m of moves) {
      board.makeMove(m.fr, m.fc, m.tr, m.tc);
      const score = this._minimax(board, MAX_DEPTH - 1, alpha, beta, !maximizing);
      board.undoMove();
      if (maximizing) {
        if (score > bestScore) {
          bestScore = score;
          bestMove = m;
        }
        alpha = Math.max(alpha, score);
      } else {
        if (score < bestScore) {
          bestScore = score;
          bestMove = m;
        }
        beta = Math.min(beta, score);
      }
    }
    return bestMove;
  }

  _captureValue(board, move) {
    const captured = board.board[move.tr][move.tc];
    if (captured === 0) return 0;
    return PIECE_VALUE[board.pieceType(captured)];
  }

  _minimax(board, depth, alpha, beta, maximizing) {
    const result = board.gameResult();
    if (result === RED) return 50000 + depth;
    if (result === BLACK) return -50000 - depth;
    if (depth <= 0) return board.evaluate();

    const moves = board.getAllLegalMoves(board.sideToMove);
    if (moves.length === 0) return maximizing ? -50000 - depth : 50000 + depth;

    moves.sort((a, b) => this._captureValue(board, b) - this._captureValue(board, a));

    if (maximizing) {
      let value = -999999;
      for (const m of moves) {
        board.makeMove(m.fr, m.fc, m.tr, m.tc);
        value = Math.max(value, this._minimax(board, depth - 1, alpha, beta, false));
        board.undoMove();
        alpha = Math.max(alpha, value);
        if (alpha >= beta) break;
      }
      return value;
    }

    let value = 999999;
    for (const m of moves) {
      board.makeMove(m.fr, m.fc, m.tr, m.tc);
      value = Math.min(value, this._minimax(board, depth - 1, alpha, beta, true));
      board.undoMove();
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return value;
  }
}
