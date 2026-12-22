import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, tilt, turnY, union, type F, type Solid } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { makeBuilder, makeWeaponHelper } from './parts.ts';
import { brushes } from './sheet.ts';

// The reference for sheet-painted fighters: every width below is measured with tools/trace.py and tools/grid.py, and the surface paint comes from the sheet.
const CX = 180, BACK = 895, AZ = 671, SOLE = 703, SCALE = 0.0053;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, { front, side, back } = brushes('ced-m', CX, AZ, BACK);

const SKIN = '#d99a68', HAIR = '#3b2c25', WHITE = '#dcdde4', SHADE = '#b9bccb', NAVY = '#2e4263', NAVY_DK = '#1c2740', NAVY_LT = '#4c6189', PANTS = '#2b3446';
const GOLD = '#c39a4e', CYAN = '#24d8ff', CYAN_LT = '#d5fbff', LEATHER = '#54433a', STEEL = '#8f9eb2', GUN_DK = '#243147';
const armW = B.armW(306, 380), legW = B.legW(474, 552), pantsW = B.pantsW(474, 552);

// ---------------------------------------------------------------- head
const skull = loft([[172, CX, 18, 652, 690], [190, CX, 26.5, 640, 703], [206, CX, 28, 638, 706], [222, CX, 28, 640, 708], [234, CX, 27.5, 643, 705.5], [246, CX, 25.5, 652, 705], [255, CX, 20.5, 662, 704], [262, CX, 14, 672, 703], [268, CX, 7, 682, 699]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 14.5, 228, 712], [9, 6, 6]), 5), ell([CX + 14.5, 228, 712], [9, 6, 6]), 5),
  cap([CX, 228, 703.5], [CX, 239, 707.5], 2, 3), ell([CX, 241.5, 707.5], [5, 3.6, 5]), ell([CX, 251, 703], [9, 3, 4]), ell([CX, 263, 698], [7, 4.5, 5.5]));
const faceArt = [
  front([150, 198, 210, 271], { min: 0.5, scale: 6, trim: 1.8, fade: 2, clip: [[[165, 207], [180, 203], [202, 202], [207, 213], [207, 232], [204, 248], [197, 259], [188, 266], [180, 268.5], [171, 266], [161, 257], [155, 246], [152, 232], [152, 214], [158, 207], [163, 215]]] }),
];
add(face, SKIN, 'head', { step: 1.1, rough: 0.62, err: 0.16, errLo: 1.2, decals: faceArt });
pair(cut(ell([CX + 30.5, 233, 661], [6, 12, 9]), ell([CX + 37, 232, 663], [4, 7, 5]), 2), SKIN, () => 'head', { step: 1.1, rough: 0.62, decals: [side([650, 219, 674, 247], { min: 0.9, scale: 4, clip: [[[656, 226], [662, 221], [669, 225], [671, 233], [669, 243], [664, 244], [657, 237]]] })] });
add(loft([[246, CX, 18, 650, 690], [262, CX, 18.5, 648, 692], [276, CX, 20, 646, 692]], 3), SKIN, (_x, y) => ['chest', 'head', smooth(276, 256, y)], { step: 1.5, rough: 0.65 });

