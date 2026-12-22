import sharp from 'sharp';
import { band, blend, both, bump, cap, cut, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, union, type F, type Ring, type Solid } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { connectNeck, jawShade, makeBuilder, refinedEar } from './parts.ts';
import { brushes, renderSheet } from './sheet.ts';
import { armArt, clothArt, flankArt, kneeArt, sleeveArt, addBadge, addBoots, addCollar, addHand, addPack, addRifle, addScope, art, BLUR, C, line, mirrorX, soft, strapDecal } from './chs-m.ts';

// Measured with tools/trace.py and tools/grid.py; the gear builders are shared with chs-m.
type Pt = [number, number];
const CX = 156, BACK = 859, AZ = 611, SOLE = 690, SCALE = 0.00543;
const B = makeBuilder(CX, BACK, AZ), { add, pair, x0 } = B, { front, side, back } = brushes('chs-f', CX, AZ, BACK);
const SKIN = '#dd9b70', HAIR = '#3a302e', BELT = '#3a4358', PATCH = '#3b6c94';
const armW = B.armW(292, 364), legW = B.legW(466, 542), pantsW = B.pantsW(466, 542);

// ---------------------------------------------------------------- head: symmetric sculpted features + de-turned HD face so both eyes, brows and mouth align cleanly on CX.
const skull = loft([[178, CX, 20, 592, 642], [194, CX, 26, 584, 654, 2.5], [208, CX, 26.8, 583, 654.5, 2.8], [220, CX, 26.8, 586, 652.5, 2.9], [231, CX, 26, 592, 652.5, 2.7], [240, CX, 23, 602, 652, 2.5], [248, CX, 17.5, 616, 650.5], [254, CX, 11, 628, 648], [258, CX, 5, 636, 644]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 14.2, 221.5, 658.5], [9.5, 6.5, 6]), 5), ell([CX + 14.2, 221.5, 658.5], [9.5, 6.5, 6]), 5),
  cap([CX, 220, 650], [CX, 231, 654], 1.8, 2.6), ell([CX, 233.5, 654.2], [4.6, 3.2, 4.2]), ell([CX, 244, 650.5], [8.5, 3, 4]), ell([CX, 253, 645], [6.5, 4, 5]));
