import { band, blend, both, bump, cap, cut, ell, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, turnY, union, type F, type Solid } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { makeBuilder, makeWeaponHelper, type Builder } from './parts.ts';
import { brushes } from './sheet.ts';

// Sheet-painted fighter (docs/SCULPTING.md section 0). The side view faces LEFT, so Z() turns a side-view x into a depth; brush outlines stay plain sheet pixels.
const CX = 162, BACK = 830, AZ = 624, SOLE = 703, SCALE = 0.00514;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, { front, side, back } = brushes('ceba-m', CX, AZ, BACK, true);
const Z = (x: number) => 2 * AZ - x;
type P = [number, number];
/** Rounds an outline's corners. */
export const round = (p: P[], sub = 4): P[] => p.flatMap((b, i) => { const n = p.length, a = p[(i + n - 1) % n], c = p[(i + 1) % n], d = p[(i + 2) % n]; return Array.from({ length: sub }, (_, k) => { const t = k / sub; return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) as P; }); });
/** The same outline on the figure's other side in the front view. */
const flip = (p: P[]): P[] => p.map(([x, y]) => [2 * CX - x, y]);

const SKIN = '#cf8c5c', HAIR = '#2a2527', CREAM = '#e6dfd0', GOLD = '#d3a243', GOLD_LT = '#dcb558', GOLD_DK = '#8f6420', BELT = '#bb8c3b', TEE = '#29292b', PANTS = '#2a2e3b', LEATHER = '#4b3a30', STEEL = '#8d8a88', LENS = '#2b2319';
const armW = B.armW(300, 380), legW = B.legW(478, 552), pantsW = B.pantsW(478, 552);

/** CEBA's triple-barrel spread carbine, in WEAPON panel pixels of the male sheet, scaled by k and hung from its grip. Both CEBA fighters carry it. */
export function carbine(b: Builder, sole: number, k: number) {
  const C = b.cx, W = makeWeaponHelper(C, sole, b.axisZ, 1214, 490, k, true), { gz, gy, plate, barrel } = W;
  const DARK = '#4a4341', IVORY = '#e9e2d2', WOOD = '#5a3b2a', IRON = '#5c5a5e', BORE = '#4a2c12';
  const tube = (dx: number, v: number, u0: number, u1: number, r: number): Solid => { // flat ends, axis along z
    const z0 = gz(u1), z1 = gz(u0), y0 = gy(v), xx = C + dx * k, R = r * k;
    return { f: (x, y, z) => { const a = Math.hypot(x - xx, y - y0) - R + 0.8, c = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + 0.8; return Math.min(Math.max(a, c), 0) + Math.hypot(Math.max(a, 0), Math.max(c, 0)) - 0.8; }, b: [xx - R, y0 - R, z0, xx + R, y0 + R, z1] };
  };
  const three = (u0: number, u1: number, g: number, mix = 3) => blend(mix, tube(0, 440, u0, u1, 10.5 + g), tube(-10.6, 460, u0, u1, 10.5 + g), tube(10.6, 460, u0, u1, 10.5 + g));
  const sun = (u: number, v: number, r: number): Decal => {
    const x = gz(u), y = gy(v), pts = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, q = (i % 2 ? 0.5 : i % 4 ? 0.8 : 1) * r * k; return `${x + Math.cos(a) * q},${y + Math.sin(a) * q}`; }).join(' ');
    return { view: 'side', rect: [x - r * k - 1, y - r * k - 1, x + r * k + 1, y + r * k + 1], scale: 6, svg: `<polygon points="${pts}" fill="#d59d2c" stroke="#8d641b" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="${r * k * 0.42}" fill="#ffe487"/>` };
  };
  const gun: [Solid, string, Partial<Part>?][] = [
    ...([[0, 440, 1015], [-10.6, 460, 1010], [10.6, 460, 1010]] as const).flatMap(([dx, v, u]): [Solid, string, Partial<Part>][] => [
      [cut(tube(dx, v, u, 1124, 10.4), tube(dx, v, u - 6, u + 12, 7.4)), GOLD, { rough: 0.22, metal: 0.45, errLo: 1 }], [tube(dx, v, u + 9, u + 13, 8), BORE, { rough: 0.8, far: false }]]),
    [three(1032, 1051, 2.2, 5), DARK, { rough: 0.4, metal: 0.35, errLo: 1.4 }],
    [plate([[1027, 432], [1028, 420], [1040, 420], [1048, 428], [1050, 432]], 3.6, 1), DARK, { rough: 0.45, metal: 0.3 }],
    [three(1118, 1142, 2.6, 9), IVORY, { rough: 0.42, errLo: 1.6 }],
    [tube(0, 484, 1039, 1066, 7.2), DARK, { rough: 0.4, metal: 0.35 }], [tube(0, 484, 1037.5, 1042, 4.6), GOLD_DK, { rough: 0.5, far: false }],
    [cut(plate([[1052, 494], [1062, 476], [1122, 474], [1126, 480], [1125, 491], [1117, 497], [1056, 498]], 8, 2.6), union(...[1076, 1090, 1105].map((u) => union(rbox([C + 9, gy(490), gz(u)], [3.2, 7 * k, 2 * k], 1), rbox([C - 9, gy(490), gz(u)], [3.2, 7 * k, 2 * k], 1))))), '#cf9d3e', { rough: 0.35, metal: 0.35 }],
    // drum: a dark cage with gold chambers in its windows
    [tube(0, 450, 1144, 1192, 17), DARK, { rough: 0.4, metal: 0.4, errLo: 1.6 }], [tube(0, 450, 1185, 1190, 18), GOLD, { rough: 0.3, metal: 0.45, far: false }],
    ...[0.12, 1.17, 2.2, 3.26, 4.3, 5.36].map((a): [Solid, string, Partial<Part>] => [cap([C + Math.cos(a) * 14.6 * k, gy(450) + Math.sin(a) * 14.6 * k, gz(1174)], [C + Math.cos(a) * 14.6 * k, gy(450) + Math.sin(a) * 14.6 * k, gz(1153)], 3.5 * k), GOLD_LT, { rough: 0.25, metal: 0.35, errLo: 1 }]),
    [plate([[1138, 426], [1186, 426], [1186, 434], [1138, 434]], 6, 1.2), IVORY, { rough: 0.42 }],
    [plate([[1180, 424], [1200, 424], [1212, 432], [1226, 443], [1227, 456], [1218, 466], [1202, 468], [1191, 476], [1150, 477], [1145, 485], [1137, 484], [1133, 470], [1178, 467], [1191, 455], [1190, 440]], 10, 2.4), IVORY, { rough: 0.42, decals: [sun(1208, 448, 11)] }],
    [cut(plate([[1112, 428], [1115, 420], [1182, 419], [1182, 429]], 5, 1), union(...[1126, 1137, 1148, 1159, 1170].map((u) => rbox([C, gy(418), gz(u)], [9, 2.4 * k, 1.5 * k], 0.4)))), DARK, { rough: 0.5, metal: 0.2 }],
    [plate([[1174, 422], [1183, 410], [1191, 409], [1198, 424]], 3.4, 1), DARK, { rough: 0.45, metal: 0.25 }],
    [plate([[1204, 428], [1212, 421], [1222, 427], [1216, 428], [1212, 436]], 2.4, 0.8), GOLD, { rough: 0.3, metal: 0.4, errLo: 1 }],
    [cut(plate([[1146, 477], [1192, 474], [1198, 484], [1186, 497], [1162, 498], [1156, 488]], 3.6, 1), plate([[1166, 479], [1186, 478], [1188, 485], [1182, 492], [1167, 493], [1162, 484]], 9, 1)), IRON, { rough: 0.45, metal: 0.25, errLo: 1.2 }],
    [plate([[1178, 477], [1185, 477], [1184, 485], [1178, 491], [1175, 489], [1179, 483]], 1.8, 0.6), GOLD, { rough: 0.3, metal: 0.4, far: false }],
    [plate([[1194, 472], [1218, 464], [1220, 477], [1232, 496], [1238, 512], [1210, 522], [1204, 506], [1197, 490]], 6.6, 2.6), WOOD, { rough: 0.62 }],
    [plate([[1207, 520], [1239, 508], [1241, 518], [1217, 530], [1208, 528]], 7.4, 1.8), IRON, { rough: 0.45, metal: 0.25 }],
    [cut(plate([[1222, 440], [1236, 440], [1246, 450], [1284, 450], [1284, 491], [1270, 488], [1242, 468], [1220, 470]], 5, 1.6), plate([[1253, 458], [1270, 457], [1270, 476]], 12, 1)), WOOD, { rough: 0.6, errLo: 1.4 }],
    [plate([[1231, 438], [1283, 436], [1283, 453], [1246, 453]], 6.4, 1.8), IVORY, { rough: 0.42 }],
    [plate([[1277, 435], [1291, 437], [1291, 490], [1280, 491]], 7, 2.4), GOLD, { rough: 0.32, metal: 0.4 }],
  ];
  for (const [s, c, o] of gun) b.add(s, c, 'gunR', { step: 1, rough: 0.44, err: 0.26, errLo: 2.2, ...o });
}

