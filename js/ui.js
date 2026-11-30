import * as THREE from 'three';
import { camera } from './core.js';
import { player, applyCharacterAppearance } from './player.js';
import { slimes } from './slime.js';
import { skillCD } from './skills.js';
import { ELEMENT_INFO } from './elements.js';
import { CHARACTERS, getActiveIndex } from './characters.js';
import { materials, upgrades, getUpgradeCost, canUpgrade, doUpgrade, getAtkBonus, getHpBonus, getSkillBonus, getSpeedBonus, ATK_BASE, HP_BASE } from './upgrade.js';

const hpFill = document.getElementById('hpFill');
const hpText = document.getElementById('hpText');
const staminaWrap = document.getElementById('staminaWrap');
const staminaBar = document.getElementById('staminaBar');
const toastEl = document.getElementById('toast');
const damageTextsEl = document.getElementById('damageTexts');
const enemyBarsEl = document.getElementById('enemyBars');
const skillBtn = document.getElementById('skillBtn');
const charBar = document.getElementById('charBar');
const matEls = {};
document.querySelectorAll('#materialsRow .mat').forEach(el => { matEls[el.dataset.el] = el; });

let toastTimer = 0;
export function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1100);
}

const _v = new THREE.Vector3();

/* ---------- 建立角色按鈕 ---------- */
CHARACTERS.forEach((c, i) => {
  const btn = document.createElement('button');
  btn.className = 'char-btn';
  btn.dataset.index = i;
  btn.style.color = ELEMENT_INFO[c.element].css;
  btn.style.background = `radial-gradient(circle at 35% 30%, ${ELEMENT_INFO[c.element].css}55, rgba(12,32,52,.55))`;
  btn.innerHTML = `<span>${c.icon}</span><span class="num">${i + 1}</span>`;
  btn.title = c.name;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    window.__switchCharacter(i);
  });
  charBar.appendChild(btn);
});

export function updateCharBar() {
  const idx = getActiveIndex();
  document.querySelectorAll('.char-btn').forEach((b) => {
    b.classList.toggle('active', +b.dataset.index === idx);
  });
  const ch = CHARACTERS[idx];
  skillBtn.dataset.skill = ch.element;
  skillBtn.querySelector('.icon').textContent = ch.icon;
  skillBtn.style.borderColor = ELEMENT_INFO[ch.element].css + 'cc';
  skillBtn.style.boxShadow = `0 0 16px ${ELEMENT_INFO[ch.element].css}66, 0 8px 22px rgba(0,0,0,.18)`;
}

/* ---------- 素材計數 ---------- */
export function refreshMaterials() {
  for (const k in matEls) {
    const el = matEls[k];
    const v = materials[k];
    el.querySelector('b').textContent = v;
    el.classList.toggle('has', v > 0);
  }
}

export function bumpMaterial(key) {
  const el = matEls[key];
  if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  setTimeout(() => el.classList.remove('bump'), 220);
}

/* ---------- 每幀 UI ---------- */
export function updateUI() {
  const hpRatio = player.hp / player.maxHp;
  hpFill.style.width = (hpRatio * 100).toFixed(1) + '%';
  hpFill.style.background = hpRatio < 0.3
    ? 'linear-gradient(90deg,#ff5252,#ff8a65)'
    : 'linear-gradient(90deg,#66e07a,#b5f77e)';
  hpText.textContent = Math.ceil(player.hp) + '/' + player.maxHp;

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

  for (const s of slimes) {
    if (s.dead) { if (s.bar) s.bar.style.opacity = '0'; continue; }
    if (!s.bar) {
      const bar = document.createElement('div');
      bar.className = 'enemy-bar';
      bar.innerHTML = '<div class="enemy-bar-fill"></div>';
      enemyBarsEl.appendChild(bar);
      s.bar = bar; s.barFill = bar.firstChild;
    }
    _v.set(s.group.position.x, s.group.position.y + 1.5, s.group.position.z).project(camera);
    if (_v.z > 1) { s.bar.style.opacity = '0'; continue; }
    const sx = (_v.x * 0.5 + 0.5) * innerWidth;
    const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
    s.bar.style.opacity = '1';
    s.bar.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
    s.barFill.style.width = (s.hp / s.maxHp * 100).toFixed(0) + '%';
  }

  const ch = CHARACTERS[getActiveIndex()];
  const cd = skillCD[ch.element];
  if (cd > 0) { skillBtn.classList.add('on-cd'); skillBtn.querySelector('.cd-text').textContent = cd.toFixed(1); }
  else skillBtn.classList.remove('on-cd');
}

