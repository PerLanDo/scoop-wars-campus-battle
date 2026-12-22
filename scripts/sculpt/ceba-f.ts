import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addHollowCollar, addKneePad, addPants, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 186, BACK = 868, AZ = 650, SOLE = 681, SCALE = 0.00525;
const B = makeBuilder(CX, BACK, AZ, false); // side view faces RIGHT
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#2a1f19', HAIR2 = '#412f25', HAIR3 = '#523c2e', HAIR_BASE = '#201712';
const GOLD = '#e8b838', GOLD_LT = '#f4d068', GOLD_BR = '#d2a132', GOLD_DK = '#9e7018';
const CREAM = '#f3f0e7', CREAM_SH = '#dfd9c9', WHITE = '#f6f5f0';
const NAVY = '#222b3d', SHIRT = '#212329', LEATHER = '#523c2c', LEATHER_DK = '#3a291d', DARK = '#26231f', LENS = '#3b2b14';

const armW = B.armW(306, 370);
const legW = B.legW(460, 536);
const pantsW = B.pantsW(460, 536);

// ---------------------------------------------------------------- head (warm closed smile), 22-lock layered wavy shoulder-length hair & gold aviators
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 270, neckBotY: 298, female: true, smile: 'closed', headW: 39, headH: 94,
  skin: SKIN, irisDark: '#2a1a10', irisMid: '#5a3620', irisLight: '#966644', browColor: '#2c2019',
});

// Tight skull-hugging scalp cap ONLY (stops well above shoulders — NO solid helmet cylinder!)
const hairline: F = (x, y, z) => {
  const u = Math.abs(x - (CX + 8)), line = u < 20 ? 182 + (u / 20) * 6 : lerp(188, 214, smooth(20, 36, u));
  return z > AZ + 10 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(256, 214, smooth(AZ - 28, AZ + 10, z)), -40);
};
const scalp = both(loft([
  [158, CX, 18, AZ - 24, AZ + 30], [170, CX, 36, AZ - 38, AZ + 45], [190, CX, 42, AZ - 44, AZ + 48],
  [214, CX, 42, AZ - 44, AZ + 45], [238, CX, 38, AZ - 40, AZ + 34], [256, CX, 30, AZ - 32, AZ + 18],
], 5), { f: hairline }, 4);
add(inflate(scalp, -0.6), HAIR_BASE, 'head', { step: 1.5, rough: 0.72 });

