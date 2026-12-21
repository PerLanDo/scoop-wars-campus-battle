import { band, blend, leaf, both, bump, cap, cut, discX, ell, frontZ, inflate, lerp, loft, mirror, rbox, skin, slab, smooth, strand, tilt, turnY, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt, Weight } from './mesh.ts';

const CX = 167, BACK = 862;
const SKIN = '#e39f69', HAIR = '#2c292c', BLUE = '#2a66c2', DEEP = '#2a5a9e', WHITE = '#e3e6ec', SHIRT = '#2d2d31', PANTS = '#323235', GLOVE = '#26262a', STEEL = '#8b929d', PLATE = '#59606b', CYAN = '#3fe3fa', DARK = '#3a3d44';
const parts: Part[] = [];
const add = (s: Solid, color: string, w: Part['w'], o: Partial<Part> = {}) => { parts.push({ s, color, w, ...o }); };
/** Adds a part modelled on the fighter's left (right side of the front view) to both sides. */
const pair = (s: Solid, color: string, w: (side: 'L' | 'R') => Part['w'], o: Partial<Part> = {}) => { add(s, color, w('L'), o); add(mirror(s, CX), color, w('R'), o); };
const x0 = (x: number) => Math.abs(x - CX);

// ---------------------------------------------------------------- bone weights
const armW = (s: 'L' | 'R'): Weight => (_x, y) => (y < 372 ? ['chest', `arm${s}`, smooth(322, 350, y)] : [`arm${s}`, `fore${s}`, smooth(382, 416, y)]);
const legW = (s: 'L' | 'R'): Weight => (_x, y) => (y < 522 ? ['hips', `thigh${s}`, smooth(468, 510, y)] : [`thigh${s}`, `shin${s}`, smooth(537, 569, y)]);
const pantsW: Weight = (x, y, z) => { const [a, b, w] = legW(x > CX ? 'L' : 'R')(x, y, z); return a === 'hips' ? [a, b, w * smooth(0, 16, x0(x))] : [a, b, w]; };

