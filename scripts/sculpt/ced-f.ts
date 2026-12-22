import { readFileSync } from 'node:fs';
import { band, blend, both, bump, cap, cut, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, turnY, union, type F, type Ring, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { connectNeck, jawShade, makeBuilder, makeWeaponHelper, refinedEar } from './parts.ts';
import { brushes, paint } from './sheet.ts';

// Sheet-painted fighter (docs/SCULPTING.md section 0). Every number is a pixel of assets/sheets/ced-f.jpg.
const CX = 174, BACK = 882, AZ = 657, SOLE = 701, SCALE = 0.0055;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, { front, side, back } = brushes('ced-f', CX, AZ, BACK);
type Pts = [number, number][];

const SKIN = '#d18d69', HAIR = '#46352f', WHITE = '#dcdfe6', INSIDE = '#99a2b5', NAVY = '#344a68', NAVY_DK = '#262f3f', PAD = '#3f5679', PANTS = '#3a4659';
const GOLD = '#c8a25c', CYAN = '#5fdcff', CYAN_LT = '#e2fbff', TEAL = '#6d93ad', STRAP = '#363a42', LEATHER = '#4a3a31', BAND = '#3f6f9a', STEEL = '#a4a9b5', GUN_DK = '#3a4254';
const armW = B.armW(304, 380), legW = B.legW(470, 550), pantsW = B.pantsW(470, 550);

// ---------------------------------------------------------------- head
const skull = loft([[186, CX, 18, 636, 676], [204, CX, 26, 626, 687], [220, CX, 27, 624, 690.5], [234, CX, 27, 627, 689.5], [244, CX, 26, 636, 688.5], [252, CX, 23.3, 644, 688], [259, CX, 19.5, 652, 687], [266, CX, 13.5, 660, 684.5], [271, CX, 8.5, 667, 682], [275, CX, 4, 672, 679]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 14.5, 238, 695], [9, 6, 6]), 5), ell([CX + 14.5, 238, 695], [9, 6, 6]), 5),
  cap([CX, 237, 686.5], [CX, 248, 690.5], 1.7, 2.6), ell([CX, 250.5, 690.5], [4.4, 3.2, 4.4]), ell([CX, 259.5, 686.5], [8, 2.6, 3.6]), ell([CX, 270, 679.5], [6, 4, 5]));
const neck: Ring[] = [[251, CX, 15, 639, 671], [262, CX, 13.8, 637, 669], [273, CX, 14.8, 636, 670], [284, CX, 16.8, 635, 673]];
add(connectNeck(face, neck, 4.8), SKIN, (_x, y) => ['chest', 'head', smooth(280, 271, y)], { step: 1.1, rough: 0.62, err: 0.16, errLo: 1.2, decals: [
  front([143, 200, 205, 278], { hd: true, min: 0.5, scale: 9, trim: 1.0, fade: 1.5, clip: [[[173, 214], [181, 207], [188, 206], [193, 215], [197, 223], [200, 231], [200.5, 243], [198, 252], [193, 260], [187, 267], [180, 272.5], [174, 274], [167, 272], [160, 266], [154, 258], [149.5, 249], [147.5, 242], [146, 230], [148.5, 218.5], [158, 218], [164, 221.5], [169, 219.5]]] }),
  jawShade(CX, 273, 14.5)] });
pair(refinedEar([CX + 32, 241, 648], { rx: 4.8, ry: 9.8, rz: 6.8, female: true }), SKIN, () => 'head', { step: 0.95, rough: 0.62, err: 0.14, errLo: 1.3, decals: [side([639, 230, 657, 254], { min: 0.9, scale: 4, clip: [[[641, 236], [646, 232], [653, 235], [654, 241], [652, 251], [646, 248]]] })] });

