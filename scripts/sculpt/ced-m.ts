import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, lerp, loft, rbox, skin, slab, smooth, strand, tilt, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { addBoots, addCurvedPauldron, addHands, addHead, addHollowCollar, addKneePad, addPants, makeBuilder, makeHairHelpers, makeWeaponHelper } from './parts.ts';

const CX = 179, BACK = 895, AZ = 671, SOLE = 703, SCALE = 0.0051;
const B = makeBuilder(CX, BACK, AZ, false);
const { add, pair, x0 } = B;

const SKIN = '#dfa16e', HAIR = '#3b2920', HAIR2 = '#50392c', HAIR_DK = '#2a1d16';
const WHITE = '#f1f4f9', WHITE_SH = '#d6deec';
const NAVY = '#1c335e', NAVY_DK = '#11203d', NAVY_LT = '#2c4f8a', PANTS = '#243048';
const GOLD = '#d4af37', GOLD_DK = '#a68222', CYAN = '#24d8ff', CYAN_LT = '#b2f6ff';
const LEATHER = '#5d412d', LEATHER_DK = '#412c1e', STEEL = '#8f9eb2', GUN_DK = '#243147';

const armW = B.armW(304, 376);
const legW = B.legW(472, 550);
const pantsW = B.pantsW(472, 550);

// ---------------------------------------------------------------- head (warm closed smile) & 16+ voluminous swept dark-brown hair clumps
addHead(B, {
  cx: CX, axisZ: AZ, chinY: 271, neckBotY: 304, headH: 98, eyeY: 225, smile: 'closed',
  skin: SKIN, irisDark: '#26140c', irisMid: '#5a321a', irisLight: '#945e38', browColor: '#2d1e16',
});

const hairline: F = (x, y, z) => {
  const u = x0(x), line = u < 24 ? 196 + (u / 24) * 5 : lerp(201, 224, smooth(24, 38, u));
  return z > AZ + 8 ? Math.min((y - line) * 0.9, 40) : Math.max(y - lerp(254, 224, smooth(AZ - 28, AZ + 8, z)), -40);
};
const mane = both(loft([
  [156, CX, 22, AZ - 28, AZ + 40], [170, CX, 39, AZ - 42, AZ + 56], [188, CX, 46, AZ - 48, AZ + 58],
  [210, CX, 47, AZ - 48, AZ + 57], [230, CX, 44, AZ - 46, AZ + 52], [248, CX, 37, AZ - 38, AZ + 42],
  [262, CX, 28, AZ - 28, AZ + 28],
], 6), { f: hairline }, 5);
const { lock, drape } = makeHairHelpers(CX, AZ, mane, [CX, 206, AZ]);
const lk = lock(0.52, 1);

