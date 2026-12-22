import sharp from 'sharp';
import { band, blend, leaf, both, bump, cap, cut, discX, ell, frontZ, inflate, lerp, loft, mirror, rbox, slab, smooth, strand, tilt, turnY, union, type F, type Solid, type V3 } from './sdf.ts';
import type { Bone, Decal, Part, Sculpt, Weight } from './mesh.ts';
import { brushes, renderSheet } from './sheet.ts';

// CCS male. This file also holds what the CCS female shares with him: `behindVisor` (face paint), `headgear` and `outfit`.
type Pt = [number, number];
type Pair = (s: Solid, color: string, w: (side: 'L' | 'R') => Part['w'], o?: Partial<Part>) => void;
const CX = 167, BACK = 862, AZ = 632;
const SKIN = '#cf9067', HAIR = '#242226', BLUE = '#3469be', DEEP = '#2b5587', WHITE = '#dcdee5', SHIRT = '#34353a', PANTS = '#393839', GLOVE = '#2b2b2f', STEEL = '#8b929d', PLATE = '#59606b', CYAN = '#3fe3fa', DARK = '#3a3d44';

/**
 * Face paint for a face drawn behind a visor. The visor is a 40% layer of light blue on the sheet, so it can be taken off again; its glowing rim,
 * and hair or gear in front of the skin, are filled in from the skin around them. The model's own glass then puts the tint back.
 * Every outline is in pixels of the picture at `at`; `to` maps those pixels to the front view.
 */
export async function behindVisor(o: { name: string; at: [number, number, number, number]; to: (p: Pt) => Pt; visor: Pt[]; clear: Pt[]; fill: Pt[][]; face: Pt[]; soft?: number }): Promise<Decal> {
  const [ax, ay, bx, by] = o.at, w = bx - ax, h = by - ay;
  const poly = (list: Pt[][]) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${ax} ${ay} ${w} ${h}"><rect x="${ax}" y="${ay}" width="${w}" height="${h}"/>${list.map((q) => `<polygon points="${q.join(' ')}" fill="#fff"/>`).join('')}</svg>`)).removeAlpha().extractChannel(0).raw().toBuffer();
  const [visor, clear, fill, face, raw] = await Promise.all([poly([o.visor]), poly([o.clear]), poly(o.fill), poly([o.face]), sharp(`assets/sheets/${o.name}.jpg`).extract({ left: ax, top: ay, width: w, height: h }).removeAlpha().raw().toBuffer()]);
  const px = Float32Array.from(raw), hole = new Uint8Array(w * h), veil = [34, 60, 89];
  for (let i = 0; i < w * h; i++) {
    if (clear[i] > 127) for (let k = 0; k < 3; k++) px[i * 3 + k] = Math.max(0, Math.min(255, (px[i * 3 + k] - veil[k]) / 0.6));
    if (clear[i] > 127 && px[i * 3 + 2] > px[i * 3] + 12) { const q = px[i * 3 + 2]; if (q < 190) { px[i * 3 + 2] = Math.min(255, q * 1.5 + 12); px[i * 3 + 1] *= 1.2; } } // the iris is bluer than the glass
    if ((visor[i] > 127 && clear[i] <= 127) || fill[i] > 127) { hole[i] = 1; px.set([207, 146, 106], i * 3); }
  }
  for (let it = 0; it < 500; it++) for (let i = w + 1; i < w * (h - 1) - 1; i++) if (hole[i]) { // smooth fill from the skin next to it
    const near = [i - 1, i + 1, i - w, i + w].filter((n) => face[n] > 127); if (!near.length) continue;
    for (let k = 0; k < 3; k++) px[i * 3 + k] = near.reduce((t, n) => t + px[n * 3 + k], 0) / near.length;
  }
  const png = (await sharp(Buffer.from(px.map(Math.round)), { raw: { width: w, height: h, channels: 3 } }).resize(w * 4, h * 4, { kernel: 'lanczos3' }).png().toBuffer()).toString('base64');
  const [x0, y0] = o.to([ax, ay]), [x1, y1] = o.to([bx, by]), out = o.face.map(o.to), xs = out.map((p) => p[0]), ys = out.map((p) => p[1]);
  const rect: Decal['rect'] = [Math.floor(Math.min(...xs)) - 2, Math.floor(Math.min(...ys)) - 2, Math.ceil(Math.max(...xs)) + 2, Math.ceil(Math.max(...ys)) + 2];
  return {
    view: 'front', rect, scale: 7, min: 0.4,
    svg: `<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${o.soft ?? 1.5}"/></filter><mask id="m" maskUnits="userSpaceOnUse" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"><polygon points="${out.join(' ')}" fill="#fff" stroke="#000" stroke-width="3" filter="url(#s)"/></mask></defs>
    <image x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" preserveAspectRatio="none" mask="url(#m)" href="data:image/png;base64,${png}"/>`,
  };
}
/** Sheet paint with its brightness changed: hair is lit again in the game, so it has to go in darker than drawn. */
export const toned = async (d: Decal, gain: number, lift = 0): Promise<Decal> => {
  const [x0, y0, x1, y1] = d.rect, k = d.scale ?? 2.5, png = await renderSheet(d, Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)), { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i++) if (i % 4 < 3) data[i] = Math.max(0, Math.min(255, data[i] * gain + lift));
  const uri = (await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer()).toString('base64');
  return { ...d, sheet: undefined, svg: `<image x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" preserveAspectRatio="none" href="data:image/png;base64,${uri}"/>` };
};
/** The drawn shadow under the jaw, soft on every side. */
export const jawShade = (cx: number, y: number, w: number): Decal => ({ view: 'front', rect: [cx - w - 14, y, cx + w + 14, y + 34], scale: 2, min: -1,
  svg: `<radialGradient id="j"><stop offset="0" stop-color="#8a4c30" stop-opacity=".8"/><stop offset=".55" stop-color="#8a4c30" stop-opacity=".5"/><stop offset="1" stop-color="#8a4c30" stop-opacity="0"/></radialGradient><ellipse cx="${cx}" cy="${y + 12}" rx="${w + 8}" ry="11.5" fill="url(#j)"/>` });
/** Collects parts; `pair` takes a part modelled on the fighter's left (right side of the front view) and adds both sides. */
export const collector = (cx: number) => {
  const parts: Part[] = [], add = (s: Solid, color: string, w: Part['w'], o: Partial<Part> = {}) => { parts.push({ s, color, w, ...o }); };
  const pair: Pair = (s, color, w, o = {}) => { add(s, color, w('L'), o); add(mirror(s, cx), color, w('R'), o); };
  return { parts, add, pair };
};
/** Outlines mirrored about x = c, for the other side of a symmetric drawing. */
export const flipped = (c: number, list: Pt[][]) => list.map((q) => q.map(([x, y]): Pt => [2 * c - x, y]));