// ---------------------------------------------------------------- hair: pulled-back cap, side-swept fringe, a strand before each ear
const hairline: F = (x, y, z) => { const u = x0(x); return z > 682 ? y - lerp(203, 222, smooth(8, 25, u)) : y - lerp(258, 229, smooth(640, 660, z)); };
const cap0 = loft([[180.5, CX, 3, 647, 662], [182.5, CX, 13, 638, 671], [188, CX, 24, 628, 685], [198, CX - 0.5, 32.5, 621, 696], [211, CX - 1, 36, 618, 698], [225, CX - 1, 36, 618, 695], [238, CX, 32.5, 622, 682], [249, CX, 25, 631, 668], [258, CX, 17, 638, 656]], 4), capHair = both(cap0, { f: hairline }, 3);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 222, 657], 0.5, 8, 0.8);
const mop = union(capHair,
  lk([184, 194, 692, 7], [167, 201, 701, 11], [151, 214, 695, 11], [140, 225, 680, 6], [126, 230, 667, 0]), // the long sweep to her right
  lk([183, 198, 696, 7], [167, 208, 702, 10], [153, 220, 696, 8], [147, 230, 686, 4], [145, 236, 680, 0]),
  lk([184, 196, 696, 5], [176, 207, 703, 6], [169.5, 217, 702, 5], [166, 223, 700.5, 3.4], [160.5, 230, 697, 0]), lk([184, 198, 698, 4], [178, 209, 702, 4], [172, 218, 700, 3], [167, 224, 697, 0]),
  lk([183, 194, 692, 6], [195, 200, 697, 9], [203, 211, 688, 9], [207, 221, 677, 5], [214, 229, 668, 0]), lk([185, 199, 697, 4], [192, 208, 699, 6], [198, 220, 692, 6], [202, 232, 680, 4], [203, 242, 673, 0]),
  lk([150, 224, 678, 6], [145, 238, 665, 5.5], [144.5, 255, 662, 4.5], [151.5, 276, 664, 0]), lk([198, 222, 680, 6], [203.5, 238, 665, 5.5], [203, 255, 662, 4.5], [197, 274, 664, 0]), lk([205, 232, 660, 4], [208, 246, 654, 3], [205.5, 263, 653, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.55, err: 0.22, errLo: 1.5, guide: capHair, decals: [
  front([122, 178, 218, 280], { hd: true, trim: 1.8, scale: 6, clip: [[[134, 226], [135, 213], [141, 198], [150, 188], [165, 184], [184, 184], [198, 191], [207, 203], [209, 220], [205, 228], [205, 245], [201, 268], [199, 258], [200, 236], [192, 214], [187, 206], [181, 206], [177, 214], [171, 222], [165, 226], [169, 219], [171, 212], [165, 215], [158, 221], [152, 226], [148, 230], [147, 243], [150, 268], [144, 256], [142, 236], [143, 230]]] }),
  back([834, 180, 930, 262], { trim: 1.8, scale: 3, clip: [[[846, 230], [846, 212], [853, 195], [855, 200], [856, 238], [852, 244]], [[902, 188], [915, 206], [917, 226], [911, 230], [904, 254], [901, 230]]] }),
  side([614, 178, 706, 280], { trim: 1.8, scale: 4, clip: [[[619, 226], [620, 212], [627, 201], [640, 188], [655, 184], [681, 192], [692, 198], [700, 210], [700, 226], [694, 216], [690, 214], [680, 220], [668, 227], [662, 233], [661, 250], [662, 270], [656, 250], [655, 233], [648, 231], [641, 236], [642, 250], [638, 256], [626, 244]]] })] });

// Ponytail: an arch over the band, then a wavy fall that swings to her right as in the front view.
const tail0 = loft([[165.5, CX, 3, 609, 617], [167.5, CX, 11, 603, 623], [173, CX, 19, 596, 631], [182, CX, 22.5, 591, 634], [195, CX, 22.5, 586, 629], [208, CX - 3, 22, 584, 618], [225, CX - 9, 21, 586, 616], [240, CX - 15, 21, 586, 617], [255, CX - 23, 22.5, 578, 620], [270, CX - 32, 24.5, 571, 620], [285, CX - 39, 23, 570, 612], [299, CX - 42, 16, 578, 604], [310, CX - 42, 7, 586, 597]], 6);
const tk = (...p: [number, number, number, number][]) => leaf(p, [146, 262, 600], 0.55, 8, 0.8);
const tail = union(bump(tail0, (x, y, z) => 0.9 * Math.sin(Math.atan2(x - CX + smooth(205, 285, y) * 39, z - 600) * 7 + y * 0.018)),
  tk([148, 236, 600, 9], [126, 250, 587, 8.5], [111, 255, 574, 4.5], [106, 246, 566, 0]), tk([132, 256, 590, 12], [111, 268, 578, 9], [99, 280, 571, 5.5], [100, 293, 575, 0]),
  tk([128, 280, 592, 14], [116, 300, 588, 10], [103, 310, 581, 5.5], [90, 303, 574, 0]), tk([136, 286, 592, 15], [138, 308, 593, 11], [144, 322, 588, 6], [152, 329, 580, 0]), tk([146, 280, 606, 10], [149, 298, 604, 7], [145, 308, 607, 4], [139, 306, 613, 0]));
const tailW = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(250, 330, y) * 0.5];
add(tail, HAIR, tailW, { step: 1.3, rough: 0.55, err: 0.24, errLo: 1.6, guide: tail0, decals: [
  paint('back', [842, 162, 972, 332], { name: 'ced-f', trim: 1.8, flip: BACK + 5, clip: [[[858, 190], [868, 172], [880, 167], [892, 173], [901, 186], [901, 215], [900, 245], [901, 262], [890, 286], [884, 292], [880, 300], [874, 318], [862, 322], [858, 300], [846, 284], [843, 268], [853, 250], [860, 235]]] }, { min: 0.6, scale: 3 }),
  front([88, 162, 200, 312], { trim: 1.8, scale: 3, clip: [[[148, 188], [150, 178], [164, 168], [174, 166], [186, 172], [193, 184], [185, 186], [181, 179], [174, 177], [165, 179], [160, 185]], [[136, 236], [142, 252], [146, 264], [138, 276], [133, 286], [112, 292], [106, 303], [108, 280], [118, 258], [130, 246]]] }),
  side([562, 162, 636, 332], { trim: 1.8, scale: 3, clip: [[[586, 200], [592, 184], [610, 170], [628, 174], [633, 184], [622, 190], [617, 206], [616, 232], [620, 260], [612, 284], [602, 294], [598, 316], [588, 320], [584, 300], [574, 284], [570, 276], [582, 256], [588, 236]]] })] });
const tie: V3 = [CX, 193, 628], drum = (r: number, h: number, dy = 0): Solid => ({ f: (x, y, z) => { const p = (y - tie[1] - dy) * -0.68 + (z - tie[2]) * -0.73, q = (y - tie[1] - dy) * 0.73 + (z - tie[2]) * -0.68, a = Math.hypot(x - CX, q) - r + 1.5, b = Math.abs(p) - h + 1.5; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 1.5; }, b: [CX - r - 2, tie[1] - r - 4, tie[2] - r - 4, CX + r + 2, tie[1] + r + 4, tie[2] + r + 4] });
add(drum(14, 4.2), BAND, 'head', { step: 0.9, rough: 0.4, errLo: 0.9 });
add(both(drum(15, 4.6), { f: (x, y) => Math.max(Math.abs(x - CX) - 5, y - 190) }, 1), '#e6c67c', 'head', { step: 0.8, rough: 0.35, metal: 0.3 });

