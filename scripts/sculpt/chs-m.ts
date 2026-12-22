import { band, both, bump, cap, cut, ell, frontZ, inflate, lerp, loft, rbox, smooth, strand, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 148, BACK = 846, AZ = 616, SOLE = 698, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, true); // side view faces LEFT
const { add, pair, x0 } = B;

const SKIN = '#d89d70', HAIR = '#242029', HAIR2 = '#36303d', FADE = '#2d2832';
const WHITE = '#f2f5fa', WHITE_SH = '#e2e9f2', AZURE = '#128ce6', AZURE_HI = '#36aaf7', AZURE_DK = '#1567b5';
const GLOW = '#38eeff', GLOW_HI = '#a6fdff', STEEL = '#828e9e', STEEL_DK = '#525c6b', DARK = '#232b3b';

const armW = B.armW(300, 375);
const legW = B.legW(490, 553);
const pantsW = B.pantsW(490, 553);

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

// ---------------------------------------------------------------- head, high-fade undercut & 16+ spiky top locks
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 248, neckBotY: 286, smile: 'closed',
  skin: SKIN, irisDark: '#26150e', irisMid: '#5a341e', irisLight: '#91603e', browColor: '#221d24',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 164 + (u / 24) * 5 : lerp(169, 198, smooth(24, 39, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(228, 198, smooth(AZ - 28, AZ + 8, z)), -40);
};
// Clean close-cropped high-fade undercut sides & nape
const mane = both(loft([
  [130, CX, 18, AZ - 24, AZ + 32], [142, CX, 35, AZ - 37, AZ + 48], [160, CX, 43.5, AZ - 44, AZ + 54],
  [180, CX, 44.5, AZ - 45, AZ + 54], [200, CX, 41.5, AZ - 43, AZ + 49], [218, CX, 36.5, AZ - 37, AZ + 39],
  [232, CX, 28, AZ - 28, AZ + 26],
], 5), { f: hairline }, 4);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 178, AZ]);
const lk = lock(0.52, 1);
// 16 distinct sculpted spiky locks + crown drapes matching chs-m.jpg turnaround
const locksA: Solid[] = [
  lk([CX + 8, 152, AZ + 42, 10], [CX - 14, 134, AZ + 32, 20], [CX - 34, 124, AZ + 16, 15], [CX - 46, 118, AZ + 4, 0]),
  lk([CX + 12, 154, AZ + 40, 9.5], [CX + 28, 140, AZ + 28, 16.5], [CX + 42, 134, AZ + 12, 12], [CX + 52, 130, AZ - 2, 0]),
  lk([CX, 146, AZ + 18, 12], [CX - 6, 130, AZ - 10, 19.5], [CX - 10, 132, AZ - 36, 14], [CX - 14, 140, AZ - 52, 0]),
  lk([CX - 20, 162, AZ + 38, 10], [CX - 40, 154, AZ + 22, 15.5], [CX - 52, 150, AZ + 8, 10.5], [CX - 58, 150, AZ - 4, 0]),
  lk([CX + 20, 162, AZ + 38, 9.5], [CX + 40, 156, AZ + 22, 14.5], [CX + 50, 156, AZ + 8, 9.5], [CX + 56, 160, AZ - 4, 0]),
  lk([CX + 4, 154, AZ + 48, 8.5], [CX - 8, 166, AZ + 53, 11.5], [CX - 16, 178, AZ + 51, 7.5], [CX - 20, 190, AZ + 46, 0]),
  lk([CX - 6, 154, AZ + 48, 8], [CX + 6, 165, AZ + 54, 10.5], [CX + 12, 178, AZ + 52, 7], [CX + 10, 190, AZ + 48, 0]),
  lk([CX + 14, 150, AZ + 10, 10.5], [CX + 30, 144, AZ - 14, 16.5], [CX + 38, 150, AZ - 34, 11.5], [CX + 44, 160, AZ - 46, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 150, AZ + 38, 10], [CX - 2, 130, AZ + 20, 20.5], [CX - 6, 116, AZ + 2, 15.5], [CX - 10, 108, AZ - 12, 0]),
  lk([CX + 10, 150, AZ + 34, 10], [CX + 20, 134, AZ + 14, 18.5], [CX + 28, 124, AZ - 8, 13.5], [CX + 34, 118, AZ - 24, 0]),
  lk([CX - 14, 158, AZ + 42, 9.5], [CX - 32, 160, AZ + 24, 16], [CX - 46, 168, AZ + 8, 11], [CX - 52, 176, AZ - 6, 0]),
  lk([CX + 12, 158, AZ + 46, 9], [CX + 24, 166, AZ + 51, 12], [CX + 30, 178, AZ + 48, 8], [CX + 32, 190, AZ + 42, 0]),
  lk([CX - 8, 148, AZ + 14, 11], [CX - 24, 138, AZ - 12, 17.5], [CX - 34, 142, AZ - 34, 12.5], [CX - 40, 152, AZ - 48, 0]),
  lk([CX - 18, 154, AZ + 44, 8.5], [CX - 32, 166, AZ + 46, 11], [CX - 38, 180, AZ + 42, 7.5], [CX - 40, 192, AZ + 36, 0]),
  lk([CX + 2, 148, AZ + 28, 10], [CX + 14, 132, AZ + 4, 17], [CX + 18, 130, AZ - 24, 13], [CX + 22, 136, AZ - 44, 0]),
  lk([CX - 4, 148, AZ + 26, 9.5], [CX - 22, 136, AZ + 6, 16], [CX - 36, 136, AZ - 16, 11.5], [CX - 44, 142, AZ - 32, 0]),
];
for (let k = 0; k < 10; k++) (k % 2 ? locksA : locksB).push(drape((k / 9 - 0.5) * 3.1, 144, 190 - (k % 3) * 3, 12.5, 0.9));
add(inflate(mane, -0.8), FADE, 'head', { step: 1.5, rough: 0.82 });
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.15, rough: 0.48 });