const faceClip: Pt[] = [[124, 214], [126, 205.5], [134, 203.5], [143, 202.5], [148, 200], [154, 195], [161, 186], [166, 193], [172, 202], [177.5, 211], [178.5, 222], [176, 232], [171.5, 240], [165.5, 247], [159, 253], [152, 256], [146, 253], [140.5, 246.5], [136, 238.5], [132, 229.5], [128, 222]];
/** Straightens chs-f's slightly 3/4-turned HD face: de-foreshortens the narrower left side and levels the ~4.5° eye tilt so both eyes, eyebrows, nose and mouth sit symmetrically on CX. */
async function straightenFace(d: Decal): Promise<Decal> {
  const k = d.scale ?? 9, [sx0, sy0, sx1, sy1] = d.rect, W = Math.round((sx1 - sx0) * k), H = Math.round((sy1 - sy0) * k);
  const srcPng = await renderSheet(d, W, H), { data: src } = await sharp(srcPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const dstRect: Decal['rect'] = [CX - 31, sy0, CX + 31, sy1], dst = Buffer.alloc(W * H * 4);
  const dstKnots = [-31, -25, -14.2, 0, 14.2, 25, 31], srcKnots = [120.5, 127.5, 136.5, 148.5, 164.0, 175.0, 181.5];
  const mapX = (u: number) => {
    let i = 0; while (i < dstKnots.length - 2 && u > dstKnots[i + 1]) i++;
    const t = Math.max(0, Math.min(1, (u - dstKnots[i]) / (dstKnots[i + 1] - dstKnots[i])));
    return lerp(srcKnots[i], srcKnots[i + 1], t);
  };
  for (let py = 0; py < H; py++) {
    const dy = sy0 + (py + 0.5) / k;
    for (let px = 0; px < W; px++) {
      const u = dstRect[0] + (px + 0.5) / k - CX, sx = mapX(u), sy = dy + (sx - 148.5) * -0.091;
      const fx = (sx - sx0) * k - 0.5, fy = (sy - sy0) * k - 0.5;
      const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const oi = (py * W + px) * 4;
      if (ix < 0 || iy < 0 || ix >= W - 1 || iy >= H - 1) { dst[oi + 3] = 0; continue; }
      const i00 = (iy * W + ix) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4;
      for (let c = 0; c < 4; c++) {
        const top = src[i00 + c] * (1 - tx) + src[i10 + c] * tx, bot = src[i01 + c] * (1 - tx) + src[i11 + c] * tx;
        dst[oi + c] = Math.round(top * (1 - ty) + bot * ty);
      }
    }
  }
  const png = await sharp(dst, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  return { ...d, sheet: undefined, rect: dstRect, svg: `<image x="${dstRect[0]}" y="${dstRect[1]}" width="${dstRect[2] - dstRect[0]}" height="${dstRect[3] - dstRect[1]}" preserveAspectRatio="none" href="data:image/png;base64,${png.toString('base64')}"/>` };
}
const neck: Ring[] = [[234, CX, 15.5, 602, 631], [252, CX, 14.5, 599, 631], [269, CX, 20.5, 593, 641], [288, CX, 24, 593, 646]];
add(connectNeck(face, neck, 4.8), SKIN, (_x, y) => ['chest', 'head', smooth(284, 254, y)], { step: 1.05, rough: 0.62, err: 0.16, errLo: 1.2, decals: [await straightenFace(front([120, 184, 182, 260], { hd: true, min: 0.5, scale: 9, trim: 0.9, fade: 1.5, clip: [faceClip] })), jawShade(CX, 256, 15)] });
pair(refinedEar([CX + 33, 223, 611], { rx: 4.9, ry: 10.6, rz: 7.6, female: true }), SKIN, () => 'head', { step: 0.95, rough: 0.62, err: 0.14, errLo: 1.3, decals: [side([600, 210, 622, 236], { min: 2.3, trim: 2.8, fade: 2, scale: 4, clip: [[[605, 217], [610, 212.5], [616, 216], [616, 225], [613, 232], [608, 231], [604, 224]]] })] });

// ---------------------------------------------------------------- hair: smooth cap gathered in a low bun, side-swept fringe, loose locks before the ears
const hairFront = front([106, 160, 202, 262], { hd: true, trim: 2, scale: 6, clip: [[[121, 196], [128, 186], [140, 176], [155, 171], [166, 175], [178, 180], [186, 190], [190, 206], [184, 216], [184, 240], [181, 250], [178, 236], [179, 220], [172, 204], [162, 187], [158, 188], [153, 197], [141, 206], [130, 209], [126, 216], [126, 234], [129, 254], [120, 246], [120, 216]]] });
const hairArt = [
  await art(hairFront, { to: [109, 160, 205, 262], dark: true, plainBelow: 217 }),
  await art(back([816, 160, 902, 248], { trim: 2, scale: 4, clip: [[[832, 190], [840, 178], [858, 171], [876, 178], [886, 192], [889, 212], [880, 216], [872, 204], [860, 200], [848, 204], [840, 214], [830, 211]]] }), { dark: true }),
  await art(side([574, 160, 668, 258], { trim: 2, scale: 4, clip: [[[585, 200], [588, 188], [597, 177], [612, 172], [630, 174], [645, 181], [654, 190], [655, 198], [642, 206], [629, 215], [627, 236], [625, 254], [620, 236], [617, 214], [610, 211], [604, 216], [606, 234], [601, 238], [592, 230], [586, 214]]] }), { dark: true, plainBelow: 217 }),
];
const FR: Pt[] = [[112, 224], [126, 215], [140, 208], [151, 201], [160, 192], [165, 188], [170, 196], [175, 205], [183, 217], [196, 232]];
const fringe = (x: number) => { let i = 0; while (i < FR.length - 2 && x > FR[i + 1][0]) i++; const [a, b] = [FR[i], FR[i + 1]]; return lerp(a[1], b[1], Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))); };
const hairline: F = (x, y, z) => { const sideY = z > 618 ? 217 : z > 604 ? 215 : lerp(241, 237, smooth(596, 603, z)); return y - lerp(sideY, fringe(x), smooth(630, 646, z)); };
const capHair = both(loft([[165.5, CX, 12, 604, 630], [170, CX, 21, 595, 640], [178, CX, 30, 587, 649.5], [188, CX, 35.5, 581.5, 656.5], [200, CX, 37.5, 579.5, 659.5], [212, CX, 36.5, 580.5, 657], [224, CX, 32, 585, 648], [236, CX, 25.5, 593, 630], [244, CX, 19, 600, 620]], 4), { f: hairline }, 2);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 212, 612], 0.42, 8, 0.8);
const mop = blend(2.2, capHair,
  // fringe, combed from the parting to the hero's right and, shorter, to the left
  lk([165, 175, 650, 8], [153, 184, 660, 12], [141, 195, 659, 9], [127, 209, 650, 0]), lk([167, 178, 654, 6], [162, 185, 662, 8], [156, 194, 663, 6.5], [150, 201, 662, 4], [143, 208, 659, 0]), lk([160, 173, 644, 9], [136, 183, 652, 13], [123, 196, 646, 9], [120, 214, 636, 0]),
  lk([163, 177, 651, 7], [172, 187, 659, 9], [179, 200, 655, 7], [186, 219, 645, 0]), lk([164, 173, 645, 9], [180, 184, 650, 12], [189, 199, 643, 9], [189, 218, 633, 0]),
  // locks in front of the ears, and small flyaways
  lk([121, 200, 634, 5], [123, 220, 631, 5], [124, 238, 628, 3.6], [131, 254, 631, 0]), lk([190, 200, 634, 5], [187, 220, 631, 4.6], [185, 236, 628, 3.2], [180, 250, 630, 0]),
  lk([122, 194, 622, 4], [116, 203, 621, 3], [113.5, 212, 621, 2], [116, 221, 623, 0]), lk([190, 196, 622, 4], [195, 204, 621, 3], [197, 212, 621, 2], [195, 220, 623, 0]),
  // crown bump of the parting
  lk([164, 170, 636, 8], [152, 167, 622, 9], [144, 171, 608, 7], [136, 182, 596, 0]), lk([162, 171, 636, 8], [172, 169, 622, 9], [178, 175, 608, 7], [183, 187, 598, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.5, err: 0.22, errLo: 1.5, decals: hairArt, guide: capHair });
// Low bun behind the hero's left ear, so it shows beside the neck from the front as on the sheet and FACE panel.
const BX = CX + 30, BY = 226, BZ = 583, bun = bump(ell([BX, BY, BZ], [17.5, 17, 16]), (x, y, z) => { const a = Math.atan2(y - BY, z - BZ), q = Math.hypot(y - BY, z - BZ); return 0.9 * Math.sin(a * 2 + q * 0.75 + (x - BX) * 0.12); });
const bunArt = (view: 'front' | 'back' | 'side', c: number): Decal => ({ view, rect: [c - 21, BY - 24, c + 21, BY + 22], scale: 4, min: 1.5, svg: `<rect x="${c - 22}" y="${BY - 25}" width="44" height="48" fill="#2f2725"/><g fill="none" stroke-linecap="round"><path d="M${c - 13} ${BY + 4} Q${c - 10} ${BY - 14} ${c + 4} ${BY - 13} M${c - 8} ${BY + 8} Q${c - 9} ${BY - 7} ${c + 3} ${BY - 8} Q${c + 11} ${BY - 5} ${c + 9} ${BY + 5}" stroke="#6b5a52" stroke-width="3.2" opacity=".75"/><path d="M${c - 15} ${BY + 8} Q${c - 14} ${BY - 16} ${c + 5} ${BY - 15} Q${c + 17} ${BY - 10} ${c + 14} ${BY + 6} Q${c + 8} ${BY + 15} ${c - 4} ${BY + 12} M${c - 5} ${BY + 8} Q${c - 9} ${BY - 4} ${c + 1} ${BY - 5} Q${c + 7} ${BY - 2} ${c + 4} ${BY + 4} Q${c} ${BY + 6} ${c - 1} ${BY + 1}" stroke="#171213" stroke-width="1.3"/></g>` });
add(union(blend(5, bun, ell([CX + 20, 224, 588], [14, 11, 11])), leaf([[BX + 4, BY - 14, BZ, 4], [BX + 12, BY - 18, BZ, 3.2], [BX + 18, BY - 17, BZ, 2], [BX + 22, BY - 11, BZ, 0]], [BX, BY, BZ], 0.5, 7), leaf([[BX - 2, BY + 13, BZ - 4, 4], [BX - 1, BY + 18, BZ - 7, 3], [BX + 3, BY + 21, BZ - 9, 0]], [BX, BY, BZ], 0.5, 6)), HAIR, 'head', { step: 1.05, rough: 0.5, errLo: 1.6, decals: [bunArt('front', BX), bunArt('back', BACK - (BX - CX)), bunArt('side', BZ)] });

// ---------------------------------------------------------------- tunic
const torso = loft([[262, CX, 23, 590, 640], [268, CX, 37, 586, 643], [278, CX, 48, 582, 648], [295, CX, 50, 579, 656], [318, CX, 49, 579, 663], [340, CX, 45.5, 582, 661], [365, CX, 42.5, 586, 657], [390, CX, 45.5, 583, 657], [412, CX, 52, 576, 659], [430, CX, 57, 571, 661], [441, CX, 58, 570, 661]], 4);
const topW: Part['w'] = (_x, y) => ['chest', 'hips', smooth(350, 379, y)], placket = 'M130 264 L150 302 M173 264 L150 302 Q145 308 145 318 L145 446', PEN = '#7d879c';
const tunicFront: Decal = { view: 'front', rect: [94, 260, 218, 446], min: 0.6, scale: 3, svg: `${clothArt(CX, [49.5, 42.5, 58], [269, 334, 368, 440])}${line('M157 308 L152 320 L152 434', PEN, 0.6, 0.7)}${soft('M124 322 Q140 334 146 324 L146 330 Q136 338 122 328Z', 0.45)}${soft('M190 322 Q172 336 154 328 L154 333 Q176 342 192 328Z', 0.45)}
  <path d="M134 258 L170 258 L151 294Z" fill="${SKIN}"/><path d="M134 258 L170 258 L162 273 Q151 280 141 272Z" fill="#ad6a44" opacity=".6"/>
  ${line('M137 260 L151.5 293 L168 260', '#f1f1f4', 5)}${line('M140 260 L151.5 289 L165 260', '#a0a5b5', 0.7)}${line(placket, C.INK, 6.4)}${line(placket, C.BLUE_LT, 4.8)}
  ${line('M160 432 L157 407 L190 405 L195 430', PEN, 0.8, 0.8)}${line('M132 432 L135 407 L114 406 L109 430', PEN, 0.8, 0.8)}` };
const tunicBack: Decal = { view: 'back', rect: [796, 260, 922, 446], min: 0.6, scale: 2.5, svg: `${clothArt(BACK, [49.5, 42.5, 58], [269, 334, 368, 440], true)}${soft('M818 398 L900 398 L890 412 L828 412Z', 0.9)}${line('M832 404 L828 432 M888 404 L892 432', PEN, 0.7, 0.8)}` };
const slit: Decal = { view: 'side', rect: [596, 412, 614, 444], scale: 3, svg: `<path d="M605 423 L600 446 L608 446Z" fill="#6f7a92"/>${line('M605 423 L600 445 M605 423 L608 445', C.INK, 0.9)}` };
add(torso, C.WHITE, topW, { step: 1.4, rough: 0.65, err: 0.26, errLo: 2, decals: [slit, tunicFront, tunicBack, flankArt(540, 690, 262, 447)] });
addCollar(B, loft([[240, CX, 34.5, 588, 652], [266, CX, 32, 590, 650], [298, CX, 26, 594, 655]], 1), (z) => 246 + Math.max(0, z - 592) * 0.33, (y) => lerp(23, 4, smooth(260, 300, y)), 626, CX - 2);

const strapMid = (y: number) => lerp(39, 47, smooth(316, 350, y));
pair(band(torso, 2.6, (x, y, z) => Math.max(Math.abs(x0(x) - (z > 612 ? strapMid(y) : 37)) - 8.5, y - 356, z < 612 ? y - 300 : -9)), C.BLUE_DK, () => 'chest', { step: 1.1, rough: 0.6, errLo: 1.5, decals: [strapDecal(CX, strapMid, 256, 360, 284, 316, 0.88)] });
pair(cut(rbox([CX + 39, 305, frontZ(torso, CX + 39, 305) + 2.4], [7.4, 7.5, 2.8], 1.6), rbox([CX + 39, 308.5, 680], [4.4, 1.8, 16], 0.8)), C.STEEL_DK, () => 'chest', { step: 0.95, rough: 0.4, metal: 0.35, errLo: 1 });
addScope(B, torso, [170, 308], [[131, 274], [130, 281], [131, 287]], [[131, 287], [127.5, 290], [126.5, 297], [126.5, 304], [126.5, 309], [128, 317], [131.5, 323], [135.5, 321], [139, 313], [140, 301], [137, 291]], [[181, 270], [177, 286], [171, 301]]);
addBadge(B, torso, 172, 339);

// Belt with two pouches on each side.
add(band(torso, 2.2, (_x, y) => Math.abs(y - 389.5) - 8.5), BELT, 'hips', { step: 1.2, rough: 0.7, errLo: 1.3 });
pair(union(rbox([CX + 50, 405, 609], [7, 18, 14.5], 3), rbox([CX + 50.5, 394, 609], [8.4, 10.5, 15.5], 3)), PATCH, () => 'hips', { step: 1.1, rough: 0.6, errLo: 1.4, decals: [side([590, 380, 628, 426], { min: 1.7, scale: 3.5, trim: 1.4, clip: [[[600, 383], [625, 385], [624, 400], [620, 423], [594, 420], [597, 400]]] })] });
pair(union(rbox([CX + 40, 396, 580], [9, 13, 8], 3), rbox([CX + 40.4, 389, 580], [10, 7.5, 9], 3)), PATCH, () => 'hips', { step: 1.1, rough: 0.6, errLo: 1.4 });

// ---------------------------------------------------------------- arms: hanging, with the widths of the back view
const sleeveBody = loft([[273, CX + 42, 9, 590, 614], [279, CX + 48, 13, 585, 618], [288, CX + 51, 15.5, 581, 621], [302, CX + 54, 17, 579, 622], [316, CX + 58.5, 18.2, 578, 623], [330, CX + 62, 19.5, 577.5, 623], [352, CX + 65, 19.5, 577.5, 623]], 5);
const sleeve = bump(sleeveBody, (x, y, z) => 0.55 * Math.sin(y * 0.22 + z * 0.12 + x * 0.1) * smooth(292, 320, y)), hemY = (x: number) => 337 - (x0(x) - 62) * 0.45;
pair(both(sleeve, { f: (x, y) => y - hemY(x) }, 1), C.WHITE, armW, { step: 1.3, rough: 0.65, err: 0.28, errLo: 2, decals: [side([576, 278, 622, 326], { min: 1.5, scale: 5, trim: 2, fade: 5, clip: [[[578, 286], [598, 278], [618, 286], [621, 324], [579, 324]]] }), sleeveArt('front', CX, 42, 82, 273, 337), sleeveArt('back', BACK, 42, 82, 273, 337)] });
pair(both(cut(inflate(sleeveBody, 1.5), inflate(sleeveBody, -4)), { f: (x, y) => Math.max(y - hemY(x) - 1, hemY(x) - 9 - y) }, 1), C.BLUE_LT, armW, { step: 1.1, rough: 0.55, errLo: 1.2 });
const armMid = (y: number): [number, number] => [lerp(60, 79.5, smooth(326, 424, y)), lerp(13, 9.6, smooth(385, 418, y))];
pair(blend(4, loft([[322, CX + 58, 12.8, 587, 615], [342, CX + 61, 13.4, 586, 615], [355, CX + 64.5, 11.9, 588, 612.5], [365, CX + 67.5, 11.7, 588, 612.5], [379, CX + 71, 13.4, 588, 615.5], [394, CX + 74.5, 11.8, 590, 614], [410, CX + 78, 9.4, 593, 612], [428, CX + 79.5, 8.4, 594, 611]], 4), ell([CX + 67, 363, 589.5], [5.5, 7, 4.5])), SKIN, armW, { step: 1.2, rough: 0.6, errLo: 1.8, decals: [armArt('front', CX, armMid, 329, 363, 410, '#b06b47', '#f0bd94'), armArt('back', BACK, armMid, 329, 363, 410, '#b06b47', '#f0bd94')] });
pair(loft([[408, CX + 78, 11.8, 590, 614], [424, CX + 79.5, 11.4, 591, 614]], 2.5), '#594a3b', (s) => `fore${s}`, { step: 1.1, rough: 0.6, errLo: 1.4 });
addHand(B, CX + 79.5, 427, 602, SKIN, '#d38f63', 0.88);

// ---------------------------------------------------------------- trousers
const leg = loft([[446, CX + 27, 27, 577, 652], [466, CX + 27.5, 26.5, 582, 649], [482, CX + 28, 24, 584, 647], [500, CX + 31, 22.5, 586, 644], [516, CX + 34, 23.5, 585, 640], [530, CX + 36, 21.5, 589, 637], [545, CX + 38, 20.5, 587, 631], [560, CX + 40, 20.5, 580, 624], [575, CX + 41.5, 23, 574.5, 622], [590, CX + 42, 21, 577, 620], [605, CX + 43.5, 21.5, 574.5, 620], [618, CX + 44.5, 18, 580, 617]], 5);
const seat = loft([[418, CX, 49, 577, 655], [436, CX, 54, 574, 656], [452, CX, 56.5, 575, 654], [462, CX, 53, 581, 650], [470, CX, 40, 590, 640]], 5);
const kneeCut: Pt[][] = [[[94, 516], [124, 516], [148, 530], [148, 556], [128, 572], [94, 572]], [[214, 516], [180, 516], [164, 530], [170, 556], [186, 574], [222, 574]]];
const LL: Pt[] = [[100, 473], [150, 473], [150, 480], [146, 500], [146, 522], [142, 532], [141, 550], [146, 575], [143, 596], [138, 610], [106, 607], [102, 596], [104, 575], [103, 555], [99, 535], [100, 500]], RL: Pt[] = [[158, 473], [208, 473], [207, 500], [213, 515], [213, 550], [222, 575], [225, 600], [220, 612], [192, 614], [184, 600], [179, 575], [175, 545], [168, 528], [164, 505]];
const BL: Pt[] = [[806, 436], [858, 436], [857, 466], [849, 500], [848, 520], [843, 535], [839, 555], [840, 580], [836, 600], [833, 616], [800, 612], [797, 600], [798, 575], [801, 550], [804, 530], [803, 512], [808, 480]];
const strapCut: Pt[][] = [[[794, 522], [848, 524], [844, 560], [794, 560]], [[924, 522], [870, 524], [874, 560], [924, 560]], [[860, 470], [924, 468], [924, 494], [860, 494]], [[812, 436], [812, 440], [906, 440], [906, 436]]];
add(blend(6, seat, leg, mirrorX(CX, leg)), C.WHITE, pantsW, { step: 1.5, rough: 0.8, err: 0.32, errLo: 2, decals: [
  front([96, 440, 216, 475], { min: 0.9, fade: 5, clip: [[[98, 446], [206, 446], [210, 477], [98, 477]]], hide: [[[84, 450], [99, 450], [99, 500], [84, 500]], [[190, 453], [222, 453], [222, 500], [194, 500]], [[128, 436], [158, 436], [152, 452], [146, 452]]] }),
  await art(front([92, 467, 152, 620], { min: 0.9, fade: 5, clip: [LL], hide: kneeCut }), { to: [88, 467, 148, 620] }),
  await art(front([160, 467, 230, 620], { min: 0.9, fade: 5, clip: [RL], hide: [...kneeCut, [[190, 453], [222, 453], [222, 512], [194, 508]]] }), { to: [155, 467, 225, 620] }),
  back([786, 436, 932, 620], { min: 0.9, fade: 5, clip: [BL, BL.map(([x, y]) => [1718 - x, y])], hide: strapCut }),
  side([568, 438, 652, 620], { min: 1.2, fade: 10, clip: [[[578, 442], [645, 442], [642, 480], [637, 520], [632, 530], [618, 565], [620, 590], [618, 612], [584, 616], [576, 604], [579, 590], [576, 575], [588, 545], [587, 515], [584, 470]]], hide: [[[584, 524], [642, 522], [634, 566], [610, 572], [586, 552]], [[592, 456], [634, 456], [632, 510], [592, 508]]] })] });
pair(union(rbox([CX + 56, 484, 613.5], [5.5, 24, 17], 3), rbox([CX + 56.5, 468, 613.5], [7.5, 10, 19], 2.5)), C.WHITE, (s) => (_x, y) => ['hips', `thigh${s}`, smooth(460, 482, y)], { step: 1.15, rough: 0.8, errLo: 1.5, decals: [side([590, 454, 638, 512], { min: 1.7, scale: 3.4, trim: 1.6, clip: [[[595, 461], [597, 459], [632, 462], [631, 478], [629, 500], [625, 508], [598, 506], [595, 500], [596, 478]]] })] });
for (const y0 of [533, 550.5]) pair(band(leg, 1.8, (x, y, z) => Math.abs(y - y0 - (z - 610) * 0.08) - 5.2), BELT, legW, { step: 1.1, rough: 0.7, errLo: 1.1 });
add(band(mirrorX(CX, leg), 1.7, (_x, y, z) => Math.max(Math.abs(y - 482) - 6, z - 618)), PATCH, legW('R'), { step: 1.1, rough: 0.6, errLo: 1.1 });
const KX = CX + 39, knee: Pt[] = [[-16, 532], [-11, 522], [-6, 519.5], [6, 519.5], [13, 528], [16, 543], [12, 558], [6, 569], [-6, 569], [-13, 558], [-17, 545]].map(([x, y]) => [KX + x, y]);
const kneeOut: Pt[] = knee.map(([x, y]) => [x - KX, y]);
for (const [k, lo, hi] of [[1, -1, 6], [0.76, 3, 7.8]]) pair(both(slab(kneeOut.map(([u, y]) => [KX + u * (k === 1 ? 1 : 0.72), 544.3 + (y - 544.3) * k]), 'z', 606, 654, 1.5), { f: (x, y, z) => Math.max(leg.f(x, y, z) - hi, lo - leg.f(x, y, z)) }, 2.6), C.BLUE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.45, errLo: 1.2, decals: [kneeArt(CX, KX, kneeOut)] });

