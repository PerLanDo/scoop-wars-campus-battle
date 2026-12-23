import type { PowerKind } from '../../shared/powers';
import { getSettings, onSettingsChange } from './settings';

/** Small procedural sound kit: no audio files to download. */
const BGM_LEVEL = 0.24;
let ctx: AudioContext | null = null;
let out: GainNode;
let sfxGain: GainNode;
let bgmGain: GainNode;
let noise: AudioBuffer;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch { /* storage blocked */ }

function applyVolumes() {
  if (!ctx) return;
  const s = getSettings();
  out.gain.value = muted ? 0 : 0.35;
  if (sfxGain) sfxGain.gain.setTargetAtTime(muted ? 0 : s.sfxVol / 100, ctx.currentTime, 0.03);
  if (bgmGain) bgmGain.gain.setTargetAtTime(muted ? 0 : BGM_LEVEL * (s.bgmVol / 100), ctx.currentTime, 0.04);
}
onSettingsChange(() => applyVolumes());

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem('muted', m ? '1' : '0'); } catch { /* storage blocked */ }
  applyVolumes();
}
/** Must be called from a tap or click, or browsers keep audio locked. */
export function unlockAudio() {
  if (ctx) {
    void ctx.resume();
    applyVolumes();
    if (wantedMode !== 'none') startScheduler();
    return;
  }
  ctx = new AudioContext({ latencyHint: 'interactive' });
  const s = getSettings();
  out = ctx.createGain();
  out.gain.value = muted ? 0 : 0.35;
  sfxGain = ctx.createGain();
  sfxGain.gain.value = muted ? 0 : s.sfxVol / 100;
  bgmGain = ctx.createGain();
  bgmGain.gain.value = muted ? 0 : BGM_LEVEL * (s.bgmVol / 100);
  const limit = ctx.createDynamicsCompressor(); // keeps a big fight loud without crackling
  sfxGain.connect(out);
  bgmGain.connect(out);
  out.connect(limit).connect(ctx.destination);
  applyVolumes();
  noise = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (!muted) void ctx.resume();
  });
  window.addEventListener('pagehide', () => { if (ctx) void ctx.suspend(); });
  if (wantedMode !== 'none') startScheduler();
}

function env(vol: number, dur: number, delay: number) {
  const g = ctx!.createGain(), t = ctx!.currentTime + delay;
  g.gain.setValueAtTime(Math.max(0.0001, vol), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(sfxGain);
  return { g, t };
}
function swellEnv(vol: number, dur: number, delay: number, attack = 0.02) {
  const g = ctx!.createGain(), t = ctx!.currentTime + delay;
  const atk = Math.min(attack, dur * 0.45);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.max(0.004, atk));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(sfxGain);
  return { g, t };
}
function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0) {
  if (!ctx || muted) return;
  const { g, t } = env(vol, dur, delay), o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, from), t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  o.connect(g); o.start(t); o.stop(t + dur);
}
function voice(
  type: OscillatorType,
  from: number,
  to: number,
  dur: number,
  vol: number,
  delay = 0,
  attack = 0.015,
  filterFreq?: number,
) {
  if (!ctx || muted) return;
  const { g, t } = swellEnv(vol, dur, delay, attack), o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, from), t);
  if (from !== to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  if (filterFreq) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filterFreq, t);
    f.Q.value = 1.1;
    o.connect(f); f.connect(g);
  } else {
    o.connect(g);
  }
  o.start(t); o.stop(t + dur + 0.01);
}
function hiss(freq: number, dur: number, vol: number, delay = 0) {
  if (!ctx || muted) return;
  const { g, t } = env(vol, dur, delay), s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  s.connect(f); f.connect(g); s.start(t); s.stop(t + dur);
}
function hissSweep(
  fromFreq: number,
  toFreq: number,
  dur: number,
  vol: number,
  delay = 0,
  q = 1.2,
  filterType: BiquadFilterType = 'bandpass',
) {
  if (!ctx || muted) return;
  const { g, t } = swellEnv(vol, dur, delay, Math.min(0.025, dur * 0.25));
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise;
  if (dur > 1.1) s.loop = true;
  f.type = filterType;
  f.frequency.setValueAtTime(Math.max(40, fromFreq), t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t + dur);
  f.Q.value = q;
  s.connect(f); f.connect(g); s.start(t); s.stop(t + dur + 0.01);
}
function chord(
  type: OscillatorType,
  freqs: number[],
  dur: number,
  vol: number,
  delay = 0,
  stagger = 0,
  attack = 0.015,
  filterFreq?: number,
) {
  freqs.forEach((f, idx) => voice(type, f, f, dur, vol, delay + idx * stagger, attack, filterFreq));
}

export type AnnounceTier = 'first' | 'double' | 'triple' | 'rampage' | 'shutdown';