// 16 voluminous swept clumps matching ced-m.jpg (parted right-of-center, sweeping up & viewer-left with spiky layered crown)
const locksA: Solid[] = [
  // Tall swept hero quiff sweeping up & to viewer's left (-x)
  lk([CX + 10, 190, AZ + 44, 10], [CX - 10, 172, AZ + 36, 21], [CX - 30, 162, AZ + 20, 18], [CX - 46, 158, AZ + 6, 0]),
  // Upper-right flared crest tuft
  lk([CX + 14, 190, AZ + 42, 10], [CX + 30, 176, AZ + 28, 17], [CX + 46, 172, AZ + 12, 12], [CX + 56, 172, AZ - 2, 0]),
  // Center-back crown sweep
  lk([CX + 2, 182, AZ + 20, 12], [CX - 4, 164, AZ - 8, 21], [CX - 8, 166, AZ - 36, 15], [CX - 12, 174, AZ - 54, 0]),
  // Left-side layered flare
  lk([CX - 22, 198, AZ + 40, 10], [CX - 44, 192, AZ + 24, 16], [CX - 56, 194, AZ + 8, 11], [CX - 62, 200, AZ - 6, 0]),
  // Right-side layered flare
  lk([CX + 22, 198, AZ + 40, 10], [CX + 44, 194, AZ + 22, 15], [CX + 56, 200, AZ + 6, 10], [CX + 60, 210, AZ - 8, 0]),
  // Swept center-left forehead bang
  lk([CX + 8, 190, AZ + 48, 9.5], [CX - 6, 200, AZ + 54, 12], [CX - 16, 212, AZ + 54, 8], [CX - 22, 224, AZ + 50, 0]),
  // Swept right forehead bang
  lk([CX + 12, 190, AZ + 48, 9], [CX + 26, 200, AZ + 52, 12], [CX + 34, 214, AZ + 48, 8], [CX + 34, 228, AZ + 42, 0]),
  // Rear-left upper crown clump
  lk([CX - 12, 184, AZ + 14, 11], [CX - 30, 174, AZ - 12, 18], [CX - 40, 182, AZ - 34, 12], [CX - 44, 194, AZ - 48, 0]),
];
const locksB: Solid[] = [
  // Highest central cowlick spike
  lk([CX + 6, 188, AZ + 40, 10], [CX, 166, AZ + 22, 22], [CX - 4, 154, AZ + 2, 16], [CX - 8, 148, AZ - 16, 0]),
  // High right-back swept peak
  lk([CX + 12, 186, AZ + 36, 10], [CX + 22, 168, AZ + 14, 19], [CX + 30, 162, AZ - 10, 14], [CX + 36, 160, AZ - 28, 0]),
  // Mid-left temple sweep
  lk([CX - 16, 196, AZ + 44, 10], [CX - 36, 202, AZ + 26, 16], [CX - 48, 214, AZ + 10, 11], [CX - 54, 228, AZ - 4, 0]),
  // Mid-right temple sweep
  lk([CX + 18, 196, AZ + 44, 9.5], [CX + 36, 204, AZ + 26, 15], [CX + 48, 216, AZ + 10, 10], [CX + 52, 230, AZ - 4, 0]),
  // Soft forehead parting fill tuft
  lk([CX + 8, 192, AZ + 49, 8.5], [CX + 4, 202, AZ + 54, 11], [CX + 2, 214, AZ + 54, 7.5], [CX, 224, AZ + 51, 0]),
  // Left cheek-framing bang lock
  lk([CX - 10, 194, AZ + 48, 9], [CX - 28, 206, AZ + 48, 12], [CX - 38, 220, AZ + 42, 8], [CX - 42, 234, AZ + 34, 0]),
  // Rear-right upper crown clump
  lk([CX + 14, 184, AZ + 12, 11], [CX + 30, 176, AZ - 14, 17], [CX + 40, 184, AZ - 34, 12], [CX + 44, 196, AZ - 48, 0]),
  // Lower-back swept nape plume
  lk([CX, 188, AZ - 4, 12], [CX + 6, 184, AZ - 32, 18], [CX + 8, 196, AZ - 48, 13], [CX + 6, 210, AZ - 56, 0]),
];
// 12 back drapes smoothing the crown into the nape
for (let k = 0; k < 12; k++) (k % 2 ? locksA : locksB).push(drape((k / 11 - 0.5) * 3.2, 176, 226 - (k % 3) * 4, 13, 0.8));
add(inflate(mane, -1), HAIR_DK, 'head', { step: 1.6, rough: 0.8 });
add(union(...locksA), HAIR, 'head', { step: 1.15, rough: 0.5 });
add(union(...locksB), HAIR2, 'head', { step: 1.15, rough: 0.46 });

