import { blend, both, cap, cut, ell, leaf, lerp, loft, smooth, union, type F } from './sdf.ts';
import type { Bone, Decal, Sculpt } from './mesh.ts';
import { brushes } from './sheet.ts';
import { connectNeck } from './parts.ts';
import { collector, flipped, headgear, jawShade, outfit, toned } from './ccs-m.ts';

// CCS female: her own head, hair and paint; jacket, trousers, shoes and blasters are the male's, moved to her sheet by `outfit`.
type Pt = [number, number];
type Lock = [number, number, number, number][];
const CX = 188, BACK = 913, AZ = 690, SOLE = 677;
const SKIN = '#cb8a60', HAIR = '#242226', CYAN = '#52c4dc';

export default await (async () => {
const kit = collector(CX), { add } = kit, { front, side, back } = brushes('ccs-f', CX, AZ, BACK, true), x0 = (x: number) => Math.abs(x - CX);

// ---------------------------------------------------------------- head. The side view faces left, so z = 1380 - sheet x
const skull = loft([[196, CX, 28, 668, 726], [212, CX, 35, 662, 738], [228, CX, 38.5, 656, 743], [244, CX, 39.5, 656, 743.5], [258, CX + 0.5, 39, 658, 742], [270, CX + 1, 37, 664, 741], [280, CX + 1, 34.5, 672, 740], [290, CX + 1, 28, 684, 738], [298, CX + 1, 19, 696, 735], [304, CX + 1, 10, 706, 731], [307.5, CX + 1, 5, 712, 727]], 4);
const face = blend(6, cut(cut(skull, ell([168.5, 256, 750], [12, 8, 6]), 6), ell([209.5, 256, 750], [12, 8, 6]), 6),
  cap([CX + 1, 254, 738], [CX + 0.5, 270, 742.5], 2.6, 3.4), ell([CX + 0.5, 273, 743], [5.4, 4, 5.4]), ell([CX, 293, 734], [10, 2.6, 4.5]), ell([CX + 1, 300, 730.5], [9, 6, 7]));
const faceArt = front([150, 214, 232, 308], { hd: 'clean', min: 0.4, scale: 9, trim: 1.2, fade: 2.2, clip: [[[155.1, 241.3], [163.1, 229.4], [170.5, 219.4], [181.4, 219], [188.9, 220.4], [197.3, 218.4], [207.8, 218.4], [211.8, 228.4], [217.7, 235.3], [222.2, 242.3], [227.7, 245.3], [226.7, 258.2], [224.7, 272.1], [221.2, 281], [211.8, 286.5], [210.8, 293], [199.3, 300.9], [189.4, 304.4], [180.4, 302.4], [168.5, 293], [161.6, 282], [157.6, 270], [155.6, 256.2]]] });
const head = connectNeck(face, [[274, CX + 1, 19.5, 674, 726], [296, CX + 1, 15.2, 675, 716], [312, CX + 1, 16.5, 673, 714], [324, CX + 1, 20.5, 670, 714], [335, CX + 1, 25, 668, 715]], 4.8);
add(head, SKIN, (_x, y) => ['chest', 'head', smooth(331, 303.5, y)], { step: 1.2, rough: 0.62, err: 0.2, errLo: 1.6, decals: [faceArt, jawShade(CX + 1, 308, 17)] });

// ---------------------------------------------------------------- hair: smooth cap combed to the tie, swept bangs, side locks
const hairArt = (await Promise.all([
  front([112, 164, 246, 308], { hd: true, trim: 2, scale: 5.5, clip: [[[118, 250], [118, 215], [145, 205], [157, 194], [157, 166], [170, 165], [167, 185], [184, 187], [206, 187], [222, 197], [231, 210], [240, 236], [243, 246], [227, 239], [214, 225], [207, 214], [189, 216], [169, 214], [158, 227], [147, 240], [137, 251], [137, 266], [139, 277], [130, 270], [130, 246]]] }),
  side([616, 172, 744, 308], { trim: 2, scale: 4, clip: [[[619, 252], [619, 215], [633, 203], [640, 203], [637, 188], [655, 175], [646, 198], [660, 186], [690, 183], [712, 188], [734, 210], [738, 235], [737, 255], [728, 272], [708, 286], [704, 284], [713, 272], [716, 256], [711, 246], [722, 212], [714, 208], [700, 240], [680, 243], [664, 236], [654, 227], [645, 213], [632, 212], [627, 252]]] }),
])).map((d) => toned(d, 0.92, -12));
// The sheet's back view shows only the ponytail here, so the back of the head is drawn: strands combed up to the tie.
const nape: Decal = { view: 'back', rect: [BACK - 60, 160, BACK + 60, 320], scale: 2.5, svg: `<rect x="${BACK - 60}" y="160" width="120" height="160" fill="${HAIR}"/><g fill="none" stroke-linecap="round">${[-46, -37, -28, -19, -10, -1, 8, 17, 26, 35, 44].map((u, i) => `<path d="M${BACK + u * 0.2} 196 Q${BACK + u * 1.05} 226 ${BACK + u * 0.8} 296" stroke="${i % 2 ? '#3d3a42' : '#17161a'}" stroke-width="${i % 2 ? 2.6 : 1.4}"/>`).join('')}</g>` };
const hairline: F = (x, y, z) => y - (z > 700
  ? Math.max(lerp(243, 217, smooth(724, 744, z)), lerp(216, 244, smooth(15, 38, x0(x))) * smooth(722, 730, z))
  : lerp(289, 243, smooth(675, 700, z)));
const hairDome = loft([[178.5, CX + 1, 6, 687, 702], [181, CX + 1, 14, 679, 710], [186, CX + 1, 25, 667, 719], [194, CX + 1, 34, 655, 729], [204, CX + 1, 41, 648, 738], [216, CX + 1, 45.5, 644, 745.5], [232, CX + 1, 47, 642, 743], [248, CX + 1, 45.5, 643, 734], [260, CX + 1, 42.5, 647, 723], [272, CX, 37.5, 655, 714], [282, CX, 31, 666, 706], [291, CX, 24, 674, 700]], 4);
const capHair = both(hairDome, { f: hairline }, 3);
const lk = (...p: Lock) => leaf(p, [CX, 226, AZ], 0.5, 8, 1), twin = (...p: Lock) => [1, -1].map((s) => lk(...p.map(([x, y, z, w]) => [CX + s * x, y, z, w] as Lock[number])));
const mop = blend(3.2, capHair,
  lk([190, 212, 744, 7], [170, 204, 747, 12], [152, 217, 741, 14], [141, 240, 732, 11], [136, 260, 726, 7], [141, 277, 722, 0]), // his right: long swept bang and the thin one outside it
  lk([172, 200, 742, 8], [150, 206, 741, 10], [133, 222, 742, 8], [125, 236, 744, 4.5], [123, 249, 746, 0]),
  lk([186, 212, 744, 7], [207, 204, 746, 12], [222, 219, 739, 13], [233, 235, 727, 9], [243, 246, 712, 0]), lk([204, 200, 742, 8], [222, 204, 735, 11], [235, 218, 722, 9], [241, 236, 706, 0]));
add(mop, HAIR, 'head', { step: 1.15, rough: 0.5, err: 0.26, errLo: 2, decals: [...await Promise.all(hairArt), nape], guide: hairDome });

// Thin loose strands: the flick at the parting and the side locks in front of the headset.
add(union(lk([178, 201, 741, 5], [166, 193, 742, 4.4], [160, 183, 738, 3.2], [165, 171, 728, 0]),
  ...twin([35, 262, 711, 6.5], [38, 278, 712, 6.5], [38, 292, 711, 4.5], [38, 305, 709, 0]), ...twin([38, 268, 714, 4.5], [43, 280, 715, 4], [50, 288, 716, 0])), '#292830', 'head', { step: 1, rough: 0.5, errLo: 1.6 });

// Ponytail: rises from the tie, falls behind her left shoulder and ends in the drawn tips. All its paint is the side view's.
const tk = (flat: number, ...p: Lock) => leaf(p, [CX - 160, 262, 616], flat, 9, 1); // wide from the side, slim from behind so both shoulder pads show
const mainLock: Lock = [[CX + 2, 199, 658, 12], [CX + 9, 178, 642, 15], [CX + 21, 175, 620, 18], [CX + 37, 194, 602, 22], [CX + 47, 232, 604, 23], [CX + 50, 274, 612, 23], [CX + 47, 308, 611, 19], [CX + 40, 338, 607, 12], [CX + 32, 365, 619, 0]];
const tail = union(
  tk(0.8, ...mainLock),
  tk(0.65, [CX + 16, 180, 628, 11], [CX + 38, 192, 596, 14], [CX + 53, 238, 592, 14], [CX + 58, 282, 595, 12], [CX + 58, 314, 585, 7.5], [CX + 56, 342, 582, 0]),
  tk(0.65, [CX + 10, 182, 634, 11], [CX + 27, 214, 616, 13], [CX + 38, 262, 622, 13], [CX + 38, 302, 634, 8], [CX + 34, 326, 627, 0]),
  tk(0.65, [CX + 48, 250, 618, 10], [CX + 46, 300, 622, 11], [CX + 38, 326, 616, 7], [CX + 28, 347, 621, 0]),
  tk(0.65, [CX + 50, 228, 594, 9], [CX + 57, 248, 586, 9], [CX + 68, 262, 580, 5.5], [CX + 82, 259, 568, 0]));
const combed = (view: 'front' | 'back', cx: number, m: number): Decal => ({ // seen from behind: black hair turning blue toward the tips
  view, rect: [cx - 100, 150, cx + 100, 372], scale: 2.5, min: 0.5,
  svg: `<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#28262c"/><stop offset=".55" stop-color="#2b3a55"/><stop offset=".95" stop-color="#3f72a6"/></linearGradient><linearGradient id="s" gradientUnits="userSpaceOnUse" x1="0" y1="170" x2="0" y2="340"><stop offset=".1" stop-color="#2b78cc"/><stop offset=".6" stop-color="#3f9be6"/><stop offset="1" stop-color="#5cb4ee"/></linearGradient><rect x="${cx - 100}" y="150" width="200" height="222" fill="url(#t)"/>
  ${[[-7, 5, '#4a4650'], [1, 2, '#17161b'], [5, 6, 'url(#s)'], [13, 2, '#17161b'], [-13, 4, 'url(#s)'], [18, 4, 'url(#s)'], [-2, 2, '#4a4650']].map(([u, w, c]) => { const x = (d: number) => cx + m * (d + Number(u)), q = Number(w); return `<path d="M${x(12)} 168 C${x(44 - q)} 190 ${x(52 - q)} 262 ${x(34)} 356 C${x(54 + q)} 262 ${x(46 + q)} 190 ${x(12)} 168Z" fill="${c}"/>`; }).join('')}`,
});
add(tail, HAIR, (_x, y): [Bone, Bone, number] => ['head', 'chest', smooth(286, 360, y) * 0.45], { step: 1.25, rough: 0.45, err: 0.28, errLo: 2, guide: leaf(mainLock, [CX - 160, 262, 616], 0.8, 9),
  decals: [side([704, 150, 822, 372], { trim: 2.4, scale: 3.2, min: 1.5, inner: true, clip: [[[721, 184], [718, 172], [732, 160], [730, 176], [745, 160], [758, 157], [776, 166], [787, 184], [789, 206], [791, 240], [796, 254], [812, 260], [800, 268], [786, 264], [788, 290], [803, 312], [801, 336], [790, 316], [791, 340], [764, 366], [769, 346], [758, 346], [764, 332], [752, 326], [738, 308], [734, 290], [738, 262], [746, 238], [746, 222], [738, 210], [733, 200]]] }), combed('back', BACK, -1), combed('front', CX, 1)] });
const tie = (h: number): F => (_x, y, z) => Math.abs((y - 197) * 0.77 + (z - 655) * 0.64) - h, ring = cap([CX + 2, 209, 665], [CX + 3.5, 185, 645], 14.5);
add(both(ring, { f: tie(6.5) }, 2), '#8fb4bf', 'head', { step: 1.1, rough: 0.3, metal: 0.2 });
add(both({ f: (x, y, z) => ring.f(x, y, z) - 0.8, b: ring.b.map((v, i) => v + (i < 3 ? -1 : 1)) as typeof ring.b }, { f: tie(2.6) }, 1), CYAN, 'head', { step: 1, glow: 0.6 });

headgear(kit, { cx: CX, az: AZ, cup: [261, 683], half: 52, r: 19, top: 244.5, low: 272.5, notch: 7, wide: 45.5, front: 750, aerial: [[241, 246, 677], [250, 218, 664], [253, 209, 661]], star: false,
  mic: [[237, 276, 694, 2.8], [232, 284, 708, 2.3], [225, 290, 722, 2.2], [219, 291.5, 731, 2.4], [215, 292, 734, 3.6]] });

// ---------------------------------------------------------------- everything below the neck
const mx = (list: Pt[][]) => flipped(CX, list), bx = (list: Pt[][]) => flipped(BACK, list), two = (list: Pt[][]) => [...list, ...bx(list)];
const sleeveF: Pt[][] = [[[134, 350], [137, 370], [136, 392], [126, 420], [116, 434], [88, 424], [84, 416], [97, 392], [109, 370], [122, 366], [131, 356]]];
const sleeveB: Pt[][] = [[[855, 345], [862, 355], [865, 380], [858, 405], [848, 432], [838, 436], [815, 428], [809, 415], [822, 392], [836, 364], [848, 360], [853, 345]]];
const patchF: Pt[][] = [[[104, 318], [134, 318], [134, 352], [125, 365], [106, 365]]];
const legF: Pt[][] = [[[157, 446], [187, 446], [187, 480], [180, 494], [153, 488]], [[138, 446], [145, 446], [142, 490], [131, 475]], [[129, 506], [142, 508], [176, 513], [172, 536], [163, 540], [158, 530], [140, 528], [128, 536]], [[122, 556], [130, 570], [150, 572], [160, 557], [166, 557], [169, 575], [162, 590], [128, 591], [119, 576]]];
const legB: Pt[][] = [[[866, 438], [914, 438], [914, 482], [906, 498], [862, 490], [862, 470]], [[853, 505], [902, 513], [898, 535], [852, 534]], [[850, 552], [893, 556], [892, 580], [884, 594], [850, 594], [842, 580]]];
const padF: Pt[][] = [[[131, 319], [154, 311], [157, 330], [138, 342]]], padB: Pt[][] = [[[853, 321], [879, 312], [883, 332], [862, 339]]];
const kneeF: Pt[][] = [[[130, 532], [153, 530], [159, 545], [155, 564], [143, 569], [132, 566], [127, 550]]], elbowB: Pt[][] = [[[829, 388], [838, 382], [850, 386], [852, 398], [844, 411], [832, 410], [828, 400]]];
outfit(kit, {
  cx: CX, backCx: BACK, az: AZ, soleY: SOLE, k: 0.915, dz: 4, grip: '#5d5552',
  body: [[281, 290], [304, 309], [338, 341], [430, 421], [449, 438], [495, 484], [507, 500], [535, 530], [552, 548], [575, 571], [600, 600], [682, 677]],
  arm: [[298, 304], [338, 341], [400, 396], [430, 428], [452, 447], [495, 487]],
  art: {
    coat: [
      front([124, 304, 252, 426], { min: 0.5, scale: 3.5, glow: 0.12, clip: [[[161, 306], [168, 322], [168, 336], [169, 350], [167, 400], [165, 422], [136, 420], [133, 412], [138, 392], [138, 365], [134, 349], [140, 347], [161, 335]], [[215, 306], [208, 322], [208, 336], [208, 350], [210, 400], [212, 422], [240, 420], [243, 410], [239, 392], [239, 365], [243, 349], [237, 347], [216, 335]]] }),
      back([850, 304, 976, 426], { min: 0.5, scale: 4, glow: 0.3, clip: [[[884, 312], [941, 312], [943, 334], [962, 342], [960, 360], [960, 392], [965, 412], [963, 416], [863, 416], [861, 410], [866, 392], [866, 360], [864, 342], [883, 334]]] }),
    ],
    hem: [back([852, 418, 974, 441], { min: 0.5, scale: 3.5, trim: 2.4, clip: [[[862, 418], [964, 418], [962, 433], [864, 433]]] })],
    shirt: [front([162, 322, 214, 424], { min: 0.8, scale: 3.5, clip: [[[175, 330], [202, 330], [202, 350], [203, 390], [204, 422], [170, 422], [172, 390], [174, 350]]] })],
    sleeve: [
      front([76, 318, 142, 438], { min: 1.75, scale: 3.5, glow: 0.25, clip: sleeveF, hide: patchF }), front([234, 318, 300, 438], { min: 1.75, scale: 3.5, glow: 0.25, clip: mx(sleeveF), hide: mx(patchF) }),
      back([800, 318, 868, 440], { min: 1.75, scale: 3.5, glow: 0.25, clip: sleeveB }), back([958, 318, 1026, 440], { min: 1.75, scale: 3.5, glow: 0.25, clip: bx(sleeveB) }),
      side([664, 316, 730, 438], { scale: 3.5, glow: 0.25, clip: [[[682, 332], [695, 324], [710, 326], [720, 340], [721, 372], [711, 386], [710, 410], [712, 420], [700, 434], [674, 427], [670, 420], [679, 395], [679, 360]]], hide: [[[690, 338], [711, 338], [711, 356], [690, 356]]] }),
    ],
    cuff: [side([660, 424, 712, 454], { min: 1.7, scale: 3.5, clip: [[[670, 431], [700, 440], [697, 450], [667, 443]]] })],
    pad: [front([122, 302, 164, 350], { min: 1.5, scale: 4.5, clip: padF }), front([212, 302, 254, 350], { min: 1.5, scale: 4.5, clip: mx(padF) }), back([846, 302, 890, 350], { min: 1.5, scale: 4.5, clip: padB }), back([936, 302, 980, 350], { min: 1.5, scale: 4.5, clip: bx(padB) })],
    elbow: [back([812, 376, 862, 418], { min: 0, scale: 4, clip: elbowB }), back([964, 376, 1014, 418], { min: 0, scale: 4, clip: bx(elbowB) })],
    pants: [front([112, 440, 264, 602], { min: 1.1, clip: [...legF, ...mx(legF)] }), back([836, 436, 990, 602], { min: 1.1, clip: two(legB) }),
      side([662, 496, 732, 602], { inner: true, min: 0.5, clip: [[[668, 526], [714, 524], [715, 537], [684, 540], [678, 530]], [[692, 560], [716, 552], [722, 570], [726, 582], [720, 594], [688, 592], [686, 580]]] })],
    knee: [front([122, 526, 164, 575], { min: 0.9, scale: 4.5, clip: kneeF }), front([212, 526, 254, 575], { min: 0.9, scale: 4.5, clip: mx(kneeF) }), side([658, 526, 690, 575], { min: 0, inner: true, scale: 4, clip: [[[666, 536], [678, 534], [683, 550], [682, 568], [672, 562], [665, 545]]] })],
  },
});
return { name: 'ccs-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: 0.00577, parts: kit.parts } satisfies Sculpt;
})();
