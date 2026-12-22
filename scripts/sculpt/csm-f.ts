import { band, blend, both, bump, cap, cut, discX, inflate, leaf, lerp, loft, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addKneePad, addPants, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 163, BACK = 890, AZ = 653, SOLE = 675, SCALE = 0.00625;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#242228', HAIR2 = '#373240';
const PURPLE = '#6b38a8', PURPLE_DK = '#4a1578', LAVENDER = '#b774fc', GLOW = '#df9eff', WHITE = '#eef1f6', PANTS = '#2c2c32', DARK = '#242429', STEEL = '#7c8291', GOLD = '#c99746';

const armW = B.armW(355, 415);
const legW = B.legW(520, 570);
const pantsW = B.pantsW(520, 570);

// ---------------------------------------------------------------- head (warm closed smile!), layered flared bob w/ glowing purple streak & glasses
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 336, neckBotY: 362, female: true, smile: 'closed', headW: 36.5, headH: 88,
  skin: SKIN, irisDark: '#35175c', irisMid: '#6b38a8', irisLight: '#c084fc',
});

// Rounded inner hair cap + 16+ layered curved bob strands flaring naturally at shoulder tips!
const bobCap = loft([
  [234, CX, 18, AZ - 22, AZ + 28], [248, CX, 38, AZ - 40, AZ + 46], [268, CX, 42, AZ - 44, AZ + 46],
  [298, CX, 42, AZ - 44, AZ + 32], [326, CX, 40, AZ - 44, AZ + 14], [346, CX, 34, AZ - 38, AZ - 4],
], 5);
add(bobCap, '#1d1b22', 'head', { step: 1.5, rough: 0.72 });

const core: V3 = [CX, 276, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, core, 0.5, 9, 1);
const locksA: Solid[] = [
  // Side-swept bangs + shoulder-length flipped side locks
  lk([CX + 8, 240, AZ + 40, 10], [CX - 18, 250, AZ + 46, 17], [CX - 36, 274, AZ + 42, 15], [CX - 48, 316, AZ + 26, 13], [CX - 54, 346, AZ + 16, 0]),
  lk([CX - 4, 240, AZ + 40, 10], [CX + 20, 252, AZ + 46, 16], [CX + 38, 278, AZ + 40, 15], [CX + 48, 318, AZ + 26, 13], [CX + 54, 348, AZ + 16, 0]),
  lk([CX - 14, 244, AZ + 20, 11], [CX - 42, 276, AZ + 12, 18], [CX - 50, 318, AZ + 4, 15], [CX - 58, 352, AZ - 4, 0]),
  lk([CX + 14, 244, AZ + 20, 11], [CX + 42, 276, AZ + 12, 18], [CX + 50, 318, AZ + 4, 15], [CX + 58, 352, AZ - 4, 0]),
  // Back bob layers flaring out at bottom
  lk([CX, 238, AZ + 8, 13], [CX - 22, 256, AZ - 34, 20], [CX - 36, 306, AZ - 46, 19], [CX - 44, 350, AZ - 42, 0]),
  lk([CX, 238, AZ + 8, 13], [CX + 22, 256, AZ - 34, 20], [CX + 36, 306, AZ - 46, 19], [CX + 44, 350, AZ - 42, 0]),
  lk([CX, 238, AZ, 14], [CX, 260, AZ - 44, 22], [CX, 312, AZ - 52, 20], [CX, 356, AZ - 48, 0]),
];
const locksB: Solid[] = [
  lk([CX + 6, 240, AZ + 42, 9], [CX - 8, 252, AZ + 48, 13], [CX - 18, 270, AZ + 48, 9], [CX - 24, 286, AZ + 45, 0]),
  lk([CX + 6, 240, AZ + 42, 9], [CX + 18, 254, AZ + 48, 12], [CX + 28, 272, AZ + 46, 9], [CX + 32, 290, AZ + 42, 0]),
  lk([CX - 20, 246, AZ - 4, 12], [CX - 44, 286, AZ - 16, 18], [CX - 52, 330, AZ - 24, 15], [CX - 56, 358, AZ - 28, 0]),
  lk([CX + 20, 246, AZ - 4, 12], [CX + 44, 286, AZ - 16, 18], [CX + 52, 330, AZ - 24, 15], [CX + 56, 358, AZ - 28, 0]),
  lk([CX - 8, 240, AZ - 10, 12], [CX - 14, 272, AZ - 46, 19], [CX - 18, 322, AZ - 52, 17], [CX - 22, 356, AZ - 48, 0]),
  lk([CX + 8, 240, AZ - 10, 12], [CX + 14, 272, AZ - 46, 19], [CX + 18, 322, AZ - 52, 17], [CX + 22, 356, AZ - 48, 0]),
];
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.5 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.46 });
// Signature glowing purple highlight streak sweeping across front-left bang!
add(lk([CX + 6, 242, AZ + 44, 6], [CX - 14, 258, AZ + 50, 9.5], [CX - 28, 280, AZ + 47, 7.5], [CX - 34, 304, AZ + 40, 0]), LAVENDER, 'head', { step: 1.1, glow: 0.72, rough: 0.32 });