/** `v` is 0..1, already reduced for distance. */
export const sfx = {
  shot(type: string, v: number) {
    if (v < 0.05) return;
    const r = 0.94 + Math.random() * 0.12; // no two shots sound quite the same
    // A sharp crack, the weapon's own voice, a thump underneath, and for the big ones an echo off the buildings.
    switch (type) {
      case 'rocket':
        hiss(1800, 0.05, 0.6 * v); hiss(420, 0.35, 0.55 * v); tone('sawtooth', 170 * r, 48, 0.28, 0.32 * v); tone('sine', 105 * r, 34, 0.3, 0.75 * v); hiss(300, 0.5, 0.14 * v, 0.16); break;
      case 'sniper':
        hiss(4200, 0.035, 0.8 * v); hiss(1700, 0.12, 0.5 * v); tone('sawtooth', 1700 * r, 110, 0.18, 0.16 * v); tone('sine', 150 * r, 42, 0.22, 0.65 * v); hiss(1100, 0.4, 0.13 * v, 0.13); break;
      case 'spread':
        hiss(2600, 0.04, 0.7 * v); hiss(850, 0.16, 0.6 * v); tone('triangle', 330 * r, 70, 0.14, 0.4 * v); tone('sine', 120 * r, 45, 0.16, 0.5 * v); hiss(2200, 0.04, 0.12 * v, 0.2); break;
      case 'pierce':
        hiss(1500, 0.05, 0.25 * v); tone('square', 210 * r, 420 * r, 0.13, 0.12 * v); tone('sine', 320 * r, 680 * r, 0.2, 0.34 * v); tone('sine', 120 * r, 60, 0.12, 0.4 * v); break;
      case 'slow':
        hiss(2200, 0.04, 0.3 * v); tone('sine', 820 * r, 150, 0.24, 0.32 * v); tone('triangle', 410 * r, 90, 0.2, 0.2 * v); tone('sine', 110 * r, 50, 0.14, 0.4 * v); break;
      case 'leech':
        hiss(3600, 0.05, 0.45 * v); tone('triangle', 1250 * r, 380, 0.08, 0.2 * v); tone('sine', 160 * r, 60, 0.09, 0.4 * v); break;
      default:
        hiss(3200, 0.035, 0.4 * v); tone('sawtooth', 1150 * r, 200, 0.08, 0.12 * v); tone('sine', 190 * r, 65, 0.07, 0.4 * v);
        hiss(3000, 0.03, 0.26 * v, 0.05); tone('sawtooth', 1050 * r, 200, 0.07, 0.08 * v, 0.05); // the second pistol
    }
  },
  /** One of our shots did damage. */
  hit: (strong: boolean) => { hiss(2600, 0.04, 0.4); tone('square', strong ? 1500 : 1900, strong ? 700 : 1300, 0.05, 0.11); if (strong) tone('sine', 240, 70, 0.13, 0.45); },
  /** A shot stops in a wall. */
  wall: (v: number) => { hiss(900, 0.07, 0.3 * v); tone('triangle', 240, 110, 0.05, 0.14 * v); },
  hurt: () => tone('triangle', 210, 90, 0.12, 0.45),
  boom: (v: number) => { hiss(260, 0.45, 0.9 * v); tone('sine', 130, 38, 0.4, 0.6 * v); },
  dash: (v: number) => hiss(1200, 0.18, 0.4 * v),
  pick: () => { tone('sine', 660, 680, 0.1, 0.3); tone('sine', 990, 1000, 0.16, 0.3, 0.07); },
  publish: () => {
    hiss(3200, 0.3, 0.3); hiss(2600, 0.25, 0.25, 0.12);
    [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.28, 0.32, i * 0.08));
  },
  chime: () => { tone('sine', 880, 880, 0.4, 0.2); tone('sine', 1175, 1175, 0.6, 0.18, 0.12); },
  beep: (go = false) => tone('square', go ? 880 : 440, go ? 880 : 440, go ? 0.4 : 0.12, 0.14),
  tap: () => tone('sine', 520, 700, 0.05, 0.15),

  /** Hero select entrance whoosh + college-signature stinger (indices match shared/colleges.ts COLLEGES). */
  heroPick(college: number): void {
    if (!ctx || muted) return;
    // Shared dramatic entrance whoosh
    hissSweep(320, 2600, 0.22, 0.3, 0, 1.3);
    switch (college) {
      case 0: // CCS: neon synth arpeggio + sub drop
        tone('sine', 130, 38, 0.36, 0.58, 0.03);
        [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
          voice('sawtooth', f, f, 0.24, 0.12, 0.04 + i * 0.045, 0.008, 2800);
          voice('triangle', f * 2, f * 2, 0.18, 0.08, 0.04 + i * 0.045, 0.006);
        });
        break;
      case 1: // COE: metallic wrench clang + turbine rev-up
        hiss(3400, 0.07, 0.42, 0.02);
        [740, 1185, 1690, 2380].forEach((f, i) => tone('triangle', f, f * 0.96, 0.26 - i * 0.03, 0.18, 0.02));
        tone('sine', 145, 42, 0.34, 0.58, 0.02);
        voice('sawtooth', 95, 420, 0.38, 0.16, 0.08, 0.06, 1600);
        hissSweep(450, 2200, 0.34, 0.26, 0.08, 2.2);
        break;
      case 2: // CSM: shimmering crystal glass chime + resonant swell
        chord('sine', [1046.5, 1567.98, 2093, 2637.02], 0.52, 0.14, 0.04, 0.04, 0.008);
        chord('triangle', [261.63, 392.0, 523.25], 0.55, 0.16, 0.06, 0.02, 0.12, 1800);
        hissSweep(1800, 4200, 0.32, 0.14, 0.08, 2.5);
        break;
      case 3: // CEBA: gleaming golden bell/coin chord + bass thump
        tone('sine', 120, 46, 0.28, 0.56, 0.02);
        tone('sine', 1760, 1765, 0.18, 0.22, 0.03);
        tone('sine', 2349.3, 2355, 0.34, 0.22, 0.09);
        chord('triangle', [523.25, 659.25, 783.99, 1046.5], 0.46, 0.16, 0.06, 0.03, 0.008, 3600);
        break;
      case 4: // CED: noble brass-like sawtooth triad + crisp snare hit
        hiss(2400, 0.09, 0.42, 0.03);
        tone('triangle', 220, 105, 0.08, 0.32, 0.03);
        [293.66, 369.99, 440, 587.33].forEach((f) => {
          voice('sawtooth', f, f, 0.48, 0.11, 0.06, 0.04, 2100);
          voice('sawtooth', f * 1.004, f * 1.004, 0.48, 0.08, 0.06, 0.04, 2100);
        });
        break;
      case 5: // CASS: warm electric guitar/mic feedback chord + studio pop
        tone('sine', 300, 82, 0.12, 0.44, 0.02);
        hiss(1900, 0.06, 0.36, 0.02);
        [164.81, 246.94, 329.63, 415.3, 493.88].forEach((f, i) => {
          voice('sawtooth', f, f, 0.44, 0.09, 0.05 + i * 0.018, 0.01, 1750);
          voice('triangle', f, f, 0.44, 0.1, 0.05 + i * 0.018, 0.01);
        });
        voice('sine', 1318.5, 1340, 0.36, 0.09, 0.14, 0.1);
        break;
      default: // 6 = CHS: angelic bright harp/pad chord + heartbeat pulse
        tone('sine', 96, 42, 0.14, 0.55, 0.02);
        tone('sine', 84, 38, 0.18, 0.44, 0.18);
        [523.25, 587.33, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) =>
          voice('triangle', f, f, 0.46, 0.11, 0.04 + i * 0.045, 0.008));
        chord('sine', [392, 587.33, 783.99], 0.58, 0.11, 0.06, 0, 0.12);
        break;
    }
  },

  /** Mobile Legends style "READY / LOCK IN" heavy metallic lock thud + rising 3-note confirmation chime. */
  lockIn(): void {
    if (!ctx || muted) return;
    // Heavy metallic lock bolt + sub impact
    tone('sine', 140, 36, 0.3, 0.68);
    tone('square', 920, 410, 0.06, 0.16);
    tone('triangle', 1480, 980, 0.09, 0.22, 0.01);
    hiss(2900, 0.06, 0.42);
    // Rising triumphant 3-note confirmation chime
    [783.99, 987.77, 1174.66].forEach((f, i) => {
      const d = 0.09 + i * 0.08;
      voice('triangle', f, f, 0.38, 0.22, d, 0.008);
      voice('sine', f * 2, f * 2, 0.3, 0.11, d + 0.01, 0.008);
    });
    voice('sawtooth', 587.33, 587.33, 0.42, 0.1, 0.25, 0.02, 2400);
  },

  /** 7 unique Special Issue ultimate sounds tailored per college (indices match shared/colleges.ts COLLEGES). */
  ult(college: number): void {
    if (!ctx || muted) return;
    tone('sine', 120, 34, 0.42, 0.55); // shared dramatic low punch
    switch (college) {
      case 0: // CCS (EMP Barrage): cyber laser discharge
        hissSweep(4400, 520, 0.44, 0.52, 0, 1.4);
        voice('sawtooth', 420, 2200, 0.12, 0.18, 0, 0.01, 3600);
        tone('sawtooth', 1650, 140, 0.34, 0.22, 0.07);
        tone('square', 980, 220, 0.26, 0.14, 0.12);
        [1320, 1760, 1100].forEach((f, i) => tone('sine', f, f * 0.45, 0.14, 0.16, 0.06 + i * 0.07));
        break;
      case 1: // COE (Shockwave Slam): hydraulic railgun cannon + anvil slam
        hissSweep(550, 2900, 0.13, 0.4, 0, 1.8);
        hiss(320, 0.55, 0.72, 0.08);
        tone('sine', 170, 28, 0.52, 0.72, 0.07);
        tone('sawtooth', 240, 44, 0.36, 0.26, 0.08);
        [680, 1120, 1780].forEach((f) => tone('triangle', f, f * 0.85, 0.34, 0.15, 0.08));
        break;
      case 2: // CSM (Gravity Nova): bubbling plasma/quantum splash + gravity drop
        hissSweep(260, 2400, 0.34, 0.38, 0, 1.9);
        [320, 480, 390, 620, 520].forEach((f, i) =>
          tone('sine', f, f * 1.9, 0.1, 0.17, 0.03 + i * 0.055));
        tone('sine', 240, 38, 0.46, 0.62, 0.22);
        chord('triangle', [783.99, 1174.66, 1567.98], 0.48, 0.12, 0.24, 0.03, 0.01);
        break;
      case 3: // CEBA (Market Overdrive): golden shockwave cash-burst
        hissSweep(900, 3800, 0.28, 0.34, 0, 1.2);
        [1318.5, 1567.98, 1975.53, 2349.32, 2637.02].forEach((f, i) =>
          tone('sine', f, f * 1.01, 0.28, 0.18, i * 0.045));
        chord('sawtooth', [523.25, 659.25, 783.99], 0.42, 0.13, 0.05, 0.02, 0.02, 2600);
        break;
      case 4: // CED (Beacon Flash): radiant bell/scroll blast
        hissSweep(1200, 5200, 0.32, 0.48, 0, 1.1);
        chord('triangle', [440, 659.25, 880, 1108.73, 1318.51], 0.62, 0.16, 0.03, 0.025, 0.008);
        voice('sine', 1760, 2637, 0.42, 0.14, 0.06, 0.02);
        break;
      case 5: // CASS (Spotlight Burst): sonic megaphone boom + echo
        hiss(1400, 0.22, 0.48, 0.01);
        voice('sawtooth', 392, 523.25, 0.24, 0.22, 0, 0.01, 1800);
        voice('square', 196, 261.63, 0.22, 0.14, 0, 0.01, 1200);
        // Two decaying sonic echo rings
        voice('sawtooth', 523.25, 493.88, 0.2, 0.13, 0.18, 0.01, 1600);
        hiss(1600, 0.14, 0.22, 0.18);
        voice('sawtooth', 523.25, 440, 0.22, 0.07, 0.34, 0.01, 1300);
        hiss(1600, 0.12, 0.11, 0.34);
        break;
      default: // 6 = CHS (Vital Shield): harmonic healing dome chime
        hissSweep(450, 1900, 0.38, 0.2, 0, 1.5);
        chord('sine', [349.23, 440, 523.25, 659.25, 783.99, 1046.5], 0.68, 0.13, 0.02, 0.04, 0.03);
        chord('triangle', [698.46, 1046.5, 1318.51], 0.56, 0.1, 0.12, 0.04, 0.02);
        break;
    }
  },

  /** Escalating kill confirmation chord whose pitch and harmonics climb with streak (1..5+). */
  kill(streak: number): void {
    if (!ctx || muted) return;
    const lvl = Math.max(1, Math.min(6, Math.floor(streak || 1)));
    const semis = [0, 2, 4, 5, 7, 9][lvl - 1];
    const mult = 2 ** (semis / 12);
    const root = 440 * mult;
    // Snappy confirmation punch
    hiss(2600 + lvl * 220, 0.06, 0.34);
    tone('sine', 150, 48, 0.18, 0.45);
    // Core rising power chord
    voice('triangle', root, root, 0.28, 0.24, 0.01, 0.008);
    voice('triangle', root * 1.5, root * 1.5, 0.32, 0.22, 0.05, 0.008);
    if (lvl >= 2) voice('sine', root * 2, root * 2, 0.34, 0.18, 0.09, 0.008);
    if (lvl >= 3) voice('sawtooth', root * 1.25, root * 1.25, 0.36, 0.12, 0.07, 0.015, 2600);
    if (lvl >= 4) {
      voice('sawtooth', root * 2, root * 2, 0.4, 0.11, 0.11, 0.015, 3200);
      voice('sine', root * 2.5, root * 2.5, 0.38, 0.14, 0.14, 0.008);
    }
    if (lvl >= 5) voice('sine', root * 3, root * 3, 0.44, 0.12, 0.18, 0.008);
  },

  /** Dramatic MLBB-style announcer impact swoosh + brassy/epic chord tailored per tier. */
  announce(tier: AnnounceTier): void {
    if (!ctx || muted) return;
    switch (tier) {
      case 'first':
        hissSweep(500, 3800, 0.22, 0.4, 0, 1.3);
        tone('sine', 160, 42, 0.32, 0.62, 0.04);
        hiss(2500, 0.08, 0.42, 0.05);
        chord('sawtooth', [293.66, 440, 587.33, 739.99], 0.55, 0.13, 0.05, 0.025, 0.02, 2600);
        voice('triangle', 880, 1174.66, 0.38, 0.2, 0.11, 0.01);
        break;
      case 'double':
        hissSweep(400, 3200, 0.24, 0.36, 0, 1.2);
        tone('sine', 140, 44, 0.24, 0.55, 0.03);
        chord('sawtooth', [261.63, 392, 523.25], 0.22, 0.13, 0.04, 0, 0.015, 2200);
        chord('sawtooth', [293.66, 440, 587.33, 739.99], 0.48, 0.14, 0.18, 0.015, 0.015, 2800);
        voice('sine', 1174.66, 1174.66, 0.38, 0.15, 0.22, 0.01);
        break;
      case 'triple':
        hissSweep(350, 4200, 0.28, 0.42, 0, 1.1);
        tone('sine', 150, 40, 0.3, 0.6, 0.03);
        chord('sawtooth', [261.63, 392], 0.18, 0.12, 0.04, 0, 0.012, 2200);
        chord('sawtooth', [293.66, 440], 0.18, 0.13, 0.16, 0, 0.012, 2500);
        chord('sawtooth', [329.63, 493.88, 659.25, 830.61], 0.56, 0.14, 0.28, 0.015, 0.02, 3100);
        hiss(4600, 0.32, 0.22, 0.28);
        break;
      case 'rampage':
        hissSweep(240, 4800, 0.36, 0.48, 0, 1.0);
        tone('sine', 175, 32, 0.48, 0.72, 0.04);
        hiss(4800, 0.45, 0.26, 0.26);
        [261.63, 329.63, 392, 523.25].forEach((f, i) => {
          const d = 0.05 + i * 0.095;
          voice('sawtooth', f, f, 0.52, 0.13, d, 0.02, 2900);
          voice('sawtooth', f * 1.005, f * 1.005, 0.52, 0.09, d, 0.02, 2900);
          voice('triangle', f * 2, f * 2, 0.45, 0.12, d + 0.01, 0.01);
        });
        chord('sine', [1046.5, 1318.51, 1567.98, 2093], 0.6, 0.1, 0.34, 0.03, 0.01);
        break;
      case 'shutdown':
        hissSweep(2200, 260, 0.34, 0.45, 0, 1.3);
        tone('sine', 165, 28, 0.58, 0.76, 0.02);
        chord('sawtooth', [130.81, 155.56, 185, 261.63], 0.55, 0.13, 0.04, 0, 0.02, 1350);
        // Resonant metallic gong partials
        [196, 311.13, 466.16, 659.25, 932.33].forEach((f, i) =>
          voice('triangle', f, f * 0.985, 0.95 - i * 0.1, 0.16 / (1 + i * 0.25), 0.05, 0.01));
        break;
    }
  },

  /** Visceral self-KO sub-bass drop + crystalline shatter noise + descending power-down sweep. */
  death(): void {
    if (!ctx || muted) return;
    tone('sine', 155, 28, 0.56, 0.74);
    hiss(3800, 0.16, 0.52);
    hiss(5400, 0.22, 0.38, 0.04);
    [2200, 3100, 1850, 2750, 3600].forEach((f, i) =>
      tone('triangle', f, f * 0.72, 0.08, 0.16, 0.015 + i * 0.032));
    voice('sawtooth', 420, 56, 0.54, 0.2, 0.05, 0.01, 1400);
    voice('triangle', 640, 92, 0.5, 0.16, 0.06, 0.01);
  },

  /** Triumphant 5-note major orchestral-synth fanfare + sparkling shimmer arpeggio. */
  victory(): void {
    if (!ctx || muted) return;
    const notes: [freq: number, delay: number, dur: number][] = [
      [523.25, 0.0, 0.2],
      [659.25, 0.12, 0.2],
      [783.99, 0.24, 0.22],
      [987.77, 0.37, 0.22],
      [1046.5, 0.5, 0.78],
    ];
    notes.forEach(([f, d, dur]) => {
      voice('sawtooth', f, f, dur, 0.14, d, 0.02, 2800);
      voice('sawtooth', f * 1.004, f * 1.004, dur, 0.1, d, 0.02, 2800);
      voice('triangle', f * 0.5, f * 0.5, dur, 0.14, d, 0.02);
    });
    // Rich finale chord + cymbal swell
    chord('triangle', [261.63, 392, 523.25, 659.25], 0.85, 0.13, 0.5, 0, 0.04, 2400);
    hissSweep(1800, 5600, 0.55, 0.18, 0.48, 0.9);
    // Sparkling shimmer arpeggio
    [1567.98, 2093, 2637.02, 3135.96].forEach((f, i) =>
      voice('sine', f, f, 0.38, 0.1, 0.56 + i * 0.065, 0.008));
  },

  /** Moody descending minor cadence + low resonant thud. */
  defeat(): void {
    if (!ctx || muted) return;
    const notes: [freq: number, delay: number, dur: number][] = [
      [392.0, 0.0, 0.28],
      [349.23, 0.22, 0.28],
      [311.13, 0.44, 0.3],
      [293.66, 0.68, 0.3],
      [261.63, 0.92, 0.75],
    ];
    notes.forEach(([f, d, dur]) => {
      voice('triangle', f, f * 0.992, dur, 0.2, d, 0.03, 1500);
      voice('sawtooth', f * 0.5, f * 0.496, dur, 0.1, d, 0.04, 900);
    });
    chord('triangle', [130.81, 155.56, 196], 0.8, 0.14, 0.92, 0, 0.05, 1100);
    tone('sine', 98, 32, 0.52, 0.56, 0.92);
  },

  /** Crisp upward teleport shimmer + soft confirmation ping. */
  respawn(): void {
    if (!ctx || muted) return;
    hissSweep(550, 4200, 0.26, 0.24, 0, 1.6);
    voice('sine', 330, 1320, 0.24, 0.2, 0, 0.015);
    voice('triangle', 495, 1480, 0.22, 0.12, 0.02, 0.015);
    voice('sine', 880, 880, 0.22, 0.18, 0.16, 0.006);
    voice('sine', 1318.51, 1318.51, 0.34, 0.2, 0.23, 0.006);
  },

  /** Energetic charged-up twin chime signaling Special Issue is at 100%. */
  ultReady(): void {
    if (!ctx || muted) return;
    voice('triangle', 360, 740, 0.14, 0.16, 0, 0.01);
    voice('sine', 1318.51, 1318.51, 0.26, 0.22, 0.08, 0.006);
    voice('triangle', 659.25, 659.25, 0.24, 0.12, 0.08, 0.006);
    voice('sine', 1975.53, 1975.53, 0.42, 0.24, 0.17, 0.006);
    voice('triangle', 987.77, 987.77, 0.36, 0.14, 0.17, 0.006);
  },

  /** Gentle soft upward crystalline heal blip (quiet so periodic healing never annoys). */
  healPulse(): void {
    if (!ctx || muted) return;
    voice('sine', 587.33, 880, 0.15, 0.11, 0, 0.015);
    voice('sine', 1174.66, 1318.51, 0.18, 0.08, 0.045, 0.015);
  },

  /** Quick whistling launch + crisp crackling pop burst for podium fireworks. */
  firework(): void {
    if (!ctx || muted) return;
    const r = 0.9 + Math.random() * 0.22;
    // Whistling launch
    voice('sine', 640 * r, 1950 * r, 0.22, 0.12, 0, 0.02);
    hissSweep(1400, 3400, 0.2, 0.1, 0, 2.4);
    // Crisp aerial pop burst
    tone('sine', 185 * r, 44, 0.22, 0.44, 0.23);
    hiss(950, 0.16, 0.38, 0.23);
    // Staggered crackling sparkles
    for (let i = 0; i < 5; i++) {
      const d = 0.28 + i * 0.045 + Math.random() * 0.03;
      hiss(3200 + Math.random() * 2400, 0.035, 0.18, d);
      tone('sine', 1800 + Math.random() * 1400, 1200, 0.04, 0.07, d);
    }
  },

  /** Crisp countdown tick (sharper higher double-blip when urgent === true for final 5 seconds). */
  countdownTick(urgent = false): void {
    if (!ctx || muted) return;
    if (urgent) {
      hiss(3800, 0.025, 0.18);
      tone('sine', 1320, 1280, 0.06, 0.22);
      tone('square', 1320, 1280, 0.045, 0.07);
      tone('sine', 1760, 1720, 0.08, 0.24, 0.065);
      tone('square', 1760, 1720, 0.055, 0.08, 0.065);
    } else {
      hiss(3000, 0.022, 0.12);
      tone('triangle', 880, 660, 0.065, 0.2);
    }
  },

  /** Distinct, crisp, joyful arcade pickup sound per arena power-up kind. */
  powerUp(kind: PowerKind): void {
    if (!ctx || muted) return;
    switch (kind) {
      case 'shield': // crystal barrier chime
        hissSweep(1400, 4600, 0.22, 0.16, 0, 2.2);
        chord('sine', [783.99, 1046.5, 1318.51, 1567.98], 0.46, 0.16, 0.01, 0.032, 0.006);
        chord('triangle', [523.25, 783.99], 0.38, 0.12, 0.03, 0.02, 0.02, 2400);
        break;
      case 'power': // fiery power-chord surge
        tone('sine', 145, 42, 0.26, 0.56);
        hissSweep(380, 2900, 0.24, 0.28, 0, 1.4);
        [220, 329.63, 440, 659.25].forEach((f, i) => {
          voice('sawtooth', f, f * 1.02, 0.36, 0.12, 0.02 + i * 0.022, 0.01, 2800);
          voice('triangle', f * 2, f * 2, 0.24, 0.09, 0.04 + i * 0.022, 0.008);
        });
        break;
      case 'rapid': // electric double-zip arpeggio
        hiss(3600, 0.04, 0.22);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone('square', f, f * 1.04, 0.065, 0.09, i * 0.032);
          tone('triangle', f * 2, f * 2.02, 0.075, 0.11, i * 0.032);
        });
        [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
          tone('square', f, f * 1.03, 0.08, 0.09, 0.15 + i * 0.032);
          tone('sine', f * 2, f * 2, 0.12, 0.13, 0.15 + i * 0.032);
        });
        break;
      case 'haste': // breezy upward whoosh + sparkle
        hissSweep(600, 4800, 0.3, 0.3, 0, 1.7);
        voice('sine', 392, 1174.66, 0.24, 0.2, 0, 0.015);
        [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) =>
          voice('sine', f, f * 1.02, 0.22, 0.13, 0.09 + i * 0.04, 0.005));
        break;
      case 'armor': // resonant metallic fortify chime
        tone('sine', 130, 40, 0.3, 0.58);
        hiss(2600, 0.06, 0.28);
        [392, 587.33, 880, 1174.66].forEach((f, i) => {
          voice('triangle', f, f * 0.996, 0.52 - i * 0.05, 0.17, 0.015 + i * 0.028, 0.006);
          voice('sine', f * 1.5, f * 1.495, 0.36, 0.08, 0.02 + i * 0.028, 0.006);
        });
        break;
      case 'ult': // heroic radiant swell
        tone('sine', 140, 48, 0.34, 0.52);
        hissSweep(900, 5200, 0.36, 0.24, 0, 1.3);
        chord('sawtooth', [261.63, 392, 523.25], 0.48, 0.11, 0.02, 0.02, 0.04, 2600);
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) =>
          voice('triangle', f, f, 0.42, 0.14, 0.03 + i * 0.042, 0.008));
        break;
    }
  },

  /** Dramatic "TIME'S UP / PRESS DEADLINE!" gong + brassy finale flourish played right before podium. */
  matchFinish(): void {
    if (!ctx || muted) return;
    // Deep resonant deadline gong + shimmering cymbal crash
    tone('sine', 125, 34, 0.85, 0.72);
    hissSweep(1400, 5200, 0.65, 0.3, 0, 0.8);
    [196, 293.66, 415.3, 587.33, 830.61].forEach((f, i) =>
      voice('triangle', f, f * 0.99, 1.05 - i * 0.1, 0.17 / (1 + i * 0.22), 0.01, 0.008));

    // Crisp brassy finale flourish
    const hits: [freqs: number[], delay: number, dur: number][] = [
      [[261.63, 392.0, 523.25], 0.18, 0.18],
      [[293.66, 440.0, 587.33], 0.34, 0.18],
      [[392.0, 493.88, 587.33, 783.99, 1046.5], 0.5, 0.75],
    ];
    hits.forEach(([freqs, d, dur]) => {
      freqs.forEach((f) => {
        voice('sawtooth', f, f, dur, 0.1, d, 0.018, 2900);
        voice('triangle', f * 0.5, f * 0.5, dur, 0.1, d, 0.018);
      });
    });
    chord('sine', [1046.5, 1567.98, 2093], 0.55, 0.1, 0.54, 0.04, 0.008);
  },
};

