import { blend, both, cap, cut, inflate, leaf, lerp, loft, mirror, rbox, smooth, strand, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 163, BACK = 890, AZ = 653, SOLE = 675, SCALE = 0.00625; // drawn shorter on sheet (top ~219 -> 456px)
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#242228', HAIR2 = '#34303a';
const PURPLE = '#6b38a8', LAVENDER = '#c084fc', GLOW = '#d896ff', WHITE = '#eef1f6', PANTS = '#2c2c32', DARK = '#242429', STEEL = '#7c8291', GOLD = '#c99746';

const armW = B.armW(355, 415);
const legW = B.legW(520, 570);
const pantsW = B.pantsW(520, 570);

// ---------------------------------------------------------------- head, shoulder-length bob with purple streak & purple glasses
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 336, neckBotY: 368, female: true, headW: 36,
  skin: SKIN, irisDark: '#35175c', irisMid: '#6b38a8', irisLight: '#c084fc',
});

// Shoulder-length bob hair
const bob = loft([
  [217, CX, 18, AZ - 22, AZ + 28], [228, CX, 38, AZ - 40, AZ + 48], [248, CX, 44, AZ - 45, AZ + 49],
  [274, CX, 45, AZ - 46, AZ + 46], [302, CX, 46, AZ - 46, AZ + 34], [336, CX, 46, AZ - 46, AZ + 14], [356, CX, 42, AZ - 42, AZ - 2],
], 5);
add(bob, HAIR, 'head', { step: 1.5, rough: 0.62 });
const core: V3 = [CX, 270, AZ];
// Front bangs + glowing purple streak on left bang
add(union(
  leaf([[CX + 6, 240, AZ + 44, 10], [CX - 20, 256, AZ + 46, 15], [CX - 36, 290, AZ + 40, 12], [CX - 42, 330, AZ + 26, 0]], core, 0.5, 8, 1),
  leaf([[CX - 4, 240, AZ + 44, 10], [CX + 22, 258, AZ + 46, 14], [CX + 38, 294, AZ + 40, 11], [CX + 42, 330, AZ + 26, 0]], core, 0.5, 8, 1),
), HAIR2, 'head', { step: 1.25, rough: 0.52 });
add(leaf([[CX - 4, 242, AZ + 46, 6], [CX - 24, 260, AZ + 48, 8], [CX - 34, 286, AZ + 44, 6], [CX - 38, 314, AZ + 34, 0]], core, 0.45, 7, 1), GLOW, 'head', { step: 1.15, glow: 0.75, rough: 0.35 });

// Purple glasses
const gz = AZ + 54;
pair(cut(rbox([CX + 18, ey, gz], [15, 12.5, 3], 3.5), rbox([CX + 18, ey, gz], [11.5, 8.8, 8], 2.5)), PURPLE, () => 'head', { step: 0.95, rough: 0.35, errLo: 1 });
pair(rbox([CX + 18, ey, gz], [11, 8.5, 1.2], 2), LAVENDER, () => 'head', { glass: true, glow: 0.45, step: 1.2, rough: 0.1 });
add(rbox([CX, ey - 2, gz], [5.5, 2.2, 2.2], 0.8), PURPLE, 'head', { step: 1, rough: 0.35 });

