import { readFileSync } from 'node:fs';
import { band, blend, both, bump, cap, cut, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, turnY, union, type F, type Ring, type Solid } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { connectNeck, jawShade, makeBuilder, makeWeaponHelper, refinedEar } from './parts.ts';
import { brushes } from './sheet.ts';

// The reference for sheet-painted fighters: every width below is measured with tools/trace.py and tools/grid.py, and the surface paint comes from the sheet.
const CX = 180, BACK = 895, AZ = 671, SOLE = 703, SCALE = 0.0053;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, { front, side, back } = brushes('ced-m', CX, AZ, BACK);

const SKIN = '#d8976b', HAIR = '#3b2c25', WHITE = '#dcdde4', NAVY = '#2e4263', NAVY_DK = '#1c2740', PANTS = '#2b3446';
const GOLD = '#c39a4e', CYAN = '#5fdcff', CYAN_LT = '#e2fbff', LEATHER = '#54433a', STEEL = '#a4a9b5', GUN_DK = '#3a4254', PAD = '#3f5679', STRAP = '#2b3445';
const armW = B.armW(306, 380), legW = B.legW(474, 552), pantsW = B.pantsW(474, 552);

// ---------------------------------------------------------------- head
const skull = loft([[172, CX, 18, 652, 690], [190, CX, 26.5, 640, 703], [206, CX, 28, 638, 706], [222, CX, 28, 640, 708], [234, CX, 27.5, 643, 705.5], [246, CX, 25.5, 652, 705], [255, CX, 20.5, 662, 704], [262, CX, 14, 672, 703], [268, CX, 7, 682, 699]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 14.5, 228, 712], [9, 6, 6]), 5), ell([CX + 14.5, 228, 712], [9, 6, 6]), 5),
  cap([CX, 228, 703.5], [CX, 239, 707.5], 2, 3), ell([CX, 241.5, 707.5], [5, 3.6, 5]), ell([CX, 251, 703], [9, 3, 4]), ell([CX, 263, 698], [7, 4.5, 5.5]));
const faceArt = [
  // Generous around the brows, narrow below the eyes: the drawn cheek shadow and outline must stay out, or they show as a line in 3/4 view.
  front([150, 198, 210, 271], { hd: true, min: 0.5, scale: 9, trim: 1.8, fade: 2, clip: [[[167, 207], [180, 203], [201, 203], [206, 212], [207, 221], [204, 228], [203, 234], [202, 244], [196, 256], [188, 264], [180, 267], [172, 264], [164, 256], [158, 244], [156.5, 234], [155, 228], [152.5, 223], [152.5, 216], [158, 210.5], [163.5, 215]]] }),
];
const neck: Ring[] = [[246, CX, 18.5, 651, 690], [257, CX, 17, 649, 688], [268, CX, 18, 648, 689], [280, CX, 20.5, 647, 691]];
add(connectNeck(face, neck, 4.8), SKIN, (_x, y) => ['chest', 'head', smooth(276, 264, y)], { step: 1.1, rough: 0.62, err: 0.16, errLo: 1.2, decals: [...faceArt, jawShade(CX, 266, 17)] });
pair(refinedEar([CX + 30.5, 233, 661], { rx: 5.5, ry: 11.6, rz: 8.6 }), SKIN, () => 'head', { step: 0.95, rough: 0.62, err: 0.14, errLo: 1.3, decals: [side([650, 219, 674, 247], { min: 0.9, scale: 4, clip: [[[656, 226], [662, 221], [669, 225], [671, 233], [669, 243], [664, 244], [657, 237]]] })] });

