import { band, blend, both, cap, cut, discX, ell, inflate, leaf, lerp, loft, mirror, rbox, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 188, BACK = 913, AZ = 690, SOLE = 677, SCALE = 0.0054;
const B = makeBuilder(CX, BACK, AZ, true); // side faces LEFT
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#242228', HAIR2 = '#34303a';
const BLUE = '#2462c4', DEEP = '#1f4f94', WHITE = '#e6eaf0', SHIRT = '#2c2c30', PANTS = '#313236', STEEL = '#8b929d', PLATE = '#59606b', CYAN = '#3fe3fa', DARK = '#2e3038';

const armW = B.armW(340, 400);
const legW = B.legW(480, 548);
const pantsW = B.pantsW(480, 548);

// ---------------------------------------------------------------- head, swept bangs & high cyan-streaked ponytail
const { ey } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 303, neckBotY: 336, female: true,
  skin: SKIN, irisDark: '#142660', irisMid: '#2750ae', irisLight: '#6c9ae4',
});

const mane = loft([
  [184, CX, 20, AZ - 24, AZ + 32], [198, CX, 38, AZ - 40, AZ + 48], [218, CX, 43, AZ - 44, AZ + 50],
  [244, CX, 42, AZ - 44, AZ + 46], [272, CX, 36, AZ - 38, AZ + 34], [292, CX, 28, AZ - 30, AZ + 20],
], 5);
add(mane, HAIR, 'head', { step: 1.5, rough: 0.65 });
// Side-swept front bangs framing face
const core: V3 = [CX, 224, AZ];
add(union(
  leaf([[CX + 4, 198, AZ + 46, 10], [CX - 22, 212, AZ + 48, 16], [CX - 38, 236, AZ + 44, 12], [CX - 46, 266, AZ + 34, 0]], core, 0.5, 8, 1),
  leaf([[CX - 4, 198, AZ + 46, 10], [CX + 22, 214, AZ + 48, 15], [CX + 38, 238, AZ + 44, 11], [CX + 44, 264, AZ + 34, 0]], core, 0.5, 8, 1),
), HAIR2, 'head', { step: 1.2, rough: 0.5 });
// Cyan hair tie + high flowing ponytail with electric cyan streaks!
add(cap([CX, 196, AZ - 40], [CX, 192, AZ - 52], 14, 14), CYAN, 'head', { step: 1.1, glow: 0.85, rough: 0.3 });
const tailWeight = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(286, 355, y) * 0.45];
add(union(
  leaf([[CX, 192, AZ - 48, 14], [CX + 18, 200, AZ - 74, 24], [CX + 36, 250, AZ - 86, 22], [CX + 46, 306, AZ - 82, 14], [CX + 42, 344, AZ - 74, 0]], [CX, 260, AZ - 40], 0.55, 9, 1),
  leaf([[CX, 194, AZ - 50, 12], [CX - 8, 220, AZ - 78, 18], [CX + 6, 274, AZ - 88, 16], [CX + 18, 326, AZ - 80, 0]], [CX, 260, AZ - 40], 0.55, 9, 1),
), HAIR, tailWeight, { step: 1.35, rough: 0.52 });
add(leaf([[CX + 4, 196, AZ - 52, 7], [CX + 22, 214, AZ - 82, 12], [CX + 36, 266, AZ - 90, 10], [CX + 40, 322, AZ - 82, 0]], [CX, 260, AZ - 40], 0.48, 8, 1), CYAN, tailWeight, { step: 1.25, glow: 0.75, rough: 0.35 });

// Headset & Cyan Visor
const cup = (x: number) => [x, ey + 4, AZ - 10] as V3;
pair(discX(cup(CX + 42), 18, 6, 3), DARK, () => 'head', { step: 1.35 });
pair(discX(cup(CX + 48), 16, 4, 2.5), STEEL, () => 'head', { step: 1.2, rough: 0.35, metal: 0.35 });
pair(cut(discX(cup(CX + 51), 13, 2.5, 0.8), discX(cup(CX + 53), 10, 9, 0.5)), CYAN, () => 'head', { step: 0.95, glow: 0.9, errLo: 1 });
add(cap([CX + 50, ey - 10, AZ - 14], [CX + 58, ey - 46, AZ - 26], 2.5, 2), CYAN, 'head', { step: 1.1, glow: 0.9 });
const vz = AZ + 54;
add(rbox([CX, ey, vz], [42, 13, 2], 4), '#4cdcf7', 'head', { glass: true, glow: 0.92, step: 1.2, rough: 0.08 });
add(cut(rbox([CX, ey, vz], [43.5, 14.5, 2.6], 4.5), rbox([CX, ey, vz], [39.5, 10.5, 8], 3)), '#76f2ff', 'head', { step: 0.95, glow: 0.95, errLo: 1 });