// ---------------------------------------------------------------- jacket
const torso = loft([[274, CX, 19, 632, 660], [282, CX, 35, 625, 673], [292, CX, 45, 619, 682], [308, CX, 47, 616, 688], [322, CX, 46.5, 616, 693], [336, CX, 46, 616, 696.5], [350, CX, 43, 618, 696], [366, CX, 39.5, 620, 693.5], [380, CX, 40, 621, 692.5], [398, CX, 47, 620, 694], [410, CX, 48, 620, 695], [422, CX, 46, 622, 692]], 4);
const strapR: Pts = [[136, 280], [150, 284], [145, 306], [145, 324], [138, 346], [124, 354], [122, 300]], beltR: Pts = [[122, 354], [153, 341], [160, 350], [134, 369], [122, 372]], swap = (p: Pts): Pts => p.map(([x, y]) => [2 * CX - 1 - x, y]);
const harness = [strapR, beltR, swap(strapR), swap(beltR)]; // the raised straps replace the drawn ones
const shirt: Pts = [[161, 280], [187, 280], [187, 290], [184, 305], [178, 306], [173, 299], [168, 306], [164, 305], [161, 290]];
add(torso, WHITE, 'chest', { step: 1.4, rough: 0.6, err: 0.26, decals: [
  front([150, 274, 198, 292], { min: 0.3, scale: 3, clip: [shirt] }), front([161, 291, 187, 306], { min: 0.3, scale: 3, clip: [shirt] }), // the shirt in the neck opening, without the soft edge
  front([122, 264, 226, 428], { min: 0.6, scale: 3, fade: 5, hide: harness, clip: [[[152, 282], [196, 282], [201, 296], [205, 308], [219, 314], [219, 340], [213, 364], [214, 384], [222, 398], [222, 428], [126, 428], [126, 398], [134, 384], [135, 366], [129, 350], [127, 322], [138, 285]]] }),
  back([830, 264, 934, 424], { min: 0.6, scale: 3, fade: 5, hide: [[[830, 262], [902, 262], [900, 296], [890, 316], [912, 333], [886, 346], [883, 366], [879, 366], [872, 346], [856, 334]]], clip: [[[903, 286], [912, 300], [921, 350], [918, 368], [921, 384], [929, 398], [929, 420], [853, 420], [858, 370], [861, 330], [880, 310]]] })] });
// The collar stands at the neck and folds out into two points; from the front you look at its inner face.
const flare = (y: number, z: number) => { const s = smooth(653, 684, z), up = smooth(306, 277, y); return lerp(25, lerp(10, 37.5, up), s); };
const collar: Solid = { f: (x, y, z) => {
  const u = x0(x), d = z < 653 ? Math.abs(Math.hypot(u / 25, (653 - z) / 26) - 1) * 25 - 1.6 : (Math.abs(u - flare(y, z)) - 1.6) * 0.66, edge = 684 - Math.max(0, 281 - y) * 1.2;
  const e = Math.max(264 + Math.max(0, z - 630) * 0.3 - y, y - lerp(290, 306, smooth(650, 684, z)), (z - edge) * 0.8);
  return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0)) - 0.5;
}, b: [CX - 41, 261, 623, CX + 41, 316, 695] };
add(collar, WHITE, 'chest', { step: 1, rough: 0.6, err: 0.2, errLo: 1, decals: [
  front([132, 258, 216, 318], { min: 0.7, scale: 4, trim: 1, clip: [[[155, 266], [159, 267], [160, 282], [162, 298], [163, 310], [152, 290], [141, 277.5], [152, 279]], [[193, 266], [189, 268], [188, 282], [186, 298], [185, 310], [196, 290], [207, 277.5], [201, 276], [196, 280]]] }),
  side([622, 260, 692, 300], { min: 1.2, scale: 3, fade: 4, clip: [[[630, 266], [655, 272], [672, 280], [670, 292], [674, 300], [655, 290], [630, 282]]] })] });
pair(strand([279, 285, 291, 298, 305].map((y): [number, number, number, number] => [CX + flare(y, 684), y, Math.max(684, frontZ(torso, CX + flare(y, 684), y)), 1.3]), 3), GOLD, () => 'chest', { step: 0.8, rough: 0.35, metal: 0.35, errLo: 0.8 });
add(loft([[272, CX, 17.2, 633.5, 674.5], [284, CX, 18.5, 633, 678], [294, CX, 20, 631, 683.5], [308, CX, 21, 630, 686.5]], 2), '#2f4460', 'chest', { step: 1.4, rough: 0.85, decals: [front([148, 268, 200, 312], { min: 0.6, scale: 3, clip: [[[161, 280], [186, 280], [185, 298], [180, 306], [177, 306], [173, 299], [169, 306], [166, 306], [162, 298]]] })] });

