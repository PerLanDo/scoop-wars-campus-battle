import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, lerp, loft, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 202, BACK = 915, AZ = 681, SOLE = 705, SCALE = 0.00508;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#33241a', HAIR2 = '#4a3425', HAIR_DK = '#261a12';
const GREEN = '#217a47', GREEN_DK = '#165632', GLOW = '#4ade80', GLOW_HI = '#bbf7d0';
const CREAM = '#efede7', PANTS = '#2c2e32', DARK = '#23252a', STRAP = '#2d3036', METAL = '#a2aab5', NAVY = '#28457a';

const armW = B.armW(308, 384);
const legW = B.legW(488, 554);
const pantsW = B.pantsW(488, 554);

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

// ---------------------------------------------------------------- head, tousled spiky hair & green sonic headphones
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 262, neckBotY: 298, smile: 'open',
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042', browColor: '#291c15',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 174 + (u / 24) * 5 : lerp(179, 208, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(244, 208, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [138, CX, 18, AZ - 24, AZ + 34], [150, CX, 36, AZ - 38, AZ + 50], [168, CX, 45, AZ - 46, AZ + 55],
  [190, CX, 47, AZ - 48, AZ + 55], [212, CX, 45, AZ - 46, AZ + 52], [234, CX, 38, AZ - 38, AZ + 42],
  [250, CX, 28, AZ - 28, AZ + 26],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 190, AZ]);
const lk = lock(0.52, 1);

// 16 fluffy tousled dark-brown spiky hair clumps matching cass-m.jpg
const locksA: Solid[] = [
  // Primary sweeping top-left crest spike
  lk([CX + 8, 168, AZ + 42, 10], [CX - 16, 148, AZ + 32, 22], [CX - 36, 138, AZ + 16, 17], [CX - 50, 130, AZ + 4, 0]),
  // Upper-right counter spike
  lk([CX + 12, 170, AZ + 42, 10], [CX + 28, 154, AZ + 28, 17], [CX + 44, 148, AZ + 14, 13], [CX + 54, 142, AZ + 2, 0]),
  // Tall center-back crown tuft
  lk([CX, 160, AZ + 18, 12], [CX - 4, 142, AZ - 10, 21], [CX - 8, 142, AZ - 36, 15], [CX - 12, 150, AZ - 54, 0]),
  // Left mid-side tousled spike above headphone
  lk([CX - 20, 178, AZ + 38, 10], [CX - 42, 168, AZ + 24, 16], [CX - 56, 166, AZ + 10, 11], [CX - 64, 164, AZ - 2, 0]),
  // Right mid-side tousled spike above headphone
  lk([CX + 20, 178, AZ + 38, 10], [CX + 42, 172, AZ + 22, 15], [CX + 54, 172, AZ + 8, 10], [CX + 60, 176, AZ - 4, 0]),
  // Center forehead swept bang
  lk([CX + 6, 168, AZ + 48, 9], [CX - 6, 180, AZ + 53, 12], [CX - 12, 194, AZ + 52, 8], [CX - 14, 206, AZ + 48, 0]),
  // Left temple fringe lock
  lk([CX - 14, 176, AZ + 46, 9], [CX - 30, 186, AZ + 46, 12.5], [CX - 38, 200, AZ + 40, 8.5], [CX - 42, 214, AZ + 30, 0]),
  // Rear-left swept crown spike
  lk([CX - 10, 162, AZ + 10, 11], [CX - 28, 150, AZ - 14, 18], [CX - 40, 154, AZ - 36, 13], [CX - 48, 164, AZ - 50, 0]),
];
const locksB: Solid[] = [
  // Tallest central upward-swept peak
  lk([CX + 4, 164, AZ + 38, 10.5], [CX - 2, 142, AZ + 20, 21], [CX - 6, 126, AZ + 2, 16], [CX - 10, 118, AZ - 14, 0]),
  // Secondary upper-right peak
  lk([CX + 10, 164, AZ + 36, 10], [CX + 20, 146, AZ + 16, 19], [CX + 28, 136, AZ - 6, 14], [CX + 34, 128, AZ - 22, 0]),
  // Left lower tousled flair
  lk([CX - 14, 174, AZ + 42, 10], [CX - 34, 176, AZ + 22, 17], [CX - 48, 184, AZ + 6, 12], [CX - 56, 192, AZ - 8, 0]),
  // Right forehead swoop bang
  lk([CX + 12, 170, AZ + 46, 9.5], [CX + 24, 180, AZ + 52, 12.5], [CX + 30, 194, AZ + 49, 8.5], [CX + 30, 208, AZ + 42, 0]),
  // Front-left forehead wisp
  lk([CX - 4, 170, AZ + 48, 8.5], [CX - 20, 180, AZ + 51, 11.5], [CX - 26, 194, AZ + 48, 7.5], [CX - 28, 206, AZ + 42, 0]),
  // Rear-right swept crown spike
  lk([CX + 12, 164, AZ + 8, 11], [CX + 28, 154, AZ - 14, 17], [CX + 38, 160, AZ - 34, 12], [CX + 44, 170, AZ - 48, 0]),
  // High forward-left flip tuft
  lk([CX + 2, 166, AZ + 44, 9.5], [CX - 18, 158, AZ + 42, 15], [CX - 34, 156, AZ + 32, 11], [CX - 46, 158, AZ + 20, 0]),
  // Right side temple fringe lock
  lk([CX + 18, 176, AZ + 44, 8.5], [CX + 34, 188, AZ + 42, 11.5], [CX + 40, 202, AZ + 34, 7.5], [CX + 42, 214, AZ + 24, 0]),
];
// 10+ back drapes layering smoothly down the back dome to the nape
for (let k = 0; k < 10; k++) (k % 2 ? locksA : locksB).push(drape((k / 9 - 0.5) * 3.1, 158, 214 - (k % 3) * 4, 13, 0.8));
for (let k = 0; k < 4; k++) (k % 2 ? locksB : locksA).push(drape(((k + 0.5) / 4 - 0.5) * 2.5, 148, 192 + (k % 2) * 5, 12.5, 2.4));

