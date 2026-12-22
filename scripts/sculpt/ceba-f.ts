import { band, blend, both, bump, cap, cut, ell, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, turnY, union, type F, type Ring, type Solid } from './sdf.ts';
import type { Part, Sculpt } from './mesh.ts';
import { connectNeck, jawShade, makeBuilder, refinedEar } from './parts.ts';
import { brushes } from './sheet.ts';
import { carbine, round } from './ceba-m.ts';

// Sheet-painted fighter (docs/SCULPTING.md section 0). Same outfit and construction as ceba-m, every size measured on her own sheet.
const CX = 186, BACK = 868, AZ = 650, SOLE = 681, SCALE = 0.0053;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, { front, side, back } = brushes('ceba-f', CX, AZ, BACK);
type P = [number, number];
/** The same outline on the figure's other side, in the front and in the back view. */
const flip = (p: P[]): P[] => p.map(([x, y]) => [2 * CX - x, y]), mb = (p: P[]): P[] => p.map(([x, y]) => [2 * BACK - x, y]);

const SKIN = '#cd8658', HAIR = '#2c2524', CREAM = '#ded6c7', GOLD = '#d3a243', GOLD_LT = '#dcb558', BELT = '#bb8c3b', TEE = '#262628', PANTS = '#2a2f3d', LEATHER = '#47362c', STEEL = '#8d8a88', LENS = '#2b2016';
const armW = B.armW(296, 376), legW = B.legW(464, 536), pantsW = B.pantsW(464, 536);

// ---------------------------------------------------------------- head
const skull = loft([[166, CX, 20, 626, 680], [184, CX, 33, 610, 693.5], [200, CX, 35, 606, 697], [214, CX, 34.2, 607, 697], [226, CX, 33, 612, 696.5], [238, CX, 29.8, 624, 696], [248, CX, 24, 640, 694.5], [256, CX, 17.2, 656, 692], [262, CX, 10.5, 668, 689.5], [266.5, CX, 5, 676, 686]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 18, 219, 703], [11, 7, 8]), 5), ell([CX + 18, 219, 703], [11, 7, 8]), 5),
  cap([CX, 221, 694.5], [CX, 233, 698], 2, 3.2), ell([CX, 236, 698], [5.6, 3.6, 4.4]), ell([CX, 248, 693.6], [8, 3.2, 3.4]), ell([CX, 259, 688], [6.4, 4.4, 4.2]));
// Her glasses sit low: brows, lashes and the top of the eyes stay in the paint, everything from the rim down is left to the real glasses.
const drawnGlasses: P[][] = [[[148, 220], [164, 219.5], [181, 221], [192, 221], [208, 219.5], [225, 220], [223, 227], [219, 234], [212, 237.5], [203, 237.5], [196, 233], [191, 223], [182, 223], [177, 233], [170, 237.5], [161, 237.5], [154, 234], [150, 227]]];
const neck: Ring[] = [[244, CX, 16, 626, 664], [263, CX, 15, 622, 663], [282, CX, 19, 621, 669], [302, CX, 25, 621, 678]];
add(connectNeck(face, neck, 4.8), SKIN, (_x, y) => ['chest', 'head', smooth(298, 262.5, y)], { step: 1.1, rough: 0.6, err: 0.16, errLo: 1.2, decals: [
  front([148, 176, 226, 270], { hd: true, min: 0.5, scale: 9, trim: 1.0, fade: 1.5, hide: drawnGlasses, clip: [[[175, 185], [186, 181], [204, 181], [213, 187], [218, 196], [221, 207], [222, 217], [219, 228], [214, 239], [206, 250], [197, 258], [186, 263], [175, 258], [166, 250], [159, 239], [154, 228], [150, 216], [152, 205], [159, 197], [169, 194], [174, 189]]] }),
  jawShade(CX, 264.5, 16)] });
pair(refinedEar([CX + 38, 224, 639], { rx: 5.2, ry: 12.2, rz: 8.4, female: true }), SKIN, () => 'head', { step: 0.95, rough: 0.62, err: 0.14, errLo: 1.3, decals: [side([627, 207, 652, 240], { min: 0.9, scale: 4, clip: [[[632, 222], [635, 213], [640, 211], [645, 217], [646, 228], [643, 235], [637, 233], [633, 228]]] })] });