// 22 curved S-wave flaring leaf locks forming soft side-parted shoulder-length wavy dark-brown hair
const hCore: V3 = [CX, 214, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, hCore, 0.48, 9, 1);
const locksA: Solid[] = [
  // Deep side-part sweep across forehead to viewer's left (-x), cascading into shoulder flare
  lk([CX + 12, 162, AZ + 38, 12], [CX - 18, 166, AZ + 48, 19], [CX - 42, 198, AZ + 44, 17], [CX - 48, 248, AZ + 32, 15], [CX - 58, 294, AZ + 22, 11], [CX - 62, 308, AZ + 16, 0]),
  lk([CX + 10, 166, AZ + 26, 12], [CX - 28, 184, AZ + 34, 18], [CX - 48, 228, AZ + 22, 16], [CX - 46, 268, AZ + 16, 14], [CX - 58, 302, AZ + 10, 0]),
  // Viewer's right (+x) sweeping neatly past cheek & ear then waving out at shoulder
  lk([CX + 14, 164, AZ + 40, 11], [CX + 34, 180, AZ + 44, 16], [CX + 46, 220, AZ + 34, 15], [CX + 44, 264, AZ + 24, 13], [CX + 54, 298, AZ + 18, 9], [CX + 58, 310, AZ + 12, 0]),
  lk([CX + 16, 166, AZ + 22, 12], [CX + 40, 196, AZ + 20, 17], [CX + 48, 244, AZ + 10, 15], [CX + 46, 278, AZ + 4, 13], [CX + 56, 306, AZ - 2, 0]),
  // Mid-side wavy curtain layers (-x and +x)
  lk([CX - 18, 172, AZ + 6, 13], [CX - 46, 212, AZ - 4, 19], [CX - 52, 262, AZ - 12, 16], [CX - 60, 304, AZ - 16, 0]),
  lk([CX + 18, 172, AZ + 6, 13], [CX + 46, 212, AZ - 4, 18], [CX + 52, 262, AZ - 12, 16], [CX + 58, 304, AZ - 16, 0]),
  // Back wavy cascade layers (left-back, center-back, right-back) flaring gently above hood
  lk([CX - 6, 160, AZ + 4, 14], [CX - 34, 188, AZ - 32, 20], [CX - 44, 246, AZ - 46, 18], [CX - 50, 294, AZ - 44, 0]),
  lk([CX + 6, 160, AZ + 4, 14], [CX + 34, 188, AZ - 32, 20], [CX + 44, 246, AZ - 46, 18], [CX + 48, 294, AZ - 44, 0]),
  lk([CX, 158, AZ, 15], [CX - 2, 184, AZ - 46, 22], [CX + 4, 242, AZ - 54, 20], [CX - 2, 288, AZ - 50, 0]),
];
const locksB: Solid[] = [
  // Secondary undulating front waves & cheek-framing tendrils
  lk([CX + 14, 160, AZ + 42, 10], [CX - 8, 164, AZ + 50, 16], [CX - 36, 192, AZ + 49, 14], [CX - 46, 236, AZ + 42, 11], [CX - 52, 272, AZ + 36, 0]),
  lk([CX + 14, 164, AZ + 42, 9.5], [CX + 28, 178, AZ + 48, 13.5], [CX + 40, 212, AZ + 44, 11], [CX + 46, 250, AZ + 34, 0]),
  lk([CX - 14, 168, AZ + 16, 12], [CX - 44, 206, AZ + 14, 17], [CX - 54, 256, AZ + 6, 14], [CX - 50, 288, AZ + 14, 11], [CX - 58, 308, AZ + 6, 0]),
  lk([CX + 16, 168, AZ + 14, 12], [CX + 42, 206, AZ + 12, 16], [CX + 52, 254, AZ + 4, 14], [CX + 48, 286, AZ + 10, 10], [CX + 56, 306, AZ + 4, 0]),
  // Rear-side and back staggered wavy layers for lush organic silhouette
  lk([CX - 20, 170, AZ - 10, 13], [CX - 46, 216, AZ - 24, 19], [CX - 52, 266, AZ - 32, 17], [CX - 56, 300, AZ - 34, 0]),
  lk([CX + 20, 170, AZ - 10, 13], [CX + 46, 216, AZ - 24, 19], [CX + 52, 266, AZ - 32, 17], [CX + 54, 300, AZ - 34, 0]),
  lk([CX - 10, 160, AZ - 12, 14], [CX - 20, 196, AZ - 46, 20], [CX - 26, 250, AZ - 54, 18], [CX - 22, 294, AZ - 52, 0]),
  lk([CX + 10, 160, AZ - 12, 14], [CX + 20, 196, AZ - 46, 20], [CX + 26, 250, AZ - 54, 18], [CX + 24, 294, AZ - 52, 0]),
  lk([CX, 162, AZ - 20, 13], [CX - 10, 214, AZ - 50, 18], [CX + 6, 264, AZ - 56, 15], [CX + 12, 296, AZ - 52, 0]),
];
const locksC: Solid[] = [
  // Soft sunlit chestnut crown/wave highlight ribbons framing the face & tips
  lk([CX + 12, 158, AZ + 40, 8], [CX - 14, 160, AZ + 48, 12], [CX - 38, 186, AZ + 47, 10], [CX - 48, 228, AZ + 40, 0]),
  lk([CX + 14, 160, AZ + 38, 7.5], [CX + 30, 174, AZ + 44, 11], [CX + 44, 212, AZ + 38, 8.5], [CX + 48, 248, AZ + 30, 0]),
  lk([CX - 4, 158, AZ + 14, 9], [CX - 26, 174, AZ - 24, 14], [CX - 36, 232, AZ - 46, 12], [CX - 40, 282, AZ - 48, 0]),
  lk([CX + 10, 158, AZ + 12, 9], [CX + 28, 176, AZ - 24, 14], [CX + 36, 232, AZ - 46, 12], [CX + 38, 282, AZ - 48, 0]),
];
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.54 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });
add(union(...locksC), HAIR3, 'head', { step: 1.15, rough: 0.44 });

