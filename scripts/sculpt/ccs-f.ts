import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, mirror, rbox, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addCurvedPauldron, addHands, addHead, addHollowCollar, addKneePad, addPants, flipSvg, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 188, BACK = 913, AZ = 690, SOLE = 677, SCALE = 0.0054;
const B = makeBuilder(CX, BACK, AZ, true); // side faces LEFT
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#242228', HAIR2 = '#34303a';
const BLUE = '#2a66c2', DEEP = '#1f4f94', WHITE = '#e6eaf0', SHIRT = '#2c2c30', PANTS = '#313236';
const GLOVE = '#26262a', STEEL = '#8b929d', PLATE = '#59606b', CYAN = '#3fe3fa', DARK = '#2e3038';

const armW = B.armW(340, 400);
const legW = B.legW(480, 548);
const pantsW = B.pantsW(480, 548);

// ---------------------------------------------------------------- head, layered bangs & big cyan-streaked ponytail
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 303, neckBotY: 330, female: true, smile: 'open',
  skin: SKIN, irisDark: '#142660', irisMid: '#2750ae', irisLight: '#6c9ae4',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 209 + (u / 24) * 5 : lerp(214, 240, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(282, 240, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [184, CX, 20, AZ - 24, AZ + 32], [198, CX, 38, AZ - 40, AZ + 48], [218, CX, 44, AZ - 45, AZ + 51],
  [244, CX, 43, AZ - 44, AZ + 48], [268, CX, 37, AZ - 38, AZ + 36], [286, CX, 28, AZ - 30, AZ + 22],
], 5), { f: hairline }, 4);
const { drape } = makeHairHelpers(CX, AZ, mane, [CX, 224, AZ]);
add(inflate(mane, -0.5), '#1e1c22', 'head', { step: 1.5, rough: 0.72 });