// ---------------------------------------------------------------- head
const skull = loft([[196, CX, 36, 604, 680], [215, CX, 40, 598, 687], [234, CX, 41.5, 598, 688.5], [246, CX, 41, 600, 686.5], [258, CX, 40.5, 606, 686.5], [270, CX, 37.5, 616, 685.5], [281, CX, 30, 628, 684], [290, CX, 20.5, 640, 681.5], [297, CX, 11.5, 650, 678], [301, CX, 5, 656, 673]], 4);
const face = blend(7,
  cut(cut(skull, ell([145, 247, 695], [14, 9, 6]), 6), ell([189, 247, 695], [14, 9, 6]), 6),
  cap([CX, 246, 684], [CX, 262, 687], 3, 4), ell([CX, 265.5, 687], [7, 5.2, 7]), ell([161.5, 268, 685], [4, 3.2, 4]), ell([172.5, 268, 685], [4, 3.2, 4]),
  ell([143, 265, 672], [14, 12, 9]), ell([191, 265, 672], [14, 12, 9]), // cheeks
  ell([CX, 287, 678.5], [12, 3, 5]), ell([CX, 293, 674], [11, 7.5, 8]), // lower lip, chin
);
const eye = (cx: number, m: number) => { // cx = pupil, m = outward
  const x = (d: number) => cx + m * d;
  return `<path d="M${x(-10.5)} 246 Q${x(-8)} 237.4 ${x(1)} 236.8 Q${x(10)} 237 ${x(13)} 244 Q${x(11.5)} 254.6 ${x(2)} 255.4 Q${x(-8)} 255 ${x(-10.5)} 246Z" fill="#f6f8fd"/>
  <circle cx="${cx}" cy="246.2" r="8.7" fill="#142660"/><circle cx="${cx}" cy="246.8" r="7.3" fill="#2750ae"/><ellipse cx="${cx}" cy="250.4" rx="5.2" ry="2.8" fill="#6c9ae4"/>
  <circle cx="${cx}" cy="246" r="4.4" fill="#081028"/><circle cx="${cx - 3.4}" cy="242.4" r="2.3" fill="#fff"/><circle cx="${cx + 3}" cy="250" r="1" fill="#e4f2ff"/>
  <path d="M${x(-11.6)} 247 Q${x(-9)} 235.8 ${x(1)} 235 Q${x(11)} 235 ${x(14.6)} 244.6 Q${x(9)} 238.8 ${x(1)} 238.4 Q${x(-7)} 238.6 ${x(-11.6)} 247Z" fill="#17131c"/>
  <path d="M${x(13.2)} 245 Q${x(11.6)} 255 ${x(2)} 255.8 Q${x(-6)} 255.6 ${x(-9.6)} 250" fill="none" stroke="#4a2a1f" stroke-width="1" stroke-linecap="round"/>`;
};
const faceArt: Decal = {
  view: 'front', rect: [122, 212, 212, 300], scale: 6,
  svg: `<radialGradient id="b"><stop offset="0" stop-color="#e08a63" stop-opacity=".55"/><stop offset="1" stop-color="#e08a63" stop-opacity="0"/></radialGradient>
  <ellipse cx="141" cy="268" rx="13" ry="8" fill="url(#b)"/><ellipse cx="193" cy="268" rx="13" ry="8" fill="url(#b)"/>
  ${eye(146, -1)}${eye(188, 1)}
  <ellipse cx="167" cy="272" rx="8" ry="1.8" fill="#8a4a2a" opacity=".45"/><path d="M161 270.6 Q162.6 269.4 164.2 270.6 M169.8 270.6 Q171.4 269.4 173 270.6" stroke="#6e3820" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <path d="M149.5 276 Q167 281 185.5 272 Q181.5 285 166.5 285 Q155 284.6 149.5 276Z" fill="#5b1f1c"/>
  <path d="M151.6 277.2 Q167 281.8 183.6 273.8 Q179.8 283.2 166.5 283.4 Q156.4 283 151.6 277.2Z" fill="#fdfdfe"/>
  <path d="M148.6 275 Q150 276.4 152 276.8 Q168 280.6 184.6 272.6 L186.2 271.2" stroke="#3b1614" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
};
const neck = loft([[268, CX, 23, 608, 664], [288, CX, 20, 610, 661], [304, CX, 21.5, 606, 660], [328, CX, 27, 604, 659]], 4);
const headMesh = blend(5, face, neck);
add(headMesh, SKIN, (_x, y) => ['chest', 'head', smooth(322, 296, y)], { step: 1.4, rough: 0.62, err: 0.22, decals: [faceArt] });
const fz = (x: number, y: number) => frontZ(face, x, y);
const brow = (pts: [number, number, number][]) => strand(pts.map(([x, y, r]) => [x, y, fz(x, y) - 0.8, r]));
pair(brow([[174, 235.5, 2], [181, 232, 3.3], [190, 227, 3.4], [197.5, 224.6, 2.7], [204.5, 230, 0.6]]), '#1f1a1b', () => 'head', { step: 1, rough: 0.9 });

// Hair: a cap hugging the skull, then separate locks read off the front and side views.
const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 26 ? 203 + (u / 26) * 5 : lerp(208, 236, smooth(26, 40, u)); // lower edge on the forehead
  return z > 640 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(276, 236, smooth(604, 640, z)), -40);
};
const mane = both(blend(4, loft([[162, CX, 14, 612, 664], [170, CX, 32, 596, 682], [184, CX, 44, 585, 692], [202, CX, 47.5, 579, 693], [222, CX, 47.5, 577, 692], [240, CX, 45.5, 581, 690], [256, CX, 41, 589, 684], [270, CX, 33, 599, 672], [280, CX, 26, 606, 660]], 6)), { f: hairline }, 5);
const CORE: V3 = [CX, 214, 634], lock = (...p: [number, number, number, number][]) => leaf(p, CORE, 0.54, 9, 1);
const onHair = (a: number, y: number, out: number): V3 => { const dx = Math.sin(a), dz = -Math.cos(a); let t = 70; while (t > 5 && mane.f(CX + dx * t, y, 636 + dz * t) > 0) t -= 0.5; return [CX + dx * (t + out), y, 636 + dz * (t + out)]; };
/** A clump lying on the head from the crown to a pointed tip; a = angle from straight back. */
const drape = (a: number, y0: number, y1: number, w: number, lift: number) => {
  const at = (t: number, o: number, r: number): [number, number, number, number] => [...onHair(a + (a > 0 ? 0.12 : -0.12) * t, lerp(y0, y1, t), o + lift), r];
  return leaf([at(0, -5, w * 0.6), at(0.35, -0.5, w), at(0.7, 0.8, w * 0.72), at(1, 3.4, 0)], CORE, 0.45, 9, 1);
};
// Long clumps sweep up, back and sideways from one point above the forehead. Neighbours alternate between the two tones.
const locksA: Solid[] = [
  lock([182, 188, 682, 10], [164, 173, 674, 21], [141, 161, 660, 19], [129, 151, 650, 11.5], [124, 137, 643, 0]),
  lock([184, 186, 684, 8], [197, 177, 680, 13.5], [204, 169, 675, 11], [206, 159, 668, 0]),
  lock([174, 182, 664, 12], [160, 171, 634, 21.5], [150, 169, 606, 16], [143, 161, 580, 0]),
  lock([168, 190, 664, 11], [135, 187, 640, 19.5], [111, 196, 622, 13], [91, 202, 610, 0]),
  lock([186, 190, 676, 10], [205, 190, 664, 15.5], [217, 200, 654, 10.5], [223, 207, 648, 0]),
  lock([188, 180, 650, 13], [203, 182, 622, 19], [210, 192, 602, 12.5], [214, 206, 588, 0]),
  lock([160, 184, 682, 10], [136, 193, 682, 15.5], [123, 209, 674, 11], [111, 231, 662, 0]),
  lock([174, 183, 686, 10], [189, 189, 691, 13.5], [195, 202, 693, 9.5], [186, 222, 692, 0]),
  lock([174, 185, 687, 9], [168, 193, 692, 12], [165, 204, 693, 8.5], [164, 216, 691, 0]), // fills forehead parting gap
];
const locksB: Solid[] = [
  lock([184, 184, 674, 10], [178, 168, 655, 22], [168, 159, 632, 19.5], [162, 150, 614, 10.5], [159, 137, 604, 0]),
  lock([172, 188, 672, 11], [144, 177, 652, 21.5], [117, 177, 626, 18], [103, 170, 608, 10.5], [97, 158, 597, 0]),
  lock([174, 188, 684, 7.5], [155, 180, 683, 12], [140, 177, 677, 9], [128, 178, 667, 0]),
  lock([188, 186, 676, 8.5], [202, 180, 668, 11], [211, 177, 660, 7.5], [220, 182, 652, 0]),
  lock([190, 186, 660, 13], [209, 194, 642, 16.5], [217, 204, 634, 10.5], [221, 216, 628, 0]),
  lock([176, 180, 640, 11], [174, 177, 605, 20], [171, 181, 588, 13], [168, 188, 569, 0]),
  lock([158, 188, 650, 12], [126, 198, 636, 17.5], [115, 210, 626, 11.5], [110, 224, 614, 0]),
  lock([160, 182, 630, 13], [137, 185, 606, 18.5], [126, 196, 592, 12.5], [119, 211, 582, 0]),
  lock([174, 184, 684, 9.5], [156, 188, 689, 14.5], [147, 202, 692, 11], [143, 226, 691, 0]),
  lock([182, 184, 682, 10], [203, 192, 680, 14.5], [212, 206, 673, 10], [213, 228, 664, 0]),
];
const swept = [ // over the crown
  lock([181, 184, 692, 10], [176, 169, 674, 18], [170, 161, 640, 19], [160, 156, 618, 12], [150, 150, 598, 0]),
  lock([171, 184, 692, 10], [156, 169, 674, 18], [136, 167, 648, 16.5], [122, 165, 630, 10], [111, 161, 614, 0]),
  lock([188, 184, 678, 10], [191, 170, 650, 18.5], [191, 165, 624, 17.5], [190, 164, 604, 11], [192, 159, 582, 0]),
  lock([186, 183, 691, 9], [187, 168, 674, 15.5], [184, 162, 648, 12.5], [180, 154, 628, 0]),
];
locksA.push(swept[0], swept[3]); locksB.push(swept[1], swept[2]);
for (const s of [-1, 1]) { // along the sides, pointing back
  const side = (...p: [number, number, number, number][]) => lock(...p.map(([x, y, z, w]) => [CX + s * x, y, z, w] as [number, number, number, number]));
  locksA.push(side([38, 184, 672, 9], [48, 191, 644, 15], [51, 197, 618, 12], [51, 204, 592, 0]));
  locksB.push(side([41, 200, 662, 8], [50, 208, 638, 12.5], [52, 214, 616, 9], [52, 222, 596, 0]));
}
for (let k = 0; k < 9; k++) (k % 2 ? locksA : locksB).push(drape((k / 8 - 0.5) * 3.3, 176, 224 - (k % 3) * 4, 13.5, 0.4));
for (let k = 0; k < 6; k++) (k % 2 ? locksB : locksA).push(drape(((k + 0.5) / 6 - 0.5) * 2.9, 168, 209 + (k % 2) * 4, 13, 3));
add(inflate(mane, -1), '#242125', 'head', { step: 1.6, rough: 0.8, err: 0.35 }); // short, smooth sides and back
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.5, err: 0.3 });
add(union(...locksB), '#353037', 'head', { step: 1.15, rough: 0.46, err: 0.3 });

// Headset
const cup = (x: number) => [x, 250, 620] as V3;
pair(discX(cup(210), 19.5, 6, 3), '#232327', () => 'head', { step: 1.4 });
pair(discX(cup(217.5), 21, 5.5, 4), STEEL, () => 'head', { step: 1.4, rough: 0.35, metal: 0.35 });
pair(discX(cup(221), 15, 2.4, 1), '#2f7fb8', () => 'head', { step: 1.2, rough: 0.3 });
pair(cut(discX(cup(221), 15.6, 3, 0.8), discX(cup(224), 13, 9, 0.5)), CYAN, () => 'head', { step: 0.9, glow: 0.9, errLo: 0.9 });
pair(union(slab([[620, 240], [621.3, 248.7], [630, 250], [621.3, 251.3], [620, 260], [618.7, 251.3], [610, 250], [618.7, 248.7]], 'x', 221, 224.4, 0.3)), '#b6fbff', () => 'head', { step: 0.8, glow: 1, far: false });
add(cap([221, 236, 614], [228.5, 206, 596], 3, 2.4), DARK, 'head', { step: 1.1, rough: 0.4 });
add(cap([228.8, 205, 595.5], [230.8, 197, 590.5], 2.7, 2.2), CYAN, 'head', { step: 1, glow: 0.9 });
add(strand([[217, 264, 632, 3], [213, 272, 650, 2.4], [205, 279, 676, 2.2], [197, 284, 691, 2.3], [193, 284.5, 693, 3.6]]), '#2a2b30', 'head', { step: 1.1, rough: 0.45 });

// Visor: a curved cyan glass pane standing off the face with crisp specular sheen
const vis: F = (x, y, z) => { const u = (x - CX) / 47.5, w = (z - 636) / 62; return (Math.hypot(u, w) - 1) * 50; };
const lens = (inset: number): F => (x, y, z) => { const u = x0(x), low = 262 - 7.5 * (1 - smooth(4, 20, u)) - smooth(34, 48, u) * 9; return Math.max(234 + inset - y, y - low + inset, 652 + inset - z); };
const pane: Solid = { f: (x, y, z) => Math.max(Math.abs(vis(x, y, z)) - 0.9, lens(0)(x, y, z)), b: [118, 232, 650, 216, 264, 700] };
const visorArt: Decal = {
  view: 'front', rect: [118, 232, 216, 264], glow: true, scale: 4,
  svg: `<linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bf4ff" stop-opacity=".72"/><stop offset=".55" stop-color="#38d2f7" stop-opacity=".42"/><stop offset="1" stop-color="#58e5ff" stop-opacity=".68"/></linearGradient>
  <rect x="118" y="232" width="98" height="32" fill="url(#vg)"/>
  <polygon points="127,232 140,232 128,264 119,264" fill="#ffffff" opacity=".42"/>
  <polygon points="144,232 149,232 137,264 132,264" fill="#ffffff" opacity=".26"/>
  <polygon points="186,232 197,232 185,264 176,264" fill="#ffffff" opacity=".32"/>`,
};
add(pane, '#4cdcf7', 'head', { glass: true, glow: 0.95, step: 1.2, rough: 0.08, decals: [visorArt] });
add(both({ f: (x, y, z) => Math.abs(vis(x, y, z)) - 1.7, b: [117, 231, 648, 217, 265, 701] }, { f: (x, y, z) => Math.max(lens(-0.7)(x, y, z), -lens(1.9)(x, y, z)) }, 0.6), '#76f2ff', 'head', { step: 0.85, glow: 0.95, err: 0.3, errLo: 0.9 });
pair(rbox([212.5, 243.5, 645], [4.2, 10.5, 10.5], 2), DEEP, () => 'head', { step: 1.2, rough: 0.35 });

// ---------------------------------------------------------------- torso
const folds: F = (x, y, z) => 0.9 * Math.sin(y * 0.21 + Math.sin(x * 0.07 + z * 0.05) * 2.1) * smooth(330, 415, y);
const coat = blend(10,
  loft([[298, CX, 26, 604, 652], [306, CX, 42, 594, 658], [318, CX, 55, 588, 664], [335, CX, 59, 586, 669], [360, CX, 58, 586, 675], [390, CX, 58.5, 586, 680], [414, CX, 63, 584, 685], [426, CX, 63.5, 585, 686], [434, CX, 58, 589, 683]], 6));
const open: F = (x, y, z) => Math.max(x0(x) - lerp(23, 20.5, smooth(300, 340, y)), 640 - z);
const inner = loft([[314, CX, 26, 604, 657], [319, CX, 37, 600, 660], [328, CX, 47, 596, 662], [360, CX, 49, 594, 667], [400, CX, 49, 594, 671], [436, CX, 48, 598, 670], [450, CX, 47, 600, 668]], 4);
add(inner, SHIRT, 'chest', { step: 2, rough: 0.9, err: 0.5 });
add(band(inner, 2.2, slab([[153, 337], [158, 345], [177, 345], [182, 337], [186, 340], [183, 354], [183, 366], [186, 376], [181, 377], [176, 370], [159, 370], [154, 377], [149, 376], [152, 366], [152, 354], [149, 340]], 'z', 640, 700, 0.6).f, 2), PLATE, 'chest', { step: 1.1, rough: 0.45, metal: 0.2 });

const M = (cx: number, y: number, s: number, fill: string) => { // The Motherboard's M
  const p = (a: number[][]) => a.map(([u, v]) => `${cx + u * s},${y + v * s}`).join(' ');
  return `<g fill="${fill}"><polygon points="${p([[-25, -31], [0, -13], [25, -31], [25, -18], [0, 2, 0], [-25, -18]])}"/><polygon points="${p([[-25, -13], [-14.5, -5.5], [-14.5, 9], [-25, 18]])}"/><polygon points="${p([[25, -13], [14.5, -5.5], [14.5, 9], [25, 18]])}"/><polygon points="${p([[-10, 2], [0, 9, 0], [10, 2], [10, 6], [0, 13.5], [-10, 6]])}"/></g>`;
};
const wire = (d: string, dots: [number, number][] = [], w = 1.7) => `<g fill="none" stroke="#5feaff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/>${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9"/>`).join('')}</g>`;
const flip = (cx: number, s: string) => `${s}<g transform="translate(${cx * 2} 0) scale(-1 1)">${s}</g>`;
const backArt: Decal = {
  view: 'back', rect: [806, 303, 918, 430], glow: true, scale: 4,
  svg: flip(BACK, wire('M839 304 V317 L851 327 V336 M823 332 L828 340 H834 M813 343 H821 L828 351 M808 354 H816 L824 363 H828 M830 385 L821 393 V407 M843 385 V391 L829 402 V428 M852 381 V391 L838 402 V428', [[811.5, 343], [830, 353], [830.5, 363], [830.5, 383], [821, 409], [852, 379.5]])) + M(BACK, 360, 1, '#d9fbff'),
};
const chestArt: Decal = { view: 'front', rect: [188, 335, 218, 366], scale: 5, svg: M(203, 351, 0.44, '#eef2fb') };
const shell = bump(cut(coat, { f: open }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), BLUE, 'chest', { step: 1.7, rough: 0.55, err: 0.34, decals: [backArt, chestArt] });
// hem: white, blue, white rib
const hem = loft([[430, CX, 58.5, 588, 682], [438, CX, 57.5, 589, 681.5], [449, CX, 56, 590, 681]], 2);
const hemAt = (a: number, b: number, front: boolean): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5, front ? -5 : x0(x) < 40 && z > 650 ? 5 : -5);
add(both(cut(hem, inflate(hem, -5)), { f: hemAt(430, 449, true) }, 0.8), BLUE, 'chest', { step: 1.5, rough: 0.7 });
for (const [a, b] of [[430.5, 436], [441, 449.5]]) add(band(hem, 0.9, hemAt(a, b, false), 2), WHITE, 'chest', { step: 1.3, rough: 0.85, err: 0.4, errLo: 0.8 });
// zip
for (const s of [-1, 1]) {
  const teeth: Decal = { view: 'front', rect: [CX + s * 21.5 - 6, 308, CX + s * 21.5 + 6, 454], scale: 4, svg: Array.from({ length: 36 }, (_, k) => `<rect x="${CX + s * 21.5 - 6}" y="${309 + k * 4}" width="12" height="1.9" fill="#34363d"/>`).join('') };
  add(strand([310, 335, 365, 400, 432, 450].map((y) => [CX + s * lerp(22, 20.5, smooth(300, 340, y)), y, frontZ(y > 432 ? hem : coat, CX + 23 * s, Math.min(y, 447)) - 0.6, 2] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.9, rough: 0.35, metal: 0.3, err: 0.4, errLo: 2.6, decals: [teeth] });
  // slanted pockets
  add(both(inflate(shell, 1), tilt(rbox([CX + s * 44, 401, 660], [2.9, 14.5, 40], 1.5), CX + s * 44, 401, s * -0.52), 0.6), WHITE, 'chest', { step: 1, rough: 0.6, errLo: 0.8 });
}
// collar, tilted up at the back
const ring = loft([[280, CX, 45, 596, 676], [300, CX, 42, 598, 672], [316, CX, 36, 598, 664], [328, CX, 34, 598, 662]], 1);
const lip = (y: number, z: number) => 281 + Math.max(0, z - 598) * 0.3 - y;
const collar = both(cut(ring, inflate(ring, -5)), { f: (x, y, z) => Math.max(lip(y, z), z > 640 ? lerp(25, 19, smooth(292, 326, y)) - x0(x) : -9) }, 3);
add(collar, BLUE, 'chest', { step: 1.4, rough: 0.55 });
add(both(cut(inflate(ring, -4.4), inflate(ring, -6)), { f: (x, y, z) => Math.max(lip(y, z) + 1, z > 640 ? lerp(26, 20, smooth(292, 326, y)) - x0(x) : -9) }), '#9aa0ac', 'chest', { step: 1.5, rough: 0.9, err: 0.6 });
add(band(ring, 0.8, (x, y, z) => Math.max(lip(y, z) + 7.5, -lip(y, z) - 11, z > 640 ? lerp(27, 22, smooth(292, 326, y)) - x0(x) : -9), 2), WHITE, 'chest', { step: 1.1, rough: 0.7, errLo: 0.9 });

// ---------------------------------------------------------------- arms
const sleeve = bump(loft([[314, 224, 7, 606, 632], [320, 226, 14, 596, 638], [334, 232, 19.5, 589, 641], [356, 239, 20, 588, 641], [380, 246, 21, 589, 641], [404, 253, 23.5, 588, 642], [420, 258, 24.5, 591, 644], [430, 261, 22.5, 598, 645], [437, 262, 17, 606, 644]], 5),
  (x, y, z) => 1.1 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(376, 398, y) + 0.3));
