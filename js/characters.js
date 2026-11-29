export const CHARACTERS = [
  { id: 'hydro',   name: '清泉', element: 'hydro',   color: 0x3ba9ff, cloth: 0xe3f4ff, accent: 0x8fd4ff, icon: '💧' },
  { id: 'pyro',    name: '焰羽', element: 'pyro',    color: 0xff6b35, cloth: 0xffe9dd, accent: 0xffaa66, icon: '🔥' },
  { id: 'cryo',    name: '霜华', element: 'cryo',    color: 0x9be8ff, cloth: 0xeafaff, accent: 0xd4f4ff, icon: '❄' },
  { id: 'electro', name: '雷弦', element: 'electro', color: 0xb967ff, cloth: 0xf0e5ff, accent: 0xd4a0ff, icon: '⚡' },
];

let activeIndex = 0;
export function getActiveIndex() { return activeIndex; }
export function getActiveCharacter() { return CHARACTERS[activeIndex]; }
export function setActiveIndex(i) { activeIndex = ((i % CHARACTERS.length) + CHARACTERS.length) % CHARACTERS.length; }