export function spawnDamageNumber(worldPos, amount, element, overrideColor) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth;
  const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'dmg-number';
  el.style.left = sx + 'px'; el.style.top = sy + 'px';
  el.style.color = overrideColor || (element ? ELEMENT_INFO[element].css : '#fff');
  el.textContent = amount;
  damageTextsEl.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

export function showReactionText(worldPos, reaction) {
  _v.copy(worldPos).project(camera);
  if (_v.z > 1) return;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth;
  const sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'reaction-text';
  el.style.left = sx + 'px'; el.style.top = sy + 'px';
  el.style.color = reaction.color;
  el.textContent = reaction.name;
  damageTextsEl.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

/* ---------- 升級面板 ---------- */
const upPanel = document.getElementById('upgradePanel');
const upList = document.getElementById('upList');

function fmtBonus(key) {
  const lv = upgrades[key].level;
  switch (key) {
    case 'atk':   return `+${getAtkBonus()} → +${getAtkBonus() + 3}`;
    case 'hp':    return `+${getHpBonus()} → +${getHpBonus() + 15}`;
    case 'skill': return `+${getSkillBonus()} → +${getSkillBonus() + 5}`;
    case 'speed': return `+${getSpeedBonus().toFixed(1)} → +${(getSpeedBonus() + 0.3).toFixed(1)}`;
  }
}

export function renderUpgradePanel() {
  upList.innerHTML = '';
  const total = materials.pyro + materials.hydro + materials.cryo + materials.electro;
  const sub = document.createElement('div');
  sub.className = 'up-sub';
  sub.textContent = `可用元素核：${total} 個`;
  upList.appendChild(sub);

  for (const key in upgrades) {
    const u = upgrades[key];
    const cost = getUpgradeCost(key);
    const ok = canUpgrade(key);
    const item = document.createElement('div');
    item.className = 'up-item';
    item.innerHTML = `
      <div class="ic">${u.icon}</div>
      <div class="info">
        <div><span class="lv">${u.name} Lv.${u.level}</span></div>
        <div class="desc">${fmtBonus(key)}</div>
      </div>
      <button class="up-btn" data-key="${key}" ${ok ? '' : 'disabled'}>消耗 ${cost}</button>
    `;
    upList.appendChild(item);
  }
  upList.querySelectorAll('.up-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      if (doUpgrade(key)) {
        showToast(`${upgrades[key].name} 升級成功！`);
        if (key === 'hp') {
          const delta = 15;
          player.maxHp = HP_BASE + getHpBonus();
          player.hp = Math.min(player.maxHp, player.hp + delta);
        }
        refreshMaterials();
        renderUpgradePanel();
      }
    });
  });
  // 重置存档（由 main.js 注入 window.__resetSave）
const resetBtn = document.getElementById('resetSaveBtn');
if (resetBtn) {
  resetBtn.onclick = () => { if (window.__resetSave) window.__resetSave(); };
}
}

export function openUpgradePanel() {
  renderUpgradePanel();
  upPanel.classList.add('open');
}
export function closeUpgradePanel() { upPanel.classList.remove('open'); }
export function isUpgradePanelOpen() { return upPanel.classList.contains('open'); }