// ---------------------------------------------------------------- torso (white scholar jacket + navy turtleneck + 3D Sidlak starlight crest + harness)
const starPoly = (cx: number, cy: number, rx: number, ry: number, waist: number): [number, number][] => [
  [cx, cy - ry], [cx + waist, cy - waist * 1.15], [cx + rx, cy], [cx + waist, cy + waist * 1.15],
  [cx, cy + ry], [cx - waist, cy + waist * 1.15], [cx - rx, cy], [cx - waist, cy - waist * 1.15],
];
const starSvg = (x: number, y: number, s: number) => `
  <radialGradient id="sg"><stop offset="0" stop-color="${CYAN}" stop-opacity=".65"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
  <circle cx="${x}" cy="${y}" r="${34 * s}" fill="url(#sg)"/>
  <polygon points="${starPoly(x, y, 27 * s, 36 * s, 8.5 * s).map((p) => p.join(',')).join(' ')}" fill="${GOLD}" stroke="${NAVY_DK}" stroke-width="${2.4 * s}" stroke-linejoin="round"/>
  <polygon points="${starPoly(x, y, 18 * s, 25 * s, 5.2 * s).map((p) => p.join(',')).join(' ')}" fill="${CYAN}" stroke="${GOLD_DK}" stroke-width="${1.2 * s}"/>
  <polygon points="${starPoly(x, y, 10 * s, 14 * s, 2.8 * s).map((p) => p.join(',')).join(' ')}" fill="${CYAN_LT}"/>`;

const chestStar: Decal = { view: 'front', rect: [CX - 38, 306, CX + 38, 392], glow: true, scale: 5, svg: starSvg(CX, 348, 0.98) };
const backStar: Decal = { view: 'back', rect: [BACK - 34, 298, BACK + 34, 376], glow: true, scale: 5, svg: starSvg(BACK, 336, 0.88) };

// Dark-navy inner turtleneck visible at V-neck
const inner = loft([
  [268, CX, 24, AZ - 22, AZ + 24], [292, CX, 29, AZ - 26, AZ + 28],
  [322, CX, 46, AZ - 30, AZ + 33], [382, CX, 47, AZ - 30, AZ + 35], [430, CX, 46, AZ - 30, AZ + 34],
], 4);
add(inner, NAVY_DK, 'chest', { step: 1.7, rough: 0.86 });

// White scholar jacket with cloth bump folds and V-neck opening above the chest star
const folds: F = (x, y, z) => 0.85 * Math.sin(y * 0.22 + Math.sin(x * 0.07 + z * 0.05) * 2) * smooth(312, 408, y);
const coat = loft([
  [284, CX, 31, AZ - 30, AZ + 26], [302, CX, 55, AZ - 38, AZ + 36], [344, CX, 56, AZ - 40, AZ + 40],
  [392, CX, 55, AZ - 39, AZ + 41], [420, CX, 52, AZ - 37, AZ + 39],
], 5);
const vneck: F = (x, y, z) => Math.max(x0(x) - lerp(22, 3, smooth(282, 326, y)), y - 326, AZ + 6 - z);
const shell = bump(cut(coat, { f: vneck }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), WHITE, 'chest', { step: 1.6, rough: 0.56, err: 0.34, decals: [chestStar, backStar] });

// Dark-navy upper-back shoulder yoke (matches ced-m BACK view)
add(band(coat, 1.3, (x, y, z) => Math.max(284 - y, y - lerp(332, 316, smooth(0, 48, x0(x))), z - (AZ - 6)), 2), NAVY, 'chest', { step: 1.35, rough: 0.55, errLo: 1.1 });

// 3D Sculpted Glowing Sidlak 4-Point Starlight Crest on chest (tight-bounded raised dark-navy bevel + gold frame + glowing cyan crystal star)
const onCoat = (shape: Solid, out: number, depth = 3): Solid => both(shape, skin(inflate(coat, out), out + depth), 0.8);
const frontStarAt = (rx: number, ry: number, waist: number) => slab(starPoly(CX, 348, rx, ry, waist), 'z', AZ + 22, AZ + 48, 0.9);
add(onCoat(frontStarAt(28, 37, 9.5), 2.0, 3), NAVY_DK, 'chest', { step: 1.05, rough: 0.45, errLo: 1.1 });
add(onCoat(frontStarAt(25, 34, 8.2), 3.2, 3), GOLD, 'chest', { step: 1.0, rough: 0.3, metal: 0.55, errLo: 1.0 });
add(onCoat(frontStarAt(16.5, 23, 5.0), 4.3, 2.5), CYAN, 'chest', { step: 0.95, glow: 0.95, rough: 0.14, errLo: 1.0 });
add(onCoat(frontStarAt(9, 13, 2.6), 5.1, 2), CYAN_LT, 'chest', { step: 0.9, glow: 1.0, rough: 0.1, far: false });

