import { blend, cap, cut, ell, frontZ, leaf, lerp, loft, mirror, rbox, slab, smooth, strand, turnY, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Weight } from './mesh.ts';

/** Builder context shared across sculpted fighters. */
export interface Builder {
  cx: number; backCx: number; axisZ: number;
  parts: Part[];
  add: (s: Solid, color: string, w: Part['w'], o?: Partial<Part>) => void;
  pair: (s: Solid, color: string, w: (side: 'L' | 'R') => Part['w'], o?: Partial<Part>) => void;
  x0: (x: number) => number;
  /** Converts a side-view x pixel to z (handles sheets whose side view faces left). */
  sz: (sheetX: number) => number;
  armW: (shoulderY: number, elbowY: number) => (s: 'L' | 'R') => Weight;
  legW: (hipY: number, kneeY: number) => (s: 'L' | 'R') => Weight;
  pantsW: (hipY: number, kneeY: number) => Weight;
}

export function makeBuilder(cx: number, backCx: number, axisZ: number, flipSide = false): Builder {
  const parts: Part[] = [];
  const add: Builder['add'] = (s, color, w, o = {}) => { parts.push({ s, color, w, ...o }); };
  const pair: Builder['pair'] = (s, color, w, o = {}) => { add(s, color, w('L'), o); add(mirror(s, cx), color, w('R'), o); };
  const x0 = (x: number) => Math.abs(x - cx);
  const sz = (sheetX: number) => (flipSide ? 2 * axisZ - sheetX : sheetX);
  const armW = (shY: number, elY: number) => (s: 'L' | 'R'): Weight => (_x, y) =>
    (y < elY - 24 ? ['chest', `arm${s}`, smooth(shY - 12, shY + 18, y)] : [`arm${s}`, `fore${s}`, smooth(elY - 17, elY + 17, y)]);
  const legW = (hipY: number, kneeY: number) => (s: 'L' | 'R'): Weight => (_x, y) =>
    (y < kneeY - 30 ? ['hips', `thigh${s}`, smooth(hipY - 12, hipY + 30, y)] : [`thigh${s}`, `shin${s}`, smooth(kneeY - 16, kneeY + 16, y)]);
  const pantsW = (hipY: number, kneeY: number): Weight => {
    const lw = legW(hipY, kneeY);
    return (x, y, z) => { const [a, b, w] = lw(x > cx ? 'L' : 'R')(x, y, z); return a === 'hips' ? [a, b, w * smooth(0, 16, x0(x))] : [a, b, w]; };
  };
  return { cx, backCx, axisZ, parts, add, pair, x0, sz, armW, legW, pantsW };
}

export interface HeadSpec {
  cx: number; axisZ: number; chinY: number; neckBotY: number;
  skin: string; irisDark: string; irisMid: string; irisLight: string;
  browColor?: string; female?: boolean; smileOffset?: number;
  headW?: number; eyeY?: number; eyeSpan?: number;
}