// Curved gold-rimmed dark aviator sunglasses (dual curved frames + amber glass lenses + double bridge + side arms)
const zLens = (x: number) => AZ + 58 - ((x - CX) / 44) ** 2 * 9.0;
const lensPoly: [number, number][] = [
  [CX + 5.2, ey - 7.0], [CX + 17.2, ey - 8.6], [CX + 30.5, ey - 7.8], [CX + 34.5, ey - 3.2],
  [CX + 33.5, ey + 5.2], [CX + 27.5, ey + 11.8], [CX + 19, ey + 13.4], [CX + 10.5, ey + 10.6], [CX + 5.5, ey + 2.8],
];
const lensMask = slab(lensPoly, 'z', AZ + 38, AZ + 66, 2.1);
const lensCurved: Solid = {
  f: (x, y, z) => Math.max(Math.abs(z - zLens(x)) - 1.1, lensMask.f(x, y, z)),
  b: [CX + 2, ey - 11, AZ + 42, CX + 37, ey + 16, AZ + 63],
};
const frameOuter = inflate(lensMask, 1.8);
const frameInner = inflate(lensMask, -0.95);
const frameCurved: Solid = {
  f: (x, y, z) => Math.max(Math.abs(z - zLens(x)) - 1.85, frameOuter.f(x, y, z), -frameInner.f(x, y, z)),
  b: [CX, ey - 13, AZ + 40, CX + 39, ey + 18, AZ + 64],
};
const lensArt: Decal = {
  view: 'front', rect: [CX - 36, ey - 10, CX + 36, ey + 15], scale: 5,
  svg: `<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22170a" stop-opacity=".92"/><stop offset=".6" stop-color="#5a3f1a" stop-opacity=".80"/><stop offset="1" stop-color="#8c682b" stop-opacity=".72"/></linearGradient>
    <rect x="${CX - 36}" y="${ey - 10}" width="72" height="25" fill="url(#ag)"/>
    <polygon points="${CX - 29},${ey - 10} ${CX - 20},${ey - 10} ${CX - 29},${ey + 15} ${CX - 35},${ey + 15}" fill="#fff6d6" opacity=".36"/>
    <polygon points="${CX - 16},${ey - 10} ${CX - 12},${ey - 10} ${CX - 21},${ey + 15} ${CX - 25},${ey + 15}" fill="#fff6d6" opacity=".2"/>
    <polygon points="${CX + 10},${ey - 10} ${CX + 19},${ey - 10} ${CX + 10},${ey + 15} ${CX + 4},${ey + 15}" fill="#fff6d6" opacity=".36"/>
    <polygon points="${CX + 23},${ey - 10} ${CX + 27},${ey - 10} ${CX + 18},${ey + 15} ${CX + 14},${ey + 15}" fill="#fff6d6" opacity=".2"/>`,
};
pair(lensCurved, LENS, () => 'head', { glass: true, step: 1.0, rough: 0.08, metal: 0.25, decals: [lensArt] });
pair(frameCurved, GOLD, () => 'head', { step: 0.85, rough: 0.22, metal: 0.72, errLo: 1.0 });
add(cap([CX - 8.5, ey - 7.8, zLens(CX) + 0.6], [CX + 8.5, ey - 7.8, zLens(CX) + 0.6], 1.35, 1.35), GOLD, 'head', { step: 0.9, rough: 0.22, metal: 0.72 });
add(strand([[CX - 6.5, ey - 2.4, zLens(CX - 6.5) + 0.4, 1.25], [CX, ey - 4.0, zLens(CX) + 0.8, 1.25], [CX + 6.5, ey - 2.4, zLens(CX + 6.5) + 0.4, 1.25]], 4), GOLD, 'head', { step: 0.9, rough: 0.22, metal: 0.72 });
pair(strand([[CX + 33.5, ey - 4.6, zLens(CX + 33.5), 1.5], [CX + 39.5, ey - 4.2, AZ + 26, 1.4], [CX + 40.5, ey - 2.2, AZ - 4, 1.4], [CX + 38, ey + 5, AZ - 15, 1.2]], 4), GOLD, () => 'head', { step: 0.95, rough: 0.22, metal: 0.72 });

// ---------------------------------------------------------------- torso (cropped cream-and-gold hoodie-jacket + black V-chevron crop-top + CLEAN BARE MIDRIFF)
const innerArt: Decal = {
  view: 'front', rect: [CX - 23, 304, CX + 23, 354], scale: 5,
  svg: `<path d="M${CX - 16} 312 L${CX} 327 L${CX + 16} 312 L${CX + 16} 316 L${CX} 331 L${CX - 16} 316Z" fill="${GOLD_LT}"/>
    <path d="M${CX - 17} 321 L${CX} 338 L${CX + 17} 321 L${CX + 17} 331 L${CX} 348 L${CX - 17} 331Z" fill="${GOLD}" stroke="${GOLD_DK}" stroke-width="1.2"/>`,
};
const inner = loft([
  [290, CX, 24, AZ - 24, AZ + 24], [318, CX, 41, AZ - 28, AZ + 31],
  [358, CX, 39, AZ - 28, AZ + 32], [386, CX, 36.5, AZ - 26, AZ + 29],
], 4);
add(inner, SHIRT, 'chest', { step: 1.7, rough: 0.9, decals: [innerArt] });