// ---------------------------------------------------------------- hair: a cap that fills the drawn outline, then one clump for each drawn spike
const hairArt = [
  front([128, 156, 228, 240], { trim: 2.6, scale: 5, clip: [[[128, 160], [224, 160], [224, 214], [213, 236], [207, 220], [205, 206], [200, 200], [168, 200], [165, 213], [161, 209], [155, 212], [152, 232], [146, 224], [128, 216]]] }),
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
const torso = loft([[270, CX, 27, 646, 688], [280, CX, 42, 634, 693], [292, CX, 55, 629, 697], [312, CX, 56, 627, 703], [340, CX, 52, 627, 709], [370, CX, 50, 628, 710], [400, CX, 52, 629, 711], [414, CX, 53, 630, 711], [434, CX, 51, 632, 708]], 4);
add(torso, WHITE, 'chest', { step: 1.4, rough: 0.6, err: 0.26, decals: [
  front([122, 268, 238, 436], { min: 0.6, scale: 3, hide: [[[60, 380], [126, 380], [126, 440], [60, 440]]], clip: [[[158, 262], [202, 262], [214, 272], [212, 300], [232, 306], [233, 436], [128, 436], [126, 320], [134, 280], [148, 272]]] }),
  back([838, 268, 952, 432], { min: 0.6, scale: 3, clip: [[[862, 266], [930, 266], [944, 282], [956, 300], [954, 312], [948, 330], [949, 432], [861, 432], [866, 330], [868, 300]]] }),
] });
const ring = loft([[250, CX, 45, 636, 706], [270, CX, 41, 634, 700], [292, CX, 37, 630, 694]], 1);
const lip: F = (_x, y, z) => 253 + Math.max(0, z - 638) * 0.36 - y, gap: F = (x, y, z) => (z > 676 ? lerp(24, 6, smooth(258, 292, y)) - x0(x) : -9);
add(both(cut(ring, inflate(ring, -4)), { f: (x, y, z) => Math.max(lip(x, y, z), gap(x, y, z)) }, 2), WHITE, 'chest', { step: 1.1, rough: 0.6, errLo: 1, decals: [
  front([130, 250, 230, 296], { min: 1.6, fade: 2, scale: 4, clip: [[[157, 253], [160, 262], [161, 280], [168, 294], [150, 280], [133, 270], [144, 258]], [[203, 253], [200, 262], [199, 280], [192, 294], [210, 280], [226, 270], [215, 258]]] }),
  back([850, 250, 940, 292], { min: 1.8, scale: 3 })] });
add(loft([[260, CX, 20, 648, 693], [276, CX, 21, 646, 695], [300, CX, 24, 646, 697]], 2), NAVY, 'chest', { step: 1.4, rough: 0.85, });

// The star stands off the jacket front and back.
const star = (cx: number, cy: number, up: number, down: number, w: number, waist: number): [number, number][] => [[cx, cy - up], [cx + waist, cy - waist], [cx + w, cy], [cx + waist, cy + waist], [cx, cy + down], [cx - waist, cy + waist], [cx - w, cy], [cx - waist, cy - waist]];
const onJacket = (p: [number, number][], out: number, lo: number, hi: number): Solid => both(slab(p, 'z', lo, hi, 0.8), { f: (x, y, z) => Math.abs(torso.f(x, y, z)) - out });
add(onJacket(star(CX, 335, 36, 38, 28, 10), 3, 690, 722), GOLD, 'chest', { step: 0.9, rough: 0.35, metal: 0.4, errLo: 0.9, decals: [front([150, 296, 210, 376], { min: 0.8, scale: 4 })] });
add(onJacket(star(CX, 334, 20, 21, 18, 4.5), 4.6, 690, 724), CYAN, 'chest', { step: 0.8, glow: 0.9, errLo: 0.8 });
add(onJacket(star(CX, 334, 13, 13, 11, 2.8), 5.4, 690, 725), CYAN_LT, 'chest', { step: 0.8, glow: 1, far: false });
add(onJacket(star(CX, 321, 33, 42, 26, 8), 2.8, 612, 640), GOLD, 'chest', { step: 0.9, rough: 0.35, metal: 0.4, errLo: 0.9, decals: [back([866, 286, 924, 366], { min: 0.8, scale: 4 })] });
add(onJacket(star(CX, 320, 16, 16, 15, 4), 4.2, 612, 640), CYAN, 'chest', { step: 0.8, glow: 0.9, errLo: 0.8 });
const hem = loft([[412, CX, 54.5, 628, 713], [434, CX, 52.5, 630, 710]], 2);
add(cut(hem, inflate(hem, -5)), NAVY, 'chest', { step: 1.3, rough: 0.75, errLo: 1.1, decals: [front([122, 410, 238, 437], { min: 0.8, scale: 3, hide: [[[60, 400], [128, 400], [128, 440], [60, 440]]] }), back([838, 410, 952, 432], { min: 0.8, scale: 3, clip: [[[861, 410], [952, 410], [952, 432], [861, 432]]] })] });
// Harness straps are raised so they catch light; their paint is the jacket's.
const strapArt = [front([122, 268, 238, 372], { min: 0.6, scale: 3, clip: [[[140, 274], [150, 280], [146, 300], [142, 336], [131, 356], [126, 340], [130, 306]], [[221, 300], [229, 304], [236, 340], [231, 356], [220, 338], [215, 306]]] })];
pair(band(torso, 2.4, (x, y, z) => Math.max(Math.abs(x - lerp(222, 229, smooth(290, 350, y))) - 6.5, 282 - y, y - 352, 676 - z)), NAVY_DK, () => 'chest', { step: 1.1, rough: 0.65, errLo: 1, decals: strapArt });
pair(cut(rbox([CX + 44, 316, frontZ(torso, CX + 44, 316) + 2.6], [8, 7, 2.6], 1.4), rbox([CX + 44, 316, 700], [5, 4, 20], 1)), GOLD, () => 'chest', { step: 0.9, rough: 0.3, metal: 0.5 });

// ---------------------------------------------------------------- half cape on the hero's left shoulder
const cape: Solid = {
  f: (x, y, z) => {
    const t = smooth(276, 462, y), a = lerp(214, 213, t), b = lerp(262, 300, t), u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    const mid = lerp(626, 588, t ** 1.4) - Math.sin(u * Math.PI) * lerp(3, 12, t) + u * lerp(14, 16, t) + 3.4 * t * Math.sin(u * 15), end = lerp(462, 442, u) + 3 * Math.sin(u * 9), d = (Math.abs(z - mid) - 1.6) * 0.72, e = Math.max(276 - y, y - end, a - x, x - b);
    return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0)) - 0.6;
  },
  b: [205, 270, 560, 308, 470, 645],
};
const cowl = loft([[271, 226, 14, 636, 684], [282, 238, 25, 626, 694], [294, 243, 25, 622, 692], [304, 246, 22, 622, 676]], 4);
add(blend(5, cape, cowl), WHITE, 'back', { step: 1.3, rough: 0.7, err: 0.26, errLo: 1.6, decals: [
  back([764, 268, 872, 466], { min: 0.4, clip: [[[840, 268], [868, 300], [868, 312], [862, 330], [857, 462], [810, 445], [770, 462], [764, 440], [800, 370], [806, 330], [818, 290]]] }),
  front([210, 268, 268, 306], { min: 0.8, scale: 3, clip: [[[214, 268], [240, 278], [256, 284], [262, 298], [240, 297], [226, 305], [212, 302], [210, 290]]] }),
  front([210, 306, 304, 460], { min: 0.4, clip: [[[234, 360], [250, 400], [252, 440], [236, 448]]] }), side([606, 270, 696, 306], { clip: [[[640, 256], [684, 268], [660, 274], [642, 274]]] })] });
