import * as THREE from 'three';
import { scene } from './core.js';

/* ---------- 地面 ---------- */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(160, 72).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x63a95e, roughness: 0.96 })
);
ground.receiveShadow = true;
scene.add(ground);

/* ---------- 遠山 ---------- */
const hillMat = new THREE.MeshStandardMaterial({ color: 0x589a54, roughness: 1, flatShading: true });
for (let i = 0; i < 18; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 65 + Math.random() * 80;
  const s = 9 + Math.random() * 15;
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), hillMat);
  hill.position.set(Math.cos(a) * r, -s * 0.58, Math.sin(a) * r);
  hill.scale.y = 0.55;
  scene.add(hill);
}

/* ---------- 石頭 ---------- */
const rockMat = new THREE.MeshStandardMaterial({ color: 0x8f98a3, roughness: 1, flatShading: true });
for (let i = 0; i < 30; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 18 + Math.random() * 92;
  const s = 1.1 + Math.random() * 2.3;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
  rock.position.set(Math.cos(a) * r, s * 0.45, Math.sin(a) * r);
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  rock.castShadow = true;
  rock.receiveShadow = true;
  scene.add(rock);
}

/* ---------- 樹 ---------- */
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.95, flatShading: true });
for (let i = 0; i < 16; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 26 + Math.random() * 84;
  const h = 2.4 + Math.random() * 2.2;
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h, 7), trunkMat);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);
  for (let k = 0; k < 2; k++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7 - k * 0.4, 2.3, 8), leafMat);
    cone.position.y = h + 0.5 + k * 1.15;
    cone.castShadow = true;
    g.add(cone);
  }
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  g.rotation.y = Math.random() * Math.PI;
  scene.add(g);
}

/* ---------- 結晶 ---------- */
export const crystals = [];
const crystalGeo = new THREE.OctahedronGeometry(0.42, 0);
const crystalMat = new THREE.MeshStandardMaterial({
  color: 0x9ef0ff, emissive: 0x38d6ff, emissiveIntensity: 1.5,
  roughness: 0.15, metalness: 0.2, flatShading: true
});
const haloGeo = new THREE.SphereGeometry(0.95, 16, 12);
const haloMat = new THREE.MeshBasicMaterial({ color: 0x66e4ff, transparent: true, opacity: 0.16, depthWrite: false });

const COUNT = 14;
for (let i = 0; i < COUNT; i++) {
  const a = (i / COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
  const r = 11 + Math.random() * 81;
  const g = new THREE.Group();
  g.position.set(Math.cos(a) * r, 1.4, Math.sin(a) * r);
  const mesh = new THREE.Mesh(crystalGeo, crystalMat);
  mesh.castShadow = true;
  g.add(mesh);
  const halo = new THREE.Mesh(haloGeo, haloMat);
  g.add(halo);
  scene.add(g);
  crystals.push({ group: g, mesh, halo, baseY: 1.4, phase: Math.random() * Math.PI * 2, collected: false });
}
export const CRYSTAL_TOTAL = COUNT;
