import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, rbox, skin, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addCurvedPauldron, addHands, addHead, addHollowCollar, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 174, BACK = 882, AZ = 657, SOLE = 701, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#3c291f', HAIR2 = '#553c2e', HAIR_DK = '#2b1d16';
const WHITE = '#f1f4f9', WHITE_SH = '#d6deec';
const NAVY = '#1c335e', NAVY_DK = '#11203d', NAVY_LT = '#2c4f8a', PANTS = '#243048';
const GOLD = '#d4af37', GOLD_DK = '#a68222', CYAN = '#24d8ff', CYAN_LT = '#b2f6ff';
const LEATHER = '#5d412d', LEATHER_DK = '#412c1e', STEEL = '#8f9eb2', GUN_DK = '#243147';

const armW = B.armW(306, 378);
const legW = B.legW(474, 550);
const pantsW = B.pantsW(474, 550);

// ---------------------------------------------------------------- head (warm closed smile), layered sweeping bangs & thick wavy high brown ponytail
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 272, neckBotY: 304, female: true, headH: 94, eyeY: 229, smile: 'closed',
  skin: SKIN, irisDark: '#26140c', irisMid: '#5a321a', irisLight: '#945e38', browColor: '#2d1e16',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 22 ? 196 + (u / 22) * 5 : lerp(201, 224, smooth(22, 36, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(258, 224, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [162, CX, 22, AZ - 28, AZ + 40], [176, CX, 39, AZ - 42, AZ + 56], [198, CX, 45, AZ - 46, AZ + 58],
  [224, CX, 44, AZ - 46, AZ + 54], [248, CX, 37, AZ - 38, AZ + 38], [266, CX, 28, AZ - 30, AZ + 22],
], 5), { f: hairline }, 4);
const { drape } = makeHairHelpers(CX, AZ, mane, [CX, 212, AZ]);
add(mane, HAIR_DK, 'head', { step: 1.5, rough: 0.72 });

// Layered sweeping bangs & smooth crown strands gathered up toward the ponytail
const core: V3 = [CX, 214, AZ];
const lk = (...p: [number, number, number, number][]) => leaf(p, core, 0.48, 9, 1);
const bangsA: Solid[] = [
  // Main graceful side-swept bang sweeping across forehead to viewer's left (-x)
  lk([CX + 12, 186, AZ + 42, 11], [CX - 14, 198, AZ + 50, 17], [CX - 34, 218, AZ + 46, 13], [CX - 46, 248, AZ + 34, 0]),
  // Right temple sweeping lock
  lk([CX + 10, 186, AZ + 42, 10], [CX + 28, 200, AZ + 48, 15], [CX + 42, 224, AZ + 42, 11], [CX + 46, 254, AZ + 32, 0]),
  // Left cheek-framing wisp
  lk([CX - 18, 206, AZ + 38, 8.5], [CX - 42, 236, AZ + 30, 11.5], [CX - 46, 268, AZ + 22, 7], [CX - 40, 286, AZ + 16, 0]),
  // Right cheek-framing wisp
  lk([CX + 18, 206, AZ + 38, 8.5], [CX + 42, 236, AZ + 30, 11], [CX + 46, 266, AZ + 22, 6.5], [CX + 40, 284, AZ + 16, 0]),
  // Left crown sweep pulled back into ponytail tie
  lk([CX - 8, 188, AZ + 36, 12], [CX - 18, 178, AZ + 8, 17], [CX - 14, 178, AZ - 18, 14], [CX - 4, 180, AZ - 36, 0]),
];
const bangsB: Solid[] = [
  // Inner layered forehead wisp sweeping viewer-left
  lk([CX + 10, 188, AZ + 45, 9], [CX - 4, 202, AZ + 52, 12], [CX - 16, 218, AZ + 51, 8], [CX - 22, 232, AZ + 46, 0]),
  // Soft inner right forehead lock
  lk([CX + 12, 188, AZ + 45, 8.5], [CX + 22, 202, AZ + 50, 11], [CX + 30, 218, AZ + 47, 7.5], [CX + 32, 234, AZ + 42, 0]),
  // Right crown sweep pulled back into ponytail tie
  lk([CX + 10, 188, AZ + 34, 12], [CX + 18, 178, AZ + 6, 17], [CX + 14, 178, AZ - 18, 14], [CX + 4, 180, AZ - 36, 0]),
];
for (let k = 0; k < 8; k++) (k % 2 ? bangsA : bangsB).push(drape((k / 7 - 0.5) * 3.0, 182, 234, 13, 0.8));
add(union(...bangsA), HAIR, 'head', { step: 1.2, rough: 0.5 });
add(union(...bangsB), HAIR2, 'head', { step: 1.2, rough: 0.46 });

