import * as THREE from 'three';
import { renderer, scene, camera, cam, sun } from './core.js';
import { player, updatePlayer, tryJumpOrGlide, tryAttack } from './player.js';
import { spawnSlimes, updateSlimes, updateSlimeSpawning } from './slime.js';
import { updateCombat, doSkillDamage } from './combat.js';
import { updateUI, showToast } from './ui.js';
import { crystals, CRYSTAL_TOTAL } from './world.js';
import { SKILLS, skillCD, canUseSkill, spawnSkillEffect, updateSkillCDs, updateSkillEffects } from './skills.js';
import { updateDrops, setPickupCallback } from './drops.js';
import { ELEMENT_INFO } from './elements.js';

/* ---------- 初始化 ---------- */
spawnSlimes(4);
document.getElementById('total').textContent = CRYSTAL_TOTAL;

/* ---------- 素材計數 + 拾取回調 ---------- */
const materials = { pyro: 0, hydro: 0, cryo: 0, electro: 0, none: 0 };
const matEls = {};
document.querySelectorAll('#materialsRow .mat').forEach(el => {
  matEls[el.dataset.el] = el;
});

setPickupCallback((el) => {
  materials[el]++;
  const wrap = matEls[el];
  if (wrap) {
    wrap.querySelector('b').textContent = materials[el];
    wrap.classList.add('has');
    wrap.classList.remove('bump');
    void wrap.offsetWidth;
    wrap.classList.add('bump');
    setTimeout(() => wrap.classList.remove('bump'), 220);
  }
  const name = el === 'none' ? '微光結晶' : `${ELEMENT_INFO[el].name}之核`;
  showToast(`獲得 ${name} +1`);
});

/* ---------- 按鈕 ---------- */
document.getElementById('attackBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryAttack(); });
document.getElementById('jumpBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tryJumpOrGlide(); });

document.querySelectorAll('.skill-btn').forEach(btn => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    useSkill(btn.dataset.skill);
  });
});

function useSkill(key) {
  if (!canUseSkill(key)) return;
  const skill = SKILLS[key];
  skillCD[key] = skill.cd;
  spawnSkillEffect(key, player.group.position);
  doSkillDamage(player.group.position, skill.radius, skill.damage, skill.element);
}

/* ---------- 鍵盤 ---------- */
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') tryJumpOrGlide();
  if (e.code === 'KeyJ') tryAttack();
  if (e.code === 'Digit1') useSkill('hydro');
  if (e.code === 'Digit2') useSkill('cryo');
  if (e.code === 'Digit3') useSkill('electro');
});

/* ---------- 提示 ---------- */
document.getElementById('hint').innerHTML = matchMedia('(pointer: coarse)').matches
  ? '拖曳畫面轉視角 · 左搖桿移動<br>右下：跳 / 攻 · 技能水/冰/雷'
  : '滑鼠轉視角 · WASD 移動 · Shift 衝刺<br>空白跳 · J 攻擊 · 1/2/3 元素技能';

/* ---------- 相機跟隨 ---------- */
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const _tmp = new THREE.Vector3();
let camTargetY = 1.45;

function camOffset(out) {
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  return out.set(
    Math.sin(cam.yaw) * cp * cam.dist,
    sp * cam.dist,
    Math.cos(cam.yaw) * cp * cam.dist
  );
}

/* ---------- 主循環 ---------- */
let last = performance.now();
let crystalCount = 0;
let lastHp = player.maxHp;
let respawnTimer = 0;
const gotEl = document.getElementById('got');

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const time = now / 1000;

  if (player.hp <= 0 && respawnTimer <= 0) {
    respawnTimer = 2;
    showToast('你倒下了…');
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

  // 結晶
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

  // 相機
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
