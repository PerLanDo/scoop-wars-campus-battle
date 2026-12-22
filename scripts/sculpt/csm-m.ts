import { band, blend, both, bump, cap, cut, discX, ell, inflate, lerp, loft, mirror, rbox, smooth, strand, tilt, union, type F, type Solid } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 152, BACK = 905, AZ = 653, SOLE = 672, SCALE = 0.00538;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#242228', HAIR2 = '#36323d', FADE = '#3d3740';
const PURPLE = '#6b38a8', PURPLE_DK = '#4a1578', LAVENDER = '#b774fc', GLOW = '#df9eff', WHITE = '#eef1f6', PANTS = '#2c2c32', DARK = '#242429', STEEL = '#7c8291', GOLD = '#c99746';

const armW = B.armW(318, 382);
const legW = B.legW(495, 550);
const pantsW = B.pantsW(495, 550);

// ---------------------------------------------------------------- head (warm closed smile!), undercut spiky hair & purple glasses
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 290, neckBotY: 318, smile: 'closed',
  skin: SKIN, irisDark: '#35175c', irisMid: '#6b38a8', irisLight: '#c084fc',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 196 + (u / 24) * 5 : lerp(201, 226, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(262, 226, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [164, CX, 18, AZ - 24, AZ + 32], [176, CX, 36, AZ - 38, AZ + 48], [194, CX, 45, AZ - 46, AZ + 54],
  [216, CX, 46, AZ - 48, AZ + 53], [238, CX, 43, AZ - 44, AZ + 48], [258, CX, 37, AZ - 36, AZ + 36],
  [272, CX, 28, AZ - 26, AZ + 22],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 214, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 8, 188, AZ + 42, 10], [CX - 14, 168, AZ + 32, 22], [CX - 34, 156, AZ + 16, 17], [CX - 48, 148, AZ + 4, 0]),
  lk([CX + 12, 190, AZ + 42, 10], [CX + 28, 174, AZ + 28, 18], [CX + 44, 168, AZ + 14, 13], [CX + 56, 164, AZ, 0]),
  lk([CX, 182, AZ + 18, 12], [CX - 4, 164, AZ - 10, 21], [CX - 8, 164, AZ - 36, 15], [CX - 10, 170, AZ - 54, 0]),
  lk([CX - 20, 196, AZ + 40, 10], [CX - 42, 188, AZ + 24, 16], [CX - 54, 186, AZ + 8, 11], [CX - 62, 186, AZ - 4, 0]),
  lk([CX + 6, 190, AZ + 48, 9], [CX - 6, 202, AZ + 52, 12], [CX - 12, 216, AZ + 51, 8], [CX - 14, 228, AZ + 48, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 186, AZ + 38, 10], [CX, 164, AZ + 20, 22], [CX - 4, 148, AZ + 2, 17], [CX - 8, 138, AZ - 14, 0]),
  lk([CX + 10, 186, AZ + 36, 10], [CX + 22, 166, AZ + 16, 19], [CX + 30, 158, AZ - 6, 14], [CX + 36, 152, AZ - 22, 0]),
  lk([CX - 14, 194, AZ + 42, 10], [CX - 32, 196, AZ + 22, 17], [CX - 46, 204, AZ + 6, 11], [CX - 54, 212, AZ - 8, 0]),
  lk([CX + 12, 194, AZ + 44, 9.5], [CX + 26, 204, AZ + 50, 12], [CX + 32, 218, AZ + 48, 8], [CX + 30, 232, AZ + 42, 0]),
  lk([CX - 6, 184, AZ + 14, 11], [CX - 22, 172, AZ - 12, 18], [CX - 32, 176, AZ - 34, 13], [CX - 38, 184, AZ - 48, 0]),
];
for (let k = 0; k < 10; k++) (k % 2 ? locksA : locksB).push(drape((k / 9 - 0.5) * 3.1, 174, 220 - (k % 3) * 4, 13, 0.8));
// Clean high-fade undercut back/sides + dense styled top
add(inflate(mane, -1), FADE, 'head', { step: 1.6, rough: 0.85 });
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.5 });
add(union(...locksB), HAIR2, 'head', { step: 1.15, rough: 0.46 });