/** Builds a watertight stylized head + seamlessly blended neck, face decal, and sculpted brows. */
export function addHead(B: Builder, h: HeadSpec) {
  const { cx, axisZ, chinY, neckBotY, skin, female } = h;
  const hw = h.headW ?? (female ? 38.5 : 41);
  const topY = chinY - 102;
  const zBack = axisZ - 34, zFront = axisZ + 55;
  const skull = loft([
    [topY, cx, hw * 0.86, zBack + 6, zFront - 7],
    [topY + 19, cx, hw * 0.96, zBack, zFront],
    [topY + 38, cx, hw, zBack, zFront + 1.5],
    [topY + 50, cx, hw * 0.99, zBack + 2, zFront - 0.5],
    [topY + 62, cx, hw * (female ? 0.94 : 0.97), zBack + 8, zFront - 0.5],
    [topY + 74, cx, hw * (female ? 0.84 : 0.90), zBack + 18, zFront - 1.5],
    [topY + 85, cx, hw * (female ? 0.66 : 0.72), zBack + 30, zFront - 3],
    [topY + 94, cx, hw * (female ? 0.44 : 0.49), zBack + 42, zFront - 5.5],
    [chinY, cx, hw * (female ? 0.24 : 0.28), zBack + 52, zFront - 9],
    [chinY + 4, cx, hw * 0.12, zBack + 58, zFront - 14],
  ], 4);
  const ey = h.eyeY ?? (chinY - 50);
  const es = h.eyeSpan ?? (female ? 19.5 : 21);
  const face = blend(7,
    cut(cut(skull, ell([cx - es, ey, zFront + 7], [13.5, 9, 6]), 6), ell([cx + es, ey, zFront + 7], [13.5, 9, 6]), 6),
    cap([cx, ey - 1, zFront - 3], [cx, ey + 15, zFront], female ? 2.5 : 3, female ? 3.2 : 3.8),
    ell([cx, ey + 18.5, zFront], [female ? 5.8 : 6.8, female ? 4.4 : 5, female ? 6 : 6.8]),
    ell([cx - 5, ey + 21, zFront - 2], [3.5, 2.8, 3.5]), ell([cx + 5, ey + 21, zFront - 2], [3.5, 2.8, 3.5]),
    ell([cx - es - 2, ey + 18, zFront - 15], [13.5, 11.5, 9]), ell([cx + es + 2, ey + 18, zFront - 15], [13.5, 11.5, 9]),
    ell([cx, chinY - 10, zFront - 8.5], [11.5, 3, 5]), ell([cx, chinY - 4, zFront - 13], [female ? 9.5 : 11, 7, 7.5]),
  );
  // Ears
  const ear = ell([cx + hw + 1.5, ey + 6, axisZ - 4], [5.5, 10.5, 7]);
  const neck = loft([
    [chinY - 28, cx, female ? 18 : 22, axisZ - 22, axisZ + 30],
    [chinY - 8, cx, female ? 16 : 19.5, axisZ - 20, axisZ + 28],
    [chinY + 8, cx, female ? 17 : 21, axisZ - 24, axisZ + 26],
    [neckBotY, cx, female ? 22 : 26, axisZ - 26, axisZ + 25],
  ], 4);
  const headSolid = blend(5, blend(3, face, ear, mirror(ear, cx)), neck);

  const eyeSvg = (ex: number, m: number) => {
    const x = (d: number) => ex + m * d;
    const lashes = female
      ? `<path d="M${x(-11.5)} ${ey} Q${x(-8.5)} ${ey - 11.5} ${x(1)} ${ey - 12} Q${x(11.5)} ${ey - 11.5} ${x(15.8)} ${ey - 3.5} L${x(13.5)} ${ey - 1} Q${x(8.5)} ${ey - 8} ${x(1)} ${ey - 8.4} Q${x(-7)} ${ey - 8.2} ${x(-11.5)} ${ey}Z" fill="#17131c"/>`
      : `<path d="M${x(-11.4)} ${ey + 1} Q${x(-8.8)} ${ey - 10.2} ${x(1)} ${ey - 11} Q${x(10.8)} ${ey - 11} ${x(14.2)} ${ey - 1.4} Q${x(8.8)} ${ey - 7.2} ${x(1)} ${ey - 7.6} Q${x(-6.8)} ${ey - 7.4} ${x(-11.4)} ${ey + 1}Z" fill="#17131c"/>`;
    return `<path d="M${x(-10.2)} ${ey} Q${x(-7.8)} ${ey - 8.6} ${x(1)} ${ey - 9.2} Q${x(9.8)} ${ey - 9} ${x(12.6)} ${ey - 2} Q${x(11.2)} ${ey + 8.6} ${x(2)} ${ey + 9.4} Q${x(-7.8)} ${ey + 9} ${x(-10.2)} ${ey}Z" fill="#f6f8fd"/>
      <circle cx="${ex}" cy="${ey + 0.2}" r="${female ? 8.9 : 8.5}" fill="${h.irisDark}"/><circle cx="${ex}" cy="${ey + 0.8}" r="${female ? 7.5 : 7.1}" fill="${h.irisMid}"/><ellipse cx="${ex}" cy="${ey + 4.2}" rx="5" ry="2.7" fill="${h.irisLight}"/>
      <circle cx="${ex}" cy="${ey}" r="4.2" fill="#081028"/><circle cx="${ex - 3.2}" cy="${ey - 3.5}" r="2.3" fill="#fff"/><circle cx="${ex + 2.8}" cy="${ey + 3.8}" r="1.1" fill="#e4f2ff"/>
      ${lashes}
      <path d="M${x(12.6)} ${ey - 1} Q${x(11.2)} ${ey + 9} ${x(2)} ${ey + 9.8} Q${x(-6)} ${ey + 9.6} ${x(-9.4)} ${ey + 4}" fill="none" stroke="#4a2a1f" stroke-width="1" stroke-linecap="round"/>`;
  };
  const my = chinY - 21 + (h.smileOffset ?? 0);
  const mouth = female
    ? `<path d="M${cx - 14.5} ${my} Q${cx} ${my + 6} ${cx + 14.5} ${my - 1} Q${cx + 11} ${my + 10} ${cx} ${my + 10.5} Q${cx - 11} ${my + 10} ${cx - 14.5} ${my}Z" fill="#a8434a"/>
       <path d="M${cx - 12.2} ${my + 1.2} Q${cx} ${my + 5.8} ${cx + 12.2} ${my + 0.6} Q${cx + 9.5} ${my + 8.2} ${cx} ${my + 8.5} Q${cx - 9.5} ${my + 8.2} ${cx - 12.2} ${my + 1.2}Z" fill="#fdfdfe"/>`
    : `<path d="M${cx - 17} ${my} Q${cx} ${my + 5} ${cx + 18} ${my - 3} Q${cx + 14} ${my + 9.5} ${cx} ${my + 9.5} Q${cx - 11.5} ${my + 9.2} ${cx - 17} ${my}Z" fill="#5b1f1c"/>
       <path d="M${cx - 15} ${my + 1.2} Q${cx} ${my + 5.6} ${cx + 16} ${my - 1.5} Q${cx + 12.4} ${my + 7.6} ${cx} ${my + 7.8} Q${cx - 10} ${my + 7.4} ${cx - 15} ${my + 1.2}Z" fill="#fdfdfe"/>
       <path d="M${cx - 18} ${my - 1} Q${cx - 16.5} ${my + 0.4} ${cx - 14.5} ${my + 0.8} Q${cx + 1} ${my + 4.6} ${cx + 17} ${my - 2.6} L${cx + 18.6} ${my - 4}" stroke="#3b1614" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;

  const faceArt: Decal = {
    view: 'front', rect: [cx - 46, topY + 14, cx + 46, chinY + 4], scale: 5,
    svg: `<radialGradient id="b"><stop offset="0" stop-color="#e07c5f" stop-opacity="${female ? '.62' : '.5'}"/><stop offset="1" stop-color="#e07c5f" stop-opacity="0"/></radialGradient>
      <ellipse cx="${cx - 25}" cy="${ey + 21}" rx="12.5" ry="7.5" fill="url(#b)"/><ellipse cx="${cx + 25}" cy="${ey + 21}" rx="12.5" ry="7.5" fill="url(#b)"/>
      ${eyeSvg(cx - es, -1)}${eyeSvg(cx + es, 1)}
      <ellipse cx="${cx}" cy="${ey + 24.5}" rx="7.5" ry="1.7" fill="#8a4a2a" opacity=".4"/>
      ${mouth}`,
  };
  B.add(headSolid, skin, (_x, y) => ['chest', 'head', smooth(neckBotY - 6, chinY - 2, y)], { step: 1.45, rough: 0.62, err: 0.24, decals: [faceArt] });

  const fz = (x: number, y: number) => frontZ(face, x, y);
  const bw = female ? 2.1 : 3.2;
  const browPts: [number, number, number][] = [
    [cx + 7, ey - 10.5, bw * 0.65], [cx + 14, ey - 14, bw], [cx + 22.5, ey - 17.5, bw], [cx + 30, ey - 19, bw * 0.8], [cx + 36, ey - 14.5, 0.6],
  ];
  B.pair(strand(browPts.map(([x, y, r]) => [x, y, fz(x, y) - 0.8, r])), h.browColor ?? '#1f1a1b', () => 'head', { step: 1, rough: 0.9 });
  return { face, headSolid, fz, ey, topY, hw };
}

/** Builds a clean sculpted gloved or bare hand on the fighter's left side and mirrors it to both sides. */
export function addHands(B: Builder, hx: number, wristY: number, axisZ: number, gloveColor: string, skinColor: string, fingerless = false) {
  const z0 = axisZ + 5;
  B.pair(blend(5,
    loft([[wristY, hx, 11, z0 - 15, z0 + 11], [wristY + 12, hx, 12.5, z0 - 17, z0 + 16], [wristY + 26, hx, 12, z0 - 17, z0 + 20], [wristY + 35, hx, 10, z0 - 15, z0 + 19]], 4),
    ell([hx + 2, wristY + 30, z0 + 2], [11, 8.5, 17])),
    gloveColor, (s) => `fore${s}`, { step: 1.35, err: 0.22, rough: 0.72 });
  for (const [k, dz] of [-13, -4, 5, 14].entries()) {
    const r = k === 0 ? 4.3 : 4.8, z = z0 + dz;
    B.pair(cap([hx + 7.5, wristY + 29, z], [hx + 6.5, wristY + 39, z], r + 0.9, r + 0.8), gloveColor, (s) => `fore${s}`, { step: 1.15, err: 0.2, rough: 0.72 });
    B.pair(strand([[hx + 6.5, wristY + 40, z, r], [hx + 1, wristY + 45.5, z, r - 0.2], [hx - 6.5, wristY + 42.5, z, r - 0.5]], 3), fingerless ? skinColor : gloveColor, (s) => `fore${s}`, { step: 1.15, err: 0.2, rough: 0.62 });
  }
  B.pair(strand([[hx - 5.5, wristY + 18, z0 + 14, 5.2], [hx - 7.5, wristY + 27, z0 + 19, 4.8], [hx - 6.5, wristY + 36, z0 + 21, 4.1]], 3), fingerless ? skinColor : gloveColor, (s) => `fore${s}`, { step: 1.35, rough: 0.65 });
}

/** Builds a clean stylized sneaker/boot on the fighter's left foot and mirrors it. */
export function addBoots(B: Builder, ax: number, az: number, topY: number, soleY: number, mainColor: string, trimColor: string, soleColor: string, glowColor?: string) {
  const toe = (s: Solid) => turnY(s, ax, az, 0.42);
  const shoe = (s: Solid, c: string, o: Partial<Part> = {}) => B.pair(toe(s), c, (k) => `shin${k}`, { step: 1.45, rough: 0.55, ...o });
  const h = soleY - topY;
  const sole = rbox([ax + 1, soleY - 8, az + 20], [21, 8.5, 48], 7);
  shoe(sole, soleColor, { err: 0.35 });
  const upper = blend(9,
    loft([[topY, ax, 20, az - 22, az + 24], [topY + h * 0.45, ax, 19.5, az - 24, az + 28], [soleY - 12, ax, 20.5, az - 26, az + 46]], 4),
    ell([ax + 1.5, soleY - 16, az + 50], [20.5, 16, 25]));
  shoe(cut(upper, { f: (_x, y) => soleY - 12 - y }, 1.5), mainColor, { err: 0.3 });
  // Cuff + toe strap
  shoe(loft([[topY - 4, ax, 22.5, az - 24, az + 25], [topY + 18, ax, 22, az - 24, az + 26]], 3), trimColor, { errLo: 1.2 });
  shoe(rbox([ax + 1, soleY - 26, az + 38], [19, 6, 12], 3), trimColor, { errLo: 1.2 });
  if (glowColor) {
    shoe(rbox([ax + 1, soleY - 8, az + 32], [21.8, 3.2, 16], 1.5), glowColor, { glow: 0.85, step: 1.15, errLo: 1.0 });
  }
}

/** Creates a crown hair lock generator radiating from `core`. */
export function makeHairHelpers(cx: number, axisZ: number, mane: Solid, core: V3) {
  const lock = (flat = 0.52, groove = 1) => (...p: [number, number, number, number][]) => leaf(p, core, flat, 8, groove);
  const onHair = (a: number, y: number, out: number): V3 => {
    const dx = Math.sin(a), dz = -Math.cos(a);
    let t = 70;
    while (t > 5 && mane.f(cx + dx * t, y, axisZ + 4 + dz * t) > 0) t -= 0.6;
    return [cx + dx * (t + out), y, axisZ + 4 + dz * (t + out)];
  };
  const drape = (a: number, y0: number, y1: number, w: number, lift: number, flat = 0.44) => {
    const at = (t: number, o: number, r: number): [number, number, number, number] =>
      [...onHair(a + (a > 0 ? 0.12 : -0.12) * t, lerp(y0, y1, t), o + lift), r];
    return leaf([at(0, -5, w * 0.6), at(0.35, -0.5, w), at(0.7, 0.8, w * 0.72), at(1, 3.4, 0)], core, flat, 8, 1);
  };
  return { lock, onHair, drape };
}

/** Helper to extrude a 2D weapon silhouette drawn in sheet pixels around grip (gx, gy) mapped to (cx, sole, axisZ) with barrel pointing +z. */
export function makeWeaponHelper(cx: number, sole: number, axisZ: number, gripX: number, gripY: number, scale: number, faceLeft = false) {
  const gz = (u: number) => axisZ + (faceLeft ? gripX - u : u - gripX) * scale;
  const gy = (v: number) => sole + (v - gripY) * scale;
  const plate = (pts: [number, number][], h: number, e = 1.5) => slab(pts.map(([u, v]) => [gz(u), gy(v)]), 'x', cx - h, cx + h, e);
  const barrel = (u0: number, u1: number, v: number, r: number): Solid => {
    const z0 = Math.min(gz(u0), gz(u1)), z1 = Math.max(gz(u0), gz(u1)), cy = gy(v);
    return cap([cx, cy, z0], [cx, cy, z1], r, r);
  };
  return { gz, gy, plate, barrel };
}
