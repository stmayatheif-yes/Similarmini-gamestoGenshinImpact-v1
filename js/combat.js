import * as THREE from 'three';
import { player } from './player.js';
import { slimes, damageSlime, applyElementalDamage } from './slime.js';
import { ELEMENT } from './elements.js';
import { spawnDamageNumber, showReactionText } from './ui.js';

const ATTACK_RANGE = 2.4;
const ATTACK_HALF_ANGLE = Math.PI / 3;
const ATTACK_DMG = 25;
const PLAYER_ATTACK_ELEMENT = ELEMENT.PYRO;   // 普攻固定帶火

const _hitPos = new THREE.Vector3();

export function updateCombat() {
  if (player.attacking <= 0) { player.hitDone = false; return; }
  const elapsed = 0.32 - player.attacking;
  if (elapsed >= 0.08 && !player.hitDone) {
    player.hitDone = true;
    doPlayerHit();
  }
}

/* ---------- 反應的範圍濺射 ---------- */
function applyReactionAoE(source, reaction, damage, fromDir) {
  const aoeDmg = Math.round(damage * 0.5);
  for (const other of slimes) {
    if (other === source || other.dead) continue;
    const odx = other.group.position.x - source.group.position.x;
    const odz = other.group.position.z - source.group.position.z;
    if (Math.hypot(odx, odz) > 3.5) continue;
    const dir = new THREE.Vector3(odx, 0, odz).normalize();
    damageSlime(other, aoeDmg, dir, 5);
    _hitPos.set(other.group.position.x, other.group.position.y + 1.2, other.group.position.z);
    spawnDamageNumber(_hitPos, aoeDmg, null, reaction.aoeColor);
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
    if (Math.acos(Math.max(-1, Math.min(1, dot))) > ATTACK_HALF_ANGLE) continue;

    const result = applyElementalDamage(s, ATTACK_DMG, PLAYER_ATTACK_ELEMENT, dir);

    _hitPos.set(s.group.position.x, s.group.position.y + 1.2, s.group.position.z);
    spawnDamageNumber(_hitPos, result.finalDamage, PLAYER_ATTACK_ELEMENT);
    if (result.reaction) {
      showReactionText(_hitPos, result.reaction);
      if (result.reaction.aoe) applyReactionAoE(s, result.reaction, result.finalDamage, dir);
    }
  }
}

/* ---------- 技能傷害（圓形 AOE） ---------- */
export function doSkillDamage(centerPos, radius, damage, element) {
  for (const s of slimes) {
    if (s.dead) continue;
    const dx = s.group.position.x - centerPos.x;
    const dz = s.group.position.z - centerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > radius) continue;

    const dir = dist > 0.01
      ? new THREE.Vector3(dx, 0, dz).normalize()
      : new THREE.Vector3(0, 0, 1);

    const result = applyElementalDamage(s, damage, element, dir);

    _hitPos.set(s.group.position.x, s.group.position.y + 1.2, s.group.position.z);
    spawnDamageNumber(_hitPos, result.finalDamage, element);
    if (result.reaction) {
      showReactionText(_hitPos, result.reaction);
      if (result.reaction.aoe) applyReactionAoE(s, result.reaction, result.finalDamage, dir);
    }
  }
}