const sleeveArt: Decal = {
  view: 'side', rect: [590, 354, 646, 434], glow: true, scale: 4,
  svg: wire('M595 358 V362 L603 370 V398 L613 408 V424 L616 432 M612 367 V398 L620 406 V426 L624 432 M630 360 V366 L620 374 V398 L630 412 V420 L638 430 M606 374 V396', [[612, 365], [606, 372]]),
};
const wrist = wire('M238 356 L243 367 L252 373 L258 384 V398 L262 410 V426 M240 398 L245 406 L243 414 L250 422 V430', [[238.5, 397]]);
const sleeveFront = (side: number): Decal => ({ view: 'front', rect: side > 0 ? [232, 350, 268, 436] : [2 * CX - 268, 350, 2 * CX - 232, 436], glow: true, scale: 4, svg: side > 0 ? wrist : `<g transform="translate(${2 * CX} 0) scale(-1 1)">${wrist}</g>` });
add(sleeve, BLUE, armW('L'), { step: 1.6, rough: 0.55, err: 0.34, decals: [sleeveArt, sleeveFront(1)] });
add(mirror(sleeve, CX), BLUE, armW('R'), { step: 1.6, rough: 0.55, err: 0.34, decals: [sleeveArt, sleeveFront(-1)] });
// shoulder pads: layered steel-bordered white quilted armor plates over the shoulder
const padBase = both(cut({ f: (x, y, z) => (Math.hypot((y - 338) / 36.5, (z - 617) / 38.5) - 1) * 35.5, b: [195, 297, 575, 241, 345, 659] }, { f: (x, y, z) => (Math.hypot((y - 338) / 30, (z - 617) / 31) - 1) * 29 }, 2), rbox([216, 318, 617], [18.5, 23, 45], 4), 3);
const padQuilt: F = (x, y, z) => {
  const ang = Math.atan2(z - 617, 338 - y); // angle across shoulder top
  const seam = -1.25 * (Math.max(0, 1 - Math.abs(ang - 0.38) / 0.08) + Math.max(0, 1 - Math.abs(ang + 0.38) / 0.08) + Math.max(0, 1 - Math.abs(ang) / 0.07));
  const rimGroove = -0.85 * Math.max(0, 1 - Math.abs(Math.abs(x - 216) - 14.5) / 1.4);
  return seam + rimGroove;
};
const pad = tilt(bump(padBase, padQuilt, 2), 216, 318, 0.24);
const padBorder = tilt(both(cut({ f: (x, y, z) => (Math.hypot((y - 338) / 35.2, (z - 617) / 37.2) - 1) * 34.5, b: [193, 296, 573, 243, 346, 661] }, { f: (x, y, z) => (Math.hypot((y - 338) / 29.5, (z - 617) / 30.5) - 1) * 29 }, 2), rbox([216, 318, 617], [20.2, 24.4, 47], 4.5), 2.5), 216, 318, 0.24);
const padFrontArt = (side: number): Decal => ({
  view: 'front',
  rect: side > 0 ? [196, 298, 240, 344] : [2 * CX - 240, 298, 2 * CX - 196, 344],
  scale: 5,
  svg: (() => {
    const s = `<g fill="none" stroke="#5b6574" stroke-width="1.5" stroke-linecap="round">
      <path d="M202 308 L228 315 M200 318 L231 325 M201 329 L232 335"/>
      <rect x="201" y="302" width="29" height="36" rx="4" stroke="#475161" stroke-width="1.6"/>
    </g>
    <circle cx="206" cy="333" r="1.7" fill="#7c8798"/><circle cx="225" cy="337" r="1.7" fill="#7c8798"/>`;
    return side > 0 ? s : `<g transform="translate(${2 * CX} 0) scale(-1 1)">${s}</g>`;
  })(),
});
const padBackArt = (side: number): Decal => ({
  view: 'back',
  rect: side > 0 ? [BACK - 240 + CX, 298, BACK - 196 + CX, 344] : [BACK + 196 - CX, 298, BACK + 240 - CX, 344],
  scale: 5,
  svg: (() => {
    const ox = side > 0 ? BACK - 216 + CX : BACK + 216 - CX;
    return `<g fill="none" stroke="#5b6574" stroke-width="1.5" stroke-linecap="round">
      <path d="M${ox - 13} 312 L${ox + 13} 312 M${ox - 14} 322 L${ox + 14} 322 M${ox - 13} 332 L${ox + 13} 332"/>
      <rect x="${ox - 14}" y="303" width="28" height="34" rx="4" stroke="#475161" stroke-width="1.6"/>
    </g>`;
  })(),
});
pair(padBorder, PLATE, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.2, rough: 0.45, metal: 0.25, err: 0.25, errLo: 1.8 });
add(pad, WHITE, () => ['chest', 'armL', 0.35], { step: 1, rough: 0.52, err: 0.16, errLo: 1.5, decals: [padFrontArt(1), padBackArt(1)] });
add(mirror(pad, CX), WHITE, () => ['chest', 'armR', 0.35], { step: 1, rough: 0.52, err: 0.16, errLo: 1.5, decals: [padFrontArt(-1), padBackArt(-1)] });
// M patch on the sleeve
const patchArt: Decal = { view: 'side', rect: [597, 328, 632, 360], scale: 6, svg: `<g fill="${BLUE}"><polygon points="603.5,334 615,341.5 626,334 626,340.5 615,347.5 603.5,340.5"/><polygon points="603.5,342.5 609,346 609,350 603.5,349.5"/><polygon points="626,342.5 620.5,346 620.5,350 626,349.5"/></g>` };
pair(both(band(sleeve, 2, rbox([250, 343, 614.5], [40, 13.5, 16], 5).f, 2), { f: (x) => 236 - x }), WHITE, armW, { step: 1.2, rough: 0.6, decals: [patchArt] });
pair(band(sleeve, 2.4, (x, y, z) => Math.max(Math.hypot((x - 254) / 11, (y - 400) / 14.5) * 11 - 11, z - 606), 2), PLATE, armW, { step: 1.3, rough: 0.5, metal: 0.2 }); // elbow pad
pair(bump(loft([[430, 261.5, 19, 606, 646], [440, 263, 18.5, 609, 647], [452, 264, 16.5, 613, 647]], 4), (x, _y, z) => 0.7 * Math.sin(Math.atan2(x - 263, z - 628) * 22), 1), WHITE, (s) => `fore${s}`, { step: 1.4, rough: 0.85, err: 0.5 });