add(ell([219, 293, frontZ(cowl, 219, 293) + 0.6], [6, 6, 3]), STEEL, 'back', { step: 0.8, rough: 0.35, metal: 0.5 });

// ---------------------------------------------------------------- arms
const sleeve = bump(loft([[290, CX + 57, 13, 636, 676], [306, CX + 66, 18, 632, 677], [330, CX + 71, 19.5, 630, 674], [356, CX + 76, 19.5, 627, 670], [380, CX + 80, 19.5, 627, 666], [404, CX + 85, 18.5, 632, 669], [426, CX + 89, 16.5, 640, 676]], 4), (x, y, z) => 0.7 * Math.sin(y * 0.28 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * smooth(350, 380, y));
const armSide = side([612, 272, 700, 446], { clip: [[[634, 347], [662, 347], [664, 380], [672, 420], [672, 426], [648, 432], [640, 404], [642, 380], [634, 347]]] });
pair(sleeve, WHITE, armW, { step: 1.4, rough: 0.65, err: 0.28, decals: [
  front([66, 288, 128, 430], { min: 1.7, clip: [[[104, 346], [122, 320], [125, 350], [116, 376], [104, 384], [98, 422], [77, 420], [82, 380], [92, 347]]] }),
  front([232, 288, 294, 430], { min: 1.7, clip: [[[256, 346], [238, 320], [235, 350], [243, 376], [258, 420], [283, 416], [276, 376], [268, 347]]] }),
  back([946, 288, 1010, 430], { min: 1.7, clip: [[[954, 318], [976, 340], [992, 380], [1000, 420], [998, 432], [972, 432], [960, 400], [957, 360]]] }), back([780, 288, 846, 430], { min: 1.7, mirror: true, clip: [[[954, 318], [976, 340], [992, 380], [1000, 420], [998, 432], [972, 432], [960, 400], [957, 360]]] }), armSide] });
const padShape = both(cut(inflate(sleeve, 6.5), inflate(sleeve, 2.5)), { f: (x, y, z) => Math.max(y - lerp(332, 316, smooth(12, 26, Math.abs(z - 652))), CX + 47 - x) }, 2);
const padArt = [side([616, 274, 690, 346], { min: 0, scale: 4, glow: 0.25, clip: [[[628, 296], [640, 282], [660, 282], [674, 296], [677, 310], [668, 324], [661, 333], [638, 333], [632, 320], [626, 308]]] })];
pair(padShape, NAVY, (s) => () => ['chest', `arm${s}`, 0.6], { step: 1.1, rough: 0.45, metal: 0.15, errLo: 1.1, decals: padArt });
pair(band(sleeve, 3.6, (x, y, z) => Math.max(332 - y, y - 343, Math.abs(z - 651) - 13, CX + 60 - x)), GOLD, armW, { step: 1, rough: 0.35, metal: 0.4, errLo: 1 });
pair(band(sleeve, 2.6, (x, y, z) => Math.max(Math.hypot((z - 628) / 10, (y - 382) / 17) * 10 - 10, x - CX - 92)), NAVY_LT, armW, { step: 1.1, rough: 0.5, errLo: 1 });
pair(loft([[420, CX + 89, 18.5, 643, 681], [437, CX + 90, 16, 649, 684]], 3), NAVY, (s) => `fore${s}`, { step: 1.2, rough: 0.7, decals: [side([638, 416, 690, 442], { clip: [[[646, 434], [674, 424], [678, 436], [652, 446]]] })] });
// Relaxed hand: back of the glove outward, fingers curled forward and in.
const hx = CX + 91, glove = blend(4, loft([[434, hx - 1, 11, 652, 680], [448, hx, 11.5, 653, 686], [462, hx - 1, 10.5, 657, 691], [469, hx - 2, 8.5, 660, 691]], 3), cap([hx - 8, 446, 682], [hx - 12, 458, 690], 5, 4.6));
pair(glove, LEATHER, (s) => `fore${s}`, { step: 1, rough: 0.75, err: 0.2, decals: [side([648, 436, 700, 476], { min: 0.9, scale: 4, clip: [[[656, 446], [676, 440], [690, 452], [696, 470], [676, 476], [662, 470], [655, 456]]] })] });
for (const [k, dz] of [-12, -3.6, 4.6, 12].entries()) {
  const z = 675 + dz, r = k === 0 ? 3.7 : 4.2;
  pair(cap([hx + 2, 464, z], [hx + 1, 472, z + 1], r + 0.8), LEATHER, (s) => `fore${s}`, { step: 0.9, rough: 0.75 });
  pair(strand([[hx + 1, 473, z + 1, r + 0.3], [hx - 2, 480, z + 2, r + 0.2], [hx - 8, 481, z + 2, r - 0.1], [hx - 10, 476, z + 1, r - 0.4]], 3), SKIN, (s) => `fore${s}`, { step: 0.9, rough: 0.62 });
}
pair(strand([[hx - 11, 457, 690, 4.2], [hx - 13, 467, 693, 3.8], [hx - 12, 475, 692, 3.2]], 3), SKIN, (s) => `fore${s}`, { step: 0.9, rough: 0.62 });

// ---------------------------------------------------------------- trousers
const leg = loft([[456, CX + 28, 27, 636, 704], [478, CX + 33, 30, 637, 701], [502, CX + 38, 29.5, 639, 697], [538, CX + 40, 24.5, 640, 694], [562, CX + 44, 21.8, 636, 690], [586, CX + 47, 24, 628, 685], [606, CX + 50, 23, 627, 682], [618, CX + 52, 20, 631, 680], [628, CX + 52, 17, 635, 676]], 5);
const seat = loft([[428, CX, 49, 634, 706], [446, CX, 53, 632, 706], [464, CX, 58, 634, 704], [480, CX, 54, 638, 700], [490, CX, 40, 648, 690]], 5);
const legs = blend(7, seat, leg, { f: (x, y, z) => leg.f(2 * CX - x, y, z), b: [2 * CX - leg.b[3], leg.b[1], leg.b[2], 2 * CX - leg.b[0], leg.b[4], leg.b[5]] });
const gunHide: [number, number][] = [[656, 430], [700, 430], [724, 470], [760, 600], [735, 604], [700, 548], [690, 515], [676, 500], [668, 480], [656, 470]];
add(legs, PANTS, pantsW, { step: 1.6, rough: 0.88, err: 0.34, errLo: 2, decals: [
  front([108, 432, 256, 628], { min: 1.2, clip: [[[131, 434], [232, 434], [238, 470], [236, 500], [244, 540], [247, 570], [253, 612], [250, 621], [211, 624], [206, 600], [201, 560], [181, 480], [178, 480], [159, 560], [154, 606], [150, 621], [112, 621], [109, 612], [116, 570], [117, 540], [122, 500], [121, 470]]] }),
  back([818, 430, 972, 628], { min: 1.2, clip: [[[862, 428], [946, 428], [952, 466], [950, 500], [958, 540], [959, 570], [967, 612], [963, 624], [925, 624], [918, 600], [913, 550], [896, 480], [894, 480], [879, 550], [874, 600], [866, 624], [827, 624], [823, 612], [831, 570], [832, 540], [840, 500], [838, 466]]] }),
  side([622, 432, 712, 628], { inner: true, min: 0.5, hide: [gunHide], clip: [[[634, 440], [700, 440], [698, 520], [694, 545], [690, 570], [684, 590], [682, 612], [676, 624], [632, 624], [627, 612], [628, 584], [637, 560], [639, 500], [632, 460]]] })] });
pair(union(rbox([CX + 66, 494, 663], [5.5, 26, 17], 3), rbox([CX + 67.5, 477, 663], [6, 9, 18], 3)), PANTS, (s) => `thigh${s}`, { step: 1.2, rough: 0.85, errLo: 1.5, decals: [side([640, 462, 690, 526], { min: 0.6, hide: [gunHide] }), front([108, 464, 128, 524], { min: 1.2 }), front([232, 464, 256, 524], { min: 1.2 })] });
pair(band(legs, 2.2, (x, y, z) => Math.max(Math.abs(y - 497 - (x - CX - 40) * -0.06) - 6, CX + 6 - x)), NAVY_DK, (s) => legW(s), { step: 1.2, rough: 0.65, errLo: 1 });
// Knee pads sit proud of the trousers: the outline is the drawn one and the back is open.
const knee: [number, number][] = [[211, 540], [217, 535], [234, 537], [239, 552], [235, 572], [227, 577], [215, 576], [208, 558]];
const kneeSolid = both(slab(knee, 'z', 668, 720, 1), { f: (x, y, z) => Math.max(leg.f(x, y, z) - 5, -leg.f(x, y, z) - 1) }, 2);
pair(kneeSolid, NAVY_LT, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.45, metal: 0.15, errLo: 1, decals: [front([116, 532, 152, 580], { min: 0.6, scale: 4 }), front([206, 532, 242, 580], { min: 0.6, scale: 4 })] });