// ---------------------------------------------------------------- hair: a cap that fills the drawn outline, then one clump for each drawn spike
const hairArt = [
  front([128, 156, 228, 240], { hd: true, trim: 2.6, scale: 6, clip: [[[128, 160], [224, 160], [224, 212], [214, 217], [211, 223], [208, 232], [207, 220], [205, 206], [200, 200], [168, 200], [165, 213], [161, 209], [155, 212], [152, 230], [148, 222], [145, 214], [128, 216]]] }),
  back([846, 156, 946, 262], { trim: 2.6, scale: 4, clip: [[[846, 156], [946, 156], [946, 222], [926, 222], [917, 250], [872, 250], [863, 222], [846, 222]]] }),
  side([618, 156, 724, 262], { trim: 2.6, scale: 4, clip: [[[620, 160], [722, 160], [716, 214], [709, 202], [698, 214], [694, 206], [684, 212], [677, 222], [675, 234], [671, 233], [669, 224], [662, 221], [656, 226], [656, 238], [660, 245], [651, 254], [640, 250], [620, 224]]] }),
];
const hairline: F = (x, y, z) => { const u = x0(x); return z > 682 ? y - lerp(200, 208, smooth(14, 27, u)) : y - lerp(252, 234, smooth(648, 672, z)); };
const capHair = both(loft([[169, CX, 14, 656, 694], [176, CX, 26, 645, 704], [187, CX, 33, 638, 711], [200, CX, 34.5, 636, 711.5], [214, CX, 33, 636, 708], [230, CX, 30, 640, 700], [246, CX, 23, 648, 688], [256, CX, 17, 653, 676]], 4), { f: hairline }, 3);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 212, 671], 0.55, 8, 1);
const mop = union(capHair,
  lk([188, 184, 700, 8], [180, 173, 690, 10], [174, 169, 680, 7], [170, 164, 672, 0]), lk([190, 188, 702, 8], [201, 178, 692, 9], [200, 172, 682, 6], [193, 166, 676, 0]),
  lk([180, 184, 698, 9], [163, 176, 684, 11], [155, 174, 668, 7], [149, 170, 652, 0]), lk([172, 188, 700, 9], [154, 184, 686, 11], [146, 186, 668, 7], [136, 184, 652, 0]),
  lk([168, 192, 702, 9], [152, 194, 690, 11], [144, 199, 676, 7], [132, 201, 664, 0]), lk([160, 198, 698, 7], [150, 205, 682, 8], [145, 209, 670, 6], [137, 213, 660, 0]),
  lk([190, 190, 703, 8], [207, 190, 690, 10], [214, 193, 676, 7], [221, 194, 664, 0]), lk([194, 196, 702, 7], [209, 199, 688, 8], [214, 204, 676, 6], [220, 210, 668, 0]),
  lk([186, 190, 706, 8], [172, 194, 711, 8], [165, 204, 710, 5.5], [164, 215, 706, 0]), lk([188, 190, 706, 7], [198, 194, 711, 7], [204, 201, 710, 5], [207, 212, 706, 0]), lk([180, 188, 706, 8], [186, 194, 713, 7], [194, 200, 713, 4], [198, 205, 711, 0]),
  lk([180, 180, 664, 11], [178, 182, 646, 11], [176, 187, 636, 7], [172, 190, 627, 0]), lk([190, 188, 656, 10], [194, 196, 642, 10], [196, 204, 634, 6], [198, 210, 626, 0]), lk([168, 188, 656, 10], [164, 198, 641, 10], [162, 206, 634, 6], [160, 213, 626, 0]), lk([180, 194, 648, 10], [181, 205, 637, 9], [182, 214, 633, 5], [183, 222, 631, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.55, err: 0.24, errLo: 1.6, decals: hairArt, guide: capHair });

// ---------------------------------------------------------------- jacket
type Pts = [number, number][];
type Q = [number, number, number, number];
const swap = (p: Pts): Pts => p.map(([x, y]) => [2 * CX - x, y]); // the same outline on the other side of the body
const torso = loft([[275, CX, 22, 640, 676], [283, CX, 42, 634, 689], [292, CX, 53, 629, 696], [312, CX, 55, 627, 703], [340, CX, 52, 627, 709], [370, CX, 49, 628, 710], [400, CX, 52, 629, 711], [414, CX, 53, 630, 711], [434, CX, 51, 632, 708]], 4);
// The harness is raised below, so its drawing is hidden here; otherwise it shows twice from the side.
const strapR: Pts = [[128, 272], [149, 278], [147, 304], [145, 322], [138, 334], [134, 354], [122, 354], [122, 300]], beltR: Pts = [[120, 358], [152, 339], [164, 342], [164, 351], [134, 373], [120, 376]];
const harness = [strapR, beltR, swap(strapR), swap(beltR)];
const shirt: Pts = [[163, 274], [197, 274], [197, 288], [188, 312], [184, 310], [180, 298], [176, 310], [172, 312], [163, 288]];
add(torso, WHITE, 'chest', { step: 1.4, rough: 0.6, err: 0.26, decals: [
  front([154, 268, 206, 292], { min: 0.3, scale: 3, clip: [shirt] }), front([167, 291, 193, 312], { min: 0.3, scale: 3, clip: [shirt] }), // the shirt in the neck opening, without a soft edge
  front([122, 268, 238, 436], { min: 0.6, scale: 3, fade: 5, hide: harness, clip: [[[150, 284], [210, 284], [214, 300], [226, 306], [230, 340], [229, 380], [233, 402], [233, 436], [128, 436], [128, 402], [132, 380], [131, 340], [130, 300]]] }),
  back([838, 268, 952, 432], { min: 0.6, scale: 3, clip: [[[872, 272], [924, 272], [930, 298], [946, 303], [954, 310], [946, 330], [941, 366], [940, 384], [945, 402], [945, 432], [863, 432], [868, 380], [872, 320]]] }),
] });
// The collar stands around the neck and folds out into two points; from the front you look at its inner face.
const flare = (y: number, z: number) => lerp(36, lerp(9, 44, smooth(312, 272, y)), smooth(666, 703, z));
const collar: Solid = { f: (x, y, z) => {
  const u = x0(x), d = z < 666 ? Math.abs(Math.hypot(u / 36, (666 - z) / 29) - 1) * 32 - 1.6 : (Math.abs(u - flare(y, z)) - 1.6) * 0.66;
  const e = Math.max(254 + Math.max(0, z - 642) * 0.27 - y, y - lerp(284, 308, smooth(664, 703, z)), (z - 703 + Math.max(0, 272 - y) * 1.1) * 0.8);
  return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0)) - 0.5;
}, b: [CX - 48, 251, 633, CX + 48, 312, 706] };
const lapel: Pts = [[146, 264], [152, 261], [158, 284], [167, 309], [155, 291], [140, 270]];
add(collar, WHITE, 'chest', { step: 1, rough: 0.6, err: 0.2, errLo: 1, decals: [
  front([130, 250, 230, 314], { min: 0.7, scale: 4, trim: 1.8, clip: [lapel, swap(lapel)] }),
  side([632, 250, 708, 300], { min: 1.2, scale: 3, fade: 4, clip: [[[640, 256], [666, 262], [690, 270], [690, 290], [664, 278], [641, 271]]] })] });
