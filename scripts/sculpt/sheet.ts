import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import type { Decal } from './mesh.ts';

/** Paint taken from a design sheet: `clip` outlines one garment or body part, everything outside it is filled from its nearest inside pixel. */
export interface SheetPaint {
  name: string;
  /** Outlines in sheet pixels of this view. Leave out to use the whole figure. The page background is always excluded. */
  clip?: [number, number][][];
  /** Outlines of things drawn in front of the part (weapon, strap, hand). The part's plain color shows there, softly. */
  hide?: [number, number][][];
  /** Pixels trimmed off the outline, which removes the dark ink line. Default 1.6. */
  trim?: number;
  /** Pixels over which the paint fades into the part's plain color at the outline. Default 0. */
  fade?: number;
  /** For sheets whose side view faces left: the axisZ to mirror about. */
  flip?: number;
  /** Front view only: take the pixels from the sharper face in assets/faces (docs/FACE_UPGRADE.md) wherever it covers the part; 'clean' is the one drawn without eyewear. */
  hd?: boolean | 'clean';
}
type Pt = [number, number];

const pages = new Map<string, Promise<{ rgb: Buffer; fig: Uint8Array; W: number; H: number }>>();
/** The sheet and a mask of everything that is not page background (same rules as figure_mask in cut-heroes.py). */
const page = (name: string) => {
  let p = pages.get(name);
  if (!p) pages.set(name, (p = (async () => {
    const { data: rgb, info: { width: W, height: H } } = await sharp(`assets/sheets/${name}.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const bg = new Uint8Array(W * H), out = new Uint8Array(W * H).fill(1);
    for (let i = 0; i < W * H; i++) {
      const [r, g, b] = rgb.subarray(i * 3, i * 3 + 3), mn = Math.min(r, g, b), mx = Math.max(r, g, b), y = (i / W) | 0;
      bg[i] = +((mn > 178 && mx - mn < 40) || (y > 640 && mn > 120 && mx - mn < 24) || (name === 'coe-m' && y > 645 && mn > 75 && mx - mn < 16)
        || (name === 'chs-f' && y > 650 && mn > 95 && mx > 225) || (name.startsWith('cass') && g > 225 && b > 175 && r > 160));
    }
    // The page is the biggest connected light area.
    const seen = new Uint8Array(W * H); let best: number[] = [];
    for (let s = 110 * W; s < 700 * W; s++) {
      if (!bg[s] || seen[s] || s % W < 20 || s % W > 1040) continue;
      const q = [s]; seen[s] = 1;
      for (let k = 0; k < q.length; k++) for (const n of [q[k] - 1, q[k] + 1, q[k] - W, q[k] + W]) if (n >= 0 && n < W * H && bg[n] && !seen[n]) { seen[n] = 1; q.push(n); }
      if (q.length > best.length) best = q;
    }
    for (const i of best) out[i] = 0;
    return { rgb, fig: out, W, H };
  })()));
  return p;
};

/** Squared distance to, and index of, the nearest set pixel (exact in rows then columns). */
function nearest(on: Uint8Array, w: number, h: number) {
  const from = new Int32Array(w * h).fill(-1), row = new Int32Array(w * h).fill(-1), d2 = new Float32Array(w * h).fill(1e9);
  for (let y = 0; y < h; y++) {
    let l = -1; for (let x = 0; x < w; x++) { if (on[y * w + x]) l = x; row[y * w + x] = l; }
    l = -1; for (let x = w - 1; x >= 0; x--) { if (on[y * w + x]) l = x; const a = row[y * w + x]; if (l >= 0 && (a < 0 || l - x < x - a)) row[y * w + x] = l; }
  }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let r = 0; r < h; r++) {
    if (r * r >= d2[y * w + x]) break;
    for (const v of r ? [y - r, y + r] : [y]) { if (v < 0 || v >= h || row[v * w + x] < 0) continue; const dx = row[v * w + x] - x, d = dx * dx + r * r; if (d < d2[y * w + x]) { d2[y * w + x] = d; from[y * w + x] = v * w + row[v * w + x]; } }
  }
  return { from, d2 };
}

export async function renderSheet(d: Decal, w: number, h: number): Promise<Buffer> {
  const p = d.sheet!, { rgb, fig, W } = await page(p.name), M = 24; // margin so the filter never sees an edge
  const [z0, y0, z1, y1] = d.rect, x0 = p.flip === undefined ? z0 : 2 * p.flip - z1, cw = Math.round(z1 - z0) + M * 2, ch = Math.round(y1 - y0) + M * 2, ox = Math.round(x0) - M, oy = Math.round(y0) - M;
  const poly = async (list?: Pt[][]) => list && (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="${ox} ${oy} ${cw} ${ch}"><rect x="${ox}" y="${oy}" width="${cw}" height="${ch}" fill="#000"/>${list.map((q) => `<polygon points="${q.map((v) => v.join()).join(' ')}" fill="#fff"/>`).join('')}</svg>`)).removeAlpha().extractChannel(0).raw().toBuffer());
  const [clip, hide] = await Promise.all([poly(p.clip), poly(p.hide)]), out = new Uint8Array(cw * ch), hid = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const X = x + ox, Y = y + oy, i = y * cw + x; out[i] = +(X < 0 || X >= W || Y < 0 || !fig[Y * W + X] || !!(clip && clip[i] < 128)); hid[i] = +!!(hide && hide[i] > 128);
  }
  const edge = nearest(out, cw, ch).d2, trim = p.trim ?? 1.6, keep = out.map((o, i) => +(!o && edge[i] > trim * trim && !hid[i])), fill = nearest(keep, cw, ch), veil = hide && nearest(hid, cw, ch).d2;
  const px = Buffer.alloc(cw * ch * 4);
  for (let i = 0; i < cw * ch; i++) {
    const f = fill.from[i] < 0 ? i : fill.from[i], X = Math.min(W - 1, Math.max(0, (f % cw) + ox)), Y = ((f / cw) | 0) + oy; rgb.copy(px, i * 4, (Y * W + X) * 3, (Y * W + X) * 3 + 3);
    let a = 1; if (p.fade) a = out[i] ? 0 : Math.min(1, Math.max(0, Math.sqrt(edge[i]) - trim) / p.fade);
    if (veil) a = Math.min(a, Math.max(0, Math.sqrt(veil[i]) - 1) / 3);
    px[i * 4 + 3] = 255 * a;
  }
  const k = w / (z1 - z0), big = sharp(px, { raw: { width: cw, height: ch, channels: 4 } }).resize(Math.round(cw * k), Math.round(ch * k), { kernel: 'lanczos3', fit: 'fill' });
  const cut = sharp(await big.png().toBuffer()).extract({ left: Math.round(M * k), top: Math.round(M * k), width: w, height: h });
  const low = (p.flip === undefined ? cut : cut.flop()).png();
  if (!p.hd) return low.toBuffer();
  // Sharper face: its pixels replace the sheet's inside the outline, with a soft seam, and the sheet's own outline and fade stay.
  const file = `assets/faces/${p.name}${p.hd === 'clean' ? '_clean' : ''}.jpg`, box = existsSync(file) && (JSON.parse(readFileSync('assets/faces/boxes.json', 'utf8')) as Record<string, number[]>)[p.name];
  if (!box) throw new Error(`${p.name}: no sharper face in assets/faces`);
  const n = Math.round((box[2] - box[0]) * k), hi = await sharp(file).resize(n, n, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  const px2 = await sharp(await low.toBuffer()).ensureAlpha().raw().toBuffer();
  const near = (x: number, y: number) => { const X = Math.min(cw - 1, Math.max(0, x)), Y = Math.min(ch - 1, Math.max(0, y)); return keep[Y * cw + X]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = Math.round((z0 - box[0]) * k) + x, Y = Math.round((y0 - box[1]) * k) + y; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
    const u = x / k + M - 0.5, v = y / k + M - 0.5, a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b;
    const t = (near(a, b) * (1 - fu) + near(a + 1, b) * fu) * (1 - fv) + (near(a, b + 1) * (1 - fu) + near(a + 1, b + 1) * fu) * fv;
    for (let c = 0; c < 3; c++) px2[(y * w + x) * 4 + c] += t * (hi[(Y * n + X) * 3 + c] - px2[(y * w + x) * 4 + c]);
  }
  return sharp(px2, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

/** Paints a part from its sheet. `rect` is [x0, y0, x1, y1], in part coordinates for side views (z). */
export const paint = (view: Decal['view'], rect: Decal['rect'], sheet: SheetPaint, o: Partial<Decal> = {}): Decal => ({ view, rect, svg: '', sheet, scale: 2.5, min: 1.15, ...o });

type Opt = Omit<SheetPaint, 'name' | 'flip'> & { min?: number; scale?: number; glow?: boolean | number; mirror?: boolean; inner?: boolean };
/**
 * Paint brushes for one sheet. Give each part the views it can be seen from, most trusted first: the first decal that accepts a triangle wins.
 * All rects and outlines are plain sheet pixels, also for side views that face left. `mirror` borrows the paint from the figure's other side,
 * for a hand or leg hidden by the weapon; its rect is where the part is, its outlines where the paint is.
 */
export const brushes = (name: string, cx: number, axisZ: number, backCx: number, faceLeft = false) => {
  const make = (view: Decal['view'], mid: number, def: number) => (rect: Decal['rect'], { min, scale, glow, mirror, inner, ...o }: Opt = {}): Decal => {
    const swap = view === 'side' && faceLeft, r: Decal['rect'] = swap ? [2 * axisZ - rect[2], rect[1], 2 * axisZ - rect[0], rect[3]] : rect;
    return paint(view, r, { name, ...o, flip: swap || mirror ? mid : undefined }, { min: min ?? def, ...(scale && { scale }), ...(glow && { glow }), ...(inner && { inner }) });
  };
  return { front: make('front', cx, 1.9), back: make('back', backCx, 1.9), side: make('side', axisZ, 0.3) };
};