// ---------------------------------------------------------------- head
const skull = loft([[170, CX, 20, 602, 650], [186, CX, 33, 592, 662], [200, CX, 35.5, 589, 666.5], [212, CX, 33.6, 590, 667], [224, CX, 31, 595, 667], [236, CX, 28.2, 604, 666], [246, CX, 23.5, 617, 665], [254, CX, 17, 632, 663.5], [260, CX, 10.5, 642, 661], [264, CX, 5, 648, 657]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 16, 222, 673], [11, 8, 8]), 5), ell([CX + 16, 222, 673], [11, 8, 8]), 5),
  cap([CX, 219, 664.5], [CX, 231, 668.5], 2.2, 3.6), ell([CX, 234, 668.5], [6.4, 4, 4.8]), ell([CX, 246.5, 663.5], [9, 3, 3.6]), ell([CX, 257, 659], [7, 4.5, 4.5]));
// The drawn sunglasses are left out of the face paint: the real ones cover the spot. The hidden area starts a little below their top so the brows stay whole.
const drawnGlasses: P[][] = [[[131, 216], [138, 214.5], [152, 214.5], [159, 217], [165, 217], [172, 214.5], [186, 214.5], [194, 216], [193, 226], [188, 233], [179, 235.5], [171, 231], [165, 222], [159, 222], [154, 230], [147, 235.5], [138, 234], [132, 226]]];
add(face, SKIN, 'head', { step: 1.1, rough: 0.62, err: 0.16, errLo: 1.2, decals: [
  front([126, 184, 198, 268], { min: 0.5, scale: 6, trim: 1.8, fade: 2, hide: drawnGlasses, clip: [[[134, 200], [142, 194], [147, 203], [150, 192], [156, 189], [162, 191], [178, 188], [186, 191], [190, 203], [192, 214], [190, 230], [186, 238], [179, 250], [172, 258], [163, 262], [154, 259], [145, 250], [139, 238], [136, 228], [131, 214]]] })] });
pair(cut(ell([CX + 35.4, 224.5, Z(630)], [6, 13, 9.6]), ell([CX + 42, 223, Z(628)], [4, 8, 5]), 2), SKIN, () => 'head', { step: 1.1, rough: 0.62, errLo: 1.6, decals: [side([617, 208, 643, 240], { min: 0.9, scale: 4, clip: [[[622, 224], [625, 214], [632, 210], [638, 215], [639, 224], [634, 233], [628, 236], [624, 234]]] })] });
add(loft([[230, CX, 14, 610, 634], [244, CX, 18, 603.5, 640], [260, CX, 18, 602, 640], [272, CX, 21, 602, 643], [286, CX, 25, 602, 650], [296, CX, 26, 602, 654]], 3), SKIN, (_x, y) => ['chest', 'head', smooth(278, 256, y)], { step: 1.5, rough: 0.65, decals: [front([134, 262, 190, 296], { min: 0.8, scale: 3, trim: 2, fade: 2, clip: [[[145, 266], [152, 264], [162, 269], [172, 264], [179, 266], [181, 275], [177, 284], [163, 290], [148, 284], [142, 275]]] })] });