// ---------------------------------------------------------------- torso (Motherboard cobalt jacket + quilted shoulder pads)
const M = (cx: number, y: number, s: number, fill: string) => {
  const p = (a: number[][]) => a.map(([u, v]) => `${cx + u * s},${y + v * s}`).join(' ');
  return `<g fill="${fill}"><polygon points="${p([[-25, -31], [0, -13], [25, -31], [25, -18], [0, 2], [-25, -18]])}"/><polygon points="${p([[-25, -13], [-14.5, -5.5], [-14.5, 9], [-25, 18]])}"/><polygon points="${p([[25, -13], [14.5, -5.5], [14.5, 9], [25, 18]])}"/></g>`;
};
const backArt: Decal = { view: 'back', rect: [BACK - 46, 324, BACK + 46, 424], glow: true, scale: 4, svg: M(BACK, 372, 0.95, '#d9fbff') };
const chestArt: Decal = { view: 'front', rect: [CX + 16, 344, CX + 44, 372], scale: 5, svg: M(CX + 30, 358, 0.4, '#eef2fb') };

const inner = loft([[320, CX, 24, AZ - 24, AZ + 24], [344, CX, 42, AZ - 30, AZ + 32], [404, CX, 40, AZ - 30, AZ + 33], [446, CX, 42, AZ - 30, AZ + 32]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.9 });
const coat = loft([[314, CX, 28, AZ - 30, AZ + 26], [330, CX, 50, AZ - 36, AZ + 34], [374, CX, 50, AZ - 36, AZ + 38], [418, CX, 52, AZ - 36, AZ + 40], [438, CX, 49, AZ - 34, AZ + 38]], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(20, 17, smooth(316, 350, y)), AZ + 8 - z);
add(cut(cut(coat, { f: open }, 2), inflate(coat, -5), 1), BLUE, 'chest', { step: 1.7, rough: 0.55, err: 0.34, decals: [backArt, chestArt] });
add(cut(loft([[428, CX, 51, AZ - 35, AZ + 39], [444, CX, 48, AZ - 34, AZ + 37]], 2), { f: open }, 1), WHITE, 'chest', { step: 1.4, rough: 0.8 });
add(loft([[298, CX, 38, AZ - 30, AZ + 30], [322, CX, 34, AZ - 30, AZ + 28]], 2), BLUE, 'chest', { step: 1.4, rough: 0.55 });

// Arms + quilted white shoulder pads + hands
const sleeve = loft([
  [326, CX + 52, 14, AZ - 24, AZ + 16], [344, CX + 62, 18.5, AZ - 28, AZ + 18],
  [380, CX + 72, 19, AZ - 28, AZ + 18], [418, CX + 78, 19, AZ - 26, AZ + 18], [438, CX + 80, 15.5, AZ - 22, AZ + 16],
], 5);
pair(sleeve, BLUE, armW, { step: 1.6, rough: 0.55 });
pair(tilt(rbox([CX + 54, 330, AZ - 6], [19, 13, 26], 4.5), CX + 54, 330, 0.25), WHITE, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.15, rough: 0.55, errLo: 1.2 });
pair(loft([[430, CX + 80, 17.5, AZ - 24, AZ + 18], [446, CX + 80, 15.5, AZ - 22, AZ + 16]], 3), WHITE, (s) => `fore${s}`, { step: 1.35, rough: 0.8 });
addHands(B, CX + 80, 444, AZ - 4, DARK, SKIN, true);

// Legs, knee pads & sneakers
const leg = loft([
  [468, CX + 24, 24, AZ - 28, AZ + 22], [510, CX + 28, 24, AZ - 28, AZ + 22],
  [550, CX + 32, 23, AZ - 26, AZ + 20], [596, CX + 34, 20, AZ - 24, AZ + 18],
], 6);
const seat = loft([[442, CX, 44, AZ - 28, AZ + 28], [476, CX, 48, AZ - 30, AZ + 28], [494, CX, 36, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.8, rough: 0.88 });
pair(rbox([CX + 32, 548, AZ + 21], [14, 17, 7], 5), PLATE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.45, metal: 0.2 });
addBoots(B, CX + 34, AZ - 6, 596, SOLE, BLUE, WHITE, '#d3d7e0', CYAN);

// Twin blasters (gunR & gunL)
const W = makeWeaponHelper(CX, SOLE, AZ, 1110, 456, 0.82, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1090, 412], [1206, 404], [1214, 434], [1160, 438], [1090, 436]], 9.5, 2.5), BLUE, { rough: 0.42 }],
  [W.barrel(1148, 1212, 420, 8), CYAN, { glow: 0.95, rough: 0.15 }],
  [W.plate([[1100, 434], [1122, 434], [1116, 472], [1094, 470]], 6.5, 2), DARK, { rough: 0.75 }],
];
for (const [s, c, o] of gun) for (const bn of ['gunR', 'gunL'] as Bone[]) add(s, c, bn, { step: 1.2, rough: 0.45, err: 0.3, ...o });

export default { name: 'ccs-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