// ---------------------------------------------------------------- long wavy hair: one volume with the face and ear cut free, then the drawn waves and flicks
const hairArt = [
  front([106, 138, 264, 290], { hd: true, trim: 6, hide: [[[155, 236], [217, 236], [226, 264], [146, 264]], [[234, 213], [241, 217], [243, 236], [235, 240]], [[126, 222], [134, 220], [134, 242], [128, 240]]], scale: 4, clip: [[[106, 138], [264, 138], [264, 278], [240, 277], [230, 262], [221, 256], [218, 241], [223, 239], [234, 226], [234, 213], [226, 210], [222, 212], [220, 199], [213, 185], [203, 178], [186, 176], [170, 180], [165, 192], [159, 202], [149, 211], [145, 220], [147, 232], [154, 242], [160, 252], [165, 258], [150, 261], [140, 270], [134, 281], [106, 281]]] }),
  back([792, 138, 944, 298], { trim: 6, hide: [[[810, 218], [819, 216], [819, 238], [811, 236]], [[918, 218], [927, 222], [926, 240], [918, 242]]], scale: 4, clip: [[[792, 138], [944, 138], [944, 281], [916, 278], [911, 270], [905, 283], [900, 273], [893, 288], [885, 270], [877, 291], [869, 284], [861, 294], [851, 275], [843, 288], [838, 270], [830, 280], [821, 268], [815, 279], [792, 279]]] }),
  side([568, 142, 704, 290], { trim: 6, hide: [[[586, 220], [597, 216], [595, 240], [587, 238]]], scale: 4, clip: [[[568, 142], [704, 142], [704, 182], [694, 187], [686, 181], [680, 194], [673, 204], [660, 213], [655, 217], [655, 231], [650, 222], [646, 211], [638, 207], [630, 210], [627, 224], [631, 235], [640, 240], [641, 254], [634, 260], [620, 263], [616, 275], [608, 269], [602, 276], [593, 282], [583, 275], [568, 275]]] }),
];
const edge: P[] = [[176, 730], [181, 690], [190, 683], [200, 677], [208, 669], [214, 655], [217, 633], [237, 630], [244, 639], [254, 641], [264, 635], [276, 624], [300, 616]]; // [y, how far forward the hair reaches at the side]
const reach = (y: number) => { let i = 0; while (i < edge.length - 2 && y > edge[i + 1][0]) i++; const [a, b] = [edge[i], edge[i + 1]]; return lerp(a[1], b[1], Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])))); };
const volume = loft([[144, 184, 8, 632, 664], [148, 183, 20, 619, 680], [156, 184, 33, 608, 694], [167, 185, 43.5, 601, 700], [180, 185.5, 49, 597.5, 700.5], [194, 185.5, 51, 595, 700], [212, 186, 51, 594, 697], [230, 187, 50, 592, 690], [246, 187, 51, 588, 680], [262, 186, 51, 584, 668], [274, 186, 46, 585, 650], [284, 186, 37, 590, 640]], 4);
const wave: F = (x, y, z) => { const a = Math.atan2(x - CX, 645 - z); return 1.5 * Math.sin(a * 9 + 1.6 * Math.sin(y * 0.09)) * smooth(196, 236, y); };
const capHair = both(bump(volume, wave), { f: (x, y, z) => (z - (y > 200 && x0(x) < 42 ? lerp(Math.min(628, reach(y)), reach(y), smooth(34, 42, x0(x))) : reach(y))) * 0.6 }, 3);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 206, 642], 0.5, 8, 1), both2 = (...p: [number, number, number, number][]) => [lk(...p), lk(...p.map(([x, y, z, w]) => [2 * CX - x, y, z, w] as [number, number, number, number]))];
const mop = union(capHair, // every clump starts inside the volume and only its wave and tip come out
  lk([206, 177, 686, 5], [188, 164, 698, 13], [162, 172, 693, 14], [147, 193, 673, 12], [137, 209, 646, 8], [117, 210, 626, 0]), lk([206, 178, 686, 5], [221, 172, 681, 11], [232, 190, 662, 11], [236, 212, 632, 8], [242, 227, 624, 5.5], [239, 239, 622, 0]),
  lk([206, 172, 684, 5], [194, 153, 673, 12], [184, 151, 648, 12], [182, 168, 616, 3]), lk([202, 172, 686, 5], [172, 159, 682, 13], [153, 168, 660, 13], [144, 196, 636, 3]), lk([208, 170, 680, 5], [220, 164, 662, 12], [229, 178, 636, 12], [226, 204, 614, 3]),
  lk([150, 200, 632, 6], [135, 218, 626, 7.5], [126, 231, 624, 5.5], [133, 245, 624, 0]), lk([152, 222, 622, 6], [142, 242, 620, 11], [133, 257, 618, 7], [118, 251, 616, 0]), lk([152, 242, 614, 6], [134, 260, 614, 10], [127, 271, 614, 7], [133, 282, 616, 0]),
  lk([222, 222, 620, 6], [232, 242, 619, 10], [243, 254, 618, 6], [255, 247, 616, 0]), lk([222, 242, 614, 6], [239, 259, 614, 10], [246, 270, 614, 6], [240, 281, 616, 0]),
  lk([172, 214, 608, 5], [171, 237, 592, 12], [169, 252, 583, 8], [168, 243, 573, 0]), lk([204, 246, 604, 5], [205, 260, 586, 11], [204, 271, 580, 8], [205, 279, 574, 0]),
  ...([[222, 281], [209, 288], [194, 295], [178, 292], [161, 289], [149, 283]] as P[]).map(([x, y], i) => lk([x - 2, y - 56, 612, 5], [x + (i % 2 ? 4 : -4), y - 33, 592 + Math.abs(x - CX) * 0.3, 11], [x + (i % 2 ? -2 : 2), y - 13, 587 + Math.abs(x - CX) * 0.3, 8], [x, y, 588 + Math.abs(x - CX) * 0.35, 0])),
  ...both2([CX + 40, 232, 614, 5], [CX + 49, 251, 614, 10], [CX + 49, 265, 614, 7], [CX + 46, 277, 618, 0]), ...both2([CX + 33, 206, 655, 4], [CX + 35, 220, 655, 4], [CX + 33, 235, 657, 0]));
add(mop, HAIR, (_x, y) => ['head', 'chest', 0.55 * smooth(256, 292, y)], { step: 1.3, rough: 0.5, err: 0.28, errLo: 2.6, decals: hairArt, guide: capHair });

