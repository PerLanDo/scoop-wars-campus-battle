import { band, blend, cap, cut, discX, ell, leaf, lerp, loft, mirror, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeWeaponHelper } from './parts.ts';

const CX = 201, BACK = 874, AZ = 655, SOLE = 701, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#33251c', HAIR2 = '#4d382b';
const GREEN = '#1e7844', GLOW = '#4ade80', CREAM = '#efede7', PANTS = '#2c2e32', DARK = '#23252a', NAVY = '#28457a';

const armW = B.armW(306, 382);
const legW = B.legW(488, 553);
const pantsW = B.pantsW(488, 553);

// ---------------------------------------------------------------- head, twin space buns, braided pigtails & green headphones
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 262, neckBotY: 298, female: true,
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042', browColor: '#291c15',
});

const mane = loft([
  [144, CX, 20, AZ - 24, AZ + 32], [158, CX, 38, AZ - 40, AZ + 48], [178, CX, 43, AZ - 44, AZ + 50],
  [204, CX, 42, AZ - 44, AZ + 46], [232, CX, 36, AZ - 38, AZ + 34], [252, CX, 28, AZ - 30, AZ + 20],
], 5);
add(mane, HAIR, 'head', { step: 1.5, rough: 0.62 });

// Swept bangs framing face
const core: V3 = [CX, 184, AZ];
add(union(
  leaf([[CX + 4, 158, AZ + 46, 10], [CX - 22, 172, AZ + 48, 16], [CX - 38, 196, AZ + 44, 12], [CX - 46, 224, AZ + 34, 0]], core, 0.5, 8, 1),
  leaf([[CX - 4, 158, AZ + 46, 10], [CX + 22, 174, AZ + 48, 15], [CX + 38, 198, AZ + 44, 11], [CX + 44, 224, AZ + 34, 0]], core, 0.5, 8, 1),
), HAIR2, 'head', { step: 1.2, rough: 0.5 });

// Twin high space buns + green hair ties + two long braided pigtails
pair(ell([CX + 36, 146, AZ - 16], [20, 19, 18]), HAIR, () => 'head', { step: 1.35, rough: 0.55 });
pair(cap([CX + 38, 158, AZ - 18], [CX + 40, 166, AZ - 22], 12, 12), GREEN, () => 'head', { step: 1.15, rough: 0.45 });
const braidW = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(256, 336, y) * 0.45];
pair(union(
  ell([CX + 48, 188, AZ - 28], [10.5, 13, 10.5]),
  ell([CX + 52, 212, AZ - 32], [10, 13, 10]),
  ell([CX + 54, 236, AZ - 34], [9.5, 13, 9.5]),
  ell([CX + 55, 260, AZ - 36], [9, 13, 9]),
  ell([CX + 54, 284, AZ - 36], [8.5, 12.5, 8.5]),
  ell([CX + 52, 306, AZ - 34], [7.5, 11, 7.5]),
  cap([CX + 52, 314, AZ - 34], [CX + 50, 336, AZ - 30], 7, 1.5),
), HAIR2, () => braidW, { step: 1.3, rough: 0.55 });
pair(cap([CX + 52, 310, AZ - 34], [CX + 52, 316, AZ - 34], 8, 8), GLOW, () => braidW, { step: 1.1, glow: 0.8 });

// Over-ear green sonic headphones
const cup = (x: number) => [x, 214, AZ - 4] as V3;
pair(discX(cup(CX + 44), 18, 6, 3), DARK, () => 'head', { step: 1.35, rough: 0.45 });
pair(discX(cup(CX + 50), 16, 4, 2.5), GREEN, () => 'head', { step: 1.2, rough: 0.4 });
pair(cut(discX(cup(CX + 52.5), 12.5, 2.5, 0.8), discX(cup(CX + 54), 9.5, 9, 0.5)), GLOW, () => 'head', { step: 0.9, glow: 0.95, errLo: 1 });
add(strand([[CX - 48, 202, AZ - 4, 4.8], [CX - 44, 166, AZ - 4, 5.2], [CX, 144, AZ - 4, 5.6], [CX + 44, 166, AZ - 4, 5.2], [CX + 48, 202, AZ - 4, 4.8]], 5), GREEN, 'head', { step: 1.4, rough: 0.45 });

// ---------------------------------------------------------------- torso (green varsity jacket over cream hoodie + broadcast ring back decal + press ID)
const idArt: Decal = {
  view: 'front', rect: [CX - 22, 310, CX + 22, 412], scale: 5,
  svg: `<path d="M${CX - 12} 314 L${CX} 364 L${CX + 12} 314" fill="none" stroke="${NAVY}" stroke-width="2.4"/>
    <rect x="${CX - 10}" y="366" width="20" height="28" rx="3" fill="#ffffff" stroke="${NAVY}" stroke-width="2"/>
    <rect x="${CX - 6}" y="372" width="12" height="8" rx="1" fill="#93c5fd"/>
    <line x1="${CX - 6}" y1="385" x2="${CX + 6}" y2="385" stroke="#64748b" stroke-width="2"/>`,
};
const inner = loft([[290, CX, 25, AZ - 22, AZ + 24], [322, CX, 42, AZ - 28, AZ + 32], [384, CX, 43, AZ - 30, AZ + 34], [446, CX, 43, AZ - 28, AZ + 32]], 4);
add(inner, CREAM, 'chest', { step: 1.7, rough: 0.78, decals: [idArt] });

