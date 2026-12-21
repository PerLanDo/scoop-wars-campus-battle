import { band, blend, both, cap, cut, ell, inflate, lerp, loft, mirror, rbox, smooth, strand, union, type F, type Solid } from './sdf.ts';
import type { Decal, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 152, BACK = 905, AZ = 653, SOLE = 672, SCALE = 0.00538;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#242228', HAIR2 = '#34303a';
const PURPLE = '#6b38a8', LAVENDER = '#c084fc', GLOW = '#d896ff', WHITE = '#eef1f6', PANTS = '#2c2c32', DARK = '#242429', STEEL = '#7c8291', GOLD = '#c99746';

const armW = B.armW(318, 382);
const legW = B.legW(495, 550);
const pantsW = B.pantsW(495, 550);

// ---------------------------------------------------------------- head, hair & purple lab glasses
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 290, neckBotY: 325,
  skin: SKIN, irisDark: '#35175c', irisMid: '#6b38a8', irisLight: '#c084fc',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 196 + (u / 24) * 6 : lerp(202, 232, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(266, 232, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [154, CX, 18, AZ - 24, AZ + 34], [166, CX, 35, AZ - 38, AZ + 50], [184, CX, 44, AZ - 46, AZ + 55],
  [208, CX, 46, AZ - 48, AZ + 55], [232, CX, 44, AZ - 46, AZ + 52], [254, CX, 38, AZ - 38, AZ + 42],
  [272, CX, 28, AZ - 28, AZ + 28],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 208, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 8, 184, AZ + 44, 10], [CX - 10, 168, AZ + 34, 20], [CX - 28, 158, AZ + 16, 15], [CX - 36, 148, AZ + 4, 0]),
  lk([CX + 12, 186, AZ + 46, 9], [CX + 26, 174, AZ + 36, 15], [CX + 36, 168, AZ + 22, 11], [CX + 44, 164, AZ + 8, 0]),
  lk([CX + 6, 188, AZ + 52, 9], [CX - 8, 196, AZ + 56, 13], [CX - 18, 210, AZ + 56, 9], [CX - 22, 224, AZ + 52, 0]),
  lk([CX, 178, AZ + 16, 12], [CX + 4, 168, AZ - 10, 19], [CX + 6, 170, AZ - 34, 13], [CX + 8, 176, AZ - 50, 0]),
];
const locksB: Solid[] = [
  lk([CX + 6, 182, AZ + 38, 10], [CX + 4, 164, AZ + 20, 20], [CX, 152, AZ, 15], [CX - 4, 142, AZ - 14, 0]),
  lk([CX - 14, 190, AZ + 44, 10], [CX - 32, 188, AZ + 24, 16], [CX - 46, 194, AZ + 6, 10], [CX - 52, 204, AZ - 6, 0]),
  lk([CX + 14, 188, AZ + 50, 9], [CX + 26, 196, AZ + 52, 12], [CX + 34, 208, AZ + 48, 8], [CX + 36, 222, AZ + 42, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 3.1, 170, 218, 13, 1));
add(inflate(mane, -1), '#1f1d24', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// Purple-framed lab glasses
const gz = AZ + 57;
pair(cut(rbox([CX + 20, ey, gz], [16.5, 13.5, 3], 4), rbox([CX + 20, ey, gz], [12.5, 9.5, 8], 2.5)), PURPLE, () => 'head', { step: 0.95, rough: 0.35, errLo: 1.0 });
pair(rbox([CX + 20, ey, gz], [12.2, 9.2, 1.2], 2), LAVENDER, () => 'head', { glass: true, glow: 0.45, step: 1.2, rough: 0.1 });
add(rbox([CX, ey - 2, gz], [6, 2.5, 2.5], 1), PURPLE, 'head', { step: 1, rough: 0.35 });
pair(cap([CX + 36, ey - 2, gz - 1], [CX + 41, ey - 1, AZ - 2], 2.2, 2.2), PURPLE, () => 'head', { step: 1.1, rough: 0.35 });

// ---------------------------------------------------------------- torso (purple tactical vest + flowing white lab coat + twin quantum tanks)
const vestArt: Decal = {
  view: 'front', rect: [CX - 28, 326, CX + 28, 366], glow: true, scale: 5,
  svg: `<g fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M${CX - 18} 348 C${CX - 18} 340 ${CX - 6} 340 ${CX} 348 C${CX + 6} 356 ${CX + 18} 356 ${CX + 18} 348 C${CX + 18} 340 ${CX + 6} 340 ${CX} 348 C${CX - 6} 356 ${CX - 18} 356 ${CX - 18} 348Z"/>
    <path d="M${CX - 10} 357 L${CX} 332 L${CX + 10} 357"/>
  </g>`,
};
const vest = loft([
  [306, CX, 28, AZ - 26, AZ + 26], [326, CX, 46, AZ - 32, AZ + 34],
  [376, CX, 47, AZ - 34, AZ + 36], [428, CX, 46, AZ - 32, AZ + 35], [456, CX, 45, AZ - 32, AZ + 33],
], 5);
add(vest, PURPLE, 'chest', { step: 1.6, rough: 0.52, decals: [vestArt] });

// Flowing white lab coat (chest above waist, hips below waist!)
const coatFull = loft([
  [300, CX, 32, AZ - 32, AZ + 26], [316, CX, 54, AZ - 38, AZ + 36], [356, CX, 56, AZ - 40, AZ + 40],
  [412, CX, 57, AZ - 42, AZ + 42], [472, CX, 62, AZ - 46, AZ + 42], [532, CX, 68, AZ - 52, AZ + 38],
], 5);
const coatOpen: F = (x, y, z) => Math.max(x0(x) - lerp(22, 34, smooth(310, 520, y)), AZ + 4 - z);
const coatShell = cut(cut(coatFull, { f: coatOpen }, 2), inflate(coatFull, -5.5), 1);
add(coatShell, WHITE, (_x, y) => ['chest', 'hips', smooth(420, 475, y)], { step: 1.8, rough: 0.72, err: 0.36 });
// Coat lapels
pair(rbox([CX + 26, 336, AZ + 34], [9, 28, 6], 2.5), WHITE, () => 'chest', { step: 1.3, rough: 0.7 });

// Twin Quantum Tank Backpack (chest bone!)
pair(cap([CX + 18, 280, AZ - 56], [CX + 18, 374, AZ - 56], 15, 15), GLOW, () => 'chest', { step: 1.35, glow: 0.85, rough: 0.18 });
pair(cap([CX + 18, 272, AZ - 56], [CX + 18, 284, AZ - 56], 16.5, 16.5), STEEL, () => 'chest', { step: 1.2, rough: 0.35, metal: 0.5 });
pair(cap([CX + 18, 368, AZ - 56], [CX + 18, 382, AZ - 56], 16.5, 16.5), STEEL, () => 'chest', { step: 1.2, rough: 0.35, metal: 0.5 });
add(rbox([CX, 342, AZ - 46], [24, 38, 12], 5), PURPLE, 'chest', { step: 1.5, rough: 0.5 });
pair(strand([[CX + 18, 270, AZ - 56, 4], [CX + 30, 260, AZ - 44, 3.5], [CX + 34, 302, AZ - 30, 3.5]], 4), LAVENDER, () => 'chest', { step: 1.2, glow: 0.7 });

// ---------------------------------------------------------------- arms & hands
const sleeve = loft([
  [310, CX + 54, 15, AZ - 24, AZ + 16], [330, CX + 64, 19, AZ - 28, AZ + 18],
  [364, CX + 72, 19.5, AZ - 28, AZ + 18], [394, CX + 74, 18.5, AZ - 26, AZ + 18],
], 5);
pair(sleeve, WHITE, armW, { step: 1.6, rough: 0.7 });
// Bare forearms + dark fingerless gloves
pair(loft([[390, CX + 74, 14, AZ - 20, AZ + 14], [430, CX + 74, 12.5, AZ - 18, AZ + 14]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
addHands(B, CX + 74, 428, AZ - 4, DARK, SKIN, true);

// ---------------------------------------------------------------- legs & sneakers
const leg = loft([
  [470, CX + 25, 25, AZ - 28, AZ + 22], [516, CX + 30, 25, AZ - 28, AZ + 22],
  [556, CX + 33, 24, AZ - 26, AZ + 20], [592, CX + 35, 22, AZ - 26, AZ + 18],
], 6);
const seat = loft([[444, CX, 44, AZ - 28, AZ + 28], [480, CX, 48, AZ - 30, AZ + 28], [500, CX, 36, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.8, rough: 0.88 });
pair(rbox([CX + 33, 550, AZ + 21], [15, 17, 7], 5), DARK, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.2, rough: 0.55 });
addBoots(B, CX + 35, AZ - 6, 592, SOLE, WHITE, PURPLE, '#cfd4de', GLOW);

// ---------------------------------------------------------------- weapon: Quantum Infinity Cannon (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1255, 430, 0.78, true);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1152, 1265, 445, 24), PURPLE, { rough: 0.42, metal: 0.25 }],
  [W.barrel(1100, 1170, 445, 26), GLOW, { glow: 0.92, rough: 0.15 }],
  [W.barrel(1086, 1110, 445, 27), PURPLE, { rough: 0.4, metal: 0.3 }],
  [W.barrel(1078, 1094, 445, 18), LAVENDER, { glow: 1, rough: 0.15 }],
  [W.barrel(1165, 1185, 445, 28), GOLD, { rough: 0.35, metal: 0.55 }],
  // Top carry handle + rear grip
  [W.plate([[1175, 396], [1228, 396], [1228, 412], [1175, 412]], 6, 2), DARK, { rough: 0.6 }],
  [W.plate([[1248, 408], [1282, 420], [1274, 456], [1248, 444]], 7, 2), DARK, { rough: 0.7 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'csm-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
