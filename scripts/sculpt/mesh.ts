import { shrinkPaint } from './small.ts';
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import type { F, Solid } from './sdf.ts';
import { renderSheet, type SheetPaint } from './sheet.ts';

export const BONES = ['hips', 'chest', 'head', 'eyes', 'armR', 'foreR', 'armL', 'foreL', 'thighR', 'shinR', 'thighL', 'shinL', 'gunR', 'gunL', 'back'] as const; // same order as SKELETON in Hero.ts
export type Bone = (typeof BONES)[number];
/** Up to two bones; w is the share of the second. */
export type Weight = (x: number, y: number, z: number) => [a: Bone, b: Bone, w: number];
/** Artwork drawn as SVG in sheet pixels and projected onto the surface. */
export interface Decal { view: 'front' | 'back' | 'side'; rect: [number, number, number, number]; svg: string; glow?: boolean | number; scale?: number;
  /** Takes the paint from the design sheet instead of `svg`. */
  sheet?: SheetPaint;
  /** How squarely a triangle must face this view: 3 is head-on, 0 edge-on. Default 0.6. */
  min?: number;
  /** Side views only: also paint the surface facing the body's middle (inner leg, inner boot). */
  inner?: boolean }
export interface Part {
  s: Solid; color: string; w: Bone | Weight;
  rough?: number; metal?: number; glow?: number; glass?: boolean;
  /** Grid size in pixels and allowed simplification error for the close-up and battle models. */
  step?: number; err?: number; errLo?: number; far?: boolean;
  decals?: Decal[];
  /** Smooth stand-in whose surface direction picks the view, so clumps of hair or folds do not flicker between views. The view it faces most wins. */
  guide?: Solid;
}
export interface Sculpt { name: string; cx: number; backCx: number; sole: number; axisZ: number; scale: number; parts: Part[] }

