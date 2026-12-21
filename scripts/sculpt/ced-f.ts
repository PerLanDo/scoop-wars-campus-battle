import { band, blend, cap, ell, leaf, loft, mirror, rbox, smooth, tilt, union, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 174, BACK = 882, AZ = 657, SOLE = 701, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair } = B;

const SKIN = '#dfa16e', HAIR = '#3a2a20', HAIR2 = '#523c2e';
const WHITE = '#f2f4f8', NAVY = '#1c335e', PANTS = '#243048', GOLD = '#d4af37', GLOW = '#4be3ff', LEATHER = '#5a4332';

const armW = B.armW(304, 376);
const legW = B.legW(482, 553);
const pantsW = B.pantsW(482, 553);

// ---------------------------------------------------------------- head, swept bangs & high ponytail w/ blue hair tie
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 272, neckBotY: 306, female: true,
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042', browColor: '#2d2018',
});

const mane = loft([
  [154, CX, 20, AZ - 24, AZ + 32], [168, CX, 38, AZ - 40, AZ + 48], [188, CX, 43, AZ - 44, AZ + 50],
  [214, CX, 42, AZ - 44, AZ + 46], [242, CX, 36, AZ - 38, AZ + 34], [262, CX, 28, AZ - 30, AZ + 20],
], 5);
add(mane, HAIR, 'head', { step: 1.5, rough: 0.62 });

// Side-swept bangs framing face
const core: V3 = [CX, 194, AZ];
add(union(
  leaf([[CX + 4, 168, AZ + 46, 10], [CX - 22, 182, AZ + 48, 16], [CX - 38, 206, AZ + 44, 12], [CX - 46, 236, AZ + 34, 0]], core, 0.5, 8, 1),
  leaf([[CX - 4, 168, AZ + 46, 10], [CX + 22, 184, AZ + 48, 15], [CX + 38, 208, AZ + 44, 11], [CX + 44, 234, AZ + 34, 0]], core, 0.5, 8, 1),
), HAIR2, 'head', { step: 1.2, rough: 0.5 });

// Blue hair tie & flowing high ponytail
add(cap([CX, 166, AZ - 40], [CX, 162, AZ - 52], 14, 14), GLOW, 'head', { step: 1.1, glow: 0.65, rough: 0.35 });
const tailWeight = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(256, 330, y) * 0.45];
add(union(
  leaf([[CX, 162, AZ - 48, 14], [CX - 14, 174, AZ - 76, 24], [CX - 28, 224, AZ - 88, 22], [CX - 36, 282, AZ - 82, 14], [CX - 34, 326, AZ - 74, 0]], [CX, 230, AZ - 40], 0.55, 9, 1),
  leaf([[CX, 164, AZ - 50, 12], [CX + 10, 192, AZ - 78, 18], [CX - 2, 246, AZ - 88, 16], [CX - 14, 304, AZ - 80, 0]], [CX, 230, AZ - 40], 0.55, 9, 1),
), HAIR, tailWeight, { step: 1.35, rough: 0.52 });

// ---------------------------------------------------------------- torso (white scholar jacket + Sidlak starlight crest + asymmetrical half-cape)
const starSvg = (x: number, y: number, s: number) => `
  <polygon points="${x},${y - 30 * s} ${x + 8 * s},${y - 8 * s} ${x + 26 * s},${y} ${x + 8 * s},${y + 8 * s} ${x},${y + 30 * s} ${x - 8 * s},${y + 8 * s} ${x - 26 * s},${y} ${x - 8 * s},${y - 8 * s}" fill="${GOLD}" stroke="#1b3460" stroke-width="2"/>
  <polygon points="${x},${y - 22 * s} ${x + 5 * s},${y - 5 * s} ${x + 18 * s},${y} ${x + 5 * s},${y + 5 * s} ${x},${y + 22 * s} ${x - 5 * s},${y + 5 * s} ${x - 18 * s},${y} ${x - 5 * s},${y - 5 * s}" fill="${GLOW}"/>
  <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 20 * s}" stroke="#1b3460" stroke-width="2.2"/>`;

const chestStar: Decal = { view: 'front', rect: [CX - 34, 316, CX + 34, 390], glow: true, scale: 5, svg: starSvg(CX, 352, 0.95) };
const backStar: Decal = { view: 'back', rect: [BACK - 34, 316, BACK + 34, 390], glow: true, scale: 5, svg: starSvg(BACK, 352, 0.9) };

