import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addHollowCollar, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 162, BACK = 830, AZ = 624, SOLE = 703, SCALE = 0.00514;
const B = makeBuilder(CX, BACK, AZ, true); // side view faces LEFT
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#232024', HAIR2 = '#353037', FADE = '#1c1a1e';
const GOLD = '#e8b838', GOLD_LT = '#f4d068', GOLD_BR = '#d2a132', GOLD_DK = '#9e7018';
const CREAM = '#f3f0e7', CREAM_SH = '#dfd9c9', WHITE = '#f6f5f0';
const NAVY = '#222b3d', SHIRT = '#212329', LEATHER = '#523c2c', LEATHER_DK = '#3a291d', DARK = '#26231f', LENS = '#3b2b14';

const armW = B.armW(314, 382);
const legW = B.legW(474, 550);
const pantsW = B.pantsW(474, 550);

// ---------------------------------------------------------------- head (closed smile), high-fade swept undercut & gold aviators
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 274, neckBotY: 304, smile: 'closed', headW: 41, headH: 98, browTilt: -1,
  skin: SKIN, irisDark: '#2a1a10', irisMid: '#5a3620', irisLight: '#966644', browColor: '#1e1a1b',
});

// High-fade undercut hugging the skull (clean dark sides/back + subtle lower fade taper)
const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 185 + (u / 24) * 5 : lerp(190, 218, smooth(24, 39, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(252, 218, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [156, CX, 18, AZ - 24, AZ + 32], [168, CX, 35, AZ - 37, AZ + 47], [186, CX, 43, AZ - 44, AZ + 52],
  [208, CX, 44.5, AZ - 45, AZ + 52], [230, CX, 42.5, AZ - 43, AZ + 48], [248, CX, 36.5, AZ - 36, AZ + 38],
  [262, CX, 27, AZ - 28, AZ + 26],
], 5), { f: hairline }, 4);
add(inflate(mane, -1.2), FADE, 'head', { step: 1.55, rough: 0.84 });
// Subtle faded nape/temple buzz transition on lower sides and back
add(band(mane, -0.5, (_x, y, z) => Math.max(214 - y, z - (AZ + 10)), 2), '#332924', 'head', { step: 1.5, rough: 0.88, errLo: 1.3 });

// 14+ layered swept top locks (parted toward +x, sweeping dynamically up & toward -x and back)
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 200, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 12, 174, AZ + 42, 10], [CX - 10, 154, AZ + 34, 20], [CX - 32, 146, AZ + 18, 16], [CX - 46, 142, AZ + 4, 0]),
  lk([CX + 14, 176, AZ + 44, 9.5], [CX + 28, 162, AZ + 30, 16], [CX + 40, 158, AZ + 14, 12], [CX + 48, 156, AZ, 0]),
  lk([CX + 4, 168, AZ + 20, 12], [CX - 4, 152, AZ - 10, 20], [CX - 8, 156, AZ - 36, 15], [CX - 10, 166, AZ - 52, 0]),
  lk([CX - 18, 180, AZ + 38, 10], [CX - 38, 172, AZ + 22, 16], [CX - 50, 172, AZ + 6, 11], [CX - 56, 174, AZ - 8, 0]),
  lk([CX + 18, 178, AZ + 34, 10], [CX + 38, 174, AZ + 16, 15], [CX + 48, 178, AZ - 2, 10], [CX + 52, 184, AZ - 16, 0]),
  lk([CX + 10, 176, AZ + 47, 8.5], [CX - 4, 184, AZ + 51, 11.5], [CX - 14, 196, AZ + 49, 7.5], [CX - 20, 206, AZ + 45, 0]),
  lk([CX - 6, 172, AZ + 6, 11], [CX - 26, 164, AZ - 18, 17], [CX - 34, 170, AZ - 38, 12], [CX - 38, 180, AZ - 50, 0]),
];
const locksB: Solid[] = [
  lk([CX + 8, 172, AZ + 38, 10.5], [CX - 2, 148, AZ + 22, 21], [CX - 12, 136, AZ + 2, 16], [CX - 18, 130, AZ - 14, 0]),
  lk([CX + 12, 172, AZ + 34, 10], [CX + 22, 152, AZ + 14, 18], [CX + 30, 146, AZ - 8, 13], [CX + 34, 144, AZ - 24, 0]),
  lk([CX - 10, 182, AZ + 42, 10], [CX - 32, 184, AZ + 26, 16], [CX - 46, 190, AZ + 10, 11], [CX - 52, 198, AZ - 4, 0]),
  lk([CX + 14, 178, AZ + 46, 9], [CX + 26, 188, AZ + 49, 11.5], [CX + 32, 200, AZ + 46, 7.5], [CX + 32, 210, AZ + 40, 0]),
  lk([CX + 10, 170, AZ + 12, 11], [CX + 26, 160, AZ - 14, 17], [CX + 34, 166, AZ - 36, 12], [CX + 38, 176, AZ - 48, 0]),
  lk([CX + 2, 174, AZ + 46, 8], [CX + 14, 178, AZ + 50, 10.5], [CX + 18, 190, AZ + 49, 6.5], [CX + 16, 200, AZ + 46, 0]),
  lk([CX - 2, 168, AZ - 6, 11], [CX + 8, 156, AZ - 26, 16], [CX + 14, 164, AZ - 46, 11], [CX + 16, 176, AZ - 56, 0]),
];
// Upper crown drape locks stopping above the high-fade line so undercut sides stay sharp
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 2.8, 162, 204 - (k % 3) * 4, 12.5, 1.0));
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.15, rough: 0.48 });

