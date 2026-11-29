export const materials = { pyro: 0, hydro: 0, cryo: 0, electro: 0, none: 0 };

export const upgrades = {
  atk:   { name: '攻擊力', level: 0, baseCost: 3, costPerLevel: 2, icon: '⚔' },
  hp:    { name: '生命上限', level: 0, baseCost: 3, costPerLevel: 2, icon: '❤' },
  skill: { name: '技能傷害', level: 0, baseCost: 4, costPerLevel: 2, icon: '✨' },
  speed: { name: '移動速度', level: 0, baseCost: 4, costPerLevel: 2, icon: '💨' },
};

export const ATK_BASE = 25, ATK_PER_LEVEL = 3;
export const HP_BASE = 100, HP_PER_LEVEL = 15;
export const SKILL_PER_LEVEL = 5;
export const SPEED_PER_LEVEL = 0.3;

export function getAtkBonus()    { return upgrades.atk.level * ATK_PER_LEVEL; }
export function getHpBonus()     { return upgrades.hp.level * HP_PER_LEVEL; }
export function getSkillBonus()  { return upgrades.skill.level * SKILL_PER_LEVEL; }
export function getSpeedBonus()  { return upgrades.speed.level * SPEED_PER_LEVEL; }
export function getUpgradeCost(key) {
  const u = upgrades[key];
  return u.baseCost + u.level * u.costPerLevel;
}

export function totalElementMats() {
  return materials.pyro + materials.hydro + materials.cryo + materials.electro;
}

export function canUpgrade(key) {
  return totalElementMats() >= getUpgradeCost(key);
}

export function doUpgrade(key) {
  if (!canUpgrade(key)) return false;
  let remaining = getUpgradeCost(key);
  const order = ['pyro', 'hydro', 'cryo', 'electro'];
  for (const el of order) {
    if (remaining <= 0) break;
    const take = Math.min(materials[el], remaining);
    materials[el] -= take;
    remaining -= take;
  }
  upgrades[key].level++;
  return true;
}