// ---------------------------------------------------------------- torso: white scrubs tunic, azure-white V-neck, ID badge & stethoscope
// Tanned upper-chest skin plug visible inside the V-neck opening
add(loft([[276, CX, 24, AZ - 20, AZ + 25], [326, CX, 30, AZ - 20, AZ + 31]], 4), SKIN, 'chest', { step: 1.6, rough: 0.62 });

const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.24 + Math.sin(x * 0.08 + z * 0.06) * 2) * smooth(316, 444, y);
const tunicBase = loft([
  [276, CX, 31, AZ - 28, AZ + 27], [296, CX, 53, AZ - 36, AZ + 35], [344, CX, 54, AZ - 38, AZ + 39],
  [404, CX, 54.5, AZ - 38, AZ + 40], [442, CX, 56, AZ - 38, AZ + 40], [458, CX, 55, AZ - 37, AZ + 39],
], 5);
const vNotch: F = (x, y, z) => Math.max(x0(x) - lerp(23, 0, smooth(276, 324, y)), y - 324, AZ + 8 - z);
const tunic = bump(cut(tunicBase, { f: vNotch }, 1.6), folds);
add(tunic, WHITE, 'chest', { step: 1.6, rough: 0.68, err: 0.34 });
// Subtle scrub bottom hem seam + front pocket welt detail
add(band(tunicBase, 0.9, (_x, y) => Math.abs(y - 454) - 2.6, 2), WHITE_SH, 'chest', { step: 1.4, rough: 0.72, errLo: 1.1 });