// ---------------------------------------------------------------- dynamic procedural background music
export type MusicMode = 'none' | 'lobby' | 'battle' | 'podium' | 'defeat';

const N = {
  A1: 55.0, B1: 61.74, C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, Bb1: 58.27, Bb2: 116.54,
  B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

let wantedMode: MusicMode = 'none';
let activeMode: MusicMode = 'none';
let intense = false;
let bgmTimer: number | null = null;
let nextStepAt = 0;
let stepIdx = 0;

function bgmTone(t: number, type: OscillatorType, freq: number, dur: number, vol: number, cutoff = 2400, attack = 0.008, endFreq = freq) {
  if (!ctx || !bgmGain || muted || document.hidden) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(attack, dur * 0.4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t);
  if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);

  if (cutoff > 0) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff, t);
    f.Q.value = 0.9;
    o.connect(f);
    f.connect(g);
  } else {
    o.connect(g);
  }
  g.connect(bgmGain);
  o.start(t);
  o.stop(t + dur + 0.015);
}

function bgmPad(t: number, freqs: number[], dur: number, vol: number, cutoff = 1150) {
  freqs.forEach((f) => bgmTone(t, 'sawtooth', f, dur, vol, cutoff, Math.min(0.18, dur * 0.25)));
}

function bgmKick(t: number, vol = 0.46) {
  bgmTone(t, 'sine', 132, 0.14, vol, 0, 0.004, 42);
}