// ---------------------------------------------------------------- sunglasses: solid dark lenses in a gold frame, bowed around the face
const bow = (x: number) => 701.5 - (x0(x) / 36) ** 2 * 14;
const rim = round([[194, 219.4], [199, 216.8], [211, 216.3], [221.5, 217.4], [221.6, 224], [218.6, 231.6], [212, 235.4], [203.5, 235.4], [197.5, 231.6], [194.6, 225]]);
const pane = slab(rim, 'z', 660, 720, 0.5), sheet = (s: Solid, off: number, t: number): Solid => ({ f: (x, y, z) => Math.max(s.f(x, y, z), (Math.abs(z - bow(x) - off) - t) * 0.86), b: [s.b[0], s.b[1], 680, s.b[3], s.b[4], 706] });
const lens = sheet(inflate(pane, -0.4), 0, 1), frame = sheet(cut(inflate(pane, 0.9), inflate(pane, -1.1)), 0.2, 1.4);
const inside = (p: P[]) => { const c = p[0][0] > CX ? 208 : 164; return p.map(([x, y]) => [lerp(c, x, 0.86), lerp(225, y, 0.84)] as P); };
const lensArt = [front([147, 211, 181, 238], { hd: true, min: 0.2, scale: 9, trim: 0.6, clip: [inside(flip(rim))] }), front([191, 211, 225, 238], { hd: true, min: 0.2, scale: 9, trim: 0.6, clip: [inside(rim)] })];
pair(lens, LENS, () => 'head', { step: 0.8, rough: 0.1, errLo: 0.8, decals: lensArt });
const FRAME = { step: 0.7, rough: 0.28, metal: 0.4, err: 0.14, errLo: 0.8 };
pair(frame, GOLD_LT, () => 'head', FRAME);
add(strand([[179, 221.4, bow(179), 1.3], [CX, 219.6, 702.4, 1.3], [193, 221.4, bow(193), 1.3]], 4), GOLD_LT, 'head', FRAME);
pair(strand([[221, 218.4, 686.5, 1.6], [224.5, 218.2, 681, 1.6], [225, 216.5, 668, 1.4], [224.5, 214.5, 650, 1.2]], 4), GOLD_LT, () => 'head', FRAME);

// ---------------------------------------------------------------- cropped jacket over the V-striped top, bare midriff
const coat = loft([[275, CX, 32, 616, 654], [283, CX, 50, 610, 666], [294, CX, 58, 606, 678], [306, CX, 56, 605.5, 687], [322, CX, 52.5, 606, 695], [340, CX, 50, 607, 696], [360, CX, 49, 609, 694], [374, CX, 49, 610, 692.5], [386, CX, 47.5, 611, 692]], 4);
const tee = loft([[280, CX, 30, 624, 668], [294, CX, 42, 614, 676.5], [308, CX, 45.5, 610, 684], [324, CX, 46, 610, 691], [345, CX, 45, 611, 692], [372, CX, 44.5, 613, 689.5], [384, CX, 44, 614, 688.5]], 2);
const strings: P[][] = [[[167, 293], [175, 293], [175, 330], [174, 338], [168, 338], [167, 330]], [[197, 293], [206, 293], [206, 330], [204, 339], [198, 339], [197, 330]]];
add(both(tee, { f: (x, y, z) => (z > 640 ? 297.5 - 5.5 * Math.min(1, x0(x) / 18) ** 2 - y : -9) }, 1), TEE, 'chest', { step: 1.4, rough: 0.85, err: 0.26, errLo: 2, decals: [
  front([138, 286, 234, 388], { min: 0.6, scale: 3, hide: strings, clip: [[[173, 291], [186, 297], [199, 291], [203, 300], [203, 380], [169, 380], [169, 300]]] })] });
add(loft([[370, CX, 38, 619, 685], [388, CX, 39.6, 617, 684.5], [396, CX, 42.5, 615, 684.5], [410, CX, 45, 612, 684]], 3), SKIN, (_x, y) => ['hips', 'chest', smooth(406, 384, y)], { step: 1.4, rough: 0.62, errLo: 2, decals: [
  front([140, 380, 232, 408], { min: 0.6, scale: 3, trim: 2, fade: 2, clip: [[[150, 389], [222, 389], [227, 396], [205, 402], [186, 403], [167, 402], [146, 396]]] }), back([818, 382, 920, 402], { min: 0.6, scale: 3, trim: 2, clip: [[[830, 389], [904, 389], [908, 397], [826, 397]]] })] });
const open: F = (x, _y, z) => Math.max(x0(x) - 19, 655 - z);
const jacketArt = [
  front([116, 274, 256, 388], { min: 0.6, scale: 3, clip: [[[141, 281], [150, 287], [160, 296], [166, 304], [167, 380], [142, 378], [146, 352], [144, 330], [139, 304], [134, 290]], [[208, 302], [214, 295], [228, 284], [236, 282], [240, 290], [233, 304], [229, 330], [228, 352], [232, 378], [209, 381], [207, 345]]] }),
  back([798, 274, 938, 388], { min: 0.6, scale: 3, clip: [[[804, 290], [820, 281], [838, 300], [852, 309], [868, 313], [884, 309], [898, 300], [914, 281], [932, 290], [922, 308], [917, 330], [914, 352], [911, 382], [823, 382], [820, 352], [819, 330], [813, 308]]] })];
