import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 201, BACK = 874, AZ = 655, SOLE = 701, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#33241a', HAIR2 = '#4d3728', HAIR_DK = '#261a12';
const GREEN = '#217a47', GREEN_DK = '#165632', GLOW = '#4ade80', GLOW_HI = '#bbf7d0';
const CREAM = '#efede7', PANTS = '#2c2e32', DARK = '#23252a', STRAP = '#2d3036', METAL = '#a2aab5', NAVY = '#28457a';

const armW = B.armW(306, 382);
const legW = B.legW(486, 552);
const pantsW = B.pantsW(486, 552);

/** Exact beveled frustum / megaphone cone along Z (requires z0 < z1). */
const coneZ = (cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, e = 1.5): Solid => {
  const len = z1 - z0, dr = r1 - r0, inv = 1 / Math.hypot(len, dr), rMax = Math.max(r0, r1);
  return {
    f: (x, y, z) => {
      const t = Math.max(0, Math.min(1, (z - z0) / len));
      const side = (Math.hypot(x - cx, y - cy) - (r0 + dr * t)) * (len * inv);
      const ends = Math.max(z0 - z, z - z1);
      const a = side + e, b = ends + e;
      return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e;
    },
    b: [cx - rMax - 1, cy - rMax - 1, z0 - 1, cx + rMax + 1, cy + rMax + 1, z1 + 1],
  };
};

// ---------------------------------------------------------------- head, layered bangs, twin fluffy space buns, outward braided pigtails & green headphones
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 262, neckBotY: 298, female: true, smile: 'open',
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042', browColor: '#291c15',
});

// Smooth skull hair cap with subtle center back part & back drapes
const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 176 + (u / 24) * 5 : lerp(181, 210, smooth(24, 37, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(246, 210, smooth(AZ - 28, AZ + 8, z)), -40);
};
const capPart: F = (x, _y, z) => -1.1 * Math.exp(-(((x - CX) / 2.6) ** 2)) * smooth(AZ - 8, AZ - 30, z);
const mane = bump(both(loft([
  [148, CX, 20, AZ - 24, AZ + 32], [162, CX, 38, AZ - 40, AZ + 48], [182, CX, 43, AZ - 44, AZ + 50],
  [208, CX, 42, AZ - 44, AZ + 46], [234, CX, 36, AZ - 38, AZ + 34], [250, CX, 27, AZ - 30, AZ + 20],
], 5), { f: hairline }, 4), capPart, 1.5);
const { drape } = makeHairHelpers(CX, AZ, mane, [CX, 192, AZ]);
add(inflate(mane, -0.5), HAIR_DK, 'head', { step: 1.5, rough: 0.72 });