function bgmSnare(t: number, vol = 0.2) {
  if (!ctx || !bgmGain || muted || document.hidden) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1850;
  f.Q.value = 0.85;
  s.connect(f);
  f.connect(g);
  g.connect(bgmGain);
  s.start(t);
  s.stop(t + 0.12);
  bgmTone(t, 'triangle', 195, 0.06, vol * 0.7, 0, 0.003, 95);
}

function bgmHat(t: number, vol = 0.085, open = false) {
  if (!ctx || !bgmGain || muted || document.hidden) return;
  const dur = open ? 0.11 : 0.032;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 6200;
  s.connect(f);
  f.connect(g);
  g.connect(bgmGain);
  s.start(t);
  s.stop(t + dur + 0.01);
}

const LOBBY_CHORDS = [
  [N.D3, N.F3, N.A3, N.C4],
  [N.Bb2, N.D3, N.F3, N.A3],
  [N.F3, N.A3, N.C4, N.E4],
  [N.C3, N.E3, N.G3, N.B3],
];
const LOBBY_BASS = [N.D2, N.Bb1, N.F2, N.C2];
const LOBBY_ARPS = [
  [N.D4, N.F4, N.A4, N.C5, N.A4, N.F4, N.D4, N.A4],
  [N.D4, N.F4, N.Bb4, N.A4, N.F4, N.D4, N.F4, N.A4],
  [N.F4, N.A4, N.C5, N.E5, N.C5, N.A4, N.F4, N.C5],
  [N.E4, N.G4, N.C5, N.B4, N.G4, N.E4, N.G4, N.B4],
];

