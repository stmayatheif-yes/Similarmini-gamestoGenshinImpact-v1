import * as THREE from 'three';
import { scene } from './core.js';
import { ELEMENT_INFO } from './elements.js';

export const drops = [];

const COLOR_NONE = 0xffe066;
const geo = new THREE.OctahedronGeometry(0.3, 0);
const haloGeo = new THREE.SphereGeometry(0.6, 12, 8);

let pickupCallback = null;
export function setPickupCallback(cb) { pickupCallback = cb; }

export function spawnDrop(position, element) {
  const color = element ? ELEMENT_INFO[element].color : COLOR_NONE;
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 1.4,
    roughness: 0.2, metalness: 0.15, flatShading: true
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.22, depthWrite: false
  });

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  g.add(mesh);
  g.add(new THREE.Mesh(haloGeo, haloMat));

  const offX = (Math.random() - 0.5) * 1.6;
  const offZ = (Math.random() - 0.5) * 1.6;
  g.position.set(position.x + offX, 0.85, position.z + offZ);
  scene.add(g);

  drops.push({
    group: g, mesh, mat, haloMat,
    baseY: 0.85,
    phase: Math.random() * Math.PI * 2,
    element: element || 'none',
    spawnTime: performance.now() / 1000,
  });
}

export function updateDrops(dt, time, playerPos) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    const age = time - d.spawnTime;

    d.group.position.y = d.baseY + Math.sin(time * 2.5 + d.phase) * 0.16;
    d.mesh.rotation.y += dt * 3.2;
    d.mesh.rotation.x = Math.sin(time * 1.4 + d.phase) * 0.3;

    const dx = d.group.position.x - playerPos.x;
    const dz = d.group.position.z - playerPos.z;
    const dist2 = dx * dx + dz * dz;

    // 磁吸
    if (age > 0.4 && dist2 < 2.5 * 2.5) {
      const dist = Math.sqrt(dist2) || 0.01;
      const pull = Math.min(1, (2.5 - dist) / 2.5) * 14 * dt;
      d.group.position.x -= (dx / dist) * pull;
      d.group.position.z -= (dz / dist) * pull;
    }

    // 拾取
    if (age > 0.3 && dist2 < 1.3 * 1.3) {
      scene.remove(d.group);
      d.mat.dispose();
      d.haloMat.dispose();
      drops.splice(i, 1);
      if (pickupCallback) pickupCallback(d.element);
    }
  }
}