addBoots(B, CX + 47, 0.26, 612, SOLE, 575, 661, 20.5, 0.9);

// ---------------------------------------------------------------- backpack and rifle
const px = (sx: number) => CX - (sx - BACK);
addPack(B, { zc: 552, r: 23, cap: 251, top: 262, band: 290, bot: 364, end: 382, plate: [276, 366, 39, 568, 585], gauge: 324,
  gaugeArt: await art(back([847.5, 315, 872.5, 340], { min: 1.8, scale: 7, clip: [[[849, 327.5], [852, 320], [860, 316.5], [868, 320], [871.5, 327.5], [868, 335.5], [860, 339], [852, 335.5]]] }), { to: [846.5, 311.5, 871.5, 336.5] }),
  hoses: [[[CX, 243, 552, 4], [px(850), 231, 551, 4], [px(834), 230, 550, 4], [px(818), 243, 549, 4], [px(815), 262, 549, 4], [px(821), 284, 553, 3.8], [px(829), 304, 560, 3.8], [px(830), 316, 566, 3.8]],
    [[px(832), 350, 562, 3.8], [px(821), 366, 555, 3.8], [px(819), 386, 552, 3.8], [px(830), 398, 552, 3.8], [px(841), 391, 552, 3.8], [px(846), 378, 552, 3.8]], [[px(886), 350, 562, 3.8], [px(897), 366, 555, 3.8], [px(899), 386, 552, 3.8], [px(888), 398, 552, 3.8], [px(877), 391, 552, 3.8], [px(872), 378, 552, 3.8]]],
  ports: [[px(830), 318, 565], [px(832), 348, 563], [px(886), 348, 563]] });
await addRifle(B, SOLE, 0.766, 0.2);

export default { name: 'chs-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