// Crisp purple rectangular glasses with translucent tinted lenses
const gz = AZ + 54;
pair(cut(rbox([CX + 19, ey, gz], [16, 12.5, 2.8], 4), rbox([CX + 19, ey, gz], [12.5, 9, 9], 2.5)), PURPLE, () => 'head', { step: 0.9, rough: 0.35, errLo: 1 });
pair(rbox([CX + 19, ey, gz], [12.5, 9, 1.3], 2.5), '#b988f8', () => 'head', { glass: true, glow: 0.5, step: 1.1, rough: 0.08 });
add(rbox([CX, ey - 1, gz], [7, 2.5, 2.5], 1), PURPLE, 'head', { step: 0.95, rough: 0.35 });
pair(cap([CX + 35, ey - 1, gz - 1], [CX + 39, ey - 1, AZ - 2], 2, 2), PURPLE, () => 'head', { step: 1.1, rough: 0.35 });

// ---------------------------------------------------------------- segmented purple chest armor + open white lab coat + twin tanks
const infA: Decal = {
  view: 'front', rect: [CX - 24, 374, CX + 24, 412], glow: true, scale: 5,
  svg: `<g fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M${CX - 18} 394 C${CX - 18} 385 ${CX - 5} 385 ${CX} 394 C${CX + 5} 403 ${CX + 16} 403 ${CX + 16} 394 C${CX + 16} 385 ${CX + 5} 385 ${CX} 394 C${CX - 5} 403 ${CX - 18} 403 ${CX - 18} 394Z"/>
    <path d="M${CX + 4} 402 L${CX + 13} 380 L${CX + 22} 402 M${CX + 7} 396 H${CX + 19}"/>
  </g>`,
};
const inner = loft([[350, CX, 22, AZ - 22, AZ + 23], [374, CX, 38, AZ - 26, AZ + 28], [426, CX, 38, AZ - 26, AZ + 29], [472, CX, 39, AZ - 26, AZ + 28]], 4);
add(inner, DARK, 'chest', { step: 1.75, rough: 0.85 });
add(band(inner, 3.0, (_x, y, z) => Math.max(368 - y, y - 414, AZ - z), 2), PURPLE, 'chest', { step: 1.25, rough: 0.42, metal: 0.25, decals: [infA] });
add(band(inner, 2.5, (_x, y, z) => Math.max(418 - y, y - 450, AZ + 4 - z), 2), PURPLE_DK, 'chest', { step: 1.3, rough: 0.48, metal: 0.2 });

const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.2 + Math.sin(x * 0.06 + z * 0.05) * 2) * smooth(370, 540, y);
const coat = loft([
  [348, CX, 25, AZ - 28, AZ + 24], [364, CX, 44, AZ - 34, AZ + 32], [406, CX, 46, AZ - 36, AZ + 36],
  [456, CX, 48, AZ - 38, AZ + 38], [504, CX, 54, AZ - 42, AZ + 38], [560, CX, 62, AZ - 46, AZ + 36],
], 5);
const openFront: F = (x, y, z) => Math.max(x0(x) - lerp(19, 30, smooth(360, 556, y)), AZ + 8 - z);
const coatW = (_x: number, y: number): [Bone, Bone, number] => ['chest', 'hips', smooth(458, 514, y)];
add(bump(cut(cut(coat, { f: openFront }, 2), inflate(coat, -5), 1), folds), WHITE, coatW, { step: 1.65, rough: 0.62, err: 0.34 });
pair(tilt(rbox([CX + 22, 378, AZ + 33], [9, 22, 5], 2), CX + 22, 378, -0.26), WHITE, () => 'chest', { step: 1.2, rough: 0.58 });
pair(band(coat, 2.1, (x, y, z) => Math.max(Math.abs(x - (CX + 34)) - 4.5, 354 - y, y - 456, AZ - 16 - z), 2), DARK, () => 'chest', { step: 1.3, rough: 0.72, errLo: 1.1 });

