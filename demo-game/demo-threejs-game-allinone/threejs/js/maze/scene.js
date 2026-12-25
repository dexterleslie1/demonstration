import * as THREE from "three";
import { createRenderer } from "../create-renderer.js";

export const CELL = 1.7;
const WALL_H = 1.15;
const WALL_T = 0.16;

function cellToWorld(col, row, cols, rows) {
  return {
    x: (col - (cols - 1) / 2) * CELL,
    z: (row - (rows - 1) / 2) * CELL,
  };
}

function createDog() {
  const group = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xf3d2a2, roughness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.65 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x2b211c, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), fur);
  body.scale.set(1.15, 0.85, 1.35);
  body.position.y = 0.34;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), fur);
  head.position.set(0, 0.52, 0.34);
  head.castShadow = true;
  group.add(head);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), dark);
  earL.scale.set(0.7, 1.3, 0.5);
  earL.position.set(-0.16, 0.68, 0.3);
  group.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.16;
  group.add(earR);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), noseMat);
  nose.position.set(0, 0.48, 0.56);
  group.add(nose);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), dark);
  tail.position.set(0, 0.42, -0.4);
  group.add(tail);
  group.userData.tail = tail;
  return group;
}

function createBone() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfff1c9,
    emissive: 0xc9a15a,
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 10), mat);
  shaft.rotation.z = Math.PI / 2;
  group.add(shaft);
  const ends = [
    [-0.22, 0.07],
    [-0.22, -0.07],
    [0.22, 0.07],
    [0.22, -0.07],
  ];
  for (let i = 0; i < ends.length; i++) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat);
    knob.position.set(ends[i][0], ends[i][1], 0);
    group.add(knob);
  }
  group.position.y = 0.28;
  return group;
}

function createHouse() {
  const group = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.55, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xd97845, roughness: 0.6 }),
  );
  wall.position.y = 0.28;
  wall.castShadow = true;
  group.add(wall);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 0.42, 4),
    new THREE.MeshStandardMaterial({ color: 0x8d3d2a, roughness: 0.55 }),
  );
  roof.position.y = 0.74;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.34, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x3b2418, roughness: 0.7 }),
  );
  door.position.set(0, 0.18, 0.42);
  group.add(door);
  const glow = new THREE.PointLight(0xffd27a, 0.2, 4);
  glow.position.set(0, 0.9, 0);
  group.add(glow);
  group.userData.glow = glow;
  return group;
}

export class MazeScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = createRenderer(canvas);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8ec8f0);
    this.scene.fog = new THREE.Fog(0x8ec8f0, 18, 42);

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
    this.mazeRoot = new THREE.Group();
    this.scene.add(this.mazeRoot);

    const hemi = new THREE.HemisphereLight(0xfff4d8, 0x5d8a4a, 0.95);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1cf, 1.15);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    this.scene.add(sun);

    this.dog = createDog();
    this.scene.add(this.dog);
    this.house = createHouse();
    this.scene.add(this.house);
    this.boneMeshes = [];

    this.maze = null;
    this.time = 0;
    this._onResize = () => this.resize();
    this.resize();
    window.addEventListener("resize", this._onResize);
  }

  resize() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  clearMaze() {
    while (this.mazeRoot.children.length) {
      const child = this.mazeRoot.children.pop();
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (let i = 0; i < mats.length; i++) mats[i].dispose();
        }
      });
    }
    for (let i = 0; i < this.boneMeshes.length; i++) {
      this.scene.remove(this.boneMeshes[i]);
    }
    this.boneMeshes = [];
  }

  loadMaze(maze) {
    this.clearMaze();
    this.maze = maze;
    const cols = maze.cols;
    const rows = maze.rows;
    const floorW = cols * CELL + 1.2;
    const floorD = rows * CELL + 1.2;

    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(floorW, 0.18, floorD),
      new THREE.MeshStandardMaterial({ color: 0x6fbf63, roughness: 0.9 }),
    );
    grass.position.y = -0.1;
    grass.receiveShadow = true;
    this.mazeRoot.add(grass);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0xf0d7a4, roughness: 0.85 });
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const pos = cellToWorld(c, r, cols, rows);
        const tile = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.12, 0.06, CELL - 0.12), pathMat);
        tile.position.set(pos.x, 0.02, pos.z);
        tile.receiveShadow = true;
        this.mazeRoot.add(tile);
      }
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3f8f4a, roughness: 0.7 });
    const addWall = (x, z, sx, sz) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, WALL_H, sz), wallMat);
      wall.position.set(x, WALL_H / 2, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.mazeRoot.add(wall);
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = maze.cells[r][c];
        const pos = cellToWorld(c, r, cols, rows);
        if (cell.n) addWall(pos.x, pos.z - CELL / 2, CELL + WALL_T, WALL_T);
        if (cell.w) addWall(pos.x - CELL / 2, pos.z, WALL_T, CELL + WALL_T);
        if (r === rows - 1 && cell.s) addWall(pos.x, pos.z + CELL / 2, CELL + WALL_T, WALL_T);
        if (c === cols - 1 && cell.e) addWall(pos.x + CELL / 2, pos.z, WALL_T, CELL + WALL_T);
      }
    }

    for (let i = 0; i < maze.bones.length; i++) {
      const bone = createBone();
      const pos = cellToWorld(maze.bones[i].c, maze.bones[i].r, cols, rows);
      bone.position.set(pos.x, 0.28, pos.z);
      bone.userData.cell = maze.bones[i];
      this.scene.add(bone);
      this.boneMeshes.push(bone);
    }

    const exitPos = cellToWorld(maze.exit.c, maze.exit.r, cols, rows);
    this.house.position.set(exitPos.x, 0, exitPos.z);
    this.setExitReady(false);
    this.placeDog(maze.start.c, maze.start.r, 0, 1);

    const span = Math.max(cols, rows);
    this.camera.position.set(0, span * 2.15, span * 1.85);
    this.camera.lookAt(0, 0.2, 0);
  }

  placeDog(col, row, dc, dr) {
    if (!this.maze) return;
    const pos = cellToWorld(col, row, this.maze.cols, this.maze.rows);
    this.dog.position.set(pos.x, 0, pos.z);
    if (dc || dr) this.dog.rotation.y = Math.atan2(dc, dr);
  }

  setDogWorld(x, z, dc, dr) {
    this.dog.position.set(x, 0, z);
    if (dc || dr) this.dog.rotation.y = Math.atan2(dc, dr);
  }

  cellWorld(col, row) {
    return cellToWorld(col, row, this.maze.cols, this.maze.rows);
  }

  removeBoneAt(col, row) {
    for (let i = 0; i < this.boneMeshes.length; i++) {
      const mesh = this.boneMeshes[i];
      if (mesh.userData.cell.c === col && mesh.userData.cell.r === row) {
        this.scene.remove(mesh);
        this.boneMeshes.splice(i, 1);
        return;
      }
    }
  }

  setExitReady(ready) {
    this.house.userData.glow.intensity = ready ? 1.4 : 0.25;
  }

  update(dt) {
    this.time += dt;
    this.dog.userData.tail.rotation.y = Math.sin(this.time * 8) * 0.5;
    for (let i = 0; i < this.boneMeshes.length; i++) {
      this.boneMeshes[i].rotation.y += dt * 1.6;
      this.boneMeshes[i].position.y = 0.28 + Math.sin(this.time * 3 + i) * 0.05;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener("resize", this._onResize);
    this.clearMaze();
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
          if (mats[i].map) mats[i].map.dispose();
          mats[i].dispose();
        }
      }
    });
    this.renderer.dispose();
  }
}
