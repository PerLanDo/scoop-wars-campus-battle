import { COLLEGES, type ShotType } from './colleges.ts';
import { POWER_KINDS } from './powers.ts';
import type { FighterSnap, GameEvent, Phase, RosterEntry, Snapshot } from './protocol.ts';
import type { Command } from './world.ts';

/**
 * Compact form of the messages sent 30 times a second. A full 7-player snapshot is about 270 bytes
 * instead of 1800 as JSON, so it fits in one packet and leaves room on slow mobile connections.
 * Names and looks never change mid-match, so they travel in RoomInfo.roster instead.
 */
const PHASES: Phase[] = ['lobby', 'countdown', 'playing', 'podium'];
const TYPES = [...new Set(COLLEGES.map((c) => c.shot))] as ShotType[];
const FLAGS = ['carry', 'slow', 'stun', 'shield', 'boost', 'power', 'rapid', 'haste', 'armor'] as const;
const SHOT = 0, END = 1, DMG = 2, OTHER = 3;

const buf = new DataView(new ArrayBuffer(65536)); // reused; pack() copies the used part out
const text = new TextEncoder(), read = new TextDecoder();

class Writer {
  n = 0;
  u8(v: number) { buf.setUint8(this.n, v); this.n += 1; }
  i8(v: number) { buf.setInt8(this.n, Math.round(v)); this.n += 1; }
  u16(v: number) { buf.setUint16(this.n, Math.min(65535, Math.round(v))); this.n += 2; }
  u32(v: number) { buf.setUint32(this.n, v); this.n += 4; }
  f64(v: number) { buf.setFloat64(this.n, v); this.n += 8; }
  /** Centimeters. */
  cm(v: number) { buf.setInt16(this.n, Math.max(-32768, Math.min(32767, Math.round(v * 100)))); this.n += 2; }
  json(v: unknown) { const b = text.encode(JSON.stringify(v)); this.u16(b.length); new Uint8Array(buf.buffer, this.n).set(b); this.n += b.length; }
  done() { return new Uint8Array(buf.buffer.slice(0, this.n)); }
}
class Reader {
  n = 0;
  constructor(private b: DataView) {}
  get more() { return this.n < this.b.byteLength; }
  u8() { return this.b.getUint8(this.n++); }
  i8() { return this.b.getInt8(this.n++); }
  u16() { this.n += 2; return this.b.getUint16(this.n - 2); }
  u32() { this.n += 4; return this.b.getUint32(this.n - 4); }
  f64() { this.n += 8; return this.b.getFloat64(this.n - 8); }
  cm() { this.n += 2; return this.b.getInt16(this.n - 2) / 100; }
  json() { const n = this.u16(); this.n += n; return JSON.parse(read.decode(new Uint8Array(this.b.buffer, this.b.byteOffset + this.n - n, n))); }
}

/** The part every player in a room receives, encoded once. */
export function pack(s: Snapshot): Uint8Array {
  const w = new Writer();
  w.u32(s.t); w.u8(PHASES.indexOf(s.phase)); w.u16(s.left * 100);
  w.u8(s.f.length);
  for (const f of s.f) {
    w.u8(f.i); w.cm(f.x); w.cm(f.z); w.i8(f.ax * 127); w.i8(f.az * 127); w.u16(f.hp); w.u8(f.ult);
    w.u16(FLAGS.reduce((n, k, i) => n | (f[k] ? 1 << i : 0), 0));
    w.u8(Math.ceil(f.dead * 10)); w.u16(f.score); w.u8(f.pubs); w.u8(f.kos); w.u8(f.deaths);
  }
  w.u8(s.s.length);
  for (const [id, x, z] of s.s) { w.u32(id); w.cm(x); w.cm(z); }
  w.u8(s.p.length);
  for (const [id, kind, x, z] of s.p) { w.u32(id); w.u8(POWER_KINDS.indexOf(kind)); w.cm(x); w.cm(z); }
  w.u16(s.ev.length);
  for (const e of s.ev) {
    if (e.e === 'shot') { w.u8(SHOT); w.u32(e.id); w.u8(e.i); w.cm(e.x); w.cm(e.z); w.cm(e.vx); w.cm(e.vz); w.u16(e.life * 1000); w.u8(TYPES.indexOf(e.type)); }
    else if (e.e === 'end') { w.u8(END); w.u32(e.id); w.cm(e.x); w.cm(e.z); }
    else if (e.e === 'dmg') { w.u8(DMG); w.i8(e.i); w.i8(e.by); w.u16(e.n); }
    else { w.u8(OTHER); w.json(e); }
  }
  return w.done();
}

