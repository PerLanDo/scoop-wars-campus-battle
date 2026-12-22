import { band, blend, both, bump, cap, cut, ell, frontZ, inflate, leaf, lerp, loft, mirror, rbox, slab, smooth, strand, tilt, turnY, union, type F, type Ring, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Weight } from './mesh.ts';

/** Builder context shared across sculpted fighters. */
export interface Builder {
  cx: number; backCx: number; axisZ: number;
  parts: Part[];
  add: (s: Solid, color: string, w: Part['w'], o?: Partial<Part>) => void;
  pair: (s: Solid, color: string, w: (side: 'L' | 'R') => Part['w'], o?: Partial<Part>) => void;
  x0: (x: number) => number;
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

export const flipSvg = (cx: number, s: string) => `${s}<g transform="translate(${cx * 2} 0) scale(-1 1)">${s}</g>`;

export interface HeadSpec {
  cx: number; axisZ: number; chinY: number; neckBotY: number;
  skin: string; irisDark: string; irisMid: string; irisLight: string;
  browColor?: string; female?: boolean;
  /** 'open' = toothy grin (CCS/COE/CASS), 'closed' = warm confident closed smile (CSM/CEBA/CED/CHS). */
  smile?: 'open' | 'closed';
  headW?: number; headH?: number; eyeY?: number; eyeSpan?: number;
  browTilt?: number;
}

/** Builds a ccs-m-grade stylized head with rounded youthful cheeks, short connected neck, ears, and sheet-matched smile. */
export function addHead(B: Builder, h: HeadSpec) {
  const { cx, axisZ, chinY, neckBotY, skin, female } = h;
  const hw = h.headW ?? (female ? 39.5 : 41.5);
  const hh = h.headH ?? (female ? 96 : 102);
  const topY = chinY - hh;
  const zBack = axisZ - 34, zFront = axisZ + 55;
  const yAt = (t: number) => topY + t * hh;

  // Rounded Pixar-style jawline (fuller cheeks, never pointy)
  const skull = loft([
    [yAt(0.00), cx, hw * 0.87, zBack + 6, zFront - 7],
    [yAt(0.18), cx, hw * 0.96, zBack, zFront],
    [yAt(0.36), cx, hw, zBack, zFront + 1.5],
    [yAt(0.49), cx, hw * 0.99, zBack + 2, zFront - 0.5],
    [yAt(0.61), cx, hw * (female ? 0.96 : 0.97), zBack + 8, zFront - 0.5],
    [yAt(0.73), cx, hw * (female ? 0.89 : 0.91), zBack + 18, zFront - 1.5],
    [yAt(0.84), cx, hw * (female ? 0.72 : 0.74), zBack + 30, zFront - 3],
    [yAt(0.93), cx, hw * (female ? 0.50 : 0.52), zBack + 42, zFront - 5.5],
    [chinY, cx, hw * (female ? 0.28 : 0.30), zBack + 52, zFront - 8.5],
    [chinY + 3.5, cx, hw * 0.13, zBack + 57, zFront - 13],
  ], 4);

  const ey = h.eyeY ?? (chinY - hh * 0.49);
  const es = h.eyeSpan ?? (female ? 19.5 : 21);
  const face = blend(7,
    cut(cut(skull, ell([cx - es, ey, zFront + 7], [13.5, 9, 6]), 6), ell([cx + es, ey, zFront + 7], [13.5, 9, 6]), 6),
    cap([cx, ey - 1, zFront - 3], [cx, ey + 14.5, zFront], female ? 2.4 : 3, female ? 3.2 : 3.8),
    ell([cx, ey + 17.5, zFront], [female ? 5.6 : 6.8, female ? 4.2 : 5, female ? 5.8 : 6.8]),
    ell([cx - 5, ey + 20, zFront - 2], [3.5, 2.8, 3.5]), ell([cx + 5, ey + 20, zFront - 2], [3.5, 2.8, 3.5]),
    ell([cx - es - 2.5, ey + 17.5, zFront - 14], [14.5, 12, 9.5]), ell([cx + es + 2.5, ey + 17.5, zFront - 14], [14.5, 12, 9.5]),
    ell([cx, chinY - 10, zFront - 8.5], [11.5, 3, 5]), ell([cx, chinY - 4, zFront - 12.5], [female ? 10.5 : 11, 7, 7.5]),
  );

  // Sculpted ears with subtle indentation
  const ear = cut(ell([cx + hw + 1.5, ey + 5, axisZ - 4], [6, 11, 7.5]), ell([cx + hw + 5, ey + 5, axisZ - 1], [3, 6, 4]), 2);
  // Short, sturdy connected neck
  const neck = loft([
    [chinY - 26, cx, female ? 19.5 : 23, axisZ - 24, axisZ + 30],
    [chinY - 6, cx, female ? 17.5 : 20.5, axisZ - 22, axisZ + 28],
    [chinY + 10, cx, female ? 19 : 22, axisZ - 25, axisZ + 27],
    [neckBotY, cx, female ? 24 : 27.5, axisZ - 28, axisZ + 26],
  ], 4);
  const headSolid = blend(5, blend(3, face, ear, mirror(ear, cx)), neck);

  const eyeSvg = (ex: number, m: number) => {
    const x = (d: number) => ex + m * d;
    const lashes = female
      ? `<path d="M${x(-11.4)} ${ey + 0.5} Q${x(-8.4)} ${ey - 11.4} ${x(1)} ${ey - 12} Q${x(11.4)} ${ey - 11.4} ${x(16.2)} ${ey - 4} L${x(13.6)} ${ey - 1} Q${x(8.6)} ${ey - 7.8} ${x(1)} ${ey - 8.2} Q${x(-7)} ${ey - 8} ${x(-11.4)} ${ey + 0.5}Z" fill="#17131c"/>`
      : `<path d="M${x(-11.4)} ${ey + 1} Q${x(-8.8)} ${ey - 10.2} ${x(1)} ${ey - 11} Q${x(10.8)} ${ey - 11} ${x(14.2)} ${ey - 1.4} Q${x(8.8)} ${ey - 7.2} ${x(1)} ${ey - 7.6} Q${x(-6.8)} ${ey - 7.4} ${x(-11.4)} ${ey + 1}Z" fill="#17131c"/>`;
    return `<path d="M${x(-10.2)} ${ey} Q${x(-7.8)} ${ey - 8.6} ${x(1)} ${ey - 9.2} Q${x(9.8)} ${ey - 9} ${x(12.6)} ${ey - 2} Q${x(11.2)} ${ey + 8.6} ${x(2)} ${ey + 9.4} Q${x(-7.8)} ${ey + 9} ${x(-10.2)} ${ey}Z" fill="#f6f8fd"/>
      <circle cx="${ex}" cy="${ey + 0.2}" r="${female ? 8.8 : 8.5}" fill="${h.irisDark}"/><circle cx="${ex}" cy="${ey + 0.8}" r="${female ? 7.4 : 7.1}" fill="${h.irisMid}"/><ellipse cx="${ex}" cy="${ey + 4.2}" rx="5" ry="2.7" fill="${h.irisLight}"/>
      <circle cx="${ex}" cy="${ey}" r="4.2" fill="#081028"/><circle cx="${ex - 3.2}" cy="${ey - 3.5}" r="2.3" fill="#fff"/><circle cx="${ex + 2.8}" cy="${ey + 3.8}" r="1.1" fill="#e4f2ff"/>
      ${lashes}
      <path d="M${x(12.6)} ${ey - 1} Q${x(11.2)} ${ey + 9} ${x(2)} ${ey + 9.8} Q${x(-6)} ${ey + 9.6} ${x(-9.4)} ${ey + 4}" fill="none" stroke="#4a2a1f" stroke-width="1" stroke-linecap="round"/>`;
  };

  const my = chinY - 21;
  const smileMode = h.smile ?? 'open';
  const mouth = smileMode === 'closed'
    ? (female
      ? `<path d="M${cx - 13} ${my + 1} Q${cx} ${my + 7.5} ${cx + 13} ${my + 1}" fill="none" stroke="#7d3b32" stroke-width="2.1" stroke-linecap="round"/>
         <path d="M${cx - 8} ${my + 4.5} Q${cx} ${my + 8.5} ${cx + 8} ${my + 4.5}" fill="none" stroke="#d57b6c" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
         <path d="M${cx - 4.5} ${my + 9.5} Q${cx} ${my + 11.2} ${cx + 4.5} ${my + 9.5}" fill="none" stroke="#8a4a2a" stroke-width="1.1" stroke-linecap="round" opacity=".4"/>`
      : `<path d="M${cx - 14.5} ${my + 1.5} Q${cx} ${my + 7.8} ${cx + 14.5} ${my + 1.2}" fill="none" stroke="#5e2a1e" stroke-width="2.2" stroke-linecap="round"/>
         <path d="M${cx - 5.5} ${my + 9.2} Q${cx} ${my + 11} ${cx + 5.5} ${my + 9.2}" fill="none" stroke="#8a4a2a" stroke-width="1.2" stroke-linecap="round" opacity=".42"/>`)
    : (female
      ? `<path d="M${cx - 14.5} ${my} Q${cx} ${my + 5.5} ${cx + 14.5} ${my - 0.5} Q${cx + 11} ${my + 9.5} ${cx} ${my + 10} Q${cx - 11} ${my + 9.5} ${cx - 14.5} ${my}Z" fill="#993b42"/>
         <path d="M${cx - 12.2} ${my + 1.1} Q${cx} ${my + 5.2} ${cx + 12.2} ${my + 0.7} Q${cx + 9.5} ${my + 7.8} ${cx} ${my + 8.1} Q${cx - 9.5} ${my + 7.8} ${cx - 12.2} ${my + 1.1}Z" fill="#fdfdfe"/>`
      : `<path d="M${cx - 16.5} ${my} Q${cx} ${my + 4.8} ${cx + 17.5} ${my - 2.5} Q${cx + 13.5} ${my + 9} ${cx} ${my + 9.2} Q${cx - 11.5} ${my + 8.8} ${cx - 16.5} ${my}Z" fill="#5b1f1c"/>
         <path d="M${cx - 14.5} ${my + 1.2} Q${cx} ${my + 5.4} ${cx + 15.5} ${my - 1.2} Q${cx + 12} ${my + 7.4} ${cx} ${my + 7.6} Q${cx - 10} ${my + 7.2} ${cx - 14.5} ${my + 1.2}Z" fill="#fdfdfe"/>
         <path d="M${cx - 17.4} ${my - 0.8} Q${cx - 15.8} ${my + 0.5} ${cx - 14} ${my + 0.9} Q${cx + 1} ${my + 4.4} ${cx + 16.5} ${my - 2.2} L${cx + 18} ${my - 3.4}" stroke="#3b1614" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);

  const faceArt: Decal = {
    view: 'front', rect: [cx - 46, topY + 12, cx + 46, chinY + 4], scale: 6,
    svg: `<radialGradient id="b"><stop offset="0" stop-color="#e07c5f" stop-opacity="${female ? '.62' : '.48'}"/><stop offset="1" stop-color="#e07c5f" stop-opacity="0"/></radialGradient>
      <ellipse cx="${cx - 25}" cy="${ey + 20}" rx="12.5" ry="7.5" fill="url(#b)"/><ellipse cx="${cx + 25}" cy="${ey + 20}" rx="12.5" ry="7.5" fill="url(#b)"/>
      ${eyeSvg(cx - es, -1)}${eyeSvg(cx + es, 1)}
      <ellipse cx="${cx}" cy="${ey + 23.5}" rx="7.2" ry="1.6" fill="#8a4a2a" opacity=".4"/>
      <path d="M${cx - 5.5} ${ey + 22.3} Q${cx - 4} ${ey + 21.3} ${cx - 2.6} ${ey + 22.3} M${cx + 2.6} ${ey + 22.3} Q${cx + 4} ${ey + 21.3} ${cx + 5.5} ${ey + 22.3}" stroke="#6e3820" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".7"/>
      ${mouth}`,
  };
  B.add(headSolid, skin, (_x, y) => ['chest', 'head', smooth(neckBotY - 6, chinY - 2, y)], { step: 1.4, rough: 0.62, err: 0.22, decals: [faceArt] });

  const fz = (x: number, y: number) => frontZ(face, x, y);
  const bw = female ? 2.2 : 3.2;
  const bt = h.browTilt ?? 0;
  const browPts: [number, number, number][] = [
    [cx + 7, ey - 10.5 - bt, bw * 0.68],
    [cx + 14, ey - 14 - bt * 0.5, bw],
    [cx + 22.5, ey - 17.5, bw],
    [cx + 30, ey - 18.8 + bt * 0.5, bw * 0.82],
    [cx + 36, ey - 14.5 + bt, 0.6],
  ];
  B.pair(strand(browPts.map(([x, y, r]) => [x, y, fz(x, y) - 0.8, r])), h.browColor ?? '#1f1a1b', () => 'head', { step: 1, rough: 0.9 });
  return { face, headSolid, fz, ey, topY, hw };
}

/** Builds a ccs-m-grade hollow stand-up jacket collar with tilted back lip and inner lining. */
export function addHollowCollar(B: Builder, topY: number, botY: number, wTop: number, wBot: number, outerColor: string, liningColor: string, trimColor?: string) {
  const { cx, axisZ } = B;
  const ring = loft([
    [topY, cx, wTop, axisZ - 36, axisZ + 44],
    [lerp(topY, botY, 0.42), cx, lerp(wTop, wBot, 0.3), axisZ - 34, axisZ + 40],
    [lerp(topY, botY, 0.76), cx, wBot + 2, axisZ - 34, axisZ + 32],
    [botY, cx, wBot, axisZ - 34, axisZ + 30],
  ], 1);
  const lip = (y: number, z: number) => topY + 1 + Math.max(0, z - (axisZ - 34)) * 0.3 - y;
  const frontGap = (x: number, y: number, z: number) =>
    z > axisZ + 8 ? lerp(24, 18, smooth(topY + 12, botY - 2, y)) - B.x0(x) : -9;
  const collar = both(cut(ring, inflate(ring, -5)), { f: (x, y, z) => Math.max(lip(y, z), frontGap(x, y, z)) }, 3);
  B.add(collar, outerColor, 'chest', { step: 1.4, rough: 0.55 });
  B.add(both(cut(inflate(ring, -4.4), inflate(ring, -6)), { f: (x, y, z) => Math.max(lip(y, z) + 1, frontGap(x, y, z)) }), liningColor, 'chest', { step: 1.5, rough: 0.9, err: 0.6 });
  if (trimColor) {
    B.add(band(ring, 0.9, (x, y, z) => Math.max(lip(y, z) + 6.5, -lip(y, z) - 10, frontGap(x, y, z)), 2), trimColor, 'chest', { step: 1.15, rough: 0.7, errLo: 0.9 });
  }
}

/** Builds a curved steel-bordered shoulder pauldron matching ccs-m craftsmanship. */
export function addCurvedPauldron(B: Builder, px: number, py: number, pz: number, mainColor: string, borderColor: string, opts: {
  w?: number; h?: number; d?: number; tiltAng?: number; rivets?: boolean; rivetColor?: string; metal?: number; rough?: number;
  decalsL?: Decal[]; decalsR?: Decal[];
} = {}) {
  const w = opts.w ?? 18.5, h = opts.h ?? 22, d = opts.d ?? 42, ang = opts.tiltAng ?? 0.24;
  const cy = py + 18;
  const dome = (r1: number, r2: number): Solid => ({
    f: (_x, y, z) => (Math.hypot((y - cy) / r1, (z - pz) / r2) - 1) * (r1 - 1),
    b: [px - w - 6, py - h - 4, pz - d - 6, px + w + 6, py + h + 8, pz + d + 6],
  });
  const base = both(cut(dome(35, 37), dome(28.5, 29.5), 2), rbox([px, py, pz], [w, h, d], 4), 3);
  const pad = tilt(base, px, py, ang);
  const border = tilt(both(cut(dome(33.8, 35.8), dome(28, 29), 2), rbox([px, py, pz], [w + 1.8, h + 1.4, d + 2], 4.5), 2.5), px, py, ang);
  B.pair(border, borderColor, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.25, rough: 0.42, metal: opts.metal ?? 0.35, err: 0.28, errLo: 1.5 });
  B.add(pad, mainColor, () => ['chest', 'armL', 0.35], { step: 1.15, rough: opts.rough ?? 0.45, metal: opts.metal ?? 0.35, err: 0.22, errLo: 1.4, decals: opts.decalsL });
  B.add(mirror(pad, B.cx), mainColor, () => ['chest', 'armR', 0.35], { step: 1.15, rough: opts.rough ?? 0.45, metal: opts.metal ?? 0.35, err: 0.22, errLo: 1.4, decals: opts.decalsR });
  if (opts.rivets) {
    const rc = opts.rivetColor ?? '#d6dbe4';
    for (const [dx, dy, dz] of [[-8, -11, 14], [8, -7, 14], [-8, -11, -14], [8, -7, -14], [14, -2, 0]]) {
      B.pair(ell([px + dx, py + dy, pz + dz], [2, 2, 2]), rc, (s) => () => ['chest', `arm${s}`, 0.35], { step: 0.9, rough: 0.3, metal: 0.5, far: false });
    }
  }
}

/** Builds a sculpted contoured knee pad (like ccs-m) instead of a flat box. */
export function addKneePad(B: Builder, kx: number, ky: number, kzFront: number, plateColor: string, innerColor: string, strapColor?: string, legW?: (s: 'L' | 'R') => Weight) {
  const plateZ = (x: number, y: number) => kzFront - Math.max(0, Math.abs(x - kx) - 7) * 0.55 - Math.max(0, ky - 8 - y) * 0.5 - Math.max(0, y - (ky + 4)) * 0.42;
  const cop: Solid = { f: (x, y, z) => Math.max((z - plateZ(x, y)) * 0.85, kzFront - 22 - z), b: [kx - 22, ky - 24, kzFront - 23, kx + 22, ky + 26, kzFront + 3] };
  const poly: [number, number][] = [
    [kx - 12, ky - 16], [kx + 9, ky - 17], [kx + 16, ky - 10], [kx + 18, ky + 4],
    [kx + 12, ky + 17], [kx + 2, ky + 21], [kx - 10, ky + 18], [kx - 16, ky + 5], [kx - 16, ky - 8],
  ];
  const innerPoly: [number, number][] = [
    [kx - 9, ky - 13], [kx + 7, ky - 14], [kx + 13, ky - 7], [kx + 14, ky + 1], [kx - 11, ky + 2], [kx - 12, ky - 6],
  ];
  const kw = (s: 'L' | 'R'): Weight => () => [`thigh${s}`, `shin${s}`, 0.5];
  B.pair(both(cop, slab(poly, 'z', kzFront - 30, kzFront + 20, 1), 2.4), plateColor, kw, { step: 1.15, rough: 0.42, metal: 0.25, err: 0.22, errLo: 1.2 });
  B.pair(both(inflate(cop, 1), slab(innerPoly, 'z', kzFront - 30, kzFront + 20, 1), 1), innerColor, kw, { step: 1.05, rough: 0.38, metal: 0.3, errLo: 1.1 });
  if (strapColor && legW) {
    B.pair(rbox([kx, ky, kzFront - 24], [25, 8, 22], 4), strapColor, kw, { step: 1.4, rough: 0.7, errLo: 1.2 });
  }
}

/** Builds a clean sculpted gloved or bare hand on the fighter's left side and mirrors it to both sides. */
export function addHands(B: Builder, hx: number, wristY: number, axisZ: number, gloveColor: string, skinColor: string, fingerless = false, studColor?: string) {
  const z0 = axisZ + 5;
  B.pair(blend(5,
    loft([[wristY, hx, 11.5, z0 - 15, z0 + 11], [wristY + 12, hx, 13, z0 - 17, z0 + 16], [wristY + 26, hx, 12.5, z0 - 17, z0 + 20], [wristY + 35, hx, 10.5, z0 - 15, z0 + 19]], 4),
    ell([hx + 2, wristY + 30, z0 + 2], [11.5, 8.5, 17])),
    gloveColor, (s) => `fore${s}`, { step: 1.3, err: 0.2, rough: 0.7 });
  for (const [k, dz] of [-13, -4, 5, 14].entries()) {
    const r = k === 0 ? 4.4 : 4.9, z = z0 + dz;
    B.pair(cap([hx + 7.5, wristY + 29, z], [hx + 6.5, wristY + 39, z], r + 1.0, r + 0.9), gloveColor, (s) => `fore${s}`, { step: 1.1, err: 0.18, rough: 0.7 });
    B.pair(strand([[hx + 6.5, wristY + 40, z, r], [hx + 1, wristY + 45.5, z, r - 0.2], [hx - 6.5, wristY + 42.5, z, r - 0.5]], 3), fingerless ? skinColor : gloveColor, (s) => `fore${s}`, { step: 1.1, err: 0.18, rough: 0.6 });
    if (studColor) {
      B.pair(ell([hx + 12.4, wristY + 30, z], [2, 2.1, 2.3]), studColor, (s) => `fore${s}`, { step: 0.9, rough: 0.35, metal: 0.45, far: false });
    }
  }
  B.pair(strand([[hx - 5.5, wristY + 18, z0 + 14, 5.4], [hx - 7.5, wristY + 27, z0 + 19, 5.0]], 3), gloveColor, (s) => `fore${s}`, { step: 1.3, rough: 0.7 });
  B.pair(strand([[hx - 7.5, wristY + 28, z0 + 19.5, 4.4], [hx - 6.5, wristY + 37, z0 + 21.5, 4.0]], 3), fingerless ? skinColor : gloveColor, (s) => `fore${s}`, { step: 1.3, rough: 0.62 });
}

/** Builds ccs-m-grade ergonomic turned-out sneakers or strapped combat/tech boots. */
export function addBoots(B: Builder, ax: number, az: number, topY: number, soleY: number, mainColor: string, trimColor: string, soleColor: string, glowColor?: string, style: 'sneaker' | 'combat' | 'tech' = 'sneaker') {
  const toe = (s: Solid) => turnY(s, ax, az, 0.46);
  const shoe = (s: Solid, c: string, o: Partial<Part> = {}) => B.pair(toe(s), c, (k) => `shin${k}`, { step: 1.4, rough: 0.5, ...o });
  const foot = (g: number): F => (x, _y, z) => {
    const t = smooth(az - 26, az + 82, z), cz = Math.max(az - 14, Math.min(az + 60, z));
    return Math.hypot((x - ax - t * 1.5) * (22.5 / lerp(16.5, 22.5, t)), z - cz) - 22.5 - g;
  };
  const soleH = style === 'combat' ? 10 : 8.5;
  const soleS: Solid = {
    f: (x, y, z) => {
      const a = foot(0)(x, y, z) + 3;
      const b = Math.abs(y - (soleY - soleH) + smooth(az + 42, az + 82, z) * 1.4) - soleH + 3;
      return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 3;
    },
    b: [ax - 28, soleY - 26, az - 42, ax + 28, soleY + 3, az + 88],
  };
  shoe(cut(soleS, rbox([ax, soleY + 1, az + 14], [40, 3.8, 10], 2), 3), soleColor, { rough: style === 'combat' ? 0.8 : 0.55 });

  const midY = lerp(topY, soleY - 14, 0.48);
  const upper = both(blend(11,
    loft([[topY, ax, 19.5, az - 22, az + 23], [midY, ax, 19, az - 24, az + 28], [soleY - 14, ax, 19.5, az - 28, az + 44]], 4),
    ell([ax + 1.5, soleY - 18, az + 55], [21, 18.5, 26]),
    ell([ax, soleY - 30, az + 28], [18, 17, 21])),
    { f: (_x, y) => y - (soleY - 12) }, 2);
  shoe(upper, mainColor, { err: 0.28, rough: style === 'combat' ? 0.62 : 0.48 });

  // Ankle collar + front tongue
  const collar = loft([[topY - 6, ax, 22.5, az - 25, az + 23], [topY + 6, ax, 23, az - 26, az + 25], [topY + 18, ax, 22, az - 25, az + 25]], 3.5);
  shoe(cut(collar, { f: (x, y, z) => Math.max(Math.hypot(x - ax, z - az) - 18.5, y - (topY + 6)) }, 2), style === 'combat' ? mainColor : trimColor, { errLo: 1.1 });
  shoe(rbox([ax, topY + 2, az + 24], [10, 12, 4.5], 3), style === 'combat' ? trimColor : '#f2f4f8', { errLo: 1.1 });

  if (style === 'combat') {
    // Dual tactical ankle & instep buckle straps + toe cap
    for (const sy of [topY + 10, topY + 28]) {
      shoe(band(upper, 2.4, (_x, y, z) => Math.max(Math.abs(y - sy) - 5.2, az - 28 - z)), trimColor, { errLo: 1.1, rough: 0.45, metal: 0.25 });
    }
    shoe(band(upper, 1.3, (_x, y, z) => Math.max(az + 44 - z, y - (soleY - 14), (soleY - 32) - y)), trimColor, { errLo: 1.1 });
  } else {
    // Stylized toe panel, angled instep strap, heel quarter
    shoe(band(upper, 1.4, (x, y, z) => Math.max(Math.hypot((x - ax - 1) / 15, (z - (az + 49)) / 17) * 15 - 15, az + 41 - z, y - (soleY - 26))), trimColor, { errLo: 1.1 });
    shoe(band(upper, 2.8, (_x, y, z) => Math.max(Math.abs((z - (az + 35)) * 0.62 + (y - (soleY - 40)) * 0.78) - 6.2, y - (soleY - 26), az + 18 - z)), trimColor, { errLo: 1.1 });
    shoe(band(upper, 1.0, (_x, y, z) => Math.max(z - (az + 16), (soleY - 44) - y, y - (soleY - 26))), style === 'tech' ? trimColor : '#cfd5e0', { errLo: 1.1 });
  }

  if (glowColor) {
    shoe(both(inflate(soleS, 0.9), { f: (_x, y, z) => Math.max(Math.abs(y - (soleY - soleH)) - 3.6, Math.min(Math.abs(z - (az - 22)) - 10, Math.abs(z - (az + 40)) - 11)) }, 0.8), glowColor, { glow: 0.85, step: 1.1, errLo: 0.9 });
  }
}

/** Builds sculpted pants with realistic cloth wrinkles, back-pocket stitching decal, and optional waist belt + cargo pockets. */
export function addPants(B: Builder, opts: {
  hipY: number; crotchY: number; kneeY: number; ankleY: number;
  legX: number; legWBase?: number; color: string;
  pantsW: Weight; legW: (s: 'L' | 'R') => Weight;
  beltColor?: string; buckleColor?: string;
  cargoColor?: string; cargoFlapColor?: string;
  backPocketStroke?: string;
}) {
  const { cx, backCx, axisZ } = B;
  const { hipY, crotchY, kneeY, ankleY, legX, color, pantsW } = opts;
  const lw = opts.legWBase ?? 25.5;
  const wrinkles: F = (x, y, z) => 1.15 * Math.sin(y * 0.34 + Math.sin((x - cx) * 0.12 + z * 0.09) * 2) * (0.25 + smooth(kneeY, kneeY + 20, y) * smooth(ankleY + 4, ankleY - 12, y));
  const leg = loft([
    [crotchY - 18, legX - 10, lw * 0.96, axisZ - 30, axisZ + 28],
    [crotchY + 4, legX - 6, lw * 1.04, axisZ - 30, axisZ + 27],
    [lerp(crotchY, kneeY, 0.5), legX - 2, lw, axisZ - 29, axisZ + 25],
    [kneeY, legX + 1, lw * 0.96, axisZ - 28, axisZ + 22],
    [lerp(kneeY, ankleY, 0.45), legX + 3, lw * 1.06, axisZ - 34, axisZ + 22],
    [ankleY - 12, legX + 3, lw * 0.98, axisZ - 31, axisZ + 18],
    [ankleY, legX + 4, lw * 0.78, axisZ - 26, axisZ + 12],
  ], 6);
  const seat = loft([
    [hipY - 8, cx, 45, axisZ - 29, axisZ + 30],
    [hipY + 8, cx, 49, axisZ - 31, axisZ + 29],
    [crotchY - 12, cx, 52, axisZ - 32, axisZ + 28],
    [crotchY + 6, cx, 46, axisZ - 30, axisZ + 26],
    [crotchY + 14, cx, 36, axisZ - 26, axisZ + 20],
  ], 7);
  const pants = bump(blend(9, seat, leg, mirror(leg, cx)), wrinkles);
  const st = opts.backPocketStroke ?? '#1d1c1b';
  const pantsArt: Decal = {
    view: 'back', rect: [backCx - 50, hipY + 8, backCx + 50, hipY + 54], scale: 3,
    svg: flipSvg(backCx, `<g fill="none" stroke="${st}" stroke-width="1.4"><path d="M${backCx - 40} ${hipY + 14} H${backCx - 13} V${hipY + 35} L${backCx - 20} ${hipY + 39} H${backCx - 33} L${backCx - 40} ${hipY + 35}Z M${backCx - 40} ${hipY + 20} H${backCx - 13}"/><path d="M${backCx} ${hipY + 8} V${hipY + 52}"/></g>`),
  };
  B.add(pants, color, pantsW, { step: 1.75, rough: 0.88, err: 0.38, decals: [pantsArt] });
  // Inner ankle sock cuff
  B.pair(loft([[ankleY - 4, legX + 4, 17.5, axisZ - 25, axisZ + 10], [ankleY + 16, legX + 4, 16.5, axisZ - 24, axisZ + 9]], 3), '#242428', (s) => `shin${s}`, { step: 1.5, rough: 0.92 });

  if (opts.beltColor) {
    B.add(loft([[hipY - 10, cx, 49.5, axisZ - 32, axisZ + 36], [hipY + 8, cx, 49, axisZ - 32, axisZ + 35]], 2), opts.beltColor, 'hips', { step: 1.6, rough: 0.6 });
    if (opts.buckleColor) {
      B.add(rbox([cx, hipY - 1, axisZ + 37], [12.5, 9, 4], 2.5), opts.buckleColor, 'hips', { step: 1.1, rough: 0.35, metal: 0.45 });
      B.add(rbox([cx, hipY - 1, axisZ + 40], [6, 5, 2.5], 1.5), '#d4d8e0', 'hips', { step: 1, rough: 0.35, metal: 0.45, far: false });
    }
  }
  if (opts.cargoColor) {
    const py = lerp(crotchY, kneeY, 0.36);
    B.pair(rbox([legX + lw - 2, py, axisZ - 4], [7.5, 22, 16.5], 4), opts.cargoColor, (s) => `thigh${s}`, { step: 1.45, rough: 0.82 });
    B.pair(rbox([legX + lw - 0.5, py - 14, axisZ - 4], [8, 9, 17.5], 3.2), opts.cargoFlapColor ?? opts.cargoColor, (s) => `thigh${s}`, { step: 1.45, rough: 0.78 });
  }
  return { pants, legs: blend(9, seat, leg) };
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

export interface EarOpts {
  /** Half-thickness along x (protrusion). Default 5.4 (female 4.8). */
  rx?: number;
  /** Half-height along y. Default 11.5 (female 10.5). */
  ry?: number;
  /** Half-depth along z. Default 8.4 (female 7.6). */
  rz?: number;
  /** Back-sweep angle in radians (front tucks toward skull, back flares softly). Default 0.34. */
  yaw?: number;
  /** Vertical tilt in radians (top tilts subtly outward, lobe tucks toward jaw). Default 0.12. */
  tilt?: number;
  female?: boolean;
}

/**
 * Anatomically sculpted left ear (+x side, ready for `pair()`): swept-back pinna, raised outer helix rim,
 * carved concha bowl + upper fossa, inner antihelix ridge, front tragus nub, tapered earlobe, and root fillet.
 */
export function refinedEar([ex, ey, ez]: V3, opts: EarOpts = {}): Solid {
  const f = opts.female ?? false;
  const rx = opts.rx ?? (f ? 4.8 : 5.4);
  const ry = opts.ry ?? (f ? 10.5 : 11.5);
  const rz = opts.rz ?? (f ? 7.6 : 8.4);

  // Tapered teardrop pinna + skull-root fillet so the ear seats cleanly without floating
  const upperPinna = ell([ex, ey - ry * 0.1, ez - rz * 0.08], [rx, ry * 0.86, rz * 0.96]);
  const lowerLobe = ell([ex - rx * 0.14, ey + ry * 0.56, ez + rz * 0.08], [rx * 0.72, ry * 0.44, rz * 0.62]);
  const rootFillet = ell([ex - rx * 0.72, ey + ry * 0.05, ez + rz * 0.22], [rx * 0.85, ry * 0.72, rz * 0.68]);
  const base = blend(2.2, upperPinna, lowerLobe, rootFillet);

  // Raised C-shaped outer helix rim wrapping from front-upper root over the crown down into the lobe
  const helix = strand([
    [ex - rx * 0.18, ey - ry * 0.26, ez + rz * 0.44, rx * 0.34],
    [ex + rx * 0.14, ey - ry * 0.76, ez + rz * 0.22, rx * 0.4],
    [ex + rx * 0.42, ey - ry * 0.86, ez - rz * 0.26, rx * 0.44],
    [ex + rx * 0.48, ey - ry * 0.22, ez - rz * 0.74, rx * 0.4],
    [ex + rx * 0.3, ey + ry * 0.48, ez - rz * 0.56, rx * 0.36],
    [ex - rx * 0.04, ey + ry * 0.78, ez - rz * 0.04, rx * 0.42],
  ], 4);

  // Deep concha hollow + subtle upper triangular fossa carving
  const concha = ell([ex + rx * 0.82, ey + ry * 0.04, ez + rz * 0.08], [rx * 0.88, ry * 0.56, rz * 0.58]);
  const upperFossa = ell([ex + rx * 0.72, ey - ry * 0.42, ez - rz * 0.18], [rx * 0.62, ry * 0.28, rz * 0.34]);

  // Curved inner antihelix ridge & front tragus bump
  const antihelix = strand([
    [ex + rx * 0.12, ey - ry * 0.44, ez - rz * 0.24, rx * 0.26],
    [ex + rx * 0.24, ey - ry * 0.02, ez - rz * 0.34, rx * 0.28],
    [ex + rx * 0.14, ey + ry * 0.36, ez - rz * 0.12, rx * 0.24],
  ], 3);
  const tragus = ell([ex + rx * 0.06, ey + ry * 0.18, ez + rz * 0.42], [rx * 0.36, ry * 0.24, rz * 0.26]);

  const carved = cut(cut(blend(1.7, base, helix), concha, 1.7), upperFossa, 1.3);
  const local = blend(1.1, carved, antihelix, tragus);
  return tilt(turnY(local, ex, ez, -(opts.yaw ?? 0.34)), ex, ey, opts.tilt ?? 0.12);
}

/**
 * Generates an anatomical 4-ring neck profile (jaw-tuck top -> slender mid-throat -> lower trapezius/collarbone flare)
 * ready to pass to `connectNeck(face, rings)`.
 */
export function neckRings(
  cx: number,
  az: number,
  topY: number,
  botY: number,
  opts: { rx?: number; flare?: number; backOff?: number; frontOff?: number; female?: boolean } = {},
): Ring[] {
  const f = opts.female ?? false;
  const rx = opts.rx ?? (f ? 15 : 18.5);
  const flare = opts.flare ?? (f ? 5.5 : 7);
  const bOff = opts.backOff ?? (f ? 19 : 22);
  const fOff = opts.frontOff ?? (f ? 17 : 20);
  const y1 = lerp(topY, botY, 0.34);
  const y2 = lerp(topY, botY, 0.68);
  return [
    [topY, cx, rx * 1.12, az - bOff + 2, az + fOff + 3],
    [y1, cx, rx * 0.96, az - bOff + 1, az + fOff],
    [y2, cx, rx * 1.03, az - bOff - 2, az + fOff - 1],
    [botY, cx, rx + flare, az - bOff - 5, az + fOff - 1],
  ];
}

/** Smoothly merges a tapered neck loft into `face` so the jaw-to-neck transition has zero seam. */
export function connectNeck(face: Solid, rings: Ring[], blendK = 4.8): Solid {
  return blend(blendK, face, loft(rings, 4));
}

/** Soft warm under-chin shadow decal separating the jawline from the blended neck in front and 3/4 views. */
export function jawShade(cx: number, y: number, w: number, strength = 0.72): Decal {
  return {
    view: 'front',
    rect: [cx - w - 14, y, cx + w + 14, y + 34],
    scale: 2,
    min: -1,
    svg: `<radialGradient id="j"><stop offset="0" stop-color="#8a4c30" stop-opacity="${strength.toFixed(2)}"/><stop offset=".55" stop-color="#8a4c30" stop-opacity="${(strength * 0.62).toFixed(2)}"/><stop offset="1" stop-color="#8a4c30" stop-opacity="0"/></radialGradient><ellipse cx="${cx}" cy="${y + 12}" rx="${w + 8}" ry="11.5" fill="url(#j)"/>`,
  };
}

