import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, mirror, rbox, slab, smooth, strand, tilt, turnY, union, type F, type Ring, type Solid } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { makeBuilder, makeWeaponHelper, type Builder } from './parts.ts';
import { brushes } from './sheet.ts';

// Painted from the sheet and measured with tools/trace.py and tools/grid.py, like ced-m.ts. The functions with a Kit are shared with cass-f.ts,
// because both CASS sheets draw the same headphones, sneakers, hands and megaphone, only moved.
type Pt = [number, number];
type Brush = ReturnType<typeof brushes>['front'];
export interface Kit { B: Builder; front: Brush; side: Brush; back: Brush; cx: number; backCx: number; az: number; sole: number }

export const SKIN = '#cb8761', CREAM = '#e9e7da', GREEN = '#3f8159', GREEN_DK = '#2c5e44', GLOW = '#7dfb92', GLOW_HI = '#d3ffd8', PANTS = '#3a3a3a', DARK = '#2b2d2d', STRAP = '#4a4c4a', METAL = '#a9aeae', CHAR = '#484d4e';
export const move = (p: Pt[], dx: number, dy: number): Pt[] => p.map(([x, y]) => [x + dx, y + dy]);
export const flipX = (p: Pt[], cx: number): Pt[] => p.map(([x, y]) => [2 * cx - x, y]);
/** Outline drawn in the side view, extruded across the body. */
const sideSlab = (p: Pt[], lo: number, hi: number) => slab(p, 'x', lo, hi, 0.4);

/** Rectangular buckle outline in the front view: center, half sizes, thickness. */
export const frame = (x: number, y: number, w: number, h: number, t: number): F => (a, b) => { const q = (i: number, j: number) => Math.max(Math.abs(a - x) - i, Math.abs(b - y) - j); return Math.max(q(w, h), -q(w - t, h - t)); };

/** Headphones: `cup` is the cup's center (x offset, y, z), `arch` the band's ellipse [center y, half width, half height]. */
export function headphones({ B, front, side, back, cx, backCx }: Kit, cup: [number, number, number], r: number, arch: [number, number, number], bandZ: (y: number) => number, bandY: number, ringR: [number, number]) {
  const { pair, add } = B, [ox, cy, cz] = cup, X = cx + ox, lean = (s: Solid) => tilt(s, X, cy, 0.14);
  const art = [side([cz - r - 4, cy - r - 6, cz + r + 8, cy + r + 4], { min: 1.3, scale: 5, glow: 0.22, clip: [Array.from({ length: 24 }, (_, k): Pt => [cz + (r - 2.4) * Math.cos(k * Math.PI / 12), cy + (r - 2.4) * Math.sin(k * Math.PI / 12)])] })];
  const rim = [front([cx - ox - 16, cy - r - 4, cx - ox + 12, cy + r + 4], { min: 0.7, scale: 4, glow: 0.3, trim: 1.4, clip: [[[X + 1, cy - r + 1], [X + 9, cy - r + 3], [X + 13, cy - 4], [X + 11, cy + 9], [X + 4, cy + r], [X - 6, cy + r], [X - 2, cy + 4], [X, cy - 8]].map(([x, y]): Pt => [2 * cx - x, y])] }),
    front([X - 12, cy - r - 4, X + 16, cy + r + 4], { min: 0.7, scale: 4, glow: 0.3, trim: 1.4, clip: [[[X + 1, cy - r + 1], [X + 9, cy - r + 3], [X + 13, cy - 4], [X + 11, cy + 9], [X + 4, cy + r], [X - 6, cy + r], [X - 2, cy + 4], [X, cy - 8]]] }),
    back([backCx - ox - 16, cy - r - 4, backCx - ox + 12, cy + r + 4], { min: 0.7, scale: 4, glow: 0.3, trim: 1.4, clip: [[[X + 1, cy - r + 1], [X + 9, cy - r + 3], [X + 13, cy - 4], [X + 11, cy + 9], [X + 4, cy + r], [X - 6, cy + r], [X - 2, cy + 4], [X, cy - 8]].map(([x, y]): Pt => [backCx + cx - x, y])] }),
    back([backCx + ox - 12, cy - r - 4, backCx + ox + 16, cy + r + 4], { min: 0.7, scale: 4, glow: 0.3, trim: 1.4, clip: [[[X + 1, cy - r + 1], [X + 9, cy - r + 3], [X + 13, cy - 4], [X + 11, cy + 9], [X + 4, cy + r], [X - 6, cy + r], [X - 2, cy + 4], [X, cy - 8]].map(([x, y]): Pt => [backCx + x - cx, y])] })];
  pair(lean(cut(discX([X - 6, cy, cz + 2], r + 1.6, 6.5, 4.5), discX([X - 13, cy, cz + 2], r - 8, 5, 1))), DARK, () => 'head', { step: 1.1, rough: 0.8, errLo: 1.3 });
  pair(lean(discX([X + 3.5, cy, cz], r, 8.5, 6)), GREEN, () => 'head', { step: 1, rough: 0.22, metal: 0.15, err: 0.2, errLo: 1.1, decals: [...art, ...rim] });
  const ring = (a: number, t: number, out: number) => lean(cut(discX([X + 11, cy, cz], a + t, 2.6 + out, 0.5), discX([X + 11, cy, cz], a - t, 9, 0.1)));
  pair(ring(ringR[0], 1.1, 0), GLOW, () => 'head', { step: 0.7, err: 0.1, glow: 0.95, rough: 0.3, errLo: 1.3 });
  pair(ring(ringR[1], 1, 0), GLOW, () => 'head', { step: 0.7, err: 0.1, glow: 0.95, rough: 0.3, far: false });
  pair(lean(discX([X + 11, cy, cz], 4.2, 2.7, 0.8)), GLOW_HI, () => 'head', { step: 0.7, err: 0.1, glow: 1, errLo: 1 });
  // Yoke: stem, slider and the band.
  pair(union(lean(rbox([X + 2, cy - r - 3, cz], [2.6, 6, 6.6], 1.4)), rbox([cx + arch[1] - 0.8, bandY + 6.5, cz], [3.6, 4, 7.8], 1.4), cap([cx + arch[1] - 1, bandY, cz], [cx + arch[1] + 0.5, cy - r, cz], 2.6)), METAL, () => 'head', { step: 1, rough: 0.32, metal: 0.5, errLo: 1.6, decals: [side([cz - 12, bandY - 2, cz + 12, cy - r + 4], { min: 1.2, scale: 4, trim: 1 })] });
  const [ay, rx, ry] = arch, hoop: Solid = {
    f: (x, y, z) => {
      const u = (x - cx) / rx, v = (y - ay) / ry, k = Math.hypot(u, v), g = Math.hypot(u / rx, v / ry) || 1e-6, d = Math.abs((k * (k - 1)) / g) - 2.6 + 1.2, w = Math.max(Math.abs(z - bandZ(y)) - 9, y - bandY) + 1.2;
      return Math.min(Math.max(d, w), 0) + Math.hypot(Math.max(d, 0), Math.max(w, 0)) - 1.2;
    }, b: [cx - rx - 4, ay - ry - 4, cz - 14, cx + rx + 4, bandY + 1, cz + 30],
  };
  add(hoop, GREEN, 'head', { step: 1.1, rough: 0.4, errLo: 1.1 });
}