// ---------------------------------------------------------------- hands
const HX = 264;
pair(blend(6, loft([[446, HX, 12, 619, 645], [458, HX, 13.5, 617, 652], [474, HX, 13, 617, 657], [483, HX, 11, 619, 656]], 5), ell([HX + 2, 478, 637], [12, 9, 19])), GLOVE, (s) => `fore${s}`, { step: 1.2, err: 0.18, rough: 0.7 });
for (const [k, z] of [622, 632, 642, 651.5].entries()) {
  const r = k === 0 ? 4.6 : 5.2;
  pair(cap([HX + 8, 477, z], [HX + 7, 487, z], r + 1.3, r + 1.1), GLOVE, (s) => `fore${s}`, { step: 1, err: 0.16, rough: 0.7 });
  pair(strand([[HX + 7, 488, z, r], [HX + 1, 494, z, r], [HX - 7, 491, z, r - 0.3], [HX - 9, 484, z, r - 1]], 3), SKIN, (s) => `fore${s}`, { step: 1, err: 0.16, rough: 0.6 });
  pair(ell([HX + 12.6, 478, z], [2, 2.2, 2.4]), STEEL, (s) => `fore${s}`, { step: 0.9, rough: 0.35, metal: 0.4, far: false });
}
pair(strand([[HX - 6, 464, 650, 5.6], [HX - 8, 472, 655, 5.4]], 3), GLOVE, (s) => `fore${s}`, { step: 1.3, rough: 0.7 });
pair(strand([[HX - 8, 473, 655.5, 4.6], [HX - 7, 483, 658, 4.2]], 3), SKIN, (s) => `fore${s}`, { step: 1.3, rough: 0.6 });
pair(rbox([HX + 12.4, 462, 632], [2, 5.5, 9.5], 1.4), SKIN, (s) => `fore${s}`, { step: 1, rough: 0.6 });