const neckLine: F = (x, y, z) => Math.max((y - 296 + (x0(x) - 15) * 0.62) * 0.85, 642 - z, x0(x) - 46); // the hood lies over this corner
const body = cut(cut(coat, { f: open }, 1.4), { f: neckLine }, 1.4);
add(cut(body, inflate(coat, -4)), CREAM, 'chest', { step: 1.4, rough: 0.6, err: 0.26, errLo: 2.6, decals: [jacketArt[1]] });
/** A flat piece lying on the jacket, cut to its drawn outline. */
const on = (p: P[], out: number, lo: number, hi: number, e = 0.6): Solid => both(slab(p, 'z', lo, hi, e), { f: (x, y, z) => { const d = coat.f(x, y, z); return Math.max(d - out, -d - 1.6); } });
const lay = (p: P[], c: string, out: number, o: Partial<Part> = {}) => add(on(p, out, 650, 720), c, 'chest', { step: 0.95, rough: 0.35, metal: 0.25, err: 0.2, errLo: 1.7, decals: [jacketArt[0]], ...o });
lay([[141, 305.5], [146, 302], [164, 293], [168, 298], [168, 352], [165, 354], [152, 327]], GOLD, 2.4);
lay([[205.5, 300], [215, 292], [226, 297], [228, 284], [237, 284], [237, 297], [232, 307], [222, 326], [210, 350], [205.5, 356]], GOLD, 2);
lay([[210.5, 329], [210, 315], [211, 307], [218, 297], [227, 289], [237, 284], [237.6, 296], [233, 307], [224, 317], [215, 323]], GOLD_LT, 4.2);
lay([[140.5, 364], [150, 348.5], [154, 350.5], [145, 366]], GOLD, 1.8, { decals: [] }); lay([[219.5, 350], [224, 348], [235, 363], [231, 366]], GOLD, 1.8, { decals: [] });
lay(Array.from({ length: 20 }, (_, i) => { const a = (i * Math.PI) / 10, q = i % 2 ? 7 : 10.4; return [228 + Math.cos(a) * q * 0.8, 331.5 + Math.sin(a) * q] as P; }), GOLD_LT, 3.4);
const onBack = (p: P[]): P[] => p.map(([x, y]) => [CX - (x - BACK), y]);
add(union(...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a), q: P[] = [[4, -4], [22, -5.6], [31, -2.6], [32, 0], [31, 2.6], [22, 5.6], [4, 4]]; return on(onBack(q.map(([u, v]) => [866 + u * c - v * s, 336 + u * s + v * c])), 1.8, 595, 640); }),
  on(onBack([[843.5, 366], [848, 353], [852, 338], [862, 326], [880, 314], [902.5, 304.5], [899, 322], [886, 336], [868, 348], [855, 353]]), 3.4, 595, 640)), GOLD, 'chest', { step: 1, rough: 0.35, metal: 0.25, err: 0.2, errLo: 1.8, decals: [jacketArt[1]] });
pair(band(coat, 1.8, (x, y, z) => Math.max(-neckLine(x, y, z), y - lerp(lerp(294, 302, smooth(38, 52, x0(x))), 306, smooth(655, 632, z)), 28 - x0(x), x0(x) - 60 + (y - 286) * 0.35)), GOLD, () => 'chest', { step: 1.2, rough: 0.38, metal: 0.25, errLo: 2.4 });
add(cut(band(coat, 1.9, (_x, y) => Math.max(374 - y, y - 386), 4), { f: open }), GOLD, 'chest', { step: 1.1, rough: 0.38, metal: 0.25, errLo: 2.4, decals: jacketArt });
add(union(rbox([208, 379, 693.5], [2.2, 4, 1.6], 0.8), rbox([208.4, 388, 693.5], [3.2, 6.4, 1.5], 1), rbox([165, 384, 693.5], [2.2, 6, 1.4], 0.9)), GOLD_LT, 'chest', { step: 0.8, rough: 0.3, metal: 0.4, errLo: 1 });

// ---------------------------------------------------------------- hood: a wide roll around the neck and a heavy bag under the hair
const lipAt = (z: number) => (z < 636 ? lerp(261, 263, smooth(600, 636, z)) : z < 672 ? lerp(263, 291, ((z - 636) / 36) ** 1.2) : lerp(291, 303, (z - 672) / 9));
const gapAt = (y: number) => (y < 268 ? 32 : y < 286 ? lerp(32, 21, (y - 268) / 18) : lerp(21, 14.5, Math.min(1, (y - 286) / 10)));
const roll = loft([[256, CX, 32, 604, 658], [264, CX, 40, 599, 664], [272, CX, 47, 594, 669], [279, CX, 51, 591, 674], [288, CX, 44, 589, 679], [296, CX, 35, 590, 682], [304, CX, 25, 595, 683], [314, CX, 13, 601, 681]], 3);
const folds: F = (x, y, z) => 1.4 * Math.sin((y - 0.0045 * (x - CX) ** 2) * 0.33 - 1.4) * smooth(640, 616, z);
const mouth: F = (x, y, z) => Math.max(lipAt(z) - y, z > 642 ? gapAt(y) - x0(x) : -9);
const hoodArt = [
  front([128, 256, 244, 308], { min: 0.8, scale: 3, clip: [[[148, 268], [158, 278], [169, 291], [167, 295], [155, 286], [143, 277]], [[224, 268], [214, 278], [203, 291], [205, 295], [217, 286], [237, 277]]] }),
  back([808, 256, 928, 316], { min: 0.6, scale: 3, clip: [[[822, 281], [834, 286], [846, 296], [868, 299], [892, 293], [902, 288], [914, 281], [896, 300], [882, 308], [868, 311], [854, 308], [840, 300]]] }),
  side([584, 256, 686, 318], { min: 0.3, scale: 3, clip: [[[624, 268], [640, 265], [658, 276], [673, 291], [671, 295], [655, 284], [638, 277], [620, 279], [609, 288], [603, 308], [594, 298], [592, 285], [606, 279]]] })];