// Curved gold-rimmed dark aviator sunglasses (dual curved frames + amber glass lenses + double bridge + side arms)
const zLens = (x: number) => AZ + 59 - ((x - CX) / 46) ** 2 * 9.5;
const lensPoly: [number, number][] = [
  [CX + 5.5, ey - 7.5], [CX + 18, ey - 9.2], [CX + 32, ey - 8.2], [CX + 36, ey - 3.5],
  [CX + 35, ey + 5.5], [CX + 29, ey + 12.5], [CX + 20, ey + 14.2], [CX + 11, ey + 11.2], [CX + 5.8, ey + 3],
];
const lensMask = slab(lensPoly, 'z', AZ + 38, AZ + 66, 2.2);
const lensCurved: Solid = {
  f: (x, y, z) => Math.max(Math.abs(z - zLens(x)) - 1.15, lensMask.f(x, y, z)),
  b: [CX + 2, ey - 12, AZ + 42, CX + 39, ey + 17, AZ + 64],
};
const frameOuter = inflate(lensMask, 1.9);
const frameInner = inflate(lensMask, -1.0);
const frameCurved: Solid = {
  f: (x, y, z) => Math.max(Math.abs(z - zLens(x)) - 1.95, frameOuter.f(x, y, z), -frameInner.f(x, y, z)),
  b: [CX, ey - 14, AZ + 40, CX + 41, ey + 19, AZ + 65],
};
const lensArt: Decal = {
  view: 'front', rect: [CX - 38, ey - 11, CX + 38, ey + 16], scale: 5,
  svg: `<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22170a" stop-opacity=".92"/><stop offset=".6" stop-color="#5a3f1a" stop-opacity=".80"/><stop offset="1" stop-color="#8c682b" stop-opacity=".72"/></linearGradient>
    <rect x="${CX - 38}" y="${ey - 11}" width="76" height="27" fill="url(#ag)"/>
    <polygon points="${CX - 31},${ey - 11} ${CX - 22},${ey - 11} ${CX - 31},${ey + 16} ${CX - 37},${ey + 16}" fill="#fff6d6" opacity=".36"/>
    <polygon points="${CX - 18},${ey - 11} ${CX - 14},${ey - 11} ${CX - 23},${ey + 16} ${CX - 27},${ey + 16}" fill="#fff6d6" opacity=".2"/>
    <polygon points="${CX + 10},${ey - 11} ${CX + 19},${ey - 11} ${CX + 10},${ey + 16} ${CX + 4},${ey + 16}" fill="#fff6d6" opacity=".36"/>
    <polygon points="${CX + 23},${ey - 11} ${CX + 27},${ey - 11} ${CX + 18},${ey + 16} ${CX + 14},${ey + 16}" fill="#fff6d6" opacity=".2"/>`,
};
pair(lensCurved, LENS, () => 'head', { glass: true, step: 1.0, rough: 0.08, metal: 0.25, decals: [lensArt] });
pair(frameCurved, GOLD, () => 'head', { step: 0.85, rough: 0.22, metal: 0.72, errLo: 1.0 });
// Double aviator nose bridge (straight top brow bar + lower curved nose bridge) & temple arms
add(cap([CX - 9, ey - 8.2, zLens(CX) + 0.6], [CX + 9, ey - 8.2, zLens(CX) + 0.6], 1.4, 1.4), GOLD, 'head', { step: 0.9, rough: 0.22, metal: 0.72 });
add(strand([[CX - 7, ey - 2.6, zLens(CX - 7) + 0.4, 1.3], [CX, ey - 4.3, zLens(CX) + 0.8, 1.3], [CX + 7, ey - 2.6, zLens(CX + 7) + 0.4, 1.3]], 4), GOLD, 'head', { step: 0.9, rough: 0.22, metal: 0.72 });
pair(strand([[CX + 35, ey - 5, zLens(CX + 35), 1.6], [CX + 41.5, ey - 4.5, AZ + 26, 1.5], [CX + 42.5, ey - 2.5, AZ - 4, 1.5], [CX + 40, ey + 5, AZ - 16, 1.3]], 4), GOLD, () => 'head', { step: 0.95, rough: 0.22, metal: 0.72 });

