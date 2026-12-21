import { band, blend, leaf, both, bump, cap, cut, discX, ell, frontZ, inflate, lerp, loft, mirror, rbox, skin, slab, smooth, strand, tilt, turnY, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt, Weight } from './mesh.ts';

const CX = 167, BACK = 862;
const SKIN = '#dd9b69', HAIR = '#2c292c', BLUE = '#2a66c2', DEEP = '#2a5a9e', WHITE = '#e3e6ec', SHIRT = '#2d2d31', PANTS = '#323235', GLOVE = '#26262a', STEEL = '#8b929d', PLATE = '#59606b', CYAN = '#3fe3fa', DARK = '#3a3d44';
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
const skull = loft([[196, CX, 36, 604, 680], [215, CX, 40, 598, 687], [234, CX, 41.5, 598, 688.5], [246, CX, 41, 600, 686.5], [258, CX, 40.5, 606, 686.5], [270, CX, 37.5, 616, 686], [281, CX, 31, 628, 684.5], [290, CX, 23, 640, 682.5], [297, CX, 14, 650, 679], [301, CX, 7, 656, 674]], 4);
const face = blend(7,
  cut(cut(skull, ell([143, 247, 694], [15, 10, 7]), 6), ell([191, 247, 694], [15, 10, 7]), 6),
  cap([CX, 240, 684], [CX, 259, 689], 4.2, 5), ell([CX, 263, 691.5], [7, 5.6, 7.5]), ell([161, 266, 686], [4.5, 3.6, 4]), ell([173, 266, 686], [4.5, 3.6, 4]),
  ell([143, 267, 674], [13, 10, 10]), ell([191, 267, 674], [13, 10, 10]), // cheeks
  ell([CX, 288, 678], [15, 3.4, 6.5]), ell([CX, 293, 675], [13, 8, 9]), // lower lip, chin
);
const eye = (cx: number, m: number) => `
  <path d="M${cx - m * 12} 241.5 Q${cx} 240 ${cx + m * 12.5} 238.5 Q${cx + m * 13} 250 ${cx + m * 6} 254.5 Q${cx - m * 4} 257 ${cx - m * 9.5} 251 Q${cx - m * 12} 247 ${cx - m * 12} 241.5Z" fill="#eef1f7"/>
  <path d="M${cx - m * 12} 241.5 Q${cx} 240 ${cx + m * 12.5} 238.5 V243 Q${cx} 243.5 ${cx - m * 12} 245Z" fill="#9aaac6"/>
  <circle cx="${cx - m * 0.8}" cy="246.4" r="7.6" fill="#141c38"/><circle cx="${cx - m * 0.8}" cy="247" r="6.2" fill="#34508f"/><ellipse cx="${cx - m * 0.8}" cy="250" rx="4.2" ry="2.4" fill="#6f93cf"/>
  <circle cx="${cx - m * 0.8}" cy="246.2" r="3.7" fill="#0a0f1e"/><circle cx="${cx - 3.4}" cy="243.6" r="2" fill="#fff"/><circle cx="${cx + 2}" cy="249.4" r="0.9" fill="#dff"/>
  <path d="M${cx - m * 13.4} 243 Q${cx - m * 4} 238.4 ${cx + m * 14.6} 236.4 L${cx + m * 13.6} 241 Q${cx} 241 ${cx - m * 12} 243.6Z" fill="#1c1517"/>
  <path d="M${cx + m * 13} 240 Q${cx + m * 13.4} 250 ${cx + m * 6} 255 Q${cx - m * 4} 257.6 ${cx - m * 9.8} 251.6" fill="none" stroke="#3a2119" stroke-width="1.1" stroke-linecap="round"/>`;