// Clean bare midriff between cropped jacket hem (y=386) and gold waist belt (y=410) — visible front, sides & back!
const midriff = cut(loft([
  [382, CX, 36, AZ - 25.5, AZ + 28.5], [398, CX, 34, AZ - 24.5, AZ + 27],
  [412, CX, 36.5, AZ - 25.5, AZ + 27.5], [422, CX, 39.5, AZ - 26.5, AZ + 28.5],
], 4), ell([CX, 403, AZ + 28.5], [2.4, 3.2, 2.2]), 1.2);
add(midriff, SKIN, (_x, y) => ['chest', 'hips', smooth(386, 416, y)], { step: 1.4, rough: 0.62 });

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

const backStar: Decal = { view: 'back', rect: [BACK - 42, 304, BACK + 42, 378], scale: 5, svg: sindawBackSvg(BACK, 342, 0.94) };
const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.24 + Math.sin(x * 0.07 + z * 0.05) * 2.1) * smooth(306, 378, y);
const jacket = loft([
  [290, CX, 28, AZ - 29, AZ + 24], [306, CX, 49, AZ - 35, AZ + 33], [344, CX, 50, AZ - 36, AZ + 37],
  [372, CX, 47, AZ - 35, AZ + 36], [386, CX, 44.5, AZ - 33, AZ + 34],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(19.5, 16, smooth(294, 334, y)), AZ + 8 - z);
const shell = bump(cut(jacket, { f: open }, 2), folds);
add(cut(shell, { f: inflate(jacket, -4.8).f }, 1), CREAM, 'chest', { step: 1.65, rough: 0.62, err: 0.34, decals: [backStar] });

// Gold shoulder yoke trim across upper shoulders
add(band(jacket, 1.5, (x, y, z) => Math.max(292 - y, y - 318, 22 - x0(x), open(x, y, z) < 0 ? 5 : -5), 2), GOLD, 'chest', { step: 1.25, rough: 0.34, metal: 0.45, errLo: 1.1 });

// Cropped gold hem band + front gold zipper tracks + slanted welt pockets
const hem = loft([[377, CX, 46, AZ - 34, AZ + 35], [389, CX, 44, AZ - 32.5, AZ + 34]], 2);
const hemAt = (a: number, b: number): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5);
add(both(cut(hem, inflate(hem, -4.8)), { f: hemAt(377, 389) }, 0.8), GOLD, 'chest', { step: 1.4, rough: 0.36, metal: 0.45 });
for (const [a, b] of [[376.8, 379.2], [386.6, 389.2]]) add(band(hem, 0.9, hemAt(a, b), 2), GOLD_DK, 'chest', { step: 1.25, rough: 0.42, metal: 0.4, errLo: 0.9 });

const fzJ = (x: number, y: number) => frontZ(jacket, x, Math.min(384, Math.max(294, y)));
for (const s of [-1, 1]) {
  const zx = CX + s * 17.5;
  const teeth: Decal = { view: 'front', rect: [zx - 6, 296, zx + 6, 392], scale: 4, svg: Array.from({ length: 24 }, (_, k) => `<rect x="${zx - 5}" y="${298 + k * 4}" width="10" height="1.7" fill="#7a5310"/>`).join('') };
  add(strand([298, 322, 348, 372, 382, 389].map((y) => [CX + s * lerp(19, 16.5, smooth(294, 334, y)), y, frontZ(y > 377 ? hem : jacket, CX + 19 * s, Math.min(y, 387)) - 0.5, 1.8] as [number, number, number, number])), GOLD_LT, 'chest', { step: 0.95, rough: 0.3, metal: 0.55, errLo: 2.2, decals: [teeth] });
  add(both(inflate(shell, 1.0), tilt(rbox([CX + s * 35, 362, AZ + 26], [2.6, 11.5, 30], 1.4), CX + s * 35, 362, s * -0.5), 0.6), GOLD_BR, 'chest', { step: 1, rough: 0.4, metal: 0.4, errLo: 0.8 });
}
add(rbox([CX + 16.5, 389, frontZ(hem, CX + 19, 387) + 1.2], [2.2, 4.2, 1.8], 0.8), GOLD_LT, 'chest', { step: 0.9, rough: 0.25, metal: 0.65, far: false });