/** Headset with microphone and antenna, and the visor: `e` is the visor's top line; sizes follow the head width `k` (1 = male). */
export function headgear({ add, pair }: ReturnType<typeof collector>, g: { cx: number; az: number; cup: Pt; half: number; r: number; top: number; low: number; notch: number; wide: number; front: number; aerial: [V3, V3, V3]; mic: [number, number, number, number][]; star: boolean }) {
  const { cx, half, r } = g, [cy, cz] = g.cup, at = (x: number): V3 => [cx + half + x, cy, cz];
  pair(discX(at(-11), r * 0.95, 6, 3), '#2b2b30', () => 'head', { step: 1.4 });
  pair(discX(at(-3.5), r, 5.5, 4), STEEL, () => 'head', { step: 1.3, rough: 0.35, metal: 0.3 });
  pair(discX(at(0), r * 0.74, 2.4, 1), '#2f7fb8', () => 'head', { step: 1.2, rough: 0.3 });
  pair(cut(discX(at(0), r * 0.75, 3, 0.8), discX(at(3), r * 0.62, 9, 0.5)), CYAN, () => 'head', { step: 0.9, glow: 0.9, errLo: 0.9 });
  if (g.star) { const q = (a: number, b: number): Pt => [cz + a, cy + b], x = cx + half; pair(slab([q(0, -10), q(1.3, -1.3), q(10, 0), q(1.3, 1.3), q(0, 10), q(-1.3, 1.3), q(-10, 0), q(-1.3, -1.3)], 'x', x, x + 3.4, 0.3), '#b6fbff', () => 'head', { step: 0.8, glow: 1, far: false }); }
  const [a, b, c] = g.aerial;
  add(cap(a, b, 3.1, 2.4), '#6a7078', 'head', { step: 1.1, rough: 0.4 }); add(cap(b, c, 2.8, 2.3), CYAN, 'head', { step: 1, glow: 0.9 });
  add(strand(g.mic), '#3a3c42', 'head', { step: 1, rough: 0.45, errLo: 1.6 });
  const back = g.az + 20, mid = g.az + 4, vis: F = (x, _y, z) => (Math.hypot((x - cx) / g.wide, (z - mid) / (g.front - mid)) - 1) * g.wide;
  const low = (x: number) => { const u = Math.abs(x - cx); return g.low - g.notch * (1 - smooth(4, 17, u)) - smooth(g.wide - 14, g.wide, u) * 9; };
  const lens = (inset: number): F => (x, y, z) => Math.max(g.top + inset - y, y - low(x) + inset, back + inset - z), box: Solid['b'] = [cx - g.wide - 2, g.top - 1, back - 2, cx + g.wide + 2, g.low + 2, g.front + 2];
  add({ f: (x, y, z) => Math.max(Math.abs(vis(x, y, z)) - 0.8, lens(0)(x, y, z)), b: box }, '#78b6e2', 'head', { glass: true, glow: 0.6, step: 1.2, rough: 0.08, decals: [{ view: 'front', rect: [cx - g.wide - 2, g.top - 2, cx + g.wide + 2, g.low + 3], scale: 3, min: 0,
    svg: `<linearGradient id="v"><stop offset="0" stop-color="#2fd6f5" stop-opacity=".95"/><stop offset=".2" stop-color="#6fd0ee" stop-opacity="0"/><stop offset=".8" stop-color="#6fd0ee" stop-opacity="0"/><stop offset="1" stop-color="#2fd6f5" stop-opacity=".95"/></linearGradient><rect x="${cx - g.wide - 2}" y="${g.top - 2}" width="${g.wide * 2 + 4}" height="${g.low - g.top + 5}" fill="url(#v)"/><path d="M${cx - 6} ${g.top + 11}h11M${cx - 4} ${g.top + 14.5}h8M${cx - 5} ${g.top + 18}h9" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>` }] });
  add(both({ f: (x, y, z) => Math.abs(vis(x, y, z)) - 1.4, b: box }, { f: (x, y, z) => Math.max(lens(-0.6)(x, y, z), -lens(1.2)(x, y, z)) }, 0.5), '#86eefa', 'head', { step: 0.8, glow: 0.9, err: 0.25, errLo: 0.9 });
  pair(both(cut(inflate({ f: vis, b: [box[0], box[1], cz, box[3], box[4], box[5]] }, 2.4), { f: vis }, 0.01), { f: (x, y, z) => Math.max(Math.abs(y - g.top - 10) - 10.5, z - back - 1, cz + 14 - z, cx - x) }, 1), DEEP, () => 'head', { step: 1.2, rough: 0.35 });
}

type Line = [male: number, here: number][];
export interface Fit { cx: number; backCx: number; az: number; soleY: number; /** Size against the male, and how far his body moves forward. */ k: number; dz: number; /** Heights: his sheet to this one. Empty = the same. */ body: Line; arm: Line; grip: string; art: Record<'coat' | 'hem' | 'shirt' | 'sleeve' | 'cuff' | 'pad' | 'elbow' | 'pants' | 'knee', Decal[]> }
const along = (l: Line, y: number, a: 0 | 1) => { const b = 1 - a; if (!l.length) return y; let i = 0; while (i < l.length - 2 && y > l[i + 1][a]) i++; const p = l[i], q = l[i + 1]; return p[b] + ((y - p[a]) / (q[a] - p[a])) * (q[b] - p[b]); };

/**
 * Jacket, trousers, shoes and blasters, in pixels of the male sheet. The female wears the same clothes on a smaller body, so `o` moves every part
 * to her sheet; `art` is always in pixels of the fighter's own sheet.
 */