const collarTrim: Solid = {
  ...both(inflate(collar, 1), { f: (_x, y, z) => 700.2 - Math.max(0, 272 - y) * 1.1 - z }, 0.35),
  b: [CX - 49, 266, 695, CX + 49, 313, 708],
};
add(collarTrim, GOLD, 'chest', { step: 0.75, rough: 0.3, metal: 0.45, err: 0.14, errLo: 0.9 });
add(loft([[267, CX, 21.4, 645, 694], [284, CX, 21.6, 645, 696], [296, CX, 21.6, 644, 699.5], [310, CX, 22, 644, 702.5]], 2), NAVY, 'chest', { step: 1.4, rough: 0.85, decals: [front([154, 262, 206, 316], { min: 0.6, scale: 3, clip: [[[163, 274], [180, 276], [197, 274], [197, 290], [189, 310], [184, 308], [179, 296], [174, 308], [171, 310], [163, 290]]] })] });

// The star stands off the jacket front and back.
const star = (cx: number, cy: number, up: number, down: number, w: number, waist: number): Pts => [[cx, cy - up], [cx + waist, cy - waist], [cx + w, cy], [cx + waist, cy + waist], [cx, cy + down], [cx - waist, cy + waist], [cx - w, cy], [cx - waist, cy - waist]];
const onJacket = (p: Pts, out: number, lo: number, hi: number): Solid => both(slab(p, 'z', lo, hi, 0.8), { f: (x, y, z) => Math.abs(torso.f(x, y, z)) - out });
add(onJacket(star(CX, 335, 36, 38, 28, 10), 3, 690, 722), GOLD, 'chest', { step: 0.9, rough: 0.35, metal: 0.3, errLo: 0.9, decals: [front([150, 296, 210, 376], { min: 0.8, scale: 4 })] });
add(onJacket(star(CX, 334, 18, 22, 17, 4.8), 4.6, 690, 724), CYAN, 'chest', { step: 0.8, glow: 0.8, errLo: 0.8, decals: [front([160, 312, 200, 360], { min: 0.8, scale: 5, trim: 0.5, glow: 0.9, clip: [star(CX, 334, 15, 19, 15, 4.4)] })] });
add(onJacket(star(CX, 321, 33, 42, 26, 8), 2.8, 612, 640), GOLD, 'chest', { step: 0.9, rough: 0.35, metal: 0.3, errLo: 0.9, decals: [back([866, 286, 924, 366], { min: 0.8, scale: 4 })] });
add(onJacket(star(CX, 320, 17, 19, 16, 4.4), 4.2, 612, 640), CYAN, 'chest', { step: 0.8, glow: 0.8, errLo: 0.8, decals: [back([876, 300, 914, 342], { min: 0.8, scale: 5, trim: 0.5, glow: 0.9, clip: [star(BACK, 320, 14, 16, 13, 4)] })] });
const hem = loft([[412, CX, 54.5, 628, 713], [434, CX, 52.5, 630, 710]], 2);
add(cut(hem, inflate(hem, -5)), NAVY, 'chest', { step: 1.3, rough: 0.75, errLo: 1.1, decals: [
  front([122, 410, 238, 437], { min: 0.8, scale: 3, clip: [[[131, 415], [155, 420], [173, 421], [187, 421], [205, 420], [230, 415], [230, 427], [205, 432], [187, 434], [173, 434], [155, 432], [131, 427]]] }), back([838, 410, 952, 432], { min: 0.8, scale: 3, clip: [[[861, 410], [952, 410], [952, 432], [861, 432]]] })] });
// Harness: strands laid on the jacket's surface mark where a raised band runs.
const strapPath = strand([[CX + 38, 281, 662, 7], ...([[40, 288, 7], [41, 298, 7], [44, 310, 6.8], [47, 324, 6], [49, 336, 5.4], [50, 346, 5]] as const).map(([x, y, r]): Q => [CX + x, y, frontZ(torso, CX + x, y), r]), [CX + 51, 358, 684, 5]], 4);
pair(band(torso, 2.4, strapPath.f), STRAP, () => 'chest', { step: 1.1, rough: 0.6, errLo: 1 });
pair(band(torso, 2.2, (x, y, z) => Math.max(Math.abs(y - 343 - (x0(x) - 16) * 0.56) * 0.87 - 6.2, 16 - x0(x), 655 - z)), STRAP, () => 'chest', { step: 1.1, rough: 0.6, errLo: 1 });
pair(both(band(torso, 3.4, (x, y) => Math.max(Math.abs(x0(x) - 30 + (y - 351) * 0.35) - 1.9, Math.abs(y - 351) - 8)), { f: (_x, _y, z) => 660 - z }), GOLD, () => 'chest', { step: 0.8, rough: 0.35, metal: 0.4, far: false });
const bz = frontZ(torso, CX + 45, 314) + 2.6;
pair(turnY(cut(rbox([CX + 45, 314, bz - 1.6], [8, 7, 4], 1.4), rbox([CX + 45, 314, bz], [5.4, 4.4, 12], 1)), CX + 45, bz, 0.5), GOLD, () => 'chest', { step: 0.9, rough: 0.35, metal: 0.4 });
// Over his right shoulder the strap carries a pad.
add(band(torso, 4.6, (x, y, z) => Math.max(Math.abs(x - 140) - 8, y - (z > 660 ? 301 : 297), 277 - y, Math.abs(z - 660) - 60)), STRAP, 'chest', { step: 1.1, rough: 0.6, errLo: 1 });

