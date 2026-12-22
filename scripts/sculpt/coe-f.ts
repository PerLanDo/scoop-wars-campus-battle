import { band, blend, both, bump, cap, cut, ell, frontZ, inflate, leaf, lerp, loft, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addCurvedPauldron, addHands, addHead, addHollowCollar, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 160, BACK = 839, AZ = 626, SOLE = 692, SCALE = 0.00525;
const B = makeBuilder(CX, BACK, AZ, true); // side faces LEFT
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#262326', HAIR2 = '#393338';
const RED = '#a92228', RED_DK = '#7d171c', CREAM = '#ebe7df', SHIRT = '#2c2c30', PANTS = '#343336';
const STEEL = '#9aa2ad', PLATE = '#646c78', DARK = '#2e2f34', BRASS = '#c29242', LEATHER = '#7c5636', LEATHER_DK = '#5a3d25', EMBER = '#ff8a24', GOLD = '#ffd454';

const armW = B.armW(324, 385);
const legW = B.legW(478, 548);
const pantsW = B.pantsW(478, 548);

// ---------------------------------------------------------------- head, messy high ponytail & brass goggles
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 277, neckBotY: 304, female: true, smile: 'open',
  skin: SKIN, irisDark: '#2b1810', irisMid: '#59331e', irisLight: '#8c5a38',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 186 + (u / 24) * 5 : lerp(191, 218, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(256, 218, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [164, CX, 20, AZ - 24, AZ + 32], [178, CX, 38, AZ - 40, AZ + 48], [198, CX, 43, AZ - 44, AZ + 50],
  [224, CX, 42, AZ - 44, AZ + 46], [248, CX, 36, AZ - 38, AZ + 34], [266, CX, 28, AZ - 30, AZ + 20],
], 5), { f: hairline }, 4);
const { drape } = makeHairHelpers(CX, AZ, mane, [CX, 204, AZ]);
add(inflate(mane, -0.5), '#1e1c20', 'head', { step: 1.5, rough: 0.72 });