// Glowing cyan & gold high ponytail hairband + thick wavy high brown ponytail (8 flowing curved leaf locks, head -> chest)
add(cap([CX, 180, AZ - 28], [CX, 174, AZ - 42], 14.5, 13.5), CYAN, 'head', { step: 1.05, glow: 0.8, rough: 0.25 });
add(cap([CX, 178, AZ - 31], [CX, 176, AZ - 38], 15.8, 15.4), GOLD, 'head', { step: 1.0, rough: 0.3, metal: 0.55 });

const tailW = (_x: number, y: number): [Bone, Bone, number] => ['head', 'chest', smooth(256, 336, y) * 0.45];
const pCore: V3 = [CX - 6, 248, AZ - 36];
const pk = (...p: [number, number, number, number][]) => leaf(p, pCore, 0.54, 9, 1);
const tailA: Solid[] = [
  // Tall arching center crown wave cascading down the back
  pk([CX, 174, AZ - 38, 16], [CX - 4, 164, AZ - 62, 24], [CX - 10, 212, AZ - 88, 24], [CX - 8, 272, AZ - 86, 17], [CX - 14, 326, AZ - 74, 0]),
  // Sweeping side-right wave peeking out behind her right cheek/shoulder in front view!
  pk([CX - 6, 176, AZ - 40, 14], [CX - 28, 182, AZ - 66, 22], [CX - 54, 230, AZ - 68, 21], [CX - 68, 278, AZ - 52, 14], [CX - 78, 306, AZ - 42, 0]),
  // Thick inner-right back cascade
  pk([CX + 4, 174, AZ - 38, 14], [CX + 16, 172, AZ - 66, 21], [CX + 22, 224, AZ - 84, 20], [CX + 18, 282, AZ - 78, 13], [CX + 10, 324, AZ - 68, 0]),
  // Lower outer wavy curl sweeping out viewer-left
  pk([CX - 10, 180, AZ - 44, 12], [CX - 36, 206, AZ - 72, 18], [CX - 58, 256, AZ - 64, 15], [CX - 66, 294, AZ - 50, 9], [CX - 60, 316, AZ - 40, 0]),
];
const tailB: Solid[] = [
  // Highlighted upper arch crest curling over top of ponytail
  pk([CX, 172, AZ - 36, 13], [CX + 6, 162, AZ - 58, 19], [CX + 4, 204, AZ - 90, 20], [CX - 4, 266, AZ - 92, 14], [CX + 4, 318, AZ - 80, 0]),
  // Mid-left wavy curl
  pk([CX - 4, 176, AZ - 42, 13], [CX - 22, 194, AZ - 76, 20], [CX - 36, 246, AZ - 84, 18], [CX - 42, 296, AZ - 74, 11], [CX - 34, 330, AZ - 64, 0]),
  // Mid-right back volume lock
  pk([CX + 6, 176, AZ - 40, 12], [CX + 26, 192, AZ - 68, 18], [CX + 34, 244, AZ - 74, 16], [CX + 28, 292, AZ - 66, 10], [CX + 22, 322, AZ - 56, 0]),
  // Deep under-cascade filling behind the nape
  pk([CX, 180, AZ - 42, 13], [CX - 2, 224, AZ - 74, 20], [CX - 6, 276, AZ - 72, 16], [CX - 2, 318, AZ - 62, 0]),
];
add(union(...tailA), HAIR, tailW, { step: 1.25, rough: 0.5 });
add(union(...tailB), HAIR2, tailW, { step: 1.25, rough: 0.46 });

