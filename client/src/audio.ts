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
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = muted ? 0 : 0.35;
  out.connect(ctx.destination);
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
    if (type === 'rocket') { tone('sawtooth', 190, 60, 0.22, 0.3 * v); hiss(500, 0.18, 0.4 * v); }
    else if (type === 'sniper') { hiss(2400, 0.09, 0.5 * v); tone('sawtooth', 1500, 120, 0.22, 0.16 * v); tone('sine', 160, 50, 0.16, 0.4 * v); }
    else if (type === 'pierce') tone('sine', 300, 620, 0.16, 0.35 * v);
    else if (type === 'slow') tone('sine', 700, 180, 0.2, 0.3 * v);
    else if (type === 'spread') { hiss(1100, 0.12, 0.5 * v); tone('triangle', 420, 90, 0.12, 0.35 * v); }
    else { hiss(3000, 0.04, 0.22 * v); tone('sawtooth', 1050, 220, 0.09, 0.1 * v); }
  },
  hit: (v: number) => hiss(1900, 0.07, 0.4 * v),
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
