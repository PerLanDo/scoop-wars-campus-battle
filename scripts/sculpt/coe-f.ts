import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import sharp from 'sharp';
import { band, blend, both, bump, cap, cut, ell, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, tilt, turnY, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Decal, Part, Sculpt, Weight } from './mesh.ts';
import { makeBuilder, makeWeaponHelper, type Builder } from './parts.ts';
import { brushes } from './sheet.ts';

/*
 * Heavy Breaker, both genders. The two sheets show the same outfit; the female one is the only one that is not covered by the
 * launcher, so jacket, arms, trousers and boots are measured and painted from it. coe-m.ts builds the same body stretched to the
 * male's measured widths and heights (see `Fit`) and has its own head.
 */
type Pt = [number, number];
const CX = 160, BACK = 839, AZ = 626, SOLE = 692;
export const C = {
  RED: '#a5282d', RED_DK: '#6d161b', CREAM: '#dcd3c4', SHIRT: '#322f2d', PANTS: '#3f3d3b', STEEL: '#8d8f92', STEEL_DK: '#55565a', DARK: '#4a4c50', BRASS: '#b08440', BRASS_LT: '#dcb56a',
  LEATHER: '#79522c', LEATHER_DK: '#4d3323', BUCKLE: '#a8813f', PACK: '#80674f', EMBER: '#ff7a2a', GLOW: '#ff5a2c', HOT: '#ffcf6a',
};

// ---------------------------------------------------------------- tools
/** Flat-ended cylinder or cone between two points. */
export const cyl = (a: V3, b: V3, ra: number, rb = ra, e = 1): Solid => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), n = d.map((v) => v / l), r = Math.max(ra, rb);
  return {
    f: (x, y, z) => {
      const p = [x - a[0], y - a[1], z - a[2]], t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2], q = Math.hypot(p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t);
      const u = q - lerp(ra, rb, Math.max(0, Math.min(1, t / l))) + e, v = Math.abs(t - l / 2) - l / 2 + e;
      return Math.min(Math.max(u, v), 0) + Math.hypot(Math.max(u, 0), Math.max(v, 0)) - e;
    },
    b: [0, 1, 2].map((k) => Math.min(a[k], b[k]) - r).concat([0, 1, 2].map((k) => Math.max(a[k], b[k]) + r)) as Solid['b'],
  };
};
/** Part of a sheet as a picture for `svg` decals. */
const piece = async (sheet: string, x: number, y: number, w: number, h: number) => ({ x, y, w, h, uri: `data:image/png;base64,${(await sharp(`assets/sheets/${sheet}.jpg`).extract({ left: x, top: y, width: w, height: h }).png().toBuffer()).toString('base64')}` });
type Piece = Awaited<ReturnType<typeof piece>>;
/** Paint from a sheet's enlarged panel. `m` is the SVG matrix from panel to part coordinates; `clip` is in part coordinates, its edge softened by `soft`. */
const panel = (view: Decal['view'], rect: Decal['rect'], p: Piece, m: number[], clip: Pt[] | [number, number, number], soft: number, o: Partial<Decal>): Decal => ({
  view, rect, ...o, svg: `<defs><filter id="b" filterUnits="userSpaceOnUse" x="${rect[0] - 9}" y="${rect[1] - 9}" width="${rect[2] - rect[0] + 18}" height="${rect[3] - rect[1] + 18}"><feGaussianBlur stdDeviation="${soft}"/></filter>
  <mask id="m" maskUnits="userSpaceOnUse" x="${rect[0]}" y="${rect[1]}" width="${rect[2] - rect[0]}" height="${rect[3] - rect[1]}">${Array.isArray(clip[0]) ? `<polygon points="${(clip as Pt[]).map((q) => q.join()).join(' ')}"` : `<circle cx="${clip[0]}" cy="${clip[1]}" r="${clip[2]}"`} fill="#fff" filter="url(#b)"/></mask></defs>
  <g mask="url(#m)"><image transform="matrix(${m.join(' ')})" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" href="${p.uri}"/></g>`,
});
/** Turns "sheet to panel" [a, b, c, d, e, f] (x' = ax + cy + e, y' = bx + dy + f) around, moving the result by dx, dy. */
const back = ([a, b, c, d, e, f]: number[], dx = 0, dy = 0) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k + dx, (b * e - a * f) / k + dy]; };
/** Scale about a panel point placed at a part point. */
const place = (px: number, py: number, x: number, y: number, kx: number, ky = kx) => [kx, 0, 0, ky, x - px * kx, y - py * ky];

/** The face, painted from the FACE panel, which is 1.4 times larger than the figure. */
export const facePaint = async (sheet: string, toPanel: number[], rect: Decal['rect'], clip: Pt[], dx = 0) =>
  panel('front', rect, await piece(sheet, 1090, 105, 200, 200), back(toPanel, dx), clip, 1.9, { min: 0.5, scale: 7 });

/** Brass goggles with glowing lenses, centers `gx` left and right of the middle. Lens paint comes from the FACE panel at `lens`. */
export const goggles = async (B: Builder, sheet: string, y: number, z: number, gx: number, r: number, lens: [Pt, Pt], lensR: number) => {
  const { add, cx } = B, pic = await piece(sheet, 1085, 135, 180, 80);
  for (const [k, s] of [[0, -1], [1, 1]] as const) {
    const at = (t: number): V3 => [cx + s * (gx - t * 0.1), y + t * 0.3, z - t], x = cx + s * gx, side = (a: number, b: number, ra: number, rb: number, e = 1) => cyl(at(b), at(a), rb, ra, e);
    const art = panel('front', [x - r - 2, y - r - 2, x + r + 2, y + r + 2], pic, place(...lens[k], x, y, (r - 0.4) / lensR), [x, y, r], 0.4, { min: 0.9, scale: 7, glow: 0.45 });
    add(side(3, 20, r - 0.5, r - 2.5, 2), C.LEATHER, 'head', { step: 1, rough: 0.5, metal: 0.2, errLo: 0.8 });
    add(cut(side(0, 5, r, r, 1.6), side(-3, 1.8, r - 3.4, r - 3.4, 0.5)), C.BRASS_LT, 'head', { step: 0.8, rough: 0.3, metal: 0.25, errLo: 0.6, decals: [art] });
    add(union(side(7.5, 10, r + 0.6, r + 0.3), side(13, 15.5, r - 0.3, r - 0.7)), C.BRASS, 'head', { step: 0.8, rough: 0.32, metal: 0.35, far: false });
    add(ell([x, y + 0.6, z - 2], [r - 3, r - 3, 2.8]), C.EMBER, 'head', { step: 0.8, glow: 0.35, rough: 0.12, errLo: 0.6, decals: [art] });
  }
  add(rbox([cx, y + 1, z - 5], [gx - r + 3, 4, 2.6], 1.4), C.LEATHER, 'head', { step: 1, rough: 0.6 });
};

// ---------------------------------------------------------------- body and weapon, shared with coe-m
/** Moves the measured body: widths and depths by `kx`, `kz` about the axes, heights by `up` above the hem (y 420) and `low` below it. */
export interface Fit { name: string; skin: string; /** Crest on the DETAIL panel: center and ring radius. */ crest: { sheet: string; x: number; y: number; r: number }; cx: number; back: number; az: number; kx: number; kz: number; up: number; low: number }
const W0 = 1344, H0 = 756, HEM = 420;
/** Writes a generated sheet to the temporary folder and returns its name for `brushes`. */
const keep = (name: string, png: Buffer) => {
  const dir = join(tmpdir(), 'scoop-sculpt'); mkdirSync(dir, { recursive: true });
  const file = join(dir, name), part = `${file}-${process.pid}`; writeFileSync(part, png); renameSync(part, `${file}.jpg`);
  return relative('assets/sheets', file);
};
type Layer = { left: number; top: number; input: Buffer };
const canvas = (layers: Layer[]) => sharp({ create: { width: W0, height: H0, channels: 3, background: '#eef2f5' } }).composite(layers).png().toBuffer();
/** The female sheet stretched to another figure's measures, still with the side view facing left. */
const stretch = async (src: Buffer | string, t: Fit) => {
  const layers: Layer[] = [];
  for (const [c, to, half, k] of [[CX, t.cx, 105, t.kx], [AZ, t.az, 94, t.kz], [BACK, t.back, 105, t.kx]]) for (const [y0, y1, ky] of [[255, HEM, t.up], [HEM, 700, t.low]]) {
    const w = Math.round(half * 2 * k), h = Math.round((y1 - y0) * ky);
    layers.push({ left: Math.round(to - half * k), top: y0 < HEM ? HEM - h : HEM, input: await sharp(src).extract({ left: c - half, top: y0, width: half * 2, height: y1 - y0 }).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer() });
  }
  return canvas(layers);
};