// Layered face-framing bangs & back drapes
const headCore: V3 = [CX, 192, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, headCore, 0.5, 9, 1);
const bangsA: Solid[] = [
  // Main left-swept forehead bang
  lk([CX + 6, 166, AZ + 45, 10], [CX - 18, 178, AZ + 49, 16], [CX - 34, 198, AZ + 45, 11.5], [CX - 40, 224, AZ + 34, 0]),
  // Main right-swept forehead bang
  lk([CX - 2, 166, AZ + 45, 10], [CX + 20, 178, AZ + 49, 15], [CX + 35, 200, AZ + 44, 11], [CX + 41, 226, AZ + 34, 0]),
  // Left & right cheek-framing temple locks
  lk([CX - 16, 184, AZ + 40, 8], [CX - 39, 214, AZ + 32, 11], [CX - 42, 244, AZ + 22, 6.5], [CX - 36, 262, AZ + 16, 0]),
  lk([CX + 16, 184, AZ + 40, 8], [CX + 39, 214, AZ + 32, 11], [CX + 42, 244, AZ + 22, 6.5], [CX + 36, 262, AZ + 16, 0]),
];
const bangsB: Solid[] = [
  // Wispy inner forehead bangs just above brows
  lk([CX + 4, 165, AZ + 47, 8.5], [CX - 6, 178, AZ + 51, 11], [CX - 12, 194, AZ + 50, 7], [CX - 10, 208, AZ + 46, 0]),
  lk([CX + 6, 165, AZ + 47, 8.5], [CX + 14, 178, AZ + 51, 10.5], [CX + 20, 194, AZ + 49, 6.8], [CX + 20, 208, AZ + 45, 0]),
  lk([CX - 8, 168, AZ + 46, 7.5], [CX - 24, 182, AZ + 48, 10], [CX - 30, 198, AZ + 44, 6.5], [CX - 30, 212, AZ + 38, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? bangsA : bangsB).push(drape((k / 7 - 0.5) * 2.9, 166, 220 - (k % 2) * 5, 12.5, 0.7));
add(union(...bangsA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...bangsB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// TWO fluffy textured high space buns (sculpted swirled core + wrapped coils + 6 messy protruding hair tufts!)
const bx = CX + 36, by = 152, bz = AZ - 15;
const bunCore: V3 = [bx, by, bz];
const bk = (...p: [number, number, number, number][]) => leaf(p, bunCore, 0.54, 8, 1);
const bunSwirl: F = (x, y, z) =>
  1.8 * Math.sin(Math.atan2(y - by, z - bz) * 5 + (x - bx) * 0.24) +
  1.15 * Math.cos(Math.atan2(x - bx, y - by) * 6 + (z - bz) * 0.18);
const bunBase = bump(ell([bx, by, bz], [17, 16, 15.5]), bunSwirl, 3);
const bunTuftsA: Solid[] = [
  bunBase,
  // Upper-outer messy flare tuft
  bk([bx + 4, by - 4, bz + 4, 8], [bx + 15, by - 14, bz + 2, 10.5], [bx + 23, by - 19, bz - 3, 6.5], [bx + 28, by - 18, bz - 8, 0]),
  // Crown forward-up curl
  bk([bx - 2, by - 8, bz + 8, 7.5], [bx + 2, by - 19, bz + 4, 9.5], [bx + 9, by - 23, bz - 4, 5.5], [bx + 15, by - 21, bz - 10, 0]),
  // Lower-outer trailing wisp
  bk([bx + 10, by + 4, bz - 4, 7], [bx + 21, by + 8, bz - 6, 8.5], [bx + 27, by + 13, bz - 9, 4.5], [bx + 30, by + 18, bz - 12, 0]),
];
const bunTuftsB: Solid[] = [
  // Coiled wrap highlight ribbon around the bun equator
  strand([[bx - 12, by - 2, bz + 12, 5.2], [bx + 2, by - 12, bz + 13, 5.6], [bx + 16, by - 4, bz + 6, 5.4], [bx + 15, by + 10, bz - 6, 5], [bx, by + 12, bz - 14, 4.8]], 5),
  // High inner-top wispy flick
  bk([bx - 6, by - 10, bz + 2, 7], [bx - 11, by - 21, bz - 3, 8.5], [bx - 8, by - 26, bz - 9, 4.5], [bx - 2, by - 26, bz - 14, 0]),
  // Outer mid-side spiky fluff
  bk([bx + 10, by - 2, bz + 5, 7.5], [bx + 22, by - 3, bz + 1, 9], [bx + 29, by + 1, bz - 5, 5], [bx + 33, by + 6, bz - 10, 0]),
  // Rear-upper messy tuft
  bk([bx + 2, by - 4, bz - 10, 7.5], [bx + 10, by - 12, bz - 19, 9], [bx + 16, by - 10, bz - 25, 5], [bx + 20, by - 4, bz - 28, 0]),
];
pair(union(...bunTuftsA), HAIR, () => 'head', { step: 1.2, rough: 0.54 });
pair(union(...bunTuftsB), HAIR2, () => 'head', { step: 1.15, rough: 0.48 });
pair(cap([CX + 24, 165, AZ - 10], [CX + 30, 159, AZ - 12], 12.2, 12), GREEN_DK, () => 'head', { step: 1.1, rough: 0.5, far: false });

// TWO long outward-angled braided pigtails (down & outward like cass-f.jpg, sculpted crisscrossed plaits, green ties & flared tassels, soft head -> chest weighting)
const braidW = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(248, 328, y) * 0.4];
const bP0: V3 = [CX + 34, 240, AZ - 24];
const bP1: V3 = [CX + 90, 306, AZ - 48];
const bAt = (t: number): V3 => [lerp(bP0[0], bP1[0], t), lerp(bP0[1], bP1[1], t), lerp(bP0[2], bP1[2], t)];
const bPlaitA: Solid[] = [strand([0, 0.25, 0.5, 0.75, 1].map((t) => [...bAt(t), lerp(6.6, 4.8, t)] as [number, number, number, number]), 4)];
const bPlaitB: Solid[] = [];
const nxX = 0.76, nxY = -0.65, nzY = 0.34, nzZ = 0.94;
for (let i = 0; i < 7; i++) {
  const t0 = i / 7, t1 = Math.min(1, t0 + 0.11), t2 = Math.min(1, t0 + 0.06), t3 = Math.min(1, t2 + 0.11);
  const r = lerp(7.2, 5.2, t0);
  const pA0 = bAt(t0), pA1 = bAt(t1);
  bPlaitA.push(cap(
    [pA0[0] + nxX * r * 0.62, pA0[1] + (nxY * 0.62 + nzY * 0.28) * r, pA0[2] + nzZ * r * 0.28],
    [pA1[0] - nxX * r * 0.25, pA1[1] - (nxY * 0.25 + nzY * 0.22) * r, pA1[2] - nzZ * r * 0.22],
    r * 0.76, r * 0.64,
  ));
  const pB0 = bAt(t2), pB1 = bAt(t3);
  bPlaitB.push(cap(
    [pB0[0] - nxX * r * 0.62, pB0[1] - (nxY * 0.62 + nzY * 0.28) * r, pB0[2] - nzZ * r * 0.28],
    [pB1[0] + nxX * r * 0.25, pB1[1] + (nxY * 0.25 + nzY * 0.22) * r, pB1[2] + nzZ * r * 0.22],
    r * 0.76, r * 0.64,
  ));
}
// Flared brushed tassel tips below each green hair tie
const tCore: V3 = [bP1[0] - 8, bP1[1] + 10, bP1[2] + 8];
const tk = (...p: [number, number, number, number][]) => leaf(p, tCore, 0.56, 8, 1);
bPlaitA.push(
  tk([bP1[0] + 1, bP1[1] + 2, bP1[2] - 1, 5.5], [bP1[0] + 8, bP1[1] + 11, bP1[2] - 3, 8.2], [bP1[0] + 14, bP1[1] + 20, bP1[2] - 5, 4.5], [bP1[0] + 18, bP1[1] + 27, bP1[2] - 6, 0]),
  tk([bP1[0] + 1, bP1[1] + 2, bP1[2] - 1, 4.8], [bP1[0] + 4, bP1[1] + 12, bP1[2] - 6, 6.8], [bP1[0] + 6, bP1[1] + 21, bP1[2] - 9, 3.6], [bP1[0] + 8, bP1[1] + 28, bP1[2] - 11, 0]),
);
bPlaitB.push(
  tk([bP1[0] + 1, bP1[1] + 2, bP1[2] - 1, 5], [bP1[0] + 11, bP1[1] + 9, bP1[2] + 1, 7], [bP1[0] + 18, bP1[1] + 16, bP1[2] + 1, 3.8], [bP1[0] + 22, bP1[1] + 22, bP1[2] + 0, 0]),
);
pair(union(...bPlaitA), HAIR, () => braidW, { step: 1.2, rough: 0.54 });
pair(union(...bPlaitB), HAIR2, () => braidW, { step: 1.2, rough: 0.48 });
// Green hair ties + fluttering green ribbon tails at the bottom of each braid
pair(cap([bP1[0] - 2, bP1[1] - 2.5, bP1[2] + 0.8], [bP1[0] + 2.2, bP1[1] + 2.8, bP1[2] - 1], 6.4, 6.2), GREEN, () => braidW, { step: 1.05, rough: 0.45 });
pair(cap([bP1[0] - 0.5, bP1[1] - 0.5, bP1[2] + 0.2], [bP1[0] + 1, bP1[1] + 1.2, bP1[2] - 0.4], 6.9, 6.9), GLOW, () => braidW, { step: 0.95, glow: 0.85, far: false });
pair(strand([[bP1[0] + 1, bP1[1] + 2, bP1[2] - 2, 2.8], [bP1[0] + 3, bP1[1] + 13, bP1[2] - 11, 2.5], [bP1[0] + 4, bP1[1] + 24, bP1[2] - 16, 1.4]], 4), GREEN, () => braidW, { step: 1.05, rough: 0.52, far: false });

// Detailed over-ear green sonic headphones (headband glides cleanly just forward of the space buns)
const cupY = ey + 2;
const cup = (x: number) => [x, cupY, AZ - 2] as V3;
pair(discX(cup(CX + 41.5), 18.5, 6, 3), DARK, () => 'head', { step: 1.25, rough: 0.72 });
pair(discX(cup(CX + 46.2), 17.4, 4, 2.2), '#33383f', () => 'head', { step: 1.2, rough: 0.42, metal: 0.35 });
pair(discX(cup(CX + 49.4), 16.8, 3.6, 2), GREEN, () => 'head', { step: 1.1, rough: 0.32, metal: 0.38 });
pair(cut(discX(cup(CX + 51.5), 15.8, 2.2, 0.9), discX(cup(CX + 52.5), 13.2, 8, 0.5)), METAL, () => 'head', { step: 0.95, rough: 0.3, metal: 0.5, errLo: 1 });
pair(discX(cup(CX + 51.8), 13.2, 1.5, 0.6), DARK, () => 'head', { step: 1.05, rough: 0.45 });
pair(cut(discX(cup(CX + 52.8), 12.6, 1.8, 0.6), discX(cup(CX + 54.4), 9.6, 8, 0.4)), GLOW, () => 'head', { step: 0.85, glow: 0.96, errLo: 0.9 });
pair(cut(discX(cup(CX + 53), 6.8, 1.8, 0.5), discX(cup(CX + 54.4), 4.4, 8, 0.4)), GLOW, () => 'head', { step: 0.85, glow: 0.96, far: false });
pair(discX(cup(CX + 53.2), 2.6, 1.6, 0.5), GLOW_HI, () => 'head', { step: 0.8, glow: 1, far: false });
add(strand([[CX - 48.5, cupY - 13, AZ - 2, 4.4], [CX - 46, 178, AZ - 1, 5], [CX - 28, 156, AZ + 1, 5.4], [CX, 148, AZ + 2, 5.8], [CX + 28, 156, AZ + 1, 5.4], [CX + 46, 178, AZ - 1, 5], [CX + 48.5, cupY - 13, AZ - 2, 4.4]], 6), GREEN, 'head', { step: 1.25, rough: 0.36, metal: 0.32 });
add(strand([[CX - 32, 160, AZ + 1, 4.1], [CX, 152, AZ + 2, 4.6], [CX + 32, 160, AZ + 1, 4.1]], 5), DARK, 'head', { step: 1.25, rough: 0.78 });
pair(rbox([CX + 48, cupY - 17, AZ - 2], [4, 6.2, 4.8], 1.5), METAL, () => 'head', { step: 1, rough: 0.32, metal: 0.52, far: false });

// ---------------------------------------------------------------- torso (green varsity jacket, cream hoodie + hood + drawstrings, Press ID, zipper, straps & back broadcast emblem)
const innerFolds: F = (x, y, z) => 0.55 * Math.sin(y * 0.25 + Math.sin(x * 0.1 + z * 0.08) * 1.5) * smooth(315, 416, y);
const inner = bump(loft([
  [288, CX, 25, AZ - 22, AZ + 24], [320, CX, 42, AZ - 28, AZ + 32],
  [384, CX, 43, AZ - 30, AZ + 34], [444, CX, 43, AZ - 28, AZ + 32],
], 4), innerFolds, 1.5);
add(inner, CREAM, 'chest', { step: 1.65, rough: 0.8 });

// Front cream hoodie drawstrings
for (const s of [-1, 1]) {
  const pts: [number, number, number, number][] = [302, 318, 335, 352].map((y, idx) => {
    const dx = CX + s * (10.5 - idx * 0.65);
    return [dx, y, frontZ(inner, dx, y) + 1.4, 1.4] as [number, number, number, number];
  });
  add(strand(pts, 4), '#f6f5f0', 'chest', { step: 0.9, rough: 0.75, far: false });
  const tip = pts[pts.length - 1];
  add(cap([tip[0], tip[1], tip[2]], [tip[0], tip[1] + 4.2, tip[2]], 1.55, 1.35), METAL, 'chest', { step: 0.85, rough: 0.35, metal: 0.45, far: false });
}

// Navy Press ID lanyard + silver clip + 3D Press ID badge card with front decal
for (const s of [-1, 1]) {
  const lPts: [number, number, number, number][] = [298, 316, 336, 353, 360].map((y, idx) => {
    const lx = CX + s * lerp(14.5, 1.4, idx / 4);
    return [lx, y, frontZ(inner, lx, y) + 1.8, 1.65] as [number, number, number, number];
  });
  add(strand(lPts, 4), NAVY, 'chest', { step: 0.95, rough: 0.68, errLo: 1.4 });
}
const badgeZ = frontZ(inner, CX, 376) + 2.3;
add(rbox([CX, 361, badgeZ], [3.4, 3, 2], 0.8), METAL, 'chest', { step: 0.85, rough: 0.3, metal: 0.55, far: false });
const badgeArt: Decal = {
  view: 'front', rect: [CX - 11.5, 361.5, CX + 11.5, 394], scale: 6,
  svg: `<rect x="${CX - 9.5}" y="363.5" width="19" height="28" rx="2.4" fill="#f8fafc" stroke="${NAVY}" stroke-width="2.1"/>
    <rect x="${CX - 8}" y="365" width="16" height="4.2" rx="1" fill="${NAVY}"/>
    <rect x="${CX - 6}" y="371.2" width="12" height="10" rx="1.3" fill="#dbeafe" stroke="#93c5fd" stroke-width="0.9"/>
    <circle cx="${CX}" cy="374.8" r="2.3" fill="#64748b"/>
    <path d="M${CX - 4} 381 Q${CX} 377.4 ${CX + 4} 381Z" fill="#64748b"/>
    <line x1="${CX - 5.5}" y1="385.2" x2="${CX + 5.5}" y2="385.2" stroke="#475569" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="${CX - 4.2}" y1="388.6" x2="${CX + 4.2}" y2="388.6" stroke="#94a3b8" stroke-width="1.2" stroke-linecap="round"/>`,
};
add(rbox([CX, 377.5, badgeZ], [9.8, 14, 1.7], 1.1), '#f4f7fb', 'chest', { step: 0.95, rough: 0.42, decals: [badgeArt] });

// Sculpted cream hoodie hood draped on upper back & wrapping neck collar
const hoodNeck = cut(
  loft([[282, CX, 35, AZ - 32, AZ + 27], [296, CX, 39, AZ - 38, AZ + 28], [312, CX, 37, AZ - 36, AZ + 24]], 3),
  ell([CX, 286, AZ + 6], [24, 27, 26]), 3,
);
const hoodBack = loft([
  [276, CX, 29, AZ - 48, AZ - 16], [292, CX, 39, AZ - 56, AZ - 19],
  [310, CX, 36, AZ - 52, AZ - 22], [324, CX, 26, AZ - 44, AZ - 24],
], 5);
const hoodCrease: F = (x, y, z) =>
  -1.35 * Math.exp(-(((x - CX) / 7.5) ** 2)) * smooth(AZ - 32, AZ - 48, z) +
  0.8 * Math.sin(y * 0.24 + x * 0.08) * smooth(282, 318, y);
add(bump(blend(6, hoodNeck, hoodBack), hoodCrease, 2), CREAM, 'chest', { step: 1.45, rough: 0.78 });

// Large glowing green broadcast-wave emblem decal on jacket back
const backRing: Decal = {
  view: 'back', rect: [BACK - 48, 328, BACK + 48, 422], glow: true, scale: 5,
  svg: `<g fill="none" stroke-linecap="round">
    <circle cx="${BACK}" cy="375" r="7.5" fill="${GLOW}"/>
    <circle cx="${BACK}" cy="375" r="4.2" fill="${GLOW_HI}"/>
    <g stroke="${GLOW}" stroke-width="5">
      <path d="M${BACK - 15} 361 A20 20 0 0 0 ${BACK - 15} 389 M${BACK + 15} 361 A20 20 0 0 1 ${BACK + 15} 389"/>
      <path d="M${BACK - 25} 351 A32 32 0 0 0 ${BACK - 25} 399 M${BACK + 25} 351 A32 32 0 0 1 ${BACK + 25} 399"/>
      <path d="M${BACK - 35} 342 A43 43 0 0 0 ${BACK - 35} 408 M${BACK + 35} 342 A43 43 0 0 1 ${BACK + 35} 408"/>
    </g>
    <g stroke="${GLOW_HI}" stroke-width="1.8" opacity=".85">
      <path d="M${BACK - 15} 361 A20 20 0 0 0 ${BACK - 15} 389 M${BACK + 15} 361 A20 20 0 0 1 ${BACK + 15} 389"/>
      <path d="M${BACK - 25} 351 A32 32 0 0 0 ${BACK - 25} 399 M${BACK + 25} 351 A32 32 0 0 1 ${BACK + 25} 399"/>
      <path d="M${BACK - 35} 342 A43 43 0 0 0 ${BACK - 35} 408 M${BACK + 35} 342 A43 43 0 0 1 ${BACK + 35} 408"/>
    </g>
  </g>`,
};

// Green varsity jacket shell with cloth bump folds
const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.22 + Math.sin(x * 0.07 + z * 0.05) * 2) * smooth(316, 418, y);
const jacket = loft([
  [288, CX, 29, AZ - 30, AZ + 24], [306, CX, 50, AZ - 36, AZ + 34], [350, CX, 52, AZ - 38, AZ + 38],
  [404, CX, 54, AZ - 38, AZ + 40], [432, CX, 52, AZ - 36, AZ + 39],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(20, 17, smooth(294, 336, y)), AZ + 8 - z);
const shell = bump(cut(jacket, { f: open }, 2), folds);
add(cut(shell, { f: inflate(jacket, -5).f }, 1), GREEN, 'chest', { step: 1.6, rough: 0.58, err: 0.34, decals: [backRing] });

// Cream ribbed hem with vertical rib grooves & thin green top seam
const hem = loft([[428, CX, 53, AZ - 37, AZ + 40], [446, CX, 50, AZ - 35, AZ + 38]], 2);
const hemAt = (a: number, b: number): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5);
const hemRib: F = (x, _y, z) => 0.58 * Math.sin(Math.atan2(x - CX, z - AZ) * 36);
add(bump(both(cut(hem, inflate(hem, -5)), { f: hemAt(428, 446) }, 0.8), hemRib, 1), CREAM, 'chest', { step: 1.35, rough: 0.82 });
add(band(hem, 0.9, hemAt(428, 432), 2), GREEN_DK, 'chest', { step: 1.25, rough: 0.68, errLo: 0.9 });

// Silver zipper rails + teeth decals + pull tab + slanted cream pockets hugging shell
for (const s of [-1, 1]) {
  const zx = CX + s * 18.5;
  const teeth: Decal = {
    view: 'front', rect: [zx - 6, 298, zx + 6, 448], scale: 4,
    svg: Array.from({ length: 36 }, (_, k) => `<rect x="${zx - 5}" y="${300 + k * 4.05}" width="10" height="1.8" fill="#34363d"/>`).join(''),
  };
  add(strand([300, 332, 366, 402, 430, 446].map((y) => [CX + s * lerp(19.5, 17.5, smooth(294, 336, y)), y, frontZ(y > 428 ? hem : jacket, CX + 20 * s, Math.min(y, 444)) - 0.6, 1.8] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.95, rough: 0.35, metal: 0.35, errLo: 2.2, decals: [teeth] });
  add(both(inflate(shell, 1.1), tilt(rbox([CX + s * 38, 398, AZ + 30], [2.8, 13.8, 34], 1.5), CX + s * 38, 398, s * -0.48), 0.6), CREAM, 'chest', { step: 1, rough: 0.62, errLo: 0.8 });
}
add(rbox([CX + 18.5, 442, frontZ(hem, CX + 19.5, 442) + 1.6], [2.3, 5.2, 1.4], 0.8), METAL, 'chest', { step: 0.85, rough: 0.3, metal: 0.55, far: false });

// Dark charcoal backpack/harness straps over both shoulders
pair(band(jacket, 2.4, (x, y, z) => Math.max(Math.abs(x - (CX + 39)) - 5.4, 294 - y, y - 408, AZ - 16 - z), 2), STRAP, () => 'chest', { step: 1.25, rough: 0.72, errLo: 1.1 });
pair(rbox([CX + 39, 335, frontZ(jacket, CX + 39, 335) + 2.4], [6.6, 4, 2.5], 1.1), METAL, () => 'chest', { step: 0.95, rough: 0.35, metal: 0.5, far: false });
pair(rbox([CX + 39, 360, frontZ(jacket, CX + 39, 360) + 2.4], [6.6, 4, 2.5], 1.1), METAL, () => 'chest', { step: 0.95, rough: 0.35, metal: 0.5, far: false });

// ---------------------------------------------------------------- arms, glowing shoulder patches, sleeve trim, ribbed cuffs & bare hands
const sleeve = bump(loft([
  [302, CX + 50, 14, AZ - 22, AZ + 15], [320, CX + 60, 19.5, AZ - 26, AZ + 17],
  [358, CX + 70, 20, AZ - 26, AZ + 17], [398, CX + 76, 20, AZ - 24, AZ + 17], [432, CX + 79, 16.5, AZ - 20, AZ + 15],
], 5), (x, y, z) => 0.95 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(358, 388, y) + 0.3));
pair(sleeve, CREAM, armW, { step: 1.55, rough: 0.66 });

// Glowing green broadcast-ring circular patch decals on BOTH outer shoulders
const patchArt: Decal = {
  view: 'side', rect: [AZ - 20, 332, AZ + 11, 364], glow: true, scale: 6,
  svg: `<g fill="none" stroke-linecap="round">
    <circle cx="${AZ - 4.5}" cy="348" r="11.8" fill="${GREEN}" stroke="${GLOW}" stroke-width="2"/>
    <circle cx="${AZ - 4.5}" cy="348" r="2.6" fill="${GLOW_HI}"/>
    <path d="M${AZ - 9.2} 343.8 A6.2 6.2 0 0 0 ${AZ - 9.2} 352.2 M${AZ + 0.2} 343.8 A6.2 6.2 0 0 1 ${AZ + 0.2} 352.2" stroke="${GLOW}" stroke-width="2"/>
    <path d="M${AZ - 12} 341 A9.4 9.4 0 0 0 ${AZ - 12} 355 M${AZ + 3} 341 A9.4 9.4 0 0 1 ${AZ + 3} 355" stroke="${GLOW_HI}" stroke-width="1.8"/>
  </g>`,
};
pair(band(sleeve, 1.85, (x, y, z) => Math.max(Math.hypot(y - 348, z - (AZ - 4.5)) - 13.5, CX + 56 - x), 2), GREEN, armW, { step: 1.1, rough: 0.48, decals: [patchArt] });

// Green mid-arm panel + dark vertical forearm trim stripe down outer sleeves
pair(band(sleeve, 1.45, (x, y, z) => Math.max(Math.abs(y - 382) - 11.5, Math.abs(z - (AZ - 4.5)) - 8.5, CX + 62 - x), 2), GREEN, armW, { step: 1.25, rough: 0.58, errLo: 1.1 });
pair(band(sleeve, 1.35, (x, y, z) => Math.max(392 - y, y - 426, Math.abs(z - (AZ - 4.5)) - 4.8, CX + 66 - x), 2), STRAP, armW, { step: 1.2, rough: 0.72, errLo: 1.1 });

// Green ribbed wrist cuffs & bare hands
const cuff = bump(loft([[424, CX + 79, 18.5, AZ - 22, AZ + 17], [442, CX + 79, 16.5, AZ - 20, AZ + 15]], 3), (x, _y, z) => 0.6 * Math.sin(Math.atan2(x - (CX + 79), z - (AZ - 2.5)) * 20), 1);
pair(cuff, GREEN, (s) => `fore${s}`, { step: 1.3, rough: 0.72 });
addHands(B, CX + 79, 440, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- cargo pants, green thigh-harness straps, leg stripes & neon-sole sneakers
const { legs } = addPants(B, {
  hipY: 452, crotchY: 486, kneeY: 552, ankleY: 610, legX: CX + 31, legWBase: 24.5,
  color: PANTS, pantsW, legW, beltColor: DARK, buckleColor: METAL,
  cargoColor: '#25272b', cargoFlapColor: '#34373d',
});

// Green thigh-harness straps (horizontal wrap + front hip-to-thigh drop strap + buckles + dangling outer tab)
const thighSlant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (CX + 31 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2.1, thighSlant(516, 0.14, 5.8)), GREEN, legW, { step: 1.35, rough: 0.58, errLo: 1.2 });
pair(band(legs, 2, (x, y, z) => Math.max(Math.abs(x - (CX + 26) - (y - 470) * 0.1) - 4.5, 454 - y, y - 516, AZ - z)), GREEN, legW, { step: 1.3, rough: 0.58, errLo: 1.2 });
for (const [bx2, by2] of [[CX + 26, 474], [CX + 30, 512]]) {
  const bz2 = frontZ(legs, bx2, by2) + 2.4;
  pair(tilt(cut(rbox([bx2, by2, bz2], [6.2, 5.8, 2.1], 1.3), rbox([bx2, by2, bz2], [3.8, 3.4, 8], 0.9)), bx2, by2, -0.1), METAL, legW, { step: 0.95, rough: 0.32, metal: 0.5, far: false });
}
// Vertical green outer leg stripe + cargo pouch clasp & dangling strap tail
pair(band(legs, 1.35, (x, y, z) => Math.max(Math.abs(z - (AZ - 4)) - 4, CX + 36 - x, 464 - y, y - 608)), GREEN, legW, { step: 1.35, rough: 0.62, errLo: 1.2 });
pair(rbox([CX + 61.5, 510, AZ - 4], [2.2, 5.2, 4.2], 1), METAL, (s) => `thigh${s}`, { step: 0.95, rough: 0.32, metal: 0.48, far: false });
pair(strand([[CX + 58, 526, AZ - 4, 2.6], [CX + 61, 546, AZ - 4, 2.4], [CX + 64, 562, AZ - 3, 2]], 4), GREEN, (s) => `thigh${s}`, { step: 1.1, rough: 0.62, errLo: 1.4 });

// White-and-green chunky sneakers with glowing neon-green soles
addBoots(B, CX + 35, AZ - 6, 610, SOLE, CREAM, GREEN, '#d8dce3', '#4ade80', 'sneaker');

// ---------------------------------------------------------------- weapon: Sonic Megaphone Blaster (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1252, 482, 0.82, true);
const my = W.gy(428), zBack = W.gz(1212), zFront = W.gz(1130);
const gun: [Solid, string, Partial<Part>?][] = [
  // Hollow flared cream megaphone cone + acoustic dark inner funnel
  [cut(coneZ(CX, my, zBack, zFront, 16, 33, 2), coneZ(CX, my, zBack + 14, zFront + 10, 8, 28, 1.5), 1.5), CREAM, { rough: 0.44 }],
  [cut(coneZ(CX, my, zBack + 10, zFront - 3, 12, 27.5, 1.2), coneZ(CX, my, zBack + 14, zFront + 6, 7.5, 25.5, 1), 1), DARK, { rough: 0.6 }],
  // Green flared outer rim collar + 4 rim clamp ribs
  [cut(coneZ(CX, my, zFront - 9, zFront + 2.5, 32, 35.8, 2), coneZ(CX, my, zFront - 12, zFront + 6, 25.5, 29, 1), 1), GREEN, { rough: 0.36, metal: 0.28 }],
  [rbox([CX, my - 33, zFront - 4], [4.5, 4, 9], 1.5), GREEN_DK, { rough: 0.4 }],
  [rbox([CX, my + 33, zFront - 4], [4.5, 4, 9], 1.5), GREEN_DK, { rough: 0.4 }],
  [rbox([CX - 33, my, zFront - 4], [4, 4.5, 9], 1.5), GREEN_DK, { rough: 0.4 }],
  [rbox([CX + 33, my, zFront - 4], [4, 4.5, 9], 1.5), GREEN_DK, { rough: 0.4 }],
  // Glowing neon-green inner emitter ring + central phase plug emitter
  [cut(coneZ(CX, my, zFront - 13, zFront - 1, 23.5, 28.5, 1), coneZ(CX, my, zFront - 15, zFront + 3, 20, 24.5, 0.8), 0.6), GLOW, { glow: 0.98, rough: 0.14 }],
  [coneZ(CX, my, zBack + 8, zFront - 16, 10, 6.5, 1.5), DARK, { rough: 0.42, metal: 0.3 }],
  [coneZ(CX, my, zFront - 18, zFront - 13, 6.6, 4.4, 0.8), GLOW_HI, { glow: 0.98, rough: 0.12 }],
  // Rear green & charcoal amplifier housing
  [W.plate([[1208, 400], [1282, 400], [1286, 412], [1286, 448], [1278, 456], [1208, 456]], 16.5, 3.2), GREEN, { rough: 0.4, metal: 0.25 }],
  [W.plate([[1214, 406], [1276, 406], [1280, 446], [1214, 446]], 17.2, 2.2), DARK, { rough: 0.65 }],
  [W.plate([[1278, 410], [1292, 414], [1292, 444], [1278, 448]], 12.5, 2), METAL, { rough: 0.35, metal: 0.48 }],
  // Circular side speaker woofer on both sides
  [discX([CX, W.gy(428), W.gz(1248)], 18.5, 18.8, 2.2), GREEN, { rough: 0.36, metal: 0.32 }],
  [discX([CX, W.gy(428), W.gz(1248)], 15.2, 19.6, 1.4), DARK, { rough: 0.48, metal: 0.25 }],
  [cut(discX([CX, W.gy(428), W.gz(1248)], 13.8, 20.4, 0.8), discX([CX, W.gy(428), W.gz(1248)], 10.6, 26, 0.5)), GLOW, { glow: 0.94, rough: 0.15 }],
  [discX([CX, W.gy(428), W.gz(1248)], 6.5, 20.6, 1.2), METAL, { rough: 0.32, metal: 0.52, far: false }],
  // Glowing green side sonic conduits with metallic collars + curved lower energy pipe
  [cap([CX + 18, my, W.gz(1224)], [CX + 18, my, W.gz(1176)], 3.8, 3.8), GLOW, { glow: 0.92, rough: 0.16 }],
  [cap([CX - 18, my, W.gz(1224)], [CX - 18, my, W.gz(1176)], 3.8, 3.8), GLOW, { glow: 0.92, rough: 0.16 }],
  [cap([CX + 18, my, W.gz(1226)], [CX + 18, my, W.gz(1218)], 5, 5), METAL, { rough: 0.35, metal: 0.5, far: false }],
  [cap([CX - 18, my, W.gz(1226)], [CX - 18, my, W.gz(1218)], 5, 5), METAL, { rough: 0.35, metal: 0.5, far: false }],
  [cap([CX + 18, my, W.gz(1182)], [CX + 18, my, W.gz(1174)], 5, 5), METAL, { rough: 0.35, metal: 0.5, far: false }],
  [cap([CX - 18, my, W.gz(1182)], [CX - 18, my, W.gz(1174)], 5, 5), METAL, { rough: 0.35, metal: 0.5, far: false }],
  [strand([[CX, W.gy(448), W.gz(1184), 3.4], [CX, W.gy(466), W.gz(1210), 3.4], [CX, W.gy(458), W.gz(1234), 3.2]], 4), GLOW, { glow: 0.9, rough: 0.18 }],
  // Hollow top carry handle
  [cut(W.plate([[1212, 378], [1274, 378], [1280, 402], [1206, 402]], 6.2, 2.2), W.plate([[1222, 386], [1264, 386], [1268, 399], [1218, 399]], 12, 1.4)), GREEN, { rough: 0.42 }],
  [W.plate([[1222, 377], [1264, 377], [1264, 386], [1222, 386]], 7, 1.8), DARK, { rough: 0.72 }],
  // Guarded trigger grip (dark pistol grip + metallic hollow D-guard + trigger)
  [W.plate([[1240, 454], [1264, 454], [1272, 502], [1248, 505]], 7.5, 2.4), DARK, { rough: 0.72 }],
  [cut(W.plate([[1198, 452], [1252, 452], [1260, 505], [1224, 506], [1192, 476]], 5.2, 2), W.plate([[1207, 460], [1244, 460], [1248, 496], [1228, 496], [1204, 473]], 12, 1.4)), METAL, { rough: 0.38, metal: 0.45 }],
  [W.plate([[1232, 458], [1240, 458], [1235, 475], [1228, 474]], 2.2, 0.8), DARK, { rough: 0.55, far: false }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.2, rough: 0.45, err: 0.3, ...o });

export default { name: 'cass-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