add(both(cut(bump(roll, folds), inflate(roll, -7)), { f: mouth }, 2.4), CREAM, 'chest', { step: 1.1, rough: 0.72, err: 0.24, errLo: 3.6, decals: hoodArt, guide: roll });
add(both(cut(inflate(roll, -5), inflate(roll, -10)), { f: (x, y, z) => Math.max(lipAt(z) + 3 - y, z > 638 ? gapAt(y) - 5 - x0(x) : -9) }, 1.5), '#b98d38', 'chest', { step: 1.4, rough: 0.6, errLo: 2 });
add(loft([[263, CX, 22, 628, 641], [270, CX, 30, 627, 645], [280, CX, 31, 627, 650], [292, CX, 26, 627, 656]], 2), '#b98d38', 'chest', { step: 1.4, rough: 0.6, errLo: 2 });
pair(strand([[202.5, 295, 680.5, 2.4], [202.4, 306, 687, 2.2], [201.4, 327, 694.6, 2.1]], 4), CREAM, () => 'chest', { step: 0.8, rough: 0.7, errLo: 1 });
pair(cap([201.3, 328, 695], [201.2, 335.5, 695.4], 1.6), GOLD, () => 'chest', { step: 0.8, rough: 0.35, metal: 0.3, far: false });

// ---------------------------------------------------------------- arms
const sleeve = loft([[282, CX + 52, 8, 621, 640], [291, CX + 55, 12.5, 613.5, 646], [303, CX + 59, 15, 610, 652], [320, CX + 63.5, 15.8, 608, 653], [338, CX + 70, 17, 606, 650], [354, CX + 74.5, 18.6, 604, 647], [374, CX + 78, 16, 607, 648]], 4);
const sleeveClip: P[] = [[124, 306], [130, 314], [136, 330], [136, 352], [128, 370], [114, 362], [101, 356], [102, 346], [111, 332], [117, 312]], hexA: P[] = [[116, 299], [125, 310], [120, 325], [107, 332], [103, 326]], sleeveBack: P[] = [[801, 293], [811, 310], [816, 330], [814, 354], [808, 372], [790, 370], [779, 359], [779, 348], [789, 332], [798, 304]], hexB: P[] = [[795, 300], [803, 311], [798, 328], [784, 333], [780, 326]];
pair(sleeve, CREAM, armW, { step: 1.7, rough: 0.62, err: 0.28, errLo: 3, decals: [
  front([90, 278, 142, 378], { min: 1.5, scale: 3, hide: [hexA], clip: [sleeveClip] }), front([230, 278, 282, 378], { min: 1.5, scale: 3, hide: [flip(hexA)], clip: [flip(sleeveClip)] }),
  back([770, 278, 824, 378], { min: 1.5, scale: 3, hide: [hexB], clip: [sleeveBack] }), back([912, 278, 966, 378], { min: 1.5, scale: 3, hide: [mb(hexB)], clip: [mb(sleeveBack)] }),
  side([598, 278, 658, 378], { min: 0.6, scale: 3, hide: [[[613, 305], [629, 297], [645, 306], [643, 328], [627, 336], [612, 328]]], clip: [[[616, 300], [624, 290], [633, 288], [643, 292], [650, 305], [651, 325], [646, 350], [643, 361], [622, 362], [619, 374], [611, 366], [607, 357], [610, 340], [612, 318]]] })] });
const hex: P[] = [[617, 308], [629, 301], [641, 309], [639, 325], [627, 332.5], [616, 325]];
pair(band(sleeve, 1.7, (x, y, z) => Math.max(slab(hex.map(([a, b]) => [a, b]), 'x', CX + 50, CX + 110, 0.5).f(x, y, z), CX + 60 - x)), GOLD, armW, { step: 0.9, rough: 0.35, metal: 0.25, errLo: 1, decals: [side([613, 298, 644, 336], { min: 0.6, scale: 4, trim: 1, clip: [hex] })] });
const cuffRing = loft([[350, CX + 76, 18.5, 603, 649], [373, CX + 80, 21, 602.5, 650], [387, CX + 83, 18.5, 605, 651], [399, CX + 84, 16.5, 609, 651]], 3), cuffClip: P[] = [[93, 364], [112, 367], [128, 380], [120, 391], [105, 384], [91, 381]], cuffBack: P[] = [[771, 364], [786, 374], [808, 379], [800, 391], [785, 392], [770, 381]];
const cuff = cut(both(cuffRing, { f: (x, y) => Math.max(367 - (x - CX - 80) * 0.42 - y, y - 388 + (x - CX - 83) * 0.28) }, 2), { f: (x, y, z) => Math.max(slab([[609, 350], [610, 366], [620.5, 381], [622, 350]], 'x', 0, 400, 0.5).f(x, y, z), CX + 88 - x) });
pair(cuff, GOLD, (s) => `fore${s}`, { step: 1.1, rough: 0.34, metal: 0.25, err: 0.22, errLo: 1.6, decals: [
  side([598, 352, 654, 402], { min: 1, scale: 3, clip: [[[623, 367], [645, 367], [646, 382], [630, 389], [619, 392], [606, 376], [610, 371], [620, 384]]] }),
  front([82, 352, 134, 402], { min: 0.8, scale: 3, clip: [cuffClip] }), front([238, 352, 290, 402], { min: 0.8, scale: 3, clip: [flip(cuffClip)] }), back([762, 352, 816, 402], { min: 0.8, scale: 3, clip: [cuffBack] }), back([920, 352, 974, 402], { min: 0.8, scale: 3, clip: [mb(cuffBack)] })] });