// ---------------------------------------------------------------- boots, turned out as drawn
const FX = 232, toe = (s: Solid) => turnY(s, FX, 650, 0.3);
const plan = (g: number): F => (x, _y, z) => { const t = smooth(640, 700, z), c = Math.max(650, Math.min(696, z)); return Math.hypot((x - FX - t) * (21 / lerp(17.5, 23, t)), z - c) - 21 - g; };
const bootArt = [
  front([82, 616, 152, 704], { min: 1.7, scale: 3 }), front([208, 616, 278, 704], { min: 1.7, scale: 3 }), back([802, 620, 864, 704], { min: 1.7, scale: 3 }), back([926, 620, 988, 704], { min: 1.7, scale: 3 }),
  side([622, 618, 722, 704], { inner: true, scale: 3, clip: [[[630, 624], [672, 622], [674, 655], [690, 668], [708, 676], [716, 688], [714, 702], [628, 702], [628, 682], [633, 660]]] })];
const boot = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.2, rough: 0.55, err: 0.22, errLo: 1.3, decals: bootArt, ...o });
boot(both(blend(8, loft([[622, FX, 20, 630, 675], [645, FX, 19, 631, 675], [664, FX, 18.5, 631, 682], [692, FX, 19, 630, 696]], 3), ell([FX + 1, 688, 695], [21.5, 17, 21]), ell([FX, 674, 680], [16, 15, 18])), { f: (_x, y) => y - 692 }), WHITE);
boot({ f: (x, y, z) => { const a = plan(1)(x, y, z) + 2, b = Math.abs(y - 696) - 7 + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 26, 688, 626, FX + 28, 704, 721] }, NAVY_DK, { rough: 0.8 });
const cuff = loft([[619, FX, 21.5, 629, 677], [634, FX, 21, 629.5, 676.5]], 2);
boot(cut(cuff, { f: (x, y, z) => Math.max(Math.hypot(x - FX, z - 653) - 17, y - 630) }), WHITE);
boot(band(loft([[630, FX, 20, 630, 676], [660, FX, 19.5, 630, 677]], 1), 1.8, (_x, yy) => Math.abs(yy - 645) - 5), NAVY);