// ---------------------------------------------------------------- torso, white lab coat, twin quantum tanks
const vestArt: Decal = {
  view: 'front', rect: [CX - 26, 366, CX + 26, 404], glow: true, scale: 5,
  svg: `<g fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round">
    <path d="M${CX - 16} 386 C${CX - 16} 379 ${CX - 5} 379 ${CX} 386 C${CX + 5} 393 ${CX + 16} 393 ${CX + 16} 386 C${CX + 16} 379 ${CX + 5} 379 ${CX} 386 C${CX - 5} 393 ${CX - 16} 393 ${CX - 16} 386Z"/>
    <path d="M${CX - 9} 394 L${CX} 372 L${CX + 9} 394"/>
  </g>`,
};
add(loft([[350, CX, 24, AZ - 24, AZ + 24], [372, CX, 40, AZ - 28, AZ + 30], [420, CX, 40, AZ - 28, AZ + 32], [472, CX, 40, AZ - 28, AZ + 30]], 4), PURPLE, 'chest', { step: 1.6, rough: 0.52, decals: [vestArt] });
const coatFull = loft([[344, CX, 28, AZ - 28, AZ + 24], [362, CX, 48, AZ - 34, AZ + 34], [412, CX, 50, AZ - 36, AZ + 36], [476, CX, 54, AZ - 42, AZ + 38], [546, CX, 60, AZ - 46, AZ + 34]], 5);
const coatOpen: F = (x, y, z) => Math.max(x0(x) - lerp(19, 30, smooth(354, 540, y)), AZ + 4 - z);
add(cut(cut(coatFull, { f: coatOpen }, 2), inflate(coatFull, -5), 1), WHITE, (_x, y) => ['chest', 'hips', smooth(444, 495, y)], { step: 1.8, rough: 0.72, err: 0.36 });

// Twin Quantum Tank Backpack
pair(cap([CX + 16, 332, AZ - 50], [CX + 16, 422, AZ - 50], 13.5, 13.5), GLOW, () => 'chest', { step: 1.35, glow: 0.85, rough: 0.18 });
pair(cap([CX + 16, 324, AZ - 50], [CX + 16, 336, AZ - 50], 15, 15), STEEL, () => 'chest', { step: 1.2, rough: 0.35, metal: 0.5 });
pair(cap([CX + 16, 416, AZ - 50], [CX + 16, 428, AZ - 50], 15, 15), STEEL, () => 'chest', { step: 1.2, rough: 0.35, metal: 0.5 });
add(rbox([CX, 386, AZ - 42], [22, 34, 11], 5), PURPLE, 'chest', { step: 1.5, rough: 0.5 });

// Arms, legs & sneakers
pair(loft([[352, CX + 48, 13.5, AZ - 22, AZ + 14], [372, CX + 56, 17, AZ - 24, AZ + 16], [414, CX + 64, 17, AZ - 24, AZ + 16]], 4), WHITE, armW, { step: 1.55, rough: 0.7 });
pair(loft([[410, CX + 64, 12.5, AZ - 17, AZ + 13], [452, CX + 66, 11, AZ - 15, AZ + 13]], 4), SKIN, (s) => `fore${s}`, { step: 1.4, rough: 0.62 });
addHands(B, CX + 66, 450, AZ - 4, DARK, SKIN, true);

const leg = loft([[496, CX + 22, 22, AZ - 24, AZ + 20], [540, CX + 26, 22, AZ - 24, AZ + 20], [576, CX + 29, 21, AZ - 22, AZ + 18], [608, CX + 31, 19, AZ - 22, AZ + 16]], 5);
const seat = loft([[470, CX, 40, AZ - 26, AZ + 26], [504, CX, 44, AZ - 28, AZ + 26], [522, CX, 34, AZ - 24, AZ + 18]], 5);
add(blend(7, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.7, rough: 0.88 });
addBoots(B, CX + 31, AZ - 6, 608, SOLE, WHITE, PURPLE, '#cfd4de', GLOW);

// Quantum Infinity Cannon (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1092, 440, 0.70, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1090, 1200, 445, 22), PURPLE, { rough: 0.42, metal: 0.25 }],
  [W.barrel(1196, 1265, 445, 24), GLOW, { glow: 0.92, rough: 0.15 }],
  [W.barrel(1260, 1286, 445, 25), PURPLE, { rough: 0.4, metal: 0.3 }],
  [W.barrel(1276, 1292, 445, 16), LAVENDER, { glow: 1, rough: 0.15 }],
  [W.barrel(1180, 1200, 445, 26), GOLD, { rough: 0.35, metal: 0.55 }],
  [W.plate([[1140, 398], [1192, 398], [1192, 412], [1140, 412]], 6, 2), DARK, { rough: 0.6 }],
  [W.plate([[1080, 410], [1110, 420], [1106, 456], [1080, 444]], 7, 2), DARK, { rough: 0.7 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'csm-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