/** High-top sneakers. (dx, dy, dz) moves them from where the male sheet has them. */
export function sneakers({ B, front, side, back, cx, backCx }: Kit, dx: number, dy: number, dz: number) {
  const FX = cx + 54 + dx, Z = 668 + dz, Y = (y: number) => y + dy, toe = (s: Solid) => turnY(s, FX, Z, 0.33), sp = (p: Pt[]) => move(p, dz, dy);
  const fo = cx - 202 + dx, L: Pt[] = [[239, 637], [251, 636], [255, 627], [272, 624], [281, 632], [284, 655], [298, 672], [304, 688], [302, 700], [270, 702], [252, 690], [239, 680]];
  const bk: Pt[] = [[950, 643], [985, 640], [988, 655], [1002, 670], [1008, 684], [1000, 692], [985, 701], [950, 700], [949, 684], [952, 660]];
  const Lf = move(L, fo, dy), Lb = move(bk, backCx - 915 + dx, dy), rect = (p: Pt[], m = 5): Decal['rect'] => [Math.min(...p.map((q) => q[0])) - m, Math.min(...p.map((q) => q[1])) - m, Math.max(...p.map((q) => q[0])) + m, Math.max(...p.map((q) => q[1])) + m];
  const outline = sp([[648, 642], [677, 642], [684, 626], [697, 626], [699, 648], [712, 665], [730, 672], [744, 685], [744, 694], [728, 700], [690, 701], [672, 697], [642, 696], [639, 686], [644, 664], [647, 648]]);
  const art = (g?: number) => [front(rect(Lf), { min: 2, scale: 3, clip: [Lf], ...(g && { glow: g }) }), front(rect(flipX(Lf, cx)), { min: 2, scale: 3, clip: [flipX(Lf, cx)], ...(g && { glow: g }) }),
    back(rect(Lb), { min: 1.9, scale: 3, clip: [Lb], ...(g && { glow: g }) }), back(rect(flipX(Lb, backCx)), { min: 1.9, scale: 3, clip: [flipX(Lb, backCx)], ...(g && { glow: g }) }),
    side(rect(outline), { inner: true, min: 0, scale: 3, clip: [outline], ...(g && { glow: g }) })];
  const up = art(), low = art(0.35).slice(2);
  const ring = (y: number, hw: number, z0: number, z1: number, p = 2.6): Ring => [Y(y), FX, hw, z0 + dz, z1 + dz, p];
  /** Region given as drawn in the side view, before the shoe is turned. */
  const drawn = (f: F): F => (x, y, z) => f(x, y, Z + (z - Z) * 0.946 - (x - FX) * 0.324);
  const upper = blend(5, loft([ring(634, 18.5, 647, 690), ring(646, 18.5, 645, 696), ring(656, 19, 644, 704), ring(664, 20, 643, 716), ring(671, 22, 642, 731), ring(679, 24, 641, 741), ring(690, 24.5, 640, 744)], 3), ell([FX + 1, Y(684), 716 + dz], [23.5, 14, 26]));
  const boot = (s: Solid, c: string, o: Partial<Part> = {}) => B.pair(toe(s), c, (k) => `shin${k}`, { step: 1.2, rough: 0.55, err: 0.22, errLo: 1.7, decals: up, ...o });
  boot(both(cut(upper, ell([FX, Y(630), 667 + dz], [14.5, 14, 17]), 2), { f: (_x, y) => y - Y(690) }), CREAM);
  // Sole: heel block and front rocker, wider than the upper, with glowing pads in the paint.
  const plan = (x: number, z: number) => { const t = smooth(655 + dz, 712 + dz, z), c = Math.max(660 + dz, Math.min(720 + dz, z)); return Math.hypot((x - FX - t) * (23 / lerp(21, 26.5, t)), z - c) - 24.5; };
  boot({ f: (x, y, z) => { const zz = z - dz, top = zz < 672 ? lerp(676, 682, smooth(640, 672, zz)) : lerp(685, 679, smooth(700, 742, zz)), bot = 703 - 13 * smooth(716, 750, zz) ** 1.4 - 6 * smooth(652, 634, zz) - 3 * smooth(662, 675, zz) * smooth(692, 678, zz), a = plan(x, z) + 2, b = Math.max(Y(top) - y, y - Y(bot)) + 2; return (Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2) * 0.9; }, b: [FX - 27, Y(675), 634 + dz, FX + 29, Y(704), 747 + dz] }, GREEN, { decals: low, rough: 0.5, errLo: 1.6 });
  // Tongue, instep straps, ankle lamp, heel cup and heel loop.
  boot(both(rbox([FX, Y(638), 691 + dz], [14, 15, 6], 4), { f: (_x, y, z) => (z - dz - 698) - (y - Y(640)) * 0.25 }, 1), CREAM, { step: 1.1, decals: art().slice(0, 2).map((d) => ({ ...d, min: 0.9 })) });
  for (const p of [[[680, 658], [698, 645], [707, 655], [689, 668]], [[695, 672], [712, 656], [722, 665], [706, 677]]] as Pt[][]) boot(band(upper, 2.2, drawn(sideSlab(sp(p), FX - 60, FX + 60).f)), GREEN, { step: 1, errLo: 1 });
  boot(band(upper, 2.4, (x, y, z) => Math.max(drawn((_x, yy, zz) => Math.hypot(yy - Y(655), zz - 664 - dz) - 8.4)(x, y, z), 6 - Math.abs(x - FX))), GREEN, { step: 0.9, errLo: 1, decals: [side([652 + dz, Y(643), 676 + dz, Y(667)], { inner: true, min: 0.6, scale: 4, glow: 0.5, clip: [sp(Array.from({ length: 16 }, (_, k): Pt => [664 + 8.6 * Math.cos(k * Math.PI / 8), 655 + 8.6 * Math.sin(k * Math.PI / 8)]))] })] });
  boot(strand([[FX, Y(648), 646 + dz, 3], [FX, Y(636), 642 + dz, 3], [FX, Y(631), 645 + dz, 2.8], [FX, Y(637), 650 + dz, 2.6]], 4), GREEN, { decals: undefined, far: true, errLo: 1.6 });
  B.pair(loft([[Y(612), FX + 1, 13.5, 654 + dz, 686 + dz], [Y(644), FX + 1, 13, 654 + dz, 686 + dz]], 2), SKIN, (s) => `shin${s}`, { step: 1.5, rough: 0.65 });
}