const BATTLE_BASS = [N.E2, N.C2, N.D2, N.B1];
const BATTLE_CHORDS = [
  [N.E3, N.G3, N.B3],
  [N.C3, N.E3, N.G3],
  [N.D3, N.F3 * 1.05946, N.A3], // D major (F#3)
  [N.B2, N.D3, N.F3 * 1.05946],
];
const BATTLE_LEAD_A = [
  N.E4, 0, N.G4, 0, N.B4, 0, N.A4, N.G4, N.E4, 0, N.G4, N.A4, N.B4, 0, N.D5, 0,
  N.C5, 0, N.B4, 0, N.A4, 0, N.G4, 0, N.F4 * 1.05946, 0, N.G4, N.A4, N.B4, 0, N.G4, 0,
];
const BATTLE_LEAD_B = [
  N.E5, 0, N.D5, 0, N.B4, 0, N.G4, N.A4, N.B4, 0, N.D5, 0, N.E5, 0, N.B4, 0,
  N.C5, 0, N.D5, 0, N.E5, 0, N.D5, N.C5, N.B4, 0, N.A4, N.G4, N.F4 * 1.05946, 0, N.E4, 0,
];

const PODIUM_CHORDS = [
  [N.C3, N.E3, N.G3, N.B3],
  [N.G3, N.B3, N.D4],
  [N.A3, N.C4, N.E4],
  [N.F3, N.A3, N.C4, N.E4],
];
const PODIUM_BASS = [N.C2, N.G2, N.A2, N.F2];
const PODIUM_MEL = [N.G4, N.C5, N.E5, N.G5, N.E5, N.C5, N.D5, N.B4];