// ---------------------------------------------------------------- hair: faded sides and a swept top, one clump for each drawn spike
const hairArt = [
  front([106, 144, 212, 222], { trim: 2.2, scale: 5, clip: [[[108, 144], [212, 144], [212, 198], [203, 199], [198, 212], [195, 209], [191, 200], [188, 190], [180, 185], [168, 186], [160, 188], [152, 182], [147, 190], [147, 201], [142, 191], [136, 196], [133, 207], [130, 213], [124, 200], [108, 198]]] }),
  back([784, 144, 884, 246], { trim: 2.2, scale: 4, clip: [[[784, 144], [884, 144], [884, 198], [868, 199], [864, 212], [858, 224], [848, 241], [812, 241], [802, 224], [796, 212], [784, 199]]] }),
  side([566, 144, 672, 246], { trim: 2.2, scale: 4, clip: [[[566, 144], [672, 144], [672, 207], [662, 207], [656, 222], [647, 240], [643, 240], [639, 230], [640, 218], [634, 208], [628, 208], [622, 210], [616, 209], [609, 200], [607, 191], [600, 186], [590, 188], [584, 191], [578, 190], [574, 204], [566, 204]]] }),
];
const hairline: F = (x, y, z) => { const u = x0(x); return (y - lerp(lerp(241, 224, smooth(604, 618, z)), lerp(187, 213, smooth(23, 33, u)), smooth(631, 641, z))) * 0.85; };
const capHair = both(loft([[150, CX, 7, 618, 644], [154, CX, 19, 606, 654], [161, CX, 28.5, 596, 663.5], [171, CX, 35, 589, 669], [184, CX, 38.3, 585.5, 669], [198, CX, 38, 585, 667.5], [212, CX, 35.2, 587, 666], [226, CX, 32.4, 593, 661], [242, CX, 27, 601, 648]], 4), { f: hairline }, 2);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 204, 626], 0.55, 8, 1);
const mop = union(capHair,
  lk([180, 184, 664, 9], [160, 168, 669, 12], [142, 161, 658, 9], [133, 150, 648, 0]), lk([178, 178, 660, 9], [156, 167, 657, 13], [134, 172, 647, 9], [113, 169, 640, 0]), lk([162, 182, 666, 8], [142, 180, 659, 11], [127, 189, 647, 8], [113, 195, 640, 0]),
  lk([168, 183, 667, 8], [155, 177, 674, 8], [145, 187, 675, 5.5], [147, 203, 673, 0]), lk([182, 178, 650, 10], [175, 163, 640, 12], [169, 157, 628, 8], [166, 147, 620, 0]),
  lk([184, 182, 656, 9], [191, 173, 650, 9], [191, 165, 641, 6], [187, 156, 634, 0]), lk([186, 183, 657, 8], [196, 180, 645, 8], [201, 184, 635, 6], [206, 187, 628, 0]), lk([184, 176, 650, 8], [194, 172, 640, 7], [203, 176, 632, 0]), lk([188, 187, 652, 7], [197, 190, 640, 7], [201, 193, 633, 4], [203, 197, 628, 0]),
  lk([166, 187, 664, 8], [168, 177, 673, 9], [163, 168, 672, 6], [158, 161, 667, 0]), lk([180, 187, 662, 8], [183, 174, 664, 9], [177, 163, 657, 6], [170, 157, 648, 0]),
  lk([168, 168, 630, 11], [165, 162, 612, 10], [163, 160, 600, 0]), lk([160, 176, 612, 12], [158, 171, 598, 10], [157, 170, 583, 0]), lk([166, 181, 606, 12], [168, 186, 592, 9], [169, 190, 580, 0]),
  lk([148, 184, 608, 11], [146, 196, 591, 8], [147, 205, 583, 0]), lk([180, 184, 608, 11], [182, 196, 591, 8], [183, 206, 584, 0]), lk([163, 188, 598, 12], [161, 202, 586, 9], [160, 214, 584, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.5, err: 0.24, errLo: 1.6, decals: hairArt, guide: capHair });

// ---------------------------------------------------------------- sunglasses: solid dark lenses in a gold frame, bowed around the face
const bow = (x: number) => 670.5 - (x0(x) / 30) ** 2 * 11;
const rim = round([[167.6, 216], [171, 213], [178, 212], [187, 213], [192, 217], [192.2, 223], [189.5, 229], [184, 233], [177, 233], [171.5, 229], [168.5, 223]]);
const pane = slab(rim, 'z', 640, 690, 0.5), sheet = (s: Solid, off: number, t: number): Solid => ({ f: (x, y, z) => Math.max(s.f(x, y, z), (Math.abs(z - bow(x) - off) - t) * 0.86), b: [s.b[0], s.b[1], 652, s.b[3], s.b[4], 676] });
const lens = sheet(inflate(pane, -0.4), 0, 1), frame = sheet(cut(inflate(pane, 0.9), inflate(pane, -1.1)), 0.2, 1.4);
const lensArt = [front([130, 208, 160, 237], { min: 0.2, scale: 6, trim: 0.6, clip: [flip(rim).map(([x, y]) => [lerp(145, x, 0.86), lerp(222.5, y, 0.84)] as P)] }), front([164, 208, 195, 237], { min: 0.2, scale: 6, trim: 0.6, clip: [rim.map(([x, y]) => [lerp(180, x, 0.86), lerp(222.5, y, 0.84)] as P)] })];
pair(lens, LENS, () => 'head', { step: 0.8, rough: 0.1, errLo: 0.8, decals: lensArt });
const FRAME = { step: 0.7, rough: 0.28, metal: 0.4, err: 0.14, errLo: 0.8 };
pair(frame, GOLD_LT, () => 'head', FRAME);
add(strand([[157, 220, bow(157), 1.2], [CX, 218.4, 671.5, 1.2], [167, 220, bow(167), 1.2]], 4), GOLD_LT, 'head', FRAME);
add(strand([[153, 213, bow(153), 1], [CX, 212.6, 671.5, 1], [171, 213, bow(171), 1]], 4), GOLD_LT, 'head', FRAME);
pair(strand([[191.5, 217.5, 659, 1.3], [196, 217, 650, 1.3], [197.6, 215, 635, 1.2], [198.2, 213, 620, 1.1]], 4), GOLD_LT, () => 'head', FRAME);

// ---------------------------------------------------------------- jacket over the V-striped shirt
const coat = loft([[272, CX, 38, 590, 640], [280, CX, 58, 583, 648], [292, CX, 64, 577, 656], [306, CX, 61, 575, 662], [326, CX, 58, 575, 669], [345, CX, 55, 576, 671], [370, CX, 55.5, 578, 672], [388, CX, 55, 579, 671], [402, CX, 53.5, 580, 670]], 4);
const hemY = (x: number, z: number) => (z > 625 ? (x < CX ? lerp(429, 441, smooth(108, 156, x)) : lerp(441, 414, smooth(170, 216, x))) : lerp(431, 419, smooth(112, 212, x)));
const tee = loft([[276, CX, 34, 600, 650], [290, CX, 46, 590, 655], [310, CX, 52, 582, 660.5], [345, CX, 50.5, 581, 667.5], [388, CX, 50.5, 583, 667.5], [404, CX, 49.5, 584, 667.5], [424, CX, 52, 585, 668.5], [446, CX, 55, 585, 669]], 3);
const strings: P[][] = [[[143, 288], [151, 288], [151, 334], [150, 345], [144, 345], [143, 334]], [[174, 288], [182, 288], [182, 334], [180, 345], [174, 345], [174, 334]]];
add(both(tee, { f: (x, y, z) => Math.max(y - hemY(x, z), z > 625 ? 291.5 - 8 * Math.min(1, x0(x) / 18) ** 2 - y : -9) }, 1), TEE, 'chest', { step: 1.4, rough: 0.85, err: 0.26, errLo: 1.8, decals: [
  front([104, 282, 222, 446], { min: 0.6, scale: 3, hide: strings, clip: [[[143, 284], [150, 285], [162, 291], [175, 285], [181, 284], [181, 402], [212, 403], [214, 412], [188, 424], [187, 432], [170, 440], [150, 440], [111, 427], [118, 403], [143, 403]]] }),
  back([770, 396, 892, 446], { min: 0.6, scale: 3, clip: [[[784, 403], [878, 403], [882, 428], [850, 426], [820, 420], [782, 415]]] })] });
const open: F = (x, _y, z) => Math.max(x0(x) - 19.5, 640 - z);
const jacketArt = [
  front([84, 270, 240, 404], { min: 0.6, scale: 3, clip: [[[116, 277], [130, 290], [138, 295], [140, 402], [109, 398], [107, 362], [105, 330], [98, 304], [92, 288]], [[187, 298], [194, 292], [208, 280], [216, 277], [233, 288], [226, 304], [221, 330], [217, 362], [217, 398], [184, 401], [183, 350]]] }),
  back([752, 270, 908, 404], { min: 0.6, scale: 3, clip: [[[761, 286], [779, 276], [795, 291], [812, 304], [830, 309], [848, 304], [866, 291], [881, 276], [899, 286], [893, 306], [888, 330], [884, 350], [885, 399], [776, 399], [777, 350], [772, 330], [767, 306]]] })];
const body = cut(cut(coat, { f: open }, 1.4), { f: (x, y, z) => Math.max((y - 299 + (x0(x) - 16) * 0.8) * 0.78, 628 - z, x0(x) - 42) }, 1.4);
add(cut(body, inflate(coat, -4)), CREAM, 'chest', { step: 1.4, rough: 0.6, err: 0.26, errLo: 1.9, decals: jacketArt });
/** A flat piece lying on the jacket, cut to its drawn outline. */
const on = (p: P[], out: number, lo: number, hi: number, e = 0.6): Solid => both(slab(p, 'z', lo, hi, e), { f: (x, y, z) => { const d = coat.f(x, y, z); return Math.max(d - out, -d - 1.6); } });
const lay = (p: P[], c: string, out: number, o: Partial<Part> = {}) => add(on(p, out, 630, 700), c, 'chest', { step: 0.95, rough: 0.35, metal: 0.25, err: 0.2, errLo: 1, decals: [jacketArt[0]], ...o });
lay([[111, 304], [136, 290], [142, 291], [142, 354], [138, 358], [126, 331]], GOLD, 2.4);
lay([[182.5, 292], [190, 290], [201, 296], [211, 280], [219, 282], [218, 298], [207, 318], [192, 344], [184, 360], [182.5, 356]], GOLD, 2);
lay([[187, 336], [190, 322], [190, 311], [196, 300], [206, 290], [219, 281.5], [219, 293], [214, 305], [205, 316], [199, 322], [191, 327]], GOLD_LT, 4.2);
lay([[110, 379], [122, 360], [127, 362], [115, 381]], GOLD, 1.8); lay([[199, 361], [203, 359], [215.5, 377], [213, 380]], GOLD, 1.8);
const sunny = (cx: number, cy: number, r: number): P[] => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.66 : r; return [cx + Math.cos(a) * q * 0.82, cy + Math.sin(a) * q]; });
lay(sunny(208.5, 338, 11.5), GOLD_LT, 3.4);
const compass: P[] = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, q = i % 2 ? 14 : i % 4 ? 28 : 37; return [CX - Math.cos(a) * q, 340 + Math.sin(a) * q]; });
add(union(on(compass, 1.8, 560, 620), on(([[822, 354], [823, 340], [832, 328], [846, 315], [872, 301], [868, 318], [856, 333], [840, 345], [828, 349]] as P[]).map(([x, y]) => [CX - (x - BACK), y]), 3.4, 560, 620)), GOLD, 'chest', { step: 0.95, rough: 0.35, metal: 0.25, err: 0.2, errLo: 1, decals: [jacketArt[1]] });
const yokeArt = [front([84, 270, 240, 306], { min: 0.6, scale: 3, clip: [[[99, 288], [112, 281], [109, 287], [116, 291], [103, 297]], [[228, 289], [222, 284], [222, 295], [225, 297]]] }), back([752, 270, 908, 308], { min: 0.6, scale: 3, clip: [[[768, 287], [778, 281], [792, 291], [787, 297], [772, 299]], [[892, 287], [882, 281], [868, 291], [873, 297], [888, 299]]] })];
pair(band(coat, 1.8, (x, y, z) => Math.max(y - lerp(lerp(293, 302, smooth(46, 60, x0(x))), 304, smooth(630, 606, z)), 33 - x0(x), x0(x) - 69 + (y - 285) * 0.35)), GOLD, () => 'chest', { step: 1.1, rough: 0.38, metal: 0.25, errLo: 1.6, decals: yokeArt });
add(cut(band(coat, 1.9, (_x, y) => Math.max(388.5 - y, y - 402), 4), { f: open }), GOLD, 'chest', { step: 1.1, rough: 0.38, metal: 0.25, errLo: 1.1, decals: jacketArt });
add(union(rbox([185.5, 395, 673], [2.4, 4, 1.6], 0.8), rbox([186, 405, 673.4], [3.4, 6.6, 1.5], 1)), GOLD_LT, 'chest', { step: 0.8, rough: 0.3, metal: 0.4, errLo: 1 });

