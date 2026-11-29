import * as THREE from 'three';
import { camera } from './core.js';
import { player } from './player.js';
import { slimes } from './slime.js';
import { SKILLS, skillCD } from './skills.js';
import { ELEMENT_INFO } from './elements.js';

const hpFill = document.getElementById('hpFill');
const hpText = document.getElementById('hpText');
const staminaWrap = document.getElementById('staminaWrap');
const staminaBar = document.getElementById('staminaBar');
const toastEl = document.getElementById('toast');
const damageTextsEl = document.getElementById('damageTexts');
const enemyBarsEl = document.getElementById('enemyBars');

let toastTimer = 0;
export function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1100);
}

const _v = new THREE.Vector3();

export function updateUI() {
  // HP
  const hpRatio = player.hp / player.maxHp;
  hpFill.style.width = (hpRatio * 100).toFixed(1) + '%';
  hpFill.style.background = hpRatio < 0.3
    ? 'linear-gradient(90deg,#ff5252,#ff8a65)'
    : 'linear-gradient(90deg,#66e07a,#b5f77e)';
  hpText.textContent = Math.ceil(player.hp);

  // 體力條
  _v.set(player.group.position.x, player.group.position.y + 2.5, player.group.position.z).project(camera);
  const ratio = player.stamina / player.maxStamina;
  const show = _v.z < 1 && ratio < 0.995;
  if (show) {
    const sx = (_v.x * 0.5 + 0.5) * innerWidth;
    const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
    staminaWrap.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`;
    staminaBar.style.width = (ratio * 100).toFixed(1) + '%';
    staminaBar.style.background = ratio < 0.28
      ? 'linear-gradient(90deg,#ff9a4d,#ff5252)'
      : 'linear-gradient(90deg,#9be86b,#ffe066)';
  }
  staminaWrap.style.opacity = show ? '1' : '0';

  // 敵人血條
  for (const s of slimes) {
    if (s.dead) { if (s.bar) s.bar.style.opacity = '0'; continue; }
    if (!s.bar) {
      const bar = document.createElement('div');
      bar.className = 'enemy-bar';
      bar.innerHTML = '<div class="enemy-bar-fill"></div>';
      enemyBarsEl.appendChild(bar);
      s.bar = bar;
      s.barFill = bar.firstChild;
    }
    _v.set(s.group.position.x, s.group.position.y + 1.5, s.group.position.z).project(camera);
    if (_v.z > 1) { s.bar.style.opacity = '0'; continue; }
    const sx = (_v.x * 0.5 + 0.5) * innerWidth;
    const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
    s.bar.style.opacity = '1';
    s.bar.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
    s.barFill.style.width = (s.hp / s.maxHp * 100).toFixed(0) + '%';
  }

  // 技能 CD
  document.querySelectorAll('.skill-btn').forEach(btn => {
    const key = btn.dataset.skill;
    const cd = skillCD[key];
    const cdText = btn.querySelector('.cd-text');
    if (cd > 0) {
      btn.classList.add('on-cd');
      cdText.textContent = cd.toFixed(1);
    } else {
      btn.classList.remove('on-cd');
    }
  });
}

/* ---------- 傷害數字 ---------- */
export function spawnDamageNumber(worldPos, amount, element, overrideColor) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth;
  const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'dmg-number';
  el.style.left = sx + 'px';
  el.style.top = sy + 'px';
  el.style.color = overrideColor || (element ? ELEMENT_INFO[element].css : '#ffffff');
  el.textContent = amount;
  damageTextsEl.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

/* ---------- 反應文字 ---------- */
export function showReactionText(worldPos, reaction) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth;
  const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'reaction-text';
  el.style.left = sx + 'px';
  el.style.top = sy + 'px';
  el.style.color = reaction.color;
  el.textContent = reaction.name;
  damageTextsEl.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}