// ---------------------------------------------------------------- arms
const sleeve = bump(loft([[294, CX + 54, 10, 638, 668], [306, CX + 60, 15, 633, 672], [330, CX + 65, 16, 631, 671], [346, CX + 68.5, 16.5, 628, 669], [362, CX + 72, 17.5, 628, 666], [381, CX + 80, 18.5, 627, 664], [404, CX + 86, 17, 633, 670], [427, CX + 89.5, 15, 642, 676]], 4), (x, y, z) => 0.6 * Math.sin(y * 0.28 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * smooth(350, 380, y));
const backSleeve: Pts = [[954, 326], [964, 324], [974, 344], [984, 354], [987, 363], [966, 361], [961, 384], [974, 400], [987, 395], [991, 386], [994, 402], [998, 420], [995, 430], [972, 430], [966, 414], [957, 385], [951, 356]];
pair(sleeve, WHITE, armW, { step: 1.4, rough: 0.65, err: 0.28, decals: [
  front([66, 288, 132, 430], { min: 1.7, clip: [[[108, 346], [118, 328], [124, 330], [126, 350], [121, 366], [114, 376], [104, 378], [98, 392], [96, 418], [77, 418], [80, 405], [87, 388], [97, 376], [98, 352]]] }),
  front([228, 288, 294, 430], { min: 1.7, clip: [[[254, 348], [243, 328], [237, 340], [238, 362], [244, 380], [253, 402], [256, 420], [281, 420], [278, 400], [272, 386], [262, 374], [262, 354]]] }),
  back([946, 288, 1010, 430], { min: 1.7, clip: [backSleeve] }), back([780, 288, 844, 430], { min: 1.7, mirror: true, clip: [backSleeve] }),
  side([620, 288, 684, 430], { clip: [[[634, 347], [662, 347], [664, 380], [672, 420], [672, 426], [648, 432], [640, 404], [642, 380], [634, 347]]] })] });
// Shoulder pads: rounded on the outside, open under the arm. The star comes from the side view only, or 3/4 shows two.
const padEdge = (x: number, z: number) => 334 - Math.max(0, Math.abs(z - 651) - 10) * 1.3 - Math.max(0, CX + 76 - x) * 0.8;
const padShape = (out: number, low: number): Solid => both(cut(inflate(sleeve, out), inflate(sleeve, out - 4)), { f: (x, y, z) => Math.max(y - padEdge(x, z) - low, CX + 48 - x) }, 1.6);
const padInner: Pts = [[119, 292], [131, 288], [131, 298], [121, 304]];
pair(padShape(5.4, 0), PAD, (s) => () => ['chest', `arm${s}`, 0.6], { step: 1.1, rough: 0.45, metal: 0.1, errLo: 1.1, decals: [
  side([620, 276, 684, 340], { min: 1.1, scale: 4, glow: 0.2, clip: [[[632, 300], [641, 288], [656, 287], [668, 294], [674, 306], [668, 319], [660, 331], [638, 331], [633, 318]]] }),
  front([96, 280, 134, 338], { min: 0.6, scale: 3, clip: [padInner] }), front([226, 280, 264, 338], { min: 0.6, scale: 3, mirror: true, clip: [padInner] })] });
pair(both(padShape(4.4, 9), { f: (x, y, z) => Math.max(padEdge(x, z) - 2 - y, Math.abs(z - 651) - 16, CX + 66 - x) }), GOLD, (s) => () => ['chest', `arm${s}`, 0.6], { step: 0.9, rough: 0.4, metal: 0.3, errLo: 0.9 });
const elbow: Pts = [[967, 368], [973, 364], [980, 365], [987, 376], [985, 390], [978, 396], [972, 395], [965, 383]];
pair(band(sleeve, 2.4, (x, y, z) => Math.max(Math.max(Math.abs(x - CX - 81) * 0.87 + Math.abs(y - 381) * 0.4, Math.abs(y - 381) * 0.72) - 12.5, z - 643)), PAD, armW, { step: 1, rough: 0.5, errLo: 1, decals: [back([956, 356, 996, 404], { min: 0.5, scale: 3, clip: [elbow] }), back([794, 356, 834, 404], { min: 0.5, scale: 3, mirror: true, clip: [elbow] })] });
const cuffS = loft([[423, CX + 90, 16.4, 642, 678], [440, CX + 91, 14, 648, 682]], 3);
pair(cuffS, NAVY, (s) => `fore${s}`, { step: 1.2, rough: 0.7 });
pair(band(cuffS, 1.2, (x, y, z) => { const a = Math.abs(z - 666) - 7, b = Math.abs(y - 431 + (z - 666) * 0.2) - 5; return Math.max(a, b, -Math.max(a + 2, b + 2), CX + 90 - x); }), GOLD, (s) => `fore${s}`, { step: 0.8, rough: 0.4, metal: 0.3, far: false });
// Relaxed hand: back of the glove outward, fingers loosely bent forward and in. The glove ends in clean edges at the knuckles.
const hx = CX + 91, fore = (s: 'L' | 'R') => `fore${s}` as const;
pair(blend(4, loft([[434, hx - 1, 11, 652, 680], [448, hx, 11.5, 653, 686], [462, hx - 1, 10.5, 657, 691], [469, hx - 2, 8.5, 660, 691]], 3), cap([hx - 8, 446, 682], [hx - 11, 458, 689], 5, 4.6)), LEATHER, fore, { step: 1, rough: 0.75, err: 0.2, decals: [
  side([648, 436, 700, 476], { min: 0.9, scale: 4, clip: [[[656, 446], [676, 440], [690, 452], [696, 470], [676, 476], [662, 470], [655, 456]]] })] });
for (const [k, dz] of [-12, -3.8, 4.4, 12].entries()) {
  const z = 675 + dz, r = k === 0 ? 3.7 : 4.1, l = [0, 1.5, 2, 1][k];
  pair(both(cap([hx + 1, 464, z], [hx + 0.4, 476, z + 1], r + 1), { f: (_x, y) => y - 474.5 - l * 0.4 }, 0.8), LEATHER, fore, { step: 0.9, rough: 0.75 });
  pair(strand([[hx + 0.4, 470, z + 1, r], [hx - 2, 479 + l, z + 2.4, r], [hx - 6.4, 485.5 + l, z + 3.2, r - 0.3], [hx - 9.8, 488 + l, z + 3.4, r - 0.8]], 3), SKIN, fore, { step: 0.9, rough: 0.62 });
}
pair(both(cap([hx - 9, 450, 684], [hx - 11.6, 462, 690], 5.4), { f: (_x, y) => y - 461 }, 0.8), LEATHER, fore, { step: 0.9, rough: 0.75 });
pair(strand([[hx - 11.4, 458, 689.5, 3], [hx - 13, 467, 692, 3.9], [hx - 13, 476, 692, 3.2]], 3), SKIN, fore, { step: 0.9, rough: 0.62 });

// ---------------------------------------------------------------- half cape on the hero's left shoulder: a curved sheet with folds that fan out from the clasp
const at = (list: Pts, v: number) => { let i = 0; while (i < list.length - 2 && v > list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]]; return lerp(a[1], b[1], smooth(a[0], b[0], v)); };
const outer: Pts = [[288, 254], [330, 267], [350, 275], [385, 293], [410, 308], [435, 317], [475, 318]], bottom: Pts = [[204, 462], [218, 461], [232, 457], [246, 449], [262, 437], [276, 434], [290, 438], [305, 461], [318, 438]];
const capeZ = (x: number, y: number) => {
  const t = smooth(300, 445, y), a = lerp(205, 217, t), u = (x - a) / (at(outer, y) - a);
  return lerp(618, 603, t) - lerp(1, 10, t) * Math.sin(u * Math.PI) + lerp(0.6, 6, t) * Math.sin(u * 15 - 0.6) + lerp(0, 20, t) * smooth(0.72, 1, u) - 4 * Math.exp(-(((y - 314 - (x - 225) * 0.45) / 7) ** 2));
};
const cape: Solid = { f: (x, y, z) => {
  const q = capeZ(x, y), gx = capeZ(x + 1, y) - q, gy = capeZ(x, y + 1) - q, d = (Math.abs(z - q) - 1.9) / Math.hypot(1, gx, gy);
  const e = Math.max(288 - y, y - at(bottom, x), lerp(205, 217, smooth(300, 445, y)) - x, x - at(outer, y)) * 0.8;
  return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0)) - 0.6;
}, b: [200, 284, 576, 321, 466, 632] };
const cowl = bump(loft([[269, 215, 9, 648, 680], [277, 226, 21, 631, 694], [287, 231, 28, 618, 702], [296, 230, 27, 615, 706], [304, 220, 15, 615, 707]], 4), (x, y, z) => 0.9 * Math.sin((y - 270) * 0.45 - (x - 213) * 0.2 + z * 0.03) * smooth(218, 230, x));
add(blend(4, cape, cowl), WHITE, 'back', { step: 1.3, rough: 0.7, err: 0.24, errLo: 1.5, decals: [
  back([752, 262, 876, 466], { min: 0.4, scale: 3, hide: [[[854, 296], [862, 292], [870, 296], [870, 306], [862, 309], [854, 306]]], clip: [[[862, 336], [846, 338], [812, 344], [798, 362], [780, 390], [766, 414], [760, 427], [780, 427], [792, 427], [800, 430], [822, 440], [852, 456], [857, 400], [861, 350]], [[858, 278], [868, 304], [852, 304], [826, 291], [823, 287], [846, 280]]] }),
  front([200, 266, 264, 312], { min: 0.8, scale: 3, hide: [[[211, 291], [219, 287], [227, 291], [227, 299], [219, 302], [211, 299]]], clip: [[[214, 275], [231, 281], [252, 287], [257, 294], [236, 295], [222, 302], [211, 299]]] }),
  front([200, 312, 322, 464], { min: 0.4, scale: 2, clip: [[[232, 366], [238, 380], [244, 400], [250, 424], [254, 438], [236, 447], [234, 410], [231, 385]], [[288, 394], [300, 405], [312, 426], [314, 440], [307, 454], [303, 432], [288, 429], [285, 410]]] }),
  side([612, 262, 712, 300], { clip: [[[642, 258], [684, 268], [680, 278], [660, 276], [643, 270]]] })] });