// Folded azure-and-white V-neck scrubs collar
const collarRing = loft([
  [264, CX, 41, AZ - 33, AZ + 37], [278, CX, 39, AZ - 32, AZ + 35], [292, CX, 35, AZ - 31, AZ + 31],
], 1.5);
const collarLip = (y: number, z: number) => 265 + Math.max(0, z - (AZ - 30)) * 0.26 - y;
const collarGap = (x: number, y: number, z: number) => (z > AZ + 6 ? lerp(23, 16, smooth(268, 292, y)) - x0(x) : -9);
add(both(cut(collarRing, inflate(collarRing, -5.2)), { f: (x, y, z) => Math.max(collarLip(y, z), collarGap(x, y, z)) }, 2.5), WHITE, 'chest', { step: 1.35, rough: 0.6 });
add(both(cut(inflate(collarRing, -4.4), inflate(collarRing, -6.6)), { f: (x, y, z) => Math.max(collarLip(y, z) + 0.8, collarGap(x, y, z)) }), AZURE, 'chest', { step: 1.35, rough: 0.52 });
// Crisp raised azure V-neck folded trim lapels down to center V-point
pair(strand([
  [CX + 23, 276, frontZ(tunicBase, CX + 23, 276) + 1.2, 3.3],
  [CX + 15, 294, frontZ(tunicBase, CX + 15, 294) + 1.4, 3.2],
  [CX + 7, 310, frontZ(tunicBase, CX + 7, 310) + 1.4, 3.0],
  [CX, 324, frontZ(tunicBase, CX, 324) + 1.4, 2.8],
], 4), AZURE, () => 'chest', { step: 1.05, rough: 0.5 });

// Medical ID badge on left chest (x > CX) with steel clip & dark-blue badge decal
const badgeX = CX + 19, badgeY = 374, badgeZ = frontZ(tunicBase, badgeX, badgeY) + 1.8;
const idArt: Decal = {
  view: 'front', rect: [badgeX - 9, badgeY - 11, badgeX + 9, badgeY + 11], scale: 8,
  svg: `<rect x="${badgeX - 8.5}" y="${badgeY - 10.5}" width="17" height="21" rx="1.2" fill="#f7f9fc" stroke="#2c3e5a" stroke-width="0.9"/>
    <rect x="${badgeX - 8.5}" y="${badgeY - 10.5}" width="17" height="5.2" fill="${DARK}"/>
    <rect x="${badgeX - 5.5}" y="${badgeY - 8.7}" width="11" height="1.6" rx="0.6" fill="${GLOW}"/>
    <rect x="${badgeX - 6.6}" y="${badgeY - 3.6}" width="5.8" height="6.8" rx="0.6" fill="${AZURE}" opacity=".85"/>
    <circle cx="${badgeX - 3.7}" cy="${badgeY - 1.2}" r="1.5" fill="#e8f5ff"/>
    <line x1="${badgeX + 0.6}" y1="${badgeY - 2.4}" x2="${badgeX + 6.8}" y2="${badgeY - 2.4}" stroke="${DARK}" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="${badgeX + 0.6}" y1="${badgeY + 0.2}" x2="${badgeX + 6.2}" y2="${badgeY + 0.2}" stroke="#5b6d85" stroke-width="1.1" stroke-linecap="round"/>
    <line x1="${badgeX + 0.6}" y1="${badgeY + 2.6}" x2="${badgeX + 5.2}" y2="${badgeY + 2.6}" stroke="#5b6d85" stroke-width="1.1" stroke-linecap="round"/>
    <rect x="${badgeX - 7}" y="${badgeY + 5.6}" width="14" height="2.8" rx="0.6" fill="${AZURE}"/>`,
};
add(rbox([badgeX, badgeY, badgeZ], [8.6, 10.6, 1.8], 1.2), WHITE, 'chest', { step: 1.0, rough: 0.42, decals: [idArt] });
add(rbox([badgeX, badgeY - 11.5, badgeZ + 0.6], [3.2, 2.8, 1.8], 0.9), STEEL, 'chest', { step: 0.9, rough: 0.32, metal: 0.55, far: false });

