import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, lerp, loft, mirror, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addCurvedPauldron, addHands, addHead, addHollowCollar, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 240, BACK = 963, AZ = 737, SOLE = 688, SCALE = 0.0053;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#262326', HAIR2 = '#373236';
const RED = '#a92228', RED_DK = '#7d171c', CREAM = '#ebe7df', SHIRT = '#2c2c30', PANTS = '#343336';
const STEEL = '#9aa2ad', PLATE = '#646c78', DARK = '#2e2f34', BRASS = '#c29242', LEATHER = '#7c5636', LEATHER_DK = '#5a3d25', EMBER = '#ff8a24', GOLD = '#ffd454';

const armW = B.armW(320, 385);
const legW = B.legW(474, 545);
const pantsW = B.pantsW(474, 545);

// ---------------------------------------------------------------- head, spiky hair & detailed brass goggles
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 272, neckBotY: 300, smile: 'open',
  skin: SKIN, irisDark: '#2b1810', irisMid: '#59331e', irisLight: '#8c5a38',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 26 ? 182 + (u / 26) * 6 : lerp(188, 218, smooth(26, 40, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(252, 218, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [148, CX, 18, AZ - 24, AZ + 32], [160, CX, 36, AZ - 38, AZ + 48], [178, CX, 45, AZ - 46, AZ + 54],
  [200, CX, 47, AZ - 48, AZ + 54], [222, CX, 45, AZ - 46, AZ + 50], [244, CX, 39, AZ - 38, AZ + 40],
  [260, CX, 29, AZ - 28, AZ + 26],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 200, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 8, 174, AZ + 42, 10], [CX - 14, 154, AZ + 32, 21], [CX - 34, 142, AZ + 16, 17], [CX - 48, 134, AZ + 4, 0]),
  lk([CX + 12, 176, AZ + 42, 10], [CX + 28, 160, AZ + 28, 17], [CX + 44, 154, AZ + 14, 13], [CX + 56, 148, AZ + 2, 0]),
  lk([CX, 168, AZ + 18, 12], [CX - 4, 150, AZ - 10, 20], [CX - 8, 150, AZ - 36, 15], [CX - 12, 156, AZ - 54, 0]),
  lk([CX - 22, 184, AZ + 38, 10], [CX - 44, 176, AZ + 24, 16], [CX - 56, 172, AZ + 10, 11], [CX - 64, 170, AZ - 2, 0]),
  lk([CX + 22, 184, AZ + 38, 10], [CX + 44, 178, AZ + 22, 15], [CX + 56, 178, AZ + 8, 10], [CX + 62, 182, AZ - 4, 0]),
  lk([CX + 4, 176, AZ + 48, 8.5], [CX - 4, 188, AZ + 52, 11], [CX - 8, 200, AZ + 51, 7], [CX - 10, 212, AZ + 48, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 172, AZ + 38, 10], [CX, 150, AZ + 20, 21], [CX - 4, 134, AZ + 2, 16], [CX - 8, 124, AZ - 14, 0]),
  lk([CX + 10, 172, AZ + 36, 10], [CX + 20, 152, AZ + 16, 19], [CX + 28, 142, AZ - 6, 14], [CX + 34, 134, AZ - 22, 0]),
  lk([CX - 14, 180, AZ + 42, 10], [CX - 34, 182, AZ + 22, 17], [CX - 48, 190, AZ + 6, 12], [CX - 56, 198, AZ - 8, 0]),
  lk([CX + 14, 180, AZ + 44, 9.5], [CX + 26, 190, AZ + 50, 12], [CX + 32, 204, AZ + 48, 8], [CX + 30, 218, AZ + 42, 0]),
  lk([CX - 6, 170, AZ + 14, 11], [CX - 24, 158, AZ - 12, 18], [CX - 34, 162, AZ - 34, 13], [CX - 40, 170, AZ - 48, 0]),
  lk([CX + 12, 172, AZ + 10, 11], [CX + 28, 162, AZ - 14, 17], [CX + 36, 168, AZ - 34, 12], [CX + 42, 176, AZ - 46, 0]),
];
for (let k = 0; k < 12; k++) (k % 2 ? locksA : locksB).push(drape((k / 11 - 0.5) * 3.2, 164, 214 - (k % 3) * 4, 13, 0.8));
add(inflate(mane, -1), '#1f1c20', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.15, rough: 0.48 });