/** Adds one player's own movement state, in full precision because they predict from it. */
export function withSelf(shared: Uint8Array, me: Snapshot['me']): Uint8Array {
  if (!me) return shared;
  const w = new Writer(), m = me.move;
  w.u32(me.ack); for (const v of [me.speed, m.x, m.z, m.dashT, m.dashCd, m.dashX, m.dashZ]) w.f64(v);
  const own = w.done(), out = new Uint8Array(shared.length + own.length);
  out.set(shared); out.set(own, shared.length);
  return out;
}

export function unpack(data: ArrayBuffer | Uint8Array, roster: RosterEntry[]): Snapshot {
  const r = new Reader(data instanceof Uint8Array ? new DataView(data.buffer, data.byteOffset, data.byteLength) : new DataView(data));
  const list = <T>(n: number, one: () => T) => Array.from({ length: n }, one);
  const s: Snapshot = { t: r.u32(), phase: PHASES[r.u8()], left: r.u16() / 100, f: [], s: [], p: [], ev: [] };
  s.f = list(r.u8(), (): FighterSnap => {
    const i = r.u8(), who = roster.find((q) => q.i === i);
    const f = { i, n: who?.n ?? COLLEGES[i].id, bot: who?.bot ?? false, female: who?.female ?? false, x: r.cm(), z: r.cm(), ax: r.i8() / 127, az: r.i8() / 127, hp: r.u16(), ult: r.u8() };
    const flags = r.u16(), [carry, slow, stun, shield, boost, power, rapid, haste, armor] = FLAGS.map((_, k) => !!(flags & (1 << k)));
    return { ...f, carry, slow, stun, shield, boost, power, rapid, haste, armor, dead: r.u8() / 10, score: r.u16(), pubs: r.u8(), kos: r.u8(), deaths: r.u8() };
  });
  s.s = list(r.u8(), () => [r.u32(), r.cm(), r.cm()]);
  s.p = list(r.u8(), () => [r.u32(), POWER_KINDS[r.u8()] ?? 'shield', r.cm(), r.cm()]);
  s.ev = list(r.u16(), (): GameEvent => {
    switch (r.u8()) {
      case SHOT: return { e: 'shot', id: r.u32(), i: r.u8(), x: r.cm(), z: r.cm(), vx: r.cm(), vz: r.cm(), life: r.u16() / 1000, type: TYPES[r.u8()] };
      case END: return { e: 'end', id: r.u32(), x: r.cm(), z: r.cm() };
      case DMG: return { e: 'dmg', i: r.i8(), by: r.i8(), n: r.u16() };
      default: return r.json();
    }
  });
  if (r.more) {
    const ack = r.u32(), [speed, x, z, dashT, dashCd, dashX, dashZ] = list(7, () => r.f64());
    s.me = { ack, speed, move: { x, z, dashT, dashCd, dashX, dashZ } };
  }
  return s;
}

/** [seq, move x, move z, aim x, aim z, flags] */
export type PackedCommand = [number, number, number, number, number, number];
const r3 = (n: number) => Math.round(n * 1000) / 1000;
/** Rounded the way it is sent, so that prediction replays exactly what the server will run. */
export const roundCommand = (c: Command): Command => ({ ...c, mx: r3(c.mx), mz: r3(c.mz), ax: r3(c.ax), az: r3(c.az) });
export const packCommand = (c: Command): PackedCommand => [c.seq, c.mx, c.mz, c.ax, c.az, +c.fire | (+c.dash << 1) | (+c.ult << 2) | (+c.auto << 3)];
export function unpackCommand(p: unknown): Command | null {
  if (!Array.isArray(p) || p.length !== 6 || !p.every(Number.isFinite)) return null;
  const [seq, mx, mz, ax, az, b] = p as PackedCommand;
  return { seq, mx, mz, ax, az, fire: !!(b & 1), dash: !!(b & 2), ult: !!(b & 4), auto: !!(b & 8) };
}
