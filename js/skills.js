import * as THREE from 'three';
import { scene } from './core.js';
import { ELEMENT, ELEMENT_INFO } from './elements.js';

export const SKILLS = {
  hydro:   { element: ELEMENT.HYDRO,   name: '水波', cd: 5, radius: 4.5, damage: 15, color: ELEMENT_INFO.hydro.color },
  cryo:    { element: ELEMENT.CRYO,    name: '冰霜', cd: 6, radius: 4.0, damage: 15, color: ELEMENT_INFO.cryo.color },
  electro: { element: ELEMENT.ELECTRO, name: '雷击', cd: 5, radius: 4.5, damage: 15, color: ELEMENT_INFO.electro.color },
};

export const skillCD = { hydro: 0, cryo: 0, electro: 0 };

export function updateSkillCDs(dt) {
  for (const k in skillCD) if (skillCD[k] > 0) skillCD[k] -= dt;
}

export function canUseSkill(key) { return skillCD[key] <= 0; }

/* ---------- 視覺特效 ---------- */
const effects = [];

export function spawnSkillEffect(key, position) {
  const skill = SKILLS[key];

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.2, 40),
    new THREE.MeshBasicMaterial({ color: skill.color, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(position);
  ring.position.y = 0.15;
  scene.add(ring);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: skill.color, transparent: true, opacity: 0.65 })
  );
  sphere.position.copy(position);
  sphere.position.y = 1.1;
  scene.add(sphere);

  effects.push({ ring, sphere, maxRadius: skill.radius, t: 0, duration: 0.65 });
}

export function updateSkillEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.t += dt;
    const p = e.t / e.duration;
    if (p >= 1) {
      scene.remove(e.ring, e.sphere);
      e.ring.geometry.dispose(); e.ring.material.dispose();
      e.sphere.geometry.dispose(); e.sphere.material.dispose();
      effects.splice(i, 1);
      continue;
    }
    e.ring.scale.setScalar(1 + p * e.maxRadius);
    e.ring.material.opacity = 0.95 * (1 - p);
    e.sphere.scale.setScalar(1 + p * 1.4);
    e.sphere.material.opacity = 0.65 * (1 - p);
  }
}