// Subtle raised 3D Back Sidlak Starlight Crest
const backStarAt = (rx: number, ry: number, waist: number) => slab(starPoly(CX, 336, rx, ry, waist), 'z', AZ - 48, AZ - 22, 0.9);
add(onCoat(backStarAt(21, 29, 7.0), 2.2, 2.5), GOLD, 'chest', { step: 1.1, rough: 0.32, metal: 0.5, errLo: 1.2 });
add(onCoat(backStarAt(13.5, 19, 4.2), 3.1, 2.5), CYAN, 'chest', { step: 1.05, glow: 0.92, rough: 0.15, errLo: 1.2 });

// Hollow white stand-up collar with gold edge trim + V-neck gold piping + center seam
addHollowCollar(B, 266, 304, 44, 34, WHITE, WHITE_SH, GOLD);
pair(strand([
  [CX + 21, 286, frontZ(coat, CX + 21, 286) + 0.8, 2.0],
  [CX + 13, 305, frontZ(coat, CX + 13, 305) + 0.8, 1.9],
  [CX + 5, 323, frontZ(coat, CX + 5, 323) + 0.8, 1.8],
]), GOLD, () => 'chest', { step: 0.95, rough: 0.32, metal: 0.5, errLo: 1.4 });
// Center vertical navy & gold placket seam below chest star
add(strand([378, 394, 412, 428].map((y) => [CX, y, frontZ(coat, CX, Math.min(y, 418)) + 0.8, 2.1] as [number, number, number, number])), NAVY, 'chest', { step: 1.0, rough: 0.55, errLo: 1.4 });
add(strand([378, 394, 412].map((y) => [CX, y, frontZ(coat, CX, y) + 1.4, 1.1] as [number, number, number, number])), GOLD, 'chest', { step: 0.95, rough: 0.32, metal: 0.5, far: false });

// Navy-and-white ribbed hem + slanted navy pocket trim
const hem = bump(loft([[414, CX, 53.5, AZ - 38, AZ + 40], [431, CX, 51, AZ - 36, AZ + 38]], 2), (x, _y, z) => 0.45 * Math.sin(Math.atan2(x - CX, z - AZ) * 28), 1);
add(cut(hem, inflate(hem, -5)), NAVY, 'chest', { step: 1.4, rough: 0.7 });
pair(band(hem, 1.0, (x, y, z) => Math.max(Math.abs(x - (CX + 19)) - 8.5, 415 - y, y - 431, AZ + 14 - z), 2), WHITE, () => 'chest', { step: 1.25, rough: 0.72, errLo: 1.0 });
for (const s of [-1, 1]) {
  add(both(tilt(rbox([CX + s * 34, 396, AZ + 32], [2.8, 14.5, 22], 1.4), CX + s * 34, 396, s * -0.46), inflate(shell, 1.4), 0.6), NAVY, 'chest', { step: 1.05, rough: 0.55, errLo: 0.9 });
}