// Detailed sculpted stethoscope curving over collar & shoulders onto chest
add(strand([
  [CX - 22, 332, AZ + 37, 3.2], [CX - 26, 304, AZ + 32, 3.1], [CX - 23, 282, AZ + 14, 3.0],
  [CX - 14, 272, AZ - 16, 2.9], [CX, 270, AZ - 28, 2.9], [CX + 14, 272, AZ - 16, 2.9],
  [CX + 23, 282, AZ + 14, 3.0], [CX + 25, 308, AZ + 33, 3.1], [CX + 21, 336, AZ + 38, 3.1], [CX + 19, 349, AZ + 40, 2.7],
], 5), DARK, 'chest', { step: 1.05, rough: 0.48 });
// Right chest (x < CX): metallic binaural ear-tubes & rubber ear-tips
add(cap([CX - 22, 326, AZ + 37], [CX - 22, 335, AZ + 38], 3.8, 3.6), STEEL, 'chest', { step: 0.95, rough: 0.3, metal: 0.6 });
add(strand([[CX - 22, 334, AZ + 38, 2.2], [CX - 29, 346, AZ + 38, 2.0], [CX - 28, 360, AZ + 37, 1.9]], 4), STEEL, 'chest', { step: 0.95, rough: 0.3, metal: 0.6 });
add(strand([[CX - 22, 334, AZ + 38, 2.2], [CX - 15, 346, AZ + 39, 2.0], [CX - 16, 360, AZ + 38, 1.9]], 4), STEEL, 'chest', { step: 0.95, rough: 0.3, metal: 0.6 });
add(ell([CX - 28, 362, AZ + 37], [2.7, 3.2, 2.7]), DARK, 'chest', { step: 0.9, rough: 0.6, far: false });
add(ell([CX - 16, 362, AZ + 38], [2.7, 3.2, 2.7]), DARK, 'chest', { step: 0.9, rough: 0.6, far: false });
// Left chest (x > CX): circular steel diaphragm chest-piece
add(discZ([CX + 19, 353, AZ + 40.5], 7.4, 2.6, 1.1), STEEL, 'chest', { step: 0.95, rough: 0.28, metal: 0.65 });
add(discZ([CX + 19, 353, AZ + 42.6], 5.4, 1.1, 0.5), '#e8eef8', 'chest', { step: 0.9, rough: 0.25, metal: 0.35, far: false });

// ---------------------------------------------------------------- heavy-duty glowing serum tank backpack (weighted to 'chest')
const tankZ = AZ - 57, tankY = 320, gaugeY = 322;
// Back harness cradle + twin steel frame rails + central clamp band + side valve pods
add(rbox([CX, 326, AZ - 36], [30, 54, 8], 4), STEEL_DK, 'chest', { step: 1.4, rough: 0.45, metal: 0.45 });
pair(rbox([CX + 25.5, tankY, tankZ + 2], [5.5, 62, 10.5], 2.5), STEEL, () => 'chest', { step: 1.25, rough: 0.36, metal: 0.5 });
pair(rbox([CX + 32, gaugeY, tankZ], [4.5, 16, 9], 2), STEEL_DK, () => 'chest', { step: 1.15, rough: 0.4, metal: 0.5 });
add(cylY([CX, gaugeY, tankZ], 24.4, 9.5, 2), STEEL_DK, 'chest', { step: 1.2, rough: 0.38, metal: 0.5 });

// Tall glowing cyan serum cylinder with bubble & specular highlight back decal
const tankArt: Decal = {
  view: 'back', rect: [BACK - 22, 264, BACK + 22, 376], glow: true, scale: 4,
  svg: `<rect x="${BACK - 14}" y="272" width="5" height="96" rx="2.5" fill="#ffffff" opacity=".45"/>
    <rect x="${BACK + 9}" y="278" width="2.8" height="84" rx="1.4" fill="#d4feff" opacity=".32"/>
    <circle cx="${BACK - 6}" cy="292" r="3.4" fill="#e6ffff" opacity=".75"/><circle cx="${BACK + 5}" cy="284" r="2.2" fill="#e6ffff" opacity=".68"/>
    <circle cx="${BACK + 7}" cy="346" r="3.1" fill="#e6ffff" opacity=".7"/><circle cx="${BACK - 8}" cy="356" r="2.3" fill="#e6ffff" opacity=".65"/>
    <circle cx="${BACK + 2}" cy="302" r="1.8" fill="#ffffff" opacity=".75"/>`,
};
add(cylY([CX, tankY, tankZ], 21.5, 56, 5), GLOW, 'chest', { step: 1.3, glow: 0.85, rough: 0.14, decals: [tankArt] });
add(cylY([CX, 274, tankZ], 21.8, 3.2, 1.4), GLOW_HI, 'chest', { step: 1.15, glow: 1.0, rough: 0.1, far: false });

