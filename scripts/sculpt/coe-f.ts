import { band, blend, both, cap, cut, ell, inflate, leaf, lerp, loft, mirror, rbox, smooth, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 160, BACK = 839, AZ = 626, SOLE = 692, SCALE = 0.00525;
const B = makeBuilder(CX, BACK, AZ, true); // side faces LEFT
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#262326', HAIR2 = '#353035';
const RED = '#a92228', CREAM = '#ebe7df', SHIRT = '#2c2c30', PANTS = '#343336';
const STEEL = '#8b929d', DARK = '#2e2f34', BRASS = '#c29242', LEATHER = '#7c5636', EMBER = '#ff922b', GOLD = '#ffd152';

const armW = B.armW(324, 385);
const legW = B.legW(478, 548);
const pantsW = B.pantsW(478, 548);

// ---------------------------------------------------------------- head, high messy ponytail & goggles
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 277, neckBotY: 314, female: true,
  skin: SKIN, irisDark: '#2b1810', irisMid: '#59331e', irisLight: '#8c5a38',
});

const mane = loft([
  [164, CX, 20, AZ - 24, AZ + 32], [178, CX, 38, AZ - 40, AZ + 48], [198, CX, 43, AZ - 44, AZ + 50],
  [224, CX, 42, AZ - 44, AZ + 46], [250, CX, 36, AZ - 38, AZ + 34], [268, CX, 28, AZ - 30, AZ + 20],
], 5);
add(mane, HAIR, 'head', { step: 1.5, rough: 0.65 });
const core: V3 = [CX, 204, AZ];
// Swept bangs + messy spiky ponytail at top-back
add(union(
  leaf([[CX + 4, 180, AZ + 46, 10], [CX - 22, 194, AZ + 48, 15], [CX - 38, 220, AZ + 44, 11], [CX - 42, 246, AZ + 34, 0]], core, 0.5, 8, 1),
  leaf([[CX - 4, 180, AZ + 46, 10], [CX + 22, 194, AZ + 48, 15], [CX + 38, 220, AZ + 44, 11], [CX + 42, 246, AZ + 34, 0]], core, 0.5, 8, 1),
  leaf([[CX, 174, AZ - 40, 14], [CX, 156, AZ - 68, 22], [CX + 14, 148, AZ - 86, 14], [CX + 20, 142, AZ - 96, 0]], [CX, 180, AZ - 20], 0.58, 8, 1),
  leaf([[CX, 176, AZ - 42, 13], [CX - 14, 170, AZ - 72, 18], [CX - 18, 186, AZ - 86, 12], [CX - 12, 204, AZ - 90, 0]], [CX, 180, AZ - 20], 0.58, 8, 1),
), HAIR2, 'head', { step: 1.25, rough: 0.52 });

// Steampunk Goggles
const gogY = 198, gogZ = AZ + 52;
pair(cap([CX + 17, gogY, gogZ - 4], [CX + 17, gogY, gogZ + 6], 13, 13), BRASS, () => 'head', { step: 1.1, rough: 0.35, metal: 0.55 });
pair(cap([CX + 17, gogY, gogZ + 2], [CX + 17, gogY, gogZ + 7.5], 9.4, 9.2), EMBER, () => 'head', { step: 1, glow: 0.85, rough: 0.15 });
add(band(mane, 2.2, (_x, y) => Math.abs(y - gogY) - 6, 2), LEATHER, 'head', { step: 1.4, rough: 0.75 });