for (const [y, z] of [[294, frontZ(cowl, 219, 294) + 0.6], [301, 613.5]]) add(ell([y === 294 ? 219 : 213, y, z], [6, 6, 3]), STEEL, 'back', { step: 0.8, rough: 0.35, metal: 0.5 });

// ---------------------------------------------------------------- trousers
const leg = loft([[456, CX + 28, 27, 636, 704], [478, CX + 33, 30, 637, 701], [502, CX + 38, 29.5, 639, 697], [538, CX + 40, 24.5, 640, 694], [562, CX + 44, 21.8, 636, 688], [586, CX + 47, 24, 628, 682], [606, CX + 50, 22.5, 627, 677], [618, CX + 52, 20, 630, 675], [630, CX + 52, 17, 632, 672]], 5);
const seat = loft([[428, CX, 49, 634, 706], [446, CX, 53, 632, 706], [464, CX, 58, 634, 704], [480, CX, 54, 638, 700], [490, CX, 40, 648, 690]], 5);
const legs = blend(7, seat, leg, { f: (x, y, z) => leg.f(2 * CX - x, y, z), b: [2 * CX - leg.b[3], leg.b[1], leg.b[2], 2 * CX - leg.b[0], leg.b[4], leg.b[5]] });
const gunHide: Pts = [[654, 436], [700, 430], [724, 470], [760, 600], [735, 604], [700, 548], [698, 514], [686, 518], [674, 494], [682, 480], [656, 474]];
const knee: Pts = [[210, 554], [217, 535], [234, 534], [239, 545], [242, 558], [235, 575], [221, 576.5], [214, 568]], kneeR = swap(knee);
const around = (p: Pts, cx: number): Pts => p.map(([x, y]) => [cx + (x - cx) * 1.13, 555 + (y - 555) * 1.13]);
add(legs, PANTS, pantsW, { step: 1.6, rough: 0.88, err: 0.34, errLo: 2, decals: [
  // Raised parts (knee pads, straps, pockets) are left out of the trousers' paint, so nothing shows twice.
  front([108, 432, 256, 628], { min: 1.2, hide: [around(knee, 227), around(kneeR, 133)], clip: [
    [[172, 440], [231, 438], [235, 460], [229, 473], [232, 518], [242, 524], [242, 545], [245, 566], [250, 584], [249, 600], [252, 612], [247, 620], [213, 622], [209, 612], [210, 602], [204, 588], [204, 552], [197, 540], [195, 520], [182, 476], [176, 476], [172, 492], [160, 490]],
    [[170, 440], [160, 443], [130, 468], [125, 474], [126, 484], [168, 494], [172, 476]], [[170, 512], [124, 503], [121, 520], [121, 545], [118, 566], [115, 584], [118, 598], [113, 610], [116, 619], [148, 621], [153, 612], [151, 600], [157, 588], [156, 552], [163, 535]]] }),
  back([818, 430, 972, 628], { min: 1.2, clip: [[[862, 430], [902, 430], [946, 468], [948, 482], [900, 492], [896, 478], [892, 478], [879, 550], [874, 600], [866, 622], [829, 622], [826, 612], [834, 570], [835, 540], [842, 500], [841, 470]], [[904, 510], [946, 504], [950, 520], [956, 545], [956, 570], [963, 612], [960, 622], [927, 622], [921, 600], [915, 550]]] }),
  side([622, 432, 712, 628], { inner: true, min: 0.5, hide: [gunHide], clip: [[[640, 476], [645, 474], [645, 526], [680, 526], [690, 522], [688, 532], [676, 536], [664, 552], [663, 568], [666, 580], [671, 588], [669, 600], [671, 612], [668, 622], [636, 623], [631, 612], [631, 586], [641, 562], [641, 545], [643, 520]]] })] });