add(inflate(mane, -1), HAIR_DK, 'head', { step: 1.55, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.15, rough: 0.48 });

// Detailed over-ear green sonic headphones
const cupY = ey + 4;
const cup = (x: number) => [x, cupY, AZ - 4] as V3;
// Padded dark ear cushions + inner dark housing
pair(discX(cup(CX + 42.5), 19.5, 6.2, 3.2), DARK, () => 'head', { step: 1.25, rough: 0.72 });
pair(discX(cup(CX + 47.5), 18.2, 4.2, 2.2), '#33383f', () => 'head', { step: 1.2, rough: 0.42, metal: 0.35 });
// Metallic green outer housing rings + bevel
pair(discX(cup(CX + 50.8), 17.5, 3.8, 2), GREEN, () => 'head', { step: 1.1, rough: 0.32, metal: 0.38 });
pair(cut(discX(cup(CX + 53), 16.5, 2.2, 0.9), discX(cup(CX + 54), 13.8, 8, 0.5)), METAL, () => 'head', { step: 0.95, rough: 0.3, metal: 0.5, errLo: 1 });
// Dark speaker grille face + glowing bright-green outer & center LED rings
pair(discX(cup(CX + 53.2), 13.8, 1.5, 0.6), DARK, () => 'head', { step: 1.05, rough: 0.45 });
pair(cut(discX(cup(CX + 54.4), 13.2, 1.8, 0.6), discX(cup(CX + 56), 10.2, 8, 0.4)), GLOW, () => 'head', { step: 0.85, glow: 0.96, errLo: 0.9 });
pair(cut(discX(cup(CX + 54.6), 7.2, 1.8, 0.5), discX(cup(CX + 56), 4.6, 8, 0.4)), GLOW, () => 'head', { step: 0.85, glow: 0.96, far: false });
pair(discX(cup(CX + 54.8), 2.8, 1.6, 0.5), GLOW_HI, () => 'head', { step: 0.8, glow: 1, far: false });
// Curved green headband arch + inner dark pad + metallic swivel yokes
add(strand([[CX - 50, cupY - 14, AZ - 4, 4.6], [CX - 48, 174, AZ - 4, 5.4], [CX - 30, 150, AZ - 4, 5.8], [CX, 142, AZ - 4, 6.2], [CX + 30, 150, AZ - 4, 5.8], [CX + 48, 174, AZ - 4, 5.4], [CX + 50, cupY - 14, AZ - 4, 4.6]], 6), GREEN, 'head', { step: 1.25, rough: 0.36, metal: 0.32 });
add(strand([[CX - 34, 154, AZ - 4, 4.4], [CX, 146, AZ - 4, 5], [CX + 34, 154, AZ - 4, 4.4]], 5), DARK, 'head', { step: 1.25, rough: 0.78 });
pair(rbox([CX + 49.5, cupY - 18, AZ - 4], [4.2, 6.5, 5.2], 1.6), METAL, () => 'head', { step: 1, rough: 0.32, metal: 0.52, far: false });