// Crisp purple-framed glasses with translucent tinted lenses
const gz = AZ + 55;
pair(cut(rbox([CX + 21, ey, gz], [17.5, 13.5, 3], 4.5), rbox([CX + 21, ey, gz], [13.5, 9.5, 9], 3)), PURPLE, () => 'head', { step: 0.9, rough: 0.35, errLo: 1 });
pair(rbox([CX + 21, ey, gz], [13.5, 9.5, 1.4], 3), '#b988f8', () => 'head', { glass: true, glow: 0.5, step: 1.1, rough: 0.08 });
add(rbox([CX, ey - 1, gz], [7.5, 2.8, 2.6], 1), PURPLE, 'head', { step: 0.95, rough: 0.35 });
pair(cap([CX + 38, ey - 1, gz - 1], [CX + 43, ey - 1, AZ - 2], 2.2, 2.2), PURPLE, () => 'head', { step: 1.1, rough: 0.35 });

// ---------------------------------------------------------------- segmented purple tech armor vest + ∞A logo + open white lab coat
const infA: Decal = {
  view: 'front', rect: [CX - 28, 336, CX + 28, 376], glow: true, scale: 5,
  svg: `<g fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M${CX - 20} 356 C${CX - 20} 346 ${CX - 6} 346 ${CX} 356 C${CX + 6} 366 ${CX + 18} 366 ${CX + 18} 356 C${CX + 18} 346 ${CX + 6} 346 ${CX} 356 C${CX - 6} 366 ${CX - 20} 366 ${CX - 20} 356Z"/>
    <path d="M${CX + 4} 366 L${CX + 14} 342 L${CX + 24} 366 M${CX + 8} 359 H${CX + 20}"/>
  </g>`,
};
const inner = loft([[302, CX, 26, AZ - 24, AZ + 25], [326, CX, 44, AZ - 28, AZ + 31], [386, CX, 44, AZ - 28, AZ + 32], [448, CX, 43, AZ - 28, AZ + 30]], 4);
add(inner, DARK, 'chest', { step: 1.8, rough: 0.85 });
// Segmented purple tactical armor plates over chest
add(band(inner, 3.2, (_x, y, z) => Math.max(326 - y, y - 378, AZ - z), 2), PURPLE, 'chest', { step: 1.25, rough: 0.42, metal: 0.25, decals: [infA] });
add(band(inner, 2.8, (_x, y, z) => Math.max(384 - y, y - 418, AZ + 4 - z), 2), PURPLE_DK, 'chest', { step: 1.3, rough: 0.48, metal: 0.2 });
add(band(inner, 2.4, (_x, y, z) => Math.max(422 - y, y - 446, AZ + 4 - z), 2), PURPLE, 'chest', { step: 1.3, rough: 0.48, metal: 0.2 });

