import * as THREE from 'three';
import { scene } from './core.js';
import { player, applyDamage } from './player.js';
import { getReaction, ELEMENT_INFO } from './elements.js';
import { spawnDrop } from './drops.js';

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
const ELEMENT_DURATION = 8;
const BASE_COLOR = 0x7de0a8;
const BASE_EMISSIVE = 0x2b8055;

/* ---------- 刷新 ---------- */
const TARGET_COUNT = 4;
const RESPAWN_INTERVAL = 3.5;
let respawnTimer = RESPAWN_INTERVAL;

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
    color: BASE_COLOR, emissive: BASE_EMISSIVE, emissiveIntensity: 0.3,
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
  g.scale.setScalar(0.001);
  scene.add(g);

  slimes.push({
    group: g, body, mat,
    hp: 60, maxHp: 60,
    state: 'idle', speed: 3.5,
    attackCD: 0, attackWindup: 0,
    hurt: 0, knockX: 0, knockZ: 0,
    element: null, elementTimer: 0,
    bobPhase: Math.random() * Math.PI * 2,
    spawnScale: 0,
    dead: false, deathTimer: 0,
    bar: null, barFill: null,
  });
}

export function updateSlimeSpawning(dt) {
  let alive = 0;
  for (const s of slimes) if (!s.dead) alive++;
  if (alive >= TARGET_COUNT) { respawnTimer = RESPAWN_INTERVAL; return; }
  respawnTimer -= dt;
  if (respawnTimer > 0) return;
  respawnTimer = RESPAWN_INTERVAL;

  const px = player.group.position.x;
  const pz = player.group.position.z;
  for (let tries = 0; tries < 12; tries++) {
    const a = Math.random() * Math.PI * 2;
    const r = 20 + Math.random() * 22;
    const x = px + Math.cos(a) * r;
    const z = pz + Math.sin(a) * r;
    if (Math.hypot(x, z) > 112) continue;
    createSlime(x, z);
    return;
  }
  createSlime(px + 22, pz);
}

/* ---------- 元素傷害 ---------- */
export function applyElementalDamage(s, damage, attackElement, fromDir, knockback = 9) {
  if (s.dead) return { finalDamage: 0, reaction: null };

  let finalDamage = damage;
  let reaction = null;

  if (s.element && s.element !== attackElement) {
    reaction = getReaction(s.element, attackElement);
    if (reaction) {
      finalDamage = Math.round(damage * reaction.mult);
      s.element = null;
      s.elementTimer = 0;
    } else {
      s.element = attackElement;
      s.elementTimer = ELEMENT_DURATION;
    }
  } else if (s.element === attackElement) {
    s.elementTimer = ELEMENT_DURATION;
  } else {
    s.element = attackElement;
    s.elementTimer = ELEMENT_DURATION;
  }

  const kb = reaction?.knockback ?? knockback;
  damageSlime(s, finalDamage, fromDir, kb);
  return { finalDamage, reaction };
}

export function damageSlime(s, amount, fromDir, knockback = 9) {
  if (s.dead) return;
  s.hp = Math.max(0, s.hp - amount);
  s.hurt = 0.3;
  s.knockX = fromDir.x * knockback;
  s.knockZ = fromDir.z * knockback;

  if (s.hp <= 0) {
    s.dead = true;
    s.deathTimer = 0.5;
    s.body.visible = false;
    if (s.bar) s.bar.style.opacity = '0';

    // 掉落（跟随死亡时附着的元素，没附着则掉通用微光）
    const dropEl = s.element || null;
    const count = 1 + (Math.random() < 0.35 ? 1 : 0);
    for (let i = 0; i < count; i++) spawnDrop(s.group.position, dropEl);
  }
}

export function updateSlimes(dt, time) {
  for (let i = slimes.length - 1; i >= 0; i--) {
    const s = slimes[i];

    if (s.dead) {
      if (s.deathTimer > 0) {
        s.deathTimer -= dt;
        s.group.scale.setScalar(Math.max(0.001, s.deathTimer / 0.5));
        if (s.deathTimer <= 0) {
          scene.remove(s.group);
          if (s.bar) { s.bar.remove(); s.bar = null; }
          slimes.splice(i, 1);
        }
      }
      continue;
    }

    // 出生縮放
    if (s.spawnScale < 1) {
      s.spawnScale = Math.min(1, s.spawnScale + dt * 4);
      s.group.scale.setScalar(s.spawnScale);
    }

    const dx = player.group.position.x - s.group.position.x;
    const dz = player.group.position.z - s.group.position.z;
    const dist = Math.hypot(dx, dz);

    if (s.hurt > 0) {
      s.hurt -= dt;
      s.group.position.x += s.knockX * dt;
      s.group.position.z += s.knockZ * dt;
      const k = 1 - Math.min(1, dt * 10);
      s.knockX *= k; s.knockZ *= k;
    } else if (s.attackWindup > 0) {
      s.attackWindup -= dt;
      if (s.attackWindup <= 0 && dist < ATTACK_R + 0.4) applyDamage(ATTACK_DMG);
    } else if (dist < SENSE_R && dist > 0.01) {
      if (dist > ATTACK_R) {
        s.state = 'chase';
        const nx = dx / dist, nz = dz / dist;
        s.group.position.x += nx * s.speed * dt;
        s.group.position.z += nz * s.speed * dt;
        s.group.rotation.y = Math.atan2(nx, nz);
      } else {
        s.state = 'attack';
        if (s.attackCD <= 0) { s.attackCD = ATTACK_CD; s.attackWindup = WINDUP; }
      }
    } else {
      s.state = 'idle';
    }
    if (s.attackCD > 0) s.attackCD -= dt;

    s.bobPhase += dt * (s.state === 'chase' ? 9 : 4);
    const bob = Math.abs(Math.sin(s.bobPhase)) * (s.state === 'chase' ? 0.16 : 0.08);
    s.body.position.y = 0.55 + bob;
    const squash = 1 - bob * 0.5;
    s.body.scale.set(1 + bob * 0.4, squash, 1 + bob * 0.4);

    if (s.elementTimer > 0) {
      s.elementTimer -= dt;
      if (s.elementTimer <= 0) s.element = null;
    }

    if (s.element) {
      const c = ELEMENT_INFO[s.element].color;
      s.mat.color.setHex(c);
      s.mat.emissive.setHex(c);
      s.mat.emissiveIntensity = 0.55;
    } else if (s.hurt > 0) {
      s.mat.color.setHex(BASE_COLOR);
      s.mat.emissive.setHex(0xffffff);
      s.mat.emissiveIntensity = 0.9;
    } else {
      s.mat.color.setHex(BASE_COLOR);
      s.mat.emissive.setHex(BASE_EMISSIVE);
      s.mat.emissiveIntensity = 0.3;
    }
  }
}