// ---------------------------------------------------------------- torso (green varsity jacket, cream hoodie + hood + drawstrings, Press ID, zipper, straps & back broadcast emblem)
const innerFolds: F = (x, y, z) => 0.55 * Math.sin(y * 0.25 + Math.sin(x * 0.1 + z * 0.08) * 1.5) * smooth(315, 420, y);
const inner = bump(loft([
  [288, CX, 28, AZ - 24, AZ + 26], [320, CX, 46, AZ - 30, AZ + 34],
  [386, CX, 48, AZ - 32, AZ + 36], [448, CX, 46, AZ - 30, AZ + 34],
], 4), innerFolds, 1.5);
add(inner, CREAM, 'chest', { step: 1.65, rough: 0.8 });

// Cream hoodie drawstrings hanging from neckline
for (const s of [-1, 1]) {
  const pts: [number, number, number, number][] = [302, 318, 336, 354].map((y, idx) => {
    const dx = CX + s * (11.5 - idx * 0.7);
    return [dx, y, frontZ(inner, dx, y) + 1.4, 1.45] as [number, number, number, number];
  });
  add(strand(pts, 4), '#f6f5f0', 'chest', { step: 0.9, rough: 0.75, far: false });
  const tip = pts[pts.length - 1];
  add(cap([tip[0], tip[1], tip[2]], [tip[0], tip[1] + 4.5, tip[2]], 1.6, 1.4), METAL, 'chest', { step: 0.85, rough: 0.35, metal: 0.45, far: false });
}

// Navy Press ID lanyard + silver clip + 3D Press ID badge card with front decal
for (const s of [-1, 1]) {
  const lPts: [number, number, number, number][] = [298, 316, 336, 354, 362].map((y, idx) => {
    const lx = CX + s * lerp(15.5, 1.5, idx / 4);
    return [lx, y, frontZ(inner, lx, y) + 1.8, 1.7] as [number, number, number, number];
  });
  add(strand(lPts, 4), NAVY, 'chest', { step: 0.95, rough: 0.68, errLo: 1.4 });
}
const badgeZ = frontZ(inner, CX, 378) + 2.4;
add(rbox([CX, 362.5, badgeZ], [3.6, 3.2, 2.2], 0.9), METAL, 'chest', { step: 0.85, rough: 0.3, metal: 0.55, far: false });
const badgeArt: Decal = {
  view: 'front', rect: [CX - 12, 363, CX + 12, 396], scale: 6,
  svg: `<rect x="${CX - 10}" y="365" width="20" height="29" rx="2.5" fill="#f8fafc" stroke="${NAVY}" stroke-width="2.2"/>
    <rect x="${CX - 8.5}" y="366.5" width="17" height="4.5" rx="1" fill="${NAVY}"/>
    <rect x="${CX - 6.5}" y="373" width="13" height="10.5" rx="1.4" fill="#dbeafe" stroke="#93c5fd" stroke-width="0.9"/>
    <circle cx="${CX}" cy="376.8" r="2.4" fill="#64748b"/>
    <path d="M${CX - 4.2} 383.2 Q${CX} 379.4 ${CX + 4.2} 383.2Z" fill="#64748b"/>
    <line x1="${CX - 6}" y1="387.5" x2="${CX + 6}" y2="387.5" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="${CX - 4.5}" y1="391" x2="${CX + 4.5}" y2="391" stroke="#94a3b8" stroke-width="1.3" stroke-linecap="round"/>`,
};
add(rbox([CX, 379.5, badgeZ], [10.4, 14.5, 1.8], 1.1), '#f4f7fb', 'chest', { step: 0.95, rough: 0.42, decals: [badgeArt] });