pair(loft([[376, CX + 82, 12.5, 612, 646], [394, CX + 85.5, 12, 619, 650], [408, CX + 89.5, 10.4, 628, 654], [422, CX + 93, 10, 632, 658]], 4), SKIN, (s) => `fore${s}`, { step: 1.3, rough: 0.62, errLo: 1.8, decals: [side([616, 386, 662, 414], { min: 0.6, scale: 3, trim: 2, clip: [[[624, 393], [643, 388], [650, 407], [632, 412]]] })] });
pair(loft([[408, CX + 92, 12.4, 628, 657], [424, CX + 93.5, 12.4, 632, 660]], 3), LEATHER, (s) => `fore${s}`, { step: 1.1, rough: 0.7, errLo: 1.6, decals: [side([626, 406, 664, 430], { min: 0.8, scale: 3, clip: [[[632, 417], [653, 411], [656, 421], [635, 426]]] })] });
const hx = CX + 95, handArt = side([626, 420, 676, 472], { min: 0.6, scale: 4, clip: [[[636, 430], [655, 427], [668, 444], [664, 456], [655, 460], [640, 458], [635, 445]]] });
pair(blend(4, loft([[422, hx - 1, 10, 633, 661], [434, hx, 11, 634, 666], [447, hx, 10.6, 636, 668], [457, hx - 1, 8.6, 637, 668]], 3), cap([hx - 7, 434, 662], [hx - 12, 445, 669], 5, 4.6)), LEATHER, (s) => `fore${s}`, { step: 1, rough: 0.7, err: 0.2, decals: [handArt] });
for (const [i, d] of [-12, -4, 4, 12].entries()) {
  const z = 652.5 + d, r = i === 0 ? 3.7 : 4.1;
  pair(cap([hx + 2, 451, z], [hx + 1, 458, z + 1], r + 0.8), LEATHER, (s) => `fore${s}`, { step: 0.9, rough: 0.7, decals: [handArt] });
  pair(strand([[hx + 0.6, 459, z + 1, r + 0.3], [hx - 3, 466, z + 2, r + 0.2], [hx - 8.6, 466.5, z + 2, r - 0.1], [hx - 10.6, 461, z + 1, r - 0.4]], 3), SKIN, (s) => `fore${s}`, { step: 0.9, rough: 0.62 });
  pair(ell([hx + 7, 450, z], [2, 3.2, 2.4]), GOLD_LT, (s) => `fore${s}`, { step: 0.7, rough: 0.35, metal: 0.3, far: false });
}
pair(strand([[hx - 11, 443, 669, 4.2], [hx - 13, 453, 672, 3.8], [hx - 12, 460, 671, 3.3]], 3), SKIN, (s) => `fore${s}`, { step: 0.9, rough: 0.62 });

// ---------------------------------------------------------------- trousers
const leg = loft([[448, CX + 29, 28.5, 610, 684], [474, CX + 32, 28, 616, 677], [498, CX + 38, 26, 619, 673], [516, CX + 41.5, 25.2, 620, 670], [530, CX + 42.5, 23.8, 618.5, 667], [546, CX + 46, 22.4, 614, 661], [562, CX + 48.5, 25.5, 608, 659], [578, CX + 50.5, 22.8, 607.5, 657], [586, CX + 50.5, 19, 611, 652], [590, CX + 51.5, 16.2, 613, 649], [603, CX + 51.5, 15.2, 616, 647]], 3);
const seat = loft([[400, CX, 46, 611, 686], [418, CX, 50, 609, 686.5], [436, CX, 56, 607, 686], [450, CX, 57.5, 609, 684], [466, CX, 55, 614, 678], [478, CX, 40, 624, 668]], 4);
const legs = blend(6, seat, leg, { f: (x, y, z) => leg.f(2 * CX - x, y, z), b: [2 * CX - leg.b[3], leg.b[1], leg.b[2], 2 * CX - leg.b[0], leg.b[4], leg.b[5]] });
const pouchF: P[] = [[108, 450], [133, 450], [133, 508], [108, 508]], pouchB: P[] = [[788, 450], [811, 450], [811, 506], [788, 506]], hipF: P[] = [[116, 392], [144, 392], [140, 438], [116, 438]], hipB: P[] = [[798, 392], [824, 392], [814, 438], [798, 438]];
add(legs, PANTS, pantsW, { step: 1.7, rough: 0.85, err: 0.34, errLo: 3.4, decals: [
  front([112, 398, 262, 604], { min: 1, scale: 3, hide: [pouchF, flip(pouchF), hipF, flip(hipF), [[231, 424], [240, 424], [262, 458], [248, 462]]], clip: [[[146, 422], [226, 422], [240, 440], [245, 470], [249, 500], [250, 520], [249, 532], [252, 546], [258, 562], [255, 577], [252, 588], [252, 601], [223, 600], [222, 590], [216, 581], [211, 566], [212, 546], [206, 530], [202, 506], [190, 476], [186, 468], [182, 476], [171, 506], [167, 530], [161, 546], [164, 566], [158, 580], [151, 590], [150, 600], [124, 600], [122, 588], [120, 577], [119, 562], [126, 546], [127, 530], [126, 512], [127, 474], [131, 440]]] }),
  back([794, 398, 942, 606], { min: 1, scale: 3, hide: [pouchB, mb(pouchB), hipB, mb(hipB), [[890, 398], [908, 398], [908, 424], [930, 450], [924, 462], [890, 428]]], clip: [[[822, 419], [914, 419], [923, 440], [929, 470], [929, 500], [929, 530], [930, 545], [936, 562], [935, 580], [931, 590], [931, 601], [902, 601], [899, 590], [894, 581], [890, 564], [892, 546], [885, 526], [879, 490], [872, 470], [868, 466], [863, 470], [855, 490], [848, 526], [843, 546], [844, 564], [838, 582], [833, 590], [831, 601], [803, 600], [802, 590], [797, 580], [798, 560], [805, 540], [805, 500], [807, 470], [813, 440]]] }),
  side([602, 398, 692, 604], { inner: true, min: 0.4, scale: 3, hide: [[[622, 396], [692, 396], [692, 560], [650, 560], [650, 508], [622, 508]]], clip: [[[612, 432], [628, 434], [630, 460], [626, 504], [662, 506], [656, 517], [649, 529], [654, 560], [656, 578], [648, 590], [647, 600], [617, 601], [615, 590], [610, 578], [610, 562], [620, 546], [621, 520], [621, 490], [617, 470], [610, 450]]] })] });