// Top & bottom heavy steel caps + pressure valve fittings
add(cylY([CX, 259, tankZ], 24.2, 9.5, 2.5), STEEL, 'chest', { step: 1.2, rough: 0.34, metal: 0.55 });
add(cylY([CX, 246, tankZ], 16, 5.5, 2), STEEL_DK, 'chest', { step: 1.15, rough: 0.38, metal: 0.55 });
add(cylY([CX, 238, tankZ], 6.8, 4.2, 1.5), STEEL, 'chest', { step: 1.05, rough: 0.32, metal: 0.6 });
add(cylY([CX, 381, tankZ], 24.2, 9.5, 2.5), STEEL, 'chest', { step: 1.2, rough: 0.34, metal: 0.55 });
add(cylY([CX, 394, tankZ], 16, 5.5, 2), STEEL_DK, 'chest', { step: 1.15, rough: 0.38, metal: 0.55 });
add(cylY([CX, 401, tankZ], 7.2, 3.5, 1.5), STEEL, 'chest', { step: 1.05, rough: 0.32, metal: 0.6 });

// Central circular white/dark pressure gauge dial with red needle decal (facing -Z back!)
const gaugeArt: Decal = {
  view: 'back', rect: [BACK - 12, gaugeY - 12, BACK + 12, gaugeY + 12], scale: 8,
  svg: `<circle cx="${BACK}" cy="${gaugeY}" r="10.4" fill="#f7f9fc" stroke="${DARK}" stroke-width="1.3"/>
    <path d="M${BACK - 7.5} ${gaugeY + 3.8} A8.4 8.4 0 0 1 ${BACK + 4.5} ${gaugeY - 7.2}" fill="none" stroke="${AZURE}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M${BACK + 4.8} ${gaugeY - 7.0} A8.4 8.4 0 0 1 ${BACK + 7.6} ${gaugeY + 3.6}" fill="none" stroke="#e02e2e" stroke-width="1.8" stroke-linecap="round"/>
    <g stroke="${DARK}" stroke-width="0.9" stroke-linecap="round">
      <line x1="${BACK}" y1="${gaugeY - 9}" x2="${BACK}" y2="${gaugeY - 6.8}"/>
      <line x1="${BACK - 8.5}" y1="${gaugeY}" x2="${BACK - 6.4}" y2="${gaugeY}"/>
      <line x1="${BACK + 8.5}" y1="${gaugeY}" x2="${BACK + 6.4}" y2="${gaugeY}"/>
      <line x1="${BACK - 6}" y1="${gaugeY - 6}" x2="${BACK - 4.5}" y2="${gaugeY - 4.5}"/>
      <line x1="${BACK + 6}" y1="${gaugeY - 6}" x2="${BACK + 4.5}" y2="${gaugeY - 4.5}"/>
    </g>
    <line x1="${BACK - 1.4}" y1="${gaugeY + 1.4}" x2="${BACK + 6.2}" y2="${gaugeY - 5.6}" stroke="#e02626" stroke-width="1.7" stroke-linecap="round"/>
    <circle cx="${BACK}" cy="${gaugeY}" r="2.1" fill="${DARK}"/>`,
};
add(discZ([CX, gaugeY, tankZ - 23.5], 13.6, 5.2, 2), STEEL, 'chest', { step: 1.05, rough: 0.3, metal: 0.58 });
add(discZ([CX, gaugeY, tankZ - 27.4], 11.4, 2.2, 0.9), DARK, 'chest', { step: 1.0, rough: 0.42 });
add(discZ([CX, gaugeY, tankZ - 28.4], 10.4, 1.8, 0.7), WHITE, 'chest', { step: 0.95, rough: 0.25, decals: [gaugeArt] });

