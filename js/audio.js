/* =========================================================
   程序化音效引擎（Web Audio API）
   不依赖外部音频文件，GitHub Pages 上零资源加载
   ========================================================= */

let ctx = null;
let unlocked = false;
let masterGain = null;
let sfxGain = null;
let bgmGain = null;
let bgmStarted = false;

const settings = {
  sfxVolume: 0.6,
  bgmVolume: 0.22,
  muted: false,
};

export function getAudioSettings() { return { ...settings }; }

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  masterGain = ctx.createGain();
  masterGain.gain.value = 1;
  masterGain.connect(ctx.destination);

  sfxGain = ctx.createGain();
  sfxGain.gain.value = settings.sfxVolume;
  sfxGain.connect(masterGain);

  bgmGain = ctx.createGain();
  bgmGain.gain.value = settings.bgmVolume;
  bgmGain.connect(masterGain);
}

export function unlockAudio() {
  initAudio();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  if (!unlocked) {
    unlocked = true;
    startBGM();
  }
}

export function toggleMute() {
  settings.muted = !settings.muted;
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(settings.muted ? 0 : 1, ctx.currentTime, 0.05);
  }
  return settings.muted;
}
export function isMuted() { return settings.muted; }

/* ---------- 底層合成 ---------- */
function playOsc(type, freq, dur, peak = 0.4, freqEnd = null, detune = 0) {
  if (!ctx || settings.muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
  osc.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(sfxGain);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function playNoise(dur, peak = 0.3, filterFreq = 1000, filterType = 'highpass', sweepTo = null) {
  if (!ctx || settings.muted) return;
  const t = ctx.currentTime;
  const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(sfxGain);
  src.start(t);
  src.stop(t + dur + 0.05);
}

/* ---------- 音效庫 ---------- */
export const sfx = {
  swing() { playNoise(0.12, 0.22, 1800, 'highpass', 400); },

  hit() {
    playOsc('sine', 180, 0.12, 0.45, 60);
    playNoise(0.06, 0.28, 3000, 'highpass', 800);
  },

  hitStrong() {
    playOsc('sine', 140, 0.18, 0.6, 40);
    playNoise(0.1, 0.38, 2500, 'highpass', 500);
  },

  skill(element) {
    switch (element) {
      case 'hydro':
        playOsc('sine', 660, 0.35, 0.3, 330);
        playOsc('sine', 990, 0.3, 0.15, 660);
        break;
      case 'pyro':
        playNoise(0.3, 0.32, 500, 'lowpass', 200);
        playOsc('sawtooth', 220, 0.3, 0.18, 110);
        break;
      case 'cryo':
        playOsc('triangle', 1200, 0.4, 0.24, 1800);
        playOsc('sine', 1600, 0.3, 0.14, 2200);
        break;
      case 'electro':
        playOsc('square', 300, 0.2, 0.22, 200);
        playNoise(0.15, 0.18, 4000, 'highpass', 1000);
        break;
    }
  },

  pickup() {
    playOsc('sine', 880, 0.08, 0.28);
    setTimeout(() => playOsc('sine', 1320, 0.1, 0.24), 60);
  },

  jump() { playOsc('sine', 300, 0.15, 0.2, 600); },
  land() {
    playOsc('sine', 120, 0.1, 0.28, 60);
    playNoise(0.05, 0.18, 800, 'lowpass', 300);
  },
  glide() { playOsc('sine', 400, 0.4, 0.14, 800); },
  hurt() { playOsc('sawtooth', 200, 0.15, 0.28, 100); },
  death() { playOsc('sawtooth', 400, 0.5, 0.3, 80); },

  upgrade() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => playOsc('sine', f, 0.2, 0.28), i * 70));
  },

  switchChar() {
    playOsc('sine', 660, 0.08, 0.24);
    setTimeout(() => playOsc('sine', 990, 0.08, 0.2), 50);
  },

  reaction() {
    playOsc('sine', 400, 0.1, 0.3, 800);
    setTimeout(() => playOsc('sine', 800, 0.15, 0.24, 1200), 60);
  },

  save() {
    playOsc('sine', 784, 0.08, 0.2);
    setTimeout(() => playOsc('sine', 1046, 0.12, 0.22), 60);
  },
};

/* ---------- BGM：低音量環境 pad ---------- */
function startBGM() {
  if (bgmStarted || !ctx) return;
  bgmStarted = true;

  const t = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 600;
  const g = ctx.createGain();
  g.gain.value = 0.06;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sine';
  osc2.type = 'sine';
  osc1.frequency.value = 130.81;
  osc2.frequency.value = 196.00;
  osc1.detune.value = -4;
  osc2.detune.value = 4;

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(g).connect(bgmGain);
  osc1.start(t);
  osc2.start(t);
}