// Detailed brass engineer goggles resting on forehead with glowing amber lenses
const gy = ey - 32;
add(band(mane, 3.6, (_x, y) => Math.abs(y - gy) - 7, 2), LEATHER, 'head', { step: 1.3, rough: 0.72, errLo: 1 });
pair(cap([CX + 21, gy, AZ + 44], [CX + 21, gy, AZ + 60], 15.5, 15.5), BRASS, () => 'head', { step: 1.05, rough: 0.3, metal: 0.55 });
pair(cap([CX + 21, gy, AZ + 58], [CX + 21, gy, AZ + 62], 14, 14), '#8f6428', () => 'head', { step: 1, rough: 0.35, metal: 0.5 });
pair(ell([CX + 21, gy, AZ + 61], [11.5, 11.5, 5.5]), EMBER, () => 'head', { step: 1, glow: 0.85, rough: 0.12 });
pair(ell([CX + 18, gy - 3, AZ + 65], [3.5, 3, 1.5]), GOLD, () => 'head', { step: 0.9, glow: 1, far: false });
add(rbox([CX, gy, AZ + 54], [8.5, 4.5, 4], 1.5), BRASS, 'head', { step: 1, rough: 0.32, metal: 0.55 });
pair(rbox([CX + 40, gy, AZ + 36], [4, 9, 8], 1.5), BRASS, () => 'head', { step: 1.1, rough: 0.35, metal: 0.5 });

// ---------------------------------------------------------------- torso (crimson varsity jacket + Thu'um flame-quill crest + leather backpack straps)
const flameCrest = (cx: number, y: number, s: number) => `
  <circle cx="${cx}" cy="${y}" r="${28 * s}" fill="${RED_DK}" stroke="${GOLD}" stroke-width="${2.8 * s}"/>
  <path d="M${cx} ${y - 24 * s} C${cx + 14 * s} ${y - 8 * s} ${cx + 18 * s} ${y + 8 * s} ${cx} ${y + 20 * s} C${cx - 18 * s} ${y + 8 * s} ${cx - 14 * s} ${y - 8 * s} ${cx} ${y - 24 * s}Z" fill="${EMBER}"/>
  <path d="M${cx} ${y - 16 * s} L${cx + 8 * s} ${y + 4 * s} L${cx} ${y + 16 * s} L${cx - 8 * s} ${y + 4 * s}Z" fill="${GOLD}"/>
  <line x1="${cx}" y1="${y - 12 * s}" x2="${cx}" y2="${y + 12 * s}" stroke="${RED_DK}" stroke-width="${2 * s}"/>`;

const chestArt: Decal = { view: 'front', rect: [CX + 14, 322, CX + 48, 358], glow: true, scale: 5, svg: flameCrest(CX + 31, 340, 0.52) };
const inner = loft([[292, CX, 26, AZ - 25, AZ + 26], [322, CX, 46, AZ - 30, AZ + 33], [380, CX, 47, AZ - 30, AZ + 35], [428, CX, 46, AZ - 30, AZ + 34]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.9 });