// Azure-and-gray padded shoulder straps over front chest + buckles + lower harness connectors
pair(band(tunicBase, 2.3, (x, y, z) => Math.max(Math.abs(x - (CX + 38)) - 7.5, 286 - y, y - 404, AZ - 16 - z), 2), STEEL, () => 'chest', { step: 1.3, rough: 0.55, errLo: 1.2 });
pair(band(tunicBase, 3.1, (x, y, z) => Math.max(Math.abs(x - (CX + 38)) - 5.0, 288 - y, y - 398, AZ - 14 - z), 2), AZURE, () => 'chest', { step: 1.25, rough: 0.5, errLo: 1.1 });
pair(rbox([CX + 38, 334, frontZ(tunicBase, CX + 38, 334) + 3.2], [7.2, 7.5, 3.2], 1.6), STEEL_DK, () => 'chest', { step: 1.0, rough: 0.35, metal: 0.5 });
pair(rbox([CX + 38, 362, frontZ(tunicBase, CX + 38, 362) + 3.2], [6.5, 5.5, 2.8], 1.3), STEEL, () => 'chest', { step: 1.0, rough: 0.35, metal: 0.5, far: false });
// Under-arm side straps connecting front chest straps back to backpack cradle
pair(strand([
  [CX + 38, 392, AZ + 32, 4.2], [CX + 52, 396, AZ + 8, 4.2], [CX + 46, 388, AZ - 24, 4.2], [CX + 28, 376, AZ - 42, 4.2],
], 4), STEEL_DK, () => 'chest', { step: 1.25, rough: 0.62 });

// Curved glowing cyan liquid hoses looping gracefully over the top and bottom
add(strand([
  [CX + 4, 240, tankZ, 4.2], [CX + 22, 224, tankZ + 2, 4.2], [CX + 38, 242, tankZ + 5, 4.0],
  [CX + 38, 284, tankZ + 4, 3.8], [CX + 32, 316, tankZ + 2, 3.8],
], 5), GLOW, 'chest', { step: 1.1, glow: 0.88, rough: 0.16 });
add(strand([
  [CX, 400, tankZ, 4.0], [CX + 18, 412, tankZ + 3, 4.0], [CX + 34, 400, tankZ + 7, 3.8],
  [CX + 34, 368, tankZ + 6, 3.8], [CX + 28, 344, tankZ + 3, 3.8],
], 5), GLOW, 'chest', { step: 1.1, glow: 0.88, rough: 0.16 });
add(strand([
  [CX - 4, 398, tankZ, 3.8], [CX - 22, 408, tankZ + 4, 3.8], [CX - 34, 392, tankZ + 8, 3.6], [CX - 30, 360, tankZ + 6, 3.6],
], 5), GLOW, 'chest', { step: 1.1, glow: 0.88, rough: 0.16 });

// ---------------------------------------------------------------- short sleeves with winged Caduceus decals, bare forearms, wristbands & hands
const sleeveFolds: F = (x, y, z) => 0.8 * Math.sin(y * 0.34 + x * 0.12 + Math.sin(z * 0.14) * 1.4) * smooth(302, 348, y);
const shortSleeve = bump(loft([
  [288, CX + 52, 14, AZ - 24, AZ + 15], [306, CX + 62, 20.5, AZ - 28, AZ + 18],
  [330, CX + 68, 21.5, AZ - 28, AZ + 18], [352, CX + 72, 21, AZ - 27, AZ + 18],
], 5), sleeveFolds);
const sleeveArt: Decal = {
  view: 'side', rect: [AZ - 27, 302, AZ + 17, 348], scale: 6,
  svg: caduceusSvg(AZ - 5, 325, 0.92),
};
pair(shortSleeve, WHITE, armW, { step: 1.45, rough: 0.65, err: 0.3, decals: [sleeveArt] });
// Crisp azure short-sleeve cuffs
pair(loft([[346, CX + 72, 22.2, AZ - 28, AZ + 19], [360, CX + 73.5, 21.2, AZ - 27, AZ + 19]], 2), AZURE, armW, { step: 1.25, rough: 0.52 });