// Sculpted cream hoodie hood draped on upper back & wrapping neck collar
const hoodNeck = cut(
  loft([[282, CX, 38, AZ - 34, AZ + 29], [296, CX, 43, AZ - 40, AZ + 30], [312, CX, 41, AZ - 38, AZ + 26]], 3),
  ell([CX, 286, AZ + 7], [26, 28, 28]), 3,
);
const hoodBack = loft([
  [276, CX, 32, AZ - 52, AZ - 16], [292, CX, 43, AZ - 60, AZ - 20],
  [310, CX, 40, AZ - 56, AZ - 24], [324, CX, 28, AZ - 46, AZ - 26],
], 5);
const hoodCrease: F = (x, y, z) =>
  -1.4 * Math.exp(-(((x - CX) / 8) ** 2)) * smooth(AZ - 34, AZ - 52, z) +
  0.85 * Math.sin(y * 0.24 + x * 0.08) * smooth(282, 318, y);
add(bump(blend(6, hoodNeck, hoodBack), hoodCrease, 2), CREAM, 'chest', { step: 1.45, rough: 0.78 });

// Large glowing green broadcast-wave emblem decal on jacket back
const backRing: Decal = {
  view: 'back', rect: [BACK - 50, 328, BACK + 50, 424], glow: true, scale: 5,
  svg: `<g fill="none" stroke-linecap="round">
    <circle cx="${BACK}" cy="376" r="8" fill="${GLOW}"/>
    <circle cx="${BACK}" cy="376" r="4.5" fill="${GLOW_HI}"/>
    <g stroke="${GLOW}" stroke-width="5.2">
      <path d="M${BACK - 16} 361 A21 21 0 0 0 ${BACK - 16} 391 M${BACK + 16} 361 A21 21 0 0 1 ${BACK + 16} 391"/>
      <path d="M${BACK - 26} 351 A33 33 0 0 0 ${BACK - 26} 401 M${BACK + 26} 351 A33 33 0 0 1 ${BACK + 26} 401"/>
      <path d="M${BACK - 36} 342 A45 45 0 0 0 ${BACK - 36} 410 M${BACK + 36} 342 A45 45 0 0 1 ${BACK + 36} 410"/>
    </g>
    <g stroke="${GLOW_HI}" stroke-width="1.9" opacity=".85">
      <path d="M${BACK - 16} 361 A21 21 0 0 0 ${BACK - 16} 391 M${BACK + 16} 361 A21 21 0 0 1 ${BACK + 16} 391"/>
      <path d="M${BACK - 26} 351 A33 33 0 0 0 ${BACK - 26} 401 M${BACK + 26} 351 A33 33 0 0 1 ${BACK + 26} 401"/>
      <path d="M${BACK - 36} 342 A45 45 0 0 0 ${BACK - 36} 410 M${BACK + 36} 342 A45 45 0 0 1 ${BACK + 36} 410"/>
    </g>
  </g>`,
};

// Green varsity jacket shell with cloth bump folds
const folds: F = (x, y, z) => 0.9 * Math.sin(y * 0.22 + Math.sin(x * 0.07 + z * 0.05) * 2) * smooth(316, 420, y);
const jacket = loft([
  [288, CX, 32, AZ - 32, AZ + 26], [306, CX, 56, AZ - 38, AZ + 36], [350, CX, 58, AZ - 40, AZ + 40],
  [404, CX, 60, AZ - 42, AZ + 44], [434, CX, 57, AZ - 39, AZ + 41],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(22, 18.5, smooth(294, 336, y)), AZ + 8 - z);
const shell = bump(cut(jacket, { f: open }, 2), folds);
add(cut(shell, { f: inflate(jacket, -5).f }, 1), GREEN, 'chest', { step: 1.6, rough: 0.58, err: 0.34, decals: [backRing] });

// Cream ribbed hem with vertical rib grooves & thin green top seam
const hem = loft([[430, CX, 58, AZ - 39, AZ + 42], [448, CX, 55, AZ - 37, AZ + 40]], 2);
const hemAt = (a: number, b: number): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5);
const hemRib: F = (x, _y, z) => 0.6 * Math.sin(Math.atan2(x - CX, z - AZ) * 38);
add(bump(both(cut(hem, inflate(hem, -5)), { f: hemAt(430, 448) }, 0.8), hemRib, 1), CREAM, 'chest', { step: 1.35, rough: 0.82 });
add(band(hem, 0.9, hemAt(430, 434), 2), GREEN_DK, 'chest', { step: 1.25, rough: 0.68, errLo: 0.9 });