// ---------------------------------------------------------------- torso (cropped cream-and-gold hoodie-jacket + black V-chevron tee)
const innerArt: Decal = {
  view: 'front', rect: [CX - 26, 306, CX + 26, 360], scale: 5,
  svg: `<path d="M${CX - 18} 314 L${CX} 330 L${CX + 18} 314 L${CX + 18} 318.5 L${CX} 334.5 L${CX - 18} 318.5Z" fill="${GOLD_LT}"/>
    <path d="M${CX - 19} 324 L${CX} 342 L${CX + 19} 324 L${CX + 19} 335 L${CX} 353 L${CX - 19} 335Z" fill="${GOLD}" stroke="${GOLD_DK}" stroke-width="1.2"/>`,
};
const inner = loft([
  [294, CX, 26, AZ - 25, AZ + 26], [322, CX, 46, AZ - 30, AZ + 33],
  [380, CX, 46, AZ - 31, AZ + 35], [434, CX, 45, AZ - 29, AZ + 33],
], 4);
add(inner, SHIRT, 'chest', { step: 1.75, rough: 0.9, decals: [innerArt] });

const sindawBackSvg = (cx: number, cy: number, s: number) => {
  const p = (pts: [number, number][]) => pts.map(([u, v]) => `${cx + u * s},${cy + v * s}`).join(' ');
  return `<g stroke="#7e5510" stroke-width="${1.5 * s}" stroke-linejoin="round">
    <polygon points="${p([[0, -34], [6, -12], [20, -20], [12, -6], [34, 0], [12, 6], [20, 20], [6, 12], [0, 34], [-6, 12], [-20, 20], [-12, 6], [-34, 0], [-12, -6], [-20, -20], [-6, -12]])}" fill="${GOLD}"/>
    <polygon points="${p([[0, -34], [6, -12], [0, 0]])}" fill="${GOLD_LT}"/>
    <polygon points="${p([[34, 0], [12, 6], [0, 0]])}" fill="${GOLD_BR}"/>
    <polygon points="${p([[0, 34], [-6, 12], [0, 0]])}" fill="${GOLD_BR}"/>
    <polygon points="${p([[-34, 0], [-12, -6], [0, 0]])}" fill="${GOLD_LT}"/>
    <polygon points="${p([[20, -20], [12, -6], [0, 0]])}" fill="${GOLD_LT}"/>
    <polygon points="${p([[-20, 20], [-6, 12], [0, 0]])}" fill="${GOLD_DK}"/>
    <path d="M${cx - 14 * s} ${cy + 22 * s} Q${cx + 4 * s} ${cy - 4 * s} ${cx + 28 * s} ${cy - 28 * s} Q${cx + 22 * s} ${cy - 2 * s} ${cx + 4 * s} ${cy + 14 * s} L${cx - 10 * s} ${cy + 26 * s}Z" fill="${GOLD_LT}"/>
    <path d="M${cx - 14 * s} ${cy + 22 * s} Q${cx + 6 * s} ${cy - 2 * s} ${cx + 28 * s} ${cy - 28 * s} Q${cx + 12 * s} ${cy - 16 * s} ${cx - 4 * s} ${cy + 2 * s}Z" fill="#fef29c"/>
    <path d="M${cx - 15 * s} ${cy + 25 * s} Q${cx + 5 * s} ${cy - 2 * s} ${cx + 27 * s} ${cy - 27 * s}" fill="none" stroke="#8f6212" stroke-width="${1.6 * s}" stroke-linecap="round"/>
  </g>`;
};
const sunburstSvg = (cx: number, cy: number, r: number) => {
  const rays = Array.from({ length: 12 }, (_, k) => {
    const a = (k * Math.PI) / 6, len = k % 2 ? r * 0.76 : r;
    const x1 = cx + Math.cos(a) * (r * 0.42), y1 = cy + Math.sin(a) * (r * 0.42);
    const x2 = cx + Math.cos(a) * len, y2 = cy + Math.sin(a) * len;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${GOLD_LT}" stroke-width="${r * 0.16}" stroke-linecap="round"/>`;
  }).join('');
  return `${rays}<circle cx="${cx}" cy="${cy}" r="${r * 0.44}" fill="${GOLD}" stroke="${GOLD_DK}" stroke-width="${r * 0.12}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.24}" fill="#fef29c"/>`;
};

