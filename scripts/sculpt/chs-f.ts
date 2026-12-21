import { blend, cap, discX, ell, leaf, loft, mirror, rbox, strand, union, type Solid, type V3 } from './sdf.ts';
import type { Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 156, BACK = 859, AZ = 611, SOLE = 690, SCALE = 0.00515;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair } = B;

const SKIN = '#dfa06d', HAIR = '#242226', HAIR2 = '#36323a';
const WHITE = '#f3f6fb', AZURE = '#0d8ce0', GLOW = '#38e8ff', STEEL = '#7e8999', DARK = '#2a2e36';

const armW = B.armW(300, 374);
const legW = B.legW(486, 550);
const pantsW = B.pantsW(486, 550);

// ---------------------------------------------------------------- head, side-swept bangs & neat low bun
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 252, neckBotY: 290, female: true,
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042',
});

const mane = loft([
  [136, CX, 20, AZ - 24, AZ + 32], [150, CX, 38, AZ - 40, AZ + 48], [170, CX, 43, AZ - 44, AZ + 50],
  [196, CX, 42, AZ - 44, AZ + 46], [224, CX, 36, AZ - 38, AZ + 34], [244, CX, 28, AZ - 30, AZ + 20],
], 5);
add(mane, HAIR, 'head', { step: 1.5, rough: 0.62 });

// Side-swept bangs framing face
const core: V3 = [CX, 178, AZ];
add(union(
  leaf([[CX + 4, 150, AZ + 46, 10], [CX - 22, 164, AZ + 48, 16], [CX - 38, 188, AZ + 44, 12], [CX - 46, 218, AZ + 34, 0]], core, 0.5, 8, 1),
  leaf([[CX - 4, 150, AZ + 46, 10], [CX + 22, 166, AZ + 48, 15], [CX + 38, 190, AZ + 44, 11], [CX + 44, 218, AZ + 34, 0]], core, 0.5, 8, 1),
), HAIR2, 'head', { step: 1.2, rough: 0.5 });

// Neat low nurse bun at nape + azure hairband
add(ell([CX, 224, AZ - 54], [24, 22, 20]), HAIR, 'head', { step: 1.35, rough: 0.55 });
add(cap([CX, 222, AZ - 42], [CX, 224, AZ - 48], 16, 16), AZURE, 'head', { step: 1.15, rough: 0.4 });

// ---------------------------------------------------------------- torso (crisp hospital-white medical scrubs + azure trim + stethoscope + glowing tank backpack)
const tunic = loft([
  [278, CX, 27, AZ - 24, AZ + 24], [298, CX, 46, AZ - 32, AZ + 32], [346, CX, 47, AZ - 34, AZ + 36],
  [404, CX, 48, AZ - 36, AZ + 38], [448, CX, 50, AZ - 36, AZ + 38],
], 5);
add(tunic, WHITE, 'chest', { step: 1.65, rough: 0.65, err: 0.34 });
add(loft([[266, CX, 35, AZ - 26, AZ + 28], [294, CX, 32, AZ - 26, AZ + 26]], 2), AZURE, 'chest', { step: 1.4, rough: 0.55 });

// Stethoscope around neck
add(strand([[CX - 20, 344, AZ + 34, 3.8], [CX - 24, 308, AZ + 30, 3.6], [CX - 18, 282, AZ + 14, 3.4], [CX, 278, AZ - 22, 3.4], [CX + 18, 282, AZ + 14, 3.4], [CX + 24, 308, AZ + 30, 3.6], [CX + 20, 344, AZ + 34, 3.8]], 4), DARK, 'chest', { step: 1.2, rough: 0.45 });
add(ell([CX - 20, 350, AZ + 36], [5.8, 5.8, 3]), STEEL, 'chest', { step: 1, rough: 0.3, metal: 0.6 });