// Bare tanned forearms (weighted with armW for smooth elbow bend) + dark tactical wristbands + bare hands
pair(loft([
  [348, CX + 72, 15.5, AZ - 20, AZ + 15], [375, CX + 76, 14.8, AZ - 19, AZ + 15],
  [408, CX + 80, 13.5, AZ - 17, AZ + 14], [442, CX + 82, 11.5, AZ - 15, AZ + 13],
], 4), SKIN, armW, { step: 1.4, rough: 0.62 });
pair(loft([[424, CX + 82, 13.6, AZ - 17, AZ + 15], [439, CX + 82, 13.6, AZ - 17, AZ + 15]], 2), DARK, (s) => `fore${s}`, { step: 1.15, rough: 0.62 });
pair(rbox([CX + 94, 431.5, AZ - 1], [2.4, 5.5, 6.5], 1), STEEL, (s) => `fore${s}`, { step: 0.95, rough: 0.35, metal: 0.5, far: false });
addHands(B, CX + 82, 438, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- white cargo scrub pants, dark knee straps, azure knee pads & combat boots
const { legs } = addPants(B, {
  hipY: 446, crotchY: 486, kneeY: 553, ankleY: 606, legX: CX + 32, legWBase: 25.5,
  color: WHITE, pantsW, legW,
  cargoColor: '#ebf0f7', cargoFlapColor: '#dde6f2',
  backPocketStroke: '#9aa8ba',
});
// Dark knee & thigh retention straps + contoured azure knee pads
pair(band(legs, 2.3, (_x, y) => Math.abs(y - 553) - 7.8), DARK, legW, { step: 1.35, rough: 0.68, errLo: 1.2 });
pair(rbox([CX + 57, 514, AZ - 4], [2.2, 4.5, 4.5], 1), STEEL, (s) => `thigh${s}`, { step: 1.0, rough: 0.35, metal: 0.45, far: false });
addKneePad(B, CX + 34, 553, AZ + 26, AZURE, AZURE_HI);
for (const [dx, dy] of [[-9, -11], [9, -11], [-8, 12], [8, 12]]) {
  pair(ell([CX + 34 + dx, 553 + dy, AZ + 22], [1.6, 1.6, 1.4]), DARK, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 0.9, rough: 0.4, far: false });
}
addBoots(B, CX + 36, AZ - 7, 606, SOLE, WHITE, AZURE, '#1e76c4', undefined, 'combat');

