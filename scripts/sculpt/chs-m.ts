import { band, blend, both, cap, cut, discX, ell, inflate, lerp, loft, mirror, rbox, smooth, strand, union, type F, type Solid } from './sdf.ts';
import type { Decal, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 148, BACK = 846, AZ = 616, SOLE = 698, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, true); // side view faces LEFT!
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#242226', HAIR2 = '#343036';
const WHITE = '#f3f6fb', AZURE = '#0d8ce0', GLOW = '#38e8ff', STEEL = '#7e8999', DARK = '#2a2e36';

const armW = B.armW(300, 375);
const legW = B.legW(490, 553);
const pantsW = B.pantsW(490, 553);

// ---------------------------------------------------------------- head & neat spiky hair
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 248, neckBotY: 288,
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 166 + (u / 24) * 5 : lerp(171, 198, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(228, 198, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [126, CX, 18, AZ - 24, AZ + 34], [138, CX, 35, AZ - 38, AZ + 50], [156, CX, 44, AZ - 46, AZ + 55],
  [178, CX, 46, AZ - 48, AZ + 55], [200, CX, 44, AZ - 46, AZ + 52], [220, CX, 38, AZ - 38, AZ + 42],
  [236, CX, 28, AZ - 28, AZ + 28],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 178, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 6, 156, AZ + 44, 10], [CX - 14, 140, AZ + 34, 20], [CX - 32, 134, AZ + 16, 15], [CX - 40, 128, AZ + 4, 0]),
  lk([CX + 12, 158, AZ + 44, 10], [CX + 26, 148, AZ + 30, 16], [CX + 38, 144, AZ + 14, 11], [CX + 46, 142, AZ, 0]),
  lk([CX, 148, AZ + 18, 12], [CX - 4, 136, AZ - 10, 19], [CX - 6, 138, AZ - 34, 13], [CX - 8, 144, AZ - 50, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 154, AZ + 40, 10], [CX, 136, AZ + 22, 20], [CX - 4, 124, AZ + 2, 15], [CX - 8, 118, AZ - 14, 0]),
  lk([CX - 12, 162, AZ + 44, 10], [CX - 30, 160, AZ + 24, 16], [CX - 44, 166, AZ + 8, 10], [CX - 50, 174, AZ - 6, 0]),
  lk([CX + 8, 160, AZ + 50, 9], [CX + 20, 168, AZ + 54, 12], [CX + 26, 180, AZ + 52, 8], [CX + 24, 192, AZ + 48, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 3.1, 142, 188, 13, 1));
