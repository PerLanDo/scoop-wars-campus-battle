import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, mirror, rbox, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 240, BACK = 963, AZ = 737, SOLE = 688, SCALE = 0.0053;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#262326', HAIR2 = '#342f33';
const RED = '#a92228', CREAM = '#ebe7df', SHIRT = '#2c2c30', PANTS = '#343336';
const STEEL = '#8b929d', DARK = '#2e2f34', BRASS = '#c29242', LEATHER = '#7c5636', EMBER = '#ff922b', GOLD = '#ffd152';

const armW = B.armW(320, 385);
const legW = B.legW(470, 545);
const pantsW = B.pantsW(470, 545);

// ---------------------------------------------------------------- head & face
const { face } = addHead(B, {
  cx: CX, axisZ: AZ, chinY: 272, neckBotY: 312,
  skin: SKIN, irisDark: '#2b1810', irisMid: '#59331e', irisLight: '#8c5a38',
});

// Hair: spiky dark hair with goggle strap around crown
const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 26 ? 184 + (u / 26) * 5 : lerp(189, 218, smooth(26, 40, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(255, 218, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [145, CX, 18, AZ - 24, AZ + 34], [156, CX, 35, AZ - 38, AZ + 50], [174, CX, 45, AZ - 46, AZ + 56],
  [196, CX, 47, AZ - 50, AZ + 56], [218, CX, 45, AZ - 48, AZ + 54], [240, CX, 40, AZ - 40, AZ + 46],
  [258, CX, 31, AZ - 30, AZ + 32],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 196, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX - 6, 174, AZ + 46, 10], [CX - 22, 158, AZ + 32, 19], [CX - 34, 148, AZ + 14, 14], [CX - 42, 138, AZ + 4, 0]),
  lk([CX + 8, 172, AZ + 40, 11], [CX + 22, 156, AZ + 22, 18], [CX + 30, 148, AZ + 6, 13], [CX + 34, 140, AZ - 8, 0]),
  lk([CX - 10, 176, AZ + 52, 9], [CX - 26, 184, AZ + 55, 13], [CX - 36, 198, AZ + 50, 9], [CX - 42, 212, AZ + 42, 0]),
  lk([CX + 6, 176, AZ + 54, 9], [CX + 18, 184, AZ + 57, 12], [CX + 24, 196, AZ + 56, 8], [CX + 18, 208, AZ + 54, 0]),
  lk([CX, 166, AZ + 18, 12], [CX - 4, 154, AZ - 8, 20], [CX - 6, 152, AZ - 32, 14], [CX - 8, 156, AZ - 52, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 172, AZ + 44, 10], [CX, 155, AZ + 26, 20], [CX - 4, 144, AZ + 6, 15], [CX - 8, 134, AZ - 10, 0]),
  lk([CX - 18, 178, AZ + 34, 11], [CX - 38, 174, AZ + 12, 17], [CX - 50, 176, AZ - 6, 11], [CX - 56, 182, AZ - 20, 0]),
  lk([CX + 18, 178, AZ + 34, 11], [CX + 38, 174, AZ + 12, 17], [CX + 50, 176, AZ - 6, 11], [CX + 56, 182, AZ - 20, 0]),
  lk([CX - 2, 178, AZ + 54, 9], [CX - 10, 188, AZ + 58, 12], [CX - 14, 200, AZ + 58, 8], [CX - 10, 210, AZ + 55, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 3.1, 158, 206, 13, 1.2));
add(inflate(mane, -1), '#201d20', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// Steampunk Goggles on forehead
const gogY = 194, gogZ = AZ + 54;
pair(cap([CX + 18, gogY, gogZ - 4], [CX + 18, gogY, gogZ + 6], 13.5, 13.5), BRASS, () => 'head', { step: 1.1, rough: 0.35, metal: 0.55 });
pair(cap([CX + 18, gogY, gogZ + 2], [CX + 18, gogY, gogZ + 7.5], 9.8, 9.5), EMBER, () => 'head', { step: 1, glow: 0.85, rough: 0.15 });
add(rbox([CX, gogY, gogZ + 1], [8, 4.5, 4], 1.5), LEATHER, 'head', { step: 1.1, rough: 0.7 });
add(band(mane, 2.2, (_x, y) => Math.abs(y - gogY) - 6.5, 2), LEATHER, 'head', { step: 1.4, rough: 0.75 });

// ---------------------------------------------------------------- torso (varsity jacket + steel shoulder armor + backpack)
const coat = loft([
  [284, CX, 28, AZ - 28, AZ + 22], [296, CX, 46, AZ - 36, AZ + 30], [312, CX, 58, AZ - 42, AZ + 36],
  [342, CX, 60, AZ - 44, AZ + 42], [380, CX, 60, AZ - 44, AZ + 45], [412, CX, 62, AZ - 44, AZ + 48], [426, CX, 56, AZ - 40, AZ + 44],
], 6);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(22, 18, smooth(286, 330, y)), AZ + 10 - z);
const inner = loft([[296, CX, 26, AZ - 26, AZ + 24], [320, CX, 46, AZ - 32, AZ + 30], [375, CX, 48, AZ - 34, AZ + 34], [438, CX, 47, AZ - 32, AZ + 33]], 4);
add(inner, SHIRT, 'chest', { step: 2, rough: 0.9 });

const chestPatch: Decal = {
  view: 'front', rect: [CX + 22, 326, CX + 56, 360], scale: 5,
  svg: `<circle cx="${CX + 39}" cy="343" r="14" fill="#7c181d" stroke="#f5c451" stroke-width="2.2"/>
    <path d="M${CX + 39} 331 C${CX + 46} 338 ${CX + 47} 346 ${CX + 39} 353 C${CX + 31} 346 ${CX + 32} 338 ${CX + 39} 331Z" fill="#ff922b"/>
    <path d="M${CX + 39} 337 L${CX + 43} 346 L${CX + 39} 352 L${CX + 35} 346Z" fill="#fff3bf"/>`,
};
add(cut(cut(coat, { f: open }, 2), inflate(coat, -5), 1), RED, 'chest', { step: 1.7, rough: 0.58, err: 0.34, decals: [chestPatch] });
// Hem & collar
const hem = loft([[420, CX, 57, AZ - 40, AZ + 44], [438, CX, 54, AZ - 38, AZ + 42]], 2);
add(cut(hem, { f: open }, 1), RED, 'chest', { step: 1.5, rough: 0.7 });
add(band(hem, 1, (_x, y) => Math.abs(y - 429) - 3.2, 2), CREAM, 'chest', { step: 1.3, rough: 0.8, errLo: 0.9 });
const colRing = loft([[268, CX, 43, AZ - 34, AZ + 36], [296, CX, 38, AZ - 34, AZ + 30]], 2);
add(cut(colRing, inflate(colRing, -5)), RED, 'chest', { step: 1.5, rough: 0.6 });
add(band(colRing, 0.9, (_x, y) => Math.abs(y - 275) - 3, 2), CREAM, 'chest', { step: 1.2, rough: 0.8, errLo: 0.9 });
// Slanted white pockets
for (const s of [-1, 1]) {
  add(tilt(rbox([CX + s * 42, 392, AZ + 36], [3, 14, 10], 1.5), CX + s * 42, 392, s * -0.45), CREAM, 'chest', { step: 1.1, rough: 0.7, errLo: 0.9 });
}

// Backpack (weighted to chest!) with Thu'um flaming pen-nib crest
const packArt: Decal = {
  view: 'back', rect: [BACK - 42, 304, BACK + 42, 392], scale: 4,
  svg: `<circle cx="${BACK}" cy="346" r="24" fill="#8b1d22" stroke="#f5c451" stroke-width="3"/>
    <path d="M${BACK} 324 C${BACK + 14} 336 ${BACK + 15} 354 ${BACK} 366 C${BACK - 15} 354 ${BACK - 14} 336 ${BACK} 324Z" fill="#ff922b"/>
    <path d="M${BACK} 335 L${BACK + 8} 352 L${BACK} 363 L${BACK - 8} 352Z" fill="#fff4d2"/>`,
};
add(blend(4, rbox([CX, 352, AZ - 60], [34, 42, 18], 8), rbox([CX, 378, AZ - 72], [28, 16, 10], 5)), LEATHER, 'chest', { step: 1.6, rough: 0.78, decals: [packArt] });
pair(rbox([CX + 26, 352, AZ - 32], [5.5, 42, 34], 2), LEATHER, () => 'chest', { step: 1.4, rough: 0.75 }); // pack straps

// ---------------------------------------------------------------- arms & riveted steel shoulder pads
const sleeve = loft([
  [304, CX + 62, 14, AZ - 30, AZ + 14], [322, CX + 72, 21, AZ - 36, AZ + 18],
  [354, CX + 80, 21, AZ - 36, AZ + 18], [386, CX + 88, 22, AZ - 36, AZ + 18],
  [416, CX + 86, 22, AZ - 34, AZ + 20], [434, CX + 84, 17, AZ - 28, AZ + 18],
], 5);
pair(sleeve, CREAM, armW, { step: 1.6, rough: 0.65, err: 0.34 });
// Heavy riveted steel shoulder armor plates
const sPad = tilt(rbox([CX + 62, 308, AZ - 10], [22, 13, 30], 5), CX + 62, 308, 0.28);
pair(sPad, STEEL, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.15, rough: 0.35, metal: 0.55, errLo: 1.2 });
pair(band(sleeve, 2.4, (x, y, z) => Math.max(Math.hypot((x - (CX + 86)) / 12, (y - 385) / 14) * 12 - 12, z - (AZ - 14)), 2), STEEL, armW, { step: 1.3, rough: 0.4, metal: 0.4 });
// Red/white cuffs
pair(loft([[426, CX + 84, 19.5, AZ - 28, AZ + 19], [444, CX + 83, 17, AZ - 25, AZ + 18]], 3), RED, (s) => `fore${s}`, { step: 1.4, rough: 0.75 });
addHands(B, CX + 82, 442, AZ - 10, LEATHER, SKIN, true);