const backStar: Decal = { view: 'back', rect: [BACK - 46, 310, BACK + 46, 398], scale: 5, svg: sindawBackSvg(BACK, 354, 1.06) };
const folds: F = (x, y, z) => 0.9 * Math.sin(y * 0.23 + Math.sin(x * 0.07 + z * 0.05) * 2.1) * smooth(312, 398, y);
const jacket = loft([
  [294, CX, 31, AZ - 32, AZ + 26], [310, CX, 55, AZ - 38, AZ + 36], [348, CX, 57, AZ - 40, AZ + 40],
  [386, CX, 56, AZ - 39, AZ + 41], [408, CX, 53, AZ - 38, AZ + 39],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(22, 18, smooth(298, 336, y)), AZ + 8 - z);
const shell = bump(cut(jacket, { f: open }, 2), folds);
add(cut(shell, { f: inflate(jacket, -5).f }, 1), CREAM, 'chest', { step: 1.65, rough: 0.62, err: 0.34, decals: [backStar] });

// Gold shoulder yoke trim across upper shoulders (front & back)
add(band(jacket, 1.5, (x, y, z) => Math.max(296 - y, y - 322, 26 - x0(x), open(x, y, z) < 0 ? 5 : -5), 2), GOLD, 'chest', { step: 1.25, rough: 0.34, metal: 0.45, errLo: 1.1 });

// Cropped gold waist hem band with dark gold piping + front gold zipper tracks + slanted welt pockets
const hem = loft([[397, CX, 54.5, AZ - 39, AZ + 40], [412, CX, 52.5, AZ - 37.5, AZ + 39]], 2);
const hemAt = (a: number, b: number): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5);
add(both(cut(hem, inflate(hem, -5)), { f: hemAt(397, 412) }, 0.8), GOLD, 'chest', { step: 1.4, rough: 0.36, metal: 0.45 });
for (const [a, b] of [[396.8, 399.4], [409.4, 412.2]]) add(band(hem, 0.9, hemAt(a, b), 2), GOLD_DK, 'chest', { step: 1.25, rough: 0.42, metal: 0.4, errLo: 0.9 });

const fzJ = (x: number, y: number) => frontZ(jacket, x, Math.min(406, Math.max(298, y)));
for (const s of [-1, 1]) {
  const zx = CX + s * 19.5;
  const teeth: Decal = { view: 'front', rect: [zx - 6, 300, zx + 6, 414], scale: 4, svg: Array.from({ length: 28 }, (_, k) => `<rect x="${zx - 5}" y="${302 + k * 4}" width="10" height="1.7" fill="#7a5310"/>`).join('') };
  add(strand([302, 326, 356, 386, 402, 412].map((y) => [CX + s * lerp(21.5, 18.5, smooth(298, 336, y)), y, frontZ(y > 397 ? hem : jacket, CX + 21 * s, Math.min(y, 410)) - 0.5, 1.9] as [number, number, number, number])), GOLD_LT, 'chest', { step: 0.95, rough: 0.3, metal: 0.55, errLo: 2.2, decals: [teeth] });
  // Slanted gold-trimmed front welt pockets
  add(both(inflate(shell, 1.1), tilt(rbox([CX + s * 40, 378, AZ + 30], [2.8, 13, 34], 1.5), CX + s * 40, 378, s * -0.52), 0.6), GOLD_BR, 'chest', { step: 1, rough: 0.4, metal: 0.4, errLo: 0.8 });
}
add(rbox([CX + 18.5, 412, frontZ(hem, CX + 21, 410) + 1.2], [2.4, 4.5, 1.8], 0.8), GOLD_LT, 'chest', { step: 0.9, rough: 0.25, metal: 0.65, far: false });