/** Bare relaxed hand hanging from the cuff at (x, y) with its middle at z. */
export function hands({ B }: Kit, x: number, y: number, z: number, color = SKIN) {
  const o = { step: 1, rough: 0.62, err: 0.2, errLo: 1.4 }, w = (s: 'L' | 'R') => `fore${s}` as const;
  B.pair(blend(4, loft([[y - 6, x, 10.5, z - 15, z + 10], [y + 6, x + 0.5, 11.5, z - 16, z + 14], [y + 18, x, 10.5, z - 15, z + 16], [y + 26, x - 1, 8.5, z - 14, z + 15]], 3), cap([x - 7, y + 6, z + 10], [x - 11, y + 17, z + 16], 5, 4.6),
    ...[-10.5, -3, 4.5, 11.5].map((d, k) => strand([[x + 2, y + 21, z + d, 4.6], [x + 1.5, y + 32 - (k === 0 ? 2 : 0), z + d + 1, k === 0 ? 4.2 : 4.6], [x - 3, y + 39 - (k === 0 ? 3 : 0), z + d + 2, 4.2], [x - 9, y + 38 - (k === 0 ? 3 : 0), z + d + 2, 3.8], [x - 10, y + 32, z + d + 1, 3.4]], 3)),
    strand([[x - 7, y + 12, z + 13, 5.2], [x - 9, y + 23, z + 17, 4.6], [x - 7, y + 33, z + 17, 3.8]], 3)), color, w, o);
}