const jacket = loft([
  [288, CX, 27, AZ - 26, AZ + 24], [306, CX, 47, AZ - 34, AZ + 32], [350, CX, 48, AZ - 36, AZ + 36],
  [398, CX, 46, AZ - 36, AZ + 36], [434, CX, 48, AZ - 35, AZ + 36],
], 5);
add(jacket, WHITE, 'chest', { step: 1.65, rough: 0.62, err: 0.34, decals: [chestStar, backStar] });
add(loft([[276, CX, 35, AZ - 28, AZ + 28], [298, CX, 32, AZ - 28, AZ + 26]], 2), NAVY, 'chest', { step: 1.4, rough: 0.65 });
add(loft([[424, CX, 50, AZ - 36, AZ + 37], [440, CX, 47, AZ - 34, AZ + 35]], 2), NAVY, 'chest', { step: 1.4, rough: 0.7 });
pair(band(jacket, 2, (x, y, z) => Math.max(Math.abs(x - (CX + 24)) - 4.5, 298 - y, y - 426, AZ - 10 - z), 2), NAVY, () => 'chest', { step: 1.3, rough: 0.65 });

// Asymmetrical flowing white half-cape draped from left shoulder (weighted to `back` bone!)
const cape = loft([
  [288, CX + 34, 21, AZ - 36, AZ - 24],
  [324, CX + 48, 25, AZ - 46, AZ - 32],
  [374, CX + 64, 29, AZ - 58, AZ - 44],
  [428, CX + 76, 32, AZ - 70, AZ - 56],
  [468, CX + 84, 30, AZ - 78, AZ - 66],
], 4);
add(cape, WHITE, 'back', { step: 1.65, rough: 0.72, err: 0.36 });

// ---------------------------------------------------------------- arms, navy shoulders & hands
const sleeve = loft([
  [302, CX + 50, 14, AZ - 22, AZ + 15], [320, CX + 58, 18.5, AZ - 26, AZ + 17],
  [354, CX + 66, 18.5, AZ - 26, AZ + 17], [392, CX + 72, 18.5, AZ - 24, AZ + 17], [428, CX + 74, 15, AZ - 20, AZ + 15],
], 5);
pair(sleeve, WHITE, armW, { step: 1.6, rough: 0.65 });
pair(tilt(rbox([CX + 52, 310, AZ - 6], [18, 13, 23], 4.5), CX + 52, 310, 0.25), NAVY, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.2, rough: 0.5, errLo: 1.2 });
pair(loft([[420, CX + 74, 17, AZ - 22, AZ + 17], [438, CX + 74, 15.5, AZ - 20, AZ + 15]], 3), NAVY, (s) => `fore${s}`, { step: 1.35, rough: 0.7 });
addHands(B, CX + 74, 436, AZ - 4, LEATHER, SKIN, true);

// ---------------------------------------------------------------- legs & white/navy boots
const leg = loft([
  [468, CX + 24, 24, AZ - 28, AZ + 22], [512, CX + 28, 24, AZ - 28, AZ + 22],
  [556, CX + 32, 23, AZ - 26, AZ + 20], [608, CX + 34, 20, AZ - 24, AZ + 18],
], 6);
const seat = loft([[440, CX, 43, AZ - 28, AZ + 28], [476, CX, 47, AZ - 30, AZ + 28], [496, CX, 36, AZ - 26, AZ + 20]], 6);
add(blend(8, seat, leg, mirror(leg, CX)), PANTS, pantsW, { step: 1.8, rough: 0.85 });
pair(rbox([CX + 32, 553, AZ + 21], [13.5, 17, 7], 5), NAVY, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.15, rough: 0.5, errLo: 1.1 });
addBoots(B, CX + 34, AZ - 6, 610, SOLE, WHITE, NAVY, '#cfd5e0', GLOW);

// ---------------------------------------------------------------- weapon: Sidlak Light Rifle (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1110, 486, 0.76, false);
const gun: [Solid, string, Partial<Part>?][] = [
  [W.plate([[1048, 456], [1185, 444], [1258, 446], [1258, 470], [1185, 472], [1110, 474], [1048, 482]], 8.5, 2.2), WHITE, { rough: 0.45 }],
  [W.barrel(1160, 1265, 456, 8), NAVY, { rough: 0.4, metal: 0.35 }],
  [W.barrel(1182, 1260, 456, 5), GLOW, { glow: 0.95, rough: 0.15 }],
  [cap([CX, W.gy(456), W.gz(1262)], [CX, W.gy(456), W.gz(1296)], 10, 1.5), GLOW, { glow: 1, rough: 0.15 }],
  [W.barrel(1126, 1192, 428, 7.5), NAVY, { rough: 0.35, metal: 0.45 }],
  [W.barrel(1186, 1196, 428, 8.5), GLOW, { glow: 0.9, rough: 0.15 }],
  [W.plate([[1100, 468], [1120, 468], [1114, 502], [1096, 500]], 6.5, 1.8), NAVY, { rough: 0.7 }],
  [W.plate([[1144, 470], [1166, 470], [1162, 496], [1142, 496]], 6, 1.5), NAVY, { rough: 0.6 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'ced-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
