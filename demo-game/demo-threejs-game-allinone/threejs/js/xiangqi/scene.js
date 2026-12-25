import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createRenderer } from "../create-renderer.js";
import { BLACK, RED } from "./xiangqi-board.js";

export const CELL = 1;
export const PIECE_RADIUS = 0.38;
export const PIECE_HEIGHT = 0.22;
const BOARD_MARGIN = 0.7;
const BOARD_W = 8 * CELL + BOARD_MARGIN * 2;
const BOARD_D = 9 * CELL + BOARD_MARGIN * 2;
const BOARD_TOP = 0.16;

export function boardToWorld(col, row) {
  // 红方底线 row=9 靠近相机（+Z），黑方底线 row=0 在远处（-Z）
  return new THREE.Vector3((col - 4) * CELL, BOARD_TOP, (row - 4.5) * CELL);
}

function makeWoodTexture(base, grain) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = `rgba(${grain}, ${0.04 + Math.random() * 0.08})`;
    ctx.fillRect(x, y, 1 + Math.random() * 18, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function drawBoardTexture() {
  const scale = 100;
  const margin = BOARD_MARGIN * scale;
  const cell = CELL * scale;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(BOARD_W * scale);
  canvas.height = Math.round(BOARD_D * scale);
  const ctx = canvas.getContext("2d");

  const wood = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  wood.addColorStop(0, "#d8b27a");
  wood.addColorStop(0.5, "#c9a066");
  wood.addColorStop(1, "#d4ad74");
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(90, 50, 20, ${0.03 + Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 12 + Math.random() * 30, 1);
  }

  ctx.strokeStyle = "#6a3d1c";
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

  const toPx = (col, row) => ({
    x: margin + col * cell,
    // 贴图上方对应近端（+Z / 红方），因此 row 0 画在画布下方
    y: canvas.height - (margin + row * cell),
  });

  ctx.strokeStyle = "#3d2414";
  ctx.lineWidth = 3;
  ctx.lineCap = "square";

  for (let r = 0; r < 10; r++) {
    const a = toPx(0, r);
    const b = toPx(8, r);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (let c = 0; c < 9; c++) {
    const top = toPx(c, 0);
    const midTop = toPx(c, 4);
    const midBot = toPx(c, 5);
    const bot = toPx(c, 9);
    ctx.beginPath();
    if (c === 0 || c === 8) {
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);
    } else {
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(midTop.x, midTop.y);
      ctx.moveTo(midBot.x, midBot.y);
      ctx.lineTo(bot.x, bot.y);
    }
    ctx.stroke();
  }

  const palace = (col, row) => {
    const a = toPx(col, row);
    const b = toPx(col + 2, row + 2);
    const c = toPx(col + 2, row);
    const d = toPx(col, row + 2);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();
  };
  palace(3, 0);
  palace(3, 7);

  ctx.fillStyle = "rgba(70, 38, 16, 0.72)";
  ctx.font = "700 42px 'Microsoft YaHei', 'SimHei', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const riverY = (toPx(0, 4).y + toPx(0, 5).y) / 2;
  ctx.fillText("楚 河", toPx(2, 0).x, riverY);
  ctx.fillText("汉 界", toPx(6, 0).x, riverY);

  const mark = (col, row) => {
    const p = toPx(col, row);
    const s = 12;
    const g = 6;
    ctx.strokeStyle = "rgba(61, 36, 20, 0.7)";
    ctx.lineWidth = 2;
    const corners = [];
    if (col > 0) corners.push([-1, -1], [-1, 1]);
    if (col < 8) corners.push([1, -1], [1, 1]);
    for (const [sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(p.x + sx * g, p.y + sy * (g + s));
      ctx.lineTo(p.x + sx * g, p.y + sy * g);
      ctx.lineTo(p.x + sx * (g + s), p.y + sy * g);
      ctx.stroke();
    }
  };

  for (const [c, r] of [
    [1, 2], [7, 2], [1, 7], [7, 7],
    [0, 3], [2, 3], [4, 3], [6, 3], [8, 3],
    [0, 6], [2, 6], [4, 6], [6, 6], [8, 6],
  ]) {
    mark(c, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makePieceTexture(name, isRed) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  // 圆柱顶面 UV 会扭转贴图：先校正到红方正向可读，黑方再转 180° 与红方相对
  ctx.translate(128, 128);
  ctx.rotate(Math.PI + Math.PI / 2 + (isRed ? 0 : Math.PI));
  ctx.translate(-128, -128);
  ctx.fillStyle = "#f3e6c8";
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isRed ? "#b4231c" : "#1c1c1c";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isRed ? "#b4231c" : "#1a1a1a";
  ctx.font = "700 118px 'Microsoft YaHei', 'KaiTi', 'SimHei', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPieceMesh(name, side) {
  const isRed = side === RED;
  const group = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x8f2a22 : 0x2a241c,
    roughness: 0.45,
    metalness: 0.08,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: makePieceTexture(name, isRed),
    roughness: 0.38,
    metalness: 0.05,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: 0xcbb48a,
    roughness: 0.55,
  });
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(PIECE_RADIUS, PIECE_RADIUS * 1.02, PIECE_HEIGHT, 48),
    [sideMat, topMat, bottomMat],
  );
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  group.userData.body = body;
  return group;
}

export class XiangqiScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.pieceMeshes = new Map();
    this.highlightGroup = new THREE.Group();
    this.animating = false;
    this._clickHandler = null;
    this._pointerDown = null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a120e);
    this.scene.fog = new THREE.Fog(0x1a120e, 18, 34);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    this.camera.position.set(0, 12.4, 12.2);

    this.renderer = createRenderer(canvas);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 22;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.target.set(0, 0.1, 0);
    this.controls.update();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(BOARD_W, BOARD_D),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.pickPlane.rotation.x = -Math.PI / 2;
    this.pickPlane.position.y = BOARD_TOP;

    this._buildWorld();
    this.scene.add(this.highlightGroup);
    this.scene.add(this.pickPlane);

    this._onResize = () => this.resize();
    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerUp = (e) => this._handlePointerUp(e);
    window.addEventListener("resize", this._onResize);
    canvas.addEventListener("pointerdown", this._onPointerDown);
    canvas.addEventListener("pointerup", this._onPointerUp);

    this.resize();
    this._running = true;
    this._tick = () => {
      if (!this._running) return;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this._raf = requestAnimationFrame(this._tick);
    };
    this._tick();
  }

  dispose() {
    this._running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    window.removeEventListener("resize", this._onResize);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointerup", this._onPointerUp);
    this.controls.dispose();
    this.clearPieces();
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
    this.renderer.dispose();
  }

  onCellClick(handler) {
    this._clickHandler = handler;
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.camera.aspect = w / Math.max(h, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _buildWorld() {
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x3a2a1c, 0.85);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.35);
    sun.position.set(6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 30;
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0x9eb6d8, 0.28);
    fill.position.set(-8, 6, -4);
    this.scene.add(fill);

    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 12.2, 0.45, 64),
      new THREE.MeshStandardMaterial({
        map: makeWoodTexture("#4a2e1c", "40, 22, 10"),
        roughness: 0.7,
      }),
    );
    table.position.y = -0.38;
    table.receiveShadow = true;
    this.scene.add(table);

    const boardSide = new THREE.MeshStandardMaterial({
      color: 0x8a5a32,
      roughness: 0.55,
    });
    const boardBottom = new THREE.MeshStandardMaterial({ color: 0x6b4326, roughness: 0.7 });
    const boardTop = new THREE.MeshStandardMaterial({
      map: drawBoardTexture(),
      roughness: 0.62,
      metalness: 0.02,
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_W, 0.16, BOARD_D),
      [boardSide, boardSide, boardTop, boardBottom, boardSide, boardSide],
    );
    board.position.y = BOARD_TOP - 0.08;
    board.castShadow = true;
    board.receiveShadow = true;
    this.scene.add(board);
  }

  _key(row, col) {
    return `${row},${col}`;
  }

  clearPieces() {
    for (const mesh of this.pieceMeshes.values()) {
      this.scene.remove(mesh);
      mesh.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        }
      });
    }
    this.pieceMeshes.clear();
  }

  rebuildPieces(board) {
    this.clearPieces();
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board.board[r][c];
        if (p === 0) continue;
        const mesh = createPieceMesh(board.pieceName(p), board.pieceSide(p));
        const pos = boardToWorld(c, r);
        mesh.position.set(pos.x, pos.y + PIECE_HEIGHT / 2, pos.z);
        mesh.userData.row = r;
        mesh.userData.col = c;
        this.scene.add(mesh);
        this.pieceMeshes.set(this._key(r, c), mesh);
      }
    }
  }

  setHighlights({ selected, legalTargets, lastMove, board, cursor }) {
    while (this.highlightGroup.children.length) {
      const child = this.highlightGroup.children.pop();
      child.geometry.dispose();
      child.material.dispose();
    }

    const addDisc = (col, row, radius, color, opacity, yOff = 0.012) => {
      const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 32),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      const pos = boardToWorld(col, row);
      mesh.position.set(pos.x, BOARD_TOP + yOff, pos.z);
      this.highlightGroup.add(mesh);
    };

    const addRing = (col, row, inner, outer, color, opacity) => {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 40),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      const pos = boardToWorld(col, row);
      mesh.position.set(pos.x, BOARD_TOP + 0.014, pos.z);
      this.highlightGroup.add(mesh);
    };

    if (lastMove) {
      addDisc(lastMove.fc, lastMove.fr, PIECE_RADIUS + 0.08, 0xffd45a, 0.28);
      addDisc(lastMove.tc, lastMove.tr, PIECE_RADIUS + 0.08, 0xffd45a, 0.38);
    }
    if (selected) {
      addRing(selected.col, selected.row, PIECE_RADIUS + 0.04, PIECE_RADIUS + 0.12, 0x3aa0ff, 0.95);
      const mesh = this.pieceMeshes.get(this._key(selected.row, selected.col));
      if (mesh) mesh.position.y = BOARD_TOP + PIECE_HEIGHT / 2 + 0.12;
    }
    for (const mesh of this.pieceMeshes.values()) {
      if (!selected || mesh.userData.row !== selected.row || mesh.userData.col !== selected.col) {
        mesh.position.y = BOARD_TOP + PIECE_HEIGHT / 2;
      }
    }
    for (const t of legalTargets) {
      const occupied = board.board[t.row][t.col] !== 0;
      if (occupied) addRing(t.col, t.row, PIECE_RADIUS + 0.02, PIECE_RADIUS + 0.1, 0xe23b32, 0.95);
      else addDisc(t.col, t.row, 0.12, 0x2f9a4a, 0.9, 0.016);
    }
    if (cursor) {
      addRing(cursor.col, cursor.row, PIECE_RADIUS + 0.14, PIECE_RADIUS + 0.22, 0xf0c36a, 0.98);
    }
  }

  async animateMove(fr, fc, tr, tc) {
    const mesh = this.pieceMeshes.get(this._key(fr, fc));
    if (!mesh) return;
    this.animating = true;
    const captured = this.pieceMeshes.get(this._key(tr, tc));
    const start = mesh.position.clone();
    const endPos = boardToWorld(tc, tr);
    const end = new THREE.Vector3(endPos.x, BOARD_TOP + PIECE_HEIGHT / 2, endPos.z);
    const duration = 280;
    const t0 = performance.now();

    await new Promise((resolve) => {
      const step = (now) => {
        if (!this._running) {
          resolve();
          return;
        }
        const t = Math.min(1, (now - t0) / duration);
        const ease = 1 - (1 - t) * (1 - t);
        mesh.position.lerpVectors(start, end, ease);
        mesh.position.y = start.y + (end.y - start.y) * ease + Math.sin(Math.PI * t) * 0.45;
        if (captured) captured.scale.setScalar(1 - t);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

    if (captured) {
      this.scene.remove(captured);
      this.pieceMeshes.delete(this._key(tr, tc));
    }
    this.pieceMeshes.delete(this._key(fr, fc));
    mesh.position.copy(end);
    mesh.userData.row = tr;
    mesh.userData.col = tc;
    this.pieceMeshes.set(this._key(tr, tc), mesh);
    this.animating = false;
  }

  pickCell(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.pickPlane);
    if (!hits.length) return null;
    const p = hits[0].point;
    let best = null;
    let bestD = PIECE_RADIUS + 0.18;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const w = boardToWorld(c, r);
        const d = Math.hypot(p.x - w.x, p.z - w.z);
        if (d < bestD) {
          bestD = d;
          best = { row: r, col: c };
        }
      }
    }
    return best;
  }

  _handlePointerDown(event) {
    if (event.button !== 0) return;
    this._pointerDown = { x: event.clientX, y: event.clientY };
  }

  _handlePointerUp(event) {
    if (event.button !== 0 || !this._pointerDown) return;
    const dx = event.clientX - this._pointerDown.x;
    const dy = event.clientY - this._pointerDown.y;
    this._pointerDown = null;
    if (Math.hypot(dx, dy) > 6) return;
    if (this.animating) return;
    const cell = this.pickCell(event);
    if (cell && this._clickHandler) this._clickHandler(cell.row, cell.col);
  }
}