// ---------------------------------------------------------------- hood: a wide roll around the neck and a heavy bag behind it
const lipAt = (z: number) => (z < 601 ? lerp(249, 252, smooth(565, 601, z)) : z < 628 ? lerp(252, 261, (z - 601) / 27) : z < 650 ? lerp(261, 285, ((z - 628) / 22) ** 1.25) : lerp(285, 300, (z - 650) / 10));
const gapAt = (y: number) => (y < 262 ? 36 : y < 282 ? lerp(36, 23, (y - 262) / 20) : lerp(23, 15.5, Math.min(1, (y - 282) / 11)));
const roll = loft([[244, CX, 36, 576, 634], [252, CX, 43, 572.5, 640], [260, CX, 46.5, 571, 645], [267, CX, 51, 566, 650], [275, CX, 54, 563, 655], [284, CX, 45, 562, 661], [292, CX, 35, 565, 665], [300, CX, 25, 569, 666], [307, CX, 14, 574, 665]], 3);
const folds: F = (x, y, z) => 1.5 * Math.sin((y - 0.0045 * (x - CX) ** 2) * 0.33 + 1.2) * smooth(612, 588, z);
const mouth: F = (x, y, z) => Math.max(lipAt(z) - y, z > 626 ? gapAt(y) - x0(x) : -9);
const hoodArt = [
  front([104, 244, 222, 300], { min: 0.8, scale: 3, clip: [[[116, 264], [125, 266], [138, 279], [147, 289], [146, 294], [130, 284], [111, 273]], [[208, 264], [199, 266], [186, 279], [178, 289], [179, 294], [194, 284], [215, 273]]] }),
  back([774, 244, 888, 308], { min: 0.6, scale: 3, clip: [[[808, 250], [830, 247], [853, 250], [871, 257], [877, 266], [880, 273], [862, 291], [848, 300], [830, 304], [812, 300], [797, 291], [780, 273], [787, 260], [790, 256]]] }),
  side([590, 246, 690, 306], { min: 0.3, scale: 3, clip: [[[648, 252], [674, 251], [678, 264], [684, 282], [679, 299], [673, 301], [666, 285], [655, 275], [640, 271], [620, 276], [601, 287], [604, 278], [622, 264]]] })];