// Hero's right lapel (-x, viewer's left): crisp folded cream-and-gold blazer lapel
add(tilt(rbox([CX - 27, 336, fzJ(CX - 27, 336) - 0.8], [9.5, 25, 3.6], 2), CX - 27, 336, 0.28), GOLD, 'chest', { step: 1.15, rough: 0.34, metal: 0.48 });
add(tilt(rbox([CX - 28, 336, fzJ(CX - 28, 336) + 0.5], [7, 21, 2.8], 1.8), CX - 28, 336, 0.28), CREAM, 'chest', { step: 1.15, rough: 0.6 });

// Hero's left lapel (+x, viewer's right): sculpted 3D golden feather relief!
const fCore: V3 = [CX + 18, 344, AZ];
const fk = (...p: [number, number, number, number][]) => leaf(p, fCore, 0.36, 8, 1);
add(strand([
  [CX + 20, 362, fzJ(CX + 21, 362) + 2.2, 1.7], [CX + 26, 344, fzJ(CX + 26, 344) + 2.5, 1.9],
  [CX + 33, 326, fzJ(CX + 33, 326) + 2.4, 1.6], [CX + 41, 308, fzJ(CX + 41, 308) + 2.0, 0.9],
], 4), GOLD_DK, 'chest', { step: 0.95, rough: 0.28, metal: 0.6 });
add(union(
  fk([CX + 21, 358, fzJ(CX + 21, 358) + 1.4, 3], [CX + 28, 342, fzJ(CX + 28, 342) + 2.0, 9.5], [CX + 36, 322, fzJ(CX + 36, 322) + 1.8, 8.5], [CX + 43, 306, fzJ(CX + 43, 306) + 1.4, 0]),
  fk([CX + 24, 348, fzJ(CX + 24, 348) + 1.8, 3], [CX + 33, 336, fzJ(CX + 33, 336) + 2.2, 7], [CX + 42, 320, fzJ(CX + 42, 320) + 1.8, 0]),
  fk([CX + 22, 354, fzJ(CX + 22, 354) + 1.8, 3], [CX + 24, 338, fzJ(CX + 24, 338) + 2.2, 6.5], [CX + 32, 316, fzJ(CX + 32, 316) + 2.0, 0]),
), GOLD, 'chest', { step: 1.0, rough: 0.28, metal: 0.58 });
add(fk([CX + 25, 350, fzJ(CX + 25, 350) + 2.3, 2.5], [CX + 31, 334, fzJ(CX + 31, 334) + 2.6, 5.5], [CX + 40, 312, fzJ(CX + 40, 312) + 2.2, 0]), GOLD_LT, 'chest', { step: 0.95, rough: 0.24, metal: 0.65 });

// Gold sunburst pin badge on hero's left chest (+x, right below the feather lapel)
const px = CX + 35, py = 358, pz = fzJ(px, py) + 1.2;
const pinArt: Decal = { view: 'front', rect: [px - 10, py - 10, px + 10, py + 10], scale: 6, svg: sunburstSvg(px, py, 8.5) };
add(ell([px, py, pz], [7.8, 7.8, 2.4]), GOLD_BR, 'chest', { step: 0.9, rough: 0.28, metal: 0.6, decals: [pinArt] });

// Hollow cream hoodie collar + sculpted draped cream hood with gold trim & front drawstrings
addHollowCollar(B, 278, 310, 43, 34, CREAM, CREAM_SH, GOLD);
const hoodBack = bump(blend(6,
  ell([CX, 294, AZ - 36], [35, 19, 22]),
  ell([CX, 310, AZ - 46], [31, 16, 18]),
  rbox([CX, 316, AZ - 42], [26, 12, 14], 6),
), (x, y, z) => 0.8 * Math.sin((x - CX) * 0.22 + y * 0.14) * smooth(AZ - 28, AZ - 56, z));
add(hoodBack, CREAM, 'chest', { step: 1.5, rough: 0.72 });
add(band(hoodBack, 1.1, (_x, y, z) => Math.max(y - 286, 275 - y, z - (AZ - 18)), 2), GOLD, 'chest', { step: 1.2, rough: 0.36, metal: 0.45, errLo: 1.0 });
// Front hood drawstrings with gold aglet tips
const fzI = (x: number, y: number) => frontZ(inner, x, y);
pair(strand([[CX + 16, 298, fzI(CX + 16, 298) + 1.4, 1.8], [CX + 15, 322, fzI(CX + 15, 322) + 1.6, 1.7], [CX + 14.5, 344, fzI(CX + 14.5, 344) + 1.8, 1.6]], 4), CREAM, () => 'chest', { step: 0.95, rough: 0.78 });
pair(cap([CX + 14.5, 343, fzI(CX + 14.5, 343) + 1.8], [CX + 14.5, 352, fzI(CX + 14.5, 352) + 1.8], 2.0, 1.8), GOLD, () => 'chest', { step: 0.9, rough: 0.26, metal: 0.65, far: false });

