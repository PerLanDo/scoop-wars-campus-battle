import { blend, cap, cut, ell, inflate, leaf, lerp, loft, mirror, rbox, smooth, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 186, BACK = 868, AZ = 650, SOLE = 681, SCALE = 0.00525;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#2c221d', HAIR2 = '#3e3028';
const GOLD = '#e8b838', GOLD_DK = '#b8861d', CREAM = '#f3f1ea', NAVY = '#222a3a', SHIRT = '#25272d', LEATHER = '#4b3b2e', DARK = '#2a241b';

const armW = B.armW(306, 370);
const legW = B.legW(462, 535);
const pantsW = B.pantsW(462, 535);

// ---------------------------------------------------------------- head, long wavy dark brown hair & gold aviators
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 272, neckBotY: 306, female: true,
  skin: SKIN, irisDark: '#2a1a10', irisMid: '#5a3620', irisLight: '#966644', browColor: '#2c201a',
});

const wavy = loft([
  [153, CX, 18, AZ - 22, AZ + 28], [164, CX, 38, AZ - 40, AZ + 48], [184, CX, 45, AZ - 47, AZ + 49],
  [210, CX, 47, AZ - 48, AZ + 46], [244, CX, 50, AZ - 52, AZ + 30], [286, CX, 54, AZ - 54, AZ + 10], [312, CX, 48, AZ - 50, AZ - 6],
], 5);
add(wavy, HAIR, 'head', { step: 1.5, rough: 0.6 });
const core: V3 = [CX, 210, AZ];
add(union(
  leaf([[CX + 10, 174, AZ + 44, 12], [CX - 24, 194, AZ + 46, 18], [CX - 44, 236, AZ + 36, 15], [CX - 54, 286, AZ + 22, 11], [CX - 48, 316, AZ + 14, 0]], core, 0.5, 9, 1),
  leaf([[CX + 8, 176, AZ + 44, 11], [CX + 30, 198, AZ + 44, 16], [CX + 46, 240, AZ + 34, 13], [CX + 52, 286, AZ + 20, 9], [CX + 44, 314, AZ + 12, 0]], core, 0.5, 9, 1),
), HAIR2, 'head', { step: 1.3, rough: 0.5 });

// Gold aviators
const gz = AZ + 56;
pair(ell([CX + 18, ey + 2, gz], [15, 11, 2.5]), DARK, () => 'head', { step: 1, rough: 0.12, metal: 0.3 });
pair(cut(ell([CX + 18, ey + 2, gz], [16.5, 12.5, 3]), ell([CX + 18, ey + 2, gz], [14, 10, 8])), GOLD, () => 'head', { step: 0.9, rough: 0.25, metal: 0.7, errLo: 1 });
add(rbox([CX, ey - 3, gz + 1], [6, 2, 2], 0.8), GOLD, 'head', { step: 1, rough: 0.25, metal: 0.7 });

// ---------------------------------------------------------------- torso (cropped cream/gold jacket + bare midriff + Sindaw back star)
add(loft([[292, CX, 24, AZ - 24, AZ + 24], [322, CX, 41, AZ - 28, AZ + 30], [374, CX, 38, AZ - 28, AZ + 30], [398, CX, 36, AZ - 26, AZ + 28]], 4), SHIRT, 'chest', { step: 1.7, rough: 0.88 });
// Bare midriff between crop jacket and gold belt
add(loft([[394, CX, 35, AZ - 25, AZ + 27], [428, CX, 38, AZ - 26, AZ + 27]], 4), SKIN, (_x, y) => ['chest', 'hips', smooth(398, 424, y)], { step: 1.5, rough: 0.62 });