add(inflate(mane, -1), '#1d1b1f', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// ---------------------------------------------------------------- torso (crisp hospital-white medical scrubs + azure trim + stethoscope + glowing tank backpack)
const tunic = loft([
  [276, CX, 30, AZ - 26, AZ + 26], [296, CX, 50, AZ - 34, AZ + 34], [346, CX, 52, AZ - 36, AZ + 38],
  [408, CX, 54, AZ - 38, AZ + 40], [452, CX, 56, AZ - 38, AZ + 40],
], 5);
add(tunic, WHITE, 'chest', { step: 1.65, rough: 0.65, err: 0.34 });
// Azure collar & V-neck trim
add(loft([[264, CX, 38, AZ - 28, AZ + 30], [292, CX, 35, AZ - 28, AZ + 28]], 2), AZURE, 'chest', { step: 1.4, rough: 0.55 });
// Stethoscope around neck
add(strand([[CX - 22, 344, AZ + 36, 4], [CX - 26, 308, AZ + 32, 3.8], [CX - 20, 282, AZ + 14, 3.6], [CX, 276, AZ - 24, 3.6], [CX + 20, 282, AZ + 14, 3.6], [CX + 26, 308, AZ + 32, 3.8], [CX + 22, 344, AZ + 36, 4]], 4), DARK, 'chest', { step: 1.2, rough: 0.45 });
add(ell([CX - 22, 350, AZ + 38], [6, 6, 3]), STEEL, 'chest', { step: 1, rough: 0.3, metal: 0.6 });

// Glowing Medical Canister Tank Backpack (weighted to chest!)
const tankX = CX, tankZ = AZ - 56;
add(cap([tankX, 260, tankZ], [tankX, 382, tankZ], 22, 22), GLOW, 'chest', { step: 1.35, glow: 0.85, rough: 0.15 });
add(cap([tankX, 246, tankZ], [tankX, 264, tankZ], 24, 24), STEEL, 'chest', { step: 1.25, rough: 0.35, metal: 0.5 });
add(cap([tankX, 376, tankZ], [tankX, 394, tankZ], 24, 24), STEEL, 'chest', { step: 1.25, rough: 0.35, metal: 0.5 });
add(discX([tankX, 326, tankZ - 21], 12, 12, 2), WHITE, 'chest', { step: 1.1, rough: 0.3 }); // pressure gauge
pair(rbox([CX + 24, 344, AZ - 30], [5.5, 44, 30], 2), AZURE, () => 'chest', { step: 1.4, rough: 0.6 }); // tank straps
pair(strand([[CX + 14, 250, tankZ, 4], [CX + 24, 234, tankZ + 12, 3.8], [CX + 28, 284, AZ - 24, 3.5]], 4), GLOW, () => 'chest', { step: 1.2, glow: 0.8 });

// ---------------------------------------------------------------- short scrubs sleeves, bare arms, wristbands & hands
const shortSleeve = loft([
  [290, CX + 54, 15, AZ - 24, AZ + 16], [308, CX + 64, 20, AZ - 28, AZ + 18], [352, CX + 72, 20, AZ - 28, AZ + 18],
], 5);
pair(shortSleeve, WHITE, armW, { step: 1.55, rough: 0.65 });
pair(loft([[346, CX + 72, 21.5, AZ - 28, AZ + 19], [360, CX + 74, 20.5, AZ - 27, AZ + 19]], 2), AZURE, armW, { step: 1.3, rough: 0.55 });
// Bare forearms + dark wristbands
pair(loft([[358, CX + 74, 14, AZ - 19, AZ + 15], [404, CX + 80, 13, AZ - 17, AZ + 14], [440, CX + 82, 11.5, AZ - 15, AZ + 13]], 4), SKIN, (s) => `fore${s}`, { step: 1.45, rough: 0.62 });
pair(loft([[424, CX + 82, 13.5, AZ - 17, AZ + 15], [438, CX + 82, 13.5, AZ - 17, AZ + 15]], 2), DARK, (s) => `fore${s}`, { step: 1.2, rough: 0.6 });
addHands(B, CX + 82, 438, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- white medical pants, azure knee pads & boots
const leg = loft([
  [468, CX + 25, 25, AZ - 28, AZ + 22], [512, CX + 30, 25, AZ - 28, AZ + 22],
  [556, CX + 34, 24, AZ - 26, AZ + 20], [606, CX + 36, 22, AZ - 26, AZ + 18],
], 6);
const seat = loft([[446, CX, 46, AZ - 28, AZ + 28], [482, CX, 50, AZ - 30, AZ + 28], [502, CX, 38, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), WHITE, pantsW, { step: 1.8, rough: 0.72 });
pair(rbox([CX + 34, 553, AZ + 22], [14, 18, 7], 5), AZURE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.45, errLo: 1.1 });
addBoots(B, CX + 36, AZ - 6, 608, SOLE, WHITE, AZURE, '#cfd8e4', GLOW);

// ---------------------------------------------------------------- weapon: Syringe Plasma Healer Rifle (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1094, 462, 0.78, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1028, 412], [1166, 404], [1238, 408], [1238, 444], [1166, 446], [1086, 444], [1028, 446]], 9.5, 2.2), WHITE, { rough: 0.4 }],
  // Glowing coiled azure plasma barrel chamber
  [W.barrel(1168, 1236, 424, 13.5), GLOW, { glow: 0.92, rough: 0.15 }],
  [W.barrel(1236, 1252, 424, 10), STEEL, { rough: 0.35, metal: 0.5 }],
  // Syringe plasma needle tip
  [W.barrel(1250, 1296, 424, 3.8), GLOW, { glow: 1, rough: 0.1 }],
  // Azure grip & energy vial underbarrel
  [W.plate([[1084, 442], [1104, 442], [1100, 482], [1080, 480]], 7, 2), DARK, { rough: 0.7 }],
  [W.barrel(1118, 1168, 456, 7), AZURE, { glow: 0.65, rough: 0.25 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'chs-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