// Hero's right lapel (-x): folded cream-and-gold blazer lapel
add(tilt(rbox([CX - 24, 329, fzJ(CX - 24, 329) - 0.8], [8.5, 22, 3.4], 1.8), CX - 24, 329, 0.28), GOLD, 'chest', { step: 1.15, rough: 0.34, metal: 0.48 });
add(tilt(rbox([CX - 25, 329, fzJ(CX - 25, 329) + 0.5], [6.2, 18.5, 2.6], 1.6), CX - 25, 329, 0.28), CREAM, 'chest', { step: 1.15, rough: 0.6 });

// Hero's left lapel (+x): sculpted 3D golden feather relief!
const fCore: V3 = [CX + 16, 336, AZ];
const fk = (...p: [number, number, number, number][]) => leaf(p, fCore, 0.36, 8, 1);
add(strand([
  [CX + 18, 352, fzJ(CX + 19, 352) + 2.2, 1.6], [CX + 24, 336, fzJ(CX + 24, 336) + 2.4, 1.8],
  [CX + 30, 320, fzJ(CX + 30, 320) + 2.3, 1.5], [CX + 37, 304, fzJ(CX + 37, 304) + 1.9, 0.8],
], 4), GOLD_DK, 'chest', { step: 0.95, rough: 0.28, metal: 0.6 });
add(union(
  fk([CX + 19, 348, fzJ(CX + 19, 348) + 1.4, 2.8], [CX + 26, 334, fzJ(CX + 26, 334) + 2.0, 8.8], [CX + 33, 316, fzJ(CX + 33, 316) + 1.8, 7.8], [CX + 39, 302, fzJ(CX + 39, 302) + 1.4, 0]),
  fk([CX + 22, 340, fzJ(CX + 22, 340) + 1.8, 2.8], [CX + 30, 329, fzJ(CX + 30, 329) + 2.1, 6.4], [CX + 38, 314, fzJ(CX + 38, 314) + 1.8, 0]),
  fk([CX + 20, 345, fzJ(CX + 20, 345) + 1.8, 2.8], [CX + 22, 330, fzJ(CX + 22, 330) + 2.1, 6.0], [CX + 29, 311, fzJ(CX + 29, 311) + 1.9, 0]),
), GOLD, 'chest', { step: 1.0, rough: 0.28, metal: 0.58 });
add(fk([CX + 23, 342, fzJ(CX + 23, 342) + 2.2, 2.2], [CX + 28, 328, fzJ(CX + 28, 328) + 2.5, 5.0], [CX + 36, 308, fzJ(CX + 36, 308) + 2.1, 0]), GOLD_LT, 'chest', { step: 0.95, rough: 0.24, metal: 0.65 });

// Gold sunburst pin badge on hero's left chest (+x)
const px = CX + 31.5, py = 348, pz = fzJ(px, py) + 1.2;
const pinArt: Decal = { view: 'front', rect: [px - 9.5, py - 9.5, px + 9.5, py + 9.5], scale: 6, svg: sunburstSvg(px, py, 7.8) };
add(ell([px, py, pz], [7.2, 7.2, 2.3]), GOLD_BR, 'chest', { step: 0.9, rough: 0.28, metal: 0.6, decals: [pinArt] });

// Hollow cream hoodie collar + draped cream hood on upper back (cleanly below wavy hair tips) + front drawstrings
addHollowCollar(B, 282, 308, 39, 31, CREAM, CREAM_SH, GOLD);
const hoodBack = bump(blend(6,
  ell([CX, 296, AZ - 34], [32, 16, 20]),
  ell([CX, 308, AZ - 44], [28, 14, 16]),
  rbox([CX, 314, AZ - 40], [24, 10, 12], 5),
), (x, y, z) => 0.75 * Math.sin((x - CX) * 0.24 + y * 0.14) * smooth(AZ - 26, AZ - 54, z));
add(hoodBack, CREAM, 'chest', { step: 1.5, rough: 0.72 });
add(band(hoodBack, 1.0, (_x, y, z) => Math.max(y - 290, 280 - y, z - (AZ - 18)), 2), GOLD, 'chest', { step: 1.2, rough: 0.36, metal: 0.45, errLo: 1.0 });
const fzI = (x: number, y: number) => frontZ(inner, x, y);
pair(strand([[CX + 14.5, 296, fzI(CX + 14.5, 296) + 1.4, 1.6], [CX + 13.5, 318, fzI(CX + 13.5, 318) + 1.6, 1.5], [CX + 13, 338, fzI(CX + 13, 338) + 1.7, 1.4]], 4), CREAM, () => 'chest', { step: 0.95, rough: 0.78 });
pair(cap([CX + 13, 337, fzI(CX + 13, 337) + 1.7], [CX + 13, 345, fzI(CX + 13, 345) + 1.7], 1.8, 1.6), GOLD, () => 'chest', { step: 0.9, rough: 0.26, metal: 0.65, far: false });