// Crossed dark-navy & leather shoulder harness straps with brass/gold buckles (front AND back!)
// Front upper vertical shoulder straps descending from shoulders toward chest star
pair(band(coat, 2.3, (x, y, z) => Math.max(Math.abs(x - (CX + 35) + (y - 294) * 0.14) - 5.2, 286 - y, y - 344, AZ - 4 - z), 2), NAVY_DK, () => 'chest', { step: 1.3, rough: 0.62, errLo: 1.1 });
// Front diagonal lower harness straps angling from chest star out to lower side ribs
pair(band(coat, 2.3, (x, y, z) => Math.max(Math.abs((y - 364) - (x - (CX + 22)) * 0.62) - 5.0, CX + 14 - x, x - (CX + 56), AZ - 16 - z), 2), NAVY_DK, () => 'chest', { step: 1.3, rough: 0.62, errLo: 1.1 });
// Leather strap backing tabs + hollowed 3D brass/gold rectangular buckles on front shoulder straps + lower strap keepers
const bkz = frontZ(coat, CX + 32, 318) + 2.6;
pair(rbox([CX + 32, 322, bkz - 0.8], [4.6, 8.5, 2.2], 1.2), LEATHER, () => 'chest', { step: 1.0, rough: 0.72, far: false });
pair(cut(rbox([CX + 32, 318, bkz], [7.2, 6.4, 2.4], 1.5), rbox([CX + 32, 318, bkz], [4.2, 3.4, 8], 0.8)), GOLD, () => 'chest', { step: 0.9, rough: 0.28, metal: 0.58 });
pair(rbox([CX + 32, 318, bkz + 0.8], [6.4, 1.3, 1.4], 0.5), GOLD_DK, () => 'chest', { step: 0.85, rough: 0.3, metal: 0.55, far: false });
const kpz = frontZ(coat, CX + 33, 371) + 2.4;
pair(tilt(rbox([CX + 33, 371, kpz], [3.6, 6.2, 2.4], 1.1), CX + 33, 371, -0.52), GOLD, () => 'chest', { step: 0.95, rough: 0.3, metal: 0.55, far: false });
// Back crossed X-harness straps meeting the back starlight crest
pair(band(coat, 2.3, (x, y, z) => Math.max(Math.abs((y - 334) + (x - CX) * 0.88) - 5.2, CX - 2 - x, 286 - y, y - 338, z - (AZ - 6)), 2), NAVY_DK, () => 'chest', { step: 1.35, rough: 0.62, errLo: 1.1 });
pair(band(coat, 2.3, (x, y, z) => Math.max(Math.abs((y - 340) - (x - CX) * 0.82) - 5.2, CX - 2 - x, 336 - y, y - 392, z - (AZ - 6)), 2), NAVY_DK, () => 'chest', { step: 1.35, rough: 0.62, errLo: 1.1 });

// ---------------------------------------------------------------- asymmetrical flowing white half-cape (hero's LEFT shoulder, weighted to 'back' bone!)
// Sculpted thin curved fabric sheet with cloth fold waves flaring gracefully outward & back
const capeTop = 282, capeBot = 468;
const capeSheet: Solid = {
  f: (x, y, z) => {
    const t = smooth(capeTop, capeBot, y);
    const xIn = lerp(CX + 22, CX + 14, t);
    const xOut = lerp(CX + 58, CX + 112, t);
    const u = Math.max(0, Math.min(1, (x - xIn) / Math.max(1, xOut - xIn)));
    const zMid = lerp(AZ - 22, AZ - 68, t) + u * lerp(18, 22, t) - Math.sin(u * Math.PI) * lerp(4, 14, t);
    const th = lerp(5.2, 4.6, t);
    const yEnd = capeBot - (1 - u) * 14 - Math.sin(u * Math.PI * 2.5) * 4;
    const dSheet = (Math.abs(z - zMid) - th) * 0.78;
    const dEdge = Math.max(capeTop - y, y - yEnd, xIn - x, x - xOut);
    return Math.min(Math.max(dSheet, dEdge), 0) + Math.hypot(Math.max(dSheet, 0), Math.max(dEdge, 0));
  },
  b: [CX + 6, capeTop - 6, AZ - 90, CX + 122, capeBot + 10, AZ + 16],
};
const capeWaves: F = (x, y, z) => {
  const t = smooth(capeTop + 14, capeBot - 10, y);
  return (1.15 * Math.sin((x - CX) * 0.19 - y * 0.03) + 0.55 * Math.cos((x - CX) * 0.34 + z * 0.08)) * t;
};
// Draped shoulder cowl anchor merging into left collar + flowing pleated half-cape
const capeCowl = loft([
  [276, CX + 34, 18, AZ - 30, AZ + 18],
  [290, CX + 44, 24, AZ - 36, AZ + 16],
  [306, CX + 50, 22, AZ - 40, AZ + 4],
], 4);
add(bump(blend(6, capeSheet, capeCowl), capeWaves, 2), WHITE, 'back', { step: 1.5, rough: 0.66, err: 0.34 });
// Gold & navy circular shoulder clasp pin at the left collar
const pinPos: V3 = [CX + 33, 286, AZ + 22];
add(ell(pinPos, [6.4, 6.4, 3.6]), GOLD, 'chest', { step: 0.9, rough: 0.28, metal: 0.58 });
add(ell([pinPos[0], pinPos[1], pinPos[2] + 2.2], [3.6, 3.6, 2.0]), NAVY, 'chest', { step: 0.85, rough: 0.35, far: false });