// ---------------------------------------------------------------- weapon: Sidlak Light Rifle (gunR, two-handed, measured from WEAPON panel)
const W = makeWeaponHelper(CX, SOLE, AZ, 1126, 456, 0.88, false);
const crystalTip = (u0: number, uMid: number, uTip: number, v: number, r0: number, rMid: number): Solid => {
  const z0 = W.gz(u0), z1 = W.gz(uMid), z2 = W.gz(uTip), cy = W.gy(v);
  return {
    f: (x, y, z) => {
      const ax = Math.abs(x - CX), ay = Math.abs(y - cy);
      const r = z < z1
        ? lerp(r0, rMid, Math.max(0, Math.min(1, (z - z0) / (z1 - z0))))
        : lerp(rMid, 0.35, Math.max(0, Math.min(1, (z - z1) / (z2 - z1))));
      return Math.max((Math.max(ax, ay, (ax + ay) * 0.76) - r) * 0.82, z0 - z, z - z2);
    },
    b: [CX - rMid - 2, cy - rMid - 2, z0 - 2, CX + rMid + 2, cy + rMid + 2, z2 + 2],
  };
};
const gun: [Solid, string, Partial<Part>?][] = [
  // Skeletonized stock with thumbhole cutout + dark buttpad + white cheek rest
  [cut(
    W.plate([[1066, 426], [1114, 426], [1132, 444], [1124, 476], [1114, 476], [1086, 462], [1066, 466]], 6.8, 2.0),
    W.plate([[1080, 439], [1106, 439], [1112, 449], [1102, 462], [1084, 454]], 14, 1.6),
  ), GUN_DK, { rough: 0.55 }],
  [W.plate([[1062, 425], [1072, 425], [1072, 468], [1062, 466]], 7.8, 2.0), NAVY_DK, { rough: 0.72 }],
  [W.plate([[1070, 425], [1110, 425], [1106, 435], [1070, 435]], 7.6, 1.8), WHITE, { rough: 0.42 }],
  // Pistol grip, hollowed trigger guard & angled ribbed box magazine
  [W.plate([[1112, 442], [1134, 442], [1126, 478], [1110, 474]], 6.6, 2.0), GUN_DK, { rough: 0.72 }],
  [cut(
    W.plate([[1128, 443], [1156, 443], [1152, 458], [1128, 458]], 3.6, 1.2),
    W.plate([[1134, 446], [1148, 446], [1146, 454], [1134, 454]], 9, 0.9),
  ), STEEL, { rough: 0.42, metal: 0.35 }],
  [W.plate([[1150, 444], [1180, 444], [1184, 468], [1154, 472]], 6.4, 1.8), STEEL, { rough: 0.45, metal: 0.3 }],
  // Sleek white upper receiver shroud + navy mid-receiver + white underbarrel forend
  [W.plate([[1112, 424], [1126, 415], [1192, 415], [1194, 434], [1114, 434]], 9.0, 2.2), WHITE, { rough: 0.4, err: 0.25 }],
  [W.plate([[1106, 430], [1190, 430], [1186, 446], [1108, 446]], 8.2, 2.0), NAVY, { rough: 0.45, metal: 0.25 }],
  [W.plate([[1164, 436], [1214, 436], [1218, 446], [1168, 448]], 8.4, 2.0), WHITE, { rough: 0.42 }],
  // Glowing cyan receiver core window & side conduit stripe
  [W.plate([[1138, 420], [1162, 420], [1162, 427], [1138, 427]], 9.8, 0.9), CYAN, { glow: 0.92, rough: 0.14 }],
  [W.plate([[1124, 428], [1182, 428], [1182, 433], [1124, 433]], 9.4, 0.8), CYAN, { glow: 0.82, rough: 0.16, far: false }],
  // Raised glowing blue optic scope (mount riser + main tube + flared objective bell + turret + glowing cyan lens)
  [W.plate([[1136, 408], [1170, 408], [1174, 418], [1132, 418]], 5.5, 1.4), STEEL, { rough: 0.38, metal: 0.4 }],
  [W.barrel(1130, 1144, 401, 7.2), NAVY_DK, { rough: 0.4, metal: 0.35 }],
  [W.barrel(1142, 1166, 401, 6.8), STEEL, { rough: 0.35, metal: 0.45 }],
  [cap([CX, W.gy(401), W.gz(1164)], [CX, W.gy(401), W.gz(1182)], 7.2, 10.6), WHITE, { rough: 0.35, metal: 0.35 }],
  [discX([CX, W.gy(401), W.gz(1152)], 6.0, 9.0, 1.2), STEEL, { rough: 0.35, metal: 0.45, far: false }],
  [rbox([CX, W.gy(392), W.gz(1153)], [4.2, 4.0, 4.5], 1.2), STEEL, { rough: 0.35, metal: 0.45, far: false }],
  [W.barrel(1179, 1185, 401, 8.8), CYAN, { glow: 0.95, rough: 0.12 }],
  [W.barrel(1183, 1186, 401, 5.4), CYAN_LT, { glow: 1.0, rough: 0.1, far: false }],
  // Long navy magnetic rail barrel + glowing cyan plasma rail core + muzzle collar & iron front sight
  [W.plate([[1184, 418], [1264, 418], [1266, 427], [1184, 427]], 8.4, 1.8), NAVY, { rough: 0.38, metal: 0.35 }],
  [W.plate([[1186, 434], [1264, 434], [1266, 443], [1186, 443]], 8.4, 1.8), NAVY, { rough: 0.38, metal: 0.35 }],
  [W.barrel(1186, 1268, 430, 5.6), CYAN, { glow: 0.96, rough: 0.12 }],
  [W.barrel(1188, 1266, 430, 3.0), CYAN_LT, { glow: 1.0, rough: 0.08, far: false }],
  [W.plate([[1254, 412], [1268, 412], [1268, 420], [1248, 420]], 4.2, 1.2), STEEL, { rough: 0.38, metal: 0.4 }],
  [W.barrel(1260, 1274, 430, 11.0), WHITE, { rough: 0.36, metal: 0.3 }],
  // Faceted glowing crystal emitter tip!
  [crystalTip(1268, 1283, 1304, 430, 7.2, 9.8), CYAN, { glow: 0.96, rough: 0.1 }],
  [crystalTip(1272, 1283, 1301, 430, 4.2, 6.0), CYAN_LT, { glow: 1.0, rough: 0.08, far: false }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.44, err: 0.28, ...o });

export default { name: 'ced-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
