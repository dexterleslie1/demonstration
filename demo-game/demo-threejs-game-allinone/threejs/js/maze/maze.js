export const LEVELS = [
  { cols: 5, rows: 5, bones: 3, name: "第 1 关" },
  { cols: 6, rows: 6, bones: 4, name: "第 2 关" },
  { cols: 7, rows: 7, bones: 5, name: "第 3 关" },
];

const DIRS = [
  { dc: 0, dr: -1, wall: "n", opposite: "s" },
  { dc: 1, dr: 0, wall: "e", opposite: "w" },
  { dc: 0, dr: 1, wall: "s", opposite: "n" },
  { dc: -1, dr: 0, wall: "w", opposite: "e" },
];

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function keyOf(col, row) {
  return col + "," + row;
}

export function createMaze(cols, rows, boneCount) {
  const cells = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push({ n: true, e: true, s: true, w: true, seen: false });
    }
    cells.push(row);
  }

  const stack = [{ c: 0, r: 0 }];
  cells[0][0].seen = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = [];
    for (let i = 0; i < DIRS.length; i++) {
      const dir = DIRS[i];
      const nc = current.c + dir.dc;
      const nr = current.r + dir.dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      if (!cells[nr][nc].seen) options.push(dir);
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(Math.random() * options.length)];
    const next = { c: current.c + dir.dc, r: current.r + dir.dr };
    cells[current.r][current.c][dir.wall] = false;
    cells[next.r][next.c][dir.opposite] = false;
    cells[next.r][next.c].seen = true;
    stack.push(next);
  }

  const start = { c: 0, r: 0 };
  const exit = { c: cols - 1, r: rows - 1 };
  const spots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((c === start.c && r === start.r) || (c === exit.c && r === exit.r)) continue;
      spots.push({ c: c, r: r });
    }
  }
  shuffle(spots);
  const bones = spots.slice(0, Math.min(boneCount, spots.length));

  return {
    cols: cols,
    rows: rows,
    cells: cells,
    start: start,
    exit: exit,
    bones: bones,
  };
}

export function canMove(maze, col, row, dc, dr) {
  const cell = maze.cells[row][col];
  if (dr === -1) return !cell.n;
  if (dc === 1) return !cell.e;
  if (dr === 1) return !cell.s;
  if (dc === -1) return !cell.w;
  return false;
}

export function sameCell(a, b) {
  return a.c === b.c && a.r === b.r;
}

export function boneKey(bone) {
  return keyOf(bone.c, bone.r);
}