// Silver zipper rails + teeth decals + pull tab + slanted cream pockets hugging shell
for (const s of [-1, 1]) {
  const zx = CX + s * 20;
  const teeth: Decal = {
    view: 'front', rect: [zx - 6, 298, zx + 6, 450], scale: 4,
    svg: Array.from({ length: 36 }, (_, k) => `<rect x="${zx - 5}" y="${300 + k * 4.1}" width="10" height="1.8" fill="#34363d"/>`).join(''),
  };
  add(strand([300, 332, 368, 404, 432, 448].map((y) => [CX + s * lerp(21, 19, smooth(294, 336, y)), y, frontZ(y > 430 ? hem : jacket, CX + 22 * s, Math.min(y, 446)) - 0.6, 1.9] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.95, rough: 0.35, metal: 0.35, errLo: 2.2, decals: [teeth] });
  add(both(inflate(shell, 1.1), tilt(rbox([CX + s * 42, 400, AZ + 32], [3, 14.5, 36], 1.5), CX + s * 42, 400, s * -0.48), 0.6), CREAM, 'chest', { step: 1, rough: 0.62, errLo: 0.8 });
}
add(rbox([CX + 20, 444, frontZ(hem, CX + 21, 444) + 1.6], [2.4, 5.5, 1.5], 0.8), METAL, 'chest', { step: 0.85, rough: 0.3, metal: 0.55, far: false });

// Dark charcoal backpack/harness straps curving over both shoulders (leaving back emblem unobstructed)
pair(band(jacket, 2.5, (x, y, z) => Math.max(Math.abs(x - (CX + 44)) - 5.8, 294 - y, y - 410, AZ - 16 - z), 2), STRAP, () => 'chest', { step: 1.25, rough: 0.72, errLo: 1.1 });
pair(rbox([CX + 44, 336, frontZ(jacket, CX + 44, 336) + 2.5], [7, 4.2, 2.6], 1.1), METAL, () => 'chest', { step: 0.95, rough: 0.35, metal: 0.5, far: false });
pair(rbox([CX + 44, 362, frontZ(jacket, CX + 44, 362) + 2.5], [7, 4.2, 2.6], 1.1), METAL, () => 'chest', { step: 0.95, rough: 0.35, metal: 0.5, far: false });

// ---------------------------------------------------------------- arms, glowing shoulder patches, sleeve trim, ribbed cuffs & bare hands
const sleeve = bump(loft([
  [302, CX + 56, 15, AZ - 24, AZ + 16], [320, CX + 66, 21, AZ - 28, AZ + 18],
  [358, CX + 76, 22, AZ - 28, AZ + 18], [398, CX + 82, 22, AZ - 26, AZ + 18], [432, CX + 85, 17.5, AZ - 22, AZ + 16],
], 5), (x, y, z) => 1.0 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(358, 390, y) + 0.3));
pair(sleeve, CREAM, armW, { step: 1.55, rough: 0.66 });

// Glowing green broadcast-ring circular patch decals on BOTH outer shoulders
const patchArt: Decal = {
  view: 'side', rect: [AZ - 22, 333, AZ + 12, 367], glow: true, scale: 6,
  svg: `<g fill="none" stroke-linecap="round">
    <circle cx="${AZ - 5}" cy="350" r="12.5" fill="${GREEN}" stroke="${GLOW}" stroke-width="2.1"/>
    <circle cx="${AZ - 5}" cy="350" r="2.7" fill="${GLOW_HI}"/>
    <path d="M${AZ - 10} 345.5 A6.5 6.5 0 0 0 ${AZ - 10} 354.5 M${AZ} 345.5 A6.5 6.5 0 0 1 ${AZ} 354.5" stroke="${GLOW}" stroke-width="2.1"/>
    <path d="M${AZ - 13} 342.5 A10 10 0 0 0 ${AZ - 13} 357.5 M${AZ + 3} 342.5 A10 10 0 0 1 ${AZ + 3} 357.5" stroke="${GLOW_HI}" stroke-width="1.9"/>
  </g>`,
};
pair(band(sleeve, 1.9, (x, y, z) => Math.max(Math.hypot(y - 350, z - (AZ - 5)) - 14.2, CX + 62 - x), 2), GREEN, armW, { step: 1.1, rough: 0.48, decals: [patchArt] });