const folds: F = (x, y, z) => 0.9 * Math.sin(y * 0.22 + Math.sin(x * 0.07 + z * 0.05) * 2) * smooth(316, 405, y);
const coat = loft([
  [288, CX, 30, AZ - 30, AZ + 26], [306, CX, 56, AZ - 38, AZ + 36], [344, CX, 58, AZ - 40, AZ + 40],
  [392, CX, 59, AZ - 40, AZ + 42], [418, CX, 56, AZ - 38, AZ + 40],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(22, 18.5, smooth(294, 336, y)), AZ + 8 - z);
const shell = bump(cut(coat, { f: open }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), RED, 'chest', { step: 1.65, rough: 0.58, err: 0.34, decals: [chestArt] });

// Striped red-cream-red varsity hem + silver zipper + slanted cream pockets + hollow collar
const hem = loft([[412, CX, 57, AZ - 38, AZ + 41], [428, CX, 55, AZ - 37, AZ + 40]], 2);
const hemAt = (a: number, b: number, front: boolean): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5, front ? -5 : x0(x) < 38 && z > AZ + 16 ? 5 : -5);
add(both(cut(hem, inflate(hem, -5)), { f: hemAt(412, 428, true) }, 0.8), RED, 'chest', { step: 1.5, rough: 0.7 });
for (const [a, b] of [[412.5, 417.5], [422, 428.5]]) add(band(hem, 0.9, hemAt(a, b, false), 2), CREAM, 'chest', { step: 1.3, rough: 0.85, errLo: 0.8 });
for (const s of [-1, 1]) {
  const zx = CX + s * 20;
  const teeth: Decal = { view: 'front', rect: [zx - 6, 298, zx + 6, 430], scale: 4, svg: Array.from({ length: 32 }, (_, k) => `<rect x="${zx - 5}" y="${300 + k * 4}" width="10" height="1.8" fill="#34363d"/>`).join('') };
  add(strand([300, 330, 365, 396, 416, 428].map((y) => [CX + s * lerp(21, 19, smooth(294, 336, y)), y, frontZ(y > 412 ? hem : coat, CX + 22 * s, Math.min(y, 426)) - 0.6, 1.9] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.95, rough: 0.35, metal: 0.3, errLo: 2.2, decals: [teeth] });
  add(both(inflate(shell, 1), tilt(rbox([CX + s * 42, 386, AZ + 32], [3, 14, 36], 1.5), CX + s * 42, 386, s * -0.5), 0.6), CREAM, 'chest', { step: 1, rough: 0.6, errLo: 0.8 });
}
addHollowCollar(B, 274, 310, 44, 34, RED, '#4a1b1f', CREAM);

// Front leather backpack straps with brass buckles
pair(band(coat, 2.5, (x, y, z) => Math.max(Math.abs(x - (CX + 42)) - 6, 294 - y, y - 418, AZ - 12 - z), 2), LEATHER, () => 'chest', { step: 1.3, rough: 0.72, errLo: 1.1 });
pair(rbox([CX + 42, 338, AZ + 40], [7.5, 9, 4], 1.8), BRASS, () => 'chest', { step: 1, rough: 0.32, metal: 0.55 });

// Multi-pocket canvas/leather backpack on back (chest bone) with big Thu'um crest
const packArt: Decal = { view: 'back', rect: [BACK - 44, 304, BACK + 44, 394], glow: true, scale: 5, svg: flameCrest(BACK, 346, 1.1) };
add(rbox([CX, 348, AZ - 56], [42, 48, 22], 9), LEATHER, 'chest', { step: 1.45, rough: 0.78, decals: [packArt] });
add(rbox([CX, 382, AZ - 70], [34, 18, 12], 5), LEATHER_DK, 'chest', { step: 1.35, rough: 0.8 });
pair(rbox([CX + 22, 382, AZ - 76], [5, 16, 4], 1.5), BRASS, () => 'chest', { step: 1.1, rough: 0.35, metal: 0.5 });

// ---------------------------------------------------------------- arms, riveted steel pauldrons, elbow pads & fingerless leather gloves
const sleeve = bump(loft([
  [302, CX + 54, 14, AZ - 24, AZ + 14], [320, CX + 64, 21, AZ - 28, AZ + 18],
  [356, CX + 74, 22, AZ - 28, AZ + 18], [392, CX + 80, 22.5, AZ - 26, AZ + 18], [420, CX + 82, 18, AZ - 22, AZ + 16],
], 5), (x, y, z) => 1.05 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(356, 386, y) + 0.3));
pair(sleeve, CREAM, armW, { step: 1.55, rough: 0.65 });
// Red shoulder trim patch + riveted curved steel pauldron!
pair(band(sleeve, 1.5, (x, y) => Math.max(Math.abs(y - 332) - 10, CX + 52 - x)), RED, armW, { step: 1.3, rough: 0.58, errLo: 1.1 });
addCurvedPauldron(B, CX + 56, 310, AZ - 6, STEEL, PLATE, { w: 21, h: 22, d: 44, tiltAng: 0.25, rivets: true, rivetColor: '#e2e6ee', metal: 0.45, rough: 0.34 });
// Steel elbow pads + red/cream ribbed cuff
pair(band(sleeve, 2.5, (x, y, z) => Math.max(Math.hypot((x - (CX + 76)) / 12, (y - 384) / 15) * 12 - 12, z - (AZ - 12)), 2), STEEL, armW, { step: 1.3, rough: 0.38, metal: 0.4 });
pair(loft([[412, CX + 82, 20, AZ - 24, AZ + 18], [428, CX + 82, 17.5, AZ - 22, AZ + 16]], 3), RED, (s) => `fore${s}`, { step: 1.35, rough: 0.72 });
addHands(B, CX + 82, 428, AZ - 4, LEATHER, SKIN, true, STEEL);