// Glowing Medical Canister Tank Backpack (weighted to chest!)
const tankX = CX, tankZ = AZ - 54;
add(cap([tankX, 264, tankZ], [tankX, 382, tankZ], 21, 21), GLOW, 'chest', { step: 1.35, glow: 0.85, rough: 0.15 });
add(cap([tankX, 250, tankZ], [tankX, 268, tankZ], 23, 23), STEEL, 'chest', { step: 1.25, rough: 0.35, metal: 0.5 });
add(cap([tankX, 376, tankZ], [tankX, 394, tankZ], 23, 23), STEEL, 'chest', { step: 1.25, rough: 0.35, metal: 0.5 });
add(discX([tankX, 326, tankZ - 20], 11.5, 11.5, 2), WHITE, 'chest', { step: 1.1, rough: 0.3 });
pair(rbox([CX + 22, 344, AZ - 28], [5, 44, 28], 2), AZURE, () => 'chest', { step: 1.4, rough: 0.6 });
pair(strand([[CX + 13, 254, tankZ, 3.8], [CX + 22, 238, tankZ + 12, 3.5], [CX + 26, 284, AZ - 22, 3.3]], 4), GLOW, () => 'chest', { step: 1.2, glow: 0.8 });

// ---------------------------------------------------------------- short scrubs sleeves, bare arms, wristbands & hands
const shortSleeve = loft([
  [292, CX + 49, 14, AZ - 22, AZ + 15], [310, CX + 58, 18.5, AZ - 26, AZ + 17], [352, CX + 66, 18.5, AZ - 26, AZ + 17],
], 5);
pair(shortSleeve, WHITE, armW, { step: 1.55, rough: 0.65 });
pair(loft([[346, CX + 66, 20, AZ - 26, AZ + 18], [360, CX + 68, 19, AZ - 25, AZ + 18]], 2), AZURE, armW, { step: 1.3, rough: 0.55 });
pair(loft([[358, CX + 68, 13, AZ - 18, AZ + 14], [402, CX + 74, 12, AZ - 16, AZ + 13], [438, CX + 76, 11, AZ - 14, AZ + 12]], 4), SKIN, (s) => `fore${s}`, { step: 1.45, rough: 0.62 });
pair(loft([[422, CX + 76, 13, AZ - 16, AZ + 14], [436, CX + 76, 13, AZ - 16, AZ + 14]], 2), DARK, (s) => `fore${s}`, { step: 1.2, rough: 0.6 });
addHands(B, CX + 76, 436, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- white medical pants, azure knee pads & boots
const leg = loft([
  [466, CX + 24, 24, AZ - 28, AZ + 22], [510, CX + 28, 24, AZ - 28, AZ + 22],
  [554, CX + 32, 23, AZ - 26, AZ + 20], [602, CX + 34, 20, AZ - 24, AZ + 18],
], 6);
const seat = loft([[442, CX, 44, AZ - 28, AZ + 28], [478, CX, 48, AZ - 30, AZ + 28], [498, CX, 36, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), WHITE, pantsW, { step: 1.8, rough: 0.72 });
pair(rbox([CX + 32, 550, AZ + 21], [13.5, 17, 7], 5), AZURE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.45, errLo: 1.1 });
addBoots(B, CX + 34, AZ - 6, 604, SOLE, WHITE, AZURE, '#cfd8e4', GLOW);

// ---------------------------------------------------------------- weapon: Syringe Plasma Healer Rifle (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1094, 462, 0.78, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1028, 412], [1166, 404], [1238, 408], [1238, 444], [1166, 446], [1086, 444], [1028, 446]], 9.5, 2.2), WHITE, { rough: 0.4 }],
  [W.barrel(1168, 1236, 424, 13.5), GLOW, { glow: 0.92, rough: 0.15 }],
  [W.barrel(1236, 1252, 424, 10), STEEL, { rough: 0.35, metal: 0.5 }],
  [W.barrel(1250, 1296, 424, 3.8), GLOW, { glow: 1, rough: 0.1 }],
  [W.plate([[1084, 442], [1104, 442], [1100, 482], [1080, 480]], 7, 2), DARK, { rough: 0.7 }],
  [W.barrel(1118, 1168, 456, 7), AZURE, { glow: 0.65, rough: 0.25 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'chs-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