export function outfit(kit: ReturnType<typeof collector>, o: Fit) {
const art = o.art, x0 = (x: number) => Math.abs(x - CX), same = o.k === 1;
const fit = (l: Line, dz: number) => (s: Solid, color: string, w: Part['w'], q: Partial<Part> = {}) => {
  if (same) return kit.add(s, color, w, q);
  const { k } = o, X = (x: number) => o.cx + (x - CX) * k, Y = (y: number) => along(l, y, 0), Z = (z: number) => o.az + dz + (z - AZ) * k, ix = (x: number) => CX + (x - o.cx) / k, iy = (y: number) => along(l, y, 1), iz = (z: number) => AZ + (z - o.az - dz) / k, b = s.b;
  const decals = q.decals?.map((d): Decal => { // drawn details move with their part
    if (d.sheet) return d;
    const [a0, b0, a1, b1] = d.rect, U = d.view === 'side' ? Z : d.view === 'front' ? X : (u: number) => o.backCx + (u - BACK) * k, r: Decal['rect'] = [U(a0), Y(b0), U(a1), Y(b1)], sx = (r[2] - r[0]) / (a1 - a0), sy = (r[3] - r[1]) / (b1 - b0);
    return { ...d, rect: r, svg: `<g transform="matrix(${sx} 0 0 ${sy} ${r[0] - a0 * sx} ${r[1] - b0 * sy})">${d.svg}</g>` };
  });
  kit.add({ f: (x, y, z) => s.f(ix(x), iy(y), iz(z)) * k * 0.97, b: [X(b[0]), Y(b[1]), Z(b[2]), X(b[3]), Y(b[4]), Z(b[5])] }, color, typeof w === 'string' ? w : (x, y, z) => w(ix(x), iy(y), iz(z)), { ...q, ...(decals && { decals }) });
};
const add = fit(o.body, o.dz), onArm = fit(o.arm, o.dz), gun = fit([[0, o.soleY - 682 * o.k], [682, o.soleY]], 0);
const twice = (put: typeof add): Pair => (s, color, w, q = {}) => { put(s, color, w('L'), q); put(mirror(s, CX), color, w('R'), q); }, pair = twice(add), arm = twice(onArm);
const armW = (s: 'L' | 'R'): Weight => (_x, y) => (y < 372 ? ['chest', `arm${s}`, smooth(322, 350, y)] : [`arm${s}`, `fore${s}`, smooth(382, 416, y)]);
const legW = (s: 'L' | 'R'): Weight => (_x, y) => (y < 522 ? ['hips', `thigh${s}`, smooth(468, 510, y)] : [`thigh${s}`, `shin${s}`, smooth(537, 569, y)]);
const pantsW: Weight = (x, y, z) => { const [a, b, w] = legW(x > CX ? 'L' : 'R')(x, y, z); return a === 'hips' ? [a, b, w * smooth(0, 16, x0(x))] : [a, b, w]; };

// ---------------------------------------------------------------- torso
const folds: F = (x, y, z) => 0.9 * Math.sin(y * 0.21 + Math.sin(x * 0.07 + z * 0.05) * 2.1) * smooth(330, 415, y);
const coat = blend(10,
  loft([[298, CX, 26, 604, 652], [306, CX, 42, 594, 658], [318, CX, 55, 588, 664], [335, CX, 59, 586, 669], [360, CX, 58, 586, 675], [390, CX, 58.5, 586, 680], [414, CX, 63, 584, 685], [426, CX, 63.5, 585, 686], [434, CX, 58, 589, 683]], 6));
const open: F = (x, y, z) => Math.max(x0(x) - lerp(23, 20.5, smooth(300, 340, y)), 640 - z);
const inner = loft([[314, CX, 26, 604, 657], [319, CX, 37, 600, 660], [328, CX, 47, 596, 662], [360, CX, 49, 594, 667], [400, CX, 49, 594, 671], [436, CX, 48, 598, 670], [450, CX, 47, 600, 668]], 4);
add(inner, SHIRT, 'chest', { step: 1.8, rough: 0.9, err: 0.4, decals: art.shirt });
add(band(inner, 2.2, slab([[153, 337], [158, 345], [177, 345], [182, 337], [186, 340], [183, 354], [183, 366], [186, 376], [181, 377], [176, 370], [159, 370], [154, 377], [149, 376], [152, 366], [152, 354], [149, 340]], 'z', 640, 700, 0.6).f, 2), PLATE, 'chest', { step: 1.1, rough: 0.45, metal: 0.1, decals: art.shirt });

const shell = bump(cut(coat, { f: open }, 2), folds);
add(cut(shell, { f: inflate(coat, -5).f }, 1), BLUE, 'chest', { step: 1.7, rough: 0.55, err: 0.3, decals: art.coat });
// hem: white, blue, white rib
const hem = loft([[430, CX, 58.5, 588, 682], [438, CX, 57.5, 589, 681.5], [449, CX, 56, 590, 681]], 2);
const hemAt = (a: number, b: number, front: boolean): F => (x, y, z) => Math.max(a - y, y - b, open(x, y, z) < 0 ? 5 : -5, front ? -5 : x0(x) < 40 && z > 650 ? 5 : -5);
add(both(cut(hem, inflate(hem, -5)), { f: hemAt(430, 449, true) }, 0.8), BLUE, 'chest', { step: 1.5, rough: 0.7, decals: art.hem });
for (const [a, b] of [[430.5, 436], [441, 449.5]]) add(band(hem, 0.9, hemAt(a, b, false), 2), WHITE, 'chest', { step: 1.3, rough: 0.85, err: 0.4, errLo: 0.8, decals: art.hem });
// zip
for (const s of [-1, 1]) {
  const teeth: Decal = { view: 'front', rect: [CX + s * 21.5 - 6, 308, CX + s * 21.5 + 6, 454], scale: 4, svg: Array.from({ length: 36 }, (_, k) => `<rect x="${CX + s * 21.5 - 6}" y="${309 + k * 4}" width="12" height="1.9" fill="#34363d"/>`).join('') };
  add(strand([310, 335, 365, 400, 432, 450].map((y) => [CX + s * lerp(22, 20.5, smooth(300, 340, y)), y, frontZ(y > 432 ? hem : coat, CX + 23 * s, Math.min(y, 447)) - 0.6, 2] as [number, number, number, number])), '#ccd0d9', 'chest', { step: 0.9, rough: 0.35, metal: 0.3, err: 0.4, errLo: 2.6, decals: [teeth] });
}
// collar, tilted up at the back
const ring = loft([[280, CX, 45, 596, 676], [300, CX, 42, 598, 672], [316, CX, 36, 598, 664], [328, CX, 34, 598, 662]], 1);
const lip = (y: number, z: number) => 280 + Math.max(0, z - 598) * 0.22 - y;
const collar = both(cut(ring, inflate(ring, -4)), { f: (x, y, z) => Math.max(lip(y, z), z > 640 ? lerp(25, 19, smooth(292, 326, y)) - x0(x) : -9) }, 3);
add(collar, BLUE, 'chest', { step: 1.4, rough: 0.55 });
add(both(cut(inflate(ring, -3), inflate(ring, -6.2)), { f: (x, y, z) => Math.max(lip(y, z) + 1, z > 640 ? lerp(26, 20, smooth(292, 326, y)) - x0(x) : -9) }), '#9aa0ac', 'chest', { step: 1.4, rough: 0.9, err: 0.5, errLo: 2 });
add(band(ring, 0.8, (x, y, z) => Math.max(lip(y, z) + 7.5, -lip(y, z) - 11, z > 640 ? lerp(27, 22, smooth(292, 326, y)) - x0(x) : -9), 2), WHITE, 'chest', { step: 1.1, rough: 0.7, errLo: 0.9 });

// ---------------------------------------------------------------- arms
const sleeve = bump(loft([[314, 224, 7, 606, 632], [320, 226, 14, 596, 638], [334, 232, 19.5, 589, 641], [356, 239, 20, 588, 641], [380, 246, 21, 589, 641], [404, 253, 23.5, 588, 642], [420, 258, 24.5, 591, 644], [430, 261, 22.5, 598, 645], [437, 262, 17, 606, 644]], 5),
  (x, y, z) => 1.1 * Math.sin(y * 0.3 + x * 0.1 + Math.sin(z * 0.12) * 1.5) * (smooth(376, 398, y) + 0.3));
arm(sleeve, BLUE, armW, { step: 1.5, rough: 0.55, err: 0.28, decals: art.sleeve });
// shoulder pads: an arch over the shoulder, painted from the sheet
const padBase = both(cut({ f: (x, y, z) => (Math.hypot((y - 338) / 36.5, (z - 617) / 38.5) - 1) * 35.5, b: [195, 297, 575, 241, 345, 659] }, { f: (x, y, z) => (Math.hypot((y - 338) / 30, (z - 617) / 31) - 1) * 29 }, 2), rbox([216, 318, 617], [18.5, 23, 45], 4), 3);
const pad = tilt(padBase, 216, 318, 0.24);
arm(pad, WHITE, (s) => () => ['chest', `arm${s}`, 0.35], { step: 1.1, rough: 0.52, err: 0.16, errLo: 3, decals: art.pad });
// M patch on the sleeve
const patchArt: Decal = { view: 'side', rect: [597, 328, 632, 360], scale: 6, svg: `<g fill="${BLUE}"><polygon points="603.5,334 615,341.5 626,334 626,340.5 615,347.5 603.5,340.5"/><polygon points="603.5,342.5 609,346 609,350 603.5,349.5"/><polygon points="626,342.5 620.5,346 620.5,350 626,349.5"/></g>` };
arm(both(band(sleeve, 2, rbox([250, 343, 614.5], [40, 13.5, 16], 5).f, 2), { f: (x) => 236 - x }), WHITE, armW, { step: 1.2, rough: 0.6, decals: [patchArt] });
arm(band(sleeve, 2.4, (x, y, z) => Math.max(Math.hypot((x - 254) / 11, (y - 400) / 14.5) * 11 - 11, z - 606), 2), PLATE, armW, { step: 1.2, rough: 0.5, metal: 0.1, errLo: 1.2, decals: art.elbow }); // elbow pad
arm(loft([[430, 261.5, 19.5, 605, 647], [441, 263, 19, 608, 648], [453, 264, 17, 612, 648]], 3), WHITE, (s) => `fore${s}`, { step: 1.3, rough: 0.85, err: 0.4, errLo: 1.8, decals: art.cuff });

// ---------------------------------------------------------------- hands
const HX = 264;
arm(blend(6, loft([[446, HX, 12, 619, 645], [458, HX, 13.5, 617, 652], [474, HX, 13, 617, 657], [483, HX, 11, 619, 656]], 5), ell([HX + 2, 478, 637], [12, 9, 19])), GLOVE, (s) => `fore${s}`, { step: 1.2, err: 0.18, rough: 0.7 });
for (const [k, z] of [622, 632, 642, 651.5].entries()) {
  const r = k === 0 ? 4.6 : 5.2;
  arm(cap([HX + 8, 477, z], [HX + 7, 487, z], r + 1.3, r + 1.1), GLOVE, (s) => `fore${s}`, { step: 1, err: 0.16, rough: 0.7 });
  arm(strand([[HX + 7, 488, z, r], [HX + 1, 494, z, r], [HX - 7, 491, z, r - 0.3], [HX - 9, 484, z, r - 1]], 3), SKIN, (s) => `fore${s}`, { step: 1, err: 0.16, rough: 0.6 });
  arm(ell([HX + 12.6, 478, z], [2, 2.2, 2.4]), STEEL, (s) => `fore${s}`, { step: 0.9, rough: 0.35, metal: 0.4, far: false });
}
arm(strand([[HX - 6, 464, 650, 5.6], [HX - 8, 472, 655, 5.4]], 3), GLOVE, (s) => `fore${s}`, { step: 1.3, rough: 0.7 });
arm(strand([[HX - 8, 473, 655.5, 4.6], [HX - 7, 483, 658, 4.2]], 3), SKIN, (s) => `fore${s}`, { step: 1.3, rough: 0.6 });
arm(rbox([HX + 12.4, 462, 632], [2, 5.5, 9.5], 1.4), SKIN, (s) => `fore${s}`, { step: 1, rough: 0.6 });

// ---------------------------------------------------------------- legs
const wrinkles: F = (x, y, z) => 1.2 * Math.sin(y * 0.36 + Math.sin((x - CX) * 0.12 + z * 0.09) * 2) * (0.25 + smooth(556, 575, y) * smooth(603, 592, y));
const leg = loft([[470, 194, 26, 598, 658], [490, 198, 28, 598, 657], [510, 202, 27, 599, 656], [530, 205, 27, 600, 653], [548, 209, 25.5, 601, 650], [562, 211, 26.5, 596, 650], [577, 213, 29, 590, 650], [590, 213, 27.5, 592, 647], [600, 214, 21, 597, 640]], 6);
const seat = loft([[436, CX, 45, 601, 662], [452, CX, 48, 598, 660], [472, CX, 53, 596, 660], [488, CX, 50, 598, 658], [496, CX, 40, 602, 652]], 7);
const pants = bump(blend(9, seat, leg, mirror(leg, CX)), wrinkles);
add(pants, PANTS, pantsW, { step: 1.8, rough: 0.9, err: 0.4, decals: art.pants });
pair(loft([[596, 214, 18.5, 598, 637], [618, 214, 17.5, 599, 636]], 3), '#242426', (s) => `shin${s}`, { step: 1.5, rough: 0.95 });
const legs = blend(9, seat, leg);
const slant = (y: number, k: number, h: number): F => (x, yy) => Math.max(Math.abs(yy - y - (213 - x) * k) - h, CX + 4 - x);
pair(band(legs, 2, slant(507, 0.17, 6.2)), DEEP, legW, { step: 1.4, rough: 0.6, errLo: 1.2 });
pair(band(legs, 2, slant(552, 0.05, 6.2)), DEEP, legW, { step: 1.4, rough: 0.6, errLo: 1.2 });
pair(band(legs, 2.2, (x, y, z) => Math.max(Math.abs(x - 205 - (y - 470) * 0.13) - 5, 446 - y, y - 505, 630 - z)), DEEP, legW, { step: 1.3, rough: 0.6, errLo: 1.2 });
for (const [x, y] of [[203, 461], [210, 502]]) {
  const z = frontZ(legs, x, y) + 2.4;
  pair(tilt(cut(rbox([x, y, z], [7, 7, 2.2], 1.6), rbox([x, y, z], [4.4, 4.4, 9], 1)), x, y, -0.12), '#aeb4bf', legW, { step: 0.9, rough: 0.3, metal: 0.45 });
}
// thigh pouch
pair(blend(1, rbox([232, 502, 625], [7.5, 23, 17], 4)), '#2f2f31', (s) => `thigh${s}`, { step: 1.5, rough: 0.8 });
pair(rbox([233.5, 487, 625], [8, 10, 18.5], 3.5), '#3d3d40', (s) => `thigh${s}`, { step: 1.5, rough: 0.75 });
pair(rbox([240.5, 494, 625], [2, 5, 4], 1.2), STEEL, (s) => `thigh${s}`, { step: 1, rough: 0.35, metal: 0.4, far: false });
// knee pad
const knee: [number, number][] = [[203, 536], [224, 535], [231, 542], [234, 557], [228, 570], [218, 575], [205, 572], [199, 558], [199, 545]];
const plateZ = (x: number, y: number) => 661 - Math.max(0, Math.abs(x - 216) - 8) * 0.55 - Math.max(0, 545 - y) * 0.5 - Math.max(0, y - 553) * 0.42;
const cop: Solid = { f: (x, y, z) => Math.max((z - plateZ(x, y)) * 0.85, 640 - z), b: [194, 530, 639, 239, 580, 663] };
pair(both(cop, slab(knee, 'z', 630, 680, 1), 2.4), PLATE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1.1, rough: 0.45, metal: 0.1, err: 0.2, errLo: 1.2, decals: art.knee });
// belt
const waist = loft([[430, CX, 49, 597, 673], [449, CX, 49, 597, 671]], 2);
add(waist, DEEP, 'hips', { step: 1.8, rough: 0.6 });
add(rbox([CX, 439, 674], [12.5, 9, 4], 2.5), STEEL, 'hips', { step: 1.1, rough: 0.35, metal: 0.4 });
add(rbox([CX, 439, 677], [6, 5, 3], 1.5), '#aab0bb', 'hips', { step: 1, rough: 0.35, metal: 0.4, far: false });

