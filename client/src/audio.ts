/** Small procedural sound kit: no audio files to download. */
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch { /* storage blocked */ }

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem('muted', m ? '1' : '0'); } catch { /* storage blocked */ }
  if (ctx) out.gain.value = m ? 0 : 0.35;
}
/** Must be called from a tap or click, or browsers keep audio locked. */
export function unlockAudio() {
  if (ctx) { void ctx.resume(); return; }
  ctx = new AudioContext({ latencyHint: 'interactive' });
  out = ctx.createGain();
  out.gain.value = muted ? 0 : 0.35;
  const limit = ctx.createDynamicsCompressor(); // keeps a big fight loud without crackling
  out.connect(limit).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function env(vol: number, dur: number, delay: number) {
  const g = ctx!.createGain(), t = ctx!.currentTime + delay;
  g.gain.setValueAtTime(Math.max(0.0001, vol), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return { g, t };
}
function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0) {
  if (!ctx || muted) return;
  const { g, t } = env(vol, dur, delay), o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(g); o.start(t); o.stop(t + dur);
}
function hiss(freq: number, dur: number, vol: number, delay = 0) {
  if (!ctx || muted) return;
  const { g, t } = env(vol, dur, delay), s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  s.connect(f); f.connect(g); s.start(t); s.stop(t + dur);
}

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
};
