import { band, blend, both, cap, cut, ell, inflate, lerp, loft, mirror, rbox, smooth, strand, tilt, union, type F, type Solid } from './sdf.ts';
import type { Decal, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 179, BACK = 895, AZ = 671, SOLE = 703, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#3a2a20', HAIR2 = '#4d392c';
const WHITE = '#f2f4f8', NAVY = '#1c335e', PANTS = '#243048', GOLD = '#d4af37', GLOW = '#4be3ff', LEATHER = '#5a4332';

const armW = B.armW(302, 375);
const legW = B.legW(482, 553);
const pantsW = B.pantsW(482, 553);

// ---------------------------------------------------------------- head & tousled brown hair
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 270, neckBotY: 306,
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042', browColor: '#2d2018',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 182 + (u / 24) * 5 : lerp(187, 214, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(248, 214, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [142, CX, 18, AZ - 24, AZ + 34], [154, CX, 35, AZ - 38, AZ + 50], [172, CX, 44, AZ - 46, AZ + 55],
  [194, CX, 46, AZ - 48, AZ + 55], [216, CX, 44, AZ - 46, AZ + 52], [238, CX, 38, AZ - 38, AZ + 42],
  [254, CX, 28, AZ - 28, AZ + 28],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 194, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 6, 172, AZ + 44, 10], [CX - 14, 156, AZ + 34, 20], [CX - 32, 148, AZ + 16, 15], [CX - 40, 142, AZ + 4, 0]),
  lk([CX + 12, 174, AZ + 44, 10], [CX + 26, 164, AZ + 30, 16], [CX + 38, 160, AZ + 14, 11], [CX + 46, 158, AZ, 0]),
  lk([CX, 164, AZ + 18, 12], [CX - 4, 152, AZ - 10, 19], [CX - 6, 154, AZ - 34, 13], [CX - 8, 160, AZ - 50, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 170, AZ + 40, 10], [CX, 152, AZ + 22, 20], [CX - 4, 140, AZ + 2, 15], [CX - 8, 132, AZ - 14, 0]),
  lk([CX - 12, 178, AZ + 44, 10], [CX - 30, 176, AZ + 24, 16], [CX - 44, 182, AZ + 8, 10], [CX - 50, 190, AZ - 6, 0]),
  lk([CX + 8, 176, AZ + 50, 9], [CX + 20, 184, AZ + 54, 12], [CX + 26, 196, AZ + 52, 8], [CX + 24, 208, AZ + 48, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 3.1, 158, 204, 13, 1));