export async function addBody(B: Builder, t: Fit) {
  // Everything below is in the female sheet's pixels; these carry it over to `t`.
  const same = t.kx === 1 && t.up === 1, X = (x: number) => t.cx + (x - CX) * t.kx, Y = (y: number) => HEM + (y - HEM) * (y < HEM ? t.up : t.low), Z = (z: number) => t.az + (z - AZ) * t.kz;
  const ix = (x: number) => CX + (x - t.cx) / t.kx, iy = (y: number) => HEM + (y - HEM) / (y < HEM ? t.up : t.low), iz = (z: number) => AZ + (z - t.az) / t.kz;
  const fit = (s: Solid): Solid => same ? s : { f: (x, y, z) => s.f(ix(x), iy(y), iz(z)), b: [X(s.b[0]), Y(s.b[1]), Z(s.b[2]), X(s.b[3]), Y(s.b[4]), Z(s.b[5])] };
  const bone = (w: Part['w']): Part['w'] => same || typeof w === 'string' ? w : (x, y, z) => w(ix(x), iy(y), iz(z));
  const add = (s: Solid, c: string, w: Part['w'], o: Partial<Part> = {}) => B.add(fit(s), c, bone(w), o), pair = (s: Solid, c: string, w: (k: 'L' | 'R') => Part['w'], o: Partial<Part> = {}) => B.pair(fit(s), c, (k) => bone(w(k)), o);
  // Spare sheet: what the female sheet does not show, moved onto her figure. The backpack from behind and the belt pouches from the side.
  const extra = await canvas([
    { left: 781, top: 278, input: await sharp('assets/sheets/coe-m.jpg').extract({ left: 905, top: 278, width: 116, height: 124 }).png().toBuffer() },
    { left: 603, top: 414, input: await sharp('assets/sheets/coe-m.jpg').extract({ left: 695, top: 414, width: 65, height: 52 }).flop().png().toBuffer() },
  ]);
  const make = (name: string) => {
    const b = brushes(name, t.cx, t.az, t.back, true), wrap = (go: typeof b.front, h: (v: number) => number) => (r: Decal['rect'], o: Parameters<typeof b.front>[1] = {}) => {
      const list = (p?: Pt[][]) => p?.map((q) => q.map(([a, y]) => [h(a), Y(y)] as Pt));
      return go([h(r[0]), Y(r[1]), h(r[2]), Y(r[3])], { ...o, ...(o.clip && { clip: list(o.clip) }), ...(o.hide && { hide: list(o.hide) }) });
    };
    return { front: wrap(b.front, X), back: wrap(b.back, (x) => t.back + (x - BACK) * t.kx), side: wrap(b.side, (s) => t.az + (s - AZ) * t.kz) };
  };
  const { front, back, side } = make(same ? 'coe-f' : keep(`${t.name}-body`, await stretch('assets/sheets/coe-f.jpg', t)));
  const spare = make(keep(`${t.name}-spare`, same ? extra : await stretch(extra, t)));
  const x0 = (x: number) => Math.abs(x - CX), G = makeBuilder(CX, BACK, AZ), armW = G.armW(306, 378), legW = G.legW(478, 548), pantsW = G.pantsW(478, 548);
  const flipX = (p: Pt[], c = CX) => p.map(([x, y]) => [2 * c - x, y] as Pt);

  // Neck and shirt, seen in the open jacket
  add(loft([[256, CX, 15, 612, 642], [282, CX, 16, 612, 643], [298, CX, 22, 610, 651], [312, CX, 26, 608, 652]], 3), t.skin, (_x, y) => ['chest', 'head', smooth(290, 262, y)], { step: 1.4, rough: 0.6, decals: [front([136, 272, 184, 306], { min: 0.8, fade: 3, scale: 4, clip: [[[148, 279], [172, 279], [173, 290], [170, 298], [160, 301], [150, 298], [147, 290]]] })] });
  const torso = loft([[283, CX, 34, 606, 636], [294, CX, 47, 600, 648], [308, CX, 53, 595, 664], [326, CX, 53.5, 592, 676], [345, CX, 53, 591, 680], [370, CX, 53.5, 590, 680.5], [388, CX, 56.5, 589, 683], [400, CX, 54.5, 590, 682], [408, CX, 52, 593, 679], [420, CX, 51, 594, 677]], 4);
  const open: F = (x, y, z) => Math.max(x0(x) - lerp(10.5, 20.5, (y - 308) / 112), 640 - z);
  add(both(inflate(torso, -3.5), { f: (x, y, z) => Math.max(lerp(300, 292, smooth(4, 13, x0(x))) - y, x0(x) - 28, 630 - z) }, 1), C.SHIRT, 'chest', { step: 1.5, rough: 0.9, decals: [front([130, 290, 190, 426], { min: 0.6, clip: [[[148, 301], [160, 303], [172, 301], [168, 310], [174, 360], [179, 412], [141, 412], [146, 360], [152, 310]]] })] });
  const jacketL: Pt[] = [[170, 304], [184, 298], [187, 306], [182, 320], [179, 331], [182, 341], [192, 346], [203, 346], [211, 358], [213, 376], [216, 390], [211, 403], [211, 421], [181, 424], [177, 380], [171, 330]];
  const jacketR: Pt[] = [[150, 304], [136, 298], [131, 306], [129, 316], [122, 320], [121, 344], [109, 358], [107, 376], [104, 390], [109, 403], [109, 421], [137, 424], [142, 380], [148, 330]];
  add(cut(torso, { f: open }, 1.5), C.RED, 'chest', { step: 1.4, rough: 0.55, err: 0.26, errLo: 2, decals: [
    front([100, 280, 220, 426], { min: 1.15, scale: 3.5, clip: [jacketL, jacketR] }),
    back([779, 280, 899, 426], { min: 0.6, scale: 1.5, clip: [[[808, 284], [870, 284], [880, 310], [891, 322], [890, 360], [894, 392], [888, 404], [790, 404], [784, 392], [788, 360], [787, 322], [798, 310]]] })] });
  const hem = loft([[405, CX, 54, 591, 681.5], [422, CX, 52.5, 592, 679]], 2);
  add(cut(cut(hem, inflate(hem, -5)), { f: open }, 1), C.RED, 'chest', { step: 1.2, rough: 0.7, errLo: 1.1, decals: [
    front([102, 402, 218, 425], { min: 1.7, scale: 4, clip: [[[109, 407], [139, 409], [137, 423], [109, 420]], [[211, 407], [179, 409], [182, 423], [211, 420]]] }),
    back([779, 402, 899, 425], { min: 1.7, scale: 3, clip: [[[790, 403], [889, 403], [889, 419], [789, 419]]] }), side([565, 402, 668, 425], { scale: 3, clip: [[[590, 405], [610, 405], [610, 420], [590, 420]]] })] });
  for (const s of [-1, 1]) add(strand([302, 325, 350, 380, 408, 421].map((y) => { const x = CX + s * lerp(10.5, 20.5, (y - 308) / 112); let z = 700; while (torso.f(x, Math.min(y, 419), z) > -0.4 && z > 640) z -= 0.5; return [x, y, z, 1.5] as [number, number, number, number]; }), 3), '#b9b7b4', 'chest', { step: 0.9, rough: 0.4, metal: 0.3, errLo: 1.2 });

  // Standing collar, open at the throat
  const ring = loft([[262, CX, 27.5, 610, 652], [282, CX, 30.5, 604, 657], [308, CX, 39, 596, 666]], 1);
  const lip: F = (_x, y, z) => 264.5 + Math.max(0, z - 612) * 0.36 - y, gap: F = (x, y, z) => (z > 640 ? lerp(22, 9, smooth(268, 304, y)) - x0(x) : -9);
  add(both(cut(ring, inflate(ring, -4)), { f: (x, y, z) => Math.max(lip(x, y, z), gap(x, y, z)) }, 2), C.RED_DK, 'chest', { step: 1, rough: 0.7, errLo: 1, decals: [
    front([118, 262, 202, 310], { min: 1.3, fade: 1.5, scale: 5, clip: [[[180, 268], [187, 272], [189, 284], [195, 294], [178, 303], [174, 300], [176, 288], [182, 279]], [[140, 268], [133, 272], [131, 284], [125, 294], [142, 303], [146, 300], [144, 288], [138, 279]]] }),
    back([800, 260, 878, 296], { min: 1.7, scale: 4, clip: [[[818, 265], [860, 265], [867, 279], [811, 279]]] }), side([588, 260, 660, 312], { scale: 4, clip: [[[640, 264], [646, 266], [648, 278], [630, 280], [608, 292], [600, 304], [596, 303], [597, 291], [608, 280], [622, 271]]] })] });

  // Crest on the heart side, from the DETAIL panel
  const { crest } = t, cy = 330, cx = 192, cr = 11;
  add(both(union(cyl([cx, cy, 640], [cx, cy, 700], cr, cr, 0.5), slab([[cx - 7, cy - 7], [cx - 1, cy - 17], [cx + 7, cy - 10], [cx + 9, cy - 5]], 'z', 640, 700, 0.5)), { f: (x, y, z) => Math.abs(torso.f(x, y, z)) - 1.5 }), C.RED, 'chest', { step: 0.8, rough: 0.5, errLo: 0.6, decals: [
    panel('front', [X(cx - 14), Y(cy - 19), X(cx + 14), Y(cy + 13)], await piece(crest.sheet, crest.x - 35, crest.y - 45, 70, 78), place(crest.x, crest.y, X(cx), Y(cy), (cr * t.kx) / crest.r, (cr * (Y(cy + 1) - Y(cy))) / crest.r), [[X(cx - 13), Y(cy - 18)], [X(cx + 13), Y(cy - 18)], [X(cx + 13), Y(cy + 12)], [X(cx - 13), Y(cy + 12)]], 0.3, { min: 0.3, scale: 7, glow: 0.3 })] });

  // Backpack straps with buckles
  const strapArt = [front([100, 296, 220, 372], { min: 0.6, scale: 3.5, clip: [[[205, 316], [212, 316], [212, 338], [211, 356], [206, 342]], [[115, 316], [108, 316], [108, 338], [109, 356], [114, 342]]] })];
  pair(band(torso, 2.2, (x, y, z) => Math.max(Math.abs(x - lerp(210, 212, smooth(330, 362, y))) - 5.5, 296 - y, y - 366, 645 - z)), C.LEATHER, () => 'chest', { step: 1.1, rough: 0.7, errLo: 1, decals: strapArt });
  pair(both(cut(slab([[203, 317], [216, 317], [216, 335], [203, 335]], 'z', 648, 690, 1.5), slab([[206, 321], [213, 321], [213, 331], [206, 331]], 'z', 600, 700, 0.5)), { f: (x, y, z) => Math.abs(torso.f(x, y, z)) - 3.2 }), C.BUCKLE, () => 'chest', { step: 0.9, rough: 0.35, metal: 0.35, errLo: 0.9 });

  // Backpack: main bag, front pocket, side pockets, crest
  const packArt = [spare.back([781, 280, 897, 402], { min: 0.9, scale: 4, trim: 2.2, hide: [[[815, 300], [824, 286], [840, 280], [858, 288], [865, 306], [865, 332], [852, 346], [827, 346], [814, 332]]], clip: [[[806, 299], [858, 299], [866, 308], [876, 314], [880, 352], [888, 356], [887, 388], [880, 390], [876, 400], [802, 400], [798, 390], [792, 386], [792, 354], [799, 350], [806, 345]]] }), side([654, 284, 712, 402], { scale: 2.5, trim: 2.2, clip: [[[664, 290], [676, 288], [690, 296], [695, 345], [693, 386], [686, 397], [664, 396]]] })];
  const bag = loft([[288, CX, 31, 572, 596], [294, CX, 38, 562, 598], [308, CX, 41, 557, 598], [350, CX, 41.5, 555, 598], [382, CX, 41.5, 556, 598], [398, CX, 37, 562, 598]], 4);
  add(bag, C.PACK, 'chest', { step: 1.4, rough: 0.8, errLo: 1.6, decals: packArt });
  add(both(bag, { f: (_x, y, z) => Math.max(y - lerp(338, 326, smooth(560, 598, z)), 0) }).f ? band(bag, 2.4, (x, y, z) => Math.max(y - 332, z - 588)) : bag, C.PACK, 'chest', { step: 1.3, rough: 0.8, errLo: 1.4, decals: packArt });
  add(loft([[343, CX, 31, 547, 560], [349, CX, 33, 545, 560], [368, CX, 32.5, 545, 560], [371, CX, 30, 547.5, 560], [388, CX, 29.5, 547.5, 560]], 2), C.PACK, 'chest', { step: 1.2, rough: 0.8, errLo: 1.3, decals: packArt });
  pair(loft([[350, CX + 44, 5, 564, 590], [356, CX + 44.5, 5.5, 562, 592], [388, CX + 44.5, 5, 562, 592]], 2.5), C.PACK, () => 'chest', { step: 1.3, rough: 0.8, errLo: 1.4, decals: [...packArt, side([654, 340, 702, 392], { scale: 3, clip: [[[666, 346], [690, 346], [690, 385], [666, 385]]] })] });
  add(both(union(cyl([CX, 320, 540], [CX, 320, 566], 24, 24, 0.5), slab([[822, 312], [829, 299], [834, 297], [839, 284.5], [849, 296], [852, 303], [857, 299], [860, 312]].map(([x, y]) => [CX + BACK - x, y] as Pt), 'z', 540, 566, 0.5)), { f: (x, y, z) => Math.abs(bag.f(x, y, z)) - 4.4 }), C.RED, 'chest', { step: 1, rough: 0.5, errLo: 0.8, decals: [spare.back([811, 280, 867, 347], { min: 0.8, scale: 5, glow: 0.3, trim: 1 })] });

  // Sleeves
  const sleeve = bump(loft([[290, CX + 52, 14, 602, 638], [306, CX + 57, 18, 595, 640], [324, CX + 59.5, 19, 592, 639], [342, CX + 65, 20, 590, 637], [362, CX + 71, 20.5, 589, 635], [380, CX + 76.5, 20.5, 589, 636], [398, CX + 83, 20.5, 595, 641], [410, CX + 86.5, 20.5, 599, 642], [420, CX + 88, 17, 606, 642]], 4), (x, y, z) => 0.8 * Math.sin(y * 0.26 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * smooth(350, 380, y));
  const slvF: Pt[] = [[216, 322], [220, 321], [226, 340], [236, 352], [246, 355], [252, 366], [254, 385], [264, 404], [262, 414], [242, 415], [229, 420], [228, 406], [221, 390], [214, 374], [214, 340]];
  const slvB: Pt[] = [[780, 322], [777, 340], [766, 353], [750, 363], [741, 386], [734, 404], [738, 417], [766, 424], [771, 405], [779, 390], [787, 364], [786, 330], [781, 316]];
  const pads: Pt[] = [[748, 360], [774, 360], [776, 390], [760, 400], [744, 391]];
  const armArt = [
    front([208, 294, 272, 426], { min: 1.8, clip: [slvF] }), front([48, 294, 112, 426], { min: 1.8, mirror: true, clip: [slvF] }),
    back([729, 294, 793, 426], { min: 1.8, clip: [slvB], hide: [pads] }), back([885, 294, 949, 426], { min: 1.8, mirror: true, clip: [slvB], hide: [pads] }),
    side([606, 290, 668, 426], { clip: [[[616, 338], [618, 345], [630, 353], [654, 353], [660, 358], [648, 374], [650, 392], [654, 402], [648, 414], [636, 418], [614, 412], [613, 402], [619, 384], [615, 350]]] })];
  pair(sleeve, C.CREAM, armW, { step: 1.4, rough: 0.65, err: 0.28, errLo: 2, decals: armArt });
  const patch: F = (_x, y, z) => Math.max(Math.abs(z - lerp(616, 611, smooth(300, 340, y))) - lerp(20, 13.5, smooth(300, 340, y)), y - 345 + Math.max(0, Math.abs(z - 612) - 9) * 0.8, 218 - _x, 297 - y);
  pair(band(sleeve, 1.2, patch), C.RED, armW, { step: 1.1, rough: 0.55, errLo: 1.2 });
  pair(band(sleeve, 2.4, (x, y, z) => Math.max(Math.abs(z - 612) - 10.5, Math.abs(y - 328) - 7.5, 218 - x)), C.LEATHER, armW, { step: 1, rough: 0.6, far: false, decals: [side([624, 316, 656, 340], { min: 0, scale: 4, clip: [[[630, 322], [650, 321], [651, 335], [631, 336]]] })] });
  const elbowPad: Pt[] = [[225, 364], [240, 360], [253, 372], [254, 384], [250, 392], [239, 398], [226, 388]];
  pair(both(cut(inflate(sleeve, 3.4), inflate(sleeve, -1)), slab(elbowPad, 'z', 570, 612, 1), 1), C.STEEL, armW, { step: 1, rough: 0.4, metal: 0.25, errLo: 1, decals: [
    back([737, 354, 783, 402], { min: 0.9, scale: 4, clip: [[[747, 372], [759, 361], [773, 366], [773, 387], [760, 397], [748, 390]]] }), back([895, 354, 941, 402], { min: 0.9, scale: 4, clip: [[[931, 372], [919, 361], [905, 366], [905, 387], [918, 397], [930, 390]]] }),
    side([644, 356, 670, 402], { scale: 4, clip: [[[650, 379], [656, 363], [663, 364], [664, 384], [658, 396], [653, 393]]] })] });

  // Riveted steel shoulder guards: an arched plate over the shoulder, sloping outward
  const px = 215, py = 288, pz = 618, arch = (r: number): F => (_x, y, z) => { const v = Math.min(0, y - py - 31), w = z - pz; return (Math.hypot(v / 32, w / 31) - 1) * 30 - r; };
  const plate = (lo: number, hi: number, out: number, inn: number, bot = 316): Solid => tilt(both({ f: (x, y, z) => Math.max(Math.abs(x - (lo + hi) / 2) - (hi - lo) / 2, -arch(inn)(x, y, z)), b: [lo, py - 8, pz - 40, hi, bot, pz + 40] }, { f: (x, y, z) => Math.max(arch(out)(x, y, z), y - bot) }, 1.6), px, py, 0.44);
  const padF: Pt[] = [[197, 280], [204, 281], [216, 286], [230, 295], [226, 305], [220, 313], [199, 308], [196, 296]];
  const padArt = [front([188, 272, 240, 322], { min: 1.75, scale: 4, trim: 2.2, clip: [padF] }), front([80, 272, 132, 322], { min: 1.75, scale: 4, trim: 2.2, clip: [flipX(padF)] }),
    back([759, 272, 811, 322], { min: 1.75, scale: 4, trim: 2.2, mirror: true, clip: [[[878, 280], [886, 281], [896, 286], [911, 296], [908, 306], [900, 316], [873, 309], [872, 298]]] }), back([867, 272, 919, 322], { min: 1.75, scale: 4, trim: 2.2, clip: [[[878, 280], [886, 281], [896, 286], [911, 296], [908, 306], [900, 316], [873, 309], [872, 298]]] })];
  const padW = (s: 'L' | 'R') => (): ReturnType<Weight> => ['chest', `arm${s}`, 0.55];
  pair(plate(196, 236, 2.6, -1.8), C.STEEL, padW, { step: 1.1, rough: 0.38, metal: 0.25, errLo: 0.9, decals: padArt });
  pair(union(plate(196, 200, 3.8, 1), plate(231.5, 236, 3.8, 1)), C.STEEL, padW, { step: 0.9, rough: 0.36, metal: 0.25, far: false });
  pair(union(...[-0.75, 0, 0.75].map((a) => tilt(ell([px + 1, py + 31 - Math.cos(a) * 35, pz + Math.sin(a) * 34], [3.4, 2.8, 3.4]), px, py, 0.44))), '#a9abae', padW, { step: 0.8, rough: 0.35, metal: 0.3, errLo: 0.9 });

  // Cuffs, gloves with wrist plate, bare fingers
  pair(loft([[415, CX + 88, 16, 608, 643], [426, CX + 91, 15.5, 609, 644], [440, CX + 92, 14, 612, 645]], 2.5), C.RED, (s) => `fore${s}`, { step: 1.1, rough: 0.7, errLo: 1.2, decals: [
    front([232, 412, 272, 443], { min: 1.7, scale: 4, clip: [[[238, 418], [262, 416], [264, 434], [242, 438]]] }), front([48, 412, 88, 443], { min: 1.7, scale: 4, mirror: true, clip: [[[238, 418], [262, 416], [264, 434], [242, 438]]] }),
    back([730, 412, 768, 443], { min: 1.7, clip: [[[737, 423], [763, 426], [760, 439], [736, 434]]] }), back([910, 412, 948, 443], { min: 1.7, clip: [[[941, 423], [915, 426], [918, 439], [942, 434]]] }), side([602, 412, 648, 443], { scale: 4, clip: [[[614, 422], [622, 421], [641, 427], [638, 440], [612, 434]]] })] });
  const hx = CX + 93, handArt = [side([596, 434, 642, 492], { min: 0.5, scale: 4, clip: [[[610, 441], [635, 443], [634, 462], [632, 476], [606, 473], [602, 466], [606, 450]]] }), front([232, 434, 272, 492], { min: 1.5, scale: 3, fade: 1, clip: [[[242, 440], [255, 440], [258, 458], [264, 461], [261, 473], [250, 468], [243, 458], [238, 456]]] })];
  pair(blend(4, loft([[436, hx - 1, 11, 613, 643], [450, hx + 1, 12.5, 612, 648], [466, hx + 2, 11.5, 613, 650], [474, hx + 1, 9.5, 615, 650]], 3), cap([hx - 8, 450, 643], [hx - 14, 460, 648], 5.4, 5)), C.LEATHER_DK, (s) => `fore${s}`, { step: 1, rough: 0.75, err: 0.22, errLo: 1.6, decals: handArt });
  pair(rbox([hx + 13, 450.5, 630], [2.6, 10, 13], 1.2), C.STEEL, (s) => `fore${s}`, { step: 0.9, rough: 0.4, metal: 0.25, errLo: 0.9, decals: [side([606, 438, 640, 464], { min: 0.8, scale: 5, clip: [[[609, 443], [634, 444], [632, 461], [608, 458]]] })] });
  for (const [k, dz] of [-13.5, -4.6, 4.4, 13].entries()) {
    const z = 632 + dz, r = k === 0 ? 3.9 : 4.5;
    pair(cap([hx + 5, 468, z], [hx + 4, 475, z + 1], r + 0.7), C.LEATHER_DK, (s) => `fore${s}`, { step: 0.9, rough: 0.75, errLo: 1.3 });
    pair(strand([[hx + 4, 476, z + 1, r + 0.2], [hx + 1, 483, z + 2, r + 0.1], [hx - 5, 482, z + 2, r], [hx - 6, 477, z + 1, r - 0.3]], 3), t.skin, (s) => `fore${s}`, { step: 0.9, rough: 0.62, errLo: 0.8 });
    pair(ell([hx + 9.6, 466, z], [2, 2.6, 2.4]), C.BRASS_LT, (s) => `fore${s}`, { step: 0.8, rough: 0.35, metal: 0.3, far: false });
  }
  pair(strand([[hx - 13, 459, 647, 4.6], [hx - 15, 467, 650, 4.2], [hx - 14, 474, 649, 3.4]], 3), t.skin, (s) => `fore${s}`, { step: 0.9, rough: 0.62, errLo: 0.8 });

  // Trousers with cargo pockets, knee straps and steel knee pads
  const leg = loft([[450, CX + 28, 29, 594, 668], [478, CX + 32, 29.5, 600, 665], [500, CX + 34.5, 26, 602, 662], [520, CX + 36, 24.5, 603, 658], [534, CX + 37.5, 24, 603, 656], [546, CX + 40.5, 20.5, 602, 652], [560, CX + 42, 21, 597, 647], [576, CX + 43, 24.5, 591, 641], [592, CX + 44.5, 23.5, 591, 640], [600, CX + 45, 21, 592, 637], [608, CX + 46, 18, 594, 633]], 5);
  const seat = loft([[418, CX, 47, 595, 669], [440, CX, 51, 593, 669], [458, CX, 57, 594, 668], [474, CX, 54, 599, 666], [485, CX, 40, 609, 655]], 5);
  const legs = blend(7, seat, leg, { f: (x, y, z) => leg.f(2 * CX - x, y, z), b: [2 * CX - leg.b[3], leg.b[1], leg.b[2], 2 * CX - leg.b[0], leg.b[4], leg.b[5]] });
  const legF: Pt[] = [[161, 438], [199, 440], [200, 463], [212, 468], [209, 480], [211, 515], [222, 524], [223, 540], [224, 556], [229, 574], [229, 590], [225, 604], [188, 602], [181, 580], [182, 556], [174, 534], [174, 512], [162, 477]];
  const legR = flipX(legF), chain: Pt[][] = [[[185, 430], [206, 430], [206, 488], [185, 488]], [[120, 430], [138, 430], [138, 486], [118, 486]]];
  const kneeF: Pt[] = [[191, 531], [212, 527], [220, 534], [221, 552], [216, 569], [206, 572], [196, 568], [189, 550]];
  add(legs, C.PANTS, pantsW, { step: 1.6, rough: 0.88, err: 0.34, errLo: 2, decals: [
    front([90, 418, 230, 610], { min: 1.2, clip: [legF, legR], hide: [...chain, kneeF, flipX(kneeF)] }),
    back([769, 418, 909, 610], { min: 1.2, clip: [[[790, 446], [840, 432], [888, 444], [896, 470], [898, 520], [896, 536], [896, 556], [904, 574], [904, 594], [896, 605], [864, 602], [858, 580], [861, 556], [858, 534], [853, 520], [840, 477], [837, 477], [826, 520], [820, 534], [818, 556], [820, 580], [816, 602], [782, 605], [773, 594], [773, 574], [781, 556], [781, 536], [780, 520], [783, 470]]] }),
    side([578, 418, 666, 610], { inner: true, min: 0.5, clip: [[[620, 522], [644, 522], [647, 535], [645, 541], [646, 552], [656, 566], [659, 580], [659, 602], [620, 604], [615, 590], [617, 572], [620, 556]], [[641, 440], [656, 440], [656, 462], [648, 480], [646, 510], [641, 510]]] })] });
  const pocketArt = [side([598, 464, 644, 526], { min: 0.6, scale: 3, clip: [[[606, 492], [636, 488], [638, 519], [606, 519]]] }), front([205, 464, 232, 526], { min: 1.2, scale: 3, clip: [[[209, 474], [219, 470], [225, 487], [226, 512], [220, 518], [212, 514]]] }), front([88, 464, 115, 526], { min: 1.2, scale: 3, clip: [[[111, 474], [101, 470], [96, 487], [96, 512], [101, 518], [108, 514]]] })];
  pair(union(rbox([CX + 60, 494, 630], [5.5, 25, 17], 3), rbox([CX + 61.5, 478, 630], [6, 9.5, 18], 3)), C.PANTS, (s) => `thigh${s}`, { step: 1.2, rough: 0.85, errLo: 1.5, decals: pocketArt });
  pair(band(legs, 2, (x, y) => Math.max(Math.abs(y - 547 + (x - CX - 40) * -0.02) - 7.5, CX + 8 - x)), C.LEATHER_DK, legW, { step: 1.2, rough: 0.7, errLo: 1, decals: [back([769, 534, 909, 562], { min: 1.2, clip: [[[781, 541], [820, 542], [818, 556], [781, 552]], [[858, 542], [896, 541], [896, 552], [861, 556]]] })] });
  const knee = both(slab(kneeF, 'z', 628, 672, 1), { f: (x, y, z) => { const d = inflate(leg, 0).f(x, y, z); return Math.max(d - 6, -d - 1); } }, 2);
  pair(knee, C.STEEL, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.4, metal: 0.25, errLo: 0.9, decals: [front([184, 522, 226, 577], { min: 1.5, scale: 4, trim: 2.4, clip: [kneeF] }), front([94, 522, 136, 577], { min: 1.5, scale: 4, trim: 2.4, clip: [flipX(kneeF)] })] });
  pair(union(...([[197, 541], [214, 538], [200, 561], [213, 562]] as Pt[]).map(([x, y]) => { let z = 680; while (knee.f(x, y, z) > 0 && z > 630) z -= 0.4; return ell([x, y, z], [2.2, 2.2, 1.6]); })), '#a9abae', (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 0.7, rough: 0.35, metal: 0.3, far: false });

  // Belt, buckle, pouches, and the tools hanging from it
  const beltArt = [front([104, 414, 216, 440], { min: 0.9, scale: 4, clip: [[[139, 420], [146, 420], [146, 432], [139, 432]]] }), back([783, 414, 895, 448], { min: 0.9, scale: 3, clip: [[[791, 424], [830, 421], [850, 421], [887, 425], [887, 439], [862, 434], [838, 429], [815, 433], [791, 440]]] })];
  add(band(seat, 2.4, (x, y, z) => Math.abs(y - (z < 620 ? 429 + (x0(x) - 25) * 0.1 : 427)) - 7.5), C.LEATHER, 'hips', { step: 1.2, rough: 0.7, errLo: 1.1, decals: beltArt });
  add(both(slab([[148, 414], [172, 414], [174, 418], [174, 430], [171, 434], [149, 434], [147, 430], [147, 418]], 'z', 650, 690, 1), { f: (x, y, z) => Math.abs(seat.f(x, y, z)) - 6 }, 1), C.BUCKLE, 'hips', { step: 0.9, rough: 0.35, metal: 0.3, errLo: 0.9, decals: [front([142, 410, 179, 438], { min: 0.8, scale: 5, clip: [[[148, 415], [172, 415], [174, 432], [148, 433]]] })] });
  const pouch = (x: number, z: number, h: number, w: number, a: number) => turnY(union(rbox([x, 442, z], [h, 20, w], 3), rbox([x + 1, 432, z], [h + 0.6, 11.5, w + 1], 3)), x, z, a);
  const pouchArt = [front([90, 416, 118, 468], { min: 1.5, scale: 4, clip: [[[98, 423], [114, 424], [112, 461], [95, 459]]] }), front([202, 416, 232, 468], { min: 1.5, scale: 4, clip: [[[207, 424], [222, 422], [228, 456], [226, 459], [207, 460]]] }), back([768, 416, 792, 466], { min: 1.5, scale: 3, clip: [[[776, 423], [789, 424], [786, 460], [774, 458]]] }), back([886, 416, 910, 466], { min: 1.5, scale: 3, clip: [[[902, 423], [889, 424], [892, 460], [904, 458]]] })];
  const pouchSide = (s0: number, s1: number, clip: Pt[]) => spare.side([s0, 414, s1, 468], { min: 0.3, scale: 4, clip: [clip] });
  pair(pouch(CX + 56, 643, 8, 13, 0.25), C.LEATHER, () => 'hips', { step: 1.1, rough: 0.7, errLo: 1.4, decals: [pouchSide(592, 628, [[609, 424], [628, 423], [630, 461], [609, 460]]), ...pouchArt] });
  pair(pouch(CX + 58, 612, 8, 13, -0.15), C.LEATHER, () => 'hips', { step: 1.1, rough: 0.7, errLo: 1.4, decals: [pouchSide(622, 658, [[636, 422], [657, 422], [659, 458], [637, 460]]), ...pouchArt] });
  const zAt = (x: number, y: number, out: number) => { let z = 700; while (legs.f(x, y, z) > out && z > 600) z -= 0.3; return z; };
  const link = (x: number, y: number, w: number, h: number, r: number): Solid => { const z = zAt(x, y, r + 0.8); return union(...[[-1, 0], [1, 0]].map(([s]) => cap([x + s * w, y - h, z], [x + s * w, y + h, z], r)), cap([x - w, y - h, z], [x + w, y - h, z], r), cap([x - w, y + h, z], [x + w, y + h, z], r)); };
  const bit = (x: number, a: number, b: number, r: number, x2 = x): Solid => cap([x, a, zAt(x, a, r + 0.4)], [x2, b, zAt(x2, b, r + 0.4)], r);
  add(union(link(194, 438, 4.4, 5, 1.7), bit(194.5, 441, 452, 1.8), link(195, 457, 4.2, 5.5, 1.7), rbox([196, 464, zAt(196, 464, 2.4)], [7.4, 3, 2.4], 1), link(196, 473, 4.2, 6, 1.7), bit(198, 476, 483, 1.8)), C.BRASS_LT, 'hips', { step: 0.8, rough: 0.35, metal: 0.3, errLo: 1 });
  add(union(link(129, 438, 4.6, 5.5, 1.5)), '#a9abae', 'hips', { step: 0.8, rough: 0.35, metal: 0.3, errLo: 1.4 });
  add(bit(126, 455, 472, 1.8, 123.5), C.LEATHER_DK, 'hips', { step: 0.9, errLo: 0.9 });
  add(union(bit(127, 443, 453, 2.8, 126), bit(123.5, 472, 482, 3.1, 122.5)), C.BRASS, 'hips', { step: 0.8, rough: 0.35, metal: 0.3, errLo: 1.2 });

  // Boots, turned out as drawn
  const BOOT = '#88353a', FX = 208.5, toe = (s: Solid) => turnY(s, FX, 614, 0.26);
  const plan = (g: number): F => (x, _y, z) => { const u = smooth(605, 655, z), c = Math.max(612, Math.min(654, z)); return Math.hypot((x - FX - u) * (21.5 / lerp(18, 23, u)), z - c) - 21.5 - g; };
  const bootArt = [
    front([68, 596, 138, 694], { min: 1.6, scale: 3, clip: [[[94, 598], [138, 602], [133, 640], [134, 676], [118, 684], [106, 692], [74, 690], [74, 676], [84, 660], [94, 640]]] }), front([182, 596, 252, 694], { min: 1.6, scale: 3, clip: [[[230, 598], [187, 602], [193, 640], [192, 676], [205, 684], [214, 692], [250, 690], [248, 676], [239, 660], [229, 640]]] }),
    back([756, 598, 820, 694], { min: 1.7, clip: [[[773, 602], [816, 604], [808, 640], [810, 692], [772, 690], [762, 680], [764, 662], [774, 650]]] }), back([858, 598, 922, 694], { min: 1.7, clip: [[[905, 602], [862, 604], [870, 640], [868, 692], [906, 690], [916, 680], [914, 662], [904, 650]]] }),
    side([570, 596, 666, 696], { inner: true, scale: 3, clip: [[[615, 604], [660, 604], [659, 632], [656, 648], [661, 664], [662, 688], [630, 690], [610, 694], [578, 690], [577, 678], [582, 668], [606, 660], [610, 650], [618, 645], [616, 620]]] })];
  const wrap: Pt[][] = [[[202, 664], [203, 648], [217, 641], [233, 642], [241, 660], [234, 659], [226, 655], [214, 659], [206, 667]], [[118, 664], [117, 648], [103, 641], [87, 642], [79, 660], [86, 659], [94, 655], [106, 659], [114, 667]]];
  bootArt[0].sheet!.hide = bootArt[1].sheet!.hide = wrap.map((q) => q.map(([x, y]) => [X(x), Y(y)] as Pt));
  bootArt[4].sheet!.hide = [[[602, 658], [616, 642], [640, 660], [628, 674]].map(([x, y]) => [t.az + (x - AZ) * t.kz, Y(y)] as Pt)];
  const boot = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.2, rough: 0.5, err: 0.22, errLo: 1.3, decals: bootArt, ...o });
  const shoe = both(blend(8, loft([[606, FX, 20.5, 592, 636], [620, FX, 19.5, 593, 636], [634, FX, 17.5, 595, 635], [650, FX, 17.5, 595, 640], [666, FX, 18, 592, 648], [684, FX, 18.5, 592, 660]], 3), ell([FX + 1, 678, 653], [21, 17, 20.5]), ell([FX, 662, 641], [16, 15, 18])), { f: (_x, y) => y - 681 });
  boot(shoe, BOOT);
  boot(band(shoe, 1.9, (_x, y, z) => Math.max(Math.abs((y - 655) * 0.86 + (z - 631) * 0.5) - 5.6, 614 - z)), C.STEEL, { step: 1, rough: 0.4, metal: 0.25, errLo: 1, decals: [] });
  boot(both(tilt(band(shoe, 3, (_x, y, z) => Math.max(Math.abs(y - 662) - 5, Math.abs(z - 619) - 5, FX + 6 - _x)), FX, 662, 0), { f: () => -9 }), C.STEEL_DK, { step: 0.9, rough: 0.4, metal: 0.25, far: false, decals: [] });
  boot({ f: (x, y, z) => { const a = plan(1)(x, y, z) + 2, b = Math.abs(y - 685) - 7 + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 26, 677, 588, FX + 28, 692.5, 679] }, '#4a3830', { rough: 0.85 });
  const cuff = loft([[601, FX, 22, 591, 638], [617, FX, 21, 592, 637]], 2);
  boot(cut(cuff, { f: (x, y, z) => Math.max(Math.hypot(x - FX, z - 614) - 18, y - 613) }), BOOT);
  boot(band(loft([[606, FX, 20.5, 592, 636], [634, FX, 18, 594.5, 635]], 1), 2.4, (_x, y) => Math.abs(y - 621) - 7), C.LEATHER_DK, { step: 1.1, errLo: 1.1 });
}
/** Coarser battle model: these two carry more gear than the others. */
export const lighten = (B: Builder) => B.parts.forEach((p) => { p.errLo = (p.errLo ?? 3) * 1.45; });