// ---------------------------------------------------------------- legs
const wrinkles: F = (x, y, z) => 1.2 * Math.sin(y * 0.36 + Math.sin((x - CX) * 0.12 + z * 0.09) * 2) * (0.25 + smooth(556, 575, y) * smooth(603, 592, y));
const leg = loft([[470, 194, 26, 598, 658], [490, 198, 28, 598, 657], [510, 202, 27, 599, 656], [530, 205, 27, 600, 653], [548, 209, 25.5, 601, 650], [562, 211, 26.5, 596, 650], [577, 213, 29, 590, 650], [590, 213, 27.5, 592, 647], [600, 214, 21, 597, 640]], 6);
const seat = loft([[436, CX, 45, 601, 662], [452, CX, 48, 598, 660], [472, CX, 53, 596, 660], [488, CX, 50, 598, 658], [496, CX, 40, 602, 652]], 7);
const pants = bump(blend(9, seat, leg, mirror(leg, CX)), wrinkles);
const pantsArt: Decal = { view: 'back', rect: [812, 450, 912, 492], scale: 3, svg: flip(BACK, '<g fill="none" stroke="#1d1c1b" stroke-width="1.3"><path d="M821 455 H848 V476 L841 480 H828 L821 476Z M821 461 H848"/><path d="M862 450 V492"/></g>') };
add(pants, PANTS, pantsW, { step: 1.8, rough: 0.9, err: 0.4, decals: [pantsArt] });
pair(loft([[596, 214, 18.5, 598, 637], [618, 214, 17.5, 599, 636]], 3), '#242426', (s) => `shin${s}`, { step: 1.5, rough: 0.95 });
const legs = blend(9, seat, leg);
const slant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (213 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2, slant(507, 0.17, 6.2)), DEEP, legW, { step: 1.4, rough: 0.6, errLo: 1.2 });
pair(band(legs, 2, slant(552, 0.05, 6.2)), DEEP, legW, { step: 1.4, rough: 0.6, errLo: 1.2 });
pair(band(legs, 2.2, (x, y, z) => Math.max(Math.abs(x - 205 - (y - 470) * 0.13) - 5, 446 - y, y - 505, 630 - z)), DEEP, legW, { step: 1.3, rough: 0.6, errLo: 1.2 });
for (const [x, y] of [[203, 461], [210, 502]]) {
  const z = frontZ(legs, x, y) + 2.4;
  pair(tilt(cut(rbox([x, y, z], [7, 7, 2.2], 1.6), rbox([x, y, z], [4.4, 4.4, 9], 1)), x, y, -0.12), '#aeb4bf', legW, { step: 0.9, rough: 0.3, metal: 0.45 });
}
// thigh pouch
pair(blend(1, rbox([232, 502, 625], [7.5, 23, 17], 4)), '#2f2f31', (s) => `thigh${s}`, { step: 1.5, rough: 0.8 });
pair(rbox([233.5, 487, 625], [8, 10, 18.5], 3.5), '#3d3d40', (s) => `thigh${s}`, { step: 1.5, rough: 0.75 });
pair(rbox([240.5, 494, 625], [2, 5, 4], 1.2), STEEL, (s) => `thigh${s}`, { step: 1, rough: 0.35, metal: 0.4, far: false });
// knee pad
const knee: [number, number][] = [[203, 536], [224, 535], [231, 542], [234, 557], [228, 570], [218, 575], [205, 572], [199, 558], [199, 545]];
const plateZ = (x: number, y: number) => 661 - Math.max(0, Math.abs(x - 216) - 8) * 0.55 - Math.max(0, 545 - y) * 0.5 - Math.max(0, y - 553) * 0.42;
const cop: Solid = { f: (x, y, z) => Math.max((z - plateZ(x, y)) * 0.85, 640 - z), b: [194, 530, 639, 239, 580, 663] };
pair(both(cop, slab(knee, 'z', 630, 680, 1), 2.4), PLATE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.1, rough: 0.45, metal: 0.2, err: 0.2, errLo: 1.2 });
pair(both(inflate(cop, 1), slab([[206, 539], [222, 538], [228, 545], [229, 553], [204, 554], [203, 546]], 'z', 630, 680, 1), 1), '#7b838f', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.4, metal: 0.25, errLo: 1 });
for (const [x, y] of [[206, 545], [226, 544], [208, 566], [224, 566]]) pair(ell([x, y, plateZ(x, y) + 0.8], [1.3, 2, 1.2]), '#2c3037', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 0.8, far: false });
// belt
const waist = loft([[430, CX, 49, 597, 673], [449, CX, 49, 597, 671]], 2);
add(waist, DEEP, 'hips', { step: 1.8, rough: 0.6 });
add(rbox([CX, 439, 674], [12.5, 9, 4], 2.5), STEEL, 'hips', { step: 1.1, rough: 0.35, metal: 0.4 });
add(rbox([CX, 439, 677], [6, 5, 3], 1.5), '#aab0bb', 'hips', { step: 1, rough: 0.35, metal: 0.4, far: false });