// ---------------------------------------------------------------- arms, curved navy/gold pauldrons w/ glowing cyan star, elbow pads, cuffs & leather gloves
const sleeve = bump(loft([
  [298, CX + 54, 14, AZ - 24, AZ + 14], [316, CX + 63, 20.5, AZ - 28, AZ + 18],
  [352, CX + 72, 20.5, AZ - 28, AZ + 18], [388, CX + 77, 20.5, AZ - 26, AZ + 18], [422, CX + 79, 17, AZ - 22, AZ + 16],
], 5), (x, y, z) => 1.0 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(354, 386, y) + 0.3));
pair(sleeve, WHITE, armW, { step: 1.55, rough: 0.62 });

// Curved navy-and-gold shoulder armor pauldrons with glowing cyan star emblems!
const pauldronStar: Decal = {
  view: 'side', rect: [AZ - 28, 286, AZ + 20, 336], glow: true, scale: 5,
  svg: `<radialGradient id="psg"><stop offset="0" stop-color="${CYAN}" stop-opacity=".7"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
    <circle cx="${AZ - 4}" cy="312" r="18" fill="url(#psg)"/>
    <polygon points="${starPoly(AZ - 4, 312, 13.5, 16, 4.2).map((p) => p.join(',')).join(' ')}" fill="${CYAN}"/>
    <polygon points="${starPoly(AZ - 4, 312, 7.5, 9.5, 2.3).map((p) => p.join(',')).join(' ')}" fill="${CYAN_LT}"/>`,
};
addCurvedPauldron(B, CX + 55, 310, AZ - 4, NAVY, GOLD, {
  w: 20, h: 22, d: 42, tiltAng: 0.24, metal: 0.32, rough: 0.4,
  decalsL: [pauldronStar], decalsR: [pauldronStar],
});
// Gold lower pauldron trim band hugging upper sleeve
pair(band(sleeve, 1.8, (x, y) => Math.max(Math.abs(y - 332) - 4.2, CX + 50 - x)), GOLD, armW, { step: 1.2, rough: 0.32, metal: 0.52, errLo: 1.1 });

// Armored navy elbow pads + navy/gold wrist cuffs
pair(band(sleeve, 2.6, (x, y, z) => Math.max(Math.hypot((x - (CX + 76)) / 11.5, (y - 376) / 15) * 11.5 - 11.5, z - (AZ - 10)), 2), NAVY, armW, { step: 1.25, rough: 0.42, metal: 0.28 });
pair(loft([[412, CX + 79, 19.5, AZ - 24, AZ + 18], [428, CX + 79, 17, AZ - 22, AZ + 16]], 3), NAVY, (s) => `fore${s}`, { step: 1.3, rough: 0.65 });
pair(loft([[425, CX + 79, 17.8, AZ - 22.5, AZ + 16.5], [429, CX + 79, 17.5, AZ - 22, AZ + 16]], 2), GOLD, (s) => `fore${s}`, { step: 1.1, rough: 0.32, metal: 0.5, far: false });