// ---------------------------------------------------------------- belt + utility pouches + cargo pants + steel knee pads + crimson combat boots
const { legs } = addPants(B, {
  hipY: 438, crotchY: 472, kneeY: 545, ankleY: 602, legX: CX + 34, legWBase: 26,
  color: PANTS, pantsW, legW, beltColor: LEATHER_DK, buckleColor: BRASS,
  cargoColor: '#2c2c30', cargoFlapColor: '#3a3a40',
});
// Hanging leather utility pouches around waist + brass carabiner chain
pair(rbox([CX + 46, 456, AZ + 14], [10, 15, 11], 3), LEATHER, () => 'hips', { step: 1.3, rough: 0.78 });
pair(rbox([CX + 48, 452, AZ + 22], [5, 5, 3], 1), BRASS, () => 'hips', { step: 1, rough: 0.35, metal: 0.5, far: false });
pair(rbox([CX + 50, 454, AZ - 12], [9, 14, 12], 3), LEATHER, () => 'hips', { step: 1.3, rough: 0.78 });
add(strand([[CX + 26, 444, AZ + 34, 3], [CX + 30, 472, AZ + 32, 3], [CX + 28, 496, AZ + 28, 3.2]], 4), BRASS, 'hips', { step: 1.1, rough: 0.32, metal: 0.55 });
// Brown knee straps + contoured steel knee pads
pair(band(legs, 2, (_x, y) => Math.abs(y - 545) - 6.5), LEATHER_DK, legW, { step: 1.4, rough: 0.75, errLo: 1.2 });
addKneePad(B, CX + 36, 545, AZ + 26, STEEL, '#c4cbd4');
addBoots(B, CX + 38, AZ - 8, 602, SOLE, RED, STEEL, '#2a2220', undefined, 'combat');

// ---------------------------------------------------------------- weapon: Red & Brass Nib-Tipped Plasma Gear Launcher (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1238, 475, 0.84, true);
const gun: [Solid, string, Partial<Part>?][] = [
  // Red heavy cylindrical launcher chassis
  [W.barrel(1095, 1265, 412, 22), RED, { rough: 0.42 }],
  [W.barrel(1078, 1104, 412, 25), STEEL, { rough: 0.35, metal: 0.5 }],
  [W.barrel(1258, 1296, 412, 18), BRASS, { rough: 0.32, metal: 0.55 }],
  // Glowing orange-gold fountain-pen nib tip!
  [cap([CX, W.gy(412), W.gz(1078)], [CX, W.gy(412), W.gz(1006)], 19, 2), EMBER, { glow: 0.95, rough: 0.15 }],
  [W.plate([[1078, 396], [1004, 412], [1078, 428]], 4.5, 1.5), GOLD, { glow: 1, rough: 0.12 }],
  // Glowing plasma energy core chamber + top canister
  [W.barrel(1124, 1208, 412, 23.5), EMBER, { glow: 0.9, rough: 0.15 }],
  [W.barrel(1140, 1205, 382, 10), EMBER, { glow: 0.85, rough: 0.15 }],
  [W.barrel(1128, 1144, 382, 11.5), BRASS, { rough: 0.32, metal: 0.55 }],
  [W.barrel(1202, 1218, 382, 11.5), BRASS, { rough: 0.32, metal: 0.55 }],
  // Brass side steam pipes + front & rear grips
  [strand([[CX + 18, W.gy(396), W.gz(1224), 4.5], [CX + 26, W.gy(424), W.gz(1248), 4.5], [CX + 16, W.gy(438), W.gz(1196), 4.5]], 4), BRASS, { rough: 0.32, metal: 0.55 }],
  [W.plate([[1224, 434], [1248, 434], [1254, 496], [1230, 498]], 7.5, 2), DARK, { rough: 0.72 }],
  [W.plate([[1166, 434], [1186, 434], [1192, 486], [1170, 488]], 6.8, 2), DARK, { rough: 0.72 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.2, rough: 0.45, err: 0.3, ...o });

export default { name: 'coe-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