// ---------------------------------------------------------------- torso (white scholar jacket + navy turtleneck + 3D Sidlak starlight crest + harness)
const starPoly = (cx: number, cy: number, rx: number, ry: number, waist: number): [number, number][] => [
  [cx, cy - ry], [cx + waist, cy - waist * 1.15], [cx + rx, cy], [cx + waist, cy + waist * 1.15],
  [cx, cy + ry], [cx - waist, cy + waist * 1.15], [cx - rx, cy], [cx - waist, cy - waist * 1.15],
];
const starSvg = (x: number, y: number, s: number) => `
  <radialGradient id="sg"><stop offset="0" stop-color="${CYAN}" stop-opacity=".65"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
  <circle cx="${x}" cy="${y}" r="${32 * s}" fill="url(#sg)"/>
  <polygon points="${starPoly(x, y, 26 * s, 35 * s, 8.2 * s).map((p) => p.join(',')).join(' ')}" fill="${GOLD}" stroke="${NAVY_DK}" stroke-width="${2.3 * s}" stroke-linejoin="round"/>
  <polygon points="${starPoly(x, y, 17.5 * s, 24 * s, 5.0 * s).map((p) => p.join(',')).join(' ')}" fill="${CYAN}" stroke="${GOLD_DK}" stroke-width="${1.2 * s}"/>
  <polygon points="${starPoly(x, y, 9.5 * s, 13.5 * s, 2.7 * s).map((p) => p.join(',')).join(' ')}" fill="${CYAN_LT}"/>`;

const backStarSvg = (x: number, y: number, s: number) => `
  <radialGradient id="bsg"><stop offset="0" stop-color="${CYAN}" stop-opacity=".55"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
  <circle cx="${x}" cy="${y}" r="${30 * s}" fill="url(#bsg)"/>
  <polygon points="${starPoly(x, y, 24 * s, 32 * s, 7.2 * s).map((p) => p.join(',')).join(' ')}" fill="${NAVY}" stroke="${GOLD}" stroke-width="${1.8 * s}" stroke-linejoin="round"/>
  <polygon points="${starPoly(x, y, 16 * s, 22 * s, 4.4 * s).map((p) => p.join(',')).join(' ')}" fill="${CYAN}"/>
  <polygon points="${starPoly(x, y, 8.5 * s, 12 * s, 2.3 * s).map((p) => p.join(',')).join(' ')}" fill="${CYAN_LT}"/>`;

const chestStar: Decal = { view: 'front', rect: [CX - 36, 308, CX + 36, 392], glow: true, scale: 5, svg: starSvg(CX, 350, 0.94) };
const backStar: Decal = { view: 'back', rect: [BACK - 34, 304, BACK + 34, 382], glow: true, scale: 5, svg: backStarSvg(BACK, 342, 0.9) };

// Dark-navy inner turtleneck visible at V-neck
const inner = loft([
  [270, CX, 22, AZ - 21, AZ + 23], [294, CX, 27, AZ - 25, AZ + 27],
  [324, CX, 42, AZ - 28, AZ + 31], [382, CX, 41, AZ - 28, AZ + 33], [430, CX, 43, AZ - 28, AZ + 32],
], 4);
add(inner, NAVY_DK, 'chest', { step: 1.7, rough: 0.86 });

// White scholar jacket with cloth bump folds and V-neck opening above the chest star
const folds: F = (x, y, z) => 0.8 * Math.sin(y * 0.22 + Math.sin(x * 0.07 + z * 0.05) * 2) * smooth(316, 410, y);
const coat = loft([
  [288, CX, 28, AZ - 28, AZ + 25], [306, CX, 49, AZ - 36, AZ + 34], [346, CX, 50, AZ - 38, AZ + 38],
  [392, CX, 48, AZ - 37, AZ + 39], [420, CX, 49, AZ - 36, AZ + 38],
], 5);
const vneck: F = (x, y, z) => Math.max(x0(x) - lerp(20, 3, smooth(286, 328, y)), y - 328, AZ + 6 - z);
const shell = bump(cut(coat, { f: vneck }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), WHITE, 'chest', { step: 1.6, rough: 0.56, err: 0.34, decals: [chestStar, backStar] });

// Subtle dark-navy upper-back collar/shoulder yoke trim
add(band(coat, 1.2, (x, y, z) => Math.max(288 - y, y - lerp(318, 306, smooth(0, 44, x0(x))), z - (AZ - 8)), 2), NAVY, 'chest', { step: 1.35, rough: 0.55, errLo: 1.1 });

