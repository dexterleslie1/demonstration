import * as THREE from "three";
import { createRenderer } from "./create-renderer.js";

function makeHallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#14202c";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(120, 176, 220, 0.12)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPedestal(color) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.9, 0.45, 32),
    new THREE.MeshStandardMaterial({ color: 0x1c2b3a, roughness: 0.45, metalness: 0.2 }),
  );
  base.position.y = 0.22;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.72, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );
  crystal.position.y = 1.35;
  crystal.castShadow = true;
  group.add(crystal);
  group.userData.crystal = crystal;
  return group;
}

export class LobbyScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = createRenderer(canvas);
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071018);
    this.scene.fog = new THREE.Fog(0x071018, 16, 38);

    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
    this.camera.position.set(0, 4.8, 15.2);

    const hemi = new THREE.HemisphereLight(0xb9dcff, 0x1a2430, 0.9);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2b8, 1.15);
    sun.position.set(-6, 12, 8);
    sun.castShadow = true;
    this.scene.add(sun);

    this.floorTexture = makeHallTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 64),
      new THREE.MeshStandardMaterial({
        map: this.floorTexture,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.flightPedestal = createPedestal(0x4cc3ff);
    this.flightPedestal.position.set(-4.4, 0, 0.2);
    this.scene.add(this.flightPedestal);

    this.mazePedestal = createPedestal(0x7dce6a);
    this.mazePedestal.position.set(0, 0, -0.4);
    this.scene.add(this.mazePedestal);

    this.xiangqiPedestal = createPedestal(0xe2b56a);
    this.xiangqiPedestal.position.set(4.4, 0, 0.2);
    this.scene.add(this.xiangqiPedestal);

    this.lookTarget = new THREE.Vector3(0, 0.7, 0);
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

  update(dt) {
    this.time += dt;
    this.flightPedestal.userData.crystal.rotation.y += dt * 0.8;
    this.mazePedestal.userData.crystal.rotation.y += dt * 0.6;
    this.xiangqiPedestal.userData.crystal.rotation.y -= dt * 0.7;
    this.flightPedestal.userData.crystal.position.y = 1.35 + Math.sin(this.time * 1.6) * 0.12;
    this.mazePedestal.userData.crystal.position.y = 1.35 + Math.sin(this.time * 1.5 + 1) * 0.12;
    this.xiangqiPedestal.userData.crystal.position.y = 1.35 + Math.cos(this.time * 1.4) * 0.12;
    this.camera.position.x = Math.sin(this.time * 0.18) * 0.7;
    this.camera.position.y = 4.8 + Math.sin(this.time * 0.22) * 0.12;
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
    this.floorTexture.dispose();
    this.renderer.dispose();
  }
}
