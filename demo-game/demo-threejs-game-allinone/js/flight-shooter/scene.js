import * as THREE from "three";

const PLAYER_COLOR = {
  body: 0x7eb6d9,
  wing: 0x3d7ea6,
  accent: 0xf0c36a,
  glass: 0x9fe7ff,
};

const ENEMY_COLORS = {
  scout: { body: 0xc45b4a, wing: 0x8a3328, accent: 0xffc2b0, glass: 0xffd2c8 },
  weaver: { body: 0xd0893a, wing: 0x8d5420, accent: 0xffe0a8, glass: 0xffefcc },
  gunner: { body: 0x7a4ea3, wing: 0x4c2d6b, accent: 0xe0c4ff, glass: 0xf0e0ff },
};

function makeSkyTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#071526");
  gradient.addColorStop(0.45, "#1b4d78");
  gradient.addColorStop(0.72, "#d9895b");
  gradient.addColorStop(1, "#f0c089");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeOceanTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0d3a55";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = `rgba(90, 170, 210, ${0.08 + (y % 24) / 180})`;
    ctx.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = `rgba(210, 235, 255, ${0.04 + Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 28, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 28);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createFighter(palette) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: palette.body,
    metalness: 0.35,
    roughness: 0.38,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: palette.wing,
    metalness: 0.28,
    roughness: 0.42,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    metalness: 0.2,
    roughness: 0.4,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: palette.glass,
    metalness: 0.1,
    roughness: 0.12,
    transparent: true,
    opacity: 0.82,
  });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.3, 12), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 12), accentMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -1.45;
  group.add(nose);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glassMat);
  cockpit.scale.set(1, 0.72, 1.25);
  cockpit.position.set(0, 0.2, -0.28);
  group.add(cockpit);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.07, 0.78), wingMat);
  wing.position.set(0, -0.04, 0.08);
  group.add(wing);

  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.38), wingMat);
  tailWing.position.set(0, 0.04, 0.98);
  group.add(tailWing);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.42), accentMat);
  fin.position.set(0, 0.32, 0.98);
  group.add(fin);

  const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.28, 10), accentMat);
  engine.rotation.x = Math.PI / 2;
  engine.position.z = 1.22;
  group.add(engine);

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  group.scale.setScalar(1.85);
  return group;
}

function createBullet(color) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 8),
    new THREE.MeshBasicMaterial({ color }),
  );
  mesh.scale.set(1, 1, 2.8);
  return mesh;
}

function createCloud() {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xf7fbff,
    transparent: true,
    opacity: 0.88,
  });
  const puffs = [
    [0, 0, 0, 1.6],
    [1.3, 0.15, 0.2, 1.15],
    [-1.2, 0.1, -0.15, 1.2],
    [0.3, 0.55, 0.1, 0.95],
  ];
  for (const [x, y, z, s] of puffs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), mat);
    puff.position.set(x, y, z);
    group.add(puff);
  }
  return group;
}

export class PlaneScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = makeSkyTexture();
    this.scene.fog = new THREE.Fog(0xc98662, 28, 92);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 160);
    this.camera.position.set(0, 6.6, 16.4);

    const hemi = new THREE.HemisphereLight(0xb9dcff, 0x3a2a22, 1.05);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2b8, 1.35);
    sun.position.set(-10, 18, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 60;
    sun.shadow.camera.left = -24;
    sun.shadow.camera.right = 24;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    this.scene.add(sun);

    this.oceanTexture = makeOceanTexture();
    this.ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 220),
      new THREE.MeshStandardMaterial({
        map: this.oceanTexture,
        roughness: 0.72,
        metalness: 0.08,
      }),
    );
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.set(0, 0, -40);
    this.ocean.receiveShadow = true;
    this.scene.add(this.ocean);

    this.clouds = [];
    for (let i = 0; i < 10; i++) {
      const cloud = createCloud();
      cloud.position.set((Math.random() * 2 - 1) * 28, 11 + Math.random() * 6, -10 - Math.random() * 70);
      cloud.scale.setScalar(0.8 + Math.random() * 0.8);
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }

    this.playerMesh = createFighter(PLAYER_COLOR);
    this.scene.add(this.playerMesh);

    this.enemyMeshes = new Map();
    this.playerBulletMeshes = new Map();
    this.enemyBulletMeshes = new Map();
    this.explosionMeshes = new Map();

    this.lookTarget = new THREE.Vector3();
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

  syncMeshMap(map, items, factory) {
    const seen = new Set();
    for (const item of items) {
      seen.add(item.id);
      let mesh = map.get(item.id);
      if (!mesh) {
        mesh = factory(item);
        map.set(item.id, mesh);
        this.scene.add(mesh);
      }
      mesh.position.set(item.x, item.y, item.z);
      if (item.roll != null) mesh.rotation.z = item.roll;
    }
    for (const [id, mesh] of map) {
      if (!seen.has(id)) {
        this.scene.remove(mesh);
        map.delete(id);
      }
    }
  }

  syncExplosions(explosions) {
    const seen = new Set();
    for (const blast of explosions) {
      seen.add(blast.id);
      let mesh = this.explosionMeshes.get(blast.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(blast.big ? 0.7 : 0.45, 12, 10),
          new THREE.MeshBasicMaterial({
            color: blast.big ? 0xffb347 : 0xffe08a,
            transparent: true,
            opacity: 0.9,
          }),
        );
        this.explosionMeshes.set(blast.id, mesh);
        this.scene.add(mesh);
      }
      const t = blast.age / 0.55;
      mesh.position.set(blast.x, blast.y, blast.z);
      mesh.scale.setScalar(1 + t * (blast.big ? 3.4 : 2.2));
      mesh.material.opacity = 0.9 * (1 - t);
    }
    for (const [id, mesh] of this.explosionMeshes) {
      if (!seen.has(id)) {
        this.scene.remove(mesh);
        this.explosionMeshes.delete(id);
      }
    }
  }

  sync(state, dt) {
    this.oceanTexture.offset.y -= dt * 0.18;

    for (const cloud of this.clouds) {
      cloud.position.z += dt * 9;
      if (cloud.position.z > 16) {
        cloud.position.z = -78;
        cloud.position.x = (Math.random() * 2 - 1) * 28;
      }
    }

    const player = state.player;
    this.playerMesh.position.set(player.x, player.y, player.z);
    this.playerMesh.rotation.z = player.roll;
    this.playerMesh.rotation.x = player.pitch;
    this.playerMesh.visible = player.invuln <= 0 || Math.floor(state.time * 16) % 2 === 0;

    this.syncMeshMap(this.enemyMeshes, state.enemies, (enemy) => createFighter(ENEMY_COLORS[enemy.type]));
    for (const mesh of this.enemyMeshes.values()) {
      mesh.rotation.y = Math.PI;
    }

    this.syncMeshMap(this.playerBulletMeshes, state.playerBullets, () => createBullet(0x9be7ff));
    this.syncMeshMap(this.enemyBulletMeshes, state.enemyBullets, () => createBullet(0xff6a4a));
    this.syncExplosions(state.explosions);

    const camX = player.x * 0.42;
    const camY = player.y + 2.15;
    this.camera.position.x += (camX - this.camera.position.x) * Math.min(1, dt * 5);
    this.camera.position.y += (camY - this.camera.position.y) * Math.min(1, dt * 5);
    this.camera.position.z = player.z + 8.4;
    this.lookTarget.set(player.x * 0.55, player.y + 0.15, player.z - 7.5);
    this.camera.lookAt(this.lookTarget);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener("resize", this._onResize);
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
    if (this.scene.background && this.scene.background.dispose) this.scene.background.dispose();
    this.oceanTexture.dispose();
    this.renderer.dispose();
  }
}