// 3D Sculpted Glowing Sidlak 4-Point Starlight Crest on chest (tight-bounded raised dark-navy bevel + gold frame + glowing cyan crystal star)
const onCoat = (shape: Solid, out: number, depth = 3): Solid => both(shape, skin(inflate(coat, out), out + depth), 0.8);
const frontStarAt = (rx: number, ry: number, waist: number) => slab(starPoly(CX, 350, rx, ry, waist), 'z', AZ + 20, AZ + 46, 0.9);
add(onCoat(frontStarAt(26.5, 35.5, 9.0), 2.0, 3), NAVY_DK, 'chest', { step: 1.05, rough: 0.45, errLo: 1.1 });
add(onCoat(frontStarAt(23.8, 32.5, 7.8), 3.1, 3), GOLD, 'chest', { step: 1.0, rough: 0.3, metal: 0.55, errLo: 1.0 });
add(onCoat(frontStarAt(15.5, 22, 4.8), 4.2, 2.5), CYAN, 'chest', { step: 0.95, glow: 0.95, rough: 0.14, errLo: 1.0 });
add(onCoat(frontStarAt(8.5, 12.5, 2.5), 5.0, 2), CYAN_LT, 'chest', { step: 0.9, glow: 1.0, rough: 0.1, far: false });

// Subtle raised 3D Back Sidlak Starlight Crest
const backStarAt = (rx: number, ry: number, waist: number) => slab(starPoly(CX, 342, rx, ry, waist), 'z', AZ - 46, AZ - 20, 0.9);
add(onCoat(backStarAt(20, 27, 6.4), 2.0, 2.5), NAVY, 'chest', { step: 1.1, rough: 0.42, errLo: 1.2 });
add(onCoat(backStarAt(13, 18.5, 4.0), 2.9, 2.5), CYAN, 'chest', { step: 1.05, glow: 0.9, rough: 0.15, errLo: 1.2 });

// Hollow white stand-up collar with gold edge trim + V-neck gold piping + center placket seam
addHollowCollar(B, 270, 306, 41, 32, WHITE, WHITE_SH, GOLD);
pair(strand([
  [CX + 19.5, 290, frontZ(coat, CX + 19.5, 290) + 0.8, 1.9],
  [CX + 12, 308, frontZ(coat, CX + 12, 308) + 0.8, 1.8],
  [CX + 4.5, 326, frontZ(coat, CX + 4.5, 326) + 0.8, 1.7],
]), GOLD, () => 'chest', { step: 0.95, rough: 0.32, metal: 0.5, errLo: 1.4 });
add(strand([379, 396, 414, 430].map((y) => [CX, y, frontZ(coat, CX, Math.min(y, 418)) + 0.8, 2.0] as [number, number, number, number])), NAVY, 'chest', { step: 1.0, rough: 0.55, errLo: 1.4 });
add(strand([379, 396, 414].map((y) => [CX, y, frontZ(coat, CX, y) + 1.4, 1.0] as [number, number, number, number])), GOLD, 'chest', { step: 0.95, rough: 0.32, metal: 0.5, far: false });

// Navy-and-white ribbed hem + slanted navy pocket trim
const hem = bump(loft([[416, CX, 50.5, AZ - 36, AZ + 39], [433, CX, 48.5, AZ - 35, AZ + 37]], 2), (x, _y, z) => 0.45 * Math.sin(Math.atan2(x - CX, z - AZ) * 28), 1);
add(cut(hem, inflate(hem, -5)), NAVY, 'chest', { step: 1.4, rough: 0.7 });
pair(band(hem, 1.0, (x, y, z) => Math.max(Math.abs(x - (CX + 17.5)) - 8.0, 417 - y, y - 433, AZ + 14 - z), 2), WHITE, () => 'chest', { step: 1.25, rough: 0.72, errLo: 1.0 });
for (const s of [-1, 1]) {
  add(both(tilt(rbox([CX + s * 31, 398, AZ + 30], [2.6, 13.5, 22], 1.4), CX + s * 31, 398, s * -0.46), inflate(shell, 1.4), 0.6), NAVY, 'chest', { step: 1.05, rough: 0.55, errLo: 0.9 });
}