/** Sonic Megaphone Blaster, measured on the male WEAPON panel (which shows it from the front left, so lengths come from the hanging one). */
export function megaphone({ B, cx, sole, az }: Kit, size = 0.78) {
  const W = makeWeaponHelper(cx, sole, az, 1255, 472, size, true), { gz, gy, plate } = W, k = size, C = gy(422);
  /** Round body along the barrel from panel x `a` (back) to `b` (front), radii in panel pixels. */
  const turned = (rows: [u: number, r: number][], e = 1): Solid => {
    const z = rows.map((q) => gz(q[0])), rr = rows.map((q) => q[1] * k), z0 = z[0], z1 = z[z.length - 1], R = Math.max(...rr);
    return { f: (x, y, zz) => { let i = 0; while (i < z.length - 2 && zz > z[i + 1]) i++; const t = Math.max(0, Math.min(1, (zz - z[i]) / (z[i + 1] - z[i]))), sl = (rr[i + 1] - rr[i]) / (z[i + 1] - z[i]), a = (Math.hypot(x - cx, y - C) - lerp(rr[i], rr[i + 1], t)) / Math.hypot(1, sl) + e, b = Math.max(z0 - zz, zz - z1) + e; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e; }, b: [cx - R - 1, C - R - 1, z0 - 1, cx + R + 1, C + R + 1, z1 + 1] };
  };
  const horn: [number, number][] = [[1212, 21], [1200, 21.5], [1185, 24], [1168, 29], [1150, 36], [1138, 41]], bore: [number, number][] = [[1190, 13], [1168, 21], [1150, 29], [1130, 38], [1112, 40]];
  const spk = (r: number, x: number, h: number, e = 0.8) => [1, -1].map((s) => discX([cx + s * x, gy(421), gz(1246)], r * k, h, e)), both2 = (f: (s: number) => Solid) => union(f(1), f(-1));
  const HW = 21 * k, clip = (s: Solid) => s;
  const list: [Solid, string, Partial<Part>?][] = [
    [cut(turned(horn, 0.8), turned(bore, 0.2)), '#e4e4d8', { rough: 0.35, errLo: 1.2 }],
    [cut(turned([[1150, 40], [1146, 45.5], [1124, 47], [1119, 45]], 1), turned(bore, 0.2)), GREEN, { rough: 0.35, metal: 0.15, errLo: 1.7 }],
    [cut(turned([[1121, 43.5], [1116, 43.5]], 0.6), turned([[1130, 38.5], [1110, 38.5]], 0.1)), GLOW, { glow: 0.95, step: 0.9, errLo: 1.5 }],
    [cut(turned([[1186, 17], [1168, 24], [1150, 32], [1128, 39.5]], 0.3), turned([[1183, 13], [1168, 19], [1150, 27], [1127, 37.5], [1110, 38]], 0.1)), CHAR, { rough: 0.7, errLo: 1.2 }],
    [turned([[1188, 11], [1146, 11], [1142, 9]], 1), '#6d7673', { rough: 0.4, metal: 0.3 }],
    [turned([[1143, 8], [1140, 8]], 0.4), '#87938e', { rough: 0.35, metal: 0.4, far: false }],
    // Four clips over the rim.
    [clip(union(...[[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => rbox([cx + a * 45 * k, C + b * 45 * k, (gz(1122) + gz(1158)) / 2], [(a ? 4 : 8) * k, (b ? 4 : 8) * k, (gz(1120) - gz(1160)) / 2], 1.2)))), METAL, { rough: 0.35, metal: 0.4, errLo: 1.8 }],
    [turned([[1213, 23], [1204, 23.5], [1199, 23]], 0.8), '#b9beb9', { rough: 0.3, metal: 0.45 }],
    // Body, rear cap, speakers, glowing conduits.
    [both(plate([[1212, 397], [1218, 393], [1262, 392], [1272, 399], [1276, 412], [1275, 432], [1268, 446], [1258, 449], [1218, 450], [1212, 446]], HW, 4), { f: (x, y) => Math.hypot(Math.max(0, Math.abs(x - cx) - 8), Math.max(0, Math.abs(y - C) - 14)) - 11 }, 2), GREEN, { rough: 0.38, metal: 0.15, err: 0.2, errLo: 1 }],
    [turned([[1288, 13], [1285, 16.5], [1274, 17]], 1.2), '#b4b8b8', { rough: 0.3, metal: 0.5 }],
    [union(...spk(23.5, HW - 1, 2.6, 1).map((s, i) => cut(s, discX([cx + (i ? -1 : 1) * (HW + 6), gy(421), gz(1246)], 17.5 * k, 7, 0.2)))), '#b4b8b4', { rough: 0.3, metal: 0.45, step: 0.95, errLo: 1.3 }],
    [union(...spk(18.5, HW - 1.2, 2.2, 0.5).map((s, i) => cut(s, discX([cx + (i ? -1 : 1) * (HW + 6), gy(421), gz(1246)], 15.8 * k, 7, 0.2)))), GLOW, { glow: 0.9, step: 0.8, errLo: 0.9 }],
    [union(...spk(16.5, HW - 1.2, 1.8, 0.4)), '#2d2b29', { rough: 0.6 }],
    [both2((s) => ell([cx + s * HW, gy(421), gz(1246)], [2.4, 5.5 * k, 5.5 * k])), '#4a4746', { rough: 0.3, metal: 0.3, step: 0.9 }],
    [both2((s) => rbox([cx + s * 20.5 * k, gy(427), (gz(1187) + gz(1213)) / 2], [4 * k, 8.5 * k, (gz(1187) - gz(1213)) / 2], 1.6)), CHAR, { rough: 0.6, errLo: 1.2 }],
    [both2((s) => cap([cx + s * 25 * k, gy(427), gz(1194)], [cx + s * 23 * k, gy(426), gz(1223)], 3.4 * k)), GLOW, { glow: 0.92, step: 0.9, errLo: 1.6 }],
    // Lower emitter block with its curved tube.
    [plate([[1176, 458], [1192, 450], [1205, 453], [1211, 468], [1203, 480], [1180, 479], [1174, 470]], 9 * k, 2), CHAR, { rough: 0.6 }],
    [ell([cx, gy(467), gz(1174)], [6.5 * k, 6.5 * k, 3.5 * k]), GLOW, { glow: 0.9, step: 0.9, errLo: 1.1 }],
    [both2((s) => strand([[cx + s * 9 * k, gy(467), gz(1194), 3.6 * k], [cx + s * 12 * k, gy(466), gz(1203), 3.6 * k], [cx + s * 13.5 * k, gy(460), gz(1211), 3.6 * k], [cx + s * 13 * k, gy(451), gz(1217), 3.4 * k]], 3)), GLOW, { glow: 0.9, step: 0.9, errLo: 1.7 }],
    // Carry handle with its glowing front.
    [cut(plate([[1194, 397], [1206, 379], [1246, 379], [1257, 397]], 7 * k, 1.8), plate([[1215, 393], [1218, 386], [1239, 386], [1243, 393]], 30, 0.8)), CHAR, { rough: 0.55, errLo: 1 }],
    [plate([[1196.5, 396], [1204, 384], [1209, 384], [1204, 396]], 7.9 * k, 0.8), GLOW, { glow: 0.85, step: 0.9, errLo: 1 }],
    // Pistol grip, trigger and the silver front handle for the left hand.
    [plate([[1238, 448], [1258, 448], [1260, 462], [1271, 494], [1266, 501], [1246, 507], [1241, 494], [1244, 482]], 8.5 * k, 2.4), CHAR, { rough: 0.72 }],
    [plate([[1225, 454], [1232, 454], [1232, 464], [1225, 465]], 3 * k, 0.8), GLOW, { glow: 0.7, step: 0.8, far: false }],
    [plate([[1218, 466], [1242, 465], [1242, 470], [1220, 471]], 3.4 * k, 0.8), CHAR, { rough: 0.6, far: false }],
    [union(plate([[1190, 478], [1207, 474], [1212, 483], [1202, 492]], 6.4 * k, 1.4), plate([[1238, 495], [1247, 495], [1249, 504], [1240, 506]], 6.4 * k, 1.2)), CHAR, { rough: 0.6 }],
    [union(plate([[1201, 490], [1212, 482], [1221, 498], [1214, 506], [1208, 504]], 6 * k, 1.6), plate([[1212, 497], [1246, 494], [1247, 503], [1211, 507]], 6 * k, 1.6)), '#b9bbb6', { rough: 0.32, metal: 0.4, errLo: 1.1 }],
  ];
  for (const [s, c, o] of list) B.add(s, c, 'gunR', { step: 1.1, rough: 0.45, err: 0.24, errLo: 1.6, ...o });
}

// ================================================================ CASS male
const CX = 202, BACK = 915, AZ = 681, SOLE = 703, SCALE = 0.00506;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, brush = brushes('cass-m', CX, AZ, BACK), { front, side, back } = brush;
const K: Kit = { B, ...brush, cx: CX, backCx: BACK, az: AZ, sole: SOLE };
const HAIR = '#3b2c25';
const armW = B.armW(302, 372), legW = B.legW(478, 556), pantsW = B.pantsW(478, 556);

// ---------------------------------------------------------------- head
const skull = loft([[156, CX, 18, 670, 706], [170, CX, 34, 654, 728], [186, CX + 0.5, 36.5, 650, 735], [200, CX + 0.5, 34.5, 652, 736], [214, CX + 0.5, 33, 656, 734], [226, CX + 0.5, 31.5, 662, 733.5], [236, CX + 0.5, 29, 670, 733.5], [246, CX + 0.5, 23, 682, 732], [253, CX + 0.5, 16, 692, 729.5], [259.5, CX + 0.5, 7, 703, 725]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 18, 212, 740], [11, 7, 7]), 5), ell([CX + 18, 212, 740], [11, 7, 7]), 5),
  cap([CX, 214, 731], [CX, 226, 736], 2.2, 3), ell([CX, 228.5, 736], [5.2, 4, 5.2]), ell([CX, 241, 730], [11, 5, 4.5]), ell([CX, 254, 723.5], [8, 5, 5.5]));