// ---------------------------------------------------------------- arms (3/4 cream sleeves, gold hex patches, rolled gold cuffs & fingerless studded gloves)
const sleeve = bump(loft([
  [298, CX + 48, 13.5, AZ - 22, AZ + 14], [316, CX + 58, 19, AZ - 26, AZ + 16],
  [348, CX + 67, 19, AZ - 26, AZ + 16], [372, CX + 72, 17.5, AZ - 24, AZ + 16],
], 5), (x, y, z) => 0.9 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(338, 368, y) + 0.25));
pair(sleeve, CREAM, armW, { step: 1.55, rough: 0.65 });

// Gold hex patches on upper outer sleeves
const hexPts = (cy: number, cz: number, r: number): [number, number][] =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (k * Math.PI) / 3 + Math.PI / 6;
    return [cz + Math.cos(a) * r, cy + Math.sin(a) * r * 1.15];
  });
pair(both(band(sleeve, 2.1, slab(hexPts(330, AZ - 5, 10.5), 'x', CX + 46, CX + 98, 1.1).f, 2), { f: (x) => (CX + 56) - x }), GOLD, armW, { step: 1.15, rough: 0.34, metal: 0.48 });
pair(both(band(sleeve, 2.7, slab(hexPts(330, AZ - 5, 7.0), 'x', CX + 46, CX + 98, 0.8).f, 2), { f: (x) => (CX + 56) - x }), GOLD_LT, armW, { step: 1.1, rough: 0.28, metal: 0.55, far: false });

// Rolled gold cuffs + dark-gold lower fold lip
pair(loft([[364, CX + 72, 20.5, AZ - 27, AZ + 18], [374, CX + 73, 20, AZ - 26, AZ + 18], [384, CX + 74, 18.5, AZ - 25, AZ + 17]], 3), GOLD, (s) => `fore${s}`, { step: 1.3, rough: 0.34, metal: 0.48 });
pair(loft([[381, CX + 74, 19, AZ - 25.5, AZ + 17.5], [387, CX + 74, 17.5, AZ - 24, AZ + 16.5]], 2), GOLD_DK, (s) => `fore${s}`, { step: 1.2, rough: 0.4, metal: 0.42 });