// Crossed dark-navy & leather shoulder harness straps with brass/gold buckles (front AND back!)
pair(band(coat, 2.2, (x, y, z) => Math.max(Math.abs(x - (CX + 32) + (y - 298) * 0.14) - 4.8, 290 - y, y - 346, AZ - 4 - z), 2), NAVY_DK, () => 'chest', { step: 1.3, rough: 0.62, errLo: 1.1 });
pair(band(coat, 2.2, (x, y, z) => Math.max(Math.abs((y - 366) - (x - (CX + 20)) * 0.64) - 4.6, CX + 13 - x, x - (CX + 50), AZ - 16 - z), 2), NAVY_DK, () => 'chest', { step: 1.3, rough: 0.62, errLo: 1.1 });
const bkz = frontZ(coat, CX + 29.5, 320) + 2.5;
pair(rbox([CX + 29.5, 324, bkz - 0.8], [4.2, 8.0, 2.1], 1.1), LEATHER, () => 'chest', { step: 1.0, rough: 0.72, far: false });
pair(cut(rbox([CX + 29.5, 320, bkz], [6.6, 6.0, 2.3], 1.4), rbox([CX + 29.5, 320, bkz], [3.8, 3.2, 8], 0.8)), GOLD, () => 'chest', { step: 0.9, rough: 0.28, metal: 0.58 });
pair(rbox([CX + 29.5, 320, bkz + 0.8], [5.8, 1.2, 1.3], 0.5), GOLD_DK, () => 'chest', { step: 0.85, rough: 0.3, metal: 0.55, far: false });
const kpz = frontZ(coat, CX + 30, 372) + 2.3;
pair(tilt(rbox([CX + 30, 372, kpz], [3.4, 5.8, 2.2], 1.0), CX + 30, 372, -0.52), GOLD, () => 'chest', { step: 0.95, rough: 0.3, metal: 0.55, far: false });
// Back crossed X-harness straps framing the back starlight crest
pair(band(coat, 2.2, (x, y, z) => Math.max(Math.abs((y - 340) + (x - CX) * 0.9) - 4.6, CX - 2 - x, 290 - y, y - 344, z - (AZ - 6)), 2), NAVY_DK, () => 'chest', { step: 1.35, rough: 0.62, errLo: 1.1 });
pair(band(coat, 2.2, (x, y, z) => Math.max(Math.abs((y - 346) - (x - CX) * 0.84) - 4.6, CX - 2 - x, 342 - y, y - 392, z - (AZ - 6)), 2), NAVY_DK, () => 'chest', { step: 1.35, rough: 0.62, errLo: 1.1 });

// ---------------------------------------------------------------- asymmetrical flowing white half-cape (hero's LEFT shoulder, weighted to 'back' bone!)
const capeTop = 286, capeBot = 468;
const capeSheet: Solid = {
  f: (x, y, z) => {
    const t = smooth(capeTop, capeBot, y);
    const xIn = lerp(CX + 20, CX + 13, t);
    const xOut = lerp(CX + 52, CX + 104, t);
    const u = Math.max(0, Math.min(1, (x - xIn) / Math.max(1, xOut - xIn)));
    const zMid = lerp(AZ - 20, AZ - 66, t) + u * lerp(17, 21, t) - Math.sin(u * Math.PI) * lerp(4, 13, t);
    const th = lerp(5.1, 4.5, t);
    const yEnd = capeBot - (1 - u) * 14 - Math.sin(u * Math.PI * 2.5) * 4;
    const dSheet = (Math.abs(z - zMid) - th) * 0.78;
    const dEdge = Math.max(capeTop - y, y - yEnd, xIn - x, x - xOut);
    return Math.min(Math.max(dSheet, dEdge), 0) + Math.hypot(Math.max(dSheet, 0), Math.max(dEdge, 0));
  },
  b: [CX + 5, capeTop - 6, AZ - 88, CX + 114, capeBot + 10, AZ + 16],
};
const capeWaves: F = (x, y, z) => {
  const t = smooth(capeTop + 14, capeBot - 10, y);
  return (1.1 * Math.sin((x - CX) * 0.2 - y * 0.03) + 0.5 * Math.cos((x - CX) * 0.35 + z * 0.08)) * t;
};
const capeCowl = loft([
  [280, CX + 31, 17, AZ - 28, AZ + 17],
  [294, CX + 40, 22, AZ - 34, AZ + 15],
  [308, CX + 46, 20, AZ - 38, AZ + 4],
], 4);
add(bump(blend(6, capeSheet, capeCowl), capeWaves, 2), WHITE, 'back', { step: 1.5, rough: 0.66, err: 0.34 });
// Gold & navy circular shoulder clasp pin at the left collar
const pinPos: V3 = [CX + 30, 290, AZ + 21];
add(ell(pinPos, [6.0, 6.0, 3.4]), GOLD, 'chest', { step: 0.9, rough: 0.28, metal: 0.58 });
add(ell([pinPos[0], pinPos[1], pinPos[2] + 2.1], [3.3, 3.3, 1.9]), NAVY, 'chest', { step: 0.85, rough: 0.35, far: false });

