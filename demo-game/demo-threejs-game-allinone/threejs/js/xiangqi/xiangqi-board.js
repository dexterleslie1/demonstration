/** 棋子编码：正数红方，负数黑方。1帅 2仕 3相 4马 5车 6炮 7兵 */
export const GENERAL = 1;
export const ADVISOR = 2;
export const ELEPHANT = 3;
export const HORSE = 4;
export const CHARIOT = 5;
export const CANNON = 6;
export const SOLDIER = 7;

export const RED = 1;
export const BLACK = -1;

export const PIECE_NAMES = {
  [GENERAL]: { [RED]: "帅", [BLACK]: "将" },
  [ADVISOR]: { [RED]: "仕", [BLACK]: "士" },
  [ELEPHANT]: { [RED]: "相", [BLACK]: "象" },
  [HORSE]: { [RED]: "马", [BLACK]: "馬" },
  [CHARIOT]: { [RED]: "车", [BLACK]: "車" },
  [CANNON]: { [RED]: "炮", [BLACK]: "砲" },
  [SOLDIER]: { [RED]: "兵", [BLACK]: "卒" },
};

export const PIECE_VALUE = {
  [GENERAL]: 10000,
  [ADVISOR]: 20,
  [ELEPHANT]: 20,
  [HORSE]: 45,
  [CANNON]: 45,
  [CHARIOT]: 90,
  [SOLDIER]: 10,
};

/**
 * 中国象棋局面：board[row][col]，row 0 为黑方底线，row 9 为红方底线。
 */
export class XiangqiBoard {
  constructor() {
    this.reset();
  }

  reset() {
    this.board = Array.from({ length: 10 }, () => Array(9).fill(0));
    this._setRow(0, [-CHARIOT, -HORSE, -ELEPHANT, -ADVISOR, -GENERAL, -ADVISOR, -ELEPHANT, -HORSE, -CHARIOT]);
    this.board[2][1] = -CANNON;
    this.board[2][7] = -CANNON;
    for (const c of [0, 2, 4, 6, 8]) this.board[3][c] = -SOLDIER;
    for (const c of [0, 2, 4, 6, 8]) this.board[6][c] = SOLDIER;
    this.board[7][1] = CANNON;
    this.board[7][7] = CANNON;
    this._setRow(9, [CHARIOT, HORSE, ELEPHANT, ADVISOR, GENERAL, ADVISOR, ELEPHANT, HORSE, CHARIOT]);
    this.sideToMove = RED;
    this.history = [];
  }

  _setRow(row, pieces) {
    for (let c = 0; c < 9; c++) this.board[row][c] = pieces[c];
  }

  clone() {
    const b = new XiangqiBoard();
    b.board = this.board.map((row) => row.slice());
    b.sideToMove = this.sideToMove;
    b.history = this.history.map((h) => ({ ...h }));
    return b;
  }

  pieceType(p) {
    return Math.abs(p);
  }

  pieceSide(p) {
    return p > 0 ? RED : BLACK;
  }

  pieceName(p) {
    if (p === 0) return "";
    return PIECE_NAMES[this.pieceType(p)][this.pieceSide(p)];
  }

  inBounds(row, col) {
    return row >= 0 && row < 10 && col >= 0 && col < 9;
  }

  inPalace(row, col, side) {
    if (col < 3 || col > 5) return false;
    if (side === RED) return row >= 7 && row <= 9;
    return row >= 0 && row <= 2;
  }