// Open white lab coat with folded lapels, cloth folds, pockets & flared tails (weighted chest -> hips)
const folds: F = (x, y, z) => 0.9 * Math.sin(y * 0.2 + Math.sin(x * 0.06 + z * 0.05) * 2) * smooth(330, 520, y);
const coat = loft([
  [300, CX, 28, AZ - 29, AZ + 26], [318, CX, 50, AZ - 36, AZ + 34], [362, CX, 52, AZ - 38, AZ + 38],
  [418, CX, 54, AZ - 40, AZ + 40], [478, CX, 60, AZ - 44, AZ + 40], [546, CX, 68, AZ - 50, AZ + 38],
], 5);
const openFront: F = (x, y, z) => Math.max(x0(x) - lerp(22, 34, smooth(314, 540, y)), AZ + 8 - z);
const coatShell = bump(cut(cut(coat, { f: openFront }, 2), inflate(coat, -5), 1), folds);
const coatW = (_x: number, y: number): [Bone, Bone, number] => ['chest', 'hips', smooth(424, 486, y)];
add(coatShell, WHITE, coatW, { step: 1.65, rough: 0.62, err: 0.34 });
// Folded lab coat lapels + back collar + dark shoulder straps
pair(tilt(rbox([CX + 26, 332, AZ + 35], [10, 26, 5.5], 2.2), CX + 26, 332, -0.26), WHITE, () => 'chest', { step: 1.2, rough: 0.58 });
add(loft([[292, CX, 38, AZ - 34, AZ + 22], [312, CX, 36, AZ - 32, AZ + 20]], 2), WHITE, 'chest', { step: 1.4, rough: 0.6 });
pair(band(coat, 2.2, (x, y, z) => Math.max(Math.abs(x - (CX + 38)) - 5, 306 - y, y - 426, AZ - 16 - z), 2), DARK, () => 'chest', { step: 1.3, rough: 0.72, errLo: 1.1 });
pair(rbox([CX + 40, 444, AZ + 34], [11, 14, 4.5], 2), '#dde2ec', () => coatW, { step: 1.35, rough: 0.65 }); // coat pockets

// Twin glowing violet quantum canisters + purple backpack housing + looped glowing hoses (chest bone!)
add(rbox([CX, 354, AZ - 46], [28, 38, 16], 6), PURPLE, 'chest', { step: 1.4, rough: 0.45, metal: 0.25 });
for (const s of [-1, 1]) {
  const tx = CX + s * 22, tz = AZ - 64;
  add(cap([tx, 276, tz], [tx, 390, tz], 14, 14), GLOW, 'chest', { step: 1.25, glow: 0.9, rough: 0.15 });
  add(cap([tx, 264, tz], [tx, 280, tz], 16, 16), STEEL, 'chest', { step: 1.15, rough: 0.32, metal: 0.55 });
  add(cap([tx, 386, tz], [tx, 402, tz], 16, 16), STEEL, 'chest', { step: 1.15, rough: 0.32, metal: 0.55 });
  add(cap([tx, 330, tz], [tx, 338, tz], 15.5, 15.5), PURPLE_DK, 'chest', { step: 1.15, rough: 0.45 });
  // Graceful upper and lower glowing hoses looping into backpack
  add(strand([[tx, 266, tz, 4], [tx + s * 8, 246, tz + 10, 3.8], [tx + s * 14, 278, AZ - 36, 3.6], [tx + s * 12, 316, AZ - 34, 3.5]], 4), LAVENDER, 'chest', { step: 1.15, glow: 0.75 });
  add(strand([[tx, 400, tz, 4], [tx + s * 10, 424, tz + 14, 3.8], [CX + s * 16, 396, AZ - 44, 3.6]], 4), LAVENDER, 'chest', { step: 1.15, glow: 0.75 });
}