const star = (cx: number, cy: number, up: number, down: number, w: number, waist: number): Pts => [[cx, cy - up], [cx + waist, cy - waist], [cx + w, cy], [cx + waist, cy + waist], [cx, cy + down], [cx - waist, cy + waist], [cx - w, cy], [cx - waist, cy - waist]];
const onJacket = (p: Pts, out: number, lo: number, hi: number): Solid => both(slab(p, 'z', lo, hi, 0.6), { f: (x, y, z) => Math.abs(torso.f(x, y, z)) - out });
add(onJacket(star(CX - 1, 333, 29, 41, 26, 9), 2.8, 676, 708), GOLD, 'chest', { step: 0.9, rough: 0.35, metal: 0.3, errLo: 0.9, decals: [front([145, 300, 202, 378], { min: 0.8, scale: 4, trim: 1, clip: [star(CX - 1, 333, 29, 41, 26, 9)] })] });
add(onJacket(star(CX - 1, 333, 16, 19, 15, 4.4), 4.2, 676, 710), CYAN, 'chest', { step: 0.8, glow: 0.8, errLo: 0.8, decals: [front([155, 314, 191, 356], { min: 0.8, scale: 5, trim: 0.5, glow: 0.9, clip: [star(CX - 1, 333, 14, 17, 13, 4)] })] });
add(onJacket(star(CX + 1, 333, 24, 32, 27, 7.5), 1, 600, 632), TEAL, 'chest', { step: 0.9, rough: 0.5, errLo: 0.9 });
add(onJacket(star(CX + 1, 333, 16, 20, 17, 5), 1.7, 600, 632), '#f4fbff', 'chest', { step: 0.8, glow: 0.35, errLo: 0.9 });
const hem = loft([[405, CX, 50, 618, 697], [426, CX, 48.5, 620, 694.5]], 2);
add(cut(hem, inflate(hem, -5)), NAVY, 'chest', { step: 1.3, rough: 0.75, errLo: 1.1, decals: [front([120, 404, 226, 430], { min: 0.8, scale: 3, clip: [[[125, 411], [150, 415], [166, 416], [181, 416], [196, 415], [221, 408], [221, 419], [197, 424], [181, 427], [166, 427], [150, 424], [125, 419]]] }), back([830, 402, 934, 430], { min: 0.8, scale: 3, clip: [[[852, 402], [928, 404], [928, 416], [852, 414]]] })] });
// Harness: shoulder strap with a buckle, and a belt under the bust.
const backZ = (x: number, y: number) => { let z = torso.b[2] - 2; for (let i = 0; i < 80; i++) { const d = torso.f(x, y, z); if (d < 0.05) break; z += Math.max(0.05, d * 0.7); } return z; };
type Q = [number, number, number, number];
const strapPath = strand([[CX + 32, 281, 652, 6.4], ...([[34, 288, 6.4], [35, 298, 6.4], [37, 310, 6.2], [40, 322, 5.6], [42.5, 334, 5.2], [43.5, 344, 5]] as const).map(([x, y, r]): Q => [CX + x, y, frontZ(torso, CX + x, y), r]), [CX + 44, 356, 672, 5]], 4);
pair(band(torso, 2.4, strapPath.f), STRAP, () => 'chest', { step: 1.1, rough: 0.6, errLo: 1 });
pair(band(torso, 2.2, (x, y, z) => Math.max(Math.abs(y - 343 - (x0(x) - 14) * 0.55) * 0.88 - 6, 13 - x0(x), 643 - z)), STRAP, () => 'chest', { step: 1.1, rough: 0.6, errLo: 1 });
const bz = frontZ(torso, CX + 38, 314) + 2.6;
pair(turnY(cut(rbox([CX + 38, 314, bz - 1.6], [7.2, 6.6, 4], 1.4), rbox([CX + 38, 314, bz], [4.8, 4.2, 12], 1)), CX + 38, bz, 0.5), GOLD, () => 'chest', { step: 0.9, rough: 0.35, metal: 0.4 });
pair(both(band(torso, 3.4, (x, y) => Math.max(Math.abs(x0(x) - 27 + (y - 350) * 0.35) - 1.8, Math.abs(y - 350) - 7.5)), { f: (_x, _y, z) => 660 - z }), GOLD, () => 'chest', { step: 0.8, rough: 0.35, metal: 0.4, far: false });

// Over her right shoulder the strap has a pad and runs down the back to the armpit; the cape covers the other side.
const strapBack = strand([[CX - 32, 281, 648, 6.4], ...([[34, 288, 6.4], [35, 300, 6], [38, 316, 5.4], [41, 332, 5], [42.5, 344, 5]] as const).map(([x, y, r]): Q => [CX - x, y, backZ(CX - x, y), r]), [CX - 45, 356, 644, 5]], 4);
add(band(torso, 2.4, strapBack.f), STRAP, 'chest', { step: 1.1, rough: 0.6, errLo: 1 });
add(band(torso, 4.4, (x, y, z) => Math.max(Math.abs(x - 139) - 8.5, y - 304, 284 - y, z - 640)), STRAP, 'chest', { step: 1.1, rough: 0.6, errLo: 1 });