add(face, SKIN, 'head', { step: 1.1, rough: 0.62, err: 0.16, errLo: 1.2, decals: [
  front([164, 176, 242, 262], { min: 0.5, scale: 6, trim: 2, fade: 4, clip: [[[186, 178], [190, 197], [194, 197], [192, 181], [225, 179], [232, 188], [237, 200], [236, 218], [233, 232], [229, 242], [221, 251], [212, 258], [204, 260.5], [195, 259], [184, 251], [176, 242], [172, 230], [169, 214], [168, 200], [174, 190], [181, 182]]] })] });
add(loft([[236, CX, 18.5, 664, 700], [256, CX, 20, 660, 702], [268, CX, 24, 656, 710], [282, CX, 27, 654, 716], [298, CX, 26, 654, 716]], 3), SKIN, (_x, y) => ['chest', 'head', smooth(276, 254, y)], { step: 1.4, rough: 0.65, decals: [front([174, 252, 230, 292], { min: 0.8, scale: 3, trim: 2, fade: 4, clip: [[[186, 262], [202, 266], [218, 262], [220, 270], [202, 288], [184, 270]]] })] });

// ---------------------------------------------------------------- hair
const hairArt = [
  front([134, 128, 254, 206], { trim: 2.4, scale: 5, clip: [[[142, 183], [150, 176], [144, 161], [156, 163], [166, 152], [164, 138], [172, 146], [191, 143], [194, 134], [204, 143], [217, 142], [227, 151], [232, 164], [240, 176], [241, 190], [238, 198], [233, 188], [225, 178], [205, 180], [192, 178], [192, 195], [184, 187], [180, 181], [172, 190], [167, 200], [160, 190], [146, 189]]] }),
  back([866, 128, 984, 244], { trim: 2.4, scale: 4, clip: [[[878, 180], [887, 166], [900, 158], [915, 156], [934, 159], [948, 168], [956, 182], [953, 198], [947, 220], [938, 238], [893, 238], [883, 220], [876, 196]], [[891, 151], [900, 143], [914, 144], [924, 135], [928, 144], [942, 146], [953, 140], [951, 153], [940, 151], [915, 146], [898, 150]], [[958, 163], [973, 161], [964, 178], [975, 186], [964, 189], [962, 176]]] }),
  side([632, 132, 752, 246], { trim: 2.4, scale: 4, clip: [[[698, 153], [699, 137], [709, 147], [726, 152], [725, 143], [736, 158], [744, 170], [740, 181], [747, 190], [744, 197], [738, 184], [733, 181], [729, 197], [721, 183], [707, 191], [701, 199], [690, 192], [690, 172]], [[649, 153], [656, 158], [674, 152], [670, 166], [667, 194], [659, 206], [658, 219], [670, 240], [662, 230], [650, 206], [643, 202], [646, 192], [636, 184], [646, 180], [656, 164]]] }),
];
const hairline: F = (x, y, z) => { const u = x0(x); return z > 700 ? y - lerp(181, 198, smooth(20, 35, u)) : y - lerp(246, 206, smooth(668, 700, z)); };
const capHair = both(loft([[149, CX, 16, 668, 712], [154, CX, 27, 660, 727], [164, CX, 37, 652, 739], [176, CX, 41, 646, 742.5], [188, CX, 41.5, 644, 740], [202, CX, 39, 647, 726], [214, CX, 35, 652, 712], [228, CX, 28.5, 660, 700], [240, CX, 21, 668, 690]], 4), { f: hairline }, 3);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 205, 690], 0.55, 8, 1);
const mop = union(capHair,
  // top flicks: the two left ones, the crown and the right one
  lk([196, 160, 730, 9], [182, 152, 720, 11], [170, 149, 706, 7], [164, 138, 694, 0]), lk([204, 158, 726, 9], [200, 149, 714, 10], [196, 145, 705, 6], [193, 134, 698, 0]), lk([212, 160, 734, 8], [220, 154, 733, 8], [220, 149, 730, 5], [216, 141, 725, 0]),
  lk([188, 164, 734, 9], [169, 162, 722, 12], [156, 167, 706, 8], [144, 160, 692, 0]), lk([184, 172, 736, 9], [166, 176, 724, 12], [156, 184, 710, 8], [142, 183, 696, 0]),
  // front sweep and the loose strand over the forehead
  lk([206, 162, 737, 9], [192, 164, 742, 11], [184, 174, 740, 8], [191, 194, 737.5, 0]), lk([204, 160, 737, 9], [212, 164, 743, 11], [212, 174, 743, 8], [206, 182, 740, 0]), lk([210, 162, 736, 9], [225, 166, 735, 11], [234, 178, 727, 7], [238, 193, 716, 0]), lk([188, 166, 737, 8], [176, 176, 733, 9], [171, 186, 725, 6], [168, 200, 714, 0]), lk([214, 168, 740, 6], [216, 176, 745, 6], [214, 183, 747, 4], [211, 195, 743, 0]),
  // back of the head
  lk([204, 158, 680, 10], [206, 157, 668, 9], [206, 158, 660, 6], [207, 153, 649, 0]), lk([200, 164, 664, 12], [196, 174, 651, 11], [193, 182, 645, 7], [190, 185, 636, 0]), lk([210, 166, 662, 12], [214, 182, 648, 11], [216, 193, 645, 7], [217, 203, 642, 0]),
  lk([190, 164, 666, 12], [180, 182, 653, 11], [176, 194, 650, 7], [172, 206, 650, 0]), lk([216, 164, 668, 12], [226, 182, 655, 11], [230, 193, 652, 7], [233, 205, 652, 0]), lk([202, 170, 656, 12], [203, 186, 645, 10], [203, 197, 644, 6], [203, 208, 648, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.55, err: 0.24, errLo: 1.9, decals: hairArt, guide: capHair });
headphones(K, [42, 218, 677], 20, [187, 48, 38.5], (y) => 681 + (180 - y) * 0.3, 180, [14, 7.4]);

// ---------------------------------------------------------------- hoodie, varsity jacket
const torso = loft([[270, CX, 36, 654, 700], [276, CX, 60, 646, 712], [283, CX, 71, 640, 720], [296, CX, 71, 637, 725], [320, CX, 66, 635, 730], [345, CX, 64, 635, 733], [380, CX, 66, 633, 737], [405, CX, 69.5, 631, 740], [418, CX, 68, 634, 740], [426, CX, 65, 638, 738]], 4);
const gapAt = (y: number) => (y < 300 ? lerp(25, 20.5, smooth(272, 300, y)) : lerp(20.5, 31, smooth(300, 440, y)));
const inner = inflate(torso, -4), openV: F = (x, y, z) => (z > 690 ? y - (291 - x0(x) * 1.08) : -9);
const bodyArt: Pt[][] = [[[182, 306], [187, 295], [202, 299], [217, 295], [222, 306], [231, 428], [172, 428]]], badge: Pt[] = [[190, 355], [214, 355], [215, 395], [189, 395]];
add(cut(inner, { f: openV }, 1.5), CREAM, 'chest', { step: 1.4, rough: 0.8, err: 0.24, errLo: 2.2, decals: [front([168, 272, 236, 432], { min: 0.6, scale: 4, clip: bodyArt, hide: [badge] })] });
const backArt = back([842, 268, 988, 428], { min: 0.8, scale: 3, clip: [[[846, 282], [868, 276], [884, 292], [900, 304], [915, 309], [930, 304], [948, 292], [962, 276], [986, 282], [978, 330], [976, 370], [982, 402], [976, 420], [854, 420], [848, 402], [854, 370], [852, 330]]] });
add(both(cut(torso, inflate(torso, -7)), { f: (x, y, z) => (z > 690 ? gapAt(y) - x0(x) : -9) }, 0.8), GREEN_DK, 'chest', { step: 1.35, rough: 0.6, err: 0.24, errLo: 2, decals: [
  front([128, 268, 276, 428], { min: 0.4, scale: 3, clip: [[[134, 284], [144, 275], [160, 280], [172, 292], [177, 302], [173, 360], [168, 426], [140, 420], [134, 404], [140, 380], [146, 360], [147, 340], [141, 320]], [[270, 284], [260, 275], [244, 280], [230, 292], [226, 302], [230, 360], [236, 426], [264, 420], [270, 404], [264, 380], [258, 360], [257, 340], [263, 320]]] }), backArt] });
const zipArt = front([160, 256, 244, 446], { min: 0.5, scale: 4, trim: 0.6, clip: [[[160, 262], [173, 278], [182, 300], [179, 360], [173, 446], [166, 446], [171, 360], [176, 304], [166, 284], [152, 268]], [[244, 262], [231, 278], [222, 300], [225, 360], [229, 430], [236, 430], [232, 360], [227, 304], [238, 284], [252, 268]]] });
add(band(torso, 0.8, (x, y, z) => Math.max(Math.abs(x0(x) - gapAt(y) - 2.4) - 2.3, 296 - y, 700 - z)), METAL, 'chest', { step: 0.95, rough: 0.4, metal: 0.3, errLo: 1.2, decals: [zipArt] });
// Ribbed hem, zip pull and pockets.
const hem = loft([[421, CX, 66, 637, 739], [443, CX, 64.5, 639, 737]], 2);
add(hem, CREAM, 'chest', { step: 1.3, rough: 0.8, errLo: 1.1, decals: [front([132, 418, 272, 446], { min: 0.4, scale: 3, trim: 1.2, clip: [[[137, 424], [158, 428], [160, 419], [244, 419], [246, 428], [267, 424], [266, 438], [244, 443], [202, 443], [160, 443], [138, 438]]] }), back([846, 418, 984, 446], { min: 0.7, scale: 3, trim: 2, clip: [[[854, 423], [915, 428], [976, 423], [976, 437], [915, 443], [854, 437]]] })] });
add(tilt(rbox([231.5, 446, frontZ(hem, 231.5, 440) - 0.6], [3.6, 12, 1.6], 1), 231.5, 446, -0.14), METAL, 'chest', { step: 0.9, rough: 0.3, metal: 0.5, errLo: 1.2, decals: [front([222, 430, 240, 460], { min: 1.5, scale: 5, clip: [[[226, 433], [232, 433], [236, 457], [229, 458]]] })] });
// Badge on its lanyard, and the hood's cords.
add(rbox([202, 375.5, frontZ(torso, 202, 375) - 2.5], [12.8, 19.6, 1.8], 1.2), '#4c7aa8', 'chest', { step: 1, rough: 0.35, errLo: 1.2, decals: [front([186, 353, 218, 398], { min: 1.6, scale: 7, trim: 1.4, clip: [[[190, 356], [214, 356], [214, 395], [190, 395]]] })] });
add(rbox([202, 350, frontZ(torso, 202, 350) - 3], [3.4, 7, 2.4], 1), METAL, 'chest', { step: 0.9, rough: 0.35, metal: 0.4, far: false, decals: [front([196, 341, 208, 361], { min: 1.5, scale: 5, clip: [[[198, 343], [206, 343], [205, 359], [199, 359]]] })] });
for (const s of [-1, 1]) add(strand([[CX + s * 13.5, 283, 721, 2], [CX + s * 13.4, 300, 724, 2.1], [CX + s * 13, 318, 727, 1.8], [CX + s * 12.6, 330, 729, 1.2]], 4), '#f1efe4', 'chest', { step: 0.9, rough: 0.75, errLo: 1.4 });

// Hood: a hollow collar around the neck, high behind, and the rest hanging as a pouch down the back.
const hoodRing = loft([[238, CX, 38, 642, 700], [246, CX, 48, 637, 700], [256, CX, 52, 632, 702], [268, CX, 57.5, 626, 704], [276, CX, 55, 626, 708], [286, CX, 42, 630, 714], [298, CX, 30, 636, 716]], 3);
const hoodHole = loft([[228, CX, 37, 652, 718], [246, CX, 34, 655, 716], [262, CX, 27, 658, 722], [276, CX, 21, 660, 726], [290, CX, 7, 690, 730], [296, CX, 3, 700, 730]], 1);
const hoodLip: F = (_x, y, z) => 241 + Math.max(0, z - 646) * 0.4 + Math.max(0, z - 700) * 0.35 - y;
const pouch = both(loft([[246, CX, 44, 636, 672], [262, CX, 53, 627, 676], [278, CX, 58, 623, 676], [294, CX, 50, 626, 668], [308, CX, 36, 632, 660]], 6), slab([[146, 266], [152, 256], [156, 246], [175, 238], [229, 238], [248, 246], [252, 256], [259, 268], [252, 277], [236, 293], [218, 304], [202, 307.5], [186, 304], [168, 293], [153, 277]], 'z', 600, 690, 2), 4);
const hoodArt = [
  back([852, 234, 978, 312], { min: 0.5, scale: 3.5, fade: 8, clip: [[[862, 266], [869, 250], [892, 242], [915, 240], [938, 242], [961, 250], [969, 268], [952, 286], [934, 300], [915, 306], [896, 300], [878, 286]]] }),
];
const folds: F = (x, y, z) => (0.9 * Math.sin(y * 0.33 + Math.abs(x - CX) * 0.07) + 0.5 * Math.sin(y * 0.6 - x * 0.04)) * smooth(256, 268, y) * smooth(700, 660, z);
add(bump(both(cut(blend(8, hoodRing, pouch), hoodHole, 3), { f: hoodLip }, 3), folds, 2), CREAM, 'chest', { step: 1.25, rough: 0.8, err: 0.24, errLo: 2, decals: hoodArt });
// Jacket collar: folded open in front of the hood, meeting the zip.
const colRing = loft([[256, CX, 55, 640, 733, 2.6], [268, CX, 53, 640, 733, 2.6], [282, CX, 46, 640, 731, 2.5], [302, CX, 38, 640, 731]], 1);
add(both(cut(colRing, inflate(colRing, -3.2)), { f: (x, y, z) => Math.max(259 + Math.max(0, z - 698) * 0.42 - y, lerp(42, 20, smooth(258, 303, y)) - x0(x), 702 - z, y - 302) }, 1.4), GREEN, 'chest', { step: 1, rough: 0.6, errLo: 1.1 });
pair(strand([275, 281, 287, 294, 300].map((y): [number, number, number, number] => { const x = CX + lerp(42, 20, smooth(258, 303, y)) + 1; return [x, y, frontZ(colRing, x, y) - 0.6, 1.7]; }), 2), METAL, () => 'chest', { step: 0.9, rough: 0.35, metal: 0.4, errLo: 1.2 });
// Backpack straps run from the front up and over the shoulder.
const strapArt = [front([134, 268, 270, 350], { min: 0.5, scale: 4, trim: 1.4, clip: [[[146, 274], [158, 274], [155, 300], [149, 344], [140, 340], [142, 300]], [[258, 274], [246, 274], [249, 300], [256, 344], [265, 340], [262, 300]]] })];
pair(band(torso, 3, (x, y, z) => Math.max(Math.abs(x0(x) - lerp(51, 60, smooth(276, 344, y))) - lerp(8, 6, smooth(290, 344, y)), y - 344, 646 - z)), STRAP, () => 'chest', { step: 1.1, rough: 0.7, errLo: 1.6, decals: strapArt });
pair(band(torso, 3.9, (x, y, z) => Math.max(frame(CX + 55, 302, 9, 6.8, 3)(x, y, z), 690 - z), 4), METAL, () => 'chest', { step: 0.95, rough: 0.35, metal: 0.45, errLo: 1.1 });

// ---------------------------------------------------------------- arms
const sleeve = bump(loft([[281, CX + 68, 8, 656, 684], [290, CX + 70, 14, 647, 692], [304, CX + 71, 18, 643, 697], [320, CX + 74, 20.5, 643, 698], [340, CX + 78.5, 21.8, 643, 696], [360, CX + 85, 23.5, 642, 693], [380, CX + 89.5, 24.5, 643, 695], [400, CX + 95, 26, 647, 700], [412, CX + 96.5, 25, 650, 700], [422, CX + 97, 21, 654, 697], [429, CX + 98, 14, 660, 692]], 4), (x, y, z) => 0.8 * Math.sin(y * 0.26 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * smooth(350, 380, y));
const disc: Pt[] = Array.from({ length: 28 }, (_, k): Pt => [669 + 19.6 * Math.cos(k * Math.PI / 14), 316.5 + 20 * Math.sin(k * Math.PI / 14)]);
const slF: Pt[] = [[277, 292], [272, 304], [276, 325], [288, 338], [296, 344], [300, 364], [306, 384], [310, 404], [312, 416], [296, 424], [282, 420], [276, 400], [271, 376], [266, 356], [267, 330], [270, 306]];
const slB: Pt[] = [[992, 292], [989, 310], [994, 326], [1004, 338], [1008, 346], [1014, 362], [1020, 384], [1026, 404], [1022, 418], [1008, 424], [994, 420], [988, 400], [980, 376], [978, 350], [980, 330], [986, 306]];
pair(sleeve, CREAM, armW, { step: 1.4, rough: 0.7, err: 0.26, errLo: 2.1, decals: [
  side([638, 278, 706, 434], { min: 1.75, scale: 3, hide: [disc], clip: [[[646, 304], [654, 292], [669, 287], [684, 292], [694, 306], [697, 330], [694, 346], [690, 360], [693, 380], [699, 402], [696, 418], [680, 424], [666, 430], [656, 420], [650, 402], [644, 380], [643, 340]]] }),
  front([246, 280, 326, 432], { min: 0.3, clip: [slF] }), front([78, 280, 158, 432], { min: 0.3, mirror: true, clip: [slF] }), back([960, 280, 1038, 432], { min: 0.3, clip: [slB] }), back([792, 280, 870, 432], { min: 0.3, mirror: true, clip: [slB] })] });
pair(band(sleeve, 1.3, (x, y, z) => Math.max(Math.hypot((z - 669) / 19.2, (y - 316.5) / 19.6) * 19.4 - 19.4, CX + 72 - x)), GREEN, armW, { step: 1, rough: 0.5, errLo: 0.8, decals: [side([644, 292, 694, 341], { min: 0, scale: 5, trim: 0.8, glow: 0.3, clip: [disc] })] });
pair(loft([[417, CX + 98.5, 18, 660, 698], [424, CX + 99.5, 18.5, 662, 700], [440, CX + 99.5, 16.5, 665, 699]], 3), GREEN, (s) => `fore${s}`, { step: 1.2, rough: 0.75, errLo: 1.3, decals: [side([654, 412, 706, 446], { min: 1.6, scale: 3, clip: [[[666, 431], [694, 424], [698, 437], [671, 446]]] }), front([280, 414, 324, 446], { min: 0.6, scale: 3, clip: [[[287, 424], [316, 422], [316, 438], [288, 436]]] }), front([80, 414, 124, 446], { min: 0.6, scale: 3, mirror: true, clip: [[[287, 424], [316, 422], [316, 438], [288, 436]]] })] });
hands(K, CX + 99, 440, 684);

// ---------------------------------------------------------------- trousers
const leg = loft([[456, CX + 33, 30, 644, 728], [480, CX + 34, 32.5, 651, 726], [500, CX + 34.5, 31, 652, 724], [520, CX + 38, 28.5, 653, 719], [540, CX + 43.5, 29.5, 650, 716], [553, CX + 45, 28.5, 649, 713], [563, CX + 47, 27.5, 645, 710], [577, CX + 50, 31, 641, 703], [590, CX + 51, 27, 644, 703], [600, CX + 50.5, 22.5, 647, 697], [607, CX + 53.5, 17.5, 651, 691], [621, CX + 54.5, 15.5, 653, 689]], 3);
const seat = loft([[436, CX, 60, 643, 730], [452, CX, 62, 643, 729], [470, CX, 64, 647, 727], [484, CX, 57, 652, 724], [494, CX, 38, 660, 712]], 5);
const legs = blend(6, seat, leg, mirror(leg, CX));
add(legs, PANTS, pantsW, { step: 1.5, rough: 0.88, err: 0.32, errLo: 2.3, decals: [
  front([118, 436, 288, 624], { min: 1, fade: 6, clip: [[[142, 446], [170, 448], [231, 448], [262, 446], [262, 470], [258, 500], [259, 526], [268, 550], [273, 578], [270, 594], [265, 604], [267, 618], [242, 618], [238, 604], [230, 596], [223, 578], [225, 556], [214, 510], [204, 484], [200, 484], [190, 510], [181, 556], [184, 578], [176, 596], [168, 604], [164, 618], [139, 618], [139, 604], [135, 594], [133, 578], [138, 550], [145, 526], [147, 500], [142, 470]]] }),
  back([830, 436, 1000, 624], { min: 1, fade: 6, clip: [[[860, 446], [970, 446], [976, 466], [974, 520], [986, 552], [991, 577], [988, 596], [982, 606], [981, 618], [952, 618], [949, 606], [939, 596], [935, 578], [936, 556], [930, 540], [916, 488], [913, 488], [900, 540], [895, 560], [896, 580], [889, 598], [880, 606], [876, 618], [848, 618], [846, 606], [841, 594], [838, 577], [844, 552], [850, 520], [852, 466]]] }),
  side([650, 548, 696, 610], { min: 1.2, fade: 7, clip: [[[664, 562], [684, 562], [680, 580], [684, 604], [658, 604], [655, 580]]] })] });
// Thigh harness.
const strapY = (x: number) => 514 - (x0(x) - 10) * 0.3;
pair(band(legs, 2, (x, y) => Math.max(Math.abs(y - strapY(x)) - 6.2, CX + 5 - x)), GREEN, legW, { step: 1.2, rough: 0.65, errLo: 1 });
add(band(legs, 2, (x, y, z) => Math.max(Math.abs(x - lerp(241, 247, smooth(446, 500, y))) - 5, 440 - y, y - 497, 690 - z)), GREEN, legW('L'), { step: 1.1, rough: 0.65, errLo: 1 });
pair(band(legs, 3.4, (x, y, z) => Math.max(frame(CX + 46.5, 500, 8.2, 7.6, 2.8)(x + (y - 500) * 0.16, y - (x - CX - 46.5) * 0.16, z), 690 - z), 4), METAL, legW, { step: 0.95, rough: 0.35, metal: 0.45, errLo: 1.1 });
// Cargo pockets with their hanging strap ends.
pair(union(rbox([CX + 67, 502, 682], [9, 27, 17.5], 4), rbox([CX + 68.5, 489, 682], [10.2, 14, 18.6], 3)), '#343536', (s) => `thigh${s}`, { step: 1.2, rough: 0.85, errLo: 1.3 });
pair(union(rbox([CX + 78, 500, 682], [2.4, 6, 4.6], 1), tilt(rbox([CX + 88.7, 549, 677], [3.6, 4.4, 5.8], 1), CX + 88.7, 549, -0.25)), METAL, (s) => `thigh${s}`, { step: 0.95, rough: 0.4, metal: 0.35, errLo: 1.2 });
pair(slab([[279, 503], [283, 503], [287, 524], [293, 546], [288, 548], [282, 526]], 'z', 672, 682, 0.8), GREEN, (s) => `thigh${s}`, { step: 1, rough: 0.65, errLo: 1.1 });

sneakers(K, 0, 0, 0);
megaphone(K);

export default { name: 'cass-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