// ---------------------------------------------------------------- arms (3/4 cream sleeves, gold hex patches, rolled gold cuffs, fingerless gloves)
const sleeve = bump(loft([
  [302, CX + 54, 15, AZ - 24, AZ + 16], [320, CX + 64, 21, AZ - 28, AZ + 18],
  [354, CX + 73, 21, AZ - 28, AZ + 18], [382, CX + 77, 19.5, AZ - 26, AZ + 18],
], 5), (x, y, z) => 0.95 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(344, 376, y) + 0.25));
pair(sleeve, CREAM, armW, { step: 1.55, rough: 0.65 });

// Gold hex patches on upper outer sleeves
const hexPts = (cy: number, cz: number, r: number): [number, number][] =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (k * Math.PI) / 3 + Math.PI / 6;
    return [cz + Math.cos(a) * r, cy + Math.sin(a) * r * 1.15];
  });
pair(both(band(sleeve, 2.2, slab(hexPts(336, AZ - 5, 11.5), 'x', CX + 52, CX + 104, 1.2).f, 2), { f: (x) => (CX + 62) - x }), GOLD, armW, { step: 1.15, rough: 0.34, metal: 0.48 });
pair(both(band(sleeve, 2.8, slab(hexPts(336, AZ - 5, 7.6), 'x', CX + 52, CX + 104, 0.8).f, 2), { f: (x) => (CX + 62) - x }), GOLD_LT, armW, { step: 1.1, rough: 0.28, metal: 0.55, far: false });

// Rolled gold cuffs + dark-gold fold edge
pair(loft([[374, CX + 77, 22.5, AZ - 29, AZ + 20], [384, CX + 78, 22, AZ - 28, AZ + 20], [396, CX + 78, 20.5, AZ - 27, AZ + 19]], 3), GOLD, (s) => `fore${s}`, { step: 1.3, rough: 0.34, metal: 0.48 });
pair(loft([[393, CX + 78, 21, AZ - 27.5, AZ + 19.5], [399, CX + 78, 19.5, AZ - 26, AZ + 18.5]], 2), GOLD_DK, (s) => `fore${s}`, { step: 1.2, rough: 0.4, metal: 0.42 });