const pocket: Pts = [[116, 472], [122, 472], [123, 490], [121, 516], [113, 514], [111, 498]];
pair(union(rbox([CX + 66, 494, 663], [5.5, 26, 17], 3), rbox([CX + 67.5, 477, 663], [6, 9, 18], 3)), PANTS, (s) => `thigh${s}`, { step: 1.2, rough: 0.85, errLo: 1.5, decals: [
  side([640, 462, 690, 526], { min: 0.6, clip: [[[648, 480], [655, 480], [676, 496], [677, 520], [648, 520]]] }), front([108, 462, 130, 526], { min: 1.2, clip: [pocket] }), front([230, 462, 252, 526], { min: 1.2, mirror: true, clip: [pocket] })] });
// Only his right leg wears the straps: one from the belt to the pocket, one around the thigh.
add(band(legs, 2, (x, y) => Math.max(Math.abs(y - 450 + (x - 139) * 0.83) * 0.77 - 6.2, x - 160, 432 - y, 116 - x)), STRAP, pantsW, { step: 1.1, rough: 0.65, errLo: 1 });
add(band(legs, 2.2, (x, y) => Math.max(Math.abs(y - 497.5 - (x - 141) * 0.2) - 6.6, x - 176)), STRAP, legW('R'), { step: 1.2, rough: 0.65, errLo: 1 });
const bkz = frontZ(legs, 141, 498) + 2.4;
add(cut(rbox([141, 498, bkz], [5, 8.5, 2], 1), rbox([139, 498, bkz], [3.4, 6, 9], 0.8)), GOLD, legW('R'), { step: 0.8, rough: 0.35, metal: 0.4, far: false });
add(strand(([[140, 440], [139, 443], [145, 452], [149, 449]] as Pts).map(([x, y]): Q => [x, y, frontZ(legs, x, y) + 2.3, 1.6]), 3), GOLD, pantsW, { step: 0.8, rough: 0.35, metal: 0.4, far: false });
// Knee pads sit proud of the trousers: the outline is the drawn one and the back is open.
const kneeSolid = both(slab(knee, 'z', 660, 720, 1), { f: (x, y, z) => Math.max(leg.f(x, y, z) - 5, -leg.f(x, y, z) - 1) }, 2);
pair(kneeSolid, '#384c68', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.45, metal: 0.1, errLo: 1, decals: [front([112, 530, 154, 580], { min: 0.4, scale: 4, trim: 1.2, clip: [kneeR] }), front([206, 530, 248, 580], { min: 0.4, scale: 4, trim: 1.2, clip: [knee] })] });