// ---------------------------------------------------------------- arms, curved navy/gold pauldrons w/ glowing cyan star, elbow pads, cuffs & leather gloves
const sleeve = bump(loft([
  [300, CX + 49, 13, AZ - 22, AZ + 14], [318, CX + 58, 19, AZ - 26, AZ + 17],
  [354, CX + 66, 19, AZ - 26, AZ + 17], [390, CX + 72, 19, AZ - 24, AZ + 17], [424, CX + 74, 16, AZ - 20, AZ + 15],
], 5), (x, y, z) => 0.95 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(356, 388, y) + 0.3));
pair(sleeve, WHITE, armW, { step: 1.55, rough: 0.62 });

// Curved navy-and-gold shoulder armor pauldrons with glowing cyan star emblems!
const pauldronStar: Decal = {
  view: 'side', rect: [AZ - 26, 288, AZ + 18, 336], glow: true, scale: 5,
  svg: `<radialGradient id="psg"><stop offset="0" stop-color="${CYAN}" stop-opacity=".7"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
    <circle cx="${AZ - 4}" cy="313" r="17" fill="url(#psg)"/>
    <polygon points="${starPoly(AZ - 4, 313, 12.5, 15, 3.9).map((p) => p.join(',')).join(' ')}" fill="${CYAN}"/>
    <polygon points="${starPoly(AZ - 4, 313, 7.0, 9.0, 2.2).map((p) => p.join(',')).join(' ')}" fill="${CYAN_LT}"/>`,
};
addCurvedPauldron(B, CX + 50, 312, AZ - 4, NAVY, GOLD, {
  w: 18.5, h: 20.5, d: 39, tiltAng: 0.24, metal: 0.32, rough: 0.4,
  decalsL: [pauldronStar], decalsR: [pauldronStar],
});
pair(band(sleeve, 1.7, (x, y) => Math.max(Math.abs(y - 334) - 4.0, CX + 45 - x)), GOLD, armW, { step: 1.2, rough: 0.32, metal: 0.52, errLo: 1.1 });

// Armored navy elbow pads + navy/gold wrist cuffs
pair(band(sleeve, 2.5, (x, y, z) => Math.max(Math.hypot((x - (CX + 70)) / 10.8, (y - 378) / 14.5) * 10.8 - 10.8, z - (AZ - 10)), 2), NAVY, armW, { step: 1.25, rough: 0.42, metal: 0.28 });
pair(loft([[414, CX + 74, 18.2, AZ - 22, AZ + 17], [430, CX + 74, 16, AZ - 20, AZ + 15]], 3), NAVY, (s) => `fore${s}`, { step: 1.3, rough: 0.65 });
pair(loft([[427, CX + 74, 16.8, AZ - 20.5, AZ + 15.5], [431, CX + 74, 16.5, AZ - 20, AZ + 15]], 2), GOLD, (s) => `fore${s}`, { step: 1.1, rough: 0.32, metal: 0.5, far: false });

// Fingerless brown leather tactical gloves with gold knuckle accents
addHands(B, CX + 74, 430, AZ - 4, LEATHER, SKIN, true, GOLD);
pair(rbox([CX + 74, 436, AZ + 1], [13.0, 4.8, 15.5], 2), NAVY_DK, (s) => `fore${s}`, { step: 1.2, rough: 0.55, far: false });