/** Surface nets: one vertex per crossed cell, then pulled onto the exact surface. */
function polygonize(s: Solid, step: number) {
  const o = s.b.slice(0, 3).map((v) => v - step * 1.6), n = [0, 1, 2].map((k) => Math.ceil((s.b[k + 3] - s.b[k]) / step + 3.4)), [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // Sample in 4x4x4 blocks and skip blocks that are clearly far from the surface.
  const B = 4, reach = step * B * 0.87 * 2 + 1;
  for (let j = 0; j < ny; j += B) for (let k = 0; k < nz; k += B) for (let i = 0; i < nx; i += B) {
    const m = s.f(o[0] + (i + 1.5) * step, o[1] + (j + 1.5) * step, o[2] + (k + 1.5) * step), far = Math.abs(m) > reach;
    for (let jj = j; jj < Math.min(ny, j + B); jj++) for (let kk = k; kk < Math.min(nz, k + B); kk++) for (let ii = i; ii < Math.min(nx, i + B); ii++)
      v[id(ii, jj, kk)] = far ? m : s.f(o[0] + ii * step, o[1] + jj * step, o[2] + kk * step);
  }
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], tri: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    const edge = (a: number[], b: number[]) => {
      const p = v[id(i + a[0], j + a[1], k + a[2])], q = v[id(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) return;
      const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; c++;
    };
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { edge([0, a, b], [1, a, b]); edge([a, 0, b], [a, 1, b]); edge([a, b, 0], [a, b, 1]); }
    if (c) { cell[id(i, j, k)] = pos.length / 3; pos.push(o[0] + (i + x / c) * step, o[1] + (j + y / c) * step, o[2] + (k + z / c) * step); }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (Math.min(a, b, c, d) < 0) return; if (flip) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const p = v[id(i, j, k)] < 0;
    if (p !== v[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !p);
    if (p !== v[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !p);
    if (p !== v[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !p);
  }
  const nor = new Float32Array(pos.length);
  for (let a = 0; a < pos.length; a += 3) {
    let g = [0, 1, 0];
    for (let it = 0; it < 3; it++) {
      const [x, y, z] = pos.slice(a, a + 3), h = 0.35, d = s.f(x, y, z);
      g = [s.f(x + h, y, z) - s.f(x - h, y, z), s.f(x, y + h, z) - s.f(x, y - h, z), s.f(x, y, z + h) - s.f(x, y, z - h)].map((q) => q / (2 * h));
      const l = Math.hypot(...g) || 1;
      if (it < 2) for (let q = 0; q < 3; q++) pos[a + q] -= Math.max(-0.4 * step, Math.min(0.4 * step, d / l)) * (g[q] / l);
      g = g.map((q) => q / l);
    }
    nor.set(g, a);
  }
  return { pos: new Float32Array(pos), nor, tri: new Uint32Array(tri) };
}

const PAD = 4;
function layout(decals: Decal[]) {
  const W = 1024; let x = 8, y = 0, row = 0;
  const spots = [...new Set(decals)].map((d) => { const k = d.scale ?? 4, w = Math.round((d.rect[2] - d.rect[0]) * k), h = Math.round((d.rect[3] - d.rect[1]) * k); return { d, k, w, h, x: 0, y: 0 }; }).sort((a, b) => b.h - a.h);
  for (const s of spots) { if (x + s.w + PAD * 2 > W) { x = 0; y += row; row = 0; } s.x = x + PAD; s.y = y + PAD; x += s.w + PAD * 2; row = Math.max(row, s.h + PAD * 2); }
  const H = 2 ** Math.ceil(Math.log2(Math.max(8, y + row)));
  return { W, H, spots: new Map(spots.map((s) => [s.d, s])) };
}
async function draw({ W, H, spots: map }: ReturnType<typeof layout>) {
  const spots = [...map.values()], layers = await Promise.all(spots.map(async (s) => ({
    input: s.d.sheet ? await renderSheet(s.d, s.w, s.h) : await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="${s.d.rect[0]} ${s.d.rect[1]} ${s.d.rect[2] - s.d.rect[0]} ${s.d.rect[3] - s.d.rect[1]}">${s.d.svg}</svg>`)).png().toBuffer(), left: s.x, top: s.y,
  })));
  const img = sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers);
  return img.png().toBuffer();
}
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export interface Chunk { V: Record<'pos' | 'nor' | 'uv' | 'col' | 'surf' | 'bone' | 'w', number[]>; idx: Record<'hi' | 'hiGlass' | 'lo' | 'loGlass', number[]>; log: { part: string; near: number; far: number; ms: number }[] }
const artOf = (m: Sculpt) => layout(m.parts.flatMap((p) => p.decals ?? []));

/** Meshes the parts this worker owns. */
export async function mesh(m: Sculpt, mine: (i: number) => boolean): Promise<Chunk> {
  await MeshoptSimplifier.ready;
  const art = artOf(m);
  const V = { pos: [] as number[], nor: [] as number[], uv: [] as number[], col: [] as number[], surf: [] as number[], bone: [] as number[], w: [] as number[] };
  const idx = { hi: [] as number[], hiGlass: [] as number[], lo: [] as number[], loGlass: [] as number[] }, log: Chunk['log'] = [];
  const body = m.parts.filter((p) => !p.glass && !(typeof p.w === 'string' && p.w.startsWith('gun'))), guns = m.parts.filter((p) => !p.glass && !body.includes(p));
  const near = (list: Part[]): F => (x, y, z) => {
    let d = 30;
    for (const { s } of list) { const b = s.b, q = Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5])); if (q < d) d = Math.min(d, s.f(x, y, z)); }
    return d;
  };
  const boneAt = (p: Part, x: number, y: number, z: number) => typeof p.w === 'string' ? [p.w, p.w, 0] as const : p.w(x, y, z);
  for (const p of m.parts.filter((_, i) => mine(i))) {
    const t0 = performance.now(), g = polygonize(p.s, p.step ?? 1.6), before = idx.hi.length, beforeLo = idx.lo.length, isGun = guns.includes(p) || (typeof p.w === 'string' && p.w.startsWith('gun')), scene = near(isGun ? guns : body);
    // Triangles under a decal become their own piece so their texture coordinates never mix with plain ones.
    const groups = new Map<Decal | null, number[]>([[null, []]]);
    for (const d of p.decals ?? []) groups.set(d, []);
    const flat = (d: Decal, i: number) => [d.view === 'front' ? g.pos[i] : d.view === 'back' ? m.backCx - (g.pos[i] - m.cx) : g.pos[i + 2], g.pos[i + 1]];
    // Drop surface buried inside parts that move together with this one.
    const others = (isGun ? guns : body).filter((o) => o !== p && o.s.b.every((v, k) => (k < 3 ? v < p.s.b[k + 3] : v > p.s.b[k - 3]))), buried = new Uint8Array(g.pos.length / 3);
    if (!p.glass) for (let i = 0; i < buried.length; i++) {
      const [x, y, z] = g.pos.subarray(i * 3, i * 3 + 3), a = boneAt(p, x, y, z);
      for (const o of others) {
        const b = o.s.b; if (x < b[0] || y < b[1] || z < b[2] || x > b[3] || y > b[4] || z > b[5]) continue;
        const c = boneAt(o, x, y, z); if (a[0] !== c[0] || a[1] !== c[1] || Math.abs(a[2] - c[2]) > 0.08) continue;
        if (o.s.f(x, y, z) < -1.4) { buried[i] = 1; break; }
      }
    }
    for (let t = 0; t < g.tri.length; t += 3) {
      if (buried[g.tri[t]] && buried[g.tri[t + 1]] && buried[g.tri[t + 2]]) continue;
      const v = [g.tri[t] * 3, g.tri[t + 1] * 3, g.tri[t + 2] * 3], n = (k: number) => g.nor[v[0] + k] + g.nor[v[1] + k] + g.nor[v[2] + k];
      const c = [0, 1, 2].map((k) => (g.pos[v[0] + k] + g.pos[v[1] + k] + g.pos[v[2] + k]) / 3), q = p.guide?.f, e = 1.5;
      let d3 = [n(0), n(1), n(2)];
      if (q) { d3 = [0, 1, 2].map((k) => { const a = [...c], b = [...c]; a[k] += e; b[k] -= e; return q(a[0], a[1], a[2]) - q(b[0], b[1], b[2]); }); const l = Math.hypot(...d3) || 1; d3 = d3.map((v) => (v / l) * 3); }
      const facing = (d: Decal) => (d.view === 'front' ? d3[2] : d.view === 'back' ? -d3[2] : d.inner ? Math.abs(d3[0]) : Math.sign(c[0] - m.cx) * d3[0]);
      const inside = (d: Decal) => v.every((i) => { const [a, b] = flat(d, i); return a > d.rect[0] && a < d.rect[2] && b > d.rect[1] && b < d.rect[3]; });
      const fits = (p.decals ?? []).filter((d) => (q || facing(d) >= (d.min ?? 0.6)) && inside(d)), hit = q ? fits.sort((a, b) => facing(b) - facing(a))[0] : fits[0];
      groups.get(hit ?? null)!.push(g.tri[t], g.tri[t + 1], g.tri[t + 2]);
    }
    // Pieces share positions along their edges, so the simplifier treats those edges as seams and keeps them closed.
    {
      const pos: number[] = [], nor: number[] = [], art2: (Decal | null)[] = [], local: number[] = [];
      for (const [d, tri] of groups) {
        const map = new Map<number, number>();
        for (const i of tri) {
          let q = map.get(i); if (q === undefined) { map.set(i, (q = art2.length)); art2.push(d); pos.push(...g.pos.subarray(i * 3, i * 3 + 3)); nor.push(...g.nor.subarray(i * 3, i * 3 + 3)); }
          local.push(q);
        }
      }
      if (!local.length) continue;
      const P = new Float32Array(pos), N = new Float32Array(nor), flags = ['ErrorAbsolute'] as never;
      const slim = (from: Uint32Array, err: number, k: number) => MeshoptSimplifier.simplifyWithAttributes(from, P, 3, N, 3, [k, k, k], null, 0, err, flags)[0] as Uint32Array;
      const hi = slim(new Uint32Array(local), (p.err ?? 0.32) * 2.2, 0.35), tiny = Math.hypot(p.s.b[3] - p.s.b[0], p.s.b[4] - p.s.b[1], p.s.b[5] - p.s.b[2]) < 9, lo = p.far === false || tiny ? new Uint32Array() : slim(hi, p.errLo ?? 3, 0.1);
      const used = new Map<number, number>();
      const put = (i: number) => {
        let q = used.get(i); if (q !== undefined) return q;
        used.set(i, (q = V.uv.length / 2));
        const d = art2[i], [x, y, z] = P.subarray(i * 3, i * 3 + 3), [nx, ny, nz] = N.subarray(i * 3, i * 3 + 3);
        V.pos.push((x - m.cx) * m.scale, (m.sole - y) * m.scale, (z - m.axisZ) * m.scale); V.nor.push(nx, -ny, nz);
        if (d) { const s = art.spots.get(d)!, [a, b] = [d.view === 'front' ? x : d.view === 'back' ? m.backCx - (x - m.cx) : z, y]; V.uv.push((s.x + (a - d.rect[0]) * s.k) / art.W, (s.y + (b - d.rect[1]) * s.k) / art.H); } else V.uv.push(1 / art.W, 1 / art.H);
        let occ = 0; for (const h of [2, 4.5, 9, 16]) occ += Math.max(0, h - scene(x + nx * h, y + ny * h, z + nz * h)) / h * (h < 5 ? 0.3 : 0.2);
        V.col.push(...hex(p.color), p.glass || p.glow ? 255 : Math.round(255 * Math.max(0.3, 1 - occ * 0.85)));
        V.surf.push(255 * (p.rough ?? 0.75), 255 * (p.metal ?? 0), 255 * (p.glow ?? 0), 255 * Number(d?.glow ?? 0));
        const [a, b, w] = typeof p.w === 'string' ? [p.w, p.w, 0] as const : p.w(x, y, z);
        V.bone.push(BONES.indexOf(a), BONES.indexOf(b)); V.w.push(Math.round(255 * w));
        return q;
      };
      // Sheet y points down, so the winding is flipped here.
      const push = (to: number[], t: Uint32Array) => { for (let i = 0; i < t.length; i += 3) to.push(put(t[i]), put(t[i + 2]), put(t[i + 1])); };
      push(p.glass ? idx.hiGlass : idx.hi, hi); push(p.glass ? idx.loGlass : idx.lo, lo);
    }
    log.push({ part: `#${m.parts.indexOf(p)} ${p.color}`, near: (idx.hi.length - before) / 3, far: (idx.lo.length - beforeLo) / 3, ms: Math.round(performance.now() - t0) });
  }
  return { V, idx, log };
}

/** Joins the workers' output and writes the game files. */
export async function write(m: Sculpt, chunks: Chunk[], out: string) {
  const art = await draw(artOf(m)), all = <K extends 'V' | 'idx'>(k: K, n: string, add = (_: number) => 0) => chunks.flatMap((c, i) => { const o = add(i); return (c[k] as Record<string, number[]>)[n].map((v) => v + o); });
  const V = Object.fromEntries(Object.keys(chunks[0].V).map((k) => [k, all('V', k)])) as Chunk['V'], offset = (i: number) => chunks.slice(0, i).reduce((t, c) => t + c.V.w.length, 0);
  const idx = Object.fromEntries(Object.keys(chunks[0].idx).map((k) => [k, all('idx', k, offset)])) as Chunk['idx'], log = chunks.flatMap((c) => c.log);
  console.log('close-up', log.sort((a, b) => b.near - a.near).slice(0, 10).map((l) => `${l.part} ${l.near}`).join(', '));
  console.log('battle', log.sort((a, b) => b.far - a.far).slice(0, 14).map((l) => `${l.part} ${l.far}`).join(', '));
  console.log('slowest', log.sort((a, b) => b.ms - a.ms).slice(0, 5).map((l) => `${l.part} ${l.ms} ms`).join(', '));
  const sizes: string[] = [];
  for (const [end, solid, glass] of [['', idx.hi, idx.hiGlass], ['-far', idx.lo, idx.loGlass]] as const) {
    // Each file carries only the vertices its model uses.
    const map = new Map<number, number>(), index = [...solid, ...glass].map((v) => { let q = map.get(v); if (q === undefined) map.set(v, (q = map.size)); return q; }), used = [...map.keys()], n = used.length;
    if (n > 65535) throw new Error('too many vertices');
    const pick = (k: keyof typeof V, size: number, f = (v: number) => v) => { const o: number[] = []; for (const v of used) for (let j = 0; j < size; j++) o.push(f(V[k][v * size + j])); return o; };
    const file = Buffer.concat([
      new Uint32Array([n, solid.length, glass.length]), new Int16Array(pick('pos', 3, (v) => Math.round(v * 8000))), new Uint16Array(pick('uv', 2, (v) => Math.round(v * 65535))), new Uint16Array(index),
      new Int8Array(pick('nor', 3, (v) => Math.round(v * 127))), new Uint8Array(pick('col', 4)), new Uint8Array(pick('surf', 4)), new Uint8Array(pick('bone', 2)), new Uint8Array(pick('w', 1)),
    ].map((q) => Buffer.from(q.buffer)));
    await writeFile(`${out}${end}.bin`, file);
    sizes.push(`${end || 'close-up'}: ${index.length / 3} triangles, ${n} vertices, ${(file.length / 1024).toFixed(0)} KB`);
  }
  await sharp(art).webp({ quality: 88, alphaQuality: 95, exact: true }).toFile(`${out}.webp`);
  await shrinkPaint(out);
  console.log(m.name, sizes.join('; '));
}
