import { band, blend, both, cap, cut, discX, ell, inflate, lerp, loft, mirror, rbox, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Sculpt } from './mesh.ts';
import { addBoots, addHands, addHead, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 202, BACK = 915, AZ = 681, SOLE = 705, SCALE = 0.00508;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa06d', HAIR = '#33251c', HAIR2 = '#473428';
const GREEN = '#1e7844', GLOW = '#4ade80', CREAM = '#efede7', PANTS = '#2c2e32', DARK = '#23252a', NAVY = '#28457a';

const armW = B.armW(306, 384);
const legW = B.legW(490, 555);
const pantsW = B.pantsW(490, 555);

// ---------------------------------------------------------------- head, hair & green sonic headphones
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 262, neckBotY: 300,
  skin: SKIN, irisDark: '#261710', irisMid: '#593622', irisLight: '#8e6042', browColor: '#291c15',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 176 + (u / 24) * 5 : lerp(181, 208, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(240, 208, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [136, CX, 18, AZ - 24, AZ + 34], [148, CX, 35, AZ - 38, AZ + 50], [166, CX, 44, AZ - 46, AZ + 55],
  [188, CX, 46, AZ - 48, AZ + 55], [210, CX, 44, AZ - 46, AZ + 52], [232, CX, 38, AZ - 38, AZ + 42],
  [248, CX, 28, AZ - 28, AZ + 28],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 188, AZ]);
const lk = lock(0.52, 1);
const locksA: Solid[] = [
  lk([CX + 6, 166, AZ + 44, 10], [CX - 16, 150, AZ + 34, 20], [CX - 34, 142, AZ + 16, 15], [CX - 42, 136, AZ + 4, 0]),
  lk([CX + 12, 168, AZ + 44, 10], [CX + 28, 158, AZ + 30, 16], [CX + 38, 154, AZ + 14, 11], [CX + 46, 152, AZ, 0]),
  lk([CX, 158, AZ + 18, 12], [CX - 4, 146, AZ - 10, 19], [CX - 6, 148, AZ - 34, 13], [CX - 8, 154, AZ - 50, 0]),
];
const locksB: Solid[] = [
  lk([CX + 4, 164, AZ + 40, 10], [CX, 146, AZ + 22, 20], [CX - 4, 134, AZ + 2, 15], [CX - 8, 126, AZ - 14, 0]),
  lk([CX - 12, 172, AZ + 44, 10], [CX - 30, 170, AZ + 24, 16], [CX - 44, 176, AZ + 8, 10], [CX - 50, 184, AZ - 6, 0]),
  lk([CX + 8, 170, AZ + 50, 9], [CX + 20, 178, AZ + 54, 12], [CX + 26, 190, AZ + 52, 8], [CX + 24, 202, AZ + 48, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? locksA : locksB).push(drape((k / 7 - 0.5) * 3.1, 152, 198, 13, 1));
add(inflate(mane, -1), '#281c15', 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.2, rough: 0.52 });
add(union(...locksB), HAIR2, 'head', { step: 1.2, rough: 0.48 });

// Over-ear green sonic headphones
const cup = (x: number) => [x, 218, AZ - 4] as V3;
pair(discX(cup(CX + 44), 19, 6.5, 3), DARK, () => 'head', { step: 1.35, rough: 0.45 });
pair(discX(cup(CX + 50), 17, 4, 2.5), GREEN, () => 'head', { step: 1.2, rough: 0.4 });
pair(cut(discX(cup(CX + 52.5), 13.5, 2.5, 0.8), discX(cup(CX + 54), 10, 9, 0.5)), GLOW, () => 'head', { step: 0.9, glow: 0.95, errLo: 1 });
// Headband arch
add(strand([[CX - 48, 206, AZ - 4, 5], [CX - 44, 166, AZ - 4, 5.5], [CX, 144, AZ - 4, 6], [CX + 44, 166, AZ - 4, 5.5], [CX + 48, 206, AZ - 4, 5]], 5), GREEN, 'head', { step: 1.4, rough: 0.45 });

// ---------------------------------------------------------------- torso (green varsity jacket over cream hoodie + broadcast ring back decal + press ID)
const idArt: Decal = {
  view: 'front', rect: [CX - 22, 310, CX + 22, 412], scale: 5,
  svg: `<path d="M${CX - 12} 314 L${CX} 364 L${CX + 12} 314" fill="none" stroke="${NAVY}" stroke-width="2.4"/>
    <rect x="${CX - 10}" y="366" width="20" height="28" rx="3" fill="#ffffff" stroke="${NAVY}" stroke-width="2"/>
    <rect x="${CX - 6}" y="372" width="12" height="8" rx="1" fill="#93c5fd"/>
    <line x1="${CX - 6}" y1="385" x2="${CX + 6}" y2="385" stroke="#64748b" stroke-width="2"/>`,
};
const inner = loft([[290, CX, 28, AZ - 24, AZ + 26], [322, CX, 46, AZ - 30, AZ + 34], [386, CX, 48, AZ - 32, AZ + 36], [450, CX, 46, AZ - 30, AZ + 34]], 4);
add(inner, CREAM, 'chest', { step: 1.7, rough: 0.78, decals: [idArt] });

const backRing: Decal = {
  view: 'back', rect: [BACK - 50, 326, BACK + 50, 424], glow: true, scale: 4,
  svg: `<g fill="none" stroke="${GLOW}" stroke-width="4.2" stroke-linecap="round">
    <circle cx="${BACK}" cy="375" r="7" fill="${GLOW}"/>
    <path d="M${BACK - 16} 361 A20 20 0 0 0 ${BACK - 16} 389 M${BACK + 16} 361 A20 20 0 0 1 ${BACK + 16} 389"/>
    <path d="M${BACK - 26} 352 A32 32 0 0 0 ${BACK - 26} 398 M${BACK + 26} 352 A32 32 0 0 1 ${BACK + 26} 398"/>
    <path d="M${BACK - 36} 343 A44 44 0 0 0 ${BACK - 36} 407 M${BACK + 36} 343 A44 44 0 0 1 ${BACK + 36} 407"/>
  </g>`,
};
const jacket = loft([
  [288, CX, 32, AZ - 32, AZ + 26], [306, CX, 56, AZ - 38, AZ + 36], [352, CX, 58, AZ - 40, AZ + 40],
  [408, CX, 60, AZ - 42, AZ + 44], [444, CX, 56, AZ - 38, AZ + 40],
], 5);
const open: F = (x, y, z) => Math.max(x0(x) - lerp(22, 18, smooth(292, 336, y)), AZ + 8 - z);
add(cut(cut(jacket, { f: open }, 2), inflate(jacket, -5), 1), GREEN, 'chest', { step: 1.7, rough: 0.58, err: 0.34, decals: [backRing] });
add(cut(loft([[434, CX, 58, AZ - 39, AZ + 41], [450, CX, 55, AZ - 37, AZ + 39]], 2), { f: open }, 1), CREAM, 'chest', { step: 1.4, rough: 0.78 });
// Draped cream hood on upper back
add(blend(5, ell([CX, 294, AZ - 36], [36, 22, 22]), rbox([CX, 314, AZ - 44], [30, 14, 14], 6)), CREAM, 'chest', { step: 1.6, rough: 0.75 });
// Slanted white pockets
for (const s of [-1, 1]) add(tilt(rbox([CX + s * 42, 404, AZ + 36], [3, 14, 10], 1.5), CX + s * 42, 404, s * -0.45), CREAM, 'chest', { step: 1.1, rough: 0.7 });

// ---------------------------------------------------------------- arms, cuffs & bare hands
const sleeve = loft([
  [300, CX + 58, 15, AZ - 24, AZ + 16], [318, CX + 68, 20, AZ - 28, AZ + 18],
  [358, CX + 78, 21, AZ - 28, AZ + 18], [400, CX + 84, 21, AZ - 26, AZ + 18], [434, CX + 86, 17, AZ - 22, AZ + 16],
], 5);
pair(sleeve, CREAM, armW, { step: 1.6, rough: 0.68 });
pair(loft([[424, CX + 86, 19.5, AZ - 24, AZ + 18], [442, CX + 86, 17, AZ - 22, AZ + 16]], 3), GREEN, (s) => `fore${s}`, { step: 1.35, rough: 0.7 });
addHands(B, CX + 86, 440, AZ - 4, SKIN, SKIN, false);

// ---------------------------------------------------------------- legs & green-glow sneakers
const leg = loft([
  [474, CX + 27, 26, AZ - 28, AZ + 22], [518, CX + 32, 26, AZ - 28, AZ + 22],
  [560, CX + 36, 25, AZ - 26, AZ + 20], [610, CX + 38, 22, AZ - 26, AZ + 18],
], 6);
const seat = loft([[446, CX, 46, AZ - 28, AZ + 28], [482, CX, 50, AZ - 30, AZ + 28], [502, CX, 38, AZ - 26, AZ + 20]], 6);
const pants = blend(8, seat, leg, mirror(leg, CX));
add(pants, PANTS, pantsW, { step: 1.8, rough: 0.88 });
pair(band(pants, 2, (x, y) => Math.max(Math.abs(y - 516) - 6, CX + 4 - x)), GREEN, legW, { step: 1.4, rough: 0.6 });
addBoots(B, CX + 38, AZ - 6, 612, SOLE, CREAM, GREEN, '#d8dce3', GLOW);

// ---------------------------------------------------------------- weapon: Sonic Megaphone Amplifier Blaster (gunR, two-handed)
const W = makeWeaponHelper(CX, SOLE, AZ, 1252, 482, 0.82, true);
const gun: [Solid, string, Partial<Part>?][] = [
  // Megaphone horn cone pointing forward (+z)
  [cap([CX, W.gy(432), W.gz(1216)], [CX, W.gy(432), W.gz(1132)], 18, 34), CREAM, { rough: 0.45 }],
  [cap([CX, W.gy(432), W.gz(1138)], [CX, W.gy(432), W.gz(1126)], 35, 36), GREEN, { rough: 0.4 }],
  [cap([CX, W.gy(432), W.gz(1134)], [CX, W.gy(432), W.gz(1124)], 28, 28), GLOW, { glow: 0.95, rough: 0.15 }],
  // Rear amplifier body + side speaker disc
  [W.plate([[1208, 404], [1278, 404], [1278, 458], [1208, 458]], 16, 3), GREEN, { rough: 0.45 }],
  [discX([CX, W.gy(430), W.gz(1242)], 16, 18, 2), DARK, { rough: 0.35, metal: 0.35 }],
  [discX([CX, W.gy(430), W.gz(1242)], 10, 19, 1), GLOW, { glow: 0.85 }],
  // Top handle & grip
  [W.plate([[1212, 384], [1268, 384], [1268, 398], [1212, 398]], 6, 2), DARK, { rough: 0.6 }],
  [W.plate([[1240, 456], [1262, 456], [1266, 500], [1244, 502]], 7, 2), DARK, { rough: 0.7 }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.25, rough: 0.45, err: 0.32, ...o });

export default { name: 'cass-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