// Fingerless brown leather tactical gloves with gold knuckle accents
addHands(B, CX + 79, 428, AZ - 4, LEATHER, SKIN, true, GOLD);
pair(rbox([CX + 79, 434, AZ + 1], [13.5, 5, 16], 2), NAVY_DK, (s) => `fore${s}`, { step: 1.2, rough: 0.55, far: false });

// ---------------------------------------------------------------- navy cargo pants, thigh straps, contoured knee pads & white/navy combat boots
const { legs } = addPants(B, {
  hipY: 432, crotchY: 472, kneeY: 550, ankleY: 608, legX: CX + 34, legWBase: 25.5,
  color: PANTS, pantsW, legW, beltColor: NAVY_DK, buckleColor: GOLD,
  cargoColor: '#1d273a', cargoFlapColor: '#2c3952',
});
// Diagonal hip drop-leg strap + horizontal mid-thigh harness strap with gold buckles
const thighSlant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (CX + 34 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2.0, (x, y, z) => Math.max(thighSlant(462, -0.45, 4.8)(x, y, z), 438 - y, y - 486)), LEATHER_DK, legW, { step: 1.35, rough: 0.72, errLo: 1.2 });
pair(band(legs, 2.0, thighSlant(502, 0.08, 5.2)), NAVY_DK, legW, { step: 1.35, rough: 0.62, errLo: 1.2 });
pair(band(legs, 1.9, (_x, y) => Math.abs(y - 550) - 6.0), NAVY_DK, legW, { step: 1.35, rough: 0.65, errLo: 1.2 });
for (const [bx, by] of [[CX + 30, 464], [CX + 36, 502]]) {
  const bz = frontZ(legs, bx, by) + 2.2;
  pair(cut(rbox([bx, by, bz], [6.2, 5.8, 2.2], 1.4), rbox([bx, by, bz], [3.6, 3.2, 8], 0.8)), GOLD, legW, { step: 0.9, rough: 0.3, metal: 0.55, far: false });
}
// Contoured navy knee pads + white tactical combat boots with dual navy buckle straps & dark-navy soles
addKneePad(B, CX + 35, 550, AZ + 26, NAVY, NAVY_LT);
addBoots(B, CX + 37, AZ - 8, 608, SOLE, WHITE, NAVY, NAVY_DK, undefined, 'combat');