// ---------------------------------------------------------------- shoes, modelled straight and then turned out
const AX = 214, AZ = 617, toe = (s: Solid) => turnY(s, AX, AZ, 0.5), shoe = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.4, rough: 0.5, ...o });
const foot = (g: number): F => (x, _y, z) => { // sole outline
  const t = smooth(590, 700, z), r = lerp(17, 23, t) + g, cz = Math.max(602, Math.min(678, z));
  return Math.hypot((x - AX - t * 1.5) * (23 / (lerp(17, 23, t))), z - cz) - 23 - g + (r - r);
};
const soleS: Solid = { f: (x, y, z) => { const a = foot(0)(x, y, z) + 3, b = Math.abs(y - 673 + smooth(660, 700, z) * 1.5) - 9 + 3; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 3; }, b: [186, 658, 576, 242, 684, 704] };
shoe(cut(soleS, rbox([AX, 684, 632], [40, 3.5, 9], 2), 3), '#d3d7e0');
const upper = both(blend(12, loft([[612, AX, 19.5, 594, 640], [640, AX, 19, 592, 645], [668, AX, 19.5, 588, 660]], 4), ell([AX + 1.5, 664, 672], [21.5, 19, 27]), ell([AX, 652, 645], [18.5, 18, 22])), { f: (_x, y) => y - 670 }, 2);
shoe(upper, BLUE, { err: 0.28 });
shoe(band(upper, 1.4, (x, y, z) => Math.max(Math.hypot((x - AX - 1) / 15, (z - 666) / 17) * 15 - 15, 658 - z, y - 656)), WHITE, { errLo: 1.2 }); // toe panel
shoe(band(upper, 0.9, (x, y, z) => Math.max(Math.abs(z - 690 + (656 - y) * -0.2) - 40, 657.5 - y + Math.max(0, 672 - z) * 0.35, 664 - z)), '#3a74dd'); // toe cap
shoe(band(upper, 3, (_x, y, z) => Math.max(Math.abs((z - 652) * 0.62 + (y - 640) * 0.78) - 6.5, y - 654, 636 - z)), WHITE, { errLo: 1.2 }); // strap
shoe(band(upper, 1, (x, y, z) => Math.max(z - 634, 637 - y, y - 652 + Math.max(0, 606 - z) * 0.35 - Math.max(0, z - 612) * 0.5)), '#c3c8d2', { errLo: 1 }); // heel quarter
shoe(cut(loft([[606, AX, 23, 591, 640], [617, AX, 23.5, 590, 642], [632, AX, 22.5, 590, 643], [637, AX, 21, 592, 642]], 4), { f: (x, y, z) => Math.max(Math.hypot(x - AX, z - 616) - 19, y - 618) }, 2), BLUE); // ankle collar
shoe(rbox([AX, 614, 641], [10, 12, 4.5], 3), WHITE); // tongue
shoe(band(loft([[606, AX, 23, 591, 640], [617, AX, 23.5, 590, 642], [632, AX, 22.5, 590, 643], [637, AX, 21, 592, 642]], 4), 1, (_x, y, z) => Math.max(Math.abs(y - 627.5) - 6, z - 614)), CYAN, { errLo: 0.9, glow: 0.7, step: 1.1 });
shoe(both(inflate(soleS, 0.9), { f: (x, y, z) => Math.max(Math.abs(y - 673) - 3.6, Math.min(Math.abs(z - 594) - 10, Math.abs(z - 657) - 11)) }, 0.8), CYAN, { glow: 0.8, step: 1.1, errLo: 0.9 });
shoe(both(inflate(upper, 1), { f: (x, y, z) => Math.max(Math.abs(z - 641 + Math.abs(y - 657) * 0.75) - 3, Math.abs(y - 657) - 9, 9 - Math.abs(x - AX)) }, 0.6), CYAN, { glow: 0.8, step: 1, errLo: 0.9 });