// Layered cheek-framing bangs & messy high ponytail burst
const core: V3 = [CX, 204, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, core, 0.5, 9, 1);
const bangsA: Solid[] = [
  lk([CX + 6, 178, AZ + 46, 10], [CX - 22, 190, AZ + 49, 16], [CX - 38, 214, AZ + 45, 12], [CX - 46, 248, AZ + 34, 0]),
  lk([CX - 4, 178, AZ + 46, 10], [CX + 22, 192, AZ + 49, 15], [CX + 38, 216, AZ + 44, 11], [CX + 46, 248, AZ + 34, 0]),
  lk([CX - 18, 196, AZ + 40, 8], [CX - 44, 232, AZ + 30, 12], [CX - 48, 270, AZ + 20, 7], [CX - 40, 290, AZ + 16, 0]),
  lk([CX + 18, 196, AZ + 40, 8], [CX + 44, 232, AZ + 30, 12], [CX + 48, 270, AZ + 20, 7], [CX + 40, 290, AZ + 16, 0]),
];
const bangsB: Solid[] = [
  lk([CX + 2, 176, AZ + 47, 9], [CX - 10, 188, AZ + 50, 12], [CX - 16, 204, AZ + 49, 8], [CX - 14, 218, AZ + 46, 0]),
  lk([CX + 4, 176, AZ + 47, 9], [CX + 16, 188, AZ + 50, 11], [CX + 24, 204, AZ + 48, 7.5], [CX + 24, 218, AZ + 45, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? bangsA : bangsB).push(drape((k / 7 - 0.5) * 3.0, 174, 224, 13, 0.8));

// Messy high ponytail tuft bursting up & back (6 sculpted curved locks)
const pCore: V3 = [CX, 166, AZ - 36];
const pk = (...p: [number, number, number, number][]) => leaf(p, pCore, 0.54, 9, 1);
const tailA: Solid[] = [
  pk([CX, 164, AZ - 34, 15], [CX - 6, 142, AZ - 56, 22], [CX - 14, 154, AZ - 86, 17], [CX - 18, 188, AZ - 96, 0]),
  pk([CX + 4, 162, AZ - 34, 14], [CX + 18, 140, AZ - 54, 20], [CX + 28, 162, AZ - 82, 15], [CX + 26, 200, AZ - 88, 0]),
  pk([CX, 164, AZ - 34, 13], [CX + 4, 132, AZ - 46, 17], [CX + 8, 118, AZ - 66, 12], [CX + 6, 114, AZ - 82, 0]),
];
const tailB: Solid[] = [
  pk([CX - 4, 164, AZ - 34, 13], [CX - 22, 146, AZ - 54, 18], [CX - 34, 172, AZ - 78, 14], [CX - 30, 208, AZ - 82, 0]),
  pk([CX + 2, 166, AZ - 36, 13], [CX + 2, 166, AZ - 68, 18], [CX + 6, 198, AZ - 84, 13], [CX + 2, 228, AZ - 78, 0]),
  pk([CX - 2, 160, AZ - 32, 12], [CX - 12, 134, AZ - 42, 15], [CX - 20, 126, AZ - 62, 10], [CX - 24, 134, AZ - 74, 0]),
];
add(cap([CX, 168, AZ - 28], [CX, 160, AZ - 42], 14, 13), LEATHER, 'head', { step: 1.15, rough: 0.72 });
add(union(...bangsA, ...tailA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...bangsB, ...tailB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// Detailed brass goggles
const gy = ey - 30;
add(band(mane, 3.6, (_x, y) => Math.abs(y - gy) - 6.8, 2), LEATHER, 'head', { step: 1.3, rough: 0.72, errLo: 1 });
pair(cap([CX + 20, gy, AZ + 43], [CX + 20, gy, AZ + 58], 15, 15), BRASS, () => 'head', { step: 1.05, rough: 0.3, metal: 0.55 });
pair(cap([CX + 20, gy, AZ + 56], [CX + 20, gy, AZ + 60], 13.5, 13.5), '#8f6428', () => 'head', { step: 1, rough: 0.35, metal: 0.5 });
pair(ell([CX + 20, gy, AZ + 59], [11, 11, 5.2]), EMBER, () => 'head', { step: 1, glow: 0.85, rough: 0.12 });
pair(ell([CX + 17, gy - 3, AZ + 63], [3.2, 2.8, 1.4]), GOLD, () => 'head', { step: 0.9, glow: 1, far: false });
add(rbox([CX, gy, AZ + 52], [8, 4.2, 3.8], 1.4), BRASS, 'head', { step: 1, rough: 0.32, metal: 0.55 });

// ---------------------------------------------------------------- torso (varsity jacket + Thu'um crests + straps + backpack)
const flameCrest = (cx: number, y: number, s: number) => `
  <circle cx="${cx}" cy="${y}" r="${28 * s}" fill="${RED_DK}" stroke="${GOLD}" stroke-width="${2.8 * s}"/>
  <path d="M${cx} ${y - 24 * s} C${cx + 14 * s} ${y - 8 * s} ${cx + 18 * s} ${y + 8 * s} ${cx} ${y + 20 * s} C${cx - 18 * s} ${y + 8 * s} ${cx - 14 * s} ${y - 8 * s} ${cx} ${y - 24 * s}Z" fill="${EMBER}"/>
  <path d="M${cx} ${y - 16 * s} L${cx + 8 * s} ${y + 4 * s} L${cx} ${y + 16 * s} L${cx - 8 * s} ${y + 4 * s}Z" fill="${GOLD}"/>
  <line x1="${cx}" y1="${y - 12 * s}" x2="${cx}" y2="${y + 12 * s}" stroke="${RED_DK}" stroke-width="${2 * s}"/>`;

const chestArt: Decal = { view: 'front', rect: [CX + 12, 326, CX + 44, 360], glow: true, scale: 5, svg: flameCrest(CX + 28, 343, 0.48) };
const backArt: Decal = { view: 'back', rect: [BACK - 42, 316, BACK + 42, 404], glow: true, scale: 5, svg: flameCrest(BACK, 358, 1.15) };

const inner = loft([[296, CX, 24, AZ - 24, AZ + 24], [326, CX, 42, AZ - 28, AZ + 31], [380, CX, 42, AZ - 28, AZ + 33], [428, CX, 43, AZ - 28, AZ + 32]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.9 });

const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.22 + Math.sin(x * 0.07 + z * 0.05) * 2) * smooth(320, 406, y);
const coat = loft([
  [292, CX, 27, AZ - 28, AZ + 24], [312, CX, 50, AZ - 36, AZ + 34], [348, CX, 52, AZ - 38, AZ + 38],
  [394, CX, 53, AZ - 38, AZ + 40], [420, CX, 51, AZ - 36, AZ + 38],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(20, 17, smooth(298, 340, y)), AZ + 8 - z);
const shell = bump(cut(coat, { f: open }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), RED, 'chest', { step: 1.65, rough: 0.58, err: 0.34, decals: [chestArt, backArt] });

const hem = loft([[414, CX, 52, AZ - 36, AZ + 39], [430, CX, 50, AZ - 35, AZ + 38]], 2);
const hemAt = (a: number, b: number, front: boolean): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5, front ? -5 : x0(x) < 34 && z > AZ + 16 ? 5 : -5);
add(both(cut(hem, inflate(hem, -5)), { f: hemAt(414, 430, true) }, 0.8), RED, 'chest', { step: 1.5, rough: 0.7 });
for (const [a, b] of [[414.5, 419.5], [424, 430.5]]) add(band(hem, 0.9, hemAt(a, b, false), 2), CREAM, 'chest', { step: 1.3, rough: 0.85, errLo: 0.8 });
for (const s of [-1, 1]) {
  const zx = CX + s * 18.5;
  const teeth: Decal = { view: 'front', rect: [zx - 6, 302, zx + 6, 432], scale: 4, svg: Array.from({ length: 32 }, (_, k) => `<rect x="${zx - 5}" y="${304 + k * 4}" width="10" height="1.8" fill="#34363d"/>`).join('') };
  add(strand([304, 334, 368, 398, 418, 430].map((y) => [CX + s * lerp(19.5, 17.5, smooth(298, 340, y)), y, frontZ(y > 414 ? hem : coat, CX + 20 * s, Math.min(y, 428)) - 0.6, 1.8] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.95, rough: 0.35, metal: 0.3, errLo: 2.2, decals: [teeth] });
  add(both(inflate(shell, 1), tilt(rbox([CX + s * 38, 388, AZ + 30], [2.8, 13.5, 34], 1.5), CX + s * 38, 388, s * -0.5), 0.6), CREAM, 'chest', { step: 1, rough: 0.6, errLo: 0.8 });
}
addHollowCollar(B, 280, 314, 41, 32, RED, '#4a1b1f', CREAM);

pair(band(coat, 2.4, (x, y, z) => Math.max(Math.abs(x - (CX + 38)) - 5.5, 300 - y, y - 420, AZ - 12 - z), 2), LEATHER, () => 'chest', { step: 1.3, rough: 0.72, errLo: 1.1 });
pair(rbox([CX + 38, 342, AZ + 38], [7, 8.5, 4], 1.8), BRASS, () => 'chest', { step: 1, rough: 0.32, metal: 0.55 });
// Compact side-view leather backpack with Thu'um crest
add(rbox([CX, 354, AZ - 50], [34, 42, 18], 8), LEATHER, 'chest', { step: 1.45, rough: 0.78, decals: [backArt] });
add(rbox([CX, 382, AZ - 62], [28, 15, 10], 4), LEATHER_DK, 'chest', { step: 1.35, rough: 0.8 });

// ---------------------------------------------------------------- arms, riveted steel pauldrons, elbow pads & leather gloves
const sleeve = bump(loft([
  [308, CX + 48, 13, AZ - 22, AZ + 14], [326, CX + 58, 19.5, AZ - 26, AZ + 17],
  [360, CX + 68, 20, AZ - 26, AZ + 17], [396, CX + 74, 20.5, AZ - 24, AZ + 17], [424, CX + 76, 16.5, AZ - 20, AZ + 15],
], 5), (x, y, z) => 1.0 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(360, 388, y) + 0.3));
pair(sleeve, CREAM, armW, { step: 1.55, rough: 0.65 });
pair(band(sleeve, 1.5, (x, y) => Math.max(Math.abs(y - 338) - 10, CX + 46 - x)), RED, armW, { step: 1.3, rough: 0.58, errLo: 1.1 });
addCurvedPauldron(B, CX + 50, 314, AZ - 6, STEEL, PLATE, { w: 19, h: 20, d: 40, tiltAng: 0.25, rivets: true, rivetColor: '#e2e6ee', metal: 0.45, rough: 0.34 });
pair(band(sleeve, 2.4, (x, y, z) => Math.max(Math.hypot((x - (CX + 70)) / 11, (y - 388) / 14) * 11 - 11, z - (AZ - 12)), 2), STEEL, armW, { step: 1.3, rough: 0.38, metal: 0.4 });
pair(loft([[416, CX + 76, 18.5, AZ - 22, AZ + 17], [432, CX + 76, 16.5, AZ - 20, AZ + 15]], 3), RED, (s) => `fore${s}`, { step: 1.35, rough: 0.72 });
addHands(B, CX + 76, 430, AZ - 4, LEATHER, SKIN, true, STEEL);

// ---------------------------------------------------------------- belt, pouches, cargo pants, steel knee pads & crimson combat boots
const { legs } = addPants(B, {
  hipY: 440, crotchY: 478, kneeY: 548, ankleY: 604, legX: CX + 32, legWBase: 24.5,
  color: PANTS, pantsW, legW, beltColor: LEATHER_DK, buckleColor: BRASS,
  cargoColor: '#2c2c30', cargoFlapColor: '#3a3a40',
});
pair(rbox([CX + 43, 458, AZ + 14], [9.5, 14, 10], 3), LEATHER, () => 'hips', { step: 1.3, rough: 0.78 });
pair(rbox([CX + 46, 456, AZ - 10], [8.5, 13, 11], 3), LEATHER, () => 'hips', { step: 1.3, rough: 0.78 });
add(strand([[CX + 24, 446, AZ + 33, 2.8], [CX + 28, 474, AZ + 31, 2.8], [CX + 26, 496, AZ + 27, 3]], 4), BRASS, 'hips', { step: 1.1, rough: 0.32, metal: 0.55 });
pair(band(legs, 2, (_x, y) => Math.abs(y - 548) - 6), LEATHER_DK, legW, { step: 1.4, rough: 0.75, errLo: 1.2 });
addKneePad(B, CX + 34, 548, AZ + 25, STEEL, '#c4cbd4');
addBoots(B, CX + 36, AZ - 8, 604, SOLE, RED, STEEL, '#2a2220', undefined, 'combat');

// ---------------------------------------------------------------- weapon: Red & Brass Nib-Tipped Plasma Gear Launcher (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1238, 475, 0.82, true);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1095, 1265, 412, 22), RED, { rough: 0.42 }],
  [W.barrel(1078, 1104, 412, 25), STEEL, { rough: 0.35, metal: 0.5 }],
  [W.barrel(1258, 1296, 412, 18), BRASS, { rough: 0.32, metal: 0.55 }],
  [cap([CX, W.gy(412), W.gz(1078)], [CX, W.gy(412), W.gz(1006)], 19, 2), EMBER, { glow: 0.95, rough: 0.15 }],
  [W.plate([[1078, 396], [1004, 412], [1078, 428]], 4.5, 1.5), GOLD, { glow: 1, rough: 0.12 }],
  [W.barrel(1124, 1208, 412, 23.5), EMBER, { glow: 0.9, rough: 0.15 }],
  [W.barrel(1140, 1205, 382, 10), EMBER, { glow: 0.85, rough: 0.15 }],
  [W.barrel(1128, 1144, 382, 11.5), BRASS, { rough: 0.32, metal: 0.55 }],
  [W.barrel(1202, 1218, 382, 11.5), BRASS, { rough: 0.32, metal: 0.55 }],
  [strand([[CX + 18, W.gy(396), W.gz(1224), 4.5], [CX + 26, W.gy(424), W.gz(1248), 4.5], [CX + 16, W.gy(438), W.gz(1196), 4.5]], 4), BRASS, { rough: 0.32, metal: 0.55 }],
  [W.plate([[1224, 434], [1248, 434], [1254, 496], [1230, 498]], 7.5, 2), DARK, { rough: 0.72 }],
  [W.plate([[1166, 434], [1186, 434], [1192, 486], [1170, 488]], 6.8, 2), DARK, { rough: 0.72 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.2, rough: 0.45, err: 0.3, ...o });

export default { name: 'coe-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