// Bare forearms + leather glove wrist cuff & gold strap + fingerless dark brown gloves with gold knuckle studs
pair(loft([[392, CX + 78, 13.5, AZ - 18, AZ + 14], [434, CX + 80, 12, AZ - 16, AZ + 14]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
pair(loft([[424, CX + 80, 13.6, AZ - 18, AZ + 16], [438, CX + 80, 13, AZ - 17, AZ + 16]], 2.5), LEATHER_DK, (s) => `fore${s}`, { step: 1.25, rough: 0.72 });
pair(loft([[429, CX + 80, 14.4, AZ - 18.5, AZ + 16.5], [434, CX + 80, 14.4, AZ - 18.5, AZ + 16.5]], 1.5), GOLD, (s) => `fore${s}`, { step: 1.1, rough: 0.32, metal: 0.55, far: false });
addHands(B, CX + 80, 434, AZ - 4, LEATHER, SKIN, true, GOLD);

// ---------------------------------------------------------------- navy cargo pants, gold belt/pouches, thigh harness straps, gold knee pads & sneakers
const { legs } = addPants(B, {
  hipY: 434, crotchY: 474, kneeY: 550, ankleY: 612, legX: CX + 34, legWBase: 25.5,
  color: NAVY, pantsW, legW, beltColor: GOLD_BR, buckleColor: GOLD,
  backPocketStroke: '#121824',
});
// Sculpted gold belt loops + hanging gold hip pouches (belt) + drop-leg gold thigh pouches
for (const dx of [18, 34]) pair(rbox([CX + dx, 433, AZ + 33], [3.6, 10, 4], 1.2), GOLD_LT, () => 'hips', { step: 1.0, rough: 0.3, metal: 0.55, far: false });
pair(rbox([CX + 48, 444, AZ + 10], [9.5, 13, 11], 3), GOLD_BR, () => 'hips', { step: 1.3, rough: 0.4, metal: 0.38 });
pair(rbox([CX + 49, 437, AZ + 10], [10, 5.5, 11.5], 2), GOLD_LT, () => 'hips', { step: 1.2, rough: 0.32, metal: 0.48 });
pair(rbox([CX + 50, 444, AZ - 12], [8.5, 12, 11], 3), GOLD_BR, () => 'hips', { step: 1.3, rough: 0.4, metal: 0.38 });
pair(rbox([CX + 56, 496, AZ - 2], [9.5, 22, 16.5], 3.5), GOLD, (s) => `thigh${s}`, { step: 1.35, rough: 0.4, metal: 0.38 });
pair(rbox([CX + 57.5, 482, AZ - 2], [10, 8.5, 17.5], 2.8), GOLD_LT, (s) => `thigh${s}`, { step: 1.25, rough: 0.32, metal: 0.48 });
pair(rbox([CX + 65, 489, AZ - 2], [2.2, 5, 4.5], 1.2), GOLD_DK, (s) => `thigh${s}`, { step: 1.0, rough: 0.35, metal: 0.55, far: false });

// Curved gold thigh-harness straps + vertical drop-leg suspender straps + gold clips
pair(band(legs, 2.2, (x, y) => Math.max(Math.abs(y - 504 - (CX + 34 - x) * 0.16) - 6.2, CX + 4 - x)), GOLD, legW, { step: 1.35, rough: 0.36, metal: 0.45, errLo: 1.2 });
pair(band(legs, 2.1, (x, y, z) => Math.max(Math.abs(x - (CX + 26) - (y - 442) * 0.12) - 4.4, 436 - y, y - 506, AZ - 2 - z)), GOLD_BR, legW, { step: 1.3, rough: 0.38, metal: 0.42, errLo: 1.2 });
for (const [bx, by] of [[CX + 27, 450], [CX + 33, 498]]) {
  const bz = frontZ(legs, bx, by) + 2.2;
  pair(tilt(cut(rbox([bx, by, bz], [6.5, 6.5, 2.2], 1.5), rbox([bx, by, bz], [4, 4, 8], 1)), bx, by, -0.12), GOLD_LT, legW, { step: 0.9, rough: 0.28, metal: 0.6, far: false });
}
// Dark knee-back strap + sculpted gold contoured knee pads + white-and-gold high-top sneakers
pair(band(legs, 1.9, (_x, y) => Math.abs(y - 550) - 5.5), '#25272d', legW, { step: 1.4, rough: 0.78, errLo: 1.2 });
addKneePad(B, CX + 35, 550, AZ + 26, GOLD_BR, GOLD_LT);
addBoots(B, CX + 36, AZ - 6, 612, SOLE, WHITE, GOLD, '#e5dfc9', undefined, 'sneaker');

// ---------------------------------------------------------------- weapon: Detailed Triple-Barrel Spread Carbine (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1234, 476, 0.80, true);
const sunGunArt: Decal = {
  view: 'side', rect: [W.gz(1248), W.gy(408), W.gz(1214), W.gy(440)], scale: 6,
  svg: sunburstSvg(W.gz(1231), W.gy(424), 10),
};
const gun: [Solid, string, Partial<Part>?][] = [
  // Three stacked golden barrels in a tight tri-cluster + dark bore tips
  [cap([CX, W.gy(414), W.gz(1044)], [CX, W.gy(414), W.gz(1162)], 7.2, 7.2), GOLD, { rough: 0.26, metal: 0.65 }],
  [cap([CX - 6.8, W.gy(428), W.gz(1046)], [CX - 6.8, W.gy(428), W.gz(1162)], 6.8, 6.8), GOLD, { rough: 0.26, metal: 0.65 }],
  [cap([CX + 6.8, W.gy(428), W.gz(1046)], [CX + 6.8, W.gy(428), W.gz(1162)], 6.8, 6.8), GOLD, { rough: 0.26, metal: 0.65 }],
  [cap([CX, W.gy(414), W.gz(1041)], [CX, W.gy(414), W.gz(1046)], 4.2, 4.2), DARK, { rough: 0.7, far: false }],
  [cap([CX - 6.8, W.gy(428), W.gz(1043)], [CX - 6.8, W.gy(428), W.gz(1048)], 3.9, 3.9), DARK, { rough: 0.7, far: false }],
  [cap([CX + 6.8, W.gy(428), W.gz(1043)], [CX + 6.8, W.gy(428), W.gz(1048)], 3.9, 3.9), DARK, { rough: 0.7, far: false }],
  // Barrel clamp bands & front sight post
  [W.plate([[1056, 405], [1072, 405], [1072, 439], [1056, 439]], 13.5, 2.2), DARK, { rough: 0.45, metal: 0.4 }],
  [W.plate([[1144, 404], [1162, 404], [1162, 442], [1144, 442]], 14.5, 2.4), GOLD_DK, { rough: 0.34, metal: 0.55 }],
  [W.plate([[1058, 396], [1068, 396], [1072, 406], [1058, 406]], 3.2, 0.8), DARK, { rough: 0.5 }],
  // Ribbed golden under-barrel forend
  [W.plate([[1076, 436], [1150, 436], [1146, 452], [1082, 452]], 9.5, 2.2), GOLD_BR, { rough: 0.38, metal: 0.45 }],
  ...[1088, 1102, 1116, 1130].map((u): [Solid, string, Partial<Part>] => [W.plate([[u, 438], [u + 6, 438], [u + 6, 453], [u, 453]], 10.6, 0.8), GOLD_DK, { rough: 0.35, metal: 0.5, far: false }]),
  [W.barrel(1062, 1082, 443, 6.2), DARK, { rough: 0.55 }],
  // Cream & white receiver chassis with sunburst emblem + top rail + rear sight + gold hammer
  [W.plate([[1154, 405], [1258, 405], [1258, 442], [1222, 446], [1154, 446]], 11.5, 2.4), CREAM, { rough: 0.45, decals: [sunGunArt] }],
  [discX([CX, W.gy(424), W.gz(1231)], 3.8, 12.3, 0.9), GOLD_LT, { rough: 0.25, metal: 0.68, far: false }],
  [W.plate([[1154, 399], [1234, 399], [1234, 406], [1154, 406]], 6.5, 1.2), DARK, { rough: 0.5, metal: 0.35 }],
  [W.plate([[1216, 392], [1228, 392], [1232, 400], [1214, 400]], 4.5, 0.9), DARK, { rough: 0.5 }],
  [W.plate([[1238, 400], [1248, 395], [1252, 402], [1242, 408]], 3.2, 0.8), GOLD, { rough: 0.3, metal: 0.6, far: false }],
  // Revolving fluted golden cylinder drum (central core + 6 orbiting chambers)
  [W.barrel(1168, 1216, 423, 14.5), GOLD_DK, { rough: 0.34, metal: 0.55 }],
  ...Array.from({ length: 6 }, (_, k): [Solid, string, Partial<Part>] => {
    const a = (k * Math.PI) / 3, r = 10.5;
    return [cap([CX + Math.cos(a) * r, W.gy(423) + Math.sin(a) * r, W.gz(1170)], [CX + Math.cos(a) * r, W.gy(423) + Math.sin(a) * r, W.gz(1214)], 5.6, 5.6), GOLD, { rough: 0.26, metal: 0.65 }];
  }),
  // Cutout trigger guard & gold trigger
  [cut(W.plate([[1186, 444], [1226, 444], [1224, 464], [1192, 464]], 4.2, 1.2), W.plate([[1193, 448], [1219, 448], [1217, 459], [1196, 459]], 10, 0.8)), DARK, { rough: 0.5 }],
  [W.plate([[1208, 446], [1214, 446], [1210, 457], [1205, 457]], 2.2, 0.6), GOLD, { rough: 0.3, metal: 0.6, far: false }],
  // Dark brown ergonomic pistol grip + gold butt cap
  [W.plate([[1222, 442], [1246, 442], [1258, 494], [1234, 498], [1226, 470]], 8.2, 2.2), LEATHER, { rough: 0.72 }],
  [W.plate([[1228, 452], [1242, 452], [1251, 488], [1236, 490]], 9.1, 1.4), LEATHER_DK, { rough: 0.85 }],
  [W.plate([[1234, 494], [1258, 490], [1260, 499], [1236, 502]], 8.5, 1.4), GOLD_DK, { rough: 0.35, metal: 0.55, far: false }],
  // Skeletonized cream-and-dark carbine stock + dark rubber buttpad
  [cut(W.plate([[1254, 412], [1306, 416], [1302, 454], [1254, 438]], 7.5, 2.0), W.plate([[1266, 422], [1294, 424], [1292, 442], [1266, 432]], 12, 1.4)), CREAM, { rough: 0.5 }],
  [W.plate([[1300, 414], [1310, 415], [1306, 456], [1296, 454]], 8.2, 1.6), LEATHER_DK, { rough: 0.82 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.45, err: 0.3, ...o });

export default { name: 'ceba-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