// ---------------------------------------------------------------- weapon: Sidlak Light Rifle (gunR, two-handed, measured from WEAPON panel)
const W = makeWeaponHelper(CX, SOLE, AZ, 1126, 456, 0.88, false);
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
    W.plate([[1066, 426], [1114, 426], [1132, 444], [1124, 476], [1114, 476], [1086, 462], [1066, 466]], 6.8, 2.0),
    W.plate([[1080, 439], [1106, 439], [1112, 449], [1102, 462], [1084, 454]], 14, 1.6),
  ), GUN_DK, { rough: 0.55 }],
  [W.plate([[1062, 425], [1072, 425], [1072, 468], [1062, 466]], 7.8, 2.0), NAVY_DK, { rough: 0.72 }],
  [W.plate([[1070, 425], [1110, 425], [1106, 435], [1070, 435]], 7.6, 1.8), WHITE, { rough: 0.42 }],
  // Pistol grip, hollowed trigger guard & angled ribbed box magazine
  [W.plate([[1112, 442], [1134, 442], [1126, 478], [1110, 474]], 6.6, 2.0), GUN_DK, { rough: 0.72 }],
  [cut(
    W.plate([[1128, 443], [1156, 443], [1152, 458], [1128, 458]], 3.6, 1.2),
    W.plate([[1134, 446], [1148, 446], [1146, 454], [1134, 454]], 9, 0.9),
  ), STEEL, { rough: 0.42, metal: 0.35 }],
  [W.plate([[1150, 444], [1180, 444], [1184, 468], [1154, 472]], 6.4, 1.8), STEEL, { rough: 0.45, metal: 0.3 }],
  // Sleek white upper receiver shroud + navy mid-receiver + white underbarrel forend
  [W.plate([[1112, 424], [1126, 415], [1192, 415], [1194, 434], [1114, 434]], 9.0, 2.2), WHITE, { rough: 0.4, err: 0.25 }],
  [W.plate([[1106, 430], [1190, 430], [1186, 446], [1108, 446]], 8.2, 2.0), NAVY, { rough: 0.45, metal: 0.25 }],
  [W.plate([[1164, 436], [1214, 436], [1218, 446], [1168, 448]], 8.4, 2.0), WHITE, { rough: 0.42 }],
  // Glowing cyan receiver core window & side conduit stripe
  [W.plate([[1138, 420], [1162, 420], [1162, 427], [1138, 427]], 9.8, 0.9), CYAN, { glow: 0.92, rough: 0.14 }],
  [W.plate([[1124, 428], [1182, 428], [1182, 433], [1124, 433]], 9.4, 0.8), CYAN, { glow: 0.82, rough: 0.16, far: false }],
  // Raised glowing blue optic scope (mount riser + main tube + flared objective bell + turret + glowing cyan lens)
  [W.plate([[1136, 408], [1170, 408], [1174, 418], [1132, 418]], 5.5, 1.4), STEEL, { rough: 0.38, metal: 0.4 }],
  [W.barrel(1130, 1144, 401, 7.2), NAVY_DK, { rough: 0.4, metal: 0.35 }],
  [W.barrel(1142, 1166, 401, 6.8), STEEL, { rough: 0.35, metal: 0.45 }],
  [cap([CX, W.gy(401), W.gz(1164)], [CX, W.gy(401), W.gz(1182)], 7.2, 10.6), WHITE, { rough: 0.35, metal: 0.35 }],
  [discX([CX, W.gy(401), W.gz(1152)], 6.0, 9.0, 1.2), STEEL, { rough: 0.35, metal: 0.45, far: false }],
  [rbox([CX, W.gy(392), W.gz(1153)], [4.2, 4.0, 4.5], 1.2), STEEL, { rough: 0.35, metal: 0.45, far: false }],
  [W.barrel(1179, 1185, 401, 8.8), CYAN, { glow: 0.95, rough: 0.12 }],
  [W.barrel(1183, 1186, 401, 5.4), CYAN_LT, { glow: 1.0, rough: 0.1, far: false }],
  // Long navy magnetic rail barrel + glowing cyan plasma rail core + muzzle collar & iron front sight
  [W.plate([[1184, 418], [1264, 418], [1266, 427], [1184, 427]], 8.4, 1.8), NAVY, { rough: 0.38, metal: 0.35 }],
  [W.plate([[1186, 434], [1264, 434], [1266, 443], [1186, 443]], 8.4, 1.8), NAVY, { rough: 0.38, metal: 0.35 }],
  [W.barrel(1186, 1268, 430, 5.6), CYAN, { glow: 0.96, rough: 0.12 }],
  [W.barrel(1188, 1266, 430, 3.0), CYAN_LT, { glow: 1.0, rough: 0.08, far: false }],
  [W.plate([[1254, 412], [1268, 412], [1268, 420], [1248, 420]], 4.2, 1.2), STEEL, { rough: 0.38, metal: 0.4 }],
  [W.barrel(1260, 1274, 430, 11.0), WHITE, { rough: 0.36, metal: 0.3 }],
  // Faceted glowing crystal emitter tip!
  [crystalTip(1268, 1283, 1304, 430, 7.2, 9.8), CYAN, { glow: 0.96, rough: 0.1 }],
  [crystalTip(1272, 1283, 1301, 430, 4.2, 6.0), CYAN_LT, { glow: 1.0, rough: 0.08, far: false }],
];
for (const [s, c, o] of gun) add(s, c, 'gunR', { step: 1.15, rough: 0.44, err: 0.28, ...o });

export default { name: 'ced-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