add(both(cut(bump(roll, folds), inflate(roll, -7)), { f: mouth }, 2.4), CREAM, 'chest', { step: 1.4, rough: 0.72, err: 0.24, errLo: 2.4, decals: hoodArt, guide: roll });
const lining = inflate(roll, -5);
add(both(cut(lining, inflate(roll, -10)), { f: (x, y, z) => Math.max(lipAt(z) + 3 - y, z > 622 ? gapAt(y) - 5 - x0(x) : -9) }, 1.5), '#c79a3f', 'chest', { step: 1.4, rough: 0.6, errLo: 1.8 });
pair(strand([[178, 291, 663.5, 2.5], [178.6, 305, 666.5, 2.3], [178.4, 332, 672, 2.2]], 4), CREAM, () => 'chest', { step: 0.8, rough: 0.7, errLo: 1 });
pair(cap([178.3, 333, 672.2], [178.2, 342, 672.8], 1.7), GOLD, () => 'chest', { step: 0.8, rough: 0.35, metal: 0.3, far: false });

// ---------------------------------------------------------------- arms
const sleeve = loft([[281, CX + 61, 10, 592, 614], [290, CX + 63, 15.5, 584, 624], [304, CX + 66, 18, 579.5, 630], [322, CX + 71, 18.8, 579, 629], [345, CX + 78.5, 19.5, 578.5, 627], [362, CX + 82, 20, 578.5, 625], [380, CX + 86, 17, 582, 626]], 4);
const sleeveClip: P[] = [[93, 288], [98, 304], [103, 330], [105, 356], [98, 374], [84, 367], [63, 360], [68, 346], [78, 326], [84, 304]], hexA: P[] = [[82, 302], [90, 313], [84, 332], [72, 337], [66, 330]], sleeveBack: P[] = [[762, 290], [768, 310], [774, 330], [773, 358], [766, 377], [748, 376], [732, 368], [732, 350], [741, 334], [751, 304]], hexB: P[] = [[750, 302], [757, 313], [750, 332], [738, 337], [734, 330]];
const mb = (p: P[]): P[] => p.map(([x, y]) => [2 * BACK - x, y]);
const outer = side([612, 280, 678, 384], { min: 0.6, scale: 3, clip: [[[624, 300], [634, 288], [645, 285], [656, 289], [665, 300], [668, 330], [668, 362], [660, 370], [647, 384], [646, 366], [626, 367], [623, 340]]] });
pair(sleeve, CREAM, armW, { step: 1.7, rough: 0.62, err: 0.28, errLo: 3, decals: [
  front([56, 280, 116, 384], { min: 1.5, scale: 3, hide: [hexA], clip: [sleeveClip] }), front([208, 280, 268, 384], { min: 1.5, scale: 3, hide: [flip(hexA)], clip: [flip(sleeveClip)] }),
  back([724, 280, 786, 384], { min: 1.5, scale: 3, hide: [hexB], clip: [sleeveBack] }), back([874, 280, 936, 384], { min: 1.5, scale: 3, hide: [mb(hexB)], clip: [mb(sleeveBack)] }), outer] });