add(inflate(mane, -1), '#2d2018', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// ---------------------------------------------------------------- torso (white scholar jacket + Sidlak starlight crest + asymmetrical left-shoulder half-cape)
const starSvg = (x: number, y: number, s: number) => `
  <polygon points="${x},${y - 30 * s} ${x + 8 * s},${y - 8 * s} ${x + 26 * s},${y} ${x + 8 * s},${y + 8 * s} ${x},${y + 30 * s} ${x - 8 * s},${y + 8 * s} ${x - 26 * s},${y} ${x - 8 * s},${y - 8 * s}" fill="${GOLD}" stroke="#1b3460" stroke-width="2"/>
  <polygon points="${x},${y - 22 * s} ${x + 5 * s},${y - 5 * s} ${x + 18 * s},${y} ${x + 5 * s},${y + 5 * s} ${x},${y + 22 * s} ${x - 5 * s},${y + 5 * s} ${x - 18 * s},${y} ${x - 5 * s},${y - 5 * s}" fill="${GLOW}"/>
  <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 20 * s}" stroke="#1b3460" stroke-width="2.2"/>`;

const chestStar: Decal = { view: 'front', rect: [CX - 34, 316, CX + 34, 390], glow: true, scale: 5, svg: starSvg(CX, 352, 1.0) };
const backStar: Decal = { view: 'back', rect: [BACK - 34, 316, BACK + 34, 390], glow: true, scale: 5, svg: starSvg(BACK, 352, 0.95) };

const jacket = loft([
  [284, CX, 30, AZ - 28, AZ + 26], [302, CX, 52, AZ - 36, AZ + 34], [346, CX, 54, AZ - 38, AZ + 38],
  [398, CX, 53, AZ - 38, AZ + 40], [434, CX, 50, AZ - 36, AZ + 38],
], 5);
add(jacket, WHITE, 'chest', { step: 1.65, rough: 0.62, err: 0.34, decals: [chestStar, backStar] });
// Navy collar, hem & harness straps
add(loft([[272, CX, 38, AZ - 30, AZ + 30], [296, CX, 34, AZ - 30, AZ + 28]], 2), NAVY, 'chest', { step: 1.4, rough: 0.65 });
add(loft([[424, CX, 52, AZ - 37, AZ + 39], [440, CX, 49, AZ - 35, AZ + 37]], 2), NAVY, 'chest', { step: 1.4, rough: 0.7 });
pair(band(jacket, 2, (x, y, z) => Math.max(Math.abs(x - (CX + 26)) - 5, 296 - y, y - 426, AZ - 10 - z), 2), NAVY, () => 'chest', { step: 1.3, rough: 0.65 });

// Asymmetrical flowing white half-cape draped from left shoulder (weighted to `back` bone!)
const cape = loft([
  [284, CX + 36, 22, AZ - 36, AZ - 24],
  [320, CX + 52, 26, AZ - 46, AZ - 32],
  [372, CX + 68, 30, AZ - 58, AZ - 44],
  [428, CX + 82, 34, AZ - 70, AZ - 56],
  [468, CX + 90, 32, AZ - 78, AZ - 66],
], 4);
add(cape, WHITE, 'back', { step: 1.65, rough: 0.72, err: 0.36 });

// ---------------------------------------------------------------- arms, navy shoulders & hands
const sleeve = loft([
  [298, CX + 56, 15, AZ - 24, AZ + 16], [316, CX + 64, 20, AZ - 28, AZ + 18],
  [352, CX + 72, 20, AZ - 28, AZ + 18], [390, CX + 76, 20, AZ - 26, AZ + 18], [428, CX + 78, 16, AZ - 22, AZ + 16],
], 5);
pair(sleeve, WHITE, armW, { step: 1.6, rough: 0.65 });
pair(tilt(rbox([CX + 58, 308, AZ - 6], [19, 14, 24], 5), CX + 58, 308, 0.25), NAVY, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.2, rough: 0.5, errLo: 1.2 });
pair(loft([[420, CX + 78, 18.5, AZ - 24, AZ + 18], [438, CX + 78, 16.5, AZ - 22, AZ + 16]], 3), NAVY, (s) => `fore${s}`, { step: 1.35, rough: 0.7 });
addHands(B, CX + 78, 436, AZ - 4, LEATHER, SKIN, true);

// ---------------------------------------------------------------- legs & white/navy boots
const leg = loft([
  [468, CX + 25, 25, AZ - 28, AZ + 22], [512, CX + 30, 25, AZ - 28, AZ + 22],
  [556, CX + 34, 24, AZ - 26, AZ + 20], [608, CX + 36, 22, AZ - 26, AZ + 18],
], 6);
const seat = loft([[440, CX, 45, AZ - 28, AZ + 28], [476, CX, 49, AZ - 30, AZ + 28], [496, CX, 38, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.8, rough: 0.85 });
pair(rbox([CX + 34, 553, AZ + 22], [14, 18, 7], 5), NAVY, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.5, errLo: 1.1 });
addBoots(B, CX + 36, AZ - 6, 610, SOLE, WHITE, NAVY, '#cfd5e0', GLOW);

// ---------------------------------------------------------------- weapon: Sidlak Light Rifle (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1110, 486, 0.76, false);
const gun: [Solid, string, Partial<Part>?][] = [
  // Long white-and-navy precision receiver + barrel pointing +z
  [W.plate([[1048, 456], [1185, 444], [1258, 446], [1258, 470], [1185, 472], [1110, 474], [1048, 482]], 8.5, 2.2), WHITE, { rough: 0.45 }],
  [W.barrel(1160, 1265, 456, 8), NAVY, { rough: 0.4, metal: 0.35 }],
  [W.barrel(1182, 1260, 456, 5), GLOW, { glow: 0.95, rough: 0.15 }],
  // Glowing blue crystal prism tip
  [cap([CX, W.gy(456), W.gz(1262)], [CX, W.gy(456), W.gz(1296)], 10, 1.5), GLOW, { glow: 1, rough: 0.15 }],
  // Scope on top
  [W.barrel(1126, 1192, 428, 7.5), NAVY, { rough: 0.35, metal: 0.45 }],
  [W.barrel(1186, 1196, 428, 8.5), GLOW, { glow: 0.9, rough: 0.15 }],
  // Grip & magazine
  [W.plate([[1100, 468], [1120, 468], [1114, 502], [1096, 500]], 6.5, 1.8), NAVY, { rough: 0.7 }],
  [W.plate([[1144, 470], [1166, 470], [1162, 496], [1142, 496]], 6, 1.5), NAVY, { rough: 0.6 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'ced-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