// Sculpted multi-strand swept bangs framing face & temples
const core: V3 = [CX, 226, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, core, 0.5, 9, 1);
const bangsA: Solid[] = [
  lk([CX + 6, 198, AZ + 46, 10], [CX - 20, 208, AZ + 50, 17], [CX - 38, 228, AZ + 46, 13], [CX - 48, 258, AZ + 36, 0]),
  lk([CX - 4, 198, AZ + 46, 10], [CX + 22, 210, AZ + 50, 16], [CX + 40, 232, AZ + 44, 12], [CX + 48, 260, AZ + 34, 0]),
  lk([CX - 18, 214, AZ + 42, 9], [CX - 44, 244, AZ + 32, 13], [CX - 50, 282, AZ + 22, 8], [CX - 44, 304, AZ + 16, 0]),
  lk([CX + 18, 214, AZ + 42, 9], [CX + 44, 244, AZ + 32, 13], [CX + 50, 282, AZ + 22, 8], [CX + 44, 304, AZ + 16, 0]),
  lk([CX, 196, AZ + 42, 12], [CX - 10, 184, AZ + 18, 18], [CX - 12, 186, AZ - 14, 16], [CX - 6, 196, AZ - 42, 0]),
];
const bangsB: Solid[] = [
  lk([CX + 2, 197, AZ + 48, 9], [CX - 10, 206, AZ + 52, 13], [CX - 16, 220, AZ + 51, 9], [CX - 14, 234, AZ + 48, 0]),
  lk([CX + 4, 197, AZ + 48, 9], [CX + 16, 208, AZ + 52, 12], [CX + 24, 224, AZ + 50, 8], [CX + 26, 238, AZ + 46, 0]),
  lk([CX + 6, 196, AZ + 38, 12], [CX + 14, 185, AZ + 14, 18], [CX + 14, 188, AZ - 16, 16], [CX + 6, 196, AZ - 42, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? bangsA : bangsB).push(drape((k / 7 - 0.5) * 3.0, 192, 244, 13, 0.8));
add(union(...bangsA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...bangsB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// Glowing cyan hair tie + lush layered flowing ponytail with electric-cyan streaks
add(cap([CX, 190, AZ - 38], [CX, 184, AZ - 54], 15, 14), CYAN, 'head', { step: 1.1, glow: 0.85, rough: 0.3 });
const tailWeight = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(286, 365, y) * 0.45];
const pCore: V3 = [CX + 12, 268, AZ - 44];
const pk = (...p: [number, number, number, number][]) => leaf(p, pCore, 0.52, 9, 1);
add(union(
  pk([CX, 186, AZ - 48, 16], [CX + 22, 182, AZ - 78, 26], [CX + 46, 226, AZ - 92, 26], [CX + 58, 288, AZ - 86, 19], [CX + 50, 344, AZ - 72, 11], [CX + 38, 368, AZ - 62, 0]),
  pk([CX, 188, AZ - 50, 14], [CX - 10, 206, AZ - 82, 21], [CX + 6, 262, AZ - 94, 20], [CX + 22, 318, AZ - 86, 13], [CX + 14, 356, AZ - 76, 0]),
  pk([CX + 4, 184, AZ - 48, 12], [CX + 34, 198, AZ - 74, 20], [CX + 62, 246, AZ - 78, 18], [CX + 68, 304, AZ - 68, 11], [CX + 58, 344, AZ - 58, 0]),
), HAIR, tailWeight, { step: 1.3, rough: 0.52 });
add(union(
  pk([CX + 6, 186, AZ - 52, 11], [CX + 30, 190, AZ - 86, 17], [CX + 54, 240, AZ - 98, 16], [CX + 58, 302, AZ - 90, 11], [CX + 46, 354, AZ - 74, 0]),
  pk([CX - 2, 190, AZ - 52, 9], [CX + 10, 224, AZ - 90, 13], [CX + 24, 284, AZ - 96, 12], [CX + 22, 340, AZ - 82, 0]),
), '#278ce8', tailWeight, { step: 1.25, glow: 0.55, rough: 0.35 });
add(pk([CX + 6, 186, AZ - 54, 8], [CX + 32, 200, AZ - 90, 12], [CX + 56, 252, AZ - 100, 11], [CX + 52, 316, AZ - 90, 0]), CYAN, tailWeight, { step: 1.2, glow: 0.9, rough: 0.25 });

// Headset + antenna + mic boom (matching ccs-m)
const cup = (x: number) => [x, ey + 4, AZ - 10] as V3;
pair(discX(cup(CX + 42), 18.5, 6, 3), '#232327', () => 'head', { step: 1.35 });
pair(discX(cup(CX + 48.5), 19.5, 5, 3.5), STEEL, () => 'head', { step: 1.25, rough: 0.35, metal: 0.35 });
pair(discX(cup(CX + 52), 14, 2.4, 1), '#2f7fb8', () => 'head', { step: 1.15, rough: 0.3 });
pair(cut(discX(cup(CX + 52), 14.8, 3, 0.8), discX(cup(CX + 55), 12, 9, 0.5)), CYAN, () => 'head', { step: 0.9, glow: 0.9, errLo: 0.9 });
add(cap([CX + 52, ey - 10, AZ - 14], [CX + 59, ey - 40, AZ - 28], 2.8, 2.2), DARK, 'head', { step: 1.1, rough: 0.4 });
add(cap([CX + 59.5, ey - 41, AZ - 28.5], [CX + 61.5, ey - 49, AZ - 33], 2.5, 2), CYAN, 'head', { step: 1, glow: 0.9 });
add(strand([[CX + 48, ey + 16, AZ + 2, 2.8], [CX + 44, ey + 24, AZ + 18, 2.3], [CX + 35, ey + 31, AZ + 42, 2.1], [CX + 26, ey + 36, AZ + 54, 3.2]]), '#2a2b30', 'head', { step: 1.1, rough: 0.45 });

// Curved cyan glass visor with diagonal specular sheen decal (matching ccs-m)
const vis: F = (x, y, z) => { const u = (x - CX) / 46, w = (z - (AZ + 4)) / 60; return (Math.hypot(u, w) - 1) * 48; };
const lens = (inset: number): F => (x, y, z) => { const u = x0(x), low = (ey + 16) - 7 * (1 - smooth(4, 19, u)) - smooth(32, 46, u) * 8; return Math.max((ey - 12) + inset - y, y - low + inset, (AZ + 20) + inset - z); };
const pane: Solid = { f: (x, y, z) => Math.max(Math.abs(vis(x, y, z)) - 0.9, lens(0)(x, y, z)), b: [CX - 48, ey - 14, AZ + 18, CX + 48, ey + 18, AZ + 66] };
const visorArt: Decal = {
  view: 'front', rect: [CX - 48, ey - 14, CX + 48, ey + 18], glow: true, scale: 4,
  svg: `<linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bf4ff" stop-opacity=".72"/><stop offset=".55" stop-color="#38d2f7" stop-opacity=".40"/><stop offset="1" stop-color="#58e5ff" stop-opacity=".68"/></linearGradient>
  <rect x="${CX - 48}" y="${ey - 14}" width="96" height="32" fill="url(#vg)"/>
  <polygon points="${CX - 38},${ey - 14} ${CX - 26},${ey - 14} ${CX - 38},${ey + 18} ${CX - 46},${ey + 18}" fill="#ffffff" opacity=".42"/>
  <polygon points="${CX - 22},${ey - 14} ${CX - 17},${ey - 14} ${CX - 29},${ey + 18} ${CX - 34},${ey + 18}" fill="#ffffff" opacity=".26"/>
  <polygon points="${CX + 18},${ey - 14} ${CX + 29},${ey - 14} ${CX + 17},${ey + 18} ${CX + 8},${ey + 18}" fill="#ffffff" opacity=".32"/>`,
};
add(pane, '#4cdcf7', 'head', { glass: true, glow: 0.95, step: 1.2, rough: 0.08, decals: [visorArt] });
add(both({ f: (x, y, z) => Math.abs(vis(x, y, z)) - 1.7, b: [CX - 49, ey - 15, AZ + 16, CX + 49, ey + 19, AZ + 67] }, { f: (x, y, z) => Math.max(lens(-0.7)(x, y, z), -lens(1.9)(x, y, z)) }, 0.6), '#76f2ff', 'head', { step: 0.85, glow: 0.95, err: 0.3, errLo: 0.9 });
pair(rbox([CX + 44, ey - 2, AZ + 13], [4, 10, 10], 2), DEEP, () => 'head', { step: 1.2, rough: 0.35 });

// ---------------------------------------------------------------- torso (Motherboard cobalt jacket matching ccs-m)
const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.21 + Math.sin(x * 0.07 + z * 0.05) * 2.1) * smooth(336, 412, y);
const inner = loft([[320, CX, 25, AZ - 25, AZ + 24], [344, CX, 43, AZ - 30, AZ + 31], [392, CX, 42, AZ - 30, AZ + 33], [442, CX, 44, AZ - 30, AZ + 32]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.9 });
// Tactical chest plate on inner shirt
add(band(inner, 2.1, slab([[CX - 13, 344], [CX - 8, 352], [CX + 8, 352], [CX + 13, 344], [CX + 16, 348], [CX + 14, 376], [CX + 8, 370], [CX - 8, 370], [CX - 14, 376], [CX - 16, 348]], 'z', AZ, AZ + 60, 0.6).f, 2), PLATE, 'chest', { step: 1.1, rough: 0.45, metal: 0.2 });

const M = (cx: number, y: number, s: number, fill: string) => {
  const p = (a: number[][]) => a.map(([u, v]) => `${cx + u * s},${y + v * s}`).join(' ');
  return `<g fill="${fill}"><polygon points="${p([[-25, -31], [0, -13], [25, -31], [25, -18], [0, 2], [-25, -18]])}"/><polygon points="${p([[-25, -13], [-14.5, -5.5], [-14.5, 9], [-25, 18]])}"/><polygon points="${p([[25, -13], [14.5, -5.5], [14.5, 9], [25, 18]])}"/><polygon points="${p([[-10, 2], [0, 9], [10, 2], [10, 6], [0, 13.5], [-10, 6]])}"/></g>`;
};
const wire = (d: string, dots: [number, number][] = [], w = 1.7) => `<g fill="none" stroke="#5feaff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/>${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9"/>`).join('')}</g>`;
const backArt: Decal = {
  view: 'back', rect: [BACK - 54, 316, BACK + 54, 434], glow: true, scale: 4,
  svg: flipSvg(BACK, wire(`M${BACK - 22} 320 V332 L${BACK - 10} 342 V350 M${BACK - 38} 346 L${BACK - 32} 354 H${BACK - 26} M${BACK - 46} 358 H${BACK - 38} L${BACK - 30} 366 M${BACK - 30} 396 L${BACK - 38} 404 V418 M${BACK - 18} 396 V402 L${BACK - 32} 412 V432 M${BACK - 9} 392 V402 L${BACK - 22} 412 V432`, [[BACK - 47, 358], [BACK - 30, 368], [BACK - 30, 394], [BACK - 38, 420]])) + M(BACK, 372, 0.96, '#d9fbff'),
};
const chestArt: Decal = { view: 'front', rect: [CX + 16, 344, CX + 44, 374], scale: 5, svg: M(CX + 30, 359, 0.42, '#eef2fb') };

const coat = loft([
  [314, CX, 27, AZ - 30, AZ + 24], [326, CX, 47, AZ - 36, AZ + 32], [352, CX, 52, AZ - 38, AZ + 38],
  [392, CX, 51, AZ - 38, AZ + 40], [420, CX, 55, AZ - 38, AZ + 42], [434, CX, 52, AZ - 36, AZ + 40],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(21, 18.5, smooth(316, 352, y)), AZ + 8 - z);
const shell = bump(cut(coat, { f: open }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), BLUE, 'chest', { step: 1.65, rough: 0.55, err: 0.34, decals: [backArt, chestArt] });

// White-blue-white ribbed hem + zipper with teeth + slanted white pockets
const hem = loft([[428, CX, 53, AZ - 36, AZ + 40], [444, CX, 51, AZ - 35, AZ + 39]], 2);
const hemAt = (a: number, b: number, front: boolean): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5, front ? -5 : x0(x) < 36 && z > AZ + 16 ? 5 : -5);
add(both(cut(hem, inflate(hem, -5)), { f: hemAt(428, 444, true) }, 0.8), BLUE, 'chest', { step: 1.5, rough: 0.7 });
for (const [a, b] of [[428.5, 433.5], [438, 444.5]]) add(band(hem, 0.9, hemAt(a, b, false), 2), WHITE, 'chest', { step: 1.3, rough: 0.85, errLo: 0.8 });
for (const s of [-1, 1]) {
  const zx = CX + s * 19.5;
  const teeth: Decal = { view: 'front', rect: [zx - 6, 318, zx + 6, 446], scale: 4, svg: Array.from({ length: 32 }, (_, k) => `<rect x="${zx - 5}" y="${320 + k * 4}" width="10" height="1.8" fill="#34363d"/>`).join('') };
  add(strand([320, 344, 376, 408, 430, 444].map((y) => [CX + s * lerp(20.5, 19, smooth(316, 352, y)), y, frontZ(y > 428 ? hem : coat, CX + 21 * s, Math.min(y, 442)) - 0.6, 1.9] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.95, rough: 0.35, metal: 0.3, errLo: 2.2, decals: [teeth] });
  add(both(inflate(shell, 1), tilt(rbox([CX + s * 40, 402, AZ + 26], [2.8, 13.5, 36], 1.5), CX + s * 40, 402, s * -0.52), 0.6), WHITE, 'chest', { step: 1, rough: 0.6, errLo: 0.8 });
}
addHollowCollar(B, 298, 332, 41, 32, BLUE, '#9aa0ac', WHITE);

// ---------------------------------------------------------------- arms, glowing circuit traces, quilted shoulder pads & hands
const sleeve = bump(loft([
  [324, CX + 50, 12, AZ - 24, AZ + 12], [342, CX + 60, 19, AZ - 28, AZ + 16],
  [376, CX + 68, 20, AZ - 28, AZ + 17], [412, CX + 76, 22, AZ - 26, AZ + 18], [436, CX + 78, 17, AZ - 20, AZ + 16],
], 5), (x, y, z) => 1.0 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(372, 396, y) + 0.3));
const sleeveSide: Decal = {
  view: 'side', rect: [AZ - 30, 356, AZ + 24, 432], glow: true, scale: 4,
  svg: wire(`M${AZ - 22} 360 V366 L${AZ - 14} 374 V400 L${AZ - 4} 410 V428 M${AZ - 6} 368 V400 L${AZ + 4} 410 V428 M${AZ + 12} 362 V368 L${AZ + 2} 378 V400 L${AZ + 12} 416 V428`, [[AZ - 6, 366], [AZ + 12, 360]]),
};
const wristF = wire(`M${CX + 56} 360 L${CX + 62} 372 L${CX + 68} 382 V402 L${CX + 74} 414 V428 M${CX + 58} 400 L${CX + 64} 410 L${CX + 68} 426`, [[CX + 56, 399]]);
const sleeveFront = (side: number): Decal => ({ view: 'front', rect: side > 0 ? [CX + 50, 354, CX + 86, 434] : [CX - 86, 354, CX - 50, 434], glow: true, scale: 4, svg: side > 0 ? wristF : `<g transform="translate(${2 * CX} 0) scale(-1 1)">${wristF}</g>` });
add(sleeve, BLUE, armW('L'), { step: 1.55, rough: 0.55, err: 0.34, decals: [sleeveSide, sleeveFront(1)] });
add(mirror(sleeve, CX), BLUE, armW('R'), { step: 1.55, rough: 0.55, err: 0.34, decals: [sleeveSide, sleeveFront(-1)] });

// Quilted steel-bordered white shoulder pads (matching ccs-m)
addCurvedPauldron(B, CX + 48, 328, AZ - 8, WHITE, PLATE, { w: 17.5, h: 20, d: 38, tiltAng: 0.25, rivets: true, rivetColor: '#7c8798', metal: 0.2, rough: 0.52 });
// White M patch on sleeve + elbow pad + ribbed white cuff
const patchArt: Decal = { view: 'side', rect: [AZ - 22, 336, AZ + 12, 366], scale: 6, svg: M(AZ - 5, 352, 0.38, BLUE) };
pair(both(band(sleeve, 2, rbox([CX + 72, 350, AZ - 6], [36, 13, 15], 5).f, 2), { f: (x) => (CX + 58) - x }), WHITE, armW, { step: 1.2, rough: 0.6, decals: [patchArt] });
pair(band(sleeve, 2.3, (x, y, z) => Math.max(Math.hypot((x - (CX + 70)) / 10.5, (y - 398) / 14) * 10.5 - 10.5, z - (AZ - 14)), 2), PLATE, armW, { step: 1.3, rough: 0.5, metal: 0.2 });
pair(loft([[428, CX + 78, 18.5, AZ - 22, AZ + 18], [444, CX + 78, 16, AZ - 20, AZ + 16]], 3), WHITE, (s) => `fore${s}`, { step: 1.35, rough: 0.85 });
addHands(B, CX + 78, 442, AZ - 4, GLOVE, SKIN, true, STEEL);

// ---------------------------------------------------------------- wrinkled cargo pants, blue straps, thigh holsters, knee pads & sneakers
const { legs } = addPants(B, {
  hipY: 444, crotchY: 480, kneeY: 548, ankleY: 598, legX: CX + 34, legWBase: 24.5,
  color: PANTS, pantsW, legW, beltColor: DEEP, buckleColor: STEEL,
  cargoColor: '#2d2d31', cargoFlapColor: '#3c3c40',
});
const slant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (CX + 32 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2, slant(504, 0.16, 6)), DEEP, legW, { step: 1.4, rough: 0.6, errLo: 1.2 });
pair(band(legs, 2, slant(548, 0.05, 6)), DEEP, legW, { step: 1.4, rough: 0.6, errLo: 1.2 });
pair(band(legs, 2.1, (x, y, z) => Math.max(Math.abs(x - (CX + 28) - (y - 468) * 0.12) - 4.8, 446 - y, y - 504, AZ - z)), DEEP, legW, { step: 1.3, rough: 0.6, errLo: 1.2 });
addKneePad(B, CX + 36, 548, AZ + 26, PLATE, '#7b838f');
addBoots(B, CX + 38, AZ - 10, 600, SOLE, BLUE, WHITE, '#d3d7e0', CYAN, 'sneaker');

// ---------------------------------------------------------------- twin cyber blasters (gunR & gunL, matching ccs-m detail!)
const W = makeWeaponHelper(CX, SOLE, AZ, 1078, 430, 0.84, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1055, 402], [1068, 386], [1074, 384], [1171, 384], [1172, 401], [1172, 430], [1158, 430], [1158, 414], [1112, 414], [1106, 418], [1072, 418], [1060, 412]], 9.5, 2.8), BLUE, { err: 0.25 }],
  [W.plate([[1050, 399], [1058, 394], [1062, 408], [1056, 411], [1050, 408]], 6.8), DARK],
  [W.plate([[1118, 415], [1158, 415], [1158, 429], [1120, 429], [1116, 424]], 10.5, 2), DARK, { rough: 0.8 }],
  [W.plate([[1066, 416], [1088, 418], [1086, 428], [1080, 438], [1078, 452], [1077, 464], [1070, 465], [1051, 453], [1053, 446], [1064, 432]], 6.2, 2.3), PLATE, { rough: 0.6 }],
  [W.plate([[1070, 432], [1080, 430], [1079, 442], [1074, 455], [1065, 450]], 7.3, 1.5), '#33302e', { rough: 0.95 }],
  [cut(W.plate([[1084, 417], [1116, 417], [1108, 435], [1086, 435]], 3.4, 1.2), W.plate([[1089, 420.5], [1110, 420.5], [1105, 431], [1090, 431]], 9, 1)), PLATE],
  [W.barrel(1168, 1182, 400, 7.2), '#a5abb7', { rough: 0.3, metal: 0.4 }],
  [W.barrel(1180, 1184, 400, 5), CYAN, { glow: 1 }],
  [cut(discX([CX, W.gy(402), W.gz(1080)], 9.4, 11.5, 1.4), discX([CX, W.gy(402), W.gz(1080)], 7.2, 20, 0.5)), DARK, { rough: 0.35 }],
  [discX([CX, W.gy(402), W.gz(1080)], 7.2, 10.5, 1), '#35b6e6', { glow: 0.65 }],
  [W.plate([[1117, 399], [1123, 396], [1148, 396], [1153, 400], [1158, 401], [1158, 404], [1150, 405], [1146, 408.5], [1123, 408.5], [1117, 405]], 10.5, 1), CYAN, { glow: 0.92 }],
];
for (const [s, c, o] of gun) for (const bn of ['gunR', 'gunL'] as Bone[]) add(s, c, bn, { step: 1.15, rough: 0.45, err: 0.3, ...o });

export default { name: 'ccs-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