// ---------------------------------------------------------------- navy cargo pants, thigh straps, contoured knee pads & white/navy combat boots
const { legs } = addPants(B, {
  hipY: 434, crotchY: 474, kneeY: 550, ankleY: 608, legX: CX + 32, legWBase: 24,
  color: PANTS, pantsW, legW, beltColor: NAVY_DK, buckleColor: GOLD,
  cargoColor: '#1d273a', cargoFlapColor: '#2c3952',
});
const thighSlant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (CX + 32 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2.0, (x, y, z) => Math.max(thighSlant(464, -0.45, 4.5)(x, y, z), 440 - y, y - 488)), LEATHER_DK, legW, { step: 1.35, rough: 0.72, errLo: 1.2 });
pair(band(legs, 2.0, thighSlant(504, 0.08, 5.0)), NAVY_DK, legW, { step: 1.35, rough: 0.62, errLo: 1.2 });
pair(band(legs, 1.9, (_x, y) => Math.abs(y - 550) - 5.8), NAVY_DK, legW, { step: 1.35, rough: 0.65, errLo: 1.2 });
for (const [bx, by] of [[CX + 28, 466], [CX + 34, 504]]) {
  const bz = frontZ(legs, bx, by) + 2.1;
  pair(cut(rbox([bx, by, bz], [5.8, 5.4, 2.1], 1.3), rbox([bx, by, bz], [3.4, 3.0, 8], 0.8)), GOLD, legW, { step: 0.9, rough: 0.3, metal: 0.55, far: false });
}
addKneePad(B, CX + 33, 550, AZ + 25, NAVY, NAVY_LT);
addBoots(B, CX + 35, AZ - 8, 608, SOLE, WHITE, NAVY, NAVY_DK, undefined, 'combat');

