import { materials, upgrades, HP_BASE, getHpBonus } from './upgrade.js';
import { player } from './player.js';
import { crystals } from './world.js';
import { getActiveIndex, setActiveIndex } from './characters.js';

const KEY = 'genshin_like_save_v1';
const VERSION = 1;

export function saveGame() {
  try {
    const data = {
      version: VERSION,
      savedAt: Date.now(),
      materials: { ...materials },
      upgrades: Object.fromEntries(Object.entries(upgrades).map(([k, v]) => [k, v.level])),
      activeChar: getActiveIndex(),
      playerHp: player.hp,
      crystals: crystals.map(c => c.collected),
    };
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.warn('save failed', e);
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== VERSION) return null;
    return data;
  } catch (e) {
    console.warn('load failed', e);
    return null;
  }
}

export function applySave(data) {
  if (!data) return;

  if (data.materials) {
    for (const k in materials) {
      if (typeof data.materials[k] === 'number') materials[k] = data.materials[k];
    }
  }

  if (data.upgrades) {
    for (const k in upgrades) {
      if (typeof data.upgrades[k] === 'number') upgrades[k].level = data.upgrades[k];
    }
  }

  if (typeof data.activeChar === 'number') setActiveIndex(data.activeChar);

  if (Array.isArray(data.crystals)) {
    data.crystals.forEach((collected, i) => {
      if (crystals[i] && collected) {
        crystals[i].collected = true;
        crystals[i].group.visible = false;
      }
    });
  }

  player.maxHp = HP_BASE + getHpBonus();
  player.hp = typeof data.playerHp === 'number'
    ? Math.min(player.maxHp, Math.max(1, data.playerHp))
    : player.maxHp;
}

export function clearSave() {
  localStorage.removeItem(KEY);
}

export function hasSave() {
  return !!localStorage.getItem(KEY);
}

/* ---------- 節流自動保存 ---------- */
let saveTimer = null;
let dirty = false;

export function markDirty() {
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (dirty) { saveGame(); dirty = false; }
  }, 2500);
}

export function flushSave() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (dirty) { saveGame(); dirty = false; }
}