/** The Thu'um launcher, traced from the WEAPON panel, its grip panel point `gu`, `gv` in the right hand. */
export async function addLauncher(B: Builder, sole: number, gu: number, gv: number, k: number) {
  const W = makeWeaponHelper(B.cx, sole, B.axisZ, gu, gv, k, true), { gz, gy, plate } = W, cx = B.cx, art = await piece('coe-f', 1000, 350, 300, 162);
  const add = (s: Solid, c: string, o: Partial<Part> = {}) => B.add(s, c, 'gunR', { step: 1.1, rough: 0.42, err: 0.26, errLo: 1.1, ...o });
  /** Body of rotation along the barrel: [panel x, radius in panel pixels]. */
  const lathe = (v: number, rings: Pt[], flat = 1): Solid => {
    const p = rings.map(([u, r]) => [gz(u), r * k] as Pt).sort((a, b) => a[0] - b[0]), y0 = gy(v), z0 = p[0][0], z1 = p[p.length - 1][0], m = Math.max(...p.map((q) => q[1]));
    return { f: (x, y, z) => { let i = 0; while (i < p.length - 2 && z > p[i + 1][0]) i++; const r = lerp(p[i][1], p[i + 1][1], Math.max(0, Math.min(1, (z - p[i][0]) / (p[i + 1][0] - p[i][0])))); return Math.max((Math.hypot((x - cx) / flat, y - y0) - r) * 0.8 * Math.min(1, flat), z0 - z, z - z1); }, b: [cx - m * Math.max(1, flat), y0 - m, z0, cx + m * Math.max(1, flat), y0 + m, z1] };
  };
  // The panel faces left, so its picture is turned to put the nib forward.
  const paint = (u0: number, v0: number, u1: number, v1: number, clip: Pt[], o: Partial<Decal> = {}) => panel('side', [gz(u1), gy(v0), gz(u0), gy(v1)], art, [-k, 0, 0, k, B.axisZ + gu * k, sole - gv * k], clip.map(([u, v]) => [gz(u), gy(v)] as Pt), 0.35, { min: 0.55, scale: 4, ...o });
  const P = (u: number, v: number, x: number, r: number): [number, number, number, number] => [cx + x * k, gy(v), gz(u), r * k], both2 = (f: (s: number) => Solid) => union(f(1), f(-1));
  // Glowing fountain-pen nib, its slit and breather hole cut in
  const nib = lathe(418, [[1007, 0.4], [1022, 6], [1040, 13], [1059, 24], [1070, 20.5], [1082, 17.5], [1100, 16.5]], 0.72);
  add(nib, '#e88a3a', { glow: 0.55, rough: 0.2, step: 1, errLo: 0.7, decals: [paint(1004, 390, 1102, 446, [[1009, 418], [1032, 408], [1058, 395], [1078, 400], [1098, 402], [1098, 432], [1078, 435], [1060, 441], [1036, 428]], { min: 0.35, scale: 5, glow: 0.75 })] });
  add(both2((s) => ell([cx + s * 15.5 * k, gy(417), gz(1065)], [2.4 * k, 6.5 * k, 6.5 * k])), C.HOT, { glow: 1, step: 0.8, errLo: 0.7 });
  add(cap([cx, gy(395.5), gz(1058)], [cx, gy(401.5), gz(1096)], 1.5 * k), C.HOT, { glow: 1, step: 0.8, errLo: 0.9 });
  add(cap([cx, gy(395.5), gz(1058)], [cx, gy(416), gz(1012)], 1.5 * k, 0.6), C.HOT, { glow: 1, step: 0.8, errLo: 0.9 });
  add(lathe(416, [[1093, 21], [1100, 23], [1108, 23]]), C.GLOW, { glow: 0.95, step: 1 });
  // Steel collar, vented ring with embers behind it, red body, band, tail and brass bell
  add(cut(lathe(415, [[1096, 25], [1099, 28.5], [1104, 30.5], [1118, 30.5], [1123, 28]]), lathe(415, [[1090, 24], [1102, 22]])), C.STEEL, { rough: 0.35, metal: 0.35, decals: [paint(1090, 384, 1126, 448, [[1110, 389], [1121, 391], [1123, 416], [1121, 441], [1110, 443]], { min: 0.8 })] });
  add(rbox([cx, gy(384), gz(1110)], [5 * k, 4 * k, 5 * k], 1), C.STEEL_DK, { rough: 0.4, metal: 0.3 });
  add(lathe(414, [[1118, 25.5], [1144, 25.5]]), '#3a3230', { rough: 0.6, decals: [paint(1118, 386, 1146, 444, [[1125, 391], [1138, 391], [1138, 438], [1125, 438]], { min: 0.8, glow: 0.4 })] });
  add(union(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i + 0.5) * Math.PI / 4; return cap([cx + Math.sin(a) * 25 * k, gy(414) - Math.cos(a) * 25 * k, gz(1127)], [cx + Math.sin(a) * 25 * k, gy(414) - Math.cos(a) * 25 * k, gz(1137)], 2.2 * k); })), '#ff9a3c', { glow: 0.9, step: 0.8, errLo: 1.2 });
  const body: Pt[] = [[1141, 25], [1145, 28], [1150, 27.5], [1218, 27.5], [1262, 25.5], [1268, 23]];
  add(lathe(412, body), C.RED, { step: 1.2, rough: 0.36, metal: 0.1, decals: [paint(1138, 382, 1272, 442, [[1147, 388], [1200, 387], [1216, 392], [1217, 434], [1148, 438]], { scale: 4, min: 0.7 })] });
  add(union(lathe(412, [[1141, 27], [1143, 29], [1148, 29], [1150, 27]]), lathe(412, [[1169, 27], [1170, 28.4], [1173, 28.4], [1174, 27]])), C.RED_DK, { step: 0.9, rough: 0.4, far: false });
  add(lathe(412, [[1217, 27], [1219, 29.5], [1236, 29.5], [1238, 27]]), C.STEEL_DK, { rough: 0.4, metal: 0.3 });
  add(lathe(410, [[1262, 24], [1276, 21], [1284, 21]]), C.RED, { rough: 0.4 });
  add(cut(lathe(410, [[1272, 22], [1276, 25.5], [1292, 28], [1294, 27]]), lathe(410, [[1284, 18], [1300, 24]])), C.BRASS, { rough: 0.3, metal: 0.35 });
  add(lathe(410, [[1282, 20], [1286, 20]]), '#1d1a1a', { rough: 0.9 });
  // Plasma window with brass ends on both sides
  add(both2((s) => ({ ...cap(P(1172, 411, s * 23, 1).slice(0, 3) as V3, P(1206, 411, s * 23, 1).slice(0, 3) as V3, 8.6 * k) })), C.GLOW, { glow: 0.8, step: 0.9, rough: 0.12, decals: [paint(1160, 398, 1220, 424, [[1164, 401], [1212, 401], [1214, 420], [1164, 420]], { min: 0, scale: 5, glow: 0.8 })] });
  add(both2((s) => union(cyl(P(1163, 411, s * 23.5, 1).slice(0, 3) as V3, P(1173, 411, s * 23.5, 1).slice(0, 3) as V3, 10 * k), strand([P(1212, 411, s * 25, 4), P(1226, 413, s * 30, 4.6), P(1244, 413, s * 30, 3.6), P(1258, 411, s * 28, 4.4), P(1264, 410, s * 25, 7)], 3))), C.BRASS, { step: 0.9, rough: 0.3, metal: 0.35, errLo: 1.3 });
  // Canister on top, held by two steel pipes
  add(cyl([cx, gy(369), gz(1166)], [cx, gy(369), gz(1200)], 10.5 * k), C.GLOW, { glow: 0.85, step: 0.9, rough: 0.12, decals: [paint(1160, 356, 1206, 382, [[1168, 360], [1198, 360], [1198, 379], [1168, 379]], { min: 0.6, scale: 5, glow: 0.85 })] });
  add(union(cyl([cx, gy(369), gz(1153)], [cx, gy(369), gz(1169)], 10 * k, 12.4 * k, 2), cyl([cx, gy(369), gz(1197)], [cx, gy(369), gz(1212)], 12.4 * k, 9 * k, 2), rbox([cx, gy(384), gz(1144)], [7 * k, 2 * k, 8 * k], 1), rbox([cx, gy(384), gz(1223)], [7 * k, 2.4 * k, 6 * k], 1)), C.BRASS, { step: 0.9, rough: 0.3, metal: 0.35, errLo: 1 });
  add(union(strand([P(1155, 368, 0, 5), P(1146, 368, 0, 5), P(1142, 374, 0, 5), P(1142, 385, 0, 5)], 3), strand([P(1209, 367, 0, 5), P(1220, 368, 0, 5), P(1224, 375, 0, 5), P(1224, 385, 0, 5)], 3)), C.STEEL, { step: 0.9, rough: 0.35, metal: 0.35, errLo: 1.2 });
  add(union(strand([P(1230, 397, 8, 6), P(1236, 389, 9, 6), P(1246, 379, 9, 5.6), P(1257, 374, 9, 6.6)], 3)), C.BRASS, { step: 0.9, rough: 0.3, metal: 0.35, errLo: 1.2 });
  // Hose under the muzzle, rail, trigger guard and the two grips
  add(strand([P(1113, 443, 0, 5.4), P(1115, 460, 0, 4.6), P(1126, 467, 0, 4.6), P(1138, 461, 0, 4.6), P(1149, 451, 0, 4.6)], 3), C.LEATHER_DK, { step: 1, rough: 0.7, errLo: 1.3 });
  const grips = [paint(1136, 434, 1262, 512, [[1141, 443], [1190, 438], [1244, 437], [1240, 446], [1256, 484], [1254, 488], [1236, 499], [1226, 496], [1222, 450], [1213, 466], [1198, 464], [1184, 450], [1178, 450], [1191, 498], [1172, 506], [1165, 500], [1158, 466], [1150, 454]], { min: 0.8 })];
  add(union(plate([[1140, 443], [1192, 441], [1192, 436], [1216, 436], [1244, 434], [1243, 444], [1236, 448], [1186, 450], [1150, 455]], 8 * k, 1.5), cut(plate([[1186, 446], [1222, 446], [1220, 467], [1200, 467]], 4 * k, 1), plate([[1195, 450], [1217, 450], [1215, 462], [1202, 462]], 20, 0.5))), C.DARK, { rough: 0.45, metal: 0.25, decals: grips });
  add(union(plate([[1156, 450], [1180, 450], [1192, 498], [1172, 507], [1165, 502]], 7 * k, 2), plate([[1222, 447], [1240, 447], [1256, 485], [1236, 500], [1225, 496]], 7 * k, 2)), C.LEATHER_DK, { rough: 0.6, decals: grips });
}