const DEFEAT_CHORDS = [
  [N.A2, N.C3, N.E3],
  [N.F2, N.A2, N.C3],
  [N.D3, N.F3, N.A3],
  [N.E2, N.G2 * 1.05946, N.B2],
];
const DEFEAT_BASS = [N.A1, N.F2, N.D2, N.E2];

function stepDuration(mode: MusicMode): number {
  if (mode === 'battle') return 60 / (intense ? 148 : 134) / 4; // 134 BPM -> 148 BPM intense 16th note
  if (mode === 'podium') return 60 / 122 / 4; // ~122 BPM 16th note
  if (mode === 'defeat') return 60 / 94 / 4;  // ~94 BPM 16th note
  return 60 / 114 / 4;                        // ~114 BPM 16th note (lobby)
}

function scheduleStep(mode: MusicMode, step: number, t: number, sd: number) {
  const bar = Math.floor(step / 16) % 4;
  const beatStep = step % 16;

  if (mode === 'lobby') {
    if (beatStep === 0) bgmPad(t, LOBBY_CHORDS[bar], sd * 15.2, 0.075, 1100);
    if (beatStep % 4 === 0) bgmTone(t, 'triangle', LOBBY_BASS[bar], sd * 3.2, 0.24, 340, 0.01);
    else if (beatStep % 4 === 2) bgmTone(t, 'triangle', LOBBY_BASS[bar] * 2, sd * 1.6, 0.14, 420, 0.008);
    if (beatStep % 2 === 0) {
      const f = LOBBY_ARPS[bar][(beatStep / 2) % 8];
      bgmTone(t, 'sine', f, sd * 1.7, 0.095, 2200, 0.008);
    }
    if (beatStep === 0 || beatStep === 8 || beatStep === 10) bgmKick(t, 0.34);
    if (beatStep === 4 || beatStep === 12) bgmSnare(t, 0.11);
    if (beatStep % 2 === 1) bgmHat(t, 0.045);
    return;
  }

  if (mode === 'battle') {
    const phrase = Math.floor(step / 32) % 2;
    const ch = bar;
    const leadIdx = step % 32;
    const lead = phrase === 0 ? BATTLE_LEAD_A[leadIdx] : BATTLE_LEAD_B[leadIdx];

    if (beatStep === 0) bgmPad(t, BATTLE_CHORDS[ch], sd * 14.5, intense ? 0.068 : 0.055, intense ? 1650 : 1300);
    // Driving octave synth bass
    const bassFreq = beatStep % 2 === 0 ? BATTLE_BASS[ch] : BATTLE_BASS[ch] * 2;
    bgmTone(t, 'sawtooth', bassFreq, sd * 0.92, beatStep % 2 === 0 ? (intense ? 0.25 : 0.22) : (intense ? 0.17 : 0.14), intense ? 720 : 540, 0.005);

    if (lead > 0) {
      bgmTone(t, 'square', lead, sd * 1.85, intense ? 0.095 : 0.085, intense ? 2400 : 1950, 0.006);
      bgmTone(t, 'triangle', lead * 0.5, sd * 1.85, 0.065, 1600, 0.006);
    }
    if (beatStep % 4 === 0) bgmKick(t, intense ? 0.48 : 0.44);
    else if (intense && (beatStep === 10 || beatStep === 14)) bgmKick(t, 0.34);
    if (beatStep === 4 || beatStep === 12) bgmSnare(t, intense ? 0.24 : 0.21);
    else if ((phrase === 1 || intense) && beatStep === 15) bgmSnare(t, 0.13);
    bgmHat(t, beatStep % 2 === 0 ? (intense ? 0.068 : 0.045) : (intense ? 0.105 : 0.078), intense ? (beatStep === 6 || beatStep === 14) : beatStep === 14);
    if (intense && beatStep % 4 === 2) bgmHat(t + sd * 0.5, 0.06, false);
    return;
  }

  if (mode === 'podium') {
    if (beatStep === 0) bgmPad(t, PODIUM_CHORDS[bar], sd * 15, 0.085, 1500);
    if (beatStep % 4 === 0) bgmTone(t, 'triangle', PODIUM_BASS[bar], sd * 2.8, 0.24, 420, 0.008);
    if (beatStep % 2 === 0) {
      const f = PODIUM_MEL[(beatStep / 2 + bar) % PODIUM_MEL.length];
      bgmTone(t, 'triangle', f, sd * 1.9, 0.1, 2600, 0.006);
    }
    if (beatStep === 0 || beatStep === 6 || beatStep === 8) bgmKick(t, 0.36);
    if (beatStep === 4 || beatStep === 12) bgmSnare(t, 0.15);
    if (beatStep % 2 === 1) bgmHat(t, 0.055);
    return;
  }

  if (mode === 'defeat') {
    if (beatStep === 0) bgmPad(t, DEFEAT_CHORDS[bar], sd * 15.5, 0.08, 860);
    if (beatStep === 0 || beatStep === 8) bgmTone(t, 'sine', DEFEAT_BASS[bar], sd * 6.5, 0.22, 320, 0.02);
    if (beatStep === 4 || beatStep === 12) {
      const notes = DEFEAT_CHORDS[bar];
      bgmTone(t, 'triangle', notes[(beatStep / 4) % notes.length] * 2, sd * 3.2, 0.065, 1300, 0.015);
    }
    if (beatStep === 0) bgmKick(t, 0.24);
  }
}