// Bare forearms + leather wrist cuff & gold strap + fingerless dark brown leather gloves with gold knuckle studs
pair(loft([[380, CX + 74, 12.2, AZ - 16, AZ + 13], [422, CX + 76, 11, AZ - 15, AZ + 13]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
pair(loft([[412, CX + 76, 12.4, AZ - 16.5, AZ + 14.5], [426, CX + 76, 12, AZ - 16, AZ + 14.5]], 2.5), LEATHER_DK, (s) => `fore${s}`, { step: 1.25, rough: 0.72 });
pair(loft([[417, CX + 76, 13.2, AZ - 17, AZ + 15], [422, CX + 76, 13.2, AZ - 17, AZ + 15]], 1.5), GOLD, (s) => `fore${s}`, { step: 1.1, rough: 0.32, metal: 0.55, far: false });
addHands(B, CX + 76, 422, AZ - 4, LEATHER, SKIN, true, GOLD);

// ---------------------------------------------------------------- navy cargo pants, gold belt/pouches, curved thigh harness, gold knee pads & sneakers
const { legs } = addPants(B, {
  hipY: 418, crotchY: 460, kneeY: 536, ankleY: 592, legX: CX + 31, legWBase: 23.5,
  color: NAVY, pantsW, legW, beltColor: GOLD_BR, buckleColor: GOLD,
  backPocketStroke: '#121824',
});
// Gold belt loops + hanging gold hip pouches + drop-leg gold thigh pouches
for (const dx of [17, 32]) pair(rbox([CX + dx, 417, AZ + 33], [3.4, 9.5, 3.8], 1.2), GOLD_LT, () => 'hips', { step: 1.0, rough: 0.3, metal: 0.55, far: false });
pair(rbox([CX + 48, 428, AZ + 10], [9, 12.5, 10.5], 2.8), GOLD_BR, () => 'hips', { step: 1.3, rough: 0.4, metal: 0.38 });
pair(rbox([CX + 49, 421, AZ + 10], [9.5, 5, 11], 1.8), GOLD_LT, () => 'hips', { step: 1.2, rough: 0.32, metal: 0.48 });
pair(rbox([CX + 50, 428, AZ - 11], [8, 11.5, 10.5], 2.8), GOLD_BR, () => 'hips', { step: 1.3, rough: 0.4, metal: 0.38 });
pair(rbox([CX + 52, 480, AZ - 2], [9, 20, 15.5], 3.2), GOLD, (s) => `thigh${s}`, { step: 1.35, rough: 0.4, metal: 0.38 });
pair(rbox([CX + 53.5, 467, AZ - 2], [9.5, 8, 16.5], 2.6), GOLD_LT, (s) => `thigh${s}`, { step: 1.25, rough: 0.32, metal: 0.48 });
pair(rbox([CX + 60.5, 474, AZ - 2], [2, 4.5, 4], 1.1), GOLD_DK, (s) => `thigh${s}`, { step: 1.0, rough: 0.35, metal: 0.55, far: false });

// Curved gold thigh-harness straps + vertical drop-leg suspender straps + diagonal left-back utility strap
pair(band(legs, 2.1, (x, y) => Math.max(Math.abs(y - 488 - (CX + 31 - x) * 0.16) - 5.8, CX + 4 - x)), GOLD, legW, { step: 1.35, rough: 0.36, metal: 0.45, errLo: 1.2 });
pair(band(legs, 2.0, (x, y, z) => Math.max(Math.abs(x - (CX + 24) - (y - 426) * 0.12) - 4.2, 420 - y, y - 490, AZ - 2 - z)), GOLD_BR, legW, { step: 1.3, rough: 0.38, metal: 0.42, errLo: 1.2 });
// Asymmetric diagonal gold back hip strap (visible in ceba-f back view)
add(band(legs, 2.0, (x, y, z) => Math.max(Math.abs((x - (CX + 26)) * 0.72 - (y - 432) * 0.68) - 4.0, 420 - y, y - 472, z - (AZ - 6))), GOLD, legW('L'), { step: 1.3, rough: 0.36, metal: 0.45, errLo: 1.2 });
for (const [bx, by] of [[CX + 25, 434], [CX + 31, 482]]) {
  const bz = frontZ(legs, bx, by) + 2.1;
  pair(tilt(cut(rbox([bx, by, bz], [6.2, 6.2, 2.1], 1.4), rbox([bx, by, bz], [3.8, 3.8, 8], 1)), bx, by, -0.12), GOLD_LT, legW, { step: 0.9, rough: 0.28, metal: 0.6, far: false });
}
// Dark knee-back strap + sculpted gold contoured knee pads + white-and-gold high-top sneakers
pair(band(legs, 1.8, (_x, y) => Math.abs(y - 536) - 5.2), '#25272d', legW, { step: 1.4, rough: 0.78, errLo: 1.2 });
addKneePad(B, CX + 33, 536, AZ + 24, GOLD_BR, GOLD_LT);
addBoots(B, CX + 34, AZ - 6, 592, SOLE, WHITE, GOLD, '#e5dfc9', undefined, 'sneaker');

// ---------------------------------------------------------------- weapon: Detailed Triple-Barrel Spread Carbine (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1234, 476, 0.78, true);
const sunGunArt: Decal = {
  view: 'side', rect: [W.gz(1248), W.gy(408), W.gz(1214), W.gy(440)], scale: 6,
  svg: sunburstSvg(W.gz(1231), W.gy(424), 9.6),
};
const gun: [Solid, string, Partial<Part>?][] = [
  // Three stacked golden barrels in a tight tri-cluster + dark bore tips
  [cap([CX, W.gy(414), W.gz(1044)], [CX, W.gy(414), W.gz(1162)], 7.0, 7.0), GOLD, { rough: 0.26, metal: 0.65 }],
  [cap([CX - 6.6, W.gy(428), W.gz(1046)], [CX - 6.6, W.gy(428), W.gz(1162)], 6.6, 6.6), GOLD, { rough: 0.26, metal: 0.65 }],
  [cap([CX + 6.6, W.gy(428), W.gz(1046)], [CX + 6.6, W.gy(428), W.gz(1162)], 6.6, 6.6), GOLD, { rough: 0.26, metal: 0.65 }],
  [cap([CX, W.gy(414), W.gz(1041)], [CX, W.gy(414), W.gz(1046)], 4.0, 4.0), DARK, { rough: 0.7, far: false }],
  [cap([CX - 6.6, W.gy(428), W.gz(1043)], [CX - 6.6, W.gy(428), W.gz(1048)], 3.8, 3.8), DARK, { rough: 0.7, far: false }],
  [cap([CX + 6.6, W.gy(428), W.gz(1043)], [CX + 6.6, W.gy(428), W.gz(1048)], 3.8, 3.8), DARK, { rough: 0.7, far: false }],
  // Barrel clamp brackets & front sight post
  [W.plate([[1056, 405], [1072, 405], [1072, 439], [1056, 439]], 13.0, 2.1), DARK, { rough: 0.45, metal: 0.4 }],
  [W.plate([[1144, 404], [1162, 404], [1162, 442], [1144, 442]], 14.0, 2.3), GOLD_DK, { rough: 0.34, metal: 0.55 }],
  [W.plate([[1058, 396], [1068, 396], [1072, 406], [1058, 406]], 3.0, 0.8), DARK, { rough: 0.5 }],
  // Ribbed golden under-barrel forend
  [W.plate([[1076, 436], [1150, 436], [1146, 452], [1082, 452]], 9.2, 2.1), GOLD_BR, { rough: 0.38, metal: 0.45 }],
  ...[1088, 1102, 1116, 1130].map((u): [Solid, string, Partial<Part>] => [W.plate([[u, 438], [u + 6, 438], [u + 6, 453], [u, 453]], 10.2, 0.8), GOLD_DK, { rough: 0.35, metal: 0.5, far: false }]),
  [W.barrel(1062, 1082, 443, 6.0), DARK, { rough: 0.55 }],
  // Cream & white receiver chassis with sunburst emblem + top rail + rear sight + gold hammer
  [W.plate([[1154, 405], [1258, 405], [1258, 442], [1222, 446], [1154, 446]], 11.2, 2.3), CREAM, { rough: 0.45, decals: [sunGunArt] }],
  [discX([CX, W.gy(424), W.gz(1231)], 3.6, 12.0, 0.9), GOLD_LT, { rough: 0.25, metal: 0.68, far: false }],
  [W.plate([[1154, 399], [1234, 399], [1234, 406], [1154, 406]], 6.2, 1.2), DARK, { rough: 0.5, metal: 0.35 }],
  [W.plate([[1216, 392], [1228, 392], [1232, 400], [1214, 400]], 4.2, 0.9), DARK, { rough: 0.5 }],
  [W.plate([[1238, 400], [1248, 395], [1252, 402], [1242, 408]], 3.0, 0.8), GOLD, { rough: 0.3, metal: 0.6, far: false }],
  // Revolving fluted golden cylinder drum (central core + 6 orbiting chambers)
  [W.barrel(1168, 1216, 423, 14.0), GOLD_DK, { rough: 0.34, metal: 0.55 }],
  ...Array.from({ length: 6 }, (_, k): [Solid, string, Partial<Part>] => {
    const a = (k * Math.PI) / 3, r = 10.2;
    return [cap([CX + Math.cos(a) * r, W.gy(423) + Math.sin(a) * r, W.gz(1170)], [CX + Math.cos(a) * r, W.gy(423) + Math.sin(a) * r, W.gz(1214)], 5.4, 5.4), GOLD, { rough: 0.26, metal: 0.65 }];
  }),
  // Cutout trigger guard & gold trigger
  [cut(W.plate([[1186, 444], [1226, 444], [1224, 464], [1192, 464]], 4.0, 1.2), W.plate([[1193, 448], [1219, 448], [1217, 459], [1196, 459]], 10, 0.8)), DARK, { rough: 0.5 }],
  [W.plate([[1208, 446], [1214, 446], [1210, 457], [1205, 457]], 2.1, 0.6), GOLD, { rough: 0.3, metal: 0.6, far: false }],
  // Dark brown ergonomic pistol grip + gold butt cap
  [W.plate([[1222, 442], [1246, 442], [1258, 494], [1234, 498], [1226, 470]], 8.0, 2.1), LEATHER, { rough: 0.72 }],
  [W.plate([[1228, 452], [1242, 452], [1251, 488], [1236, 490]], 8.9, 1.4), LEATHER_DK, { rough: 0.85 }],
  [W.plate([[1234, 494], [1258, 490], [1260, 499], [1236, 502]], 8.2, 1.4), GOLD_DK, { rough: 0.35, metal: 0.55, far: false }],
  // Skeletonized cream-and-dark carbine stock + dark rubber buttpad
  [cut(W.plate([[1254, 412], [1306, 416], [1302, 454], [1254, 438]], 7.2, 1.9), W.plate([[1266, 422], [1294, 424], [1292, 442], [1266, 432]], 12, 1.4)), CREAM, { rough: 0.5 }],
  [W.plate([[1300, 414], [1310, 415], [1306, 456], [1296, 454]], 7.9, 1.5), LEATHER_DK, { rough: 0.82 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.45, err: 0.3, ...o });

export default { name: 'ceba-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