const hex: P[] = [[632, 311], [646, 300], [659, 308], [659, 326], [648, 334], [633, 326]];
pair(band(sleeve, 1.7, (x, y, z) => Math.max(slab(hex.map(([a, b]) => [Z(a), b]), 'x', CX + 60, CX + 120, 0.5).f(x, y, z), CX + 66 - x)), GOLD, armW, { step: 0.9, rough: 0.35, metal: 0.25, errLo: 1, decals: [side([629, 297, 662, 337], { min: 0.6, scale: 4, trim: 1, clip: [hex] })] });
// Turned-back cuff with its open notch, slanting down toward the body.
const cuffRing = loft([[358, CX + 84, 20.5, 577, 628], [380, CX + 88, 22, 576, 629.5], [394, CX + 91, 19.5, 579, 630], [406, CX + 91.5, 17.5, 582, 630]], 3);
const cuff = cut(both(cuffRing, { f: (x, y) => Math.max(372 - (x - CX - 88) * 0.42 - y, y - 398 + (x - CX - 91) * 0.28) }, 2), { f: (x, y, z) => Math.max(slab([[Z(662), 356], [Z(660), 370], [Z(649), 389], [Z(647), 356]], 'x', 0, 400, 0.5).f(x, y, z), CX + 96 - x) });
pair(cuff, GOLD, (s) => `fore${s}`, { step: 1.1, rough: 0.34, metal: 0.25, err: 0.22, errLo: 1.4, decals: [
  side([612, 358, 678, 410], { min: 1, scale: 3, clip: [[[621, 373], [647, 367], [648, 389], [660, 372], [671, 382], [664, 398], [660, 404], [640, 395], [621, 392]]] }),
  front([50, 358, 102, 406], { min: 0.8, scale: 3, clip: [[[62, 364], [80, 370], [98, 384], [93, 401], [78, 396], [58, 391], [57, 366]]] }), front([222, 358, 278, 406], { min: 0.8, scale: 3, clip: [[[263, 364], [245, 370], [229, 384], [236, 401], [250, 396], [272, 391], [268, 366]]] }),
  back([718, 358, 772, 406], { min: 0.8, scale: 3, clip: [[[724, 368], [740, 377], [767, 382], [759, 400], [740, 399], [723, 390]]] }), back([888, 358, 942, 406], { min: 0.8, scale: 3, clip: [mb([[724, 368], [740, 377], [767, 382], [759, 400], [740, 399], [723, 390]])] })] });
pair(loft([[384, CX + 91, 15, 588, 624], [402, CX + 93.5, 14.5, 594, 627], [418, CX + 97, 11.8, 603, 630], [432, CX + 98.5, 11.5, 607, 634]], 4), SKIN, (s) => `fore${s}`, { step: 1.3, rough: 0.62, errLo: 1.8, decals: [side([600, 394, 662, 424], { min: 0.6, scale: 3, trim: 2, clip: [[[623, 398], [640, 401], [653, 406], [642, 422], [619, 418]]] })] });
pair(loft([[420, CX + 97.8, 13.8, 603, 635], [435, CX + 98.5, 14, 606, 638]], 3), LEATHER, (s) => `fore${s}`, { step: 1.1, rough: 0.7, errLo: 1.5, decals: [side([606, 418, 646, 444], { min: 0.8, scale: 3, clip: [[[614, 424], [640, 432], [637, 442], [611, 434]]] })] });
// Fingerless glove, back of the hand outward, fingers curled around a grip.
const hx = CX + 99, handArt = side([596, 434, 642, 486], { min: 0.6, scale: 4, clip: [[[614, 437], [636, 443], [635, 470], [629, 478], [606, 478], [600, 470], [600, 452]]] });
pair(blend(4, loft([[433, hx, 11, 608, 638], [448, hx + 0.5, 12, 609, 645], [462, hx, 11.5, 612, 648], [472, hx - 1, 9.5, 613, 648]], 3), cap([hx - 8, 446, 641], [hx - 13, 458, 648], 5.4, 5)), LEATHER, (s) => `fore${s}`, { step: 1, rough: 0.7, err: 0.2, decals: [handArt] });
for (const [i, d] of [-13, -4.4, 4.4, 13].entries()) {
  const z = 630.5 + d, r = i === 0 ? 4 : 4.5;
  pair(cap([hx + 2.4, 466, z], [hx + 1, 474, z + 1], r + 0.9), LEATHER, (s) => `fore${s}`, { step: 0.9, rough: 0.7, decals: [handArt] });
  pair(strand([[hx + 0.6, 475, z + 1, r + 0.3], [hx - 3, 482.5, z + 2, r + 0.2], [hx - 9, 483, z + 2, r - 0.1], [hx - 11, 477, z + 1, r - 0.4]], 3), SKIN, (s) => `fore${s}`, { step: 0.9, rough: 0.62 });
  pair(ell([hx + 8, 465.5, z], [2, 3.6, 2.5]), GOLD_LT, (s) => `fore${s}`, { step: 0.7, rough: 0.35, metal: 0.3, far: false });
}
pair(strand([[hx - 12, 457, 648, 4.6], [hx - 14, 468, 651, 4.2], [hx - 13, 476, 650, 3.6]], 3), SKIN, (s) => `fore${s}`, { step: 0.9, rough: 0.62 });