// ---------------------------------------------------------------- legs, belt, pouches & crimson combat boots
const leg = loft([
  [460, CX + 28, 27, AZ - 34, AZ + 24], [496, CX + 34, 28, AZ - 34, AZ + 24],
  [538, CX + 39, 27, AZ - 32, AZ + 22], [574, CX + 43, 28, AZ - 34, AZ + 22], [602, CX + 44, 21, AZ - 28, AZ + 16],
], 6);
const seat = loft([[428, CX, 48, AZ - 32, AZ + 30], [462, CX, 54, AZ - 36, AZ + 30], [486, CX, 42, AZ - 32, AZ + 22]], 6);
add(blend(9, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.8, rough: 0.88, err: 0.4 });
// Belt + pouches
add(loft([[424, CX, 51, AZ - 34, AZ + 36], [444, CX, 51, AZ - 34, AZ + 35]], 2), LEATHER, 'hips', { step: 1.6, rough: 0.7 });
add(rbox([CX, 434, AZ + 37], [13, 9.5, 4.5], 2), BRASS, 'hips', { step: 1.1, rough: 0.35, metal: 0.55 });
pair(rbox([CX + 56, 456, AZ + 4], [10, 18, 16], 3.5), LEATHER, () => 'hips', { step: 1.4, rough: 0.75 });
// Steel knee pads
pair(rbox([CX + 41, 545, AZ + 23], [16, 19, 8], 5), STEEL, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.38, metal: 0.5, errLo: 1.1 });
// Crimson combat boots
addBoots(B, CX + 44, AZ - 12, 600, SOLE, RED, STEEL, DARK);

