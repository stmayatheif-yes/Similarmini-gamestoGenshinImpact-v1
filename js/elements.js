export const ELEMENT = {
  PYRO: 'pyro',
  HYDRO: 'hydro',
  CRYO: 'cryo',
  ELECTRO: 'electro',
};

export const ELEMENT_INFO = {
  pyro:    { name: '火', color: 0xff6b35, css: '#ff6b35', icon: '🔥' },
  hydro:   { name: '水', color: 0x3ba9ff, css: '#3ba9ff', icon: '💧' },
  cryo:    { name: '冰', color: 0x9be8ff, css: '#9be8ff', icon: '❄' },
  electro: { name: '雷', color: 0xb967ff, css: '#b967ff', icon: '⚡' },
};

const REACTIONS = {
  'hydro-pyro':    { name: '蒸发', color: '#ff9a4d', mult: 2.0 },
  'cryo-pyro':     { name: '融化', color: '#ffb347', mult: 2.0 },
  'electro-hydro': { name: '感电', color: '#b967ff', mult: 1.5, aoe: true, aoeColor: '#b967ff' },
  'cryo-electro':  { name: '超导', color: '#c8a0ff', mult: 1.2, aoe: true, aoeColor: '#c8a0ff' },
  'electro-pyro':  { name: '超载', color: '#ff5252', mult: 1.8, aoe: true, aoeColor: '#ff5252', knockback: 14 },
};

export function getReaction(a, b) {
  if (!a || !b || a === b) return null;
  const key = [a, b].sort().join('-');
  return REACTIONS[key] || null;
}
