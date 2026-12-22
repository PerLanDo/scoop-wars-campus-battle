import { band, blend, both, bump, cap, cut, ell, inflate, leaf, lerp, loft, mirror, slab, smooth, strand, turnY, union, type F, type Ring, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt, Weight } from './mesh.ts';
import { connectNeck, jawShade, makeBuilder, refinedEar } from './parts.ts';
import { brushes } from './sheet.ts';

// Sheet-painted (docs/SCULPTING.md section 0). The sheet draws the body turned a little, so the vest, legs and backpack are off-center on purpose.
type P2 = [number, number];
/** Flat-ended cylinder between two points. */
export const cyl = (a: V3, b: V3, r: number, e = 1.4): Solid => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), n = d.map((v) => v / l);
  return {
    f: (x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]], t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2], q = Math.hypot(p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t) - r + e, w = Math.abs(t - l / 2) - l / 2 + e; return Math.min(Math.max(q, w), 0) + Math.hypot(Math.max(q, 0), Math.max(w, 0)) - e; },
    b: [0, 1, 2].map((k) => Math.min(a[k], b[k]) - r).concat([0, 1, 2].map((k) => Math.max(a[k], b[k]) + r)) as Solid['b'],
  };
};
/** Flat plate: a front-view outline lying in the plane through its first three points. */
export const flap = (p: V3[], t: number): Solid => {
  const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), z = (x: number, y: number) => a[2] - (n[0] * (x - a[0]) + n[1] * (y - a[1])) / n[2], zs = p.map((q) => z(q[0], q[1]));
  const s = slab(p.map((q): P2 => [q[0], q[1]]), 'z', Math.min(...zs) - 9, Math.max(...zs) + 9, 0.6);
  return both(s, { f: (x, y, w) => (Math.abs(w - z(x, y)) * Math.abs(n[2])) / l - t }, 1.6);
};
/** Raises a front-view (or back-view) outline off a surface. */
export const patch = (on: Solid, p: P2[], out: number, lo: number, hi: number, deep = 2): Solid => both(slab(p, 'z', lo, hi, 0.6), { f: (x, y, z) => { const d = on.f(x, y, z); return Math.max(d - out, -d - deep); } }, 0.9);
export const flipX = (p: P2[], c: number): P2[] => p.map(([x, y]) => [2 * c - x, y]);
/** Rounds the corners of an outline. */
export const soft = (p: P2[], n = 1): P2[] => (n ? soft(p.flatMap((a, i): P2[] => { const b = p[(i + 1) % p.length]; return [[lerp(a[0], b[0], 0.22), lerp(a[1], b[1], 0.22)], [lerp(a[0], b[0], 0.78), lerp(a[1], b[1], 0.78)]]; }), n - 1) : p);
export const swell = (p: P2[], k: number, lo = -1e9, hi = 1e9): P2[] => { const c = [0, 1].map((i) => p.reduce((t, q) => t + q[i], 0) / p.length); return p.map(([x, y]) => [Math.max(lo, Math.min(hi, c[0] + (x - c[0]) * k)), c[1] + (y - c[1]) * k]); };
/** Coarser meshes for everything but the head: at battle size a pixel of error cannot be seen. */
export const slim = (parts: Part[]) => { for (const p of parts) if (p.w !== 'head' && !(typeof p.w === 'function' && p.w(0, 0, 0)[1] === 'head')) { p.err = (p.err ?? 0.32) * 1.35; p.errLo = Math.max(1.7, Math.min(3.4, (p.errLo ?? 3) * 2)); } };
/** Frame outline with holes, as one outline for `hide`. */
export const ringed = (outer: P2[], ...holes: P2[][]): P2[] => [...outer, outer[0], ...holes.flatMap((h) => [...h, h[0]].reverse().concat([outer[0]]))];

