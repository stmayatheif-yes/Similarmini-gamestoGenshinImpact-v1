import * as THREE from 'three';
import { scene } from './core.js';
import { player, applyDamage } from './player.js';

export const slimes = [];

const baseGeo = new THREE.SphereGeometry(0.7, 16, 12);
baseGeo.scale(1, 0.75, 1);
const eyeGeo = new THREE.SphereGeometry(0.09, 8, 8);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a2230 });

const SENSE_R = 12;
const ATTACK_R = 1.9;
const ATTACK_DMG = 10;
const ATTACK_CD = 1.5;
const WINDUP = 0.22;

export function spawnSlimes(count = 4) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const r = 16 + Math.random() * 30;
    createSlime(Math.cos(a) * r, Math.sin(a) * r);
  }
}

function createSlime(x, z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x7de0a8, emissive: 0x2b8055, emissiveIntensity: 0.3,
    roughness: 0.4, metalness: 0.05, transparent: true, opacity: 0.92
  });
  const body = new THREE.Mesh(baseGeo, mat);
  body.castShadow = true;
  body.position.y = 0.55;
  g.add(body);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.22 * sx, 0.7, 0.6);
    g.add(eye);
  }
  g.position.set(x, 0, z);
  scene.add(g);

  slimes.push({
    group: g, body, mat,
    hp: 60, maxHp: 60,
    state: 'idle',
    speed: 3.5,
    attackCD: 0,
    attackWindup: 0,
    hurt: 0,
    knockX: 0, knockZ: 0,
    bobPhase: Math.random() * Math.PI * 2,
    dead: false,
    deathTimer: 0,
    bar: null, barFill: null,
  });
}

export function updateSlimes(dt, time) {
  for (const s of slimes) {
    if (s.dead) {
      if (s.deathTimer > 0) {
        s.deathTimer -= dt;
        s.group.scale.setScalar(Math.max(0.001, s.deathTimer / 0.5));
        if (s.deathTimer <= 0) scene.remove(s.group);
      }
      continue;
    }

    const dx = player.group.position.x - s.group.position.x;
    const dz = player.group.position.z - s.group.position.z;
    const dist = Math.hypot(dx, dz);

    // 受擊
    if (s.hurt > 0) {
      s.hurt -= dt;
      s.group.position.x += s.knockX * dt;
      s.group.position.z += s.knockZ * dt;
      const k = 1 - Math.min(1, dt * 10);
      s.knockX *= k;
      s.knockZ *= k;
    }
    // 蓄力
    else if (s.attackWindup > 0) {
      s.attackWindup -= dt;
      if (s.attackWindup <= 0) {
        if (dist < ATTACK_R + 0.4) applyDamage(ATTACK_DMG);
      }
    }
    // AI
    else if (dist < SENSE_R && dist > 0.01) {
      if (dist > ATTACK_R) {
        s.state = 'chase';
        const nx = dx / dist, nz = dz / dist;
        s.group.position.x += nx * s.speed * dt;
        s.group.position.z += nz * s.speed * dt;
        s.group.rotation.y = Math.atan2(nx, nz);
      } else {
        s.state = 'attack';
        if (s.attackCD <= 0) {
          s.attackCD = ATTACK_CD;
          s.attackWindup = WINDUP;
        }
      }
    } else {
      s.state = 'idle';
    }

    if (s.attackCD > 0) s.attackCD -= dt;

    // 彈跳動畫
    s.bobPhase += dt * (s.state === 'chase' ? 9 : 4);
    const bob = Math.abs(Math.sin(s.bobPhase)) * (s.state === 'chase' ? 0.16 : 0.08);
    s.body.position.y = 0.55 + bob;
    const squash = 1 - bob * 0.5;
    s.body.scale.set(1 + bob * 0.4, squash, 1 + bob * 0.4);

    // 受擊發光
    if (s.hurt > 0) {
      s.mat.emissive.setHex(0xffffff);
      s.mat.emissiveIntensity = 0.9;
    } else {
      s.mat.emissive.setHex(0x2b8055);
      s.mat.emissiveIntensity = 0.3;
    }
  }
}

export function damageSlime(s, amount, fromDir) {
  if (s.dead) return;
  s.hp = Math.max(0, s.hp - amount);
  s.hurt = 0.3;
  s.knockX = fromDir.x * 9;
  s.knockZ = fromDir.z * 9;
  if (s.hp <= 0) {
    s.dead = true;
    s.deathTimer = 0.5;
    s.body.visible = false;
    if (s.bar) s.bar.style.opacity = '0';
  }
}