// ---------------------------------------------------------------- boots, turned out as drawn
const FX = 232, toe = (s: Solid) => turnY(s, FX, 650, 0.3);
const plan = (g: number): F => (x, _y, z) => { const t = smooth(640, 700, z), c = Math.max(650, Math.min(696, z)); return Math.hypot((x - FX - t) * (21 / lerp(17.5, 23, t)), z - c) - 21 - g; };
const bootF: Pts = [[214, 628], [226, 629], [228, 626], [246, 625], [252, 626], [252, 650], [258, 666], [268, 680], [271, 692], [270, 702], [216, 702], [217, 655]];
const bootGuide = toe(loft([[590, FX, 18, 630, 686], [730, FX, 18, 630, 686]], 1)); // a plain oval decides which view paints where, so the seams are clean lines
const bootArt = [
  front([82, 616, 152, 704], { scale: 3, clip: [swap(bootF)] }), front([208, 616, 278, 704], { scale: 3, clip: [bootF] }),
  back([802, 620, 864, 704], { scale: 3, clip: [[[802, 629], [864, 629], [864, 704], [802, 704]]] }), back([926, 620, 988, 704], { scale: 3, clip: [[[926, 629], [988, 629], [988, 704], [926, 704]]] }),
  side([622, 618, 722, 704], { inner: true, scale: 3, clip: [[[632, 631], [656, 632], [656, 642], [671, 642], [672, 650], [688, 666], [706, 676], [714, 688], [714, 702], [630, 700], [629, 684], [633, 660]]] })];
const boot = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.2, rough: 0.55, err: 0.22, errLo: 1.3, decals: bootArt, guide: bootGuide, ...o });
boot(both(blend(8, loft([[622, FX, 20, 630, 675], [645, FX, 19, 631, 675], [664, FX, 18.5, 631, 682], [692, FX, 19, 630, 696]], 3), ell([FX + 1, 688, 695], [21.5, 17, 21]), ell([FX, 674, 680], [16, 15, 18])), { f: (_x, y) => y - 692 }), WHITE);
boot({ f: (x, y, z) => { const a = plan(1)(x, y, z) + 2, b = Math.abs(y - 696) - 7 + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 26, 688, 626, FX + 28, 704, 721] }, NAVY_DK, { rough: 0.8, decals: [] });
const cuff = loft([[619, FX, 21.5, 629, 677], [634, FX, 21, 629.5, 676.5]], 2);
boot(cut(cuff, { f: (x, y, z) => Math.max(Math.hypot(x - FX, z - 653) - 17, y - 630) }), WHITE, { decals: [] });
boot(band(loft([[630, FX, 20, 630, 676], [660, FX, 19.5, 630, 677]], 1), 1.8, (_x, yy) => Math.abs(yy - 645) - 5), NAVY);