const backStar: Decal = {
  view: 'back', rect: [BACK - 42, 316, BACK + 42, 398], scale: 4,
  svg: `<polygon points="${BACK},324 ${BACK + 8},348 ${BACK + 30},356 ${BACK + 8},364 ${BACK},388 ${BACK - 8},364 ${BACK - 30},356 ${BACK - 8},348" fill="${GOLD}" stroke="#9a6b10" stroke-width="2"/>`,
};
const jacket = loft([[290, CX, 28, AZ - 28, AZ + 24], [306, CX, 48, AZ - 34, AZ + 32], [352, CX, 48, AZ - 34, AZ + 36], [398, CX, 44, AZ - 32, AZ + 34]], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(19, 16, smooth(294, 336, y)), AZ + 8 - z);
add(cut(cut(jacket, { f: open }, 2), inflate(jacket, -5), 1), CREAM, 'chest', { step: 1.7, rough: 0.65, err: 0.34, decals: [backStar] });
add(cut(loft([[390, CX, 45, AZ - 33, AZ + 35], [404, CX, 44, AZ - 32, AZ + 34]], 2), { f: open }, 1), GOLD, 'chest', { step: 1.4, rough: 0.4, metal: 0.4 });
add(blend(5, ell([CX, 298, AZ - 32], [32, 20, 20]), rbox([CX, 314, AZ - 40], [26, 12, 12], 5)), CREAM, 'chest', { step: 1.6, rough: 0.72 });

// Arms, cuffs & hands
pair(loft([[298, CX + 48, 13.5, AZ - 22, AZ + 14], [316, CX + 58, 18, AZ - 26, AZ + 16], [352, CX + 68, 18, AZ - 26, AZ + 16], [380, CX + 72, 17.5, AZ - 24, AZ + 16]], 4), CREAM, armW, { step: 1.6, rough: 0.68 });
pair(loft([[372, CX + 72, 19.5, AZ - 26, AZ + 18], [390, CX + 74, 18, AZ - 24, AZ + 17]], 3), GOLD, (s) => `fore${s}`, { step: 1.35, rough: 0.4, metal: 0.4 });
pair(loft([[388, CX + 74, 12.5, AZ - 16, AZ + 13], [430, CX + 78, 11, AZ - 15, AZ + 13]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
addHands(B, CX + 78, 428, AZ - 4, LEATHER, SKIN, true);

// Legs, gold belt/pouches & gold sneakers
const leg = loft([[452, CX + 24, 23, AZ - 26, AZ + 20], [496, CX + 28, 23, AZ - 26, AZ + 20], [538, CX + 32, 22, AZ - 24, AZ + 18], [588, CX + 34, 20, AZ - 24, AZ + 16]], 6);
const seat = loft([[422, CX, 42, AZ - 26, AZ + 26], [458, CX, 47, AZ - 28, AZ + 26], [478, CX, 36, AZ - 24, AZ + 18]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), NAVY, pantsW, { step: 1.8, rough: 0.85 });
add(loft([[418, CX, 45, AZ - 28, AZ + 30], [434, CX, 45, AZ - 28, AZ + 29]], 2), GOLD_DK, 'hips', { step: 1.5, rough: 0.45, metal: 0.35 });
pair(rbox([CX + 48, 464, AZ + 2], [8.5, 18, 15], 3), GOLD, (s) => `thigh${s}`, { step: 1.4, rough: 0.45, metal: 0.3 });
pair(rbox([CX + 32, 535, AZ + 20], [13, 17, 7], 4.5), GOLD, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.32, metal: 0.55 });
addBoots(B, CX + 34, AZ - 6, 590, SOLE, CREAM, GOLD, '#e2dfd6', '#fef08a');

// Triple-Barrel Golden Spread Carbine (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1236, 480, 0.78, true);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1056, 1170, 424, 7.5), GOLD, { rough: 0.28, metal: 0.65 }],
  [W.barrel(1056, 1170, 442, 7.5), GOLD, { rough: 0.28, metal: 0.65 }],
  [W.barrel(1062, 1168, 433, 6.5), GOLD_DK, { rough: 0.35, metal: 0.5 }],
  [W.barrel(1168, 1228, 434, 18.5), CREAM, { rough: 0.45 }],
  [W.barrel(1182, 1214, 434, 20.5), GOLD, { rough: 0.3, metal: 0.6 }],
  [W.plate([[1222, 424], [1288, 424], [1284, 458], [1222, 448]], 8, 2), CREAM, { rough: 0.55 }],
  [W.plate([[1226, 446], [1246, 446], [1252, 494], [1232, 496]], 7.5, 2), LEATHER, { rough: 0.75 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'ceba-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