// Belt, braces and thigh straps stand off the cloth, painted from the sheet.
const strapOpt = { step: 1.3, rough: 0.42, metal: 0.15, errLo: 1.6 };
add(band(seat, 2.6, (_x, y, z) => Math.abs(y - lerp(409, 413.5, smooth(630, 670, z))) - 8), BELT, 'hips', { ...strapOpt, decals: [front([132, 400, 240, 426], { min: 0.8, scale: 3, clip: [[[142, 406], [186, 410], [230, 406], [232, 418], [200, 422], [172, 422], [141, 418]]] }), back([812, 398, 924, 420], { min: 0.8, scale: 3, clip: [[[824, 402], [912, 402], [910, 412], [824, 412]]] })] });
add(cut(rbox([CX, 415.5, 690], [13, 9.6, 2.6], 2), union(ell([CX, 404.5, 690], [6, 4, 9]), ell([CX, 426.5, 690], [6, 4, 9]))), GOLD_LT, 'hips', { step: 0.9, rough: 0.35, metal: 0.3, errLo: 1.2, decals: [front([171, 404, 202, 428], { min: 0.8, scale: 4, trim: 1 })] });
const brace: P[] = [[149.5, 442], [156, 442], [147.5, 473], [142, 473]], strapF: P[] = [[153, 480], [177, 485], [175.5, 493], [152, 489]], strapB: P[] = [[811, 475], [855, 485], [852, 491], [811, 483]];
pair(band(legs, 2, (x, y, z) => Math.max(Math.abs(x - lerp(CX + 33.5, CX + 41.5, (y - 440) / 32)) - 4.8, 418 - y, y - 476, 645 - z)), BELT, legW, { ...strapOpt, decals: [front([134, 416, 166, 480], { min: 0.8, scale: 3, clip: [brace] }), front([206, 416, 238, 480], { min: 0.8, scale: 3, clip: [flip(brace)] })] });
pair(cut(rbox([CX + 32, 432.5, 688.5], [6.4, 5, 1.8], 1.4), rbox([CX + 32, 432.5, 688], [4, 2.6, 6], 0.6)), STEEL, legW, { step: 0.8, rough: 0.35, metal: 0.4, far: false });
pair(band(legs, 2, (x, y) => Math.max(Math.abs(y - 490.3 + (x - CX) * 0.22) - 5.8, CX + 5 - x)), BELT, legW, { ...strapOpt, decals: [front([120, 470, 184, 500], { min: 0.8, scale: 3, clip: [strapF] }), front([188, 470, 252, 500], { min: 0.8, scale: 3, clip: [flip(strapF)] }), back([800, 468, 866, 498], { min: 0.8, scale: 3, clip: [strapB] }), back([870, 468, 936, 498], { min: 0.8, scale: 3, clip: [mb(strapB)] })] });
pair(rbox([CX + 43, 481.5, 677], [6.4, 8.2, 3], 1.4), STEEL, (s) => `thigh${s}`, { step: 0.9, rough: 0.35, metal: 0.35, errLo: 1.2, decals: [front([136, 471, 151, 493], { min: 0.8, scale: 4, trim: 1 }), front([222, 471, 237, 493], { min: 0.8, scale: 4, trim: 1 })] });
pair(band(legs, 1.6, (x, y, z) => Math.max(Math.abs(y - 537 - (z - 640) * 0.12) - 5.6, CX + 18 - x)), '#26221f', legW, { step: 1.3, rough: 0.7, errLo: 1.5 });
const pouch = (cx: number, cy: number, cz: number, hy: number, hz: number, w: number) => union(rbox([cx, cy, cz], [w, hy, hz], 3.4), rbox([cx + 1, cy - hy * 0.52, cz], [w + 0.6, hy * 0.5, hz + 0.9], 2.6));
pair(pouch(CX + 63.5, 478.5, 643, 24, 14.8, 9), BELT, (s) => `thigh${s}`, { step: 1.2, rough: 0.48, metal: 0.1, errLo: 1.8, decals: [side([624, 450, 662, 506], { min: 1, scale: 4, clip: [[[630, 464], [655, 466], [655, 500], [630, 500]]] })] });
pair(rbox([CX + 73.5, 482, 641], [1.4, 7.4, 3.4], 0.8), STEEL, (s) => `thigh${s}`, { step: 0.8, rough: 0.35, metal: 0.35, far: false });
pair(union(pouch(CX + 54.5, 415, 622, 18.5, 13, 9.2), pouch(CX + 50, 410, 656, 11.5, 11, 7)), BELT, () => 'hips', { step: 1.2, rough: 0.48, metal: 0.1, errLo: 1.8 });
const knee: P[] = [[220, 539], [222, 523], [227, 518], [243, 517], [250, 535], [246, 552], [236, 556.5], [229, 554]], kneeArt = [front([118, 512, 156, 562], { min: 0.6, scale: 4, trim: 1 }), front([216, 512, 254, 562], { min: 0.6, scale: 4, trim: 1 })];
const pad = (out: number, g: number) => both(inflate(slab(knee, 'z', 652, 700, 1), g), { f: (x, y, z) => Math.max(leg.f(x, y, z) - out, -leg.f(x, y, z) - 1) }, 2.4);
pair(pad(3.6, 0.4), '#5b554f', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.5, errLo: 1.3, decals: kneeArt });
pair(pad(7, -3), GOLD, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.3, metal: 0.25, errLo: 1.1, decals: kneeArt });