/** The Quantum Infinity Cannon, built along +z around its rear grip, from the WEAPON panel turned level. */
export function cannon(B: ReturnType<typeof makeBuilder>, cx: number, sole: number, az: number, k = 1) {
  const V = '#6d35ad', V_DK = '#47207c', V_LT = '#8d50d0', GLOW = '#c56bff', HOT = '#f4c8ff', STEEL = '#686b7b', STEEL_DK = '#41424f', COPPER = '#b8774d', WOOD = '#4c3c37';
  const Z = (u: number) => az + u * k, Y = (v: number) => sole - v * k, A = -17, R = 36;
  const tube = (u0: number, u1: number, r: number, e = 2, v = A): Solid => cyl([cx, Y(v), Z(u0)], [cx, Y(v), Z(u1)], r * k, e * k);
  const bore = (s: Solid, u0: number, u1: number, r: number) => cut(s, tube(u0, u1, r, 0.5));
  const HAND = 10; // the carrying handle sits toward the left hand
  const plate = (p: P2[], h: number, x = 0, e = 1.6) => slab(p.map(([u, v]): P2 => [Z(u), Y(v)]), 'x', cx + (x - h) * k, cx + (x + h) * k, e * k);
  const rod = (a: V3, b: V3, r: number) => cap([cx + a[0] * k, Y(a[1]), Z(a[2])], [cx + b[0] * k, Y(b[1]), Z(b[2])], r * k);
  const side = (u0: number, v0: number, u1: number, v1: number, svg: string, glow = 0) => ({ view: 'side' as const, rect: [Z(u0), Y(v1), Z(u1), Y(v0)] as [number, number, number, number], scale: 4 / k, min: 0.6, glow, svg: `<g transform="translate(${az} ${sole}) scale(${k} ${-k})">${svg}</g>` });
  const g = (s: Solid, c: string, o: Partial<Part> = {}) => B.add(s, c, 'gunR', { step: 1.2, rough: 0.4, err: 0.24, errLo: 1.6, ...o });
  // Rear body: a rounded drum with panel lines and a glowing circuit
  g(blend(6, tube(20, 76, R, 9), tube(14, 34, R - 8, 8)), V, { rough: 0.36, metal: 0.15, errLo: 1.4, decals: [side(18, -52, 78, 18,
    `<g fill="none" stroke-linejoin="round"><path d="M44 -5 V-52 M44 -5 L48 10" stroke="${V_DK}" stroke-width="1.6"/><path d="M42 -13 H56 L64 -26 H76" stroke="${V_DK}" stroke-width="7"/><path d="M44 -13 H56 L64 -26 H73" stroke="${HOT}" stroke-width="2.6"/><path d="M42 -22 H52 L60 -34 H78" stroke="${V_LT}" stroke-width="1.6"/></g>`, 0.55)] });
  for (const s of [-1, 1]) { // copper hub on each side
    const at = (h: number, r: number) => cyl([cx, Y(A), Z(30)], [cx + s * h * k, Y(A), Z(30)], r * k, 1.2 * k);
    g(cut(at(R + 3, 15), at(R + 8, 10.5)), COPPER, { rough: 0.3, metal: 0.5, step: 1, errLo: 1.1 });
    g(at(R + 1.6, 11), V_LT, { step: 1, errLo: 1.2, decals: [side(18, -30, 42, -4, `<path d="M26 -23 L34 -11" stroke="${HOT}" stroke-width="4"/>`, 0.8)] });
  }
  g(plate([[28, 16], [52, 16], [52, 21], [47, 23], [33, 23], [28, 21]], 13), V_LT, { errLo: 1.4 });
  g(tube(75, 84, R + 1.5, 2.5), COPPER, { rough: 0.3, metal: 0.5, errLo: 1.2 });
  g(tube(83, 92, R - 1.5, 2), STEEL, { rough: 0.35, metal: 0.45, errLo: 1.2 });
  // Energy chamber: drawn infinity on glowing liquid
  const inf = (c: string, w: number) => `<path d="M112 ${A} C104 -4 95 -5 95 ${A} C95 -29 104 -30 112 ${A} C120 -4 130 -5 130 ${A} C130 -29 120 -30 112 ${A}Z" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  g(tube(90, 138, R - 4, 2), '#9a5cf0', { glow: 0.75, rough: 0.15, errLo: 1.2, decals: [side(90, -50, 137, 16,
    `<rect x="88" y="-52" width="52" height="70" fill="#8a45ea"/><rect x="88" y="1" width="52" height="18" fill="#b9a4f8"/><path d="M90 1 Q101 5 112 1 T138 2" stroke="#e3d8ff" stroke-width="1.5" fill="none"/><circle cx="101" cy="-40" r="2.6" fill="#b77bff"/><circle cx="126" cy="-42" r="3.4" fill="#a764fb"/><circle cx="117" cy="-36" r="1.7" fill="#cfa0ff"/>${inf('#c67bff', 7)}${inf('#ffeaff', 3)}`, 1)] });
  g(union(plate([[74, 14], [140, 14], [140, 21], [74, 21]], 6.5), plate([[74, -56], [140, -56], [140, -49], [74, -49]], 8)), V_DK, { rough: 0.45, errLo: 1.3 }); // rails
  // Muzzle: open, with a glow deep inside
  g(bore(tube(135, 158, R + 2, 3), 140, 200, 24), V, { rough: 0.36, metal: 0.15, errLo: 1.4 });
  for (const a of [0, 1, 2, 3]) { // four lugs around the collar
    const c = Math.cos((a * Math.PI) / 2), s = Math.sin((a * Math.PI) / 2), q = (r: number): V3 => [cx + s * r * k, Y(A + c * r), Z(146)];
    const p = (u: number, r: number): V3 => [cx + s * r * k, Y(A + c * r), Z(u)];
    g(blend(3, cap(p(140, R + 2), p(154, R + 2), 6.5 * k), cap(p(143, R + 5), p(151, R + 5), 5 * k)), V_LT, { errLo: 1.3 });
    g(cap(p(153, R + 6), p(158, R + 3.5), 2.4 * k), HOT, { glow: 1, step: 0.9, far: false }); void q;
  }
  g(bore(tube(156, 172, R - 4, 3), 140, 200, 21), STEEL, { rough: 0.28, metal: 0.55, errLo: 1.1 });
  g(cut(bore(tube(138, 169, 23, 1), 144, 200, 20), { f: () => 9 }), V_DK, { errLo: 1.1 });
  g(tube(138, 147, 21, 1), GLOW, { glow: 1, errLo: 1.4 });
  g(blend(3, tube(144, 150, 12, 3)), HOT, { glow: 1, errLo: 1.6 });
  // Round canister slung below
  g(blend(2, cyl([cx - 13 * k, Y(-57), Z(44)], [cx + 13 * k, Y(-57), Z(44)], 14 * k, 3 * k)), V, { errLo: 1.4 });
  g(cyl([cx - 16 * k, Y(-57), Z(44)], [cx + 16 * k, Y(-57), Z(44)], 9 * k, 1.5 * k), COPPER, { rough: 0.3, metal: 0.5, errLo: 1.3 });
  // Carrying handle for the left hand
  for (const s of [-1, 1]) g(plate(s < 0 ? [[14, 47], [22, 47], [31, 9], [22, 9]] : [[48, 47], [56, 47], [64, 9], [55, 9]], 4.5, HAND), STEEL, { metal: 0.35, errLo: 1.1 });
  g(rod([HAND, 45, 17], [HAND, 45, 53], 5), WOOD, { rough: 0.7, errLo: 1.1 });
  // Rear grip for the right hand: slanted ribbed bar held by two steel arms
  g(rod([0, 17, 4], [0, -16, -7], 5.2), STEEL_DK, { rough: 0.8, errLo: 1.1 });
  g(plate([[22, 10], [8, 24], [-2, 24], [-3, 15], [6, 13], [18, 2]], 7), STEEL, { metal: 0.35, errLo: 1.1 });
  g(plate([[9, 26], [-1, 26], [-1, 23], [9, 23]], 5), GLOW, { glow: 0.8, step: 1, far: false });
  g(plate([[-13, -12], [-3, -13], [4, -24], [22, -22], [22, -34], [4, -36], [-3, -39], [-11, -38], [-17, -26]], 8.5), STEEL, { metal: 0.35, errLo: 1.2 });
}

export const CX = 154, BACK = 905, AZ = 653, SOLE = 672, SCALE = 0.00538;
const SKIN = '#dc9b70', SKIN_DK = '#bd7852', HAIR = '#262326', FADE = '#43393a', PURPLE = '#6a35a8', PURPLE_DK = '#452b77', FRAME = '#7843b8', WHITE = '#d9d8df', PANTS = '#2f2d33', DARK = '#2c2a2e', STRAP = '#3d322f', STEEL = '#6c6d7d', TUBE = '#c176f8';

/**
 * Carries the outfit from this sheet to the other fighter's. Both sheets draw the same clothes at different sizes, so every shape, weight and
 * paint outline below is written once, in csm-m pixels, and moved row by row.
 */
export interface Fit { id: string; cx: number; back: number; az: number; y: (y: number) => number; inv: (y: number) => number; sx: (y: number) => number; sz: (y: number) => number; dz: (y: number) => number; dx: (y: number) => number }
const same: Fit = { id: 'csm-m', cx: CX, back: BACK, az: AZ, y: (y) => y, inv: (y) => y, sx: () => 1, sz: () => 1, dz: () => 0, dx: () => 0 };
interface Tank { a: V3; b: V3; r: number; clip: P2[]; rect: [number, number, number, number] }

export function outfit(out: ReturnType<typeof makeBuilder>, t: Fit, tanks: [Tank, Tank], purpleBadge: boolean, pack?: P2[]) {
  const X = (x: number, y: number, m: number, n: number) => n + (x - m) * t.sx(y), Z = (z: number, y: number) => t.az + (z - AZ) * t.sz(y) + t.dz(y);
  const back3 = (x: number, y: number, z: number): V3 => { const q = t.inv(y); return [CX + (x - t.cx - t.dx(q)) / t.sx(q), q, AZ + (z - t.az - t.dz(q)) / t.sz(q)]; };
  const wear = (s: Solid): Solid => {
    if (t === same) return s;
    const c: V3[] = []; for (let i = 0; i <= 6; i++) { const y = lerp(s.b[1], s.b[4], i / 6); for (const x of [s.b[0], s.b[3]]) for (const z of [s.b[2], s.b[5]]) c.push([X(x, y, CX, t.cx) + t.dx(y), t.y(y), Z(z, y)]); }
    const lim = (f: typeof Math.min, k: number) => f(...c.map((q) => q[k])), k = Math.min(...[0, 0.5, 1].map((u) => Math.min(t.sx(lerp(s.b[1], s.b[4], u)), t.sz(lerp(s.b[1], s.b[4], u)))));
    return { f: (x, y, z) => { const q = back3(x, y, z); return s.f(q[0], q[1], q[2]) * k; }, b: [lim(Math.min, 0) - 1, lim(Math.min, 1) - 1, lim(Math.min, 2) - 1, lim(Math.max, 0) + 1, lim(Math.max, 1) + 1, lim(Math.max, 2) + 1] };
  };
  const add = (s: Solid, color: string, w: Part['w'], o: Partial<Part> = {}) => out.add(wear(s), color, typeof w === 'string' || t === same ? w : (x, y, z) => w(...back3(x, y, z)), o);
  const pair = (s: Solid, color: string, w: (side: 'L' | 'R') => Part['w'], o: Partial<Part> = {}) => { add(s, color, w('L'), o); add(mirror(s, CX), color, w('R'), o); };
  const x0 = (x: number) => Math.abs(x - CX), B = makeBuilder(CX, BACK, AZ), raw = brushes(t.id, t.cx, t.az, t.back);
  const carry = (paint: (typeof raw)['front'], m: (x: number, y: number) => number) => (rect: Decal['rect'], o: Parameters<(typeof raw)['front']>[1] = {}): Decal => {
    if (t === same) return paint(rect, o);
    const poly = (l?: P2[][]) => l && l.map((p) => p.map(([x, y]): P2 => [m(x, y), t.y(y)])), xs = [rect[0], rect[2]].map((x) => [rect[1], (rect[1] + rect[3]) / 2, rect[3]].map((y) => m(x, y)));
    return paint([Math.min(...xs[0]), t.y(rect[1]), Math.max(...xs[1]), t.y(rect[3])], { ...o, ...(o.clip && { clip: poly(o.clip) }), ...(o.hide && { hide: poly(o.hide) }) });
  };
  const front = carry(raw.front, (x, y) => X(x, y, CX, t.cx) + t.dx(y)), back = carry(raw.back, (x, y) => X(x, y, BACK, t.back)), side = carry(raw.side, Z);

  // ---------------------------------------------------------------- vest, turtleneck
  const vest = loft([[300, CX, 34, 612, 668], [312, CX, 45, 606, 676], [340, CX, 47, 605, 682], [370, CX, 45, 607, 684], [400, CX, 44, 610, 683], [424, CX, 45, 610, 682], [440, CX, 47, 610, 683]], 4);
  const vestClip: P2[][] = [[[124, 311], [130, 309], [137, 317], [160, 317], [166, 308], [169, 312], [167, 350], [168, 398], [150, 398], [122, 398], [113, 392], [112, 350], [118, 326]]];
  const vestArt = [front([104, 304, 180, 412], { min: 0.8, scale: 5, fade: 1.5, clip: vestClip })];
  add(vest, PURPLE_DK, 'chest', { step: 1.4, rough: 0.55, err: 0.22, errLo: 1.8, decals: vestArt });
  add(patch(vest, [[123, 312], [130, 309], [136, 317], [160, 317], [166, 308], [170, 312], [168, 356], [163, 360], [154, 352], [127, 352], [119, 359], [111, 356], [116, 330]], 2.4, 655, 700), PURPLE, 'chest', { step: 1, rough: 0.4, errLo: 1.1, decals: vestArt });
  add(patch(vest, [[126, 413], [152, 413], [156, 421], [152, 429], [126, 429], [121, 421]], 1.8, 655, 700), '#56328f', 'chest', { step: 1.1, rough: 0.45, errLo: 1.3 });
  add(union(patch(vest, [[129, 354], [148, 354], [153, 364], [148, 373], [130, 373], [123, 364]], 1.8, 655, 700), patch(vest, [[124, 376], [152, 376], [156, 384], [151, 391], [126, 391], [121, 384]], 1.8, 655, 700), patch(vest, [[125, 394], [152, 394], [156, 402], [152, 410], [126, 410], [121, 402]], 1.8, 655, 700)), PURPLE, 'chest', { step: 1, rough: 0.45, errLo: 1.2, decals: vestArt });
  for (const y of [372, 397]) add(union(patch(vest, [[109, y - 6], [120, y - 6], [120, y + 6], [109, y + 6]], 2.6, 645, 700), patch(vest, [[155, y - 7], [172, y - 7], [172, y + 6], [155, y + 6]], 2.6, 645, 700)), DARK, 'chest', { step: 1, rough: 0.7, errLo: 1.2, decals: vestArt });
  add(loft([[282, CX + 1, 21.5, 619, 671], [296, CX + 1, 22, 618, 673], [314, CX, 26, 616, 678], [322, CX, 30, 614, 678]], 2), DARK, 'chest', { step: 1.3, rough: 0.9, errLo: 1.4, decals: [front([134, 284, 184, 318], { min: 1, clip: [[[139, 292], [150, 296], [165, 296], [176, 291], [177, 297], [166, 308], [159, 314], [138, 314], [133, 306]]] })] });

  // ---------------------------------------------------------------- lab coat: one flared shell, open in front, split at the back
  const coat = loft([[290, CX, 26, 612, 666], [298, CX, 41, 605, 674], [312, CX, 50, 601, 681], [335, CX, 52, 600, 687], [360, CX, 50, 602, 689], [385, CX, 48.5, 606, 688], [402, CX, 49.5, 607, 688], [420, CX, 54.5, 604, 688], [440, CX, 61.5, 599, 688], [460, CX, 68.5, 593, 688], [480, CX, 75, 586, 688], [500, CX, 82, 577, 688], [520, CX, 89, 569, 688], [558, CX, 97, 560, 688]], 4);
  const at = (y: number, t: [number, number][]) => { let i = 0; while (i < t.length - 2 && y > t[i + 1][0]) i++; return lerp(t[i][1], t[i + 1][1], Math.max(0, Math.min(1, (y - t[i][0]) / (t[i + 1][0] - t[i][0])))); };
  const open: F = (x, y, z) => Math.max(at(y, [[290, 130], [320, 118], [345, 112], [390, 110], [430, 104], [470, 92], [510, 76], [545, 50]]) - x, x - at(y, [[290, 176], [320, 169], [350, 167], [390, 168], [430, 184], [470, 206], [510, 232], [545, 262]]), at(y, [[290, 640], [440, 640], [550, 628]]) - z);
  const openN: F = (x, y, z) => open(x, y, z) * 0.78;
  const hem: F = (x, y, z) => y - lerp(538, 553, smooth(596, 632, z)) + 4 * smooth(40, 80, x0(x)) * smooth(625, 590, z);
  const split: F = (x, y, z) => Math.max(487 - y, Math.abs(x - 168 - (y - 487) * 0.07) - (y - 487) * 0.22, z - 625);
  const pleat: F = (x, y, z) => 2 * Math.sin(Math.atan2(x - CX, z - 640) * 9) * smooth(420, 545, y);
  const wavy = bump(coat, pleat, 3), shell = (o: number, i: number): Solid => cut(cut(cut(both(inflate(wavy, o), { f: hem }, 1.5), inflate(wavy, i), 1), { f: openN }, 2.5), { f: split }, 1.5);
  const coatW: Weight = (x, y) => (y < 480 ? ['chest', 'hips', smooth(418, 474, y)] : ['hips', x > 168 ? 'thighL' : 'thighR', 0.6 * smooth(480, 550, y) * smooth(2, 34, Math.abs(x - 168))] as [Bone, Bone, number]);
  const coatArt = [
    front([52, 464, 104, 560], { min: 1, fade: 3, scale: 3, clip: [[[84, 468], [91, 468], [74, 522], [69, 550], [60, 530], [67, 508]]] }), front([214, 514, 262, 562], { min: 1, fade: 3, scale: 3, clip: [[[222, 520], [240, 526], [256, 538], [237, 557], [232, 544]]] }),
    back([800, 264, 1004, 560], { min: 1.2, fade: 3, scale: 2.5, hide: [[[848, 400], [885, 408], [898, 404], [900, 420], [918, 428], [938, 420], [945, 400], [945, 380], [850, 380]]], clip: [[[852, 402], [890, 408], [950, 400], [956, 430], [972, 475], [986, 518], [984, 527], [960, 523], [930, 527], [901, 534], [894, 505], [888, 476], [880, 505], [871, 530], [845, 525], [820, 524], [818, 516], [834, 470]], [[936, 300], [950, 300], [948, 360], [934, 366]]] }),
    side([560, 396, 664, 556], { min: 0.25, fade: 3, scale: 2.5, clip: [[[614, 404], [628, 410], [639, 426], [637, 440], [640, 466], [647, 476], [642, 492], [636, 514], [629, 545], [600, 534], [574, 517], [583, 498], [595, 468], [606, 432]]] }),
  ];
  add(shell(0, -3.6), WHITE, coatW, { step: 1.4, rough: 0.62, err: 0.34, errLo: 2.6, decals: coatArt });

  // Lapels: folded cloth lying on the coat, cut as drawn, with collar points standing off the shoulders
  const lapelArt = [front([92, 262, 210, 400], { min: 0.8, fade: 2, scale: 4, clip: [
    [[186, 271], [201, 289], [179, 306], [190, 319], [183, 338], [174, 362], [168, 392], [169, 340], [174, 305], [181, 284]],
    [[101, 289], [125, 276], [136, 284], [131, 294], [124, 306], [117, 326], [112, 355], [110, 385], [103, 350], [100, 318], [115, 306]]] })];
  const lapL: P2[] = [[178, 290], [178, 306.5], [192, 319], [185, 340], [177, 366], [177, 396], [193, 432], [214, 470], [209, 474], [186, 436], [165.5, 394], [165.5, 345], [169, 312], [172, 296]], lapR: P2[] = [[126, 294], [115, 306.5], [98, 318], [102, 346], [103, 372], [100, 400], [92, 440], [82, 474], [88, 476], [100, 444], [112.5, 394], [113.5, 350], [119, 322], [128, 304]];
  for (const l of [lapL, lapR]) add(cut(patch(coat, l, 3.4, 640, 700, 3), { f: open }, 1.5), WHITE, coatW, { step: 1, rough: 0.62, err: 0.18, errLo: 1.2, decals: lapelArt });
  const neckRing = loft([[262, CX, 30, 609, 664], [278, CX, 37, 606.5, 670], [300, CX, 47, 603, 676]], 1);
  add(both(cut(neckRing, inflate(neckRing, -3.2)), { f: (x, y, z) => Math.max(267 + Math.max(0, z - 609) * 0.13 - y, z - lerp(647, 656, smooth(267, 299, y)), y - 299) }, 1.4), WHITE, 'chest', { step: 1, rough: 0.62, errLo: 1.1 });
  for (const s of [-1, 1]) add(flap([[CX + s * 31, 269, 648], [CX + s * 51, 290, 672], [CX + s * (s > 0 ? 24.5 : 38), 307, 682], [CX + s * 23, 294, 674], [CX + s * 27, 280, 660]], 2), WHITE, 'chest', { step: 0.9, rough: 0.62, err: 0.14, errLo: 0.9, ...(t === same && { decals: lapelArt }) });

  // Harness straps over the shoulders, with steel buckles
  const strapL: P2[] = [[184, 310], [189, 300], [206, 291], [214, 293], [203, 318], [201, 344], [206, 366], [204, 384], [196, 372], [187, 354], [184, 332]];
  const strapArt = [front([180, 286, 218, 390], { min: 0.6, scale: 4, clip: [[[187, 306], [204, 296], [211, 294], [201, 318], [199, 346], [205, 372], [200, 376], [189, 354], [186, 334]]] })];
  add(patch(coat, strapL, 2.2, 640, 700), STRAP, 'chest', { step: 1, rough: 0.7, errLo: 1, decals: strapArt });
  const seg = (z: number, y: number, a: P2, b: P2) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((z - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(z - a[0] - u * t, y - a[1] - v * t); };
  add(band(coat, 2.2, (x, y, z) => Math.max(Math.min(seg(z, y, [640, 294], [651, 322]), seg(z, y, [651, 322], [650, 346]), seg(z, y, [650, 346], [634, 370]), seg(z, y, [634, 370], [608, 388])) - 5.5, x - CX + 36, 301 - y)), STRAP, 'chest', { step: 1, rough: 0.7, errLo: 1.1 });
  pair(band(coat, 2.4, (x, y, z) => Math.max(Math.abs(x0(x) - 41 + Math.max(0, 622 - z) * 0.35) - 6.5, y - 316, z - 652, CX - x)), STRAP, () => 'chest', { step: 1.1, rough: 0.7, errLo: 1 });
  for (const p of [[[185, 334], [201, 332], [201, 347], [187, 349]], [[186, 305], [203, 304], [201, 312], [185, 313]]] as P2[][]) add(patch(coat, p, 3.6, 640, 700), STEEL, 'chest', { step: 0.9, rough: 0.35, metal: 0.3, errLo: 1, decals: strapArt });

  // ---------------------------------------------------------------- backpack: purple case, two tilted tanks of glowing liquid, looping tubes
  const bx = (x: number) => CX - (x - BACK), tankArt = (p: P2[], r: [number, number, number, number]) => [back(r, { min: 0.7, scale: 4, trim: 2, clip: [p], glow: 0.55 }), side([552, 268, 594, 392], { min: 0.2, scale: 3, trim: 2, glow: 0.55, clip: [[[556, 288], [588, 290], [588, 365], [562, 367]]] })];
  const packClip: P2[][] = [[[878, 300], [912, 299], [930, 310], [934, 330], [934, 366], [926, 398], [900, 404], [898, 380], [893, 365], [884, 340]]], packArt = [pack ? raw.back([868, 344, 904, 440], { min: 0.8, scale: 3.5, trim: 0.8, clip: [pack] }) : back([848, 294, 940, 410], { min: 0.8, scale: 3.5, clip: packClip })];
  add(blend(3, slab([[bx(934), 304], [bx(926), 298], [bx(866), 298], [bx(854), 310], [bx(852), 392], [bx(860), 403], [bx(922), 403], [bx(934), 392]], 'z', 584, 612, 4), slab([[bx(912), 304], [bx(880), 304], [bx(880), 360], [bx(912), 360]], 'z', 578, 600, 3)), PURPLE, 'chest', { step: 1.3, rough: 0.42, errLo: 1.6, decals: packArt });
  add(slab([[bx(936), 316], [bx(918), 312], [bx(918), 396], [bx(934), 390]], 'z', 580, 606, 3), PURPLE, 'chest', { step: 1.2, rough: 0.42, errLo: 1.6, decals: packArt });
  const tank = (a: V3, b: V3, r: number, art: Part['decals'], clip: 'wrap' | 'hooks') => {
    const p = (t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], c = (s: Solid, col: string, o: Partial<Part> = {}) => add(s, col, 'chest', { step: 1.05, rough: 0.35, metal: 0.25, err: 0.2, errLo: 1.1, ...o });
    c(cyl(p(0.1), p(0.9), r - 2), '#b04cf6', { glow: 0.55, rough: 0.12, metal: 0, decals: art });
    c(cyl(p(0), p(0.145), r + 0.6, 2.4), STEEL); c(cyl(p(0.125), p(0.155), r + 1.6, 1), '#4b4b59'); c(cyl(p(-0.06), p(0.03), r * 0.55, 1.6), '#4b4b59');
    c(cyl(p(0.86), p(1), r + 0.6, 2.4), STEEL); c(cyl(p(0.85), p(0.88), r + 1.6, 1), '#4b4b59'); c(cyl(p(0.98), p(1.06), r * 0.6, 1.6), '#4b4b59');
    if (clip === 'wrap') c(cyl(p(0.44), p(0.58), r + 1.2, 1.6), STEEL); else c(both(cyl(p(0.42), p(0.55), r + 1, 1.4), { f: (x) => 6 - Math.abs(x - p(0.48)[0]) }, 1), STEEL);
  };
  for (const [i, q] of tanks.entries()) tank([bx(q.a[0]), q.a[1], q.a[2]], [bx(q.b[0]), q.b[1], q.b[2]], q.r, tankArt(q.clip, q.rect), i ? 'hooks' : 'wrap');
  const hose = (r: number, ...p: P2[]) => strand(p.map(([x, y], i): [number, number, number, number] => [bx(x), y, 570 + (i === p.length - 1 ? 8 : 0), r]), 6);
  add(union(hose(4.4, [821, 274], [826, 256], [840, 251], [854, 260], [861, 280]), hose(4.4, [842, 388], [822, 402], [820, 418], [834, 423], [848, 412], [856, 398]), hose(4.4, [889, 400], [896, 416], [912, 424], [930, 418], [939, 398], [936, 380], [926, 372])), TUBE, 'chest', { step: 1.05, glow: 0.7, rough: 0.2, err: 0.2, errLo: 1.2 });
  add(cyl([bx(922), 370, 574], [bx(932), 378, 572], 7.5, 1.5), STEEL, 'chest', { step: 1, rough: 0.35, metal: 0.3, errLo: 1.3 });

  // ---------------------------------------------------------------- arms: rolled sleeves, bare forearms, fingerless gloves
  const S0 = 62;
  const fold: F = (x, y, z) => 0.9 * Math.sin(y * 0.32 + x * 0.12 + Math.sin(z * 0.13) * 1.6) * smooth(320, 345, y);
  const sleeve = bump(loft([[297, CX + 55, 10, 610, 640], [308, CX + S0, 14, 604, 643], [324, CX + 66.5, 15.5, 601, 645], [340, CX + 70.5, 17, 599, 643], [350, CX + 73.5, 18.5, 597, 641], [358, CX + 75, 18, 598, 639]], 4), fold);
  const armW = (s: 'L' | 'R'): Weight => (_x, y) => (y < 345 ? ['chest', `arm${s}`, smooth(300, 326, y)] : [`arm${s}`, `fore${s}`, 0.45 * smooth(356, 390, y)]);
  const armArt = [
    front([200, 294, 264, 394], { min: 1.7, fade: 2, clip: [[[210, 304], [222, 303], [229, 313], [217, 317], [224, 337], [240, 336], [246, 347], [253, 360], [253, 366], [244, 360], [230, 360], [216, 366], [210, 361], [207, 330]]] }), front([44, 294, 108, 394], { min: 1.7, fade: 2, mirror: true, clip: [[[210, 304], [222, 303], [229, 313], [217, 317], [224, 337], [240, 336], [246, 347], [253, 360], [253, 366], [244, 360], [230, 360], [216, 366], [210, 361], [207, 330]]] }),
    back([950, 296, 1010, 394], { min: 1.7, fade: 2, clip: [[[958, 306], [966, 306], [974, 316], [968, 322], [978, 338], [984, 344], [996, 356], [999, 366], [996, 380], [976, 382], [964, 364], [952, 350]]] }), back([800, 296, 860, 394], { min: 1.7, fade: 2, mirror: true, clip: [[[958, 306], [966, 306], [974, 316], [968, 322], [978, 338], [984, 344], [996, 356], [999, 366], [996, 380], [976, 382], [964, 364], [952, 350]]] }),
    side([586, 292, 648, 392], { min: 0.2, fade: 2, clip: [[[606, 306], [620, 298], [634, 306], [641, 322], [640, 346], [636, 360], [620, 362], [606, 369], [598, 382], [592, 366], [600, 350], [602, 336]]] }),
  ];
  pair(sleeve, WHITE, armW, { step: 1.3, rough: 0.65, err: 0.24, errLo: 1.8, decals: armArt });
  const roll = bump(loft([[347, CX + 74, 18, 598, 641], [352, CX + 75.5, 21.5, 593.5, 643], [364, CX + 78, 23, 590, 642], [378, CX + 80, 22.5, 591, 640], [388, CX + 80, 19.5, 594, 637]], 3), (x, y, z) => fold(x, y, z) * 0.8);
  pair(cut(roll, loft([[374, CX + 80, 15, 599, 632], [392, CX + 80, 16.5, 597, 634]], 1)), WHITE, armW, { step: 1.2, rough: 0.65, err: 0.22, errLo: 1.6, decals: armArt });
  pair(band(sleeve, 2, (x, y, z) => Math.max(Math.abs(y - 324) - 9.5, Math.abs(z - 617) - 12.5, CX + 66 - x)), purpleBadge ? '#a9a2b8' : '#8f8d9e', armW, { step: 1, rough: 0.5, errLo: 1, decals: purpleBadge ? [] : [side([600, 310, 634, 338], { min: 0.5, scale: 4, clip: [[[606, 317], [628, 317], [626, 333], [604, 331]]] })] });
  if (purpleBadge) pair(band(sleeve, 3.4, (x, y, z) => Math.max(Math.abs(y - 324) - 4.5, Math.abs(z - 617) - 6, CX + 66 - x)), '#cf8df5', armW, { step: 1, glow: 0.3, errLo: 1 });
  const HX = CX + 82, foreW = (s: 'L' | 'R') => `fore${s}` as Bone;
  pair(loft([[362, CX + 79, 13.5, 602, 630], [382, CX + 80, 13.8, 601, 630], [402, CX + 81, 12.6, 603, 629], [424, CX + 82, 10.4, 606, 627]], 4), SKIN, (s) => (_x, y) => [`arm${s}`, `fore${s}`, smooth(362, 384, y)], { step: 1.3, rough: 0.62, errLo: 1.6 });
  pair(loft([[415, HX, 12.6, 603, 629.5], [430, HX, 13, 602, 630.5]], 3), PURPLE_DK, foreW, { step: 1.1, rough: 0.5, errLo: 1.3 });
  pair(loft([[427, HX, 12, 603, 630], [434, HX, 12, 603, 630]], 1.5), DARK, foreW, { step: 1.1, rough: 0.8, errLo: 1.3 });
  /** Fist closed around a grip that runs front to back through (HX - 5, 455). */
  const palm = blend(4, loft([[431, HX, 10.5, 604, 629], [442, HX + 1, 12, 602, 632], [456, HX + 1, 11, 601, 633], [463, HX, 8.5, 603, 631]], 3), cap([HX - 7, 440, 628], [HX - 10, 451, 634], 5.2, 4.6));
  pair(palm, STRAP, foreW, { step: 1, rough: 0.78, err: 0.2, errLo: 1.4 });
  pair(both(inflate(palm, 1), { f: (x, y, z) => Math.max(Math.hypot((z - 616) / 9, (y - 443) / 5.5) * 6 - 6, CX + 86 - x) }, 0.6), SKIN, foreW, { step: 0.9, rough: 0.62, errLo: 0.9 });
  for (const [i, dz] of [-12, -4, 4, 12].entries()) {
    const z = 617 + dz, r = i === 0 ? 4 : 4.5;
    pair(cap([HX + 1, 459, z], [HX - 3, 465, z], r + 0.7), STRAP, foreW, { step: 0.95, rough: 0.78, errLo: 1.6 });
    pair(strand([[HX - 4, 466, z, r], [HX - 11, 466, z, r], [HX - 14, 460, z, r - 0.3], [HX - 12, 454, z, r - 0.6]], 3), SKIN, foreW, { step: 0.95, rough: 0.62, errLo: 1.6 });
  }
  pair(strand([[HX - 10, 451, 634, 4.6], [HX - 14, 459, 635, 4.2], [HX - 15, 465, 631, 3.6]], 3), SKIN, foreW, { step: 0.95, rough: 0.62, errLo: 1.6 });

  // ---------------------------------------------------------------- trousers: each leg as drawn
  const legOf = (r: [number, number][]): Solid => { const z: P2[] = [[614, 684], [612, 675], [611, 670], [611, 661], [609, 657], [606, 655], [608, 652], [611, 648]]; return loft([462, 500, 520, 540, 558, 570, 582, 591].map((y, i): Ring => [y, r[i][0], r[i][1], z[i][0], z[i][1]]), 4); };
  const legL = legOf([[182, 26], [188, 27], [191.5, 24.5], [196.5, 23], [203.5, 23.5], [204, 24], [207, 21], [211, 16]]), legR = legOf([[126, 26], [119, 26.5], [115, 24], [112, 23], [112.5, 23], [113, 24], [112, 21], [110.5, 16]]);
  const seat = loft([[430, CX, 46, 609, 684], [450, CX, 50, 608, 685], [470, CX, 53, 609, 685], [486, CX, 48, 613, 682], [498, CX, 32, 624, 672]], 5);
  const legs = bump(blend(7, seat, legL, legR), (x, y, z) => 1.1 * Math.sin(y * 0.42 + Math.sin(x * 0.1 + z * 0.08) * 1.6) * smooth(545, 560, y) * smooth(592, 580, y));
  const legClipF: P2[][] = [[[98, 506], [120, 512], [139, 516], [135, 535], [131, 548], [134, 566], [129, 580], [97, 584], [93, 572], [92, 556], [93, 530]], [[172, 512], [212, 518], [215, 545], [225, 562], [225, 578], [190, 582], [183, 570], [181, 556], [174, 536]]];
  add(legs, PANTS, B.pantsW(488, 545), { step: 1.5, rough: 0.88, err: 0.32, errLo: 2, decals: [
    front([84, 500, 234, 598], { min: 1.2, fade: 4, clip: legClipF }), back([828, 534, 974, 598], { min: 1.2, fade: 4, clip: [[[844, 540], [882, 545], [879, 574], [872, 588], [838, 588], [835, 570], [842, 552]], [[922, 545], [963, 540], [965, 566], [962, 588], [928, 588], [924, 572]]] }),
    side([600, 540, 664, 598], { inner: true, min: 0.4, fade: 4, clip: [[[616, 552], [632, 554], [648, 558], [652, 566], [650, 582], [612, 584], [610, 568]]] })] });
  for (const [x, s] of [[211.5, 'L'], [110.5, 'R']] as const) {
    add(loft([[588, x, 15.8, 612, 647], [602, x, 14.8, 613.5, 645]], 2.4), PANTS, `shin${s}`, { step: 1.2, rough: 0.9, errLo: 1.5, decals: [front([92, 586, 230, 604], { min: 1, clip: [[[99, 590], [125, 590], [123, 598], [99, 598]], [[198, 593], [224, 591], [222, 599], [201, 601]]] })] });
    add(loft([[598, x, 12, 616, 641], [625, x, 12, 615, 641]], 1), SKIN_DK, `shin${s}`, { step: 1.6, rough: 0.65, errLo: 2 });
  }
  // Thigh strap, belt and pouches (mostly behind the cannon on the sheet; the side view shows the pouches)
  add(band(seat, 3, (_x, y) => Math.abs(y - 442) - 6), DARK, 'hips', { step: 1.3, rough: 0.7, errLo: 1.2 });
  add(patch(seat, [[143, 435], [165, 435], [165, 449], [143, 449]], 5, 660, 700), STEEL, 'hips', { step: 1, rough: 0.35, metal: 0.4, errLo: 1.1 });
  for (const [s, l] of [['L', legL], ['R', legR]] as const) {
    const c = s === 'L' ? 190 : 116;
    add(band(l, 2.2, (x, y) => Math.max(Math.abs(y - 505) - 4.5, s === 'L' ? 162 - x : x - 146)), STRAP, `thigh${s}`, { step: 1.2, rough: 0.7, errLo: 1.1 });
    add(both(inflate(l, 7), { f: (x, y, z) => Math.max(Math.abs(y - 497) - 12, Math.abs(z - 644) - 10, (s === 'L' ? c + 12 - x : x - c + 12)) }, 2), STRAP, `thigh${s}`, { step: 1.1, rough: 0.75, errLo: 1.3 });
    const pad: P2[] = s === 'L' ? [[189, 527], [206, 523], [215, 537], [215, 552], [205, 564], [193, 562], [184.5, 545]] : [[94, 523.5], [109, 525.5], [116, 540], [113.5, 554], [104, 562], [94, 560], [88.5, 545], [90, 530]];
    add(both(slab(pad, 'z', 640, 690, 1.5), { f: (x, y, z) => Math.max(l.f(x, y, z) - 6, -l.f(x, y, z) - 4) }, 3), '#4b4657', () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.5, errLo: 1, decals: [front(s === 'L' ? [180, 518, 220, 568] : [84, 518, 120, 566], { min: 1.7, scale: 4, trim: 1.2 })] });
    add(band(l, 1.8, (_x, y) => Math.abs(y - 545) - 4.5), DARK, `thigh${s}`, { step: 1.3, rough: 0.8, errLo: 1.1, far: false });
  }

  // ---------------------------------------------------------------- high-top trainers, turned out as drawn
  const boots = (FX: number, s: 'L' | 'R', turn: number) => {
    const d = s === 'L' ? 1 : -1, t = (q: Solid) => turnY(d > 0 ? q : mirror(q, FX), FX, 628, turn * d), T = (q: Solid, c: string, o: Partial<Part> = {}) => add(t(q), c, `shin${s}`, { step: 1.15, rough: 0.5, err: 0.2, errLo: 1.4, decals: art, ...o });
    const art = [front(s === 'L' ? [186, 594, 262, 676] : [48, 594, 138, 676], { min: 1.7, scale: 3, clip: [s === 'L' ? [[197, 606], [207, 612], [212, 602], [233, 599], [237, 604], [237, 620], [243, 634], [250, 646], [254, 660], [252, 669], [232, 671], [216, 666], [210, 656], [198, 655], [196, 640], [199, 628]] : [[86, 602], [92, 597], [107, 600], [110, 608], [124, 602], [129, 606], [128, 622], [131, 640], [131, 650], [116, 654], [104, 660], [84, 665], [62, 662], [56, 655], [60, 642], [76, 632], [84, 618]]] }), back(s === 'L' ? [808, 600, 872, 676] : [924, 600, 1000, 676], { min: 1.7, scale: 3, clip: [s === 'L' ? [[831, 612], [846, 617], [862, 614], [866, 617], [864, 632], [864, 664], [850, 667], [832, 664], [818, 658], [816, 648], [822, 638], [831, 630]] : [[934, 615], [948, 618], [962, 614], [969, 609], [971, 624], [984, 636], [992, 644], [993, 656], [975, 662], [964, 668], [934, 666], [932, 650], [934, 632]]] }), side([600, 602, 696, 675], { inner: true, min: 0.2, scale: 3, clip: [[[610, 612], [634, 614], [638, 606], [650, 606], [654, 622], [664, 636], [684, 646], [691, 658], [689, 668], [660, 672], [606, 666], [606, 650], [610, 632]]] })];
    const upper = blend(8, loft([[604, FX, 18.5, 608, 646], [622, FX, 18.5, 608, 650], [642, FX, 19, 606, 662], [664, FX, 20, 605, 684]], 3), ell([FX, 656, 669], [22, 18, 20.5]), ell([FX, 640, 655], [16, 14, 18]));
    T(both(cut(upper, cap([FX, 596, 627], [FX, 612, 627], 14)), { f: (_x, y) => y - 662 }), WHITE);
    const sole: F = (x, _y, z) => { const w = lerp(18.5, 24.5, smooth(620, 672, z)), c = Math.max(626, Math.min(670, z)); return Math.hypot((x - FX) * (22 / w), z - c) - 22; };
    T({ f: (x, y, z) => { const a = sole(x, y, z) + 2, b = Math.max(y - 672, lerp(655, 649, smooth(668, 692, z)) - y) + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 27, 646, 602, FX + 27, 673, 694] }, PURPLE, { rough: 0.6 });
    const collar = loft([[606, FX, 21, 606, 639], [630, FX, 20.5, 606, 640]], 3);
    T(cut(collar, { f: (x, y, z) => Math.max(Math.hypot(x - FX, z - 627) - 14.5, y - 626) }), WHITE);
    T(both(slab([[635, 604], [650, 603], [654, 612], [656, 634], [638, 634]] , 'x', FX - 11.5, FX + 11.5, 2.5), { f: (_x, y, z) => -upper.f(FX, y, z) - 6 }), WHITE, { errLo: 1.2 });
    T(band(upper, 3, (_x, y, z) => Math.max(Math.abs((y - 632) * 0.6 + (z - 650) * 0.8) - 6, y - 646)), PURPLE, { errLo: 1 });
  };
  boots(214, 'L', 0.26); boots(108, 'R', 0.36);
}

const B = makeBuilder(CX, BACK, AZ), { add, pair } = B, { front, side, back } = brushes('csm-m', CX, AZ, BACK);
// ---------------------------------------------------------------- head
const skull = loft([[166, CX, 24, 622, 676], [180, CX, 36, 607, 690], [200, CX, 40, 601, 693], [218, CX, 41, 602, 693], [234, CX, 41, 606, 688], [246, CX, 39.5, 612, 687], [258, CX - 0.5, 35.5, 624, 688], [268, CX - 0.5, 30, 636, 686], [277, CX - 0.5, 22, 650, 683.5], [284, CX - 0.5, 13, 662, 680.5], [289, CX - 0.5, 6, 668, 676]], 4);
const face = blend(5, cut(cut(skull, ell([132, 238, 696], [12, 8, 7]), 6), ell([176, 238, 696], [12, 8, 7]), 6),
  cap([153, 238, 687], [153, 251, 692], 2.6, 4.2), ell([153, 254, 689], [7.5, 4, 5.5]), ell([153, 266, 685], [12, 3.4, 4]), ell([153, 280, 678], [10, 6, 6]));
const FRAME_OUT: P2[] = [[108.5, 225], [117, 222.5], [139, 223], [146, 226.5], [152, 228], [158, 226], [165, 222], [180, 220.5], [200, 222], [198, 233], [193, 249], [187, 252.5], [168, 253.5], [161.5, 249.5], [157, 241], [152, 238.5], [147.5, 241], [143, 250], [137, 253.5], [122, 254.5], [116, 250], [112, 238]];
const LENS_L: P2[] = [[115, 228], [139, 226.5], [144, 231], [143, 240], [139, 248], [135, 250], [123, 251], [118, 246]], LENS_R: P2[] = [[160.5, 231], [167, 226.5], [190, 225.5], [189, 243], [184, 248], [170, 249.5], [163, 246], [160, 238]];
const head = connectNeck(face, [[263, CX, 20.5, 624, 669], [275, CX, 18.2, 623, 666], [288, CX, 19, 622, 667], [302, CX, 20.5, 621, 668]], 4.8);
add(head, SKIN, (_x, y) => ['chest', 'head', smooth(298, 285, y)], { step: 1.1, rough: 0.62, err: 0.16, errLo: 1.3, decals: [front([108, 188, 200, 291], { hd: 'clean', min: 0.5, scale: 9, trim: 1.8, fade: 2,
  clip: [[[147, 195], [160, 194], [184, 195], [190, 206], [192, 216], [198, 224], [193, 248], [190, 256], [184, 267], [175, 276], [164, 284], [153, 286.5], [143, 283], [133, 273], [126, 262], [121, 253], [111, 236], [113, 224], [120, 214], [127, 205], [133, 200], [135, 208], [141, 218], [144, 206]]] }), jawShade(CX, 287, 20)] });
pair(refinedEar([CX + 46, 240, 631], { rx: 6, ry: 14.5, rz: 10 }), SKIN, () => 'head', { step: 0.95, rough: 0.62, err: 0.14, errLo: 1.3, decals: [side([616, 220, 648, 260], { min: 0.6, scale: 4, clip: [[[624, 236], [627, 228], [632, 225], [638, 229], [642, 238], [641, 253], [636, 255], [629, 250], [624, 242]]] })] });

// ---------------------------------------------------------------- hair: shaved sides and back, then the long top
const fadeEdge: F = (_x, y, z) => y - (z > 659 ? 205 : z > 652 ? lerp(218, 206, smooth(652, 659, z)) : z > 643 ? lerp(241, 222, smooth(647, 653, z)) : lerp(265, 240, smooth(616, 640, z)));
const shaved = both(loft([[190, CX, 40, 602, 680], [200, CX, 45.5, 592.5, 684], [214, CX, 45, 594, 684], [228, CX, 43.8, 597, 680], [240, CX, 42.6, 603, 676], [250, CX, 38, 609, 668], [260, CX, 31, 616, 660], [268, CX, 25, 620, 655]], 3), { f: fadeEdge }, 1.5);
add(shaved, FADE, 'head', { step: 1.4, rough: 0.85, err: 0.22, errLo: 1.6, decals: [
  back([856, 196, 954, 270], { min: 1.5, scale: 3, trim: 2.6, clip: [[[862, 222], [872, 219], [890, 221], [902, 225], [918, 222], [935, 220], [944, 224], [940, 232], [934, 246], [919, 262], [900, 261], [886, 263], [872, 246], [864, 232]]] }),
  side([590, 196, 664, 268], { min: 0.2, scale: 3, trim: 2, clip: [[[600, 209], [617, 208], [641, 210], [658, 204], [658, 212], [651, 219], [650, 222], [634, 222], [626, 226], [621, 236], [626, 250], [620, 262], [612, 250], [602, 238], [597, 222]]] })] });
const hairline: F = (x, y, z) => { const u = Math.abs(x - 152); return z > 664 ? y - lerp(189, 206, smooth(24, 42, u)) : y - lerp(208, 204, smooth(620, 664, z)); };
const capHair = both(loft([[151, 149, 15, 630, 668], [157, 149, 27, 616, 682], [167, 151, 40, 602, 692], [179, 152, 47.5, 595, 698], [192, 152, 49.5, 591.5, 700], [204, 152, 49, 592, 697], [214, 152, 47, 594, 692]], 4), { f: hairline }, 3);
const hairArt = [
  front([82, 138, 216, 226], { hd: true, trim: 2.6, scale: 6, clip: [[[84, 140], [214, 140], [214, 210], [196, 210], [191, 214], [184, 194], [176, 190], [162, 192], [150, 193], [145, 205], [140, 217], [134, 200], [128, 200], [118, 219], [112, 212], [102, 224], [84, 210]]] }),
  back([844, 138, 972, 226], { trim: 2.6, scale: 4, clip: [[[846, 140], [970, 140], [970, 222], [956, 220], [944, 208], [935, 219], [925, 208], [917, 221], [913, 214], [902, 224], [890, 214], [885, 218], [878, 208], [873, 218], [862, 206], [846, 210]]] }),
  side([580, 138, 704, 220], { trim: 2.6, scale: 4, clip: [[[582, 140], [702, 140], [702, 196], [690, 202], [683, 214], [679, 200], [666, 216], [662, 200], [641, 210], [640, 203], [617, 207], [612, 201], [600, 208], [586, 214]]] }),
];
const lk = (...p: [number, number, number, number][]) => leaf(p, [152, 205, 648], 0.5, 8, 1);
const mop = union(capHair,
  // top spikes
  lk([160, 170, 676, 9], [146, 158, 660, 11], [134, 153, 646, 7], [127, 141, 637, 0]), lk([172, 180, 692, 8], [182, 172, 687, 9], [184, 163, 682, 6.5], [178, 151, 677, 0]),
  lk([150, 166, 650, 11], [148, 160, 630, 12], [148, 163, 612, 7], [147, 157, 601, 0]),
  // hero's right
  lk([130, 172, 676, 9], [113, 170, 662, 11], [104, 173, 646, 7], [93, 166, 632, 0]), lk([116, 182, 672, 8], [105, 191, 656, 10], [100, 200, 645, 6], [86, 202, 636, 0]), lk([120, 184, 680, 8], [109, 196, 672, 9], [104, 208, 666, 6], [102, 224, 662, 0]),
  lk([134, 178, 694, 9], [121, 188, 691, 10], [116, 203, 686, 7], [118, 220, 682, 0]), lk([150, 176, 698, 8], [139, 184, 700, 9], [135, 198, 699, 6.5], [140, 216, 694, 0]),
  // fringe swept to the hero's left
  lk([146, 176, 699, 8], [158, 176, 701, 10], [174, 182, 699, 8], [187, 192, 691, 5], [191, 213, 684, 0]), lk([150, 176, 700, 7], [156, 184, 702, 8], [168, 190, 699, 6], [181, 197, 693, 0]), lk([146, 180, 700, 7], [147, 187, 701, 7], [152, 193, 699, 4.5], [160, 196, 697, 0]), lk([156, 170, 694, 9], [176, 172, 690, 10], [192, 180, 680, 8], [201, 195, 670, 5], [204, 208, 664, 0]),
  lk([178, 174, 680, 8], [192, 169, 666, 8], [199, 172, 654, 5], [205, 178, 645, 0]), lk([186, 180, 670, 8], [200, 184, 654, 8], [205, 192, 645, 5], [212, 195, 638, 0]),
  // sides, hanging over the shaved part
  ...[-1, 1].flatMap((s) => [lk([152 + s * 42, 178, 672, 8], [152 + s * 48.5, 190, 660, 10], [152 + s * 49.5, 200, 648, 6], [152 + s * 48, 211, 640, 0]), lk([152 + s * 44, 176, 652, 8], [152 + s * 49, 188, 638, 10], [152 + s * 49, 198, 626, 6], [152 + s * 47, 208, 616, 0]), lk([152 + s * 42, 178, 632, 8], [152 + s * 45, 190, 618, 10], [152 + s * 43, 200, 606, 6], [152 + s * 41, 210, 598, 0])]),
  // back
  lk([150, 174, 610, 11], [151, 188, 594, 13], [152, 204, 589, 9], [157, 224, 591, 0]), lk([128, 176, 612, 9], [126, 190, 598, 11], [126, 204, 593, 7], [124, 220, 595, 0]), lk([172, 176, 612, 9], [178, 190, 598, 10], [182, 204, 595, 6.5], [186, 218, 598, 0]),
  lk([164, 180, 602, 7], [167, 192, 592, 9], [170, 204, 590, 6], [174, 218, 593, 0]), lk([140, 180, 600, 7], [138, 192, 591, 9], [138, 206, 590, 6], [142, 221, 592, 0]), lk([146, 178, 604, 8], [140, 186, 593, 8], [136, 191, 588, 5], [132, 192, 582, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.5, err: 0.32, errLo: 2.4, decals: hairArt, guide: capHair });

// ---------------------------------------------------------------- glasses: a curved frame in front of the face, see-through lenses
const bow = (x: number) => 696 - 21 * (Math.abs(x - 154) / 46) ** 2;
const sheet = (p: P2[], t: number, dz = 0): Solid => both(slab(p, 'z', 668, 704, 0.5), { f: (x, _y, z) => (Math.abs(z - bow(x) - dz) - t) * 0.75 }, 1.2);
add(cut(cut(sheet(soft(FRAME_OUT), 2.4), slab(soft(LENS_L), 'z', 660, 710, 0.3)), slab(soft(LENS_R), 'z', 660, 710, 0.3)), FRAME, 'head', { step: 0.85, rough: 0.3, err: 0.2, errLo: 1.5 });
// The face behind is painted without glasses, so the lenses bring the pink tint, each with one streak of glare.
for (const l of [LENS_L, LENS_R]) add(sheet(soft(swell(l, 1.07)), 0.8, -1.2), '#c98be0', 'head', { glass: true, step: 0.9, rough: 0.1, err: 0.06, errLo: 0.8 });
for (const l of [LENS_L, LENS_R]) { const c = (l[0][0] + l[4][0]) / 2; add(both(sheet(soft(l), 1.2, -0.4), { f: (x, y) => (Math.abs(x - c + (y - 238) * 0.55 + 7) - 3) * 0.87 }), '#ead2ff', 'head', { glass: true, step: 0.8, rough: 0.08, err: 0.04, errLo: 0.6 }); }
pair(both(slab([[CX + 43.4, 222], [CX + 47.4, 222], [CX + 47.4, 233], [CX + 43.4, 233]], 'z', 624, 677, 1), { f: (_x, y, z) => Math.abs(y - lerp(229, 226.5, smooth(630, 672, z))) - lerp(2.6, 4.4, smooth(626, 674, z)) }, 1), FRAME, () => 'head', { step: 0.9, rough: 0.35, errLo: 0.9 });

outfit(B, same, [
  { a: [822, 276, 578], b: [844, 386, 578], r: 16.5, clip: [[815, 294], [838, 290], [845, 320], [851, 362], [824, 367], [817, 330]], rect: [804, 284, 858, 374] },
  { a: [863, 281, 567], b: [886, 397, 567], r: 17.5, clip: [[851, 298], [879, 292], [884, 326], [891, 366], [866, 371], [858, 340]], rect: [842, 288, 900, 380] },
], false);
slim(B.parts);
cannon(B, CX, SOLE, AZ);

export default { name: 'csm-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