// ---------------------------------------------------------------- weapon: Sidlak Light Rifle (gunR, two-handed, measured from WEAPON panel)
const W = makeWeaponHelper(CX, SOLE, AZ, 1110, 482, 0.86, false);
const crystalTip = (u0: number, uMid: number, uTip: number, v: number, r0: number, rMid: number): Solid => {
  const z0 = W.gz(u0), z1 = W.gz(uMid), z2 = W.gz(uTip), cy = W.gy(v);
  return {
    f: (x, y, z) => {
      const ax = Math.abs(x - CX), ay = Math.abs(y - cy);
      const r = z < z1
        ? lerp(r0, rMid, Math.max(0, Math.min(1, (z - z0) / (z1 - z0))))
        : lerp(rMid, 0.35, Math.max(0, Math.min(1, (z - z1) / (z2 - z1))));
      return Math.max((Math.max(ax, ay, (ax + ay) * 0.76) - r) * 0.82, z0 - z, z - z2);
    },
    b: [CX - rMid - 2, cy - rMid - 2, z0 - 2, CX + rMid + 2, cy + rMid + 2, z2 + 2],
  };
};
const gun: [Solid, string, Partial<Part>?][] = [
  // Skeletonized stock with thumbhole cutout + dark buttpad + white cheek rest
  [cut(
    W.plate([[1050, 456], [1100, 456], [1118, 472], [1110, 502], [1100, 502], [1072, 488], [1050, 492]], 6.6, 2.0),
    W.plate([[1066, 468], [1092, 468], [1098, 478], [1088, 490], [1070, 482]], 14, 1.6),
  ), GUN_DK, { rough: 0.55 }],
  [W.plate([[1046, 455], [1057, 455], [1057, 494], [1046, 492]], 7.6, 2.0), NAVY_DK, { rough: 0.72 }],
  [W.plate([[1055, 455], [1096, 455], [1092, 465], [1055, 465]], 7.4, 1.8), WHITE, { rough: 0.42 }],
  // Pistol grip, hollowed trigger guard & angled ribbed box magazine
  [W.plate([[1098, 470], [1120, 470], [1112, 504], [1096, 500]], 6.4, 2.0), GUN_DK, { rough: 0.72 }],
  [cut(
    W.plate([[1114, 471], [1142, 471], [1138, 485], [1114, 485]], 3.5, 1.2),
    W.plate([[1120, 474], [1134, 474], [1132, 481], [1120, 481]], 9, 0.9),
  ), STEEL, { rough: 0.42, metal: 0.35 }],
  [W.plate([[1136, 472], [1166, 472], [1170, 496], [1140, 500]], 6.2, 1.8), STEEL, { rough: 0.45, metal: 0.3 }],
  // Sleek white upper receiver shroud + navy mid-receiver + white underbarrel forend
  [W.plate([[1098, 452], [1114, 444], [1180, 444], [1182, 462], [1100, 462]], 8.8, 2.2), WHITE, { rough: 0.4, err: 0.25 }],
  [W.plate([[1094, 458], [1178, 458], [1174, 474], [1096, 474]], 8.0, 2.0), NAVY, { rough: 0.45, metal: 0.25 }],
  [W.plate([[1152, 464], [1204, 464], [1208, 474], [1156, 476]], 8.2, 2.0), WHITE, { rough: 0.42 }],
  // Glowing cyan receiver core window & side conduit stripe
  [W.plate([[1126, 448], [1152, 448], [1152, 455], [1126, 455]], 9.6, 0.9), CYAN, { glow: 0.92, rough: 0.14 }],
  [W.plate([[1110, 457], [1170, 457], [1170, 462], [1110, 462]], 9.2, 0.8), CYAN, { glow: 0.82, rough: 0.16, far: false }],
  // Raised glowing blue optic scope (mount riser + main tube + flared objective bell + turret + glowing cyan lens)
  [W.plate([[1124, 438], [1158, 438], [1162, 447], [1120, 447]], 5.4, 1.4), STEEL, { rough: 0.38, metal: 0.4 }],
  [W.barrel(1118, 1132, 431, 7.0), NAVY_DK, { rough: 0.4, metal: 0.35 }],
  [W.barrel(1130, 1154, 431, 6.6), STEEL, { rough: 0.35, metal: 0.45 }],
  [cap([CX, W.gy(431), W.gz(1152)], [CX, W.gy(431), W.gz(1170)], 7.0, 10.2), WHITE, { rough: 0.35, metal: 0.35 }],
  [discX([CX, W.gy(431), W.gz(1140)], 5.8, 8.8, 1.2), STEEL, { rough: 0.35, metal: 0.45, far: false }],
  [rbox([CX, W.gy(422), W.gz(1141)], [4.0, 3.8, 4.4], 1.2), STEEL, { rough: 0.35, metal: 0.45, far: false }],
  [W.barrel(1168, 1174, 431, 8.5), CYAN, { glow: 0.95, rough: 0.12 }],
  [W.barrel(1172, 1175, 431, 5.2), CYAN_LT, { glow: 1.0, rough: 0.1, far: false }],
  // Long navy magnetic rail barrel + glowing cyan plasma rail core + muzzle collar & iron front sight
  [W.plate([[1174, 446], [1256, 446], [1258, 454], [1174, 454]], 8.2, 1.8), NAVY, { rough: 0.38, metal: 0.35 }],
  [W.plate([[1176, 461], [1256, 461], [1258, 470], [1176, 470]], 8.2, 1.8), NAVY, { rough: 0.38, metal: 0.35 }],
  [W.barrel(1176, 1260, 457, 5.4), CYAN, { glow: 0.96, rough: 0.12 }],
  [W.barrel(1178, 1258, 457, 2.9), CYAN_LT, { glow: 1.0, rough: 0.08, far: false }],
  [W.plate([[1244, 440], [1258, 440], [1258, 448], [1238, 448]], 4.0, 1.2), STEEL, { rough: 0.38, metal: 0.4 }],
  [W.barrel(1252, 1266, 457, 10.6), WHITE, { rough: 0.36, metal: 0.3 }],
  // Faceted glowing crystal emitter tip!
  [crystalTip(1260, 1275, 1296, 457, 7.0, 9.4), CYAN, { glow: 0.96, rough: 0.1 }],
  [crystalTip(1264, 1275, 1293, 457, 4.0, 5.8), CYAN_LT, { glow: 1.0, rough: 0.08, far: false }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.44, err: 0.28, ...o });

export default { name: 'ced-f', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