// ---------------------------------------------------------------- shoes, modelled straight and then turned out
const AX = 214, SZ = 617, toe = (s: Solid) => turnY(s, AX, SZ, 0.5), shoe = (s: Solid, c: string, o: Partial<Part> = {}) => pair(toe(s), c, (k) => `shin${k}`, { step: 1.4, rough: 0.5, ...o });
const foot = (g: number): F => (x, _y, z) => { // sole outline
  const t = smooth(590, 700, z), r = lerp(17, 23, t) + g, cz = Math.max(602, Math.min(678, z));
  return Math.hypot((x - AX - t * 1.5) * (23 / (lerp(17, 23, t))), z - cz) - 23 - g + (r - r);
};
const soleS: Solid = { f: (x, y, z) => { const a = foot(0)(x, y, z) + 3, b = Math.abs(y - 673 + smooth(660, 700, z) * 1.5) - 9 + 3; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 3; }, b: [186, 658, 576, 242, 684, 704] };
shoe(cut(soleS, rbox([AX, 684, 632], [40, 3.5, 9], 2), 3), '#d3d7e0');
const upper = both(blend(12, loft([[612, AX, 19.5, 594, 640], [640, AX, 19, 592, 645], [668, AX, 19.5, 588, 660]], 4), ell([AX + 1.5, 664, 672], [21.5, 19, 27]), ell([AX, 652, 645], [18.5, 18, 22])), { f: (_x, y) => y - 670 }, 2);
shoe(upper, BLUE, { err: 0.28 });
shoe(band(upper, 1.4, (x, y, z) => Math.max(Math.hypot((x - AX - 1) / 15, (z - 666) / 17) * 15 - 15, 658 - z, y - 656)), WHITE, { errLo: 1.2 }); // toe panel
shoe(band(upper, 0.9, (x, y, z) => Math.max(Math.abs(z - 690 + (656 - y) * -0.2) - 40, 657.5 - y + Math.max(0, 672 - z) * 0.35, 664 - z)), '#3a74dd'); // toe cap
shoe(band(upper, 3, (_x, y, z) => Math.max(Math.abs((z - 652) * 0.62 + (y - 640) * 0.78) - 6.5, y - 654, 636 - z)), WHITE, { errLo: 1.2 }); // strap
shoe(band(upper, 1, (x, y, z) => Math.max(z - 634, 637 - y, y - 652 + Math.max(0, 606 - z) * 0.35 - Math.max(0, z - 612) * 0.5)), '#c3c8d2', { errLo: 1 }); // heel quarter
shoe(cut(loft([[606, AX, 23, 591, 640], [617, AX, 23.5, 590, 642], [632, AX, 22.5, 590, 643], [637, AX, 21, 592, 642]], 4), { f: (x, y, z) => Math.max(Math.hypot(x - AX, z - 616) - 19, y - 618) }, 2), BLUE); // ankle collar
shoe(rbox([AX, 614, 641], [10, 12, 4.5], 3), WHITE); // tongue
shoe(band(loft([[606, AX, 23, 591, 640], [617, AX, 23.5, 590, 642], [632, AX, 22.5, 590, 643], [637, AX, 21, 592, 642]], 4), 1, (_x, y, z) => Math.max(Math.abs(y - 627.5) - 6, z - 614)), CYAN, { errLo: 0.9, glow: 0.7, step: 1.1 });
shoe(both(inflate(soleS, 0.9), { f: (x, y, z) => Math.max(Math.abs(y - 673) - 3.6, Math.min(Math.abs(z - 594) - 10, Math.abs(z - 657) - 11)) }, 0.8), CYAN, { glow: 0.8, step: 1.1, errLo: 0.9 });
shoe(both(inflate(upper, 1), { f: (x, y, z) => Math.max(Math.abs(z - 641 + Math.abs(y - 657) * 0.75) - 3, Math.abs(y - 657) - 9, 9 - Math.abs(x - AX)) }, 0.6), CYAN, { glow: 0.8, step: 1, errLo: 0.9 });