// ---------------------------------------------------------------- weapon: outlines from the WEAPON panel, painted with the panel itself (an SVG that holds the sheet)
const gs = 0.95, W = makeWeaponHelper(CX, SOLE, AZ, 1114, 457, gs);
const panel: Decal = { view: 'side', rect: [W.gz(1061), W.gy(391), W.gz(1297), W.gy(482)], scale: 3.6, min: 0.5,
  svg: `<image href="data:image/jpeg;base64,${readFileSync('assets/sheets/ced-m.jpg').toString('base64')}" x="${W.gz(0)}" y="${W.gy(0)}" width="${1344 * gs}" height="${756 * gs}" preserveAspectRatio="none"/>` };
const tube = (u0: number, u1: number, v: number, r0: number, r1 = r0): Solid => { const z0 = W.gz(u0), z1 = W.gz(u1), cy = W.gy(v), r = Math.max(r0, r1); return { f: (x, y, z) => { const a = Math.hypot(x - CX, y - cy) - lerp(r0, r1, Math.max(0, Math.min(1, (z - z0) / (z1 - z0)))) + 0.8, b = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + 0.8; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 0.8; }, b: [CX - r, cy - r, z0, CX + r, cy + r, z1] }; };
const crystal = (u0: number, u1: number, u2: number, v: number, r0: number, r1: number): Solid => { const [z0, z1, z2] = [u0, u1, u2].map(W.gz), cy = W.gy(v); return { f: (x, y, z) => { const a = Math.abs(x - CX), b = Math.abs(y - cy), r = z < z1 ? lerp(r0, r1, Math.max(0, (z - z0) / (z1 - z0))) : lerp(r1, 0.3, Math.min(1, (z - z1) / (z2 - z1))); return Math.max((Math.max(a, b, (a + b) * 0.76) - r) * 0.82, z0 - z, z - z2); }, b: [CX - r1 - 1, cy - r1 - 1, z0, CX + r1 + 1, cy + r1 + 1, z2] }; };
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1064, 431], [1072, 430], [1073, 466], [1066, 467]], 6, 1.5), GUN_DK], // stock
  [union(W.plate([[1071, 438], [1077, 438], [1076, 465], [1071, 465]], 4.4), W.plate([[1084, 439], [1099, 439], [1085, 457], [1074, 459]], 3.6), W.plate([[1071, 458], [1087, 457], [1111, 472], [1118, 478], [1112, 479.5], [1100, 472], [1084, 463.5], [1071, 466]], 4), W.plate([[1096, 434], [1113, 436], [1113, 444], [1092, 444]], 5)), GUN_DK],
  [W.plate([[1073, 431], [1100, 430], [1095, 440], [1073, 440]], 5.6), WHITE],
  [W.plate([[1112, 442], [1126, 444], [1121, 461], [1118, 476], [1104, 470], [1112, 456]], 5.2, 2), GUN_DK],
  [cut(W.plate([[1123, 446], [1150, 446], [1152, 454], [1140, 458.5], [1125, 456.5]], 3), W.plate([[1132, 447.5], [1138.5, 446.5], [1138.5, 454], [1134, 454.5]], 9)), STEEL],
  [W.plate([[1138, 445], [1164, 445], [1168, 464.5], [1144.5, 470.5]], 5), STEEL],
  [W.plate([[1108, 434], [1118, 427.5], [1128, 420.5], [1177, 419], [1181, 430], [1176, 437], [1152, 445], [1124, 444.5], [1112, 440]], 8, 2), WHITE],
  [W.plate([[1151, 439], [1200, 438.5], [1206, 447], [1210, 448.5], [1168, 450.5], [1151, 445]], 6.8, 2), STEEL],
  [W.plate([[1133, 419], [1141, 409], [1157, 409], [1162, 419]], 4.4), STEEL],
  [union(tube(1129, 1141, 404, 6.6, 5.8), tube(1138, 1158, 405, 5.4), tube(1140, 1150, 405, 6.6), rbox([CX, W.gy(397.5), W.gz(1150)], [4, 3.6, 4], 1)), STEEL], // scope
  [tube(1156, 1176, 404, 5.4, 9), STEEL],
  [tube(1174, 1177, 404, 7.6), CYAN, { glow: 0.9, decals: [] }],
  [tube(1177, 1255, 432.5, 11.4), NAVY],
  [W.plate([[1181, 430], [1251, 430], [1251, 435], [1181, 435]], 11.4, 0.6), CYAN, { glow: 0.9, decals: [] }],
  [W.plate([[1137, 423], [1154, 423], [1152, 428], [1139, 428]], 8.6, 0.6), CYAN, { glow: 0.9, decals: [] }],
  [union(tube(1253, 1267, 433.5, 12.4), W.plate([[1248, 419], [1257, 418], [1259, 413.5], [1266, 413.5], [1267, 422], [1248, 422]], 3)), STEEL],
  [crystal(1266, 1281, 1294, 434.5, 6.4, 8), CYAN, { glow: 0.85, decals: [] }],
  [crystal(1267, 1281, 1292, 434.5, 4.2, 8.3), CYAN_LT, { glow: 1, decals: [], far: false }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.05, rough: 0.45, metal: 0.1, err: 0.24, errLo: 1.6, decals: [panel], ...o });

export default { name: 'ced-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
