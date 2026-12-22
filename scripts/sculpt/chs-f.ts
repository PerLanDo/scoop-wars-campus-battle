import { band, both, bump, cap, cut, ell, frontZ, inflate, leaf, lerp, loft, mirror, rbox, smooth, strand, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 156, BACK = 859, AZ = 611, SOLE = 690, SCALE = 0.00515;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#d89d70', HAIR = '#242029', HAIR2 = '#37303f';
const WHITE = '#f2f5fa', WHITE_SH = '#e2e9f2', AZURE = '#128ce6', AZURE_HI = '#36aaf7', AZURE_DK = '#1567b5';
const GLOW = '#38eeff', GLOW_HI = '#a6fdff', STEEL = '#828e9e', STEEL_DK = '#525c6b', DARK = '#232b3b';

const armW = B.armW(300, 374);
const legW = B.legW(486, 550);
const pantsW = B.pantsW(486, 550);

/** Vertical bevelled cylinder (Y-axis) for crisp cylindrical tanks and steel end-caps. */
const cylY = ([cx, cy, cz]: V3, r: number, h: number, e = 2): Solid => ({
  f: (x, y, z) => {
    const a = Math.hypot(x - cx, z - cz) - r + e, b = Math.abs(y - cy) - h + e;
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e;
  },
  b: [cx - r, cy - h, cz - r, cx + r, cy + h, cz + r],
});

/** Forward/backward bevelled disc (Z-axis) for flat-faced pressure gauges and stethoscope diaphragm. */
const discZ = ([cx, cy, cz]: V3, r: number, h: number, e = 1): Solid => ({
  f: (x, y, z) => {
    const a = Math.hypot(x - cx, y - cy) - r + e, b = Math.abs(z - cz) - h + e;
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e;
  },
  b: [cx - r, cy - r, cz - h, cx + r, cy + r, cz + h],
});

/** Winged Caduceus medical emblem SVG centered at (cz, cy) for outer sleeves. */
const caduceusSvg = (cz: number, cy: number, s: number) => `
  <g stroke="#14589e" stroke-width="${0.9 * s}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M${cz} ${cy - 11 * s} C${cz - 6 * s} ${cy - 18 * s} ${cz - 16 * s} ${cy - 17 * s} ${cz - 20 * s} ${cy - 12 * s}
      L${cz - 15 * s} ${cy - 9 * s} L${cz - 18 * s} ${cy - 6.5 * s} L${cz - 12 * s} ${cy - 5.5 * s} L${cz - 14 * s} ${cy - 2.5 * s}
      C${cz - 8 * s} ${cy - 3.5 * s} ${cz - 3 * s} ${cy - 6.5 * s} ${cz} ${cy - 8 * s}Z" fill="${AZURE}"/>
    <path d="M${cz} ${cy - 11 * s} C${cz + 6 * s} ${cy - 18 * s} ${cz + 16 * s} ${cy - 17 * s} ${cz + 20 * s} ${cy - 12 * s}
      L${cz + 15 * s} ${cy - 9 * s} L${cz + 18 * s} ${cy - 6.5 * s} L${cz + 12 * s} ${cy - 5.5 * s} L${cz + 14 * s} ${cy - 2.5 * s}
      C${cz + 8 * s} ${cy - 3.5 * s} ${cz + 3 * s} ${cy - 6.5 * s} ${cz} ${cy - 8 * s}Z" fill="${AZURE}"/>
    <path d="M${cz - 3 * s} ${cy - 10.5 * s} Q${cz - 11 * s} ${cy - 14.5 * s} ${cz - 16.5 * s} ${cy - 11.5 * s}
      M${cz + 3 * s} ${cy - 10.5 * s} Q${cz + 11 * s} ${cy - 14.5 * s} ${cz + 16.5 * s} ${cy - 11.5 * s}" fill="none" stroke="#d8f2ff" stroke-width="${1.2 * s}"/>
    <line x1="${cz}" y1="${cy - 16 * s}" x2="${cz}" y2="${cy + 17 * s}" stroke="${AZURE}" stroke-width="${2.6 * s}"/>
    <circle cx="${cz}" cy="${cy - 16.5 * s}" r="${2.6 * s}" fill="${AZURE_HI}"/>
    <path d="M${cz - 2.5 * s} ${cy - 11 * s} C${cz - 10 * s} ${cy - 7 * s} ${cz + 9 * s} ${cy - 1 * s} ${cz - 7 * s} ${cy + 5 * s} C${cz - 11 * s} ${cy + 8.5 * s} ${cz + 5 * s} ${cy + 12.5 * s} ${cz} ${cy + 16 * s}" fill="none" stroke="${AZURE_HI}" stroke-width="${2.2 * s}"/>
    <path d="M${cz + 2.5 * s} ${cy - 11 * s} C${cz + 10 * s} ${cy - 7 * s} ${cz - 9 * s} ${cy - 1 * s} ${cz + 7 * s} ${cy + 5 * s} C${cz + 11 * s} ${cy + 8.5 * s} ${cz - 5 * s} ${cy + 12.5 * s} ${cz} ${cy + 16 * s}" fill="none" stroke="${AZURE}" stroke-width="${2.2 * s}"/>
  </g>`;

// ---------------------------------------------------------------- head, layered side-swept bangs & textured sculpted low bun
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 252, neckBotY: 288, female: true, smile: 'closed',
  skin: SKIN, irisDark: '#26150e', irisMid: '#5a341e', irisLight: '#91603e', browColor: '#241e26',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 170 + (u / 24) * 5 : lerp(175, 202, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(236, 202, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [138, CX, 20, AZ - 24, AZ + 32], [152, CX, 38, AZ - 40, AZ + 48], [172, CX, 43.5, AZ - 44, AZ + 50],
  [198, CX, 42.5, AZ - 44, AZ + 47], [224, CX, 36.5, AZ - 39, AZ + 35], [242, CX, 28, AZ - 30, AZ + 22],
], 5), { f: hairline }, 4);
const { drape } = makeHairHelpers(CX, AZ, mane, [CX, 184, AZ]);
add(inflate(mane, -0.5), '#1e1b22', 'head', { step: 1.5, rough: 0.68 });