const backRing: Decal = {
  view: 'back', rect: [BACK - 48, 326, BACK + 48, 424], glow: true, scale: 4,
  svg: `<g fill="none" stroke="${GLOW}" stroke-width="4.2" stroke-linecap="round">
    <circle cx="${BACK}" cy="375" r="7" fill="${GLOW}"/>
    <path d="M${BACK - 16} 361 A20 20 0 0 0 ${BACK - 16} 389 M${BACK + 16} 361 A20 20 0 0 1 ${BACK + 16} 389"/>
    <path d="M${BACK - 26} 352 A32 32 0 0 0 ${BACK - 26} 398 M${BACK + 26} 352 A32 32 0 0 1 ${BACK + 26} 398"/>
    <path d="M${BACK - 36} 343 A44 44 0 0 0 ${BACK - 36} 407 M${BACK + 36} 343 A44 44 0 0 1 ${BACK + 36} 407"/>
  </g>`,
};
const jacket = loft([
  [288, CX, 29, AZ - 30, AZ + 24], [306, CX, 50, AZ - 36, AZ + 34], [352, CX, 52, AZ - 38, AZ + 38],
  [406, CX, 54, AZ - 38, AZ + 40], [440, CX, 51, AZ - 36, AZ + 38],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(20, 17, smooth(292, 336, y)), AZ + 8 - z);
add(cut(cut(jacket, { f: open }, 2), ell([CX, 360, AZ], [40, 62, 24]), 1), GREEN, 'chest', { step: 1.7, rough: 0.58, err: 0.34, decals: [backRing] });
add(cut(loft([[430, CX, 53, AZ - 37, AZ + 39], [446, CX, 50, AZ - 35, AZ + 37]], 2), { f: open }, 1), CREAM, 'chest', { step: 1.4, rough: 0.78 });
add(blend(5, ell([CX, 294, AZ - 34], [34, 21, 20]), rbox([CX, 314, AZ - 42], [28, 14, 14], 6)), CREAM, 'chest', { step: 1.6, rough: 0.75 });
for (const s of [-1, 1]) add(tilt(rbox([CX + s * 38, 402, AZ + 34], [3, 13, 10], 1.5), CX + s * 38, 402, s * -0.45), CREAM, 'chest', { step: 1.1, rough: 0.7 });

// ---------------------------------------------------------------- arms, cuffs & bare hands
const sleeve = loft([
  [302, CX + 52, 14, AZ - 22, AZ + 15], [320, CX + 62, 18.5, AZ - 26, AZ + 17],
  [358, CX + 72, 19.5, AZ - 26, AZ + 17], [398, CX + 78, 19.5, AZ - 24, AZ + 17], [434, CX + 80, 16, AZ - 20, AZ + 15],
], 5);
pair(sleeve, CREAM, armW, { step: 1.6, rough: 0.68 });
pair(loft([[424, CX + 80, 18, AZ - 22, AZ + 17], [442, CX + 80, 16, AZ - 20, AZ + 15]], 3), GREEN, (s) => `fore${s}`, { step: 1.35, rough: 0.7 });
addHands(B, CX + 80, 440, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- legs & green-glow sneakers
const leg = loft([
  [470, CX + 25, 24, AZ - 28, AZ + 22], [514, CX + 29, 24, AZ - 28, AZ + 22],
  [558, CX + 33, 23, AZ - 26, AZ + 20], [608, CX + 35, 20, AZ - 24, AZ + 18],
], 6);
const seat = loft([[444, CX, 44, AZ - 28, AZ + 28], [480, CX, 48, AZ - 30, AZ + 28], [500, CX, 36, AZ - 26, AZ + 20]], 6);
const pants = blend(8, seat, leg, mirror(leg, CX));
add(pants, PANTS, pantsW, { step: 1.8, rough: 0.88 });
pair(band(pants, 2, (x, y) => Math.max(Math.abs(y - 516) - 6, CX + 4 - x)), GREEN, legW, { step: 1.4, rough: 0.6 });
addBoots(B, CX + 35, AZ - 6, 610, SOLE, CREAM, GREEN, '#d8dce3', GLOW);

// ---------------------------------------------------------------- weapon: Sonic Megaphone Amplifier Blaster (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1252, 482, 0.82, true);
const gun: [Solid, string, Partial<Part>?][] = [
  [cap([CX, W.gy(432), W.gz(1216)], [CX, W.gy(432), W.gz(1132)], 18, 34), CREAM, { rough: 0.45 }],
  [cap([CX, W.gy(432), W.gz(1138)], [CX, W.gy(432), W.gz(1126)], 35, 36), GREEN, { rough: 0.4 }],
  [cap([CX, W.gy(432), W.gz(1134)], [CX, W.gy(432), W.gz(1124)], 28, 28), GLOW, { glow: 0.95, rough: 0.15 }],
  [W.plate([[1208, 404], [1278, 404], [1278, 458], [1208, 458]], 16, 3), GREEN, { rough: 0.45 }],
  [discX([CX, W.gy(430), W.gz(1242)], 16, 18, 2), DARK, { rough: 0.35, metal: 0.35 }],
  [discX([CX, W.gy(430), W.gz(1242)], 10, 19, 1), GLOW, { glow: 0.85 }],
  [W.plate([[1212, 384], [1268, 384], [1268, 398], [1212, 398]], 6, 2), DARK, { rough: 0.6 }],
  [W.plate([[1240, 456], [1262, 456], [1266, 500], [1244, 502]], 7, 2), DARK, { rough: 0.7 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'cass-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