// Twin glowing violet canisters + housing + hoses (chest bone)
add(rbox([CX, 396, AZ - 44], [24, 34, 15], 5.5), PURPLE, 'chest', { step: 1.4, rough: 0.45, metal: 0.25 });
for (const s of [-1, 1]) {
  const tx = CX + s * 19, tz = AZ - 60;
  add(cap([tx, 336, tz], [tx, 434, tz], 12.5, 12.5), GLOW, 'chest', { step: 1.25, glow: 0.9, rough: 0.15 });
  add(cap([tx, 326, tz], [tx, 340, tz], 14, 14), STEEL, 'chest', { step: 1.15, rough: 0.32, metal: 0.55 });
  add(cap([tx, 430, tz], [tx, 444, tz], 14, 14), STEEL, 'chest', { step: 1.15, rough: 0.32, metal: 0.55 });
  add(cap([tx, 382, tz], [tx, 389, tz], 13.8, 13.8), PURPLE_DK, 'chest', { step: 1.15, rough: 0.45 });
  add(strand([[tx, 328, tz, 3.6], [tx + s * 7, 310, tz + 10, 3.4], [tx + s * 12, 340, AZ - 34, 3.2]], 4), LAVENDER, 'chest', { step: 1.15, glow: 0.75 });
  add(strand([[tx, 442, tz, 3.6], [tx + s * 8, 462, tz + 14, 3.4], [CX + s * 14, 438, AZ - 42, 3.2]], 4), LAVENDER, 'chest', { step: 1.15, glow: 0.75 });
}

// ---------------------------------------------------------------- rolled sleeves, bare forearms & tech gloves
const sleeve = loft([
  [354, CX + 44, 13, AZ - 20, AZ + 14], [372, CX + 52, 17, AZ - 24, AZ + 16], [412, CX + 60, 18, AZ - 24, AZ + 16],
], 5);
pair(sleeve, WHITE, armW, { step: 1.5, rough: 0.62 });
pair(loft([[406, CX + 60, 19.5, AZ - 25, AZ + 17], [418, CX + 60, 18.5, AZ - 24, AZ + 17]], 2.5), '#dce1ec', armW, { step: 1.3, rough: 0.68 });
pair(loft([[416, CX + 60, 11.5, AZ - 16, AZ + 13], [446, CX + 64, 10.5, AZ - 14, AZ + 12]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
pair(loft([[438, CX + 64, 12.2, AZ - 16, AZ + 14], [448, CX + 64, 12.2, AZ - 16, AZ + 14]], 2), PURPLE, (s) => `fore${s}`, { step: 1.15, rough: 0.48 });
addHands(B, CX + 64, 446, AZ - 4, DARK, SKIN, true, PURPLE);

// ---------------------------------------------------------------- dark tactical pants, knee pads & chunky tech boots
const { legs } = addPants(B, {
  hipY: 484, crotchY: 520, kneeY: 570, ankleY: 612, legX: CX + 27, legWBase: 22,
  color: PANTS, pantsW, legW, beltColor: DARK, buckleColor: PURPLE,
});
pair(band(legs, 1.8, (_x, y) => Math.abs(y - 542) - 5), DARK, legW, { step: 1.4, rough: 0.72, errLo: 1.2 });
addKneePad(B, CX + 29, 570, AZ + 23, '#3b3b44', '#565664');
addBoots(B, CX + 30, AZ - 8, 612, SOLE, WHITE, PURPLE, '#cfd3de', GLOW, 'tech');

// ---------------------------------------------------------------- weapon: Detailed Quantum Infinity Cannon (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1092, 440, 0.74, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1098, 1196, 448, 22), PURPLE, { rough: 0.38, metal: 0.28 }],
  [W.barrel(1262, 1296, 456, 23), PURPLE, { rough: 0.38, metal: 0.32 }],
  [W.barrel(1288, 1300, 456, 15), GLOW, { glow: 1, rough: 0.12 }],
  [W.barrel(1192, 1266, 454, 21), GLOW, { glow: 0.92, rough: 0.15 }],
  [W.barrel(1190, 1200, 454, 24), GOLD, { rough: 0.3, metal: 0.55 }],
  [W.barrel(1258, 1268, 454, 24), GOLD, { rough: 0.3, metal: 0.55 }],
  [cap([CX + 21, W.gy(454), W.gz(1194)], [CX + 21, W.gy(454), W.gz(1264)], 4, 4), PURPLE_DK, { rough: 0.4 }],
  [cap([CX - 21, W.gy(454), W.gz(1194)], [CX - 21, W.gy(454), W.gz(1264)], 4, 4), PURPLE_DK, { rough: 0.4 }],
  [discX([CX, W.gy(456), W.gz(1148)], 11, 24, 2), GOLD, { rough: 0.3, metal: 0.55 }],
  [W.plate([[1144, 402], [1198, 402], [1198, 415], [1144, 415]], 6.5, 2), DARK, { rough: 0.65 }],
  [W.plate([[1146, 412], [1160, 412], [1160, 434], [1146, 434]], 5.5, 1.5), DARK, { rough: 0.65 }],
  [W.plate([[1184, 412], [1198, 412], [1198, 434], [1184, 434]], 5.5, 1.5), DARK, { rough: 0.65 }],
  [W.plate([[1076, 424], [1104, 424], [1106, 468], [1082, 472]], 7, 2), DARK, { rough: 0.72 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.2, rough: 0.42, err: 0.3, ...o });

export default { name: 'csm-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