// ---------------------------------------------------------------- high-top sneakers, turned out as drawn
const FX = 241, toe = (s: Solid) => turnY(s, FX, 630, 0.27);
pair(loft([[596, FX - 2, 12.4, 617, 645], [624, FX - 2, 12.4, 617, 645]], 2), SKIN, (s) => `shin${s}`, { step: 1.4, rough: 0.62, errLo: 2 });
const toeF: P[] = [[115, 613], [120, 607], [140, 608], [143, 614], [153, 614], [153, 635], [155, 655], [140, 662], [126, 667], [95, 663], [100, 654], [110, 640], [115, 627]];
const shoeArt = [
  front([82, 598, 162, 683], { min: 1.6, scale: 3, clip: [toeF] }), front([210, 598, 290, 683], { min: 1.6, scale: 3, clip: [flip(toeF)] }), back([772, 598, 838, 683], { min: 1.6, scale: 3 }), back([898, 598, 964, 683], { min: 1.6, scale: 3 }),
  side([598, 598, 714, 683], { inner: true, scale: 3, clip: [[[612, 614], [622, 617], [640, 614], [645, 607], [655, 606], [656, 622], [662, 632], [680, 644], [698, 652], [705, 664], [703, 673], [680, 676], [655, 673], [620, 672], [606, 667], [606, 656], [610, 640]]] })];
const shoe = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.4, rough: 0.5, err: 0.24, errLo: 2, decals: shoeArt, ...o });
const upper = blend(8, loft([[613, FX, 19.5, 610, 652], [628, FX, 19.5, 610, 657], [646, FX, 20, 606, 670], [672, FX, 21, 605, 680]], 3), ell([FX, 655, 666], [18, 16, 26]), ell([FX + 1, 667, 684], [22.5, 17.5, 22.5]));
shoe(cut(both(upper, { f: (_x, y) => y - 670 }), { f: (x, y, z) => Math.max(Math.hypot(x - FX, (z - 631) * 0.85) - 15, y - 622) }), CREAM);
const soleAt = (y0: number, y1: number, g: number): Solid => ({ f: (x, y, z) => { const t = smooth(629, 686, z), c = Math.max(625, Math.min(687, z)), a = Math.hypot((x - FX) * (21 / lerp(20.5, 23.5, t)), z - c) - 20.5 - g, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 28, y0, 600, FX + 28, y1, 713] });
shoe(soleAt(661, 673, 0), CREAM, { decals: [] }); shoe(soleAt(671, 681, 0.8), GOLD, { decals: [], rough: 0.45 });
shoe(both(soleAt(664, 679, 1.4), { f: (_x, _y, z) => 685 - z }), GOLD, { decals: [], rough: 0.4 }); shoe(both(soleAt(667, 679, 1.4), { f: (_x, _y, z) => z - 616 }), GOLD, { decals: [], rough: 0.4 });
const tongue = (hx: number, y0: number, hy: number, out: number): Solid => ({ f: (x, y, z) => rbox([FX, y0, 0], [hx, hy, 5], Math.min(3, hy / 3)).f(x, y, z - 651 - out - (y - 612) * 0.25), b: [FX - 13, 598, 640, FX + 13, 626, 666] });
shoe(tongue(11.5, 612, 11.5, 0), CREAM, { decals: [] }); shoe(tongue(6.4, 611, 4.6, 1), GOLD, { decals: [], step: 0.9 });
shoe(band(upper, 1.8, (_x, y, z) => Math.abs(y - 627 + (z - 664) * 0.35) - 6 + Math.max(0, 628 - z) * 2, 3), GOLD, { rough: 0.36, metal: 0.2, errLo: 1.3 });

carbine(B, SOLE, 0.78);
export default { name: 'ceba-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