// ---------------------------------------------------------------- torso, backpack, steel shoulders & boots
const packArt: Decal = {
  view: 'back', rect: [BACK - 40, 310, BACK + 40, 396], scale: 4,
  svg: `<circle cx="${BACK}" cy="352" r="24" fill="#8b1d22" stroke="#f5c451" stroke-width="3"/>
    <path d="M${BACK} 330 C${BACK + 14} 342 ${BACK + 15} 360 ${BACK} 372 C${BACK - 15} 360 ${BACK - 14} 342 ${BACK} 330Z" fill="#ff922b"/>
    <path d="M${BACK} 341 L${BACK + 8} 358 L${BACK} 369 L${BACK - 8} 358Z" fill="#fff4d2"/>`,
};
const inner = loft([[302, CX, 24, AZ - 24, AZ + 24], [326, CX, 42, AZ - 30, AZ + 30], [380, CX, 42, AZ - 30, AZ + 32], [438, CX, 42, AZ - 30, AZ + 32]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.9 });
const coat = loft([[296, CX, 28, AZ - 28, AZ + 24], [312, CX, 50, AZ - 34, AZ + 34], [358, CX, 52, AZ - 36, AZ + 38], [408, CX, 52, AZ - 36, AZ + 40], [426, CX, 48, AZ - 34, AZ + 36]], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(20, 17, smooth(300, 336, y)), AZ + 8 - z);
add(cut(cut(coat, { f: open }, 2), inflate(coat, -5), 1), RED, 'chest', { step: 1.7, rough: 0.58, err: 0.34, decals: [packArt] });
add(cut(loft([[418, CX, 50, AZ - 35, AZ + 38], [434, CX, 48, AZ - 34, AZ + 36]], 2), { f: open }, 1), CREAM, 'chest', { step: 1.4, rough: 0.8 });
add(blend(4, rbox([CX, 356, AZ - 54], [30, 38, 16], 7), rbox([CX, 380, AZ - 64], [24, 14, 9], 4)), LEATHER, 'chest', { step: 1.6, rough: 0.78 });

// Arms & riveted steel shoulder armor
const sleeve = loft([
  [308, CX + 54, 14, AZ - 24, AZ + 16], [326, CX + 64, 19, AZ - 28, AZ + 18],
  [362, CX + 72, 19.5, AZ - 28, AZ + 18], [398, CX + 78, 19.5, AZ - 26, AZ + 18], [432, CX + 80, 16, AZ - 22, AZ + 16],
], 5);
pair(sleeve, CREAM, armW, { step: 1.6, rough: 0.65 });
pair(tilt(rbox([CX + 56, 314, AZ - 6], [20, 12.5, 28], 5), CX + 56, 314, 0.28), STEEL, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.15, rough: 0.35, metal: 0.55, errLo: 1.2 });
pair(loft([[424, CX + 80, 18, AZ - 24, AZ + 18], [442, CX + 80, 16, AZ - 22, AZ + 16]], 3), RED, (s) => `fore${s}`, { step: 1.35, rough: 0.75 });
addHands(B, CX + 80, 440, AZ - 4, LEATHER, SKIN, true);

// Legs, pouches & crimson boots
const leg = loft([
  [468, CX + 24, 24, AZ - 28, AZ + 22], [510, CX + 29, 24, AZ - 28, AZ + 22],
  [550, CX + 33, 23, AZ - 26, AZ + 20], [602, CX + 36, 21, AZ - 26, AZ + 18],
], 6);
const seat = loft([[434, CX, 44, AZ - 28, AZ + 28], [470, CX, 48, AZ - 30, AZ + 28], [492, CX, 36, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.8, rough: 0.88 });
add(loft([[428, CX, 48, AZ - 30, AZ + 32], [446, CX, 48, AZ - 30, AZ + 31]], 2), LEATHER, 'hips', { step: 1.5, rough: 0.7 });
pair(rbox([CX + 33, 548, AZ + 21], [14, 18, 7], 5), STEEL, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.38, metal: 0.5 });
addBoots(B, CX + 36, AZ - 6, 604, SOLE, RED, STEEL, DARK);

// Plasma Gear Rocket Launcher (gunR)
const W = makeWeaponHelper(CX, SOLE, AZ, 1238, 474, 0.82, true);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1108, 1264, 412, 21), RED, { rough: 0.42, metal: 0.25 }],
  [W.barrel(1126, 1206, 412, 23.5), BRASS, { rough: 0.35, metal: 0.55 }],
  [W.barrel(1136, 1196, 412, 24.5), EMBER, { glow: 0.92, rough: 0.2 }],
  [W.barrel(1258, 1288, 412, 15), DARK, { rough: 0.45, metal: 0.4 }],
  [cap([CX, W.gy(412), W.gz(1108)], [CX, W.gy(412), W.gz(1058)], 17, 3), GOLD, { glow: 0.95, rough: 0.2 }],
  [cap([CX, W.gy(412), W.gz(1098)], [CX, W.gy(412), W.gz(1042)], 12, 1.5), EMBER, { glow: 1, rough: 0.15 }],
  [W.plate([[1224, 434], [1248, 434], [1254, 482], [1232, 484]], 8, 2), DARK, { rough: 0.75 }],
  [W.barrel(1144, 1236, 384, 6.5), BRASS, { rough: 0.35, metal: 0.5 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'coe-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