// ---------------------------------------------------------------- weapon: Plasma Gear Rocket Launcher (gunR, barrel +z)
const W = makeWeaponHelper(CX, SOLE, AZ, 1218, 466, 0.86, true);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.barrel(1108, 1264, 412, 22), RED, { rough: 0.42, metal: 0.25 }],
  [W.barrel(1126, 1206, 412, 24.5), BRASS, { rough: 0.35, metal: 0.55 }],
  [W.barrel(1136, 1196, 412, 25.5), EMBER, { glow: 0.92, rough: 0.2 }],
  [W.barrel(1258, 1288, 412, 16), DARK, { rough: 0.45, metal: 0.4 }], // rear exhaust
  [W.barrel(1284, 1296, 412, 20), BRASS, { rough: 0.35, metal: 0.55 }],
  // Flaming fountain-pen-nib nozzle tip pointing forward (+z)
  [cap([CX, W.gy(412), W.gz(1108)], [CX, W.gy(412), W.gz(1058)], 18, 3), GOLD, { glow: 0.95, rough: 0.2 }],
  [cap([CX, W.gy(412), W.gz(1098)], [CX, W.gy(412), W.gz(1042)], 13, 1.5), EMBER, { glow: 1, rough: 0.15 }],
  // Grip & trigger frame
  [W.plate([[1208, 434], [1232, 434], [1238, 480], [1216, 482]], 8, 2), DARK, { rough: 0.75 }],
  [W.plate([[1166, 430], [1216, 430], [1216, 452], [1166, 452]], 6, 1.5), STEEL, { rough: 0.4, metal: 0.4 }],
  // Top brass scope/pipe
  [W.barrel(1144, 1236, 384, 7), BRASS, { rough: 0.35, metal: 0.5 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'coe-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