// ---------------------------------------------------------------- trousers
const leg = loft([[462, CX + 29, 28, 590, 662], [480, CX + 31.5, 28.5, 595, 658], [500, CX + 35, 28, 596, 653], [520, CX + 40, 26.5, 596, 650], [534, CX + 40.5, 26, 594, 650], [548, CX + 43.5, 23.5, 597, 646], [562, CX + 46.5, 23.5, 591, 641], [580, CX + 48, 27, 584.5, 638], [596, CX + 49.5, 24, 585, 635], [604, CX + 49, 20.5, 587, 632], [609, CX + 50, 16.6, 590, 628], [621, CX + 50, 15.4, 591, 626]], 3);
const seat = loft([[416, CX, 50, 588, 664], [440, CX, 54, 587, 666], [460, CX, 58.5, 588, 664], [478, CX, 56, 594, 659], [490, CX, 40, 602, 650]], 4);
const legs = blend(6, seat, leg, { f: (x, y, z) => leg.f(2 * CX - x, y, z), b: [2 * CX - leg.b[3], leg.b[1], leg.b[2], 2 * CX - leg.b[0], leg.b[4], leg.b[5]] });
const pouchF: P[] = [[88, 462], [110, 462], [110, 520], [88, 520]], pouchB: P[] = [[753, 464], [776, 464], [776, 518], [753, 518]];
const legsArt = [
  front([84, 414, 240, 624], { min: 1, scale: 3, hide: [pouchF, flip(pouchF), [[208, 412], [232, 412], [232, 457], [208, 457]]], clip: [[[111, 432], [140, 440], [170, 442], [190, 434], [214, 420], [222, 452], [226, 480], [228, 520], [230, 532], [227, 545], [231, 562], [236, 578], [234, 598], [230, 606], [228, 620], [198, 620], [195, 606], [190, 598], [186, 580], [186, 555], [177, 538], [172, 505], [164, 480], [160, 480], [153, 505], [149, 538], [140, 556], [143, 580], [138, 600], [130, 608], [128, 620], [100, 619], [98, 607], [93, 597], [92, 578], [98, 560], [100, 540], [98, 525], [103, 480], [106, 452]]] }),
  back([752, 414, 908, 626], { min: 1, scale: 3, hide: [pouchB, mb(pouchB), [[762, 412], [788, 412], [788, 455], [762, 455]]], clip: [[[790, 420], [830, 428], [882, 436], [886, 458], [890, 480], [895, 520], [896, 532], [894, 545], [900, 570], [902, 580], [900, 600], [896, 608], [896, 618], [868, 621], [864, 608], [857, 600], [853, 582], [854, 556], [846, 538], [840, 505], [832, 480], [828, 480], [820, 505], [814, 538], [806, 556], [807, 582], [802, 602], [796, 608], [793, 621], [764, 618], [763, 607], [758, 598], [758, 580], [765, 556], [768, 540], [765, 530], [768, 516], [774, 480], [778, 440]]] }),
  side([578, 414, 668, 626], { inner: true, min: 0.4, scale: 3, hide: [[[570, 420], [645, 420], [645, 522], [570, 522]]], clip: [[[646, 422], [660, 428], [660, 450], [652, 480], [651, 515], [653, 530], [650, 544], [653, 556], [662, 578], [662, 600], [657, 608], [656, 621], [624, 621], [622, 608], [616, 600], [614, 584], [611, 570], [600, 545], [600, 520], [612, 500]]] })];
add(legs, PANTS, pantsW, { step: 1.7, rough: 0.85, err: 0.34, errLo: 2.8, decals: legsArt });
// Belt, braces and thigh straps stand off the cloth, painted from the sheet.
const beltAt = (x: number) => lerp(434, 430, smooth(100, 220, x)), strapOpt = { step: 1.3, rough: 0.42, metal: 0.15, errLo: 1.6 };
const strapF: P[] = [[126, 492], [153, 497], [151, 506], [126, 502]], strapB: P[] = [[778, 490], [819, 498], [817, 506], [778, 499]], brace: P[] = [[125.5, 442], [132, 442], [124, 482], [117, 482]];
add(band(seat, 2.2, (x, y, z) => Math.max(Math.abs(y - beltAt(x)) - 7, z > 625 ? hemY(x, z) - 4 - y : -9)), BELT, 'hips', { ...strapOpt, decals: [back([768, 414, 892, 448], { min: 0.8, scale: 3, clip: [[[790, 425], [830, 425], [882, 434], [880, 441], [856, 437], [790, 433]]] })] });
pair(band(legs, 1.9, (x, y, z) => Math.max(Math.abs(x - lerp(195, 203.8, (y - 440) / 42)) - 5.2, 430 - y, y - 492, 620 - z)), BELT, legW, { ...strapOpt, decals: [front([106, 426, 140, 494], { min: 0.8, scale: 3, clip: [brace] }), front([184, 426, 218, 494], { min: 0.8, scale: 3, clip: [flip(brace)] })] });
pair(cut(rbox([196, 446, 667.5], [6.6, 5, 1.8], 1.4), rbox([196, 446, 667], [4, 2.6, 6], 0.6)), STEEL, legW, { step: 0.8, rough: 0.35, metal: 0.4, far: false });
pair(band(legs, 2, (x, y, z) => Math.max(Math.abs(y - 500 + (x - CX - 25) * (z > 625 ? 0.14 : 0.2)) - 6.4, CX + 5 - x)), BELT, legW, { ...strapOpt, decals: [front([90, 482, 160, 512], { min: 0.8, scale: 3, clip: [strapF] }), front([164, 482, 234, 512], { min: 0.8, scale: 3, clip: [flip(strapF)] }), back([758, 482, 828, 512], { min: 0.8, scale: 3, clip: [strapB] }), back([832, 482, 902, 512], { min: 0.8, scale: 3, clip: [mb(strapB)] })] });
pair(rbox([205.5, 495.5, 654], [6.6, 8.6, 3], 1.4), STEEL, (s) => `thigh${s}`, { step: 0.9, rough: 0.35, metal: 0.35, errLo: 1.2, decals: [front([112, 484, 126, 506], { min: 0.8, scale: 4, trim: 1 }), front([198, 484, 213, 506], { min: 0.8, scale: 4, trim: 1 })] });
pair(band(legs, 1.7, (x, y, z) => Math.max(Math.abs(y - 549 + (z - 620) * 0.05) - 6.6, CX + 18 - x)), '#3a302a', legW, { step: 1.2, rough: 0.7, errLo: 1.2, decals: [side([596, 538, 656, 562], { inner: true, min: 0.4, clip: [[[621, 546], [650, 543], [653, 555], [622, 559]]] }), back([762, 536, 812, 564], { min: 0.8, clip: [[[767, 543], [807, 548], [805, 558], [766, 553]]] }), back([848, 536, 900, 564], { min: 0.8, clip: [mb([[767, 543], [807, 548], [805, 558], [766, 553]])] })] });
// Pouches: one per thigh, one on the hero's left hip.
const pouch = (cx: number, cy: number, cz: number, hy: number, hz: number, w: number) => union(rbox([cx, cy, cz], [w, hy, hz], 3.4), rbox([cx + 1, cy - hy * 0.52, cz], [w + 0.6, hy * 0.5, hz + 0.9], 2.6));
pair(pouch(CX + 63.5, 491, Z(624.5), 26.5, 16.5, 9.6), BELT, (s) => `thigh${s}`, { step: 1.2, rough: 0.48, metal: 0.1, errLo: 1.6, decals: [
  side([604, 460, 646, 522], { min: 1, scale: 4, clip: [[[610, 482], [639, 482], [639, 517], [610, 517]]] }), front([84, 460, 112, 520], { min: 0.8, clip: [[[91, 470], [97, 465], [107, 468], [103, 514], [93, 512]]] }), front([213, 460, 241, 520], { min: 0.8, clip: [flip([[89, 470], [95, 465], [107, 468], [103, 514], [90, 512]])] }),
  back([750, 460, 780, 520], { min: 0.8, clip: [[[762, 468], [774, 470], [768, 515], [758, 513]]] }), back([880, 460, 910, 520], { min: 0.8, clip: [mb([[762, 468], [774, 470], [768, 515], [758, 513]])] })] });
