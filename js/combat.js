import { player } from './player.js';
import { slimes, damageSlime } from './slime.js';
import { spawnDamageNumber } from './ui.js';
import * as THREE from 'three';

const ATTACK_RANGE = 2.4;
const ATTACK_HALF_ANGLE = Math.PI / 3;   // 60° 半角 → 前方 120° 扇形
const ATTACK_DMG = 25;

const _hitPos = new THREE.Vector3();

export function updateCombat() {
  if (player.attacking <= 0) {
    player.hitDone = false;
    return;
  }
  const elapsed = 0.32 - player.attacking;
  if (elapsed >= 0.08 && !player.hitDone) {
    player.hitDone = true;
    doPlayerHit();
  }
}

function doPlayerHit() {
  const dir = player.attackDir;
  if (!dir) return;
  const px = player.group.position.x;
  const pz = player.group.position.z;

  for (const s of slimes) {
    if (s.dead) continue;
    const dx = s.group.position.x - px;
    const dz = s.group.position.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > ATTACK_RANGE + 0.6 || dist < 0.01) continue;

    const dot = (dx * dir.x + dz * dir.z) / dist;
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (angle > ATTACK_HALF_ANGLE) continue;

    damageSlime(s, ATTACK_DMG, dir);
    _hitPos.set(s.group.position.x, s.group.position.y + 1.2, s.group.position.z);
    spawnDamageNumber(_hitPos, ATTACK_DMG, '#ffe066');
  }
}