// ---------------------------------------------------------------- twin blasters, from the WEAPON panel; origin = grip
const GS = 0.86, gz = (u: number) => 632 + (u - 1078) * GS, gy = (v: number) => 682 + (v - 430) * GS;
const plate = (pts: [number, number][], h: number, e = 1.5) => slab(pts.map(([u, v]) => [gz(u), gy(v)]), 'x', CX - h, CX + h, e);
const blaster: [Solid, string, Partial<Part>?][] = [
  [plate([[1055, 402], [1068, 386], [1074, 384], [1171, 384], [1172, 401], [1172, 430], [1158, 430], [1158, 414], [1112, 414], [1106, 418], [1072, 418], [1060, 412]], 10, 3), BLUE, { err: 0.25 }],
  [plate([[1050, 399], [1058, 394], [1062, 408], [1056, 411], [1050, 408]], 7), DARK],
  [plate([[1072, 385], [1076, 380.5], [1082, 380.5], [1086, 385]], 4, 0.8), DARK], [plate([[1159, 385], [1161, 379.5], [1168, 379.5], [1169, 385]], 3, 0.8), DARK],
  [plate([[1100, 382.5], [1118, 382.5], [1115, 388], [1103, 388]], 7, 0.8), DARK],
  [plate([[1118, 415], [1158, 415], [1158, 429], [1120, 429], [1116, 424]], 11, 2), DARK, { rough: 0.8 }],
  ...[1124, 1132, 1140, 1148].map((u): [Solid, string] => [plate([[u, 420], [u + 3.5, 420], [u + 3.5, 430.5], [u, 430.5]], 11.8, 0.6), '#25272c']),
  [plate([[1066, 416], [1088, 418], [1086, 428], [1080, 438], [1078, 452], [1077, 464], [1070, 465], [1051, 453], [1053, 446], [1064, 432]], 6.5, 2.5), o.grip, { rough: 0.6 }],
  [plate([[1070, 432], [1080, 430], [1079, 442], [1074, 455], [1065, 450]], 7.6, 1.5), '#33302e', { rough: 0.95 }],
  [cut(plate([[1084, 417], [1116, 417], [1108, 435], [1086, 435]], 3.5, 1.2), plate([[1089, 420.5], [1110, 420.5], [1105, 431], [1090, 431]], 9, 1)), PLATE],
  [plate([[1090, 419], [1095, 419], [1097, 429], [1093, 429]], 1.8, 0.6), '#c06a35', { far: false }],
  [{ f: (x, y, z) => Math.max(Math.hypot(x - CX, y - gy(400)) - 7.6, Math.abs(z - gz(1175)) - 6), b: [CX - 8, gy(400) - 8, gz(1175) - 7, CX + 8, gy(400) + 8, gz(1175) + 7] }, '#a5abb7', { rough: 0.3, metal: 0.4 }],
  [{ f: (x, y, z) => Math.max(Math.hypot(x - CX, y - gy(400)) - 5.2, Math.abs(z - gz(1181.6)) - 0.8), b: [CX - 6, gy(400) - 6, gz(1180), CX + 6, gy(400) + 6, gz(1184)] }, CYAN, { glow: 1 }],
  [cut(discX([CX, gy(402), gz(1080)], 9.8, 12, 1.5), discX([CX, gy(402), gz(1080)], 7.6, 20, 0.5)), DARK, { rough: 0.35 }],
  [discX([CX, gy(402), gz(1080)], 7.4, 11, 1), '#35b6e6', { glow: 0.55 }], [cut(discX([CX, gy(402), gz(1080)], 5.4, 11.7, 0.5), discX([CX, gy(402), gz(1080)], 3.8, 20, 0.4)), '#c4fbff', { glow: 1, far: false }],
  [plate([[1117, 399], [1123, 396], [1148, 396], [1153, 400], [1158, 401], [1158, 404], [1150, 405], [1146, 408.5], [1123, 408.5], [1117, 405]], 11, 1), CYAN, { glow: 0.9 }],
  [plate([[1097, 399], [1113, 399], [1113, 405], [1097, 405]], 10.7, 0.6), CYAN, { glow: 0.7, far: false }],
];
for (const [s, c, q] of blaster) for (const b of ['gunR', 'gunL'] as Bone[]) gun(s, c, b, { step: 1.1, rough: 0.45, err: 0.3, ...q });
}