// ---------------------------------------------------------------- weapon: Syringe Plasma Healer Rifle (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1086, 466, 0.78, false);
const coilPts: [number, number, number, number][] = [];
for (let i = 0; i <= 28; i++) {
  const t = i / 28, ang = t * Math.PI * 2 * 3.5;
  coilPts.push([CX + Math.cos(ang) * 8.2, W.gy(426) + Math.sin(ang) * 8.2, W.gz(lerp(1176, 1234, t)), 2.3]);
}
const gun: [Solid, string, Partial<Part>?][] = [
  // Rear skeleton stock (cutout white frame + azure butt-pad + steel hinge)
  [cut(
    W.plate([[1016, 416], [1068, 412], [1068, 434], [1034, 454], [1018, 454]], 7.2, 1.8),
    W.plate([[1026, 424], [1058, 421], [1058, 431], [1034, 444], [1026, 444]], 14, 1.2),
  ), WHITE, { rough: 0.42 }],
  [W.plate([[1010, 414], [1020, 414], [1022, 456], [1012, 456]], 8.0, 1.8), AZURE, { rough: 0.48 }],
  [W.plate([[1060, 413], [1072, 413], [1072, 436], [1060, 436]], 8.2, 1.4), STEEL_DK, { rough: 0.4, metal: 0.5 }],

  // Main white & azure receiver body
  [W.plate([[1068, 408], [1174, 405], [1174, 448], [1106, 448], [1076, 442], [1068, 434]], 9.6, 2.2), WHITE, { rough: 0.38 }],
  [W.plate([[1076, 438], [1168, 438], [1168, 450], [1082, 448]], 10.2, 1.6), DARK, { rough: 0.65 }],
  // Slanted rear-top mini plasma regulator cylinder + top glowing sight bar
  [cap([CX, W.gy(410), W.gz(1106)], [CX, W.gy(394), W.gz(1096)], 6.2, 5.4), STEEL, { rough: 0.34, metal: 0.55 }],
  [cap([CX, W.gy(396), W.gz(1097)], [CX, W.gy(390), W.gz(1093)], 4.8, 4.2), GLOW, { glow: 0.9, rough: 0.14 }],
  [W.plate([[1118, 398], [1164, 398], [1166, 407], [1116, 407]], 6.2, 1.4), STEEL_DK, { rough: 0.4, metal: 0.45 }],
  [W.plate([[1124, 399.5], [1158, 399.5], [1158, 405.5], [1124, 405.5]], 7.2, 1.0), GLOW, { glow: 0.88, rough: 0.14 }],

  // Glowing cyan side status screen (visible on both sides of receiver!)
  [rbox([CX, W.gy(425), W.gz(1126)], [10.6, 7.2, 14.5], 1.6), DARK, { rough: 0.45 }],
  [rbox([CX, W.gy(425), W.gz(1126)], [11.4, 5.3, 12.2], 1.0), GLOW, { glow: 0.95, rough: 0.12 }],
  [rbox([CX, W.gy(422.5), W.gz(1121)], [11.8, 1.4, 5.0], 0.5), GLOW_HI, { glow: 1.0, far: false }],

  // Dark tactical pistol grip, trigger guard & angled energy vial underbarrel
  [W.plate([[1078, 442], [1102, 444], [1092, 496], [1072, 494]], 6.8, 2.0), DARK, { rough: 0.72 }],
  [cut(
    W.plate([[1096, 446], [1126, 446], [1114, 474], [1092, 474]], 3.6, 1.2),
    W.plate([[1101, 451], [1120, 451], [1111, 469], [1097, 469]], 8, 1.0),
  ), STEEL_DK, { rough: 0.5 }],
  [W.plate([[1088, 488], [1116, 488], [1116, 496], [1086, 496]], 5.5, 1.4), DARK, { rough: 0.65 }],
  [cap([CX, W.gy(488), W.gz(1114)], [CX, W.gy(450), W.gz(1142)], 5.6, 5.6), GLOW, { glow: 0.9, rough: 0.15 }],
  [cap([CX, W.gy(491), W.gz(1112)], [CX, W.gy(483), W.gz(1118)], 6.8, 6.8), STEEL_DK, { rough: 0.38, metal: 0.5 }],
  [cap([CX, W.gy(454), W.gz(1139)], [CX, W.gy(446), W.gz(1145)], 6.8, 6.8), STEEL_DK, { rough: 0.38, metal: 0.5 }],

  // Mid-barrel open plasma cage: upper white rail, lower ribbed azure handguard, glowing core & 3D helical plasma coil
  [W.plate([[1168, 405], [1244, 406], [1244, 414], [1168, 414]], 7.4, 1.6), WHITE, { rough: 0.4 }],
  [W.plate([[1166, 439], [1238, 439], [1234, 456], [1170, 456]], 9.6, 2.2), AZURE, { rough: 0.45 }],
  ...[1178, 1190, 1202, 1214, 1226].map((u): [Solid, string, Partial<Part>] => [
    W.plate([[u, 444], [u + 5, 444], [u + 5, 457], [u, 457]], 10.4, 0.8), AZURE_DK, { rough: 0.55, far: false },
  ]),
  [W.plate([[1234, 406], [1248, 408], [1248, 446], [1234, 446]], 10.2, 2.0), WHITE, { rough: 0.38 }],
  [W.barrel(1172, 1238, 426, 4.2), GLOW_HI, { glow: 1.0, rough: 0.1 }],
  [strand(coilPts, 3), GLOW, { glow: 0.95, rough: 0.14 }],

  // Front steel muzzle housing, tapered syringe collar, glowing ampoule & sharp syringe needle tip
  [W.barrel(1246, 1260, 426, 10.8), STEEL, { rough: 0.32, metal: 0.55 }],
  [cap([CX, W.gy(426), W.gz(1258)], [CX, W.gy(426), W.gz(1272)], 9.6, 6.0), STEEL_DK, { rough: 0.35, metal: 0.55 }],
  [W.barrel(1270, 1296, 426, 4.8), GLOW, { glow: 0.95, rough: 0.12 }],
  [W.barrel(1293, 1298, 426, 5.6), STEEL, { rough: 0.3, metal: 0.6 }],
  [cap([CX, W.gy(426), W.gz(1297)], [CX, W.gy(426), W.gz(1324)], 2.2, 0.7), GLOW_HI, { glow: 1.0, rough: 0.1 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.45, err: 0.28, ...o });

export default { name: 'chs-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