const faceArt: Decal = {
  view: 'front', rect: [122, 212, 212, 300], scale: 6,
  svg: `<radialGradient id="b"><stop offset="0" stop-color="#e08a63" stop-opacity=".55"/><stop offset="1" stop-color="#e08a63" stop-opacity="0"/></radialGradient>
  <ellipse cx="141" cy="268" rx="13" ry="8" fill="url(#b)"/><ellipse cx="193" cy="268" rx="13" ry="8" fill="url(#b)"/>
  ${eye(143, -1)}${eye(191, 1)}
  <path d="M160.5 268.5 Q162.5 266.6 164.8 268.4 M169.2 268.4 Q171.5 266.6 173.5 268.5" stroke="#7a4024" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M151 275 Q168 279.5 185 271 Q182.6 284.6 168 285 Q155.6 284.4 151 275Z" fill="#5b1f1c"/>
  <path d="M153 276.2 Q168 280.4 183.6 273 Q181 282 168 282.6 Q157 282 153 276.2Z" fill="#fbfbfd"/><path d="M155 279.6 Q168 283 182 277" stroke="#c9ccd8" stroke-width=".6" fill="none"/>
  <path d="M148.6 273 Q150.4 275.4 152 275.4 Q168 280 184.4 271.8 Q186.4 270.4 186.8 267.8" stroke="#3b1614" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="M159 290.4 Q167 292.4 174 290.2" stroke="#9a5a38" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
};
add(face, SKIN, 'head', { step: 1.4, rough: 0.62, err: 0.22, decals: [faceArt] });
const fz = (x: number, y: number) => frontZ(face, x, y);
const brow = (pts: [number, number, number][]) => strand(pts.map(([x, y, r]) => [x, y, fz(x, y) + 0.3, r]));
pair(brow([[175, 236, 2.4], [183, 233, 3.9], [193, 228, 4], [201, 226.5, 3], [207.5, 231.5, 0.7]]), '#1f1a1b', () => 'head', { step: 1, rough: 0.9 });
add(loft([[284, CX, 20, 612, 656], [300, CX, 21, 606, 656], [326, CX, 27, 604, 657]]), '#c27f50', 'head', { step: 2 });

// Hair: a cap hugging the skull, then separate locks read off the front and side views.
const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 26 ? 203 + (u / 26) * 5 : lerp(208, 236, smooth(26, 40, u)); // lower edge on the forehead
  return z > 640 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(276, 236, smooth(604, 640, z)), -40);
};
const mane = both(blend(4, loft([[162, CX, 14, 612, 664], [170, CX, 32, 596, 682], [184, CX, 44, 585, 692], [202, CX, 47.5, 579, 693], [222, CX, 47.5, 577, 692], [240, CX, 45.5, 581, 690], [256, CX, 41, 589, 684], [270, CX, 33, 599, 672], [280, CX, 26, 606, 660]], 6)), { f: hairline }, 5);
const CORE: V3 = [CX, 214, 634], lock = (...p: [number, number, number, number][]) => leaf(p, CORE, 0.52);
const locks: Solid[] = [
  // crown: broad clumps sweeping up and back from the parting
  lock([178, 190, 678, 9], [160, 172, 668, 17], [139, 162, 656, 14], [126, 139, 644, 0]),
  lock([184, 184, 662, 10], [176, 168, 646, 17], [168, 159, 624, 13], [160, 140, 607, 0]),
  lock([182, 186, 682, 8], [193, 178, 676, 12], [200, 169, 674, 8], [194, 154, 676, 0]),
  lock([164, 184, 660, 10], [138, 176, 640, 17], [116, 176, 618, 13], [99, 160, 600, 0]),
  lock([160, 180, 636, 12], [140, 172, 612, 16], [128, 171, 598, 11], [116, 162, 582, 0]),
  // right side of the view
  lock([184, 190, 670, 9], [202, 182, 664, 9], [211, 178, 658, 6], [220, 182, 652, 0]),
  lock([186, 188, 660, 11], [206, 189, 654, 14], [217, 197, 650, 9], [222, 208, 648, 0]),
  lock([194, 194, 640, 13], [210, 202, 634, 13], [216, 212, 632, 8], [219, 224, 634, 0]),
  lock([190, 178, 640, 12], [204, 182, 624, 13], [211, 188, 610, 8], [217, 189, 598, 0]),
  // left side of the view
  lock([150, 190, 650, 11], [126, 190, 640, 15], [112, 194, 626, 11], [92, 202, 612, 0]),
  lock([146, 196, 642, 12], [122, 204, 634, 14], [113, 215, 632, 9], [109, 231, 632, 0]),
  lock([146, 200, 618, 13], [124, 206, 606, 14], [114, 214, 596, 9], [106, 222, 586, 0]),
  // back
  lock([176, 176, 622, 12], [184, 178, 600, 16], [188, 184, 586, 11], [193, 187, 568, 0]),
  lock([160, 186, 612, 12], [152, 194, 590, 16], [148, 202, 580, 11], [142, 220, 569, 0]),
  lock([186, 196, 606, 12], [196, 204, 590, 14], [200, 214, 583, 9], [206, 226, 574, 0]),
  lock([170, 200, 594, 10], [172, 218, 581, 14], [171, 234, 581, 10], [172, 246, 576, 0]),
  lock([150, 218, 590, 10], [146, 240, 587, 14], [148, 260, 594, 10], [150, 279, 600, 0]),
  lock([186, 218, 590, 10], [189, 240, 587, 14], [187, 260, 594, 10], [185, 279, 600, 0]),
  lock([168, 236, 584, 9], [168, 254, 588, 12], [168, 268, 595, 8], [168, 283, 602, 0]),
  lock([128, 224, 610, 9], [125, 242, 604, 11], [129, 258, 606, 8], [135, 274, 608, 0]),
  lock([206, 224, 610, 9], [209, 242, 604, 11], [205, 258, 606, 8], [199, 274, 608, 0]),
  // fringe
  lock([174, 184, 684, 8], [156, 189, 689, 12], [146, 203, 692, 9.5], [143, 226, 691, 0]),
  lock([160, 184, 682, 9], [136, 193, 682, 13], [123, 209, 674, 10], [112, 231, 662, 0]),
  lock([172, 186, 687, 7], [164, 192, 692, 7.5], [163, 199, 694, 5], [170, 207, 693, 0]),
  lock([176, 184, 686, 8], [190, 189, 690, 11], [194, 202, 693, 8.5], [185, 222, 692, 0]),
  lock([182, 184, 682, 9], [203, 192, 680, 12], [211, 206, 673, 9], [212, 227, 664, 0]),
];
// layered clumps over the crown and down the back, so no bare cap shows
const onHair = (a: number, y: number, out: number): V3 => { const dx = Math.sin(a), dz = -Math.cos(a); let t = 70; while (t > 5 && mane.f(CX + dx * t, y, 636 + dz * t) > 0) t -= 0.5; return [CX + dx * (t + out), y, 636 + dz * (t + out)]; };
const layers: Solid[] = [];
for (const [row, y, n, w, len] of [[0, 176, 7, 13, 34], [1, 194, 9, 13, 36], [2, 213, 9, 12.5, 36], [3, 233, 8, 11.5, 34]])
  for (let k = 0; k < n; k++) {
    const a = ((k + (row % 2) / 2) / (n - 1) - 0.5) * 3.5, s = a > 0 ? 0.05 : -0.05, at = (d: number, o: number, r: number): [number, number, number, number] => [...onHair(a + (s * d) / 12, Math.min(y + d, 274), o), r];
    if (a < 1.95) layers.push(leaf([at(-8, -4, w * 0.7), at(len * 0.3, -0.5, w), at(len * 0.72, 1.5, w * 0.62), at(len + (k % 3) * 4, 4.5, 0)], CORE, 0.42));
  }
for (const [k, x] of [146, 160, 175, 190].entries()) layers.push(lock([x + 4, 182, 682, 9], [x, 168, 664, 14], [x - 5, 164, 636, 14], [x - 9, 158 - (k % 2) * 7, 604, 0]));
const base = inflate(mane, -2.5), tuft = (l: Solid[], odd: number) => l.filter((_, k) => k % 2 === odd);
add(union(base, ...tuft(layers, 0), ...tuft(locks, 0)), HAIR, 'head', { step: 1.3, rough: 0.5, err: 0.5 });
add(union(...tuft(layers, 1), ...tuft(locks, 1)), '#37323a', 'head', { step: 1.3, rough: 0.46, err: 0.5 });

// Headset
const cup = (x: number) => [x, 250, 620] as V3;
pair(discX(cup(210), 19.5, 6, 3), '#232327', () => 'head', { step: 1.4 });
pair(discX(cup(217.5), 21, 5.5, 4), STEEL, () => 'head', { step: 1.4, rough: 0.35, metal: 0.35 });
pair(discX(cup(221), 16.5, 2.4, 1), '#2f7fb8', () => 'head', { step: 1.2, rough: 0.3 });
pair(cut(discX(cup(221), 17, 3, 0.9), discX(cup(224), 13.4, 9, 0.5)), CYAN, () => 'head', { step: 0.9, glow: 0.9, errLo: 0.9 });
pair(union(slab([[620, 239], [622, 248], [631, 250], [622, 252], [620, 261], [618, 252], [609, 250], [618, 248]], 'x', 221, 224.4, 0.3)), '#b6fbff', () => 'head', { step: 0.8, glow: 1, far: false });
add(cap([221, 236, 614], [228.5, 206, 596], 3, 2.4), DARK, 'head', { step: 1.1, rough: 0.4 });
add(cap([228.8, 205, 595.5], [230.8, 197, 590.5], 2.7, 2.2), CYAN, 'head', { step: 1, glow: 0.9 });
add(strand([[217, 264, 632, 3], [213, 272, 650, 2.4], [205, 279, 676, 2.2], [197, 284, 691, 2.3], [193, 284.5, 693, 3.6]]), '#2a2b30', 'head', { step: 1.1, rough: 0.45 });

// Visor: a curved pane standing off the face
const vis: F = (x, y, z) => { const u = (x - CX) / 47.5, w = (z - 636) / 62; return (Math.hypot(u, w) - 1) * 50; };
const lens = (inset: number): F => (x, y, z) => { const u = x0(x), low = 262 - 7.5 * (1 - smooth(4, 20, u)) - smooth(34, 48, u) * 9; return Math.max(234 + inset - y, y - low + inset, 652 + inset - z); };
const pane: Solid = { f: (x, y, z) => Math.max(Math.abs(vis(x, y, z)) - 0.9, lens(0)(x, y, z)), b: [118, 232, 650, 216, 264, 700] };
add(pane, '#7fdcf2', 'head', { glass: true, glow: 0.8, step: 1.2, rough: 0.1 });
add(both({ f: (x, y, z) => Math.abs(vis(x, y, z)) - 1.5, b: [117, 231, 648, 217, 265, 701] }, { f: (x, y, z) => Math.max(lens(-0.6)(x, y, z), -lens(1.7)(x, y, z)) }, 0.6), CYAN, 'head', { step: 0.85, glow: 0.85, err: 0.3, errLo: 0.9 });
pair(rbox([212.5, 243.5, 645], [4, 10, 10], 2), DEEP, () => 'head', { step: 1.2, rough: 0.35 });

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
// shoulder pads: white straps over the shoulder
const pad = tilt(bump(both(cut({ f: (x, y, z) => (Math.hypot((y - 338) / 36, (z - 617) / 38) - 1) * 35, b: [196, 298, 576, 240, 344, 658] }, { f: (x, y, z) => (Math.hypot((y - 338) / 30, (z - 617) / 31) - 1) * 29 }, 2), rbox([216, 318, 617], [18.5, 23, 45], 4), 3),
  (x, y, z) => -0.9 * Math.max(0, 1 - Math.abs(x - 217) / 1.3) - 0.7 * Math.max(0, 1 - Math.abs(Math.abs(x - 216) - 15) / 1.2) * (Math.hypot(y - 338, z - 617) > 31 ? 1 : 0)), 216, 318, 0.24);
pair(pad, WHITE, (s) => (x, y, z) => ['chest', `arm${s}`, 0.35], { step: 1.2, rough: 0.6, err: 0.2, errLo: 1.6 });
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
  pair(cap([HX + 8, 477, z], [HX + 7, 487, z], r + 0.5, r + 0.4), GLOVE, (s) => `fore${s}`, { step: 1, err: 0.16, rough: 0.7 });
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