export default await (async () => {
const kit = collector(CX), { add, pair } = kit, { front, side, back } = brushes('ccs-m', CX, AZ, BACK), x0 = (x: number) => Math.abs(x - CX);

// ---------------------------------------------------------------- head
const skull = loft([[196, CX, 36, 604, 680], [215, CX, 40, 598, 687], [234, CX, 41.5, 598, 688.5], [246, CX, 41, 600, 686.5], [258, CX, 40.5, 606, 686.5], [270, CX, 38, 616, 685.5], [281, CX, 31.5, 628, 684], [290, CX, 22, 640, 681.5], [297, CX, 12, 650, 678], [301, CX, 5, 656, 673]], 4);
const face = blend(7,
  cut(cut(skull, ell([145, 247, 695], [13, 8, 6]), 6), ell([189, 247, 695], [13, 8, 6]), 6),
  cap([166, 246, 684], [165.5, 262, 687.5], 3, 4), ell([165.5, 265.5, 688], [6.5, 4.8, 6.5]),
  ell([143, 265, 672], [14, 12, 9]), ell([191, 265, 672], [14, 12, 9]), // cheeks
  ell([CX, 287, 678.5], [12, 3, 5]), ell([CX, 293, 674], [11, 7.5, 8]), // lower lip, chin
);
const faceArt = await behindVisor({
  name: 'ccs-m', at: [1100, 160, 1232, 304], to: ([x, y]) => [145 + (x - 1139.5) / 1.286, 233.5 + (y - 214) / 1.286],
  visor: [[1100, 210], [1230, 210], [1230, 240], [1214, 254.5], [1182, 254.5], [1171, 246], [1165, 243.5], [1158, 246], [1147, 254.5], [1118, 254.5], [1100, 242]],
  clear: [[1120, 217], [1211, 217], [1211, 239], [1205, 246.5], [1187, 246.5], [1176, 238.5], [1165, 235], [1154, 238.5], [1144, 246.5], [1124, 246.5], [1119, 240]],
  fill: [[[1127, 172], [1154, 172], [1158, 178], [1147, 189], [1137, 203.5], [1131, 203], [1129, 190]], [[1186, 168], [1212, 172], [1212, 184], [1203, 194], [1190, 199], [1188, 198], [1193, 188], [1192, 178]], [[1156, 226], [1174, 226], [1174, 240], [1156, 240]], [[1193, 272], [1216, 272], [1216, 288], [1193, 288]], [[1100, 236], [1122, 246], [1126, 258], [1112, 264], [1100, 250]], [[1208, 252], [1230, 236], [1230, 264], [1206, 262]]],
  face: [[1113, 206], [1114, 194], [1122, 188], [1132, 182], [1156, 179], [1192, 178], [1208, 183], [1214, 194], [1217, 206], [1218, 236], [1207, 254], [1201, 268], [1193, 280], [1179, 290], [1166, 294.5], [1153, 291], [1142, 281], [1133, 267], [1127, 254], [1118, 238]], soft: 2.2,
});
const neck = loft([[268, CX, 23, 608, 664], [288, CX, 18.5, 610, 661], [304, CX, 18.5, 606, 659], [328, CX, 27, 604, 659]], 4);
add(blend(5, face, neck), SKIN, (_x, y) => ['chest', 'head', smooth(322, 296, y)], { step: 1.3, rough: 0.62, err: 0.2, errLo: 1.6, decals: [faceArt, jawShade(CX, 302, 20)] });

// ---------------------------------------------------------------- hair: a cap inside the drawn outline and one clump for every drawn spike
const hairArt = await Promise.all([
  front([86, 134, 228, 240], { trim: 2.2, scale: 4.5, clip: [[[88, 132], [226, 132], [222, 190], [225, 205], [222, 214], [214, 228], [208, 230], [206, 216], [201, 205], [196, 213], [185, 222], [189, 209], [184, 203], [163, 203], [150, 213], [142, 227], [139, 212], [128, 217], [122, 224], [121, 230], [111, 233], [88, 210]]] }),
  back([794, 134, 938, 284], { trim: 2.2, scale: 3.5, clip: [[[795, 132], [936, 132], [936, 226], [917, 228], [903, 247], [898, 262], [886, 275], [884, 279], [838, 279], [824, 262], [818, 245], [812, 226], [807, 205], [803, 185]]] }),
  side([562, 134, 702, 284], { trim: 2.2, scale: 4, clip: [[[560, 132], [700, 132], [700, 218], [693, 216], [690, 208], [684, 214], [678, 226], [676, 212], [672, 209], [660, 217], [647, 228], [638, 231], [626, 228], [614, 230], [594, 193], [584, 194], [606, 237], [601, 245], [601, 256], [606, 266], [614, 272], [614, 278], [606, 278], [575, 226]]] }),
].map((d) => toned(d, 0.92, -14)));
const hairline: F = (x, y, z) => { const low = z > 646 ? lerp(231, 205, smooth(646, 676, z)) : lerp(279, 231, smooth(606, 638, z)); return y - (z > 676 ? 204 + smooth(20, 40, x0(x)) * 14 : low); };
const capHair = both(loft([[153, CX, 10, 626, 654], [160, CX, 26, 612, 667], [170, CX, 40, 593, 681], [182, CX, 46, 585, 688.5], [198, CX, 49, 581, 692], [214, CX, 49, 580, 691], [230, CX, 46.5, 580, 684], [246, CX, 43, 585, 672], [258, CX, 38, 593, 664], [270, CX, 31, 602, 655], [280, CX, 24, 609, 648]], 4), { f: hairline }, 3);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 212, 634], 0.55, 8, 1);
const both2 = (...p: [number, number, number, number][]) => [1, -1].map((s) => lk(...p.map(([x, y, z, w]) => [CX + s * x, y, z, w] as [number, number, number, number])));
const mop = union(capHair,
  lk([178, 190, 687, 9], [166, 171, 676, 19], [147, 161, 664, 17], [133, 153, 652, 10], [126, 139, 644, 0]), lk([182, 186, 680, 11], [186, 168, 662, 18], [177, 157, 640, 15], [167, 151, 622, 9], [161, 140.5, 607, 0]),
  lk([172, 187, 681, 10], [146, 180, 667, 18], [120, 179, 646, 15], [106, 174, 634, 9], [99, 161.5, 626, 0]), lk([160, 192, 664, 11], [130, 195, 646, 17], [110, 204, 628, 10], [92, 203.5, 610, 0]),
  lk([186, 185, 692, 9], [198, 174, 688, 11], [203, 166, 683, 7], [195, 154.5, 677, 0]), lk([188, 187, 682, 9], [203, 181, 672, 10], [212, 178, 662, 6], [220, 181, 652, 0]),
  lk([190, 189, 684, 10], [206, 191, 672, 14], [216, 197, 660, 8.5], [223, 206, 648, 0]), lk([194, 192, 668, 11], [209, 198, 652, 13], [215, 205, 644, 8], [221, 213, 636, 0]),
  lk([166, 187, 690, 10], [142, 195, 686, 15], [124, 208, 673, 12], [115, 220, 660, 6], [111, 231.5, 648, 0]), lk([176, 185, 691, 8], [157, 177, 688, 9], [142, 176, 680, 6], [129, 179, 672, 0]),
  lk([172, 192, 691, 9], [156, 191, 694, 12], [147, 203, 694, 9.5], [142, 216, 692, 6], [142, 228, 688, 0]), lk([178, 194, 692, 8], [190, 191, 693, 10], [197, 203, 692, 8], [192, 213, 693, 5], [185, 221, 694, 0]), lk([174, 188, 692, 9], [174, 197, 695, 8], [172, 206, 694, 0]),
  lk([172, 166, 652, 14], [160, 162, 626, 18], [153, 163, 602, 13], [148, 163.5, 580, 0]), lk([184, 168, 652, 13], [192, 165, 624, 17], [195, 168, 602, 12], [193, 173, 582, 0]), lk([172, 164, 622, 14], [168, 170, 597, 17], [165, 178, 583, 11], [163, 188, 568, 0]),
  lk([152, 172, 598, 12], [144, 190, 584, 14], [141, 207, 578, 9], [140, 222, 569, 0]), lk([186, 172, 598, 12], [193, 190, 584, 14], [196, 207, 579, 9], [194, 222, 571, 0]), lk([169, 180, 584, 12], [170, 196, 577, 13], [170, 212, 575, 8], [167, 227, 572, 0]),
  ...both2([40, 188, 664, 10], [47, 196, 642, 13], [49.5, 204, 620, 9], [49, 212, 604, 0]), ...both2([38, 206, 634, 9], [46.5, 212, 614, 12], [44, 220, 596, 8], [37, 229, 584, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.5, err: 0.24, errLo: 2.1, decals: hairArt, guide: capHair });

headgear(kit, { cx: CX, az: AZ, cup: [250, 619], half: 54, r: 20.5, top: 233.5, low: 263, notch: 8.5, wide: 47, front: 696, aerial: [[221, 236, 612], [228, 206, 594], [230.5, 197, 589]], star: true,
  mic: [[217, 264, 632, 3], [213, 272, 650, 2.4], [206, 279, 674, 2.2], [198, 283, 688, 2.4], [193, 283.5, 691, 3.8]] });

// ---------------------------------------------------------------- everything below the neck
const mx = (list: Pt[][]) => flipped(CX, list), bx = (list: Pt[][]) => flipped(BACK, list), two = (list: Pt[][]) => [...list, ...bx(list)];
const sleeveF: Pt[][] = [[[98, 338], [100, 345], [107, 365], [108, 385], [100, 405], [93, 428], [85, 438], [58, 430], [52, 420], [62, 390], [75, 365], [82, 358], [92, 356], [97, 340]]];
const sleeveB: Pt[][] = [[[797, 338], [802, 350], [806, 370], [800, 392], [794, 415], [782, 438], [752, 432], [749, 420], [762, 385], [776, 358], [790, 355], [793, 338]]];
const legF: Pt[][] = [[[136, 452], [166, 452], [166, 491], [158, 504], [134, 497]], [[112, 455], [120, 455], [117, 495], [109, 478]], [[103, 512], [118, 514], [155, 524], [153, 545], [139, 549], [135, 535], [110, 533], [102, 540]], [[101, 560], [104, 575], [128, 578], [138, 563], [146, 563], [149, 580], [140, 597], [104, 598], [95, 580], [97, 566]]];
const legB: Pt[][] = [[[812, 450], [863, 450], [863, 493], [852, 506], [806, 493], [809, 478]], [[800, 511], [850, 521], [848, 540], [843, 548], [798, 542]], [[799, 559], [842, 563], [843, 585], [836, 600], [799, 600], [791, 582]]];
const padB: Pt[][] = [[[796, 315], [825, 305], [828, 330], [804, 337]]], padF: Pt[][] = [[[101, 315], [126, 305], [130, 327], [107, 336]]], kneeF: Pt[][] = [[[108, 536], [130, 535], [135, 546], [135, 558], [129, 572], [116, 575], [106, 570], [101, 556], [103, 543]]];
outfit(kit, {
  cx: CX, backCx: BACK, az: AZ, k: 1, dz: 0, body: [], arm: [], grip: PLATE, soleY: 682,
  art: {
    coat: [
      front([100, 300, 234, 434], { min: 0.5, scale: 3.5, glow: 0.12, clip: [[[134, 304], [140, 318], [146, 330], [146, 380], [143, 431], [106, 428], [105, 414], [109, 395], [110, 370], [104, 345], [100, 339], [107, 339], [133, 330]], [[200, 304], [194, 318], [188, 330], [188, 380], [191, 431], [227, 428], [228, 414], [224, 395], [223, 370], [229, 345], [233, 339], [227, 339], [202, 330]]] }),
      back([794, 300, 930, 434], { min: 0.5, scale: 4, glow: 0.3, clip: [[[828, 304], [896, 304], [897, 330], [922, 339], [918, 360], [917, 390], [921, 418], [918, 429], [806, 429], [802, 418], [807, 390], [806, 360], [802, 339], [827, 331]]] }),
    ],
    hem: [back([798, 428, 926, 452], { min: 0.5, scale: 3.5, clip: [[[807, 429], [917, 429], [916, 447], [808, 447]]] })],
    shirt: [front([140, 318, 194, 432], { min: 0.8, scale: 3.5, clip: [[[150, 322], [182, 322], [181, 340], [182, 380], [185, 428], [149, 428], [152, 380], [152, 340]]] })],
    sleeve: [
      front([46, 314, 112, 440], { min: 1.75, scale: 3.5, glow: 0.25, clip: sleeveF }), front([222, 314, 288, 440], { min: 1.75, scale: 3.5, glow: 0.25, clip: mx(sleeveF) }),
      back([742, 314, 810, 444], { min: 1.75, scale: 3.5, glow: 0.25, clip: sleeveB }), back([914, 314, 982, 444], { min: 1.75, scale: 3.5, glow: 0.25, clip: bx(sleeveB) }),
      side([580, 312, 650, 440], { scale: 3.5, glow: 0.25, clip: [[[598, 322], [612, 318], [630, 322], [640, 340], [640, 370], [637, 395], [645, 420], [645, 430], [612, 439], [604, 432], [592, 410], [588, 380], [586, 350], [590, 335]]], hide: [[[600, 332], [628, 332], [628, 354], [600, 354]]] }),
    ],
    cuff: [side([600, 426, 652, 458], { min: 1.7, scale: 3.5, clip: [[[608, 442], [640, 432], [645, 446], [615, 455]]] })],
    pad: [
      front([94, 298, 136, 344], { min: 1.5, scale: 4.5, clip: padF }), front([198, 298, 240, 344], { min: 1.5, scale: 4.5, clip: mx(padF) }), back([788, 298, 834, 344], { min: 1.5, scale: 4.5, clip: padB }), back([890, 298, 936, 344], { min: 1.5, scale: 4.5, clip: bx(padB) }),
    ],
    elbow: [back([752, 380, 800, 420], { min: 0, scale: 4, clip: [[[764, 390], [772, 385], [784, 390], [786, 400], [779, 414], [768, 413], [763, 403]]] }), back([924, 380, 972, 420], { min: 0, scale: 4, clip: bx([[[764, 390], [772, 385], [784, 390], [786, 400], [779, 414], [768, 413], [763, 403]]]) })],
    pants: [front([90, 446, 246, 604], { min: 1.1, clip: [...legF, ...mx(legF)] }), back([786, 446, 938, 604], { min: 1.1, clip: two(legB) }),
      side([588, 500, 664, 604], { inner: true, min: 0.5, clip: [[[603, 514], [610, 528], [642, 528], [652, 536], [640, 545], [604, 542]], [[602, 559], [629, 563], [631, 578], [642, 588], [642, 598], [594, 600], [592, 580]]] })],
    knee: [front([98, 532, 138, 578], { min: 0.9, scale: 4.5, clip: kneeF }), front([196, 532, 236, 578], { min: 0.9, scale: 4.5, clip: mx(kneeF) }), side([632, 532, 666, 578], { min: 0, inner: true, scale: 4, clip: [[[638, 548], [645, 536], [660, 540], [661, 558], [650, 572], [641, 572]]] })],
  },
});
return { name: 'ccs-m', cx: CX, backCx: BACK, sole: 682, axisZ: AZ, scale: 0.00525, parts: kit.parts } satisfies Sculpt;
})();
