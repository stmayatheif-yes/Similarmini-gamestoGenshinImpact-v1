import * as THREE from 'three';
import { sfx } from './audio.js';
import { scene, cam, keys, stickVec } from './core.js';
import { getSpeedBonus } from './upgrade.js';

/* =========================================================
   player 物件
   ========================================================= */
export const player = {
  group: new THREE.Group(),
  avatar: new THREE.Group(),
  hp: 100, maxHp: 100,
  velY: 0, grounded: true, gliding: false, sprinting: false,
  stamina: 100, maxStamina: 100, lastConsume: -10,
  attackCD: 0, attacking: 0, attackDir: null, hitDone: false,
  invuln: 0,
  yaw: Math.PI,
  armL: null, armR: null, wings: null, slash: null,
  mats: {},   // cloth / accent / hair 材質引用
};

/* =========================================================
   建立 mesh
   ========================================================= */
(function buildMesh() {
  const skinMat   = new THREE.MeshStandardMaterial({ color: 0xffd7b5, roughness: 0.75 });
  const clothMat  = new THREE.MeshStandardMaterial({ color: 0xe3f4ff, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x3ba9ff, roughness: 0.5, metalness: 0.15 });
  const hairMat   = new THREE.MeshStandardMaterial({ color: 0x3a4a6b, roughness: 0.85 });

  // 存引用，供角色切換改色
  player.mats = { cloth: clothMat, accent: accentMat, hair: hairMat };

  /* 身體 */
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 6, 16), clothMat);
  body.position.y = 1.02;
  body.castShadow = true;
  player.avatar.add(body);

  /* 裙擺 */
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.63, 0.68, 20, 1, true), accentMat);
  skirt.position.y = 0.74;
  skirt.castShadow = true;
  player.avatar.add(skirt);

  /* 頭 */
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  player.avatar.add(head);

  /* 頭髮 */
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.375, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 1.80;
  hair.castShadow = true;
  player.avatar.add(hair);

  /* 眼睛 */
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b3a55 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), eyeMat);
    eye.position.set(0.12 * sx, 1.80, 0.30);
    player.avatar.add(eye);
  }

  /* 圍巾 */
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.09, 8, 20), accentMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.50;
  player.avatar.add(scarf);

  /* 雙臂 */
  player.armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 10), clothMat);
  player.armL.position.set(-0.44, 1.12, 0);
  player.armL.castShadow = true;
  player.avatar.add(player.armL);

  player.armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 10), clothMat);
  player.armR.position.set(0.44, 1.12, 0);
  player.armR.castShadow = true;
  player.avatar.add(player.armR);

  /* 滑翔翼 */
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xcaf4ff, emissive: 0x54d8ff, emissiveIntensity: 0.75,
    transparent: true, opacity: 0.9,
    side: THREE.DoubleSide, roughness: 0.45, metalness: 0.1
  });
  const wingGeo = (dir) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.05);
    s.lineTo(1.5 * dir, 0.66);
    s.lineTo(1.08 * dir, -0.02);
    s.lineTo(1.4 * dir, -0.66);
    s.lineTo(0, -0.2);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  };
  player.wings = new THREE.Group();
  player.wings.position.set(0, 1.32, -0.3);
  player.wings.visible = false;
  player.avatar.add(player.wings);

  const wL = new THREE.Mesh(wingGeo(1), wingMat);
  wL.position.set(0.14, 0, 0);
  wL.rotation.set(0, 0.5, 0.12);
  player.wings.add(wL);

  const wR = new THREE.Mesh(wingGeo(-1), wingMat);
  wR.position.set(-0.14, 0, 0);
  wR.rotation.set(0, -0.5, -0.12);
  player.wings.add(wR);

  player.group.add(player.avatar);
  player.group.rotation.y = player.yaw;
  scene.add(player.group);

  /* 攻擊弧光 */
  const slashGeo = new THREE.TorusGeometry(1.6, 0.08, 6, 24, Math.PI * 0.9);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xaef1ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide
  });
  player.slash = new THREE.Mesh(slashGeo, slashMat);
  player.slash.visible = false;
  scene.add(player.slash);
})();

/* =========================================================
   外觀切換
   ========================================================= */
export function applyCharacterAppearance(char) {
  player.mats.cloth.color.setHex(char.cloth);
  player.mats.accent.color.setHex(char.color);
  player.mats.hair.color.setHex(char.accent);
}

/* =========================================================
   體力
   ========================================================= */
export function consume(amount) {
  player.stamina = Math.max(0, player.stamina - amount);
  player.lastConsume = performance.now() / 1000;
}

/* =========================================================
   跳躍 / 滑翔
   ========================================================= */
export function tryJumpOrGlide() {
  if (player.grounded) {
    player.velY = 10.2;
    player.grounded = false;
    player.gliding = false;
    sfx.jump();
  } else if (player.gliding) {
    player.gliding = false;
  } else if (player.velY < 0 && player.stamina > 5) {
    player.gliding = true;
    consume(4);
    sfx.glide();
  }
}

/* =========================================================
   攻擊
   ========================================================= */
export function tryAttack() {
  if (player.attackCD > 0) return;
  player.attackCD = 0.42;
  player.attacking = 0.32;
  player.hitDone = false;
  sfx.swing();
  const dir = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
  player.attackDir = dir;
  player.slash.position.set(
    player.group.position.x + dir.x * 1.4,
    player.group.position.y + 1.15,
    player.group.position.z + dir.z * 1.4
  );
  player.slash.rotation.set(Math.PI / 2 + 0.4, 0, 0);
  player.slash.rotation.y = player.yaw - Math.PI / 2;
  player.slash.visible = true;
  player.slash.scale.setScalar(1);
  player.slash.material.opacity = 0.9;
}