// ---------------------------------------------------------------- twin blasters, from the WEAPON panel; origin = grip
const GS = 0.86, gz = (u: number) => 632 + (u - 1078) * GS, gy = (v: number) => 682 + (v - 430) * GS;
const plate = (pts: [number, number][], h: number, e = 1.5) => slab(pts.map(([u, v]) => [gz(u), gy(v)]), 'x', CX - h, CX + h, e);
const blaster: [Solid, string, Partial<Part>?][] = [
  [plate([[1055, 402], [1068, 386], [1074, 384], [1171, 384], [1172, 401], [1172, 430], [1158, 430], [1158, 414], [1112, 414], [1106, 418], [1072, 418], [1060, 412]], 10, 3), BLUE, { err: 0.25 }],
  [plate([[1050, 399], [1058, 394], [1062, 408], [1056, 411], [1050, 408]], 7), DARK],
  [plate([[1072, 385], [1076, 380.5], [1082, 380.5], [1086, 385]], 4, 0.8), DARK], [plate([[1159, 385], [1161, 379.5], [1168, 379.5], [1169, 385]], 3, 0.8), DARK],
  [plate([[1100, 382.5], [1118, 382.5], [1115, 388], [1103, 388]], 7, 0.8), DARK],
  [plate([[1118, 415], [1158, 415], [1158, 429], [1120, 429], [1116, 424]], 11, 2), DARK, { rough: 0.8 }],
  ...[1124, 1132, 1140, 1148].map((u): [Solid, string] => [plate([[u, 420], [u + 3.5, 420], [u + 3.5, 430.5], [u, 430.5]], 11.8, 0.6), '#25272c']),
  [plate([[1066, 416], [1088, 418], [1086, 428], [1080, 438], [1078, 452], [1077, 464], [1070, 465], [1051, 453], [1053, 446], [1064, 432]], 6.5, 2.5), PLATE, { rough: 0.6 }],
  [plate([[1070, 432], [1080, 430], [1079, 442], [1074, 455], [1065, 450]], 7.6, 1.5), '#33302e', { rough: 0.95 }],
  [cut(plate([[1084, 417], [1116, 417], [1108, 435], [1086, 435]], 3.5, 1.2), plate([[1089, 420.5], [1110, 420.5], [1105, 431], [1090, 431]], 9, 1)), PLATE],
  [plate([[1090, 419], [1095, 419], [1097, 429], [1093, 429]], 1.8, 0.6), '#c06a35', { far: false }],
  [{ f: (x, y, z) => Math.max(Math.hypot(x - CX, y - gy(400)) - 7.6, Math.abs(z - gz(1175)) - 6), b: [CX - 8, gy(400) - 8, gz(1175) - 7, CX + 8, gy(400) + 8, gz(1175) + 7] }, '#a5abb7', { rough: 0.3, metal: 0.4 }],
  [{ f: (x, y, z) => Math.max(Math.hypot(x - CX, y - gy(400)) - 5.2, Math.abs(z - gz(1181.6)) - 0.8), b: [CX - 6, gy(400) - 6, gz(1180), CX + 6, gy(400) + 6, gz(1184)] }, CYAN, { glow: 1 }],
  [cut(discX([CX, gy(402), gz(1080)], 9.8, 12, 1.5), discX([CX, gy(402), gz(1080)], 7.6, 20, 0.5)), DARK, { rough: 0.35 }],
  [discX([CX, gy(402), gz(1080)], 7.4, 11, 1), '#35b6e6', { glow: 0.55 }], [cut(discX([CX, gy(402), gz(1080)], 5.4, 11.7, 0.5), discX([CX, gy(402), gz(1080)], 3.8, 20, 0.4)), '#c4fbff', { glow: 1, far: false }],
  [plate([[1117, 399], [1123, 396], [1148, 396], [1153, 400], [1158, 401], [1158, 404], [1150, 405], [1146, 408.5], [1123, 408.5], [1117, 405]], 11, 1), CYAN, { glow: 0.9 }],
  [plate([[1097, 399], [1113, 399], [1113, 405], [1097, 405]], 10.7, 0.6), CYAN, { glow: 0.7, far: false }],
];
for (const [s, c, o] of blaster) for (const b of ['gunR', 'gunL'] as Bone[]) add(s, c, b, { step: 1.1, rough: 0.45, err: 0.3, ...o });

export default { name: 'ccs-m', cx: CX, backCx: BACK, sole: 682, axisZ: 632, scale: 0.00525, parts } satisfies Sculpt;