// ---------------------------------------------------------------- the female: her own head
const SCALE = 0.0055, B = makeBuilder(CX, BACK, AZ), HAIR = '#2b2523', SKIN = '#d38a5b';
{
  const { add } = B, { front, side, back: rear } = brushes('coe-f', CX, AZ, BACK, true), x0 = B.x0, HC = 161;
  await addBody(B, { name: 'coe-f', skin: SKIN, crest: { sheet: 'coe-f', x: 1150, y: 664, r: 24.5 }, cx: CX, back: BACK, az: AZ, kx: 1, kz: 1, up: 1.035, low: 1 });

  const skull = loft([[180, HC, 20, 600, 652], [195, HC, 28, 593, 662], [210, HC, 29, 592, 667], [224, HC, 28.8, 594, 668.5], [238, HC, 28, 599, 667], [248, HC, 26, 609, 667], [257, HC, 21.5, 622, 667], [265, HC, 15, 634, 665.5], [271, HC, 9.5, 644, 664], [276, HC, 5, 651, 661]], 4);
  const face = blend(5, cut(cut(skull, ell([HC - 17, 234, 673], [9.5, 6.5, 6]), 5), ell([HC + 17, 234, 673], [9.5, 6.5, 6]), 5),
    cap([HC, 232, 665], [HC, 245, 669.5], 1.8, 2.8), ell([HC, 247.5, 670], [4.6, 3.4, 4.6]), ell([HC, 258, 665.5], [9, 4, 4]), ell([HC, 270, 660], [7, 4.5, 5]));
  add(face, SKIN, 'head', { step: 1, rough: 0.6, err: 0.16, errLo: 1.1, decals: [await facePaint('coe-f', [1.5046, -0.0709, 0.1108, 1.4368, 877.26, -109.23], [126, 204, 196, 280], [[133, 212], [148, 208], [165, 204], [176, 208], [189, 214], [188, 234], [183.5, 244], [180, 255], [174, 264.5], [167, 270], [160, 272], [152, 270], [145.5, 264.5], [141.5, 256], [138.5, 245], [134, 234]])] });
  B.pair(cut(turnY(ell([CX + 34, 239.5, 621], [4.5, 11.5, 8]), CX + 34, 621, 0.3), turnY(ell([CX + 38.5, 239, 623], [3, 7, 4.5]), CX + 34, 621, 0.3), 1.5), SKIN, () => 'head', { step: 0.9, rough: 0.62, errLo: 1.3, decals: [side([618, 224, 642, 252], { scale: 5, clip: [[[624, 236], [629, 228], [635, 231], [636, 238], [631, 247], [626, 246]]] })] });

  // Hair: a cap filling the outline, one clump for every drawn lock
  const hairArt = [
    front([106, 168, 216, 278], { trim: 2, scale: 5, clip: [[[126, 205], [132, 190], [143, 180], [160, 176], [180, 180], [192, 192], [197, 206], [197, 226], [195, 236], [196, 262], [190, 272], [189, 246], [189, 232], [181, 220], [170, 210], [162, 206], [154, 214], [142, 217], [134, 224], [131, 238], [131, 270], [126, 258], [126, 240], [121, 236], [122, 222]]], hide: [[[125, 184], [160, 181], [199, 184], [198, 212], [186, 215], [166, 200], [152, 206], [126, 216]]] }),
    rear([796, 176, 882, 268], { trim: 2, scale: 4, clip: [[[804, 200], [812, 186], [866, 186], [875, 202], [876, 214], [860, 220], [818, 220], [804, 214]], [[810, 236], [868, 236], [864, 250], [852, 260], [826, 260], [814, 250]]] }),
    side([586, 170, 668, 280], { trim: 2, scale: 4, clip: [[[602, 180], [620, 176], [644, 186], [656, 200], [661, 218], [658, 226], [640, 214], [618, 200], [608, 188]], [[640, 238], [652, 242], [648, 250], [640, 252], [637, 246]], [[598, 214], [612, 215], [622, 224], [620, 250], [617, 262], [614, 240], [612, 228]]] })];
  const hairline: F = (_x, y, z) => y - (z > 652 ? 208 : z > 640 ? lerp(230, 208, smooth(640, 652, z)) : z > 618 ? 230 : lerp(259, 230, smooth(610, 618, z)));
  const capHair = both(loft([[173.5, CX + 1, 9, 620, 636], [176, CX + 1, 18, 611, 645], [181, CX + 1, 26, 603, 653], [190, CX + 1, 32.5, 596, 662], [202, CX + 1, 35.5, 591, 668], [216, CX, 36, 590, 668.5], [230, CX, 34.5, 592, 664], [244, CX, 28.5, 598, 652], [256, CX, 21, 605, 640], [264, CX, 17, 609, 636]], 4), { f: hairline }, 2);
  const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 215, 626], 0.5, 8, 0.8);
  const mop = union(capHair,
    // fringe swept to the hero's right, short sweep to the left, locks before the ears
    lk([168, 200, 668, 5], [158, 208, 671, 6.5], [146, 214, 668, 7.5], [133, 219, 660, 6], [122, 226, 650, 0]), lk([166, 200, 668, 4], [165, 209, 672, 5], [159, 217, 672, 3.6], [153, 224, 671, 0]), lk([160, 204, 669, 5], [146, 211, 669, 7], [134, 217, 660, 7], [127, 228, 648, 6], [124, 243, 638, 0]),
    lk([170, 201, 668, 5], [178, 209, 669, 6], [188, 217, 662, 6.5], [193, 228, 650, 5.5], [194, 240, 640, 0]), lk([135, 214, 656, 6], [130, 226, 646, 6.5], [128, 246, 641, 4.6], [128.5, 260, 639, 3.4], [133, 274, 638, 0]), lk([188, 214, 656, 6], [193, 228, 646, 6], [194, 246, 641, 4.6], [193.5, 260, 639, 3.4], [189, 274, 638, 0]),
    lk([128, 214, 650, 5], [121, 220, 646, 3], [111, 221, 642, 0]), lk([127, 218, 648, 4.5], [119, 224, 644, 3], [115, 236, 640, 0]), lk([128, 240, 640, 3], [125, 250, 636, 2.4], [119, 255, 634, 0]), lk([195, 240, 640, 3], [197, 250, 636, 2.4], [201, 255, 634, 0]),
    // nape
    ...[-15, -7.5, 0, 7.5, 15].map((d) => lk([CX + d * 1.1, 244, 599 + Math.abs(d) * 0.3, 5.5], [CX + d, 254, 604 + Math.abs(d) * 0.3, 4.4], [CX + d * 0.95, 263, 610 + Math.abs(d) * 0.3, 0])));
  add(mop, HAIR, 'head', { step: 1.1, rough: 0.5, err: 0.24, errLo: 1.5, decals: hairArt, guide: capHair });

  // Ponytail, tied high at the back
  const tailArt = [side([636, 150, 706, 230], { trim: 1.8, scale: 4, clip: [[[644, 180], [646, 166], [654, 163], [670, 162], [684, 176], [690, 192], [684, 214], [676, 214], [668, 200], [660, 192], [654, 184]]] }), rear([792, 150, 882, 240], { trim: 1.8, scale: 4, clip: [[[812, 186], [818, 170], [830, 164], [845, 172], [860, 180], [866, 196], [858, 214], [846, 222], [836, 236], [832, 220], [818, 214]]] }), front([144, 150, 214, 220], { trim: 1.8, scale: 4, clip: [[[152, 174], [158, 165], [170, 161], [184, 163], [194, 174], [198, 190], [190, 190], [178, 178], [168, 174]]] })];
  const plume = blend(6, ell([165, 183, 584, ], [15, 16, 17]), ell([163, 198, 572], [16, 17, 13])), tl = (...p: [number, number, number, number][]) => leaf(p, [164, 190, 582], 0.55, 8, 1);
  add(union(plume,
    tl([160, 184, 598, 7], [153, 172, 603, 7], [156, 162, 602, 5], [168, 154, 592, 0]), tl([157, 182, 602, 5], [150, 174, 607, 4], [150, 162, 609, 0]), tl([163, 176, 598, 9], [170, 165, 588, 10], [180, 160, 576, 6], [192, 166, 567, 0]),
    tl([170, 176, 592, 9], [182, 168, 578, 9], [195, 173, 564, 5], [204, 181, 555, 0]), tl([172, 184, 584, 9], [184, 184, 572, 9], [194, 190, 562, 6], [199, 198, 553, 0]), tl([160, 178, 588, 10], [152, 176, 574, 9], [146, 184, 564, 5], [140, 190, 558, 0]),
    tl([164, 180, 576, 11], [164, 194, 562, 12], [163, 212, 558, 8], [166, 226, 556, 0]), tl([174, 186, 574, 10], [180, 200, 564, 9], [181, 212, 561, 5], [178, 221, 562, 0]), tl([154, 186, 574, 10], [148, 200, 565, 9], [146, 212, 563, 5], [149, 220, 566, 0]), tl([164, 192, 586, 9], [165, 206, 582, 8], [165, 224, 578, 0]),
    tl([172, 188, 580, 8], [190, 196, 572, 7], [200, 200, 570, 4], [210, 196, 570, 0])), HAIR, 'head', { step: 1.1, rough: 0.5, err: 0.26, errLo: 1.6, decals: tailArt, guide: plume });
  add(cyl([160, 187, 604], [161, 191, 597], 9.5, 9.5, 2), '#a03a34', 'head', { step: 1, rough: 0.7 });

  const gogY = 194;
  await goggles(B, 'coe-f', gogY, 671, 21, 14.6, [[1112, 162.5], [1174, 158]], 19.8);
  const strapY = (z: number) => lerp(230, 200, smooth(594, 652, z));
  add(band(capHair, 1.9, (x, y, z) => Math.max(Math.abs(y - strapY(z)) - 6, z > 640 && x0(x) < 27 ? 5 : -5), 2), '#744628', 'head', { step: 1.1, rough: 0.65, errLo: 0.9 });
  B.pair(rbox([CX + 35.6, 203.5, 645], [2, 6.6, 4], 1.2), C.BRASS, () => 'head', { step: 0.9, rough: 0.32, metal: 0.35 });
  await addLauncher(B, SOLE, 1238, 472, 0.8);
  lighten(B);
}
export default { name: 'coe-f', skin: SKIN, crest: { sheet: 'coe-f', x: 1150, y: 664, r: 24.5 }, cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