// Layered side-swept bangs & soft loose cheek-framing strands (matching chs-f.jpg FACE panel)
const core: V3 = [CX, 188, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, core, 0.48, 9, 1);
const hairA: Solid[] = [
  // Primary wide side-swept bang sweeping across forehead from part (x > CX) toward left temple (x < CX)
  lk([CX + 14, 152, AZ + 44, 11], [CX - 8, 162, AZ + 51, 17], [CX - 30, 182, AZ + 47, 13.5], [CX - 43, 214, AZ + 36, 0]),
  // Secondary right-side sweep framing right temple
  lk([CX + 12, 154, AZ + 45, 9.5], [CX + 28, 170, AZ + 47, 14.5], [CX + 40, 194, AZ + 40, 11], [CX + 44, 224, AZ + 28, 0]),
  // Soft loose side strands curving gracefully past both cheeks
  lk([CX - 22, 178, AZ + 38, 7.5], [CX - 42, 208, AZ + 30, 9.5], [CX - 45, 238, AZ + 22, 6], [CX - 38, 260, AZ + 16, 0]),
  lk([CX + 22, 178, AZ + 38, 7.5], [CX + 42, 208, AZ + 30, 9.5], [CX + 45, 238, AZ + 22, 6], [CX + 38, 260, AZ + 16, 0]),
  // Smooth pulled-back crown hair sheets feeding into the low bun
  lk([CX - 6, 150, AZ + 36, 13], [CX - 18, 154, AZ + 4, 18], [CX - 20, 182, AZ - 30, 16], [CX - 10, 222, AZ - 46, 0]),
  lk([CX + 10, 150, AZ + 34, 13], [CX + 22, 156, AZ + 2, 18], [CX + 22, 184, AZ - 30, 16], [CX + 10, 222, AZ - 46, 0]),
];
const hairB: Solid[] = [
  // Layered lighter wispy inner bangs across forehead
  lk([CX + 10, 154, AZ + 46, 9], [CX - 2, 168, AZ + 52, 12.5], [CX - 14, 182, AZ + 51, 8.5], [CX - 20, 195, AZ + 47, 0]),
  lk([CX + 14, 155, AZ + 46, 8.5], [CX + 24, 170, AZ + 50, 11], [CX + 32, 186, AZ + 46, 7.5], [CX + 34, 202, AZ + 40, 0]),
  lk([CX + 6, 154, AZ + 47, 7.5], [CX + 12, 166, AZ + 52, 9.5], [CX + 16, 180, AZ + 51, 6], [CX + 14, 192, AZ + 48, 0]),
  // Fine nape strands tucking neatly into the bun
  lk([CX - 28, 204, AZ + 12, 8], [CX - 34, 222, AZ - 16, 10], [CX - 22, 232, AZ - 38, 8], [CX - 8, 232, AZ - 48, 0]),
  lk([CX + 28, 204, AZ + 12, 8], [CX + 34, 222, AZ - 16, 10], [CX + 22, 232, AZ - 38, 8], [CX + 8, 232, AZ - 48, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? hairA : hairB).push(drape((k / 7 - 0.5) * 2.9, 154, 208, 12.5, 0.7));

// Sculpted textured low bun at the nape (NOT a plain sphere: layered core + wrapped twisted coils + hair tie!)
const bunC: V3 = [CX, 222, AZ - 53];
const bk = (...p: [number, number, number, number][]) => leaf(p, bunC, 0.56, 8, 1);
const bunCore = ell(bunC, [20, 16.5, 14]);
const bunCoilsA: Solid[] = [
  // Sweeping upper-left to lower-right wrapped twist band
  bk([CX - 16, 206, AZ - 46, 8.5], [CX - 4, 204, AZ - 64, 12], [CX + 14, 212, AZ - 65, 11.5], [CX + 24, 226, AZ - 54, 9], [CX + 12, 238, AZ - 46, 0]),
  // Lower-left sweeping upward wrap
  bk([CX - 18, 234, AZ - 46, 8.5], [CX - 24, 220, AZ - 58, 11], [CX - 12, 208, AZ - 66, 10.5], [CX + 6, 208, AZ - 64, 8], [CX + 18, 216, AZ - 52, 0]),
  // Diagonal cross-tuft across back of bun
  bk([CX + 18, 210, AZ - 52, 8], [CX + 10, 224, AZ - 68, 11.5], [CX - 8, 236, AZ - 64, 10], [CX - 20, 230, AZ - 50, 0]),
  // Soft tucked wispy bun tail curl
  bk([CX + 16, 228, AZ - 54, 7.5], [CX + 26, 234, AZ - 50, 8], [CX + 22, 244, AZ - 44, 5], [CX + 12, 246, AZ - 42, 0]),
];
const bunCoilsB: Solid[] = [
  // Interwoven upper highlight coil
  bk([CX + 16, 208, AZ - 48, 8], [CX + 2, 206, AZ - 66, 11], [CX - 16, 214, AZ - 64, 10.5], [CX - 22, 228, AZ - 54, 8], [CX - 10, 238, AZ - 46, 0]),
  // Lower fullness wrap
  bk([CX - 14, 234, AZ - 52, 8.5], [CX, 240, AZ - 66, 11.5], [CX + 16, 234, AZ - 62, 10], [CX + 20, 220, AZ - 50, 0]),
  // Central spiral crown tuft on back of bun
  bk([CX - 8, 216, AZ - 64, 7.5], [CX + 4, 214, AZ - 70, 9.5], [CX + 10, 226, AZ - 68, 8.5], [CX - 4, 232, AZ - 64, 0]),
];
// Hairband ring wrapping the base of the bun
add(strand([
  [CX, 206, AZ - 44, 3.2], [CX + 16, 212, AZ - 44, 3.2], [CX + 18, 226, AZ - 44, 3.2],
  [CX, 238, AZ - 44, 3.2], [CX - 18, 226, AZ - 44, 3.2], [CX - 16, 212, AZ - 44, 3.2], [CX, 206, AZ - 44, 3.2],
], 4), AZURE_DK, 'head', { step: 1.05, rough: 0.45 });
add(union(bunCore, ...hairA, ...bunCoilsA), HAIR, 'head', { step: 1.15, rough: 0.52 });
add(union(...hairB, ...bunCoilsB), HAIR2, 'head', { step: 1.15, rough: 0.48 });

// ---------------------------------------------------------------- torso: tailored white scrubs tunic, azure-white V-neck, ID badge & stethoscope
add(loft([[278, CX, 22, AZ - 19, AZ + 24], [326, CX, 28, AZ - 19, AZ + 30]], 4), SKIN, 'chest', { step: 1.6, rough: 0.62 });

const folds: F = (x, y, z) => 0.8 * Math.sin(y * 0.25 + Math.sin(x * 0.08 + z * 0.06) * 2) * smooth(316, 440, y);
const tunicBase = loft([
  [278, CX, 28, AZ - 26, AZ + 25], [298, CX, 47, AZ - 33, AZ + 33], [344, CX, 48, AZ - 35, AZ + 38],
  [392, CX, 46, AZ - 34, AZ + 37], [434, CX, 50, AZ - 36, AZ + 38], [454, CX, 51, AZ - 36, AZ + 38],
], 5);
const vNotch: F = (x, y, z) => Math.max(x0(x) - lerp(21, 0, smooth(278, 324, y)), y - 324, AZ + 7 - z);
const tunic = bump(cut(tunicBase, { f: vNotch }, 1.6), folds);
add(tunic, WHITE, 'chest', { step: 1.6, rough: 0.68, err: 0.34 });
add(band(tunicBase, 0.9, (_x, y) => Math.abs(y - 450) - 2.4, 2), WHITE_SH, 'chest', { step: 1.4, rough: 0.72, errLo: 1.1 });

// Folded azure-and-white V-neck scrubs collar
const collarRing = loft([
  [266, CX, 38, AZ - 31, AZ + 35], [280, CX, 36, AZ - 30, AZ + 33], [294, CX, 32, AZ - 29, AZ + 29],
], 1.5);
const collarLip = (y: number, z: number) => 267 + Math.max(0, z - (AZ - 28)) * 0.26 - y;
const collarGap = (x: number, y: number, z: number) => (z > AZ + 6 ? lerp(21, 15, smooth(270, 294, y)) - x0(x) : -9);
add(both(cut(collarRing, inflate(collarRing, -5)), { f: (x, y, z) => Math.max(collarLip(y, z), collarGap(x, y, z)) }, 2.4), WHITE, 'chest', { step: 1.35, rough: 0.6 });
add(both(cut(inflate(collarRing, -4.2), inflate(collarRing, -6.3)), { f: (x, y, z) => Math.max(collarLip(y, z) + 0.8, collarGap(x, y, z)) }), AZURE, 'chest', { step: 1.35, rough: 0.52 });
pair(strand([
  [CX + 21, 278, frontZ(tunicBase, CX + 21, 278) + 1.2, 3.1],
  [CX + 14, 295, frontZ(tunicBase, CX + 14, 295) + 1.4, 3.0],
  [CX + 6.5, 311, frontZ(tunicBase, CX + 6.5, 311) + 1.4, 2.8],
  [CX, 324, frontZ(tunicBase, CX, 324) + 1.4, 2.6],
], 4), AZURE, () => 'chest', { step: 1.05, rough: 0.5 });

// Medical ID badge on left chest (x > CX) with steel clip & dark-blue badge decal
const badgeX = CX + 17.5, badgeY = 374, badgeZ = frontZ(tunicBase, badgeX, badgeY) + 1.8;
const idArt: Decal = {
  view: 'front', rect: [badgeX - 8.5, badgeY - 10.5, badgeX + 8.5, badgeY + 10.5], scale: 8,
  svg: `<rect x="${badgeX - 8}" y="${badgeY - 10}" width="16" height="20" rx="1.2" fill="#f7f9fc" stroke="#2c3e5a" stroke-width="0.9"/>
    <rect x="${badgeX - 8}" y="${badgeY - 10}" width="16" height="4.8" fill="${DARK}"/>
    <rect x="${badgeX - 5}" y="${badgeY - 8.3}" width="10" height="1.5" rx="0.5" fill="${GLOW}"/>
    <rect x="${badgeX - 6.2}" y="${badgeY - 3.4}" width="5.4" height="6.4" rx="0.6" fill="${AZURE}" opacity=".85"/>
    <circle cx="${badgeX - 3.5}" cy="${badgeY - 1.1}" r="1.4" fill="#e8f5ff"/>
    <line x1="${badgeX + 0.5}" y1="${badgeY - 2.2}" x2="${badgeX + 6.3}" y2="${badgeY - 2.2}" stroke="${DARK}" stroke-width="1.2" stroke-linecap="round"/>
    <line x1="${badgeX + 0.5}" y1="${badgeY + 0.2}" x2="${badgeX + 5.8}" y2="${badgeY + 0.2}" stroke="#5b6d85" stroke-width="1.0" stroke-linecap="round"/>
    <line x1="${badgeX + 0.5}" y1="${badgeY + 2.5}" x2="${badgeX + 4.8}" y2="${badgeY + 2.5}" stroke="#5b6d85" stroke-width="1.0" stroke-linecap="round"/>
    <rect x="${badgeX - 6.5}" y="${badgeY + 5.2}" width="13" height="2.6" rx="0.6" fill="${AZURE}"/>`,
};
add(rbox([badgeX, badgeY, badgeZ], [8.1, 10.1, 1.7], 1.1), WHITE, 'chest', { step: 1.0, rough: 0.42, decals: [idArt] });
add(rbox([badgeX, badgeY - 11, badgeZ + 0.5], [3.0, 2.6, 1.7], 0.8), STEEL, 'chest', { step: 0.9, rough: 0.32, metal: 0.55, far: false });

// Detailed sculpted stethoscope curving over collar & shoulders onto chest
add(strand([
  [CX - 20, 330, AZ + 35, 3.0], [CX - 24, 304, AZ + 30, 2.9], [CX - 21, 283, AZ + 13, 2.8],
  [CX - 13, 274, AZ - 15, 2.7], [CX, 272, AZ - 26, 2.7], [CX + 13, 274, AZ - 15, 2.7],
  [CX + 21, 283, AZ + 13, 2.8], [CX + 23, 308, AZ + 32, 2.9], [CX + 19, 336, AZ + 37, 2.9], [CX + 17.5, 349, AZ + 39, 2.5],
], 5), DARK, 'chest', { step: 1.05, rough: 0.48 });
// Right chest (x < CX): metallic binaural ear-tubes & rubber ear-tips
add(cap([CX - 20, 325, AZ + 35], [CX - 20, 334, AZ + 36], 3.5, 3.3), STEEL, 'chest', { step: 0.95, rough: 0.3, metal: 0.6 });
add(strand([[CX - 20, 333, AZ + 36, 2.0], [CX - 26.5, 345, AZ + 36, 1.9], [CX - 25.5, 358, AZ + 35, 1.8]], 4), STEEL, 'chest', { step: 0.95, rough: 0.3, metal: 0.6 });
add(strand([[CX - 20, 333, AZ + 36, 2.0], [CX - 13.5, 345, AZ + 37, 1.9], [CX - 14.5, 358, AZ + 36, 1.8]], 4), STEEL, 'chest', { step: 0.95, rough: 0.3, metal: 0.6 });
add(ell([CX - 25.5, 360, AZ + 35], [2.5, 3.0, 2.5]), DARK, 'chest', { step: 0.9, rough: 0.6, far: false });
add(ell([CX - 14.5, 360, AZ + 36], [2.5, 3.0, 2.5]), DARK, 'chest', { step: 0.9, rough: 0.6, far: false });
// Left chest (x > CX): circular steel diaphragm chest-piece
add(discZ([CX + 17.5, 353, AZ + 39.5], 7.0, 2.5, 1.0), STEEL, 'chest', { step: 0.95, rough: 0.28, metal: 0.65 });
add(discZ([CX + 17.5, 353, AZ + 41.5], 5.1, 1.0, 0.45), '#e8eef8', 'chest', { step: 0.9, rough: 0.25, metal: 0.35, far: false });

// ---------------------------------------------------------------- heavy-duty glowing serum tank backpack (weighted to 'chest')
const tankZ = AZ - 54, tankY = 322, gaugeY = 324;
add(rbox([CX, 328, AZ - 34], [28, 52, 8], 4), STEEL_DK, 'chest', { step: 1.4, rough: 0.45, metal: 0.45 });
pair(rbox([CX + 24, tankY, tankZ + 2], [5.2, 60, 10], 2.4), STEEL, () => 'chest', { step: 1.25, rough: 0.36, metal: 0.5 });
pair(rbox([CX + 30, gaugeY, tankZ], [4.2, 15, 8.5], 1.8), STEEL_DK, () => 'chest', { step: 1.15, rough: 0.4, metal: 0.5 });
add(cylY([CX, gaugeY, tankZ], 23.2, 9.0, 2), STEEL_DK, 'chest', { step: 1.2, rough: 0.38, metal: 0.5 });

const tankArt: Decal = {
  view: 'back', rect: [BACK - 21, 268, BACK + 21, 376], glow: true, scale: 4,
  svg: `<rect x="${BACK - 13}" y="276" width="4.8" height="92" rx="2.4" fill="#ffffff" opacity=".45"/>
    <rect x="${BACK + 8}" y="282" width="2.6" height="80" rx="1.3" fill="#d4feff" opacity=".32"/>
    <circle cx="${BACK - 5}" cy="294" r="3.2" fill="#e6ffff" opacity=".75"/><circle cx="${BACK + 5}" cy="286" r="2.1" fill="#e6ffff" opacity=".68"/>
    <circle cx="${BACK + 6}" cy="348" r="3.0" fill="#e6ffff" opacity=".7"/><circle cx="${BACK - 7}" cy="356" r="2.2" fill="#e6ffff" opacity=".65"/>`,
};
add(cylY([CX, tankY, tankZ], 20.5, 54, 4.8), GLOW, 'chest', { step: 1.3, glow: 0.85, rough: 0.14, decals: [tankArt] });
add(cylY([CX, 278, tankZ], 20.8, 3.0, 1.3), GLOW_HI, 'chest', { step: 1.15, glow: 1.0, rough: 0.1, far: false });

// Top & bottom heavy steel caps + pressure valve fittings
add(cylY([CX, 263, tankZ], 23.0, 9.0, 2.4), STEEL, 'chest', { step: 1.2, rough: 0.34, metal: 0.55 });
add(cylY([CX, 251, tankZ], 15.2, 5.2, 1.8), STEEL_DK, 'chest', { step: 1.15, rough: 0.38, metal: 0.55 });
add(cylY([CX, 243, tankZ], 6.4, 4.0, 1.4), STEEL, 'chest', { step: 1.05, rough: 0.32, metal: 0.6 });
add(cylY([CX, 381, tankZ], 23.0, 9.0, 2.4), STEEL, 'chest', { step: 1.2, rough: 0.34, metal: 0.55 });
add(cylY([CX, 393, tankZ], 15.2, 5.2, 1.8), STEEL_DK, 'chest', { step: 1.15, rough: 0.38, metal: 0.55 });
add(cylY([CX, 400, tankZ], 6.8, 3.4, 1.4), STEEL, 'chest', { step: 1.05, rough: 0.32, metal: 0.6 });

// Central circular white/dark pressure gauge dial with red needle decal (facing -Z back!)
const gaugeArt: Decal = {
  view: 'back', rect: [BACK - 12, gaugeY - 12, BACK + 12, gaugeY + 12], scale: 8,
  svg: `<circle cx="${BACK}" cy="${gaugeY}" r="10.0" fill="#f7f9fc" stroke="${DARK}" stroke-width="1.3"/>
    <path d="M${BACK - 7.2} ${gaugeY + 3.6} A8.0 8.0 0 0 1 ${BACK + 4.3} ${gaugeY - 6.8}" fill="none" stroke="${AZURE}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M${BACK + 4.6} ${gaugeY - 6.6} A8.0 8.0 0 0 1 ${BACK + 7.2} ${gaugeY + 3.4}" fill="none" stroke="#e02e2e" stroke-width="1.8" stroke-linecap="round"/>
    <g stroke="${DARK}" stroke-width="0.9" stroke-linecap="round">
      <line x1="${BACK}" y1="${gaugeY - 8.6}" x2="${BACK}" y2="${gaugeY - 6.4}"/>
      <line x1="${BACK - 8.2}" y1="${gaugeY}" x2="${BACK - 6.1}" y2="${gaugeY}"/>
      <line x1="${BACK + 8.2}" y1="${gaugeY}" x2="${BACK + 6.1}" y2="${gaugeY}"/>
      <line x1="${BACK - 5.8}" y1="${gaugeY - 5.8}" x2="${BACK - 4.2}" y2="${gaugeY - 4.2}"/>
      <line x1="${BACK + 5.8}" y1="${gaugeY - 5.8}" x2="${BACK + 4.2}" y2="${gaugeY - 4.2}"/>
    </g>
    <line x1="${BACK - 1.3}" y1="${gaugeY + 1.3}" x2="${BACK + 6.0}" y2="${gaugeY - 5.4}" stroke="#e02626" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="${BACK}" cy="${gaugeY}" r="2.0" fill="${DARK}"/>`,
};
add(discZ([CX, gaugeY, tankZ - 22.4], 13.0, 5.0, 1.9), STEEL, 'chest', { step: 1.05, rough: 0.3, metal: 0.58 });
add(discZ([CX, gaugeY, tankZ - 26.2], 11.0, 2.0, 0.9), DARK, 'chest', { step: 1.0, rough: 0.42 });
add(discZ([CX, gaugeY, tankZ - 27.2], 10.0, 1.7, 0.7), WHITE, 'chest', { step: 0.95, rough: 0.25, decals: [gaugeArt] });

// Azure-and-gray padded shoulder straps over front chest + buckles + lower harness connectors
pair(band(tunicBase, 2.2, (x, y, z) => Math.max(Math.abs(x - (CX + 34)) - 7.0, 288 - y, y - 400, AZ - 16 - z), 2), STEEL, () => 'chest', { step: 1.3, rough: 0.55, errLo: 1.2 });
pair(band(tunicBase, 3.0, (x, y, z) => Math.max(Math.abs(x - (CX + 34)) - 4.6, 290 - y, y - 394, AZ - 14 - z), 2), AZURE, () => 'chest', { step: 1.25, rough: 0.5, errLo: 1.1 });
pair(rbox([CX + 34, 336, frontZ(tunicBase, CX + 34, 336) + 3.0], [6.6, 7.0, 3.0], 1.5), STEEL_DK, () => 'chest', { step: 1.0, rough: 0.35, metal: 0.5 });
pair(rbox([CX + 34, 362, frontZ(tunicBase, CX + 34, 362) + 3.0], [6.0, 5.2, 2.6], 1.2), STEEL, () => 'chest', { step: 1.0, rough: 0.35, metal: 0.5, far: false });
pair(strand([
  [CX + 34, 390, AZ + 30, 3.8], [CX + 46, 394, AZ + 6, 3.8], [CX + 42, 386, AZ - 22, 3.8], [CX + 26, 376, AZ - 40, 3.8],
], 4), STEEL_DK, () => 'chest', { step: 1.25, rough: 0.62 });

// Curved glowing cyan liquid hoses looping gracefully over the top and twin symmetric bottom loops
add(strand([
  [CX + 4, 245, tankZ, 4.0], [CX + 22, 228, tankZ + 2, 4.0], [CX + 36, 246, tankZ + 5, 3.8],
  [CX + 36, 288, tankZ + 4, 3.6], [CX + 30, 318, tankZ + 2, 3.6],
], 5), GLOW, 'chest', { step: 1.1, glow: 0.88, rough: 0.16 });
pair(strand([
  [CX + 12, 392, tankZ, 3.8], [CX + 24, 412, tankZ + 4, 3.8], [CX + 34, 400, tankZ + 10, 3.6],
  [CX + 32, 368, tankZ + 10, 3.5], [CX + 26, 344, tankZ + 4, 3.5],
], 5), GLOW, () => 'chest', { step: 1.1, glow: 0.88, rough: 0.16 });

// ---------------------------------------------------------------- short sleeves with winged Caduceus decals, bare forearms, wristbands & hands
const sleeveFolds: F = (x, y, z) => 0.75 * Math.sin(y * 0.35 + x * 0.12 + Math.sin(z * 0.14) * 1.4) * smooth(304, 346, y);
const shortSleeve = bump(loft([
  [290, CX + 47, 13, AZ - 22, AZ + 14], [308, CX + 56, 19, AZ - 26, AZ + 17],
  [330, CX + 62, 19.5, AZ - 26, AZ + 17], [351, CX + 66, 19, AZ - 25, AZ + 17],
], 5), sleeveFolds);
const sleeveArt: Decal = {
  view: 'side', rect: [AZ - 26, 304, AZ + 16, 348], scale: 6,
  svg: caduceusSvg(AZ - 5, 326, 0.88),
};
pair(shortSleeve, WHITE, armW, { step: 1.45, rough: 0.65, err: 0.3, decals: [sleeveArt] });
// Crisp azure short-sleeve cuffs
pair(loft([[345, CX + 66, 20.2, AZ - 26, AZ + 18], [359, CX + 67.5, 19.4, AZ - 25, AZ + 18]], 2), AZURE, armW, { step: 1.25, rough: 0.52 });

// Bare tanned forearms (weighted with armW for smooth elbow bend) + dark tactical wristbands + bare hands
pair(loft([
  [346, CX + 66, 13.8, AZ - 18, AZ + 14], [374, CX + 70, 13.2, AZ - 17, AZ + 14],
  [406, CX + 74, 12.2, AZ - 16, AZ + 13], [438, CX + 76, 10.6, AZ - 14, AZ + 12],
], 4), SKIN, armW, { step: 1.4, rough: 0.62 });
pair(loft([[421, CX + 76, 12.8, AZ - 16, AZ + 14], [436, CX + 76, 12.8, AZ - 16, AZ + 14]], 2), DARK, (s) => `fore${s}`, { step: 1.15, rough: 0.62 });
pair(rbox([CX + 87, 428.5, AZ - 1], [2.2, 5.2, 6.0], 1), STEEL, (s) => `fore${s}`, { step: 0.95, rough: 0.35, metal: 0.5, far: false });
addHands(B, CX + 76, 434, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- tactical waist belt, hip pouches, white cargo scrub pants, straps, knee pads & boots
const { legs } = addPants(B, {
  hipY: 444, crotchY: 482, kneeY: 550, ankleY: 600, legX: CX + 30, legWBase: 24,
  color: WHITE, pantsW, legW,
  beltColor: DARK, buckleColor: STEEL,
  cargoColor: '#ebf0f7', cargoFlapColor: '#dde6f2',
  backPocketStroke: '#9aa8ba',
});
// Sleek side medical utility belt pouches (matching chs-f.jpg SIDE & BACK views)
pair(rbox([CX + 46, 444, AZ - 12], [8.5, 13.5, 11], 2.8), AZURE_DK, () => 'hips', { step: 1.25, rough: 0.58 });
pair(rbox([CX + 47, 438, AZ - 12], [9.0, 5.5, 11.5], 2.0), DARK, () => 'hips', { step: 1.2, rough: 0.65 });
pair(rbox([CX + 44, 444, AZ + 10], [8.0, 12, 9.5], 2.5), DARK, () => 'hips', { step: 1.25, rough: 0.62 });
pair(rbox([CX + 49, 444, AZ + 10], [2.4, 4.5, 4.5], 1), AZURE, () => 'hips', { step: 1.0, rough: 0.45, far: false });

// Dual dark knee straps + azure thigh strap (matching chs-f.jpg BACK view) + contoured azure knee pads
pair(band(legs, 2.2, (_x, y) => Math.abs(y - 542) - 4.4), DARK, legW, { step: 1.35, rough: 0.68, errLo: 1.2 });
pair(band(legs, 2.2, (_x, y) => Math.abs(y - 558) - 4.4), DARK, legW, { step: 1.35, rough: 0.68, errLo: 1.2 });
add(mirror(band(legs, 2.0, (x, y) => Math.max(Math.abs(y - 510) - 4.8, CX + 4 - x)), CX), AZURE_DK, legW('R'), { step: 1.35, rough: 0.58, errLo: 1.2 });
addKneePad(B, CX + 32, 550, AZ + 25, AZURE, AZURE_HI);
for (const [dx, dy] of [[-8.5, -11], [8.5, -11], [-7.5, 12], [7.5, 12]]) {
  pair(ell([CX + 32 + dx, 550 + dy, AZ + 21], [1.5, 1.5, 1.3]), DARK, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 0.9, rough: 0.4, far: false });
}
addBoots(B, CX + 34, AZ - 7, 600, SOLE, WHITE, AZURE, '#1e76c4', undefined, 'combat');

// ---------------------------------------------------------------- weapon: Syringe Plasma Healer Rifle (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1086, 466, 0.75, false);
const coilPts: [number, number, number, number][] = [];
for (let i = 0; i <= 28; i++) {
  const t = i / 28, ang = t * Math.PI * 2 * 3.5;
  coilPts.push([CX + Math.cos(ang) * 7.8, W.gy(426) + Math.sin(ang) * 7.8, W.gz(lerp(1176, 1234, t)), 2.2]);
}
const gun: [Solid, string, Partial<Part>?][] = [
  // Rear skeleton stock (cutout white frame + azure butt-pad + steel hinge)
  [cut(
    W.plate([[1016, 416], [1068, 412], [1068, 434], [1034, 454], [1018, 454]], 7.0, 1.8),
    W.plate([[1026, 424], [1058, 421], [1058, 431], [1034, 444], [1026, 444]], 14, 1.2),
  ), WHITE, { rough: 0.42 }],
  [W.plate([[1010, 414], [1020, 414], [1022, 456], [1012, 456]], 7.6, 1.8), AZURE, { rough: 0.48 }],
  [W.plate([[1060, 413], [1072, 413], [1072, 436], [1060, 436]], 7.8, 1.4), STEEL_DK, { rough: 0.4, metal: 0.5 }],

  // Main white & azure receiver body
  [W.plate([[1068, 408], [1174, 405], [1174, 448], [1106, 448], [1076, 442], [1068, 434]], 9.2, 2.2), WHITE, { rough: 0.38 }],
  [W.plate([[1076, 438], [1168, 438], [1168, 450], [1082, 448]], 9.8, 1.6), DARK, { rough: 0.65 }],
  // Slanted rear-top mini plasma regulator cylinder + top glowing sight bar
  [cap([CX, W.gy(410), W.gz(1106)], [CX, W.gy(394), W.gz(1096)], 5.9, 5.1), STEEL, { rough: 0.34, metal: 0.55 }],
  [cap([CX, W.gy(396), W.gz(1097)], [CX, W.gy(390), W.gz(1093)], 4.5, 4.0), GLOW, { glow: 0.9, rough: 0.14 }],
  [W.plate([[1118, 398], [1164, 398], [1166, 407], [1116, 407]], 5.9, 1.4), STEEL_DK, { rough: 0.4, metal: 0.45 }],
  [W.plate([[1124, 399.5], [1158, 399.5], [1158, 405.5], [1124, 405.5]], 6.9, 1.0), GLOW, { glow: 0.88, rough: 0.14 }],

  // Glowing cyan side status screen (visible on both sides of receiver!)
  [rbox([CX, W.gy(425), W.gz(1126)], [10.2, 6.9, 14.0], 1.5), DARK, { rough: 0.45 }],
  [rbox([CX, W.gy(425), W.gz(1126)], [11.0, 5.1, 11.8], 1.0), GLOW, { glow: 0.95, rough: 0.12 }],
  [rbox([CX, W.gy(422.5), W.gz(1121)], [11.4, 1.3, 4.8], 0.5), GLOW_HI, { glow: 1.0, far: false }],

  // Dark tactical pistol grip, trigger guard & angled energy vial underbarrel
  [W.plate([[1078, 442], [1102, 444], [1092, 496], [1072, 494]], 6.5, 2.0), DARK, { rough: 0.72 }],
  [cut(
    W.plate([[1096, 446], [1126, 446], [1114, 474], [1092, 474]], 3.4, 1.2),
    W.plate([[1101, 451], [1120, 451], [1111, 469], [1097, 469]], 8, 1.0),
  ), STEEL_DK, { rough: 0.5 }],
  [W.plate([[1088, 488], [1116, 488], [1116, 496], [1086, 496]], 5.2, 1.4), DARK, { rough: 0.65 }],
  [cap([CX, W.gy(488), W.gz(1114)], [CX, W.gy(450), W.gz(1142)], 5.4, 5.4), GLOW, { glow: 0.9, rough: 0.15 }],
  [cap([CX, W.gy(491), W.gz(1112)], [CX, W.gy(483), W.gz(1118)], 6.5, 6.5), STEEL_DK, { rough: 0.38, metal: 0.5 }],
  [cap([CX, W.gy(454), W.gz(1139)], [CX, W.gy(446), W.gz(1145)], 6.5, 6.5), STEEL_DK, { rough: 0.38, metal: 0.5 }],

  // Mid-barrel open plasma cage: upper white rail, lower ribbed azure handguard, glowing core & 3D helical plasma coil
  [W.plate([[1168, 405], [1244, 406], [1244, 414], [1168, 414]], 7.0, 1.5), WHITE, { rough: 0.4 }],
  [W.plate([[1166, 439], [1238, 439], [1234, 456], [1170, 456]], 9.2, 2.1), AZURE, { rough: 0.45 }],
  ...[1178, 1190, 1202, 1214, 1226].map((u): [Solid, string, Partial<Part>] => [
    W.plate([[u, 444], [u + 5, 444], [u + 5, 457], [u, 457]], 10.0, 0.8), AZURE_DK, { rough: 0.55, far: false },
  ]),
  [W.plate([[1234, 406], [1248, 408], [1248, 446], [1234, 446]], 9.8, 1.9), WHITE, { rough: 0.38 }],
  [W.barrel(1172, 1238, 426, 4.0), GLOW_HI, { glow: 1.0, rough: 0.1 }],
  [strand(coilPts, 3), GLOW, { glow: 0.95, rough: 0.14 }],

  // Front steel muzzle housing, tapered syringe collar, glowing ampoule & sharp syringe needle tip
  [W.barrel(1246, 1260, 426, 10.4), STEEL, { rough: 0.32, metal: 0.55 }],
  [cap([CX, W.gy(426), W.gz(1258)], [CX, W.gy(426), W.gz(1272)], 9.2, 5.8), STEEL_DK, { rough: 0.35, metal: 0.55 }],
  [W.barrel(1270, 1296, 426, 4.6), GLOW, { glow: 0.95, rough: 0.12 }],
  [W.barrel(1293, 1298, 426, 5.4), STEEL, { rough: 0.3, metal: 0.6 }],
  [cap([CX, W.gy(426), W.gz(1297)], [CX, W.gy(426), W.gz(1324)], 2.1, 0.7), GLOW_HI, { glow: 1.0, rough: 0.1 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.45, err: 0.28, ...o });

export default { name: 'chs-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
