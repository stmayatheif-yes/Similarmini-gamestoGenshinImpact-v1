import * as THREE from 'three';
import { renderer, scene, camera, cam, sun } from './core.js';
import { player, updatePlayer, tryJumpOrGlide, tryAttack, applyCharacterAppearance } from './player.js';
import { spawnSlimes, updateSlimes, updateSlimeSpawning } from './slime.js';
import { updateCombat, doSkillDamage } from './combat.js';
import { updateUI, showToast, refreshMaterials, bumpMaterial, updateCharBar, openUpgradePanel, closeUpgradePanel, isUpgradePanelOpen } from './ui.js';
import { crystals, CRYSTAL_TOTAL } from './world.js';
import { SKILLS, skillCD, canUseSkill, spawnSkillEffect, updateSkillCDs, updateSkillEffects } from './skills.js';
import { updateDrops, setPickupCallback } from './drops.js';
import { ELEMENT_INFO } from './elements.js';
import { CHARACTERS, getActiveIndex, getActiveCharacter, setActiveIndex } from './characters.js';
import { materials, getSkillBonus, HP_BASE, getHpBonus } from './upgrade.js';

/* ---------- 初始化 ---------- */
spawnSlimes(4);
document.getElementById('total').textContent = CRYSTAL_TOTAL;
applyCharacterAppearance(getActiveCharacter());
updateCharBar();

/* ---------- 素材拾取 ---------- */
setPickupCallback((el) => {
  materials[el]++;
  bumpMaterial(el);
  if (el !== 'none') {
    const name = ELEMENT_INFO[el].name;
    showToast(`獲得 ${name}之核 +1`);
  } else {
    showToast('獲得 微光結晶 +1');
  }
});
refreshMaterials();

/* ---------- 角色切換 ---------- */
window.__switchCharacter = (i) => {
  if (i === getActiveIndex()) return;
  setActiveIndex(i);
  applyCharacterAppearance(getActiveCharacter());
  updateCharBar();
  showToast(`切換至 ${getActiveCharacter().name} · ${ELEMENT_INFO[getActiveCharacter().element].name}`);
};

/* ---------- 按鈕 ---------- */
document.getElementById('attackBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryAttack(); });
document.getElementById('jumpBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryJumpOrGlide(); });
document.getElementById('skillBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  useActiveSkill();
});

document.getElementById('upgradeBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  openUpgradePanel();
});
document.getElementById('upClose').addEventListener('click', closeUpgradePanel);

function useActiveSkill() {
  const ch = getActiveCharacter();
  const key = ch.element;
  if (!canUseSkill(key)) return;
  const skill = SKILLS[key];
  skillCD[key] = skill.cd;
  spawnSkillEffect(key, player.group.position);
  doSkillDamage(player.group.position, skill.radius, skill.damage + getSkillBonus(), skill.element);
}

/* ---------- 鍵盤 ---------- */
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyU') {
    isUpgradePanelOpen() ? closeUpgradePanel() : openUpgradePanel();
    return;
  }
  if (e.code === 'Escape') { closeUpgradePanel(); return; }
  if (isUpgradePanelOpen()) return;

  if (e.code === 'Space') tryJumpOrGlide();
  if (e.code === 'KeyJ') tryAttack();
  if (e.code === 'KeyE') useActiveSkill();
  if (e.code === 'Digit1') window.__switchCharacter(0);
  if (e.code === 'Digit2') window.__switchCharacter(1);
  if (e.code === 'Digit3') window.__switchCharacter(2);
  if (e.code === 'Digit4') window.__switchCharacter(3);
});

/* ---------- 提示 ---------- */
document.getElementById('hint').innerHTML = matchMedia('(pointer: coarse)').matches
  ? '拖曳畫面轉視角 · 左搖桿移動<br>右下：跳 / 攻 / 技能 · 右側切角色'
  : '滑鼠轉視角 · WASD 移動 · Shift 衝刺<br>空白跳 · J 攻擊 · E 技能 · 1~4 切角色 · U 升級';

/* ---------- 相機 ---------- */
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const _tmp = new THREE.Vector3();
let camTargetY = 1.45;

function camOffset(out) {
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  return out.set(Math.sin(cam.yaw) * cp * cam.dist, sp * cam.dist, Math.cos(cam.yaw) * cp * cam.dist);
}

/* ---------- 主循環 ---------- */
let last = performance.now();
let crystalCount = 0;
let lastHp = player.maxHp;
let respawnTimer = 0;
const gotEl = document.getElementById('got');

/* 初始化升級後的生命上限 */
player.maxHp = HP_BASE + getHpBonus();
player.hp = player.maxHp;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const time = now / 1000;

  const paused = isUpgradePanelOpen();

  if (!paused) {
    if (player.hp <= 0 && respawnTimer <= 0) {
      respawnTimer = 2; showToast('你倒下了…');
    }
    if (respawnTimer > 0) {
      respawnTimer -= dt;
      if (respawnTimer <= 0) {
        player.hp = player.maxHp;
        player.group.position.set(0, 0, 0);
        player.stamina = player.maxStamina;
        showToast('重新出發！');
      }
    } else {
      updatePlayer(dt, time);
    }

    updateSlimes(dt, time);
    updateSlimeSpawning(dt);
    updateCombat();
    updateSkillCDs(dt);
    updateSkillEffects(dt);
    updateDrops(dt, time, player.group.position);

    if (player.hp < lastHp) showToast(`受到 ${lastHp - player.hp} 傷害`);
    lastHp = player.hp;

    for (const c of crystals) {
      if (c.collected) continue;
      c.group.position.y = c.baseY + Math.sin(time * 1.8 + c.phase) * 0.22;
      c.mesh.rotation.y += dt * 1.6;
      c.mesh.rotation.x = Math.sin(time * 0.9 + c.phase) * 0.3;
      c.halo.scale.setScalar(1 + Math.sin(time * 3 + c.phase) * 0.07);
      const dx = c.group.position.x - player.group.position.x;
      const dz = c.group.position.z - player.group.position.z;
      if (dx * dx + dz * dz < 2.4 * 2.4) {
        c.collected = true;
        c.group.visible = false;
        crystalCount++;
        gotEl.textContent = crystalCount;
        showToast(crystalCount === CRYSTAL_TOTAL ? '✦ 全部結晶收集完成！' : '結晶 +1');
      }
    }
  }

  camTargetY = THREE.MathUtils.lerp(camTargetY, player.group.position.y + 1.45, 1 - Math.exp(-9 * dt));
  camTarget.set(player.group.position.x, camTargetY, player.group.position.z);
  const targetDist = player.gliding ? 10.4 : 8.8;
  cam.dist = THREE.MathUtils.lerp(cam.dist, targetDist, 1 - Math.exp(-5 * dt));
  camDesired.copy(camTarget).add(camOffset(_tmp));
  if (camDesired.y < 0.9) camDesired.y = 0.9;
  camera.position.lerp(camDesired, 1 - Math.exp(-16 * dt));
  camera.lookAt(camTarget);

  const targetFov = player.sprinting ? 63 : 55;
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    camera.updateProjectionMatrix();
  }

  sun.position.set(player.group.position.x + 45, 75, player.group.position.z + 30);
  sun.target.position.copy(player.group.position);
  sun.target.updateMatrixWorld();

  updateUI();
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);