// ---------------------------------------------------------------- rolled 3/4 lab coat sleeves, bare forearms & fingerless tech gloves
const sleeve = bump(loft([
  [308, CX + 48, 14, AZ - 22, AZ + 14], [326, CX + 58, 19, AZ - 26, AZ + 17],
  [362, CX + 66, 20, AZ - 26, AZ + 17], [392, CX + 70, 21, AZ - 26, AZ + 17],
], 5), (x, y, z) => 0.9 * Math.sin(y * 0.3 + x * 0.1 + z * 0.1) * 0.5);
pair(sleeve, WHITE, armW, { step: 1.5, rough: 0.62 });
// Rolled white cuff + purple arm badge
pair(loft([[386, CX + 70, 22.5, AZ - 27, AZ + 18], [400, CX + 70, 21.5, AZ - 26, AZ + 18]], 3), '#dce1ec', armW, { step: 1.3, rough: 0.68 });
pair(rbox([CX + 81, 346, AZ - 4], [4.5, 11, 10], 1.8), PURPLE, armW, { step: 1.15, rough: 0.45 });
// Bare forearms + purple wrist strap + fingerless dark tech gloves
pair(loft([[396, CX + 70, 12.5, AZ - 17, AZ + 14], [428, CX + 74, 11.5, AZ - 15, AZ + 13]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
pair(loft([[420, CX + 74, 13.5, AZ - 17, AZ + 15], [430, CX + 74, 13.5, AZ - 17, AZ + 15]], 2), PURPLE, (s) => `fore${s}`, { step: 1.15, rough: 0.48 });
addHands(B, CX + 74, 428, AZ - 4, DARK, SKIN, true, PURPLE);

// ---------------------------------------------------------------- tactical dark pants, knee pads & chunky white/purple tech boots
const { legs } = addPants(B, {
  hipY: 454, crotchY: 495, kneeY: 550, ankleY: 598, legX: CX + 31, legWBase: 24.5,
  color: PANTS, pantsW, legW, beltColor: DARK, buckleColor: PURPLE,
});
pair(band(legs, 2, (_x, y) => Math.abs(y - 518) - 5.5), DARK, legW, { step: 1.4, rough: 0.72, errLo: 1.2 });
addKneePad(B, CX + 33, 550, AZ + 25, '#3b3b44', '#565664');
addBoots(B, CX + 34, AZ - 8, 598, SOLE, WHITE, PURPLE, '#cfd3de', GLOW, 'tech');

// ---------------------------------------------------------------- weapon: Detailed Quantum Infinity Cannon (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1092, 440, 0.8, false);
const gun: [Solid, string, Partial<Part>?][] = [
  // Rear purple cannon housing + muzzle ring
  [W.barrel(1098, 1196, 448, 22), PURPLE, { rough: 0.38, metal: 0.28 }],
  [W.barrel(1262, 1296, 456, 23), PURPLE, { rough: 0.38, metal: 0.32 }],
  [W.barrel(1288, 1300, 456, 15), GLOW, { glow: 1, rough: 0.12 }],
  // Glowing violet glass Infinity core chamber + protective rails
  [W.barrel(1192, 1266, 454, 21), GLOW, { glow: 0.92, rough: 0.15 }],
  [W.barrel(1190, 1200, 454, 24), GOLD, { rough: 0.3, metal: 0.55 }],
  [W.barrel(1258, 1268, 454, 24), GOLD, { rough: 0.3, metal: 0.55 }],
  [cap([CX + 21, W.gy(454), W.gz(1194)], [CX + 21, W.gy(454), W.gz(1264)], 4, 4), PURPLE_DK, { rough: 0.4 }],
  [cap([CX - 21, W.gy(454), W.gz(1194)], [CX - 21, W.gy(454), W.gz(1264)], 4, 4), PURPLE_DK, { rough: 0.4 }],
  [discX([CX, W.gy(456), W.gz(1148)], 11, 24, 2), GOLD, { rough: 0.3, metal: 0.55 }],
  // Top carrying handle & angled rear grip
  [W.plate([[1144, 402], [1198, 402], [1198, 415], [1144, 415]], 6.5, 2), DARK, { rough: 0.65 }],
  [W.plate([[1146, 412], [1160, 412], [1160, 434], [1146, 434]], 5.5, 1.5), DARK, { rough: 0.65 }],
  [W.plate([[1184, 412], [1198, 412], [1198, 434], [1184, 434]], 5.5, 1.5), DARK, { rough: 0.65 }],
  [W.plate([[1076, 424], [1104, 424], [1106, 468], [1082, 472]], 7, 2), DARK, { rough: 0.72 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.2, rough: 0.42, err: 0.3, ...o });

export default { name: 'csm-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
