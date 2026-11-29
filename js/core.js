import * as THREE from 'three';

/* ---------- 渲染器 ---------- */
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

/* ---------- 場景 ---------- */
export const SKY = 0x9fd4ff;
export const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 85, 200);

export const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 800);

/* ---------- 燈光 ---------- */
scene.add(new THREE.HemisphereLight(0xd4ecff, 0x3c6b3c, 1.15));
export const sun = new THREE.DirectionalLight(0xfff0d2, 2.4);
sun.position.set(45, 75, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
const SD = 62;
sun.shadow.camera.left = -SD;
sun.shadow.camera.right = SD;
sun.shadow.camera.top = SD;
sun.shadow.camera.bottom = -SD;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 240;
sun.shadow.bias = -0.0009;
scene.add(sun, sun.target);

/* ---------- 鍵盤 ---------- */
export const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

/* ---------- 虛擬搖桿 ---------- */
const stickEl = document.getElementById('stick');
const knobEl = document.getElementById('knob');
export const stickVec = { x: 0, y: 0 };
let stickId = null;
const STICK_R = 44;

function center() {
  const r = stickEl.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
function applyStick(e) {
  const c = center();
  let dx = e.clientX - c.x;
  let dy = e.clientY - c.y;
  const len = Math.hypot(dx, dy);
  if (len > STICK_R) { dx = (dx / len) * STICK_R; dy = (dy / len) * STICK_R; }
  knobEl.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
  stickVec.x = dx / STICK_R;
  stickVec.y = dy / STICK_R;
}
stickEl.addEventListener('pointerdown', (e) => {
  if (stickId !== null) return;
  stickId = e.pointerId;
  stickEl.setPointerCapture(e.pointerId);
  applyStick(e);
  e.preventDefault();
});
stickEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stickId) return;
  applyStick(e);
  e.preventDefault();
});
function releaseStick(e) {
  if (e.pointerId !== stickId) return;
  stickId = null;
  stickVec.x = 0; stickVec.y = 0;
  knobEl.style.transform = 'translate(0,0)';
}
stickEl.addEventListener('pointerup', releaseStick);
stickEl.addEventListener('pointercancel', releaseStick);
stickEl.addEventListener('lostpointercapture', releaseStick);

/* ---------- 拖拽轉視角 ---------- */
export const cam = { yaw: 0, pitch: 0.42, dist: 8.8 };
let lookId = null, lastX = 0, lastY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (lookId !== null) return;
  lookId = e.pointerId;
  lastX = e.clientX; lastY = e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookId) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  cam.yaw -= dx * 0.0045;
  cam.pitch = Math.max(0.02, Math.min(1.15, cam.pitch + dy * 0.0035));
  e.preventDefault();
});
function releaseLook(e) { if (e.pointerId === lookId) lookId = null; }
renderer.domElement.addEventListener('pointerup', releaseLook);
renderer.domElement.addEventListener('pointercancel', releaseLook);

/* ---------- 防縮放 / 選單 ---------- */
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- resize ---------- */
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight);
});