/* =========================================================
   受擊
   ========================================================= */
export function applyDamage(amount) {
  if (player.invuln > 0) return;
  player.hp = Math.max(0, player.hp - amount);
  player.invuln = 0.6;
  sfx.hurt();
}

/* =========================================================
   每幀更新
   ========================================================= */
const _vF = new THREE.Vector3();
const _vR = new THREE.Vector3();
const _vM = new THREE.Vector3();
let bobT = 0;

function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function updatePlayer(dt, time) {
  /* ---------- 輸入 ---------- */
  let ix = stickVec.x, iy = stickVec.y;
  if (keys.has('KeyW') || keys.has('ArrowUp'))    iy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown'))  iy += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft'))  ix -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  const m = Math.hypot(ix, iy);
  if (m > 1) { ix /= m; iy /= m; }
  const stickMag = Math.hypot(stickVec.x, stickVec.y);

  /* ---------- 相機基準方向 ---------- */
  _vF.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
  _vR.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
  _vM.set(0, 0, 0).addScaledVector(_vF, -iy).addScaledVector(_vR, ix);

  const moving = _vM.lengthSq() > 1e-4;
  if (_vM.lengthSq() > 1) _vM.normalize();

  /* ---------- 衝刺 ---------- */
  const shiftHeld = keys.has('ShiftLeft') || keys.has('ShiftRight');
  player.sprinting = player.grounded && !player.gliding && moving &&
    (shiftHeld || stickMag > 0.9) &&
    player.stamina > 0.5 && player.attacking <= 0;

  /* ---------- 水平移動（含升級加成） ---------- */
  const spdBonus = getSpeedBonus();
  let speed = 7.6 + spdBonus;
  if (player.gliding) speed = 8.2 + spdBonus;
  else if (player.sprinting) speed = 13.0 + spdBonus * 1.4;
  else if (!player.grounded) speed = 6.0 + spdBonus * 0.6;

  if (player.attacking > 0) speed *= 0.4;

  if (moving) {
    player.group.position.addScaledVector(_vM, speed * dt);

    const r = Math.hypot(player.group.position.x, player.group.position.z);
    if (r > 120) {
      player.group.position.x *= 120 / r;
      player.group.position.z *= 120 / r;
    }

    const targetYaw = Math.atan2(_vM.x, _vM.z);
    if (player.attacking <= 0) {
      player.yaw = lerpAngle(player.yaw, targetYaw, 1 - Math.exp(-14 * dt));
    }
    player.group.rotation.y = player.yaw;
  }

  /* ---------- 體力消耗 / 回復 ---------- */
  let consumed = false;
  if (player.sprinting) { consume(22 * dt); consumed = true; }
  if (player.gliding)   { consume(12 * dt); consumed = true; }
  if (player.gliding && player.stamina <= 0) player.gliding = false;

  if (!consumed && time - player.lastConsume > 0.7 && player.stamina < player.maxStamina) {
    player.stamina = Math.min(player.maxStamina, player.stamina + 28 * dt);
  }

  /* ---------- 垂直物理 ---------- */
  if (!player.grounded) {
    if (player.gliding) {
      player.velY = THREE.MathUtils.lerp(player.velY, -1.8, 1 - Math.exp(-7 * dt));
    } else {
      player.velY += -26 * dt;
      if (player.velY < -42) player.velY = -42;
    }
    player.group.position.y += player.velY * dt;

    if (player.group.position.y <= 0) {
  player.group.position.y = 0;
  player.velY = 0;
  const wasAirborne = !player.grounded;
  player.grounded = true;
  player.gliding = false;
  if (wasAirborne) sfx.land();
}
  }

  /* ---------- 攻擊計時 + 弧光 ---------- */
  if (player.attackCD > 0) player.attackCD -= dt;
  if (player.attacking > 0) {
    player.attacking -= dt;
    const t = 1 - player.attacking / 0.32;
    player.slash.scale.setScalar(1 + t * 0.6);
    player.slash.material.opacity = 0.9 * (1 - t);
    if (player.attacking <= 0) player.slash.visible = false;
  }

  /* ---------- 無敵 ---------- */
  if (player.invuln > 0) player.invuln -= dt;

  /* ---------- 角色動畫 ---------- */
  if (player.grounded) {
    bobT += dt * (moving ? 12 : 5);
    player.avatar.position.y = moving ? Math.abs(Math.sin(bobT)) * 0.09 : Math.sin(bobT) * 0.015;
  } else {
    player.avatar.position.y = THREE.MathUtils.lerp(player.avatar.position.y, 0, 1 - Math.exp(-10 * dt));
  }

  player.avatar.rotation.x = THREE.MathUtils.lerp(
    player.avatar.rotation.x,
    player.gliding ? 0.24 : 0,
    1 - Math.exp(-8 * dt)
  );

  /* ---------- 攻擊手臂擺動 ---------- */
  if (player.attacking > 0) {
    const t = 1 - player.attacking / 0.32;
    const swing = Math.sin(t * Math.PI);
    player.armR.rotation.x = -1.6 * swing;
    player.armR.rotation.z = 0.3 * swing;
  } else {
    player.armR.rotation.x = 0;
    player.armR.rotation.z = 0;
  }

  /* ---------- 滑翔翼展開 ---------- */
  const targetWing = player.gliding ? 1 : 0;
  const ws = THREE.MathUtils.lerp(
    player.wings.scale.x || 0.001,
    targetWing,
    1 - Math.exp(-12 * dt)
  );
  player.wings.scale.setScalar(Math.max(0.001, ws));
  player.wings.visible = ws > 0.02;
  if (player.wings.visible) {
    player.wings.rotation.z = Math.sin(time * 8) * 0.07 * ws;
  }
}