pair(rbox([CX + 74, 497, Z(626)], [1.4, 7.6, 3.6], 0.8), STEEL, (s) => `thigh${s}`, { step: 0.8, rough: 0.35, metal: 0.35, far: false });
add(pouch(CX + 57, 435, 630, 20, 14, 9.6), BELT, 'hips', { step: 1.2, rough: 0.48, metal: 0.1, errLo: 1.6, decals: [front([206, 412, 234, 458], { min: 0.8, clip: [[[212, 420], [226, 418], [229, 450], [216, 452]]] }), back([762, 412, 790, 458], { min: 0.8, clip: [[[770, 419], [785, 418], [780, 451], [768, 449]]] })] });
// Faceted knee pads in a dark rim.
const knee: P[] = [[196, 553], [201, 535], [207, 531], [220, 530], [227, 541], [226, 558], [220, 571], [206, 574], [199, 566]], kneeArt = [front([94, 526, 134, 578], { min: 0.6, scale: 4, trim: 1 }), front([192, 526, 230, 578], { min: 0.6, scale: 4, trim: 1 })];
const pad = (out: number, g: number) => both(inflate(slab(knee, 'z', 634, 700, 1), g), { f: (x, y, z) => Math.max(leg.f(x, y, z) - out, -leg.f(x, y, z) - 1) }, 2.4);
pair(pad(3.6, 0.4), '#5b554f', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.5, errLo: 1.1, decals: kneeArt });
pair(pad(7, -3.4), GOLD, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.3, metal: 0.25, errLo: 1, decals: kneeArt });

// ---------------------------------------------------------------- high-top sneakers, turned out as drawn
const FX = 217, toe = (s: Solid) => turnY(s, FX, 606, 0.27);
pair(loft([[614, FX - 1, 13, 594, 622], [646, FX - 1, 13, 594, 622]], 2), SKIN, (s) => `shin${s}`, { step: 1.4, rough: 0.62, errLo: 2 });
const shoeArt = [
  front([60, 618, 138, 706], { min: 1.6, scale: 3 }), front([188, 618, 266, 706], { min: 1.6, scale: 3 }), back([734, 622, 800, 706], { min: 1.6, scale: 3 }), back([860, 622, 926, 706], { min: 1.6, scale: 3 }),
  side([558, 620, 674, 706], { inner: true, scale: 3, clip: [[[616, 628], [628, 630], [631, 638], [659, 636], [661, 655], [666, 685], [668, 697], [640, 701], [610, 699], [585, 701], [566, 692], [566, 680], [576, 673], [598, 663], [612, 650]]] })];
const shoe = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.4, rough: 0.5, err: 0.24, errLo: 2, decals: shoeArt, ...o });
const upper = blend(8, loft([[637, FX, 19.5, 587, 629], [652, FX, 19.5, 586, 634], [668, FX, 20, 582, 646], [694, FX, 21, 581, 656]], 3), ell([FX, 678, 642], [18, 16, 26]), ell([FX + 1, 689, 662], [22.5, 17.5, 23]));
shoe(cut(both(upper, { f: (_x, y) => y - 692 }), { f: (x, y, z) => Math.max(Math.hypot(x - FX, (z - 607) * 0.85) - 15, y - 646) }), CREAM);
shoe({ f: (x, y, z) => { const t = smooth(605, 662, z), c = Math.max(602, Math.min(663, z)), a = Math.hypot((x - FX) * (21 / lerp(20.5, 23.5, t)), z - c) - 20.5, b = Math.abs(y - 693.5) - 7.5; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 27, 684, 578, FX + 27, 703, 687] }, GOLD);
shoe({ f: (x, y, z) => rbox([FX, 635, 0], [11.5, 12.5, 5], 3).f(x, y, z - 627.5 - (y - 635) * 0.25), b: [FX - 13, 620, 616, FX + 13, 650, 640] }, CREAM);
shoe(band(upper, 1.8, (_x, y, z) => Math.abs(y - 655 + (z - 640) * 0.35 + 6) - 6 + Math.max(0, 604 - z) * 2, 3), GOLD, { rough: 0.36, metal: 0.2, errLo: 1.1 });

carbine(B, SOLE, 0.72);
export default { name: 'ceba-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
