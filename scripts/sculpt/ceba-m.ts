import { band, blend, both, cap, cut, ell, inflate, lerp, loft, mirror, rbox, smooth, strand, tilt, union, type F, type Solid } from './sdf.ts';
import type { Decal, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 162, BACK = 830, AZ = 624, SOLE = 703, SCALE = 0.00514;
const B = makeBuilder(CX, BACK, AZ, true); // side view faces LEFT!
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#242124', HAIR2 = '#342f34';
const GOLD = '#e8b838', GOLD_DK = '#b8861d', CREAM = '#f3f1ea', NAVY = '#222a3a', SHIRT = '#25272d', LEATHER = '#4b3b2e', DARK = '#2a241b';

const armW = B.armW(312, 380);
const legW = B.legW(488, 552);
const pantsW = B.pantsW(488, 552);

// ---------------------------------------------------------------- head, hair & aviator sunglasses
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 285, neckBotY: 320,
  skin: SKIN, irisDark: '#2a1a10', irisMid: '#5a3620', irisLight: '#966644',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 194 + (u / 24) * 5 : lerp(199, 228, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(262, 228, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [152, CX, 18, AZ - 24, AZ + 34], [164, CX, 35, AZ - 38, AZ + 50], [182, CX, 44, AZ - 46, AZ + 55],
  [206, CX, 46, AZ - 48, AZ + 55], [228, CX, 44, AZ - 46, AZ + 52], [250, CX, 38, AZ - 38, AZ + 42],
  [268, CX, 28, AZ - 28, AZ + 28],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 206, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 6, 182, AZ + 44, 10], [CX - 14, 166, AZ + 34, 20], [CX - 32, 158, AZ + 16, 15], [CX - 42, 152, AZ + 4, 0]),
  lk([CX + 12, 184, AZ + 44, 10], [CX + 26, 174, AZ + 30, 16], [CX + 38, 170, AZ + 14, 11], [CX + 46, 168, AZ, 0]),
  lk([CX, 174, AZ + 18, 12], [CX - 6, 162, AZ - 10, 19], [CX - 8, 164, AZ - 34, 13], [CX - 10, 170, AZ - 50, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 180, AZ + 40, 10], [CX, 162, AZ + 22, 20], [CX - 4, 150, AZ + 2, 15], [CX - 8, 142, AZ - 14, 0]),
  lk([CX - 12, 188, AZ + 44, 10], [CX - 30, 186, AZ + 24, 16], [CX - 44, 192, AZ + 8, 10], [CX - 50, 200, AZ - 6, 0]),
  lk([CX + 8, 186, AZ + 50, 9], [CX + 20, 194, AZ + 54, 12], [CX + 26, 206, AZ + 52, 8], [CX + 24, 218, AZ + 48, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 3.1, 168, 216, 13, 1));
add(inflate(mane, -1), '#1e1b1e', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// Gold-rimmed aviator sunglasses
const gz = AZ + 58;
pair(ell([CX + 19, ey + 2, gz], [15.5, 11.5, 2.6]), DARK, () => 'head', { step: 1, rough: 0.12, metal: 0.3 });
pair(cut(ell([CX + 19, ey + 2, gz], [17, 13, 3.2]), ell([CX + 19, ey + 2, gz], [14.5, 10.5, 8])), GOLD, () => 'head', { step: 0.9, rough: 0.25, metal: 0.7, errLo: 1.0 });
add(rbox([CX, ey - 3, gz + 1], [6.5, 2, 2], 0.8), GOLD, 'head', { step: 1, rough: 0.25, metal: 0.7 });
pair(cap([CX + 35, ey - 2, gz - 1], [CX + 40, ey - 1, AZ - 2], 1.8, 1.8), GOLD, () => 'head', { step: 1, rough: 0.25, metal: 0.7 });

// ---------------------------------------------------------------- torso (cream cropped hoodie-blazer + gold trim + Sindaw back star-quill)
const innerArt: Decal = {
  view: 'front', rect: [CX - 22, 336, CX + 22, 376], scale: 5,
  svg: `<path d="M${CX - 16} 346 L${CX} 362 L${CX + 16} 346 L${CX + 16} 354 L${CX} 370 L${CX - 16} 354Z" fill="${GOLD}"/>`,
};
const inner = loft([[302, CX, 26, AZ - 24, AZ + 26], [330, CX, 45, AZ - 30, AZ + 32], [385, CX, 46, AZ - 32, AZ + 35], [452, CX, 45, AZ - 30, AZ + 33]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.88, decals: [innerArt] });

const backStar: Decal = {
  view: 'back', rect: [BACK - 46, 332, BACK + 46, 424], scale: 4,
  svg: `<polygon points="${BACK},342 ${BACK + 9},368 ${BACK + 34},376 ${BACK + 9},384 ${BACK},410 ${BACK - 9},384 ${BACK - 34},376 ${BACK - 9},368" fill="${GOLD}" stroke="#9a6b10" stroke-width="2"/>
    <path d="M${BACK - 4} 388 Q${BACK + 14} 364 ${BACK + 28} 342 Q${BACK + 18} 370 ${BACK + 2} 392Z" fill="#fef08a" stroke="#9a6b10" stroke-width="1.5"/>`,
};
const jacket = loft([
  [298, CX, 32, AZ - 32, AZ + 26], [312, CX, 54, AZ - 38, AZ + 36], [352, CX, 56, AZ - 40, AZ + 40],
  [404, CX, 55, AZ - 40, AZ + 42], [434, CX, 51, AZ - 38, AZ + 38],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(22, 18, smooth(302, 340, y)), AZ + 8 - z);
add(cut(cut(jacket, { f: open }, 2), inflate(jacket, -5), 1), CREAM, 'chest', { step: 1.7, rough: 0.65, err: 0.34, decals: [backStar] });
// Gold lapel trim & gold hem
pair(rbox([CX + 23, 352, AZ + 35], [7, 42, 6], 2.5), GOLD, () => 'chest', { step: 1.2, rough: 0.35, metal: 0.45 });
add(cut(loft([[424, CX, 53, AZ - 39, AZ + 40], [440, CX, 50, AZ - 37, AZ + 38]], 2), { f: open }, 1), GOLD, 'chest', { step: 1.4, rough: 0.4, metal: 0.4 });
// Draped cream hood on upper back
add(blend(5, ell([CX, 306, AZ - 36], [36, 22, 22]), rbox([CX, 324, AZ - 44], [30, 14, 14], 6)), CREAM, 'chest', { step: 1.6, rough: 0.72 });

// ---------------------------------------------------------------- arms, rolled gold cuffs & hands
const sleeve = loft([
  [306, CX + 56, 15, AZ - 24, AZ + 16], [324, CX + 66, 20, AZ - 28, AZ + 18],
  [360, CX + 74, 20, AZ - 28, AZ + 18], [392, CX + 78, 19, AZ - 26, AZ + 18],
], 5);
pair(sleeve, CREAM, armW, { step: 1.6, rough: 0.68 });
pair(loft([[384, CX + 78, 21.5, AZ - 28, AZ + 20], [404, CX + 79, 20, AZ - 26, AZ + 19]], 3), GOLD, (s) => `fore${s}`, { step: 1.35, rough: 0.4, metal: 0.4 });
pair(loft([[400, CX + 79, 13.5, AZ - 18, AZ + 14], [442, CX + 80, 12, AZ - 16, AZ + 14]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
addHands(B, CX + 80, 440, AZ - 4, LEATHER, SKIN, true);

// ---------------------------------------------------------------- legs, gold harness/pouches & gold sneakers
const leg = loft([
  [474, CX + 25, 25, AZ - 28, AZ + 22], [516, CX + 30, 25, AZ - 28, AZ + 22],
  [558, CX + 34, 24, AZ - 26, AZ + 20], [606, CX + 36, 22, AZ - 26, AZ + 18],
], 6);
const seat = loft([[446, CX, 45, AZ - 28, AZ + 28], [482, CX, 49, AZ - 30, AZ + 28], [502, CX, 38, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), NAVY, pantsW, { step: 1.8, rough: 0.85 });
add(loft([[442, CX, 48, AZ - 30, AZ + 32], [458, CX, 48, AZ - 30, AZ + 31]], 2), GOLD_DK, 'hips', { step: 1.5, rough: 0.45, metal: 0.35 });
pair(rbox([CX + 52, 486, AZ + 2], [9, 20, 16], 3.5), GOLD, (s) => `thigh${s}`, { step: 1.4, rough: 0.45, metal: 0.3 });
pair(rbox([CX + 34, 552, AZ + 22], [14, 18, 7], 5), GOLD, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.32, metal: 0.55, errLo: 1.1 });
addBoots(B, CX + 36, AZ - 6, 610, SOLE, CREAM, GOLD, '#e2dfd6', '#fef08a');

// ---------------------------------------------------------------- weapon: Triple-Barrel Golden Spread Carbine (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1236, 476, 0.80, true);
const gun: [Solid, string, Partial<Part>?][] = [
  // Three stacked gold barrels pointing +z
  [W.barrel(1056, 1170, 424, 7.5), GOLD, { rough: 0.28, metal: 0.65 }],
  [W.barrel(1056, 1170, 442, 7.5), GOLD, { rough: 0.28, metal: 0.65 }],
  [W.barrel(1062, 1168, 433, 6.5), GOLD_DK, { rough: 0.35, metal: 0.5 }],
  // White-and-gold rotary drum receiver
  [W.barrel(1168, 1228, 434, 19), CREAM, { rough: 0.45 }],
  [W.barrel(1182, 1214, 434, 21), GOLD, { rough: 0.3, metal: 0.6 }],
  // Stock & grip
  [W.plate([[1222, 424], [1288, 424], [1284, 458], [1222, 448]], 8, 2), CREAM, { rough: 0.55 }],
  [W.plate([[1226, 446], [1246, 446], [1252, 494], [1232, 496]], 7.5, 2), LEATHER, { rough: 0.75 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'ceba-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