// Green mid-arm panel + dark vertical forearm trim stripe down outer sleeves
pair(band(sleeve, 1.5, (x, y, z) => Math.max(Math.abs(y - 384) - 12, Math.abs(z - (AZ - 5)) - 9, CX + 68 - x), 2), GREEN, armW, { step: 1.25, rough: 0.58, errLo: 1.1 });
pair(band(sleeve, 1.4, (x, y, z) => Math.max(394 - y, y - 428, Math.abs(z - (AZ - 5)) - 5.2, CX + 72 - x), 2), STRAP, armW, { step: 1.2, rough: 0.72, errLo: 1.1 });

// Green ribbed wrist cuffs & bare hands
const cuff = bump(loft([[424, CX + 85, 20, AZ - 24, AZ + 18], [442, CX + 85, 17.5, AZ - 22, AZ + 16]], 3), (x, _y, z) => 0.65 * Math.sin(Math.atan2(x - (CX + 85), z - (AZ - 3)) * 20), 1);
pair(cuff, GREEN, (s) => `fore${s}`, { step: 1.3, rough: 0.72 });
addHands(B, CX + 85, 440, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- cargo pants, green thigh-harness straps, leg stripes & neon-sole sneakers
const { legs } = addPants(B, {
  hipY: 454, crotchY: 488, kneeY: 554, ankleY: 612, legX: CX + 34, legWBase: 26,
  color: PANTS, pantsW, legW, beltColor: DARK, buckleColor: METAL,
  cargoColor: '#25272b', cargoFlapColor: '#34373d',
});

// Green thigh-harness straps (horizontal wrap + front hip-to-thigh drop strap + buckles + dangling outer tab)
const thighSlant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (CX + 34 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2.2, thighSlant(518, 0.14, 6.2)), GREEN, legW, { step: 1.35, rough: 0.58, errLo: 1.2 });
pair(band(legs, 2.1, (x, y, z) => Math.max(Math.abs(x - (CX + 29) - (y - 472) * 0.1) - 4.8, 456 - y, y - 518, AZ - z)), GREEN, legW, { step: 1.3, rough: 0.58, errLo: 1.2 });
for (const [bx, by] of [[CX + 29, 476], [CX + 33, 514]]) {
  const bz = frontZ(legs, bx, by) + 2.5;
  pair(tilt(cut(rbox([bx, by, bz], [6.6, 6.2, 2.2], 1.4), rbox([bx, by, bz], [4, 3.6, 8], 0.9)), bx, by, -0.1), METAL, legW, { step: 0.95, rough: 0.32, metal: 0.5, far: false });
}
// Vertical green outer leg stripe + cargo pouch clasp & dangling strap tail
pair(band(legs, 1.4, (x, y, z) => Math.max(Math.abs(z - (AZ - 4)) - 4.2, CX + 40 - x, 466 - y, y - 610)), GREEN, legW, { step: 1.35, rough: 0.62, errLo: 1.2 });
pair(rbox([CX + 66, 512, AZ - 4], [2.4, 5.5, 4.5], 1), METAL, (s) => `thigh${s}`, { step: 0.95, rough: 0.32, metal: 0.48, far: false });
pair(strand([[CX + 62, 528, AZ - 4, 2.8], [CX + 65, 548, AZ - 4, 2.6], [CX + 68, 566, AZ - 3, 2.2]], 4), GREEN, (s) => `thigh${s}`, { step: 1.1, rough: 0.62, errLo: 1.4 });

// White-and-green chunky sneakers with glowing neon-green soles
addBoots(B, CX + 38, AZ - 6, 612, SOLE, CREAM, GREEN, '#d8dce3', '#4ade80', 'sneaker');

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
  // Circular side speaker woofer on both sides (green bezel + dark cone + glowing green ring + center dome)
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

export default { name: 'cass-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