  /** 返回 { col, row }；未找到则 col/row 为 -1 */
  findGeneral(side) {
    const target = GENERAL * side;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        if (this.board[r][c] === target) return { col: c, row: r };
      }
    }
    return { col: -1, row: -1 };
  }

  pathClear(r1, c1, r2, c2) {
    if (r1 === r2) {
      const step = c2 > c1 ? 1 : -1;
      for (let c = c1 + step; c !== c2; c += step) {
        if (this.board[r1][c] !== 0) return false;
      }
      return true;
    }
    if (c1 === c2) {
      const step = r2 > r1 ? 1 : -1;
      for (let r = r1 + step; r !== r2; r += step) {
        if (this.board[r][c1] !== 0) return false;
      }
      return true;
    }
    return false;
  }

  countBetween(r1, c1, r2, c2) {
    let n = 0;
    if (r1 === r2) {
      const step = c2 > c1 ? 1 : -1;
      for (let c = c1 + step; c !== c2; c += step) {
        if (this.board[r1][c] !== 0) n += 1;
      }
    } else if (c1 === c2) {
      const step = r2 > r1 ? 1 : -1;
      for (let r = r1 + step; r !== r2; r += step) {
        if (this.board[r][c1] !== 0) n += 1;
      }
    }
    return n;
  }

  generalsFacing() {
    const redG = this.findGeneral(RED);
    const blackG = this.findGeneral(BLACK);
    if (redG.col < 0 || blackG.col < 0) return false;
    if (redG.col !== blackG.col) return false;
    return this.countBetween(redG.row, redG.col, blackG.row, blackG.col) === 0;
  }

  isInCheck(side) {
    const g = this.findGeneral(side);
    if (g.col < 0) return true;
    const enemy = -side;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = this.board[r][c];
        if (p !== 0 && this.pieceSide(p) === enemy && this._canAttack(r, c, g.row, g.col)) {
          return true;
        }
      }
    }
    return this.generalsFacing();
  }

  _canAttack(fr, fc, tr, tc) {
    const p = this.board[fr][fc];
    if (p === 0) return false;
    const t = this.pieceType(p);
    const side = this.pieceSide(p);
    const target = this.board[tr][tc];
    if (target !== 0 && this.pieceSide(target) === side) return false;
    const dr = tr - fr;
    const dc = tc - fc;
    switch (t) {
      case GENERAL:
        if (!this.inPalace(tr, tc, side)) return false;
        return Math.abs(dr) + Math.abs(dc) === 1;
      case ADVISOR:
        if (!this.inPalace(tr, tc, side)) return false;
        return Math.abs(dr) === 1 && Math.abs(dc) === 1;
      case ELEPHANT:
        if (Math.abs(dr) !== 2 || Math.abs(dc) !== 2) return false;
        if (this.board[fr + dr / 2][fc + dc / 2] !== 0) return false;
        if (side === RED && tr < 5) return false;
        if (side === BLACK && tr > 4) return false;
        return true;
      case HORSE: {
        if (!((Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2))) {
          return false;
        }
        let blockR = fr;
        let blockC = fc;
        if (Math.abs(dr) === 2) blockR = fr + Math.sign(dr);
        else blockC = fc + Math.sign(dc);
        return this.board[blockR][blockC] === 0;
      }
      case CHARIOT:
        if (dr !== 0 && dc !== 0) return false;
        return this.pathClear(fr, fc, tr, tc);
      case CANNON: {
        if (dr !== 0 && dc !== 0) return false;
        const between = this.countBetween(fr, fc, tr, tc);
        if (target === 0) return between === 0;
        return between === 1;
      }
      case SOLDIER:
        if (side === RED) {
          if (dr === -1 && dc === 0) return true;
          if (fr <= 4 && dr === 0 && Math.abs(dc) === 1) return true;
        } else {
          if (dr === 1 && dc === 0) return true;
          if (fr >= 5 && dr === 0 && Math.abs(dc) === 1) return true;
        }
        return false;
      default:
        return false;
    }
  }

  /** 伪合法着法：{ col, row }[]，不含走后被将军校验 */
  getPseudoMoves(row, col) {
    const moves = [];
    const p = this.board[row][col];
    if (p === 0) return moves;
    const t = this.pieceType(p);
    const side = this.pieceSide(p);

    const tryAdd = (nr, nc) => {
      if (!this.inBounds(nr, nc)) return;
      const tgt = this.board[nr][nc];
      if (tgt === 0 || this.pieceSide(tgt) !== side) moves.push({ col: nc, row: nr });
    };

    switch (t) {
      case GENERAL:
        for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const nr = row + dr;
          const nc = col + dc;
          if (this.inBounds(nr, nc) && this.inPalace(nr, nc, side)) tryAdd(nr, nc);
        }
        break;
      case ADVISOR:
        for (const [dc, dr] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          const nr = row + dr;
          const nc = col + dc;
          if (this.inBounds(nr, nc) && this.inPalace(nr, nc, side)) tryAdd(nr, nc);
        }
        break;
      case ELEPHANT:
        for (const [dc, dr] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) {
          const nr = row + dr;
          const nc = col + dc;
          if (!this.inBounds(nr, nc)) continue;
          if (side === RED && nr < 5) continue;
          if (side === BLACK && nr > 4) continue;
          if (this.board[row + dr / 2][col + dc / 2] !== 0) continue;
          tryAdd(nr, nc);
        }
        break;
      case HORSE:
        for (const [dc, dr] of [[-1, -2], [1, -2], [-1, 2], [1, 2], [-2, -1], [-2, 1], [2, -1], [2, 1]]) {
          let blockR = row;
          let blockC = col;
          if (Math.abs(dr) === 2) blockR = row + Math.sign(dr);
          else blockC = col + Math.sign(dc);
          if (!this.inBounds(blockR, blockC) || this.board[blockR][blockC] !== 0) continue;
          tryAdd(row + dr, col + dc);
        }
        break;
      case CHARIOT:
      case CANNON: {
        for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          let nr = row + dr;
          let nc = col + dc;
          let jumped = false;
          while (this.inBounds(nr, nc)) {
            const tgt = this.board[nr][nc];
            if (t === CHARIOT) {
              if (tgt === 0) moves.push({ col: nc, row: nr });
              else {
                if (this.pieceSide(tgt) !== side) moves.push({ col: nc, row: nr });
                break;
              }
            } else if (!jumped) {
              if (tgt === 0) moves.push({ col: nc, row: nr });
              else jumped = true;
            } else if (tgt !== 0) {
              if (this.pieceSide(tgt) !== side) moves.push({ col: nc, row: nr });
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
        break;
      }
      case SOLDIER: {
        const forward = side === RED ? -1 : 1;
        tryAdd(row + forward, col);
        const crossed = (side === RED && row <= 4) || (side === BLACK && row >= 5);
        if (crossed) {
          tryAdd(row, col - 1);
          tryAdd(row, col + 1);
        }
        break;
      }
      default:
        break;
    }
    return moves;
  }

  getLegalMoves(row, col) {
    const legal = [];
    const p = this.board[row][col];
    if (p === 0 || this.pieceSide(p) !== this.sideToMove) return legal;
    for (const m of this.getPseudoMoves(row, col)) {
      if (this._isLegalMove(row, col, m.row, m.col)) legal.push(m);
    }
    return legal;
  }

  _isLegalMove(fr, fc, tr, tc) {
    const moving = this.board[fr][fc];
    const captured = this.board[tr][tc];
    this.board[tr][tc] = moving;
    this.board[fr][fc] = 0;
    const ok = !this.isInCheck(this.pieceSide(moving));
    this.board[fr][fc] = moving;
    this.board[tr][tc] = captured;
    return ok;
  }

  getAllLegalMoves(side = 0) {
    const moves = [];
    const s = side !== 0 ? side : this.sideToMove;
    const saved = this.sideToMove;
    this.sideToMove = s;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = this.board[r][c];
        if (p !== 0 && this.pieceSide(p) === s) {
          for (const m of this.getLegalMoves(r, c)) {
            moves.push({ fr: r, fc: c, tr: m.row, tc: m.col });
          }
        }
      }
    }
    this.sideToMove = saved;
    return moves;
  }

  makeMove(fr, fc, tr, tc) {
    const moving = this.board[fr][fc];
    const captured = this.board[tr][tc];
    const record = { fr, fc, tr, tc, moving, captured, side: this.sideToMove };
    this.board[tr][tc] = moving;
    this.board[fr][fc] = 0;
    this.history.push(record);
    this.sideToMove = -this.sideToMove;
    return record;
  }

  undoMove() {
    if (this.history.length === 0) return false;
    const record = this.history.pop();
    this.board[record.fr][record.fc] = record.moving;
    this.board[record.tr][record.tc] = record.captured;
    this.sideToMove = record.side;
    return true;
  }

  evaluate() {
    let score = 0;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = this.board[r][c];
        if (p === 0) continue;
        let v = PIECE_VALUE[this.pieceType(p)];
        if (this.pieceType(p) === SOLDIER) {
          if (this.pieceSide(p) === RED && r <= 4) v += 8;
          else if (this.pieceSide(p) === BLACK && r >= 5) v += 8;
        }
        if ([HORSE, CANNON, CHARIOT].includes(this.pieceType(p))) {
          v += Math.max(0, 4 - Math.abs(c - 4));
        }
        score += v * this.pieceSide(p);
      }
    }
    if (this.isInCheck(RED)) score -= 15;
    if (this.isInCheck(BLACK)) score += 15;
    return score;
  }

  /** 0 进行中；RED 红胜；BLACK 黑胜 */
  gameResult() {
    const moves = this.getAllLegalMoves(this.sideToMove);
    if (moves.length === 0) return -this.sideToMove;
    if (this.findGeneral(RED).col < 0) return BLACK;
    if (this.findGeneral(BLACK).col < 0) return RED;
    return 0;
  }
}