// ---------------------------------------------------------------- arms (built first here because the cape's fold wraps the left one)
const sleeve = bump(loft([[291, CX + 46, 9, 627, 651], [304, CX + 53, 14.5, 620, 657], [322, CX + 57.5, 16.5, 619, 656], [345, CX + 62, 16.5, 619, 652], [365, CX + 66, 16.5, 618, 648], [382, CX + 70, 16, 619, 648], [402, CX + 76.5, 15.5, 622, 655], [422, CX + 82, 14, 631, 661]], 4), (x, y, z) => 0.6 * Math.sin(y * 0.28 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * smooth(345, 372, y));
const backSleeve: Pts = [[926, 328], [934, 322], [942, 340], [953, 352], [958, 361], [940, 363], [938, 384], [950, 398], [963, 392], [967, 382], [971, 394], [976, 416], [972, 425], [957, 427], [949, 414], [939, 390], [927, 352]];
pair(sleeve, WHITE, armW, { step: 1.4, rough: 0.65, err: 0.28, decals: [
  front([68, 284, 130, 428], { min: 1.7, clip: [[[108, 340], [118, 331], [124, 320], [126, 352], [118, 376], [109, 383], [98, 389], [93, 402], [89, 419], [77, 419], [78, 412], [86, 392], [100, 380], [103, 356]]] }),
  front([218, 284, 278, 428], { min: 1.7, clip: [[[224, 336], [236, 348], [243, 356], [246, 370], [256, 386], [266, 405], [268, 418], [243, 419], [236, 398], [230, 378], [224, 352]]] }),
  back([920, 284, 986, 428], { min: 1.7, clip: [backSleeve] }), back([778, 284, 844, 428], { min: 1.7, mirror: true, clip: [backSleeve] }),
  side([612, 284, 668, 430], { clip: [[[624, 340], [650, 334], [650, 350], [646, 370], [649, 385], [654, 402], [658, 418], [642, 427], [632, 415], [625, 400], [630, 385], [628, 370], [621, 360]]] })] });
// Shoulder pads: rounded on the outside, open under the arm. The star comes from the side view only.
const padEdge = (x: number, z: number) => 334 - Math.max(0, Math.abs(z - 636) - 7) * 1.25 - Math.max(0, CX + 60 - x) * 0.55;
const padShape = (out: number, low: number): Solid => both(cut(inflate(sleeve, out), inflate(sleeve, out - 4)), { f: (x, y, z) => Math.max(y - padEdge(x, z) - low, CX + 41 - x) }, 1.6);
pair(padShape(5, 0), PAD, (s) => () => ['chest', `arm${s}`, 0.6], { step: 1.1, rough: 0.45, metal: 0.1, errLo: 1.1, decals: [
  side([612, 280, 664, 340], { min: 1.1, scale: 4, glow: 0.2, clip: [[[620, 300], [631, 291], [645, 290], [654, 296], [658, 308], [652, 318], [645, 326], [639, 331], [627, 331], [622, 318]]] }),
  front([100, 282, 136, 336], { min: 0.6, scale: 3, clip: [[[120, 295], [130, 291], [130, 303], [122, 309]]] }), front([212, 282, 248, 336], { min: 0.6, scale: 3, mirror: true, clip: [[[120, 295], [130, 291], [130, 303], [122, 309]]] })] });
pair(both(padShape(4.2, 3.6), { f: (x, y, z) => Math.max(padEdge(x, z) - 2 - y, Math.abs(z - 636) - 16, CX + 52 - x) }), GOLD, (s) => () => ['chest', `arm${s}`, 0.6], { step: 0.9, rough: 0.35, metal: 0.35, errLo: 0.9 });
const elbow: Pts = [[942, 367], [953, 364], [959, 372], [961, 386], [954, 394], [946, 391], [942, 382]];
pair(band(sleeve, 2.4, (x, y, z) => Math.max(Math.max(Math.abs(x - CX - 69) * 0.87 + Math.abs(y - 380) * 0.4, Math.abs(y - 380) * 0.72) - 11, z - 632)), PAD, armW, { step: 1, rough: 0.5, errLo: 1, decals: [back([934, 358, 972, 400], { min: 0.5, scale: 3, clip: [elbow] }), back([792, 358, 830, 400], { min: 0.5, scale: 3, mirror: true, clip: [elbow] })] });
const cuffS = loft([[420, CX + 83, 15.4, 636, 665], [437, CX + 85.5, 13, 642, 669]], 3);
pair(cuffS, NAVY, (s) => `fore${s}`, { step: 1.2, rough: 0.7 });
pair(band(cuffS, 1, (x, y, z) => Math.max(Math.abs(z - 656) - 6, Math.abs(y - 429.5 + (z - 656) * 0.2) - 3.6, CX + 84 - x)), GOLD, (s) => `fore${s}`, { step: 0.9, rough: 0.5, far: false });
// Relaxed hand: back of the glove outward, fingers loosely bent forward and in.
const hx = CX + 87, fore = (s: 'L' | 'R') => `fore${s}` as const;
pair(blend(4, loft([[434, hx - 1, 9.4, 643, 667], [447, hx, 9.8, 644, 673], [460, hx - 0.5, 9.2, 647, 677], [468, hx - 1.5, 7.4, 650, 677]], 3), cap([hx - 7, 445, 668], [hx - 10, 456, 675], 4.6, 4.2)), LEATHER, fore, { step: 1, rough: 0.75, err: 0.2, decals: [
  side([640, 432, 682, 476], { min: 0.9, scale: 4, clip: [[[648, 441], [664, 438], [673, 446], [676, 460], [669, 467], [660, 470], [649, 463], [645, 450]]] })] });
for (const [k, dz] of [-10.5, -3.4, 3.8, 10.5].entries()) {
  const z = 663.5 + dz, r = k === 0 ? 3.2 : 3.6, l = [0, 1.5, 2, 1][k];
  pair(both(cap([hx + 1, 463, z], [hx + 0.4, 474, z + 1], r + 1), { f: (_x, y) => y - 473 - l * 0.4 }, 0.8), LEATHER, fore, { step: 0.9, rough: 0.75, far: k !== 0 });
  pair(strand([[hx + 0.4, 469, z + 1, r], [hx - 1.6, 477 + l, z + 2.4, r + 0.1], [hx - 5.6, 483 + l, z + 3.2, r - 0.3], [hx - 8.6, 485.5 + l, z + 3.4, r - 0.7]], 3), SKIN, fore, { step: 0.9, rough: 0.62 });
}
pair(both(cap([hx - 8, 448, 670], [hx - 10.4, 459, 676], 4.9), { f: (_x, y) => y - 458.5 }, 0.8), LEATHER, fore, { step: 0.9, rough: 0.75 });
pair(strand([[hx - 9.5, 455, 675, 3.7], [hx - 11.5, 464, 678, 3.5], [hx - 11.5, 472, 678, 2.9]], 3), SKIN, fore, { step: 0.9, rough: 0.62 });

// ---------------------------------------------------------------- half cape on the hero's left shoulder: soft cloth that fans out from the clasp
const at = (list: Pts, v: number) => { let i = 0; while (i < list.length - 2 && v > list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]]; return lerp(a[1], b[1], smooth(a[0], b[0], v)); };
const outer: Pts = [[312, 236], [345, 256], [378, 277], [405, 296], [428, 307], [470, 309]], bottom: Pts = [[196, 461], [213, 460], [231, 454], [249, 446], [262, 436], [275, 431], [285, 442], [296, 461], [309, 434]];
const capeZ = (x: number, y: number) => {
  const t = smooth(300, 440, y), u = (x - lerp(196, 212, t)) / (at(outer, y) - lerp(196, 212, t));
  return lerp(612, 594, t) - lerp(1, 9, t) * Math.sin(u * Math.PI) + lerp(0.5, 5.5, t) * Math.sin(u * 15 - 0.6) + lerp(0, 20, t) * smooth(0.72, 1, u);
};
const cape: Solid = { f: (x, y, z) => {
  const q = capeZ(x, y), gx = capeZ(x + 1, y) - q, gy = capeZ(x, y + 1) - q, d = (Math.abs(z - q) - 1.9) / Math.hypot(1, gx, gy);
  const e = Math.max(304 + Math.max(0, x - 211) * 0.8 - y, y - at(bottom, x), lerp(196, 212, smooth(300, 440, y)) - x, x - at(outer, y)) * 0.8;
  return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0)) - 0.6;
}, b: [192, 300, 574, 312, 465, 624] };
const cowl = bump(loft([[279.5, 208, 9, 638, 668], [286, 216, 19, 622, 680], [294, 220, 21.5, 613, 688], [301, 218, 19, 612, 691], [307, 211, 11, 614, 692]], 4), (x, y, z) => 0.7 * Math.sin((y - 280) * 0.5 - (x - 205) * 0.22 + z * 0.03) * smooth(208, 220, x));
const capeBack: Pts = [[845, 322], [830, 335], [802, 352], [782, 378], [764, 402], [752, 424], [776, 423], [800, 432], [822, 449], [841, 455], [850, 402], [856, 370], [858, 346], [851, 336]];
add(blend(4, cape, cowl), WHITE, 'back', { step: 1.2, rough: 0.7, err: 0.22, errLo: 1.5, decals: [
  back([744, 276, 872, 464], { min: 0.4, scale: 3, clip: [capeBack, [[835, 289], [837, 299], [826, 295], [822, 292]]] }),
  front([196, 276, 242, 312], { min: 0.8, scale: 3, hide: [[[202, 292], [209, 289], [216, 294], [216, 302], [209, 306], [202, 301]]], clip: [[[204, 285], [214, 286], [234, 293], [222, 301], [208, 304], [202, 298]]] }),
  front([196, 312, 312, 464], { min: 0.4, scale: 2, clip: [[[219, 372], [222, 384], [228, 402], [235, 422], [240, 438], [230, 443], [224, 420], [218, 396]], [[271, 386], [283, 398], [296, 416], [303, 432], [296, 452], [291, 428], [277, 432], [272, 410]]] }),
  side([612, 276, 692, 312], { clip: [[[634, 270], [660, 276], [664, 288], [650, 284], [634, 282]]] })] });
