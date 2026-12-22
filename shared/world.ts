/**
 * Arena layout, movement and collision. Imported by BOTH the server simulation and the
 * client's movement prediction, so the two can never disagree about the rules.
 * Coordinates are ground-plane units: +x is right, +z is toward the camera.
 */
export const TICK_RATE = 30;
export const DT = 1 / TICK_RATE;
export const MATCH_SECONDS = 120;
export const COUNTDOWN_SECONDS = 3;
export const RESPAWN_SECONDS = 3;
export const MAX_HP = 4500;
export const ULT_RADIUS = 9;

export const ARENA_R = 44;
export const BASE_RING_R = 31;
export const FIGHTER_R = 0.9;
export const SHOT_R = 0.35;
export const TOWER_R = 3.4;
export const BUILDING_R = 3.9;
export const DOME_MIN = 7;
export const DOME_MAX = 12;
export const DOME_PER_PUBLISH = 0.4;

export const MOVE_SPEED = 10.5;
export const DASH_SECONDS = 0.2;
export const DASH_COOLDOWN = 2.6;
const DASH_MULT = 3.1;

export interface Vec { x: number; z: number }
export interface Circle extends Vec { r: number }
/** Oriented box: half-width along its local x axis, half-depth along local z. */
export interface Wall extends Vec { hw: number; hd: number; rot: number }

const SEG = (Math.PI * 2) / 7;
const polar = (a: number, r: number): Vec => ({ x: Math.cos(a) * r, z: Math.sin(a) * r });

/** COE sits at the top, the rest follow clockwise (docs/BRAND_BOOK.md §9). */
export const baseAngle = (i: number) => -Math.PI / 2 + (i - 1) * SEG;
export const BASES: readonly Vec[] = Array.from({ length: 7 }, (_, i) => polar(baseAngle(i), BASE_RING_R));
export const SPAWNS: readonly Vec[] = Array.from({ length: 7 }, (_, i) => polar(baseAngle(i), BASE_RING_R - 5.4));

const gapAngles = Array.from({ length: 7 }, (_, i) => baseAngle(i) + SEG / 2);
export const WALLS: readonly Wall[] = gapAngles.flatMap((a) => [
  { ...polar(a, 13.5), hw: 2.4, hd: 0.55, rot: a + Math.PI / 2 },
  { ...polar(a, 21.5), hw: 2.2, hd: 0.55, rot: a },
]);
export const TREES: readonly Circle[] = gapAngles.flatMap((a) => [
  { ...polar(a - 0.06, 29), r: 0.7 },
  { ...polar(a + 0.07, 33), r: 0.7 },
]);
export const SOLIDS: readonly Circle[] = [
  { x: 0, z: 0, r: TOWER_R },
  ...BASES.map((b) => ({ ...b, r: BUILDING_R })),
  ...TREES,
];

export const domeRadius = (publishes: number) => Math.min(DOME_MAX, DOME_MIN + publishes * DOME_PER_PUBLISH);

const toLocal = (w: Wall, x: number, z: number): Vec => {
  const c = Math.cos(w.rot), s = Math.sin(w.rot), dx = x - w.x, dz = z - w.z;
  return { x: dx * c + dz * s, z: -dx * s + dz * c };
};

/** Pushes a circle out of every solid and keeps it inside the arena. */
export function resolveCollisions(p: Vec, r = FIGHTER_R): void {
  for (const s of SOLIDS) {
    const dx = p.x - s.x, dz = p.z - s.z, min = s.r + r, d = Math.hypot(dx, dz);
    if (d >= min) continue;
    const k = d > 1e-6 ? min / d : 0;
    p.x = k ? s.x + dx * k : s.x + min;
    p.z = k ? s.z + dz * k : s.z;
  }
  for (const w of WALLS) {
    const l = toLocal(w, p.x, p.z);
    const ox = w.hw + r - Math.abs(l.x), oz = w.hd + r - Math.abs(l.z);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) l.x = Math.sign(l.x || 1) * (w.hw + r);
    else l.z = Math.sign(l.z || 1) * (w.hd + r);
    const c = Math.cos(w.rot), s = Math.sin(w.rot);
    p.x = w.x + l.x * c - l.z * s;
    p.z = w.z + l.x * s + l.z * c;
  }
  const d = Math.hypot(p.x, p.z), max = ARENA_R - r;
  if (d > max) { p.x *= max / d; p.z *= max / d; }
}

/** Distance from point c to segment a-b. */
export function segmentDistance(a: Vec, b: Vec, c: Vec): number {
  const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz;
  const t = len2 ? Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / len2)) : 0;
  return Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z);
}

function segmentHitsWall(w: Wall, a: Vec, b: Vec): boolean {
  const p = toLocal(w, a.x, a.z), q = toLocal(w, b.x, b.z);
  let t0 = 0, t1 = 1;
  for (const [s, e, h] of [[p.x, q.x, w.hw], [p.z, q.z, w.hd]]) {
    const d = e - s;
    if (Math.abs(d) < 1e-9) { if (Math.abs(s) > h) return false; continue; }
    const u = (-h - s) / d, v = (h - s) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
    if (t0 > t1) return false;
  }
  return true;
}

/** True when a shot travelling a→b runs into scenery. */
export const isBlocked = (a: Vec, b: Vec): boolean =>
  SOLIDS.some((s) => segmentDistance(a, b, s) < s.r * 0.85) || WALLS.some((w) => segmentHitsWall(w, a, b));

/** One client input, always worth exactly one tick of movement. */
export interface Command {
  seq: number;
  mx: number; mz: number; // movement, length <= 1
  ax: number; az: number; // aim direction, unit length
  fire: boolean; dash: boolean; ult: boolean;
  auto: boolean; // aim at the nearest rival (touch controls)
}

export interface MoveState extends Vec {
  dashT: number; dashCd: number; dashX: number; dashZ: number;
}

/** Advances movement by one tick. `speedMul` is 0 while stunned. Returns true if a dash started. */
export function stepMove(s: MoveState, c: Command, speedMul: number): boolean {
  let dashed = false;
  s.dashCd = Math.max(0, s.dashCd - DT);
  if (c.dash && s.dashCd <= 0 && speedMul > 0) {
    const moving = Math.hypot(c.mx, c.mz) > 0.1;
    const dx = moving ? c.mx : c.ax, dz = moving ? c.mz : c.az, d = Math.hypot(dx, dz) || 1;
    s.dashX = dx / d; s.dashZ = dz / d;
    s.dashT = DASH_SECONDS; s.dashCd = DASH_COOLDOWN;
    dashed = true;
  }
  const dashing = s.dashT > 0;
  const v = MOVE_SPEED * speedMul * DT * (dashing ? DASH_MULT : 1);
  s.x += (dashing ? s.dashX : c.mx) * v;
  s.z += (dashing ? s.dashZ : c.mz) * v;
  s.dashT = Math.max(0, s.dashT - DT);
  resolveCollisions(s);
  return dashed;
}