function pumpMusic() {
  if (!ctx || activeMode === 'none' || muted || document.hidden || getSettings().bgmVol <= 0) {
    if (ctx) nextStepAt = ctx.currentTime + 0.05;
    return;
  }
  const sd = stepDuration(activeMode);
  if (nextStepAt < ctx.currentTime - 0.25) nextStepAt = ctx.currentTime + 0.03;
  while (nextStepAt < ctx.currentTime + 0.16) {
    scheduleStep(activeMode, stepIdx, nextStepAt, sd);
    nextStepAt += sd;
    stepIdx = (stepIdx + 1) % 64;
  }
}

function startScheduler() {
  if (!ctx || wantedMode === 'none') return;
  if (activeMode !== wantedMode) {
    activeMode = wantedMode;
    stepIdx = 0;
    nextStepAt = ctx.currentTime + 0.04;
  }
  if (bgmTimer === null) bgmTimer = window.setInterval(pumpMusic, 50);
}

/** Dynamic procedural background music adapting to lobby, battle, podium, and defeat screens. */
export const bgm = {
  play(mode: MusicMode): void {
    wantedMode = mode;
    if (mode !== 'battle') intense = false;
    if (mode === 'none') { this.stop(); return; }
    if (!ctx) return;
    applyVolumes();
    if (activeMode !== mode && bgmGain && !muted) {
      const target = BGM_LEVEL * (getSettings().bgmVol / 100);
      if (target > 0) {
        bgmGain.gain.cancelScheduledValues(ctx.currentTime);
        bgmGain.gain.setValueAtTime(Math.min(0.02, target), ctx.currentTime);
        bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.18);
      }
    }
    startScheduler();
  },
  setIntense(on: boolean): void {
    intense = on;
  },
  stop(): void {
    wantedMode = 'none';
    activeMode = 'none';
    intense = false;
    if (bgmTimer !== null) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  },
};

// One-time global user gesture unlock so background music always starts reliably.
if (typeof window !== 'undefined') {
  const autoUnlock = () => {
    if (wantedMode === 'none') return;
    if (!ctx || ctx.state !== 'running') unlockAudio();
    window.removeEventListener('pointerdown', autoUnlock, true);
    window.removeEventListener('keydown', autoUnlock, true);
  };
  window.addEventListener('pointerdown', autoUnlock, true);
  window.addEventListener('keydown', autoUnlock, true);
}