// The cape's upper fold crosses the arm just under the pad.
const swathLine: F = (x, y) => y - 327 - (x - 236) * 0.98;
add(bump(band(blend(6, sleeve, both(torso, { f: (x) => 200 - x })), 6.4, (x, y, z) => Math.max(Math.abs(swathLine(x, y, z)) * 0.72 - 7.5, 217 - x), 4), (x, y) => 0.8 * Math.sin(swathLine(x, y, 0) * 0.75), 2), WHITE, (x, y, z) => { const [a, b, w] = armW('L')(x, y, z); return [a, b, w * 0.8]; }, { step: 1.1, rough: 0.7, errLo: 1.2, decals: [
  front([212, 300, 264, 366], { min: 0.8, scale: 3, clip: [[[222, 311], [234, 324], [246, 331], [252, 346], [238, 338], [226, 326]]] }), back([792, 300, 846, 366], { min: 0.8, scale: 3, clip: [[[842, 318], [832, 322], [808, 332], [803, 344], [822, 338], [838, 328]]] })] });
for (const [y, z] of [[298, frontZ(cowl, 209, 298) + 0.6], [306, 614]]) add(ell([209, y, z], [5.6, 5.4, 2.8]), GOLD, 'back', { step: 0.8, rough: 0.35, metal: 0.4 });

// ---------------------------------------------------------------- trousers
const leg = loft([[450, CX + 26, 27, 621, 689], [470, CX + 31, 27.5, 624, 687], [495, CX + 35, 25, 627, 683], [520, CX + 38, 21.5, 629, 679], [540, CX + 40, 20, 628, 676], [560, CX + 43, 19.5, 625, 669], [582, CX + 45.5, 21.5, 616, 663], [600, CX + 49, 20.5, 617, 660], [610, CX + 50, 20.5, 616, 659], [619, CX + 50.5, 17.5, 619, 656], [630, CX + 51, 15, 620, 654]], 5);
const seat = loft([[420, CX, 44, 621, 692], [438, CX, 50, 618, 692], [456, CX, 53, 620, 690], [470, CX, 50, 624, 686], [480, CX, 38, 634, 676]], 5);
const legs = blend(7, seat, leg, { f: (x, y, z) => leg.f(2 * CX - x, y, z), b: [2 * CX - leg.b[3], leg.b[1], leg.b[2], 2 * CX - leg.b[0], leg.b[4], leg.b[5]] });
const gunHide: Pts = [[666, 430], [690, 430], [760, 600], [735, 606], [700, 550], [690, 514], [676, 518], [662, 494], [672, 480], [644, 470], [640, 440]];
const knee: Pts = [[204, 548], [208, 533], [213, 529.5], [230, 530], [234, 545], [232.5, 556], [226, 573], [215, 573], [206, 560]], flip = (p: Pts): Pts => p.map(([x, y]) => [2 * CX - 1 - x, y]);
const wider = (p: Pts, k = 1.12): Pts => p.map(([x, y]) => [219 + (x - 219) * k, 552 + (y - 552) * k]);
add(legs, PANTS, pantsW, { step: 1.6, rough: 0.88, err: 0.34, errLo: 2, decals: [
  front([100, 420, 250, 624], { min: 1.2, hide: [wider(knee), flip(wider(knee))], clip: [
    [[166, 430], [221, 424], [229, 450], [229, 460], [222, 464], [223, 510], [233, 516], [232, 545], [236, 566], [241, 582], [241, 596], [244, 609], [238, 618], [208, 620], [204, 612], [205, 602], [198, 590], [198, 548], [191, 534], [190, 520], [176, 466], [170, 466], [166, 478]],
    [[166, 430], [150, 432], [126, 456], [118, 463], [118, 476], [166, 484], [171, 464]], [[163, 502], [118, 497], [118, 512], [115, 520], [115, 545], [112, 566], [108, 582], [110, 598], [106, 609], [111, 619], [140, 620], [145, 612], [145, 600], [150, 588], [150, 556], [157, 534], [157, 520]]] }),
  back([806, 418, 956, 624], { min: 1.2, clip: [[[853, 418], [900, 418], [932, 458], [930, 476], [893, 486], [886, 466], [878, 466], [874, 490], [866, 520], [862, 545], [857, 560], [855, 588], [852, 612], [848, 620], [815, 620], [812, 612], [816, 598], [816, 580], [822, 555], [823, 516], [830, 510], [831, 465], [846, 460]], [[893, 502], [932, 498], [935, 516], [940, 548], [947, 580], [947, 598], [950, 612], [946, 620], [912, 620], [909, 612], [908, 600], [904, 580], [902, 550], [898, 535]]] }),
  side([610, 424, 696, 624], { inner: true, min: 0.5, hide: [gunHide], clip: [[[624, 470], [632, 466], [632, 516], [664, 516], [672, 519], [668, 526], [652, 534], [647, 556], [646, 574], [650, 586], [649, 600], [650, 612], [650, 621], [623, 622], [618, 611], [618, 588], [628, 562], [630, 520]]] })] });
const pocket: Pts = [[107, 465], [115, 463], [117, 480], [116, 510], [108, 508], [105, 490]];
pair(union(rbox([CX + 58, 489, 648], [5.5, 24, 15.5], 3), rbox([CX + 59.5, 472, 648], [6, 10, 16.5], 3)), PANTS, (s) => `thigh${s}`, { step: 1.2, rough: 0.85, errLo: 1.5, decals: [
  side([628, 458, 668, 516], { min: 0.6, clip: [[[636, 474], [646, 474], [661, 485], [662, 511], [636, 511]]] }), front([100, 458, 126, 516], { min: 1.2, clip: [pocket] }), front([222, 458, 248, 516], { min: 1.2, mirror: true, clip: [pocket] })] });
// Only her right leg wears the straps: one from the belt to the pocket, one around the thigh.
const beltStrap: F = (x, y) => Math.max(Math.abs((y - 443) + (x - 132) * 0.92) * 0.74 - 6, x - 150, 424 - y, 112 - x);
add(band(legs, 2, beltStrap), NAVY_DK, pantsW, { step: 1.1, rough: 0.65, errLo: 1, decals: [front([108, 422, 152, 466], { min: 0.8, scale: 3, clip: [[[118, 446], [130, 436], [138, 446], [122, 456]]] })] });
add(band(legs, 2.2, (x, y) => Math.max(Math.abs(y - 489 - (x - 137) * 0.09) - 8.5, x - 168)), NAVY_DK, legW('R'), { step: 1.2, rough: 0.65, errLo: 1, decals: [front([110, 474, 170, 508], { min: 0.8, scale: 3, clip: [[[118, 480], [128, 482], [128, 496], [118, 494]], [[139, 484], [160, 488], [158, 499], [139, 497]]] })] });
const bkz = frontZ(legs, 133.5, 489.5) + 2.4;
add(cut(rbox([133.5, 489.5, bkz], [5, 8, 2], 1), rbox([131.5, 489.5, bkz], [3.4, 5.6, 9], 0.8)), GOLD, legW('R'), { step: 0.8, rough: 0.35, metal: 0.4, far: false });
add(strand([[134, 428, frontZ(legs, 134, 428) + 2, 1.5], [132, 432, frontZ(legs, 132, 432) + 2.4, 1.5], [138, 440, frontZ(legs, 138, 440) + 2.6, 1.5], [142, 437, frontZ(legs, 142, 437) + 2, 1.5]], 3), GOLD, pantsW, { step: 0.8, rough: 0.35, metal: 0.4, far: false });
// Knee pads sit proud of the trousers: the outline is the drawn one and the back is open.
pair(both(slab(knee, 'z', 646, 700, 1), { f: (x, y, z) => Math.max(leg.f(x, y, z) - 5, -leg.f(x, y, z) - 1) }, 2), '#34475f', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.45, metal: 0.1, errLo: 1, decals: [front([110, 526, 148, 578], { min: 0.4, scale: 4, trim: 1.2, clip: [flip(knee)] }), front([200, 526, 238, 578], { min: 0.4, scale: 4, trim: 1.2, clip: [knee] })] });

// ---------------------------------------------------------------- boots, turned out as drawn
const FX = CX + 51.5, toe = (s: Solid) => turnY(s, FX, 637, 0.3);
const plan = (g: number): F => (x, _y, z) => { const t = smooth(627, 683, z), c = Math.max(636, Math.min(677, z)); return Math.hypot((x - FX - t) * (19 / lerp(16, 20.5, t)), z - c) - 19 - g; };
const bootF: Pts = [[209, 629], [221, 627], [240, 625], [245, 625], [245, 648], [251, 666], [260, 680], [263, 692], [261, 701], [212, 701], [212, 655]];
const bootGuide = toe(loft([[590, FX, 17, 617, 670], [730, FX, 17, 617, 670]], 1));
const bootArt = [
  front([78, 614, 144, 704], { scale: 3, clip: [swap(bootF)] }), front([204, 614, 270, 704], { scale: 3, clip: [bootF] }),
  back([790, 616, 856, 704], { scale: 3, clip: [[[790, 627], [856, 627], [856, 704], [790, 704]]] }), back([908, 616, 974, 704], { scale: 3, clip: [[[908, 627], [974, 627], [974, 704], [908, 704]]] }),
  side([608, 616, 702, 704], { inner: true, scale: 3, clip: [[[619, 629], [644, 630], [654, 627], [655, 648], [668, 662], [682, 673], [693, 680], [696, 692], [692, 700], [617, 694], [617, 680], [620, 660]]] })];
const boot = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.2, rough: 0.55, err: 0.22, errLo: 1.3, decals: bootArt, guide: bootGuide, ...o });
boot(both(blend(7, loft([[619, FX, 17.5, 617, 656], [643, FX, 16.8, 618, 657], [661, FX, 16.4, 618, 662], [690, FX, 17, 617, 677]], 3), ell([FX + 0.5, 686, 677], [19, 15.5, 19]), ell([FX, 672, 663], [14.5, 14, 17])), { f: (_x, y) => y - 690 }), WHITE);
boot({ f: (x, y, z) => { const a = plan(0.8)(x, y, z) + 2, b = Math.abs(y - 694.5) - 6.5 + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 24, 687, 614, FX + 25, 702, 700] }, NAVY_DK, { rough: 0.8, decals: [] });
const cuff = loft([[617, FX, 19, 616, 658], [632, FX, 18.6, 616.5, 657.5]], 2);
boot(cut(cuff, { f: (x, y, z) => Math.max(Math.hypot(x - FX, z - 637) - 15, y - 628) }), WHITE);
boot(band(loft([[628, FX, 17.6, 617, 657], [658, FX, 17, 617, 658]], 1), 1.6, (_x, y) => Math.abs(y - 641.5) - 5), NAVY);

// ---------------------------------------------------------------- weapon: outlines from the WEAPON panel, painted with the panel itself
const W = makeWeaponHelper(CX, SOLE, AZ, 1105, 484, 0.95), gs = 0.95;
const panel: Decal = { view: 'side', rect: [W.gz(1044), W.gy(420), W.gz(1298), W.gy(509)], scale: 3.6, min: 0.5,
  svg: `<image href="data:image/jpeg;base64,${readFileSync('assets/sheets/ced-f.jpg').toString('base64')}" x="${W.gz(0)}" y="${W.gy(0)}" width="${1344 * gs}" height="${756 * gs}" preserveAspectRatio="none"/>` };
const tube = (u0: number, u1: number, v: number, r0: number, r1 = r0): Solid => { const z0 = W.gz(u0), z1 = W.gz(u1), cy = W.gy(v), r = Math.max(r0, r1); return { f: (x, y, z) => { const a = Math.hypot(x - CX, y - cy) - lerp(r0, r1, Math.max(0, Math.min(1, (z - z0) / (z1 - z0)))) + 0.8, b = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + 0.8; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 0.8; }, b: [CX - r, cy - r, z0, CX + r, cy + r, z1] }; };
const crystal = (u0: number, u1: number, u2: number, v: number, r0: number, r1: number): Solid => { const [z0, z1, z2] = [u0, u1, u2].map(W.gz), cy = W.gy(v); return { f: (x, y, z) => { const a = Math.abs(x - CX), b = Math.abs(y - cy), r = z < z1 ? lerp(r0, r1, Math.max(0, (z - z0) / (z1 - z0))) : lerp(r1, 0.3, Math.min(1, (z - z1) / (z2 - z1))); return Math.max((Math.max(a, b, (a + b) * 0.76) - r) * 0.82, z0 - z, z - z2); }, b: [CX - r1 - 1, cy - r1 - 1, z0, CX + r1 + 1, cy + r1 + 1, z2] }; };
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1048.5, 461], [1057, 460], [1058, 493], [1051, 494]], 6, 1.5), GUN_DK],
  [union(W.plate([[1056, 459], [1062, 459], [1061, 492], [1056, 492]], 4.4), W.plate([[1072, 466], [1086, 466], [1073, 487], [1061, 488]], 3.6), W.plate([[1057, 486], [1072, 486], [1098, 498.5], [1094, 500], [1070, 491], [1057, 492]], 4), W.plate([[1082, 462], [1104, 462], [1106, 472], [1081, 472]], 5)), GUN_DK],
  [W.plate([[1060, 458.5], [1087, 458.5], [1084, 467], [1062, 468]], 5.6), WHITE],
  [W.plate([[1105, 472], [1117, 472], [1112, 487], [1107, 505], [1094.5, 499.5]], 5.2, 2), GUN_DK],
  [cut(W.plate([[1113, 473], [1135, 473], [1136, 485.5], [1118, 485.5], [1113, 482]], 3), W.plate([[1121, 476], [1129, 476], [1129, 482.5], [1121, 482.5]], 9)), STEEL],
  [W.plate([[1131, 472], [1152, 470], [1160, 480], [1159, 493], [1137, 500.5], [1133, 486]], 5), STEEL],
  [W.plate([[1099, 464], [1110, 456], [1120, 449], [1174, 448], [1179.5, 455], [1179, 464], [1166, 467], [1160, 476], [1130, 473.5], [1106, 472.5]], 8, 2), WHITE],
  [W.plate([[1164, 466], [1203, 466], [1208, 474.5], [1172, 476.5], [1162, 478], [1151, 474]], 6.8, 2), STEEL],
  [union(W.plate([[1130, 445], [1155, 445], [1158, 450], [1126, 450]], 5), W.plate([[1137, 438], [1149, 438], [1149, 446], [1137, 446]], 3)), GUN_DK],
  [union(tube(1117.5, 1131, 434.5, 6.6, 5.6), tube(1128, 1156, 434.5, 5, 5), tube(1137.5, 1148, 434.5, 6.4), rbox([CX, W.gy(427.5), W.gz(1143)], [4, 4.4, 4], 1)), STEEL],
  [tube(1154, 1172, 434, 4.8, 7.2), STEEL],
  [tube(1170, 1173, 434, 6.2), CYAN, { glow: 0.9 }],
  [tube(1175, 1261, 459.5, 10.4), NAVY],
  [W.plate([[1181, 457.5], [1256, 457.5], [1256, 462], [1181, 462]], 10.4, 0.6), CYAN, { glow: 0.9, decals: [] }],
  [W.plate([[1131, 452], [1153, 452], [1151, 457], [1134, 457]], 8.6, 0.6), CYAN, { glow: 0.9, decals: [] }],
  [union(tube(1258, 1267, 459.5, 11.6), W.plate([[1248, 447], [1257, 446], [1260, 442], [1265, 442], [1265, 450], [1248, 450]], 3)), STEEL],
  [crystal(1266, 1281, 1295, 459, 5.6, 7.2), CYAN, { glow: 0.85, decals: [] }],
  [crystal(1267, 1281, 1293, 459, 3.6, 7.5), CYAN_LT, { glow: 1, decals: [], far: false }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.05, rough: 0.45, metal: 0.1, err: 0.24, errLo: 1.6, decals: [panel], ...o });

export default { name: 'ced-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
