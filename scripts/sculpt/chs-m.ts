import sharp from 'sharp';
import { band, blend, both, bump, cap, cut, discX, ell, frontZ, inflate, leaf, lerp, loft, rbox, slab, smooth, strand, turnY, union, type F, type Ring, type Solid } from './sdf.ts';
import type { Decal, Part, Sculpt } from './mesh.ts';
import { connectNeck, jawShade, makeBuilder, makeWeaponHelper, refinedEar, type Builder } from './parts.ts';
import { brushes, paint, renderSheet, type SheetPaint } from './sheet.ts';

// Shared by chs-m and chs-f: the medics wear the same gear, each cut to their own measured body.
type Pt = [number, number];
type Rect = Decal['rect'];
export const C = {
  WHITE: '#e3e4ea', SHADE: '#c9ccd9', BLUE: '#3b80b8', BLUE_LT: '#4d9ad0', BLUE_DK: '#2a5c8a', INK: '#2b3d55', STRAP: '#45444d', PLATE: '#64788a', STEEL: '#8391a1', STEEL_DK: '#525d6b', DARK: '#454a54',
  GLOW: '#48d2f8', GLOW_LT: '#c4f6ff', BAND: '#4a3f38',
};
/** Bakes a sheet decal into an SVG one: it can then be moved (`to`), flopped, shown in another view, or drawn over. */
export async function art(d: Decal, o: { to?: Rect; view?: Decal['view']; flop?: boolean; over?: string; under?: string; dark?: boolean; plainBelow?: number } = {}): Promise<Decal> {
  const k = d.scale ?? 2.5, [x0, y0, x1, y1] = d.rect; let png = await renderSheet(d, Math.round((x1 - x0) * k), Math.round((y1 - y0) * k));
  if (o.dark) { // hair: drop skin, page and rim light that slipped inside the outline, with a margin; the plain hair color shows there
    const { data, info: { width: W, height: H } } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), bad = new Uint8Array(W * H), m = Math.round(k * 0.8);
    for (let i = 0; i < W * H; i++) { const [a, g, b] = data.subarray(i * 4, i * 4 + 3); if ((a > 55 && a - b > a * 0.38) || b - a > 14 || Math.min(a, g, b) > 150) for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) { const x = (i % W) + u, y = ((i / W) | 0) + v; if (x >= 0 && x < W && y >= 0 && y < H) bad[y * W + x] = 1; } }
    for (let i = 0; i < W * H; i++) { const y = y0 + ((i / W) | 0) / k; if (bad[i]) data[i * 4 + 3] = 0; else if (o.plainBelow) data[i * 4 + 3] = Math.round(data[i * 4 + 3] * Math.max(0, Math.min(1, (o.plainBelow - y) / 9))); }
    png = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).blur(1.2).png().toBuffer();
  }
  const r = o.to ?? d.rect, w = r[2] - r[0];
  const img = `<image ${o.flop ? `transform="translate(${r[0] * 2 + w} 0) scale(-1 1)"` : ''} x="${r[0]}" y="${r[1]}" width="${w}" height="${r[3] - r[1]}" preserveAspectRatio="none" href="data:image/png;base64,${png.toString('base64')}"/>`;
  return { ...d, sheet: undefined, rect: r, view: o.view ?? d.view, svg: (o.under ?? '') + img + (o.over ?? '') };
}
const mirrorX = (cx: number, b: Solid): Solid => ({ f: (x, y, z) => b.f(2 * cx - x, y, z), b: [2 * cx - b.b[3], b.b[1], b.b[2], 2 * cx - b.b[0], b.b[4], b.b[5]] });
/** Cylinder standing up (axis y) or pointing forward (axis z). */
const cylY = (x0: number, z0: number, y0: number, y1: number, r: number, e = 2): Solid => ({ f: (x, y, z) => { const a = Math.hypot(x - x0, z - z0) - r + e, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + e; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e; }, b: [x0 - r, y0, z0 - r, x0 + r, y1, z0 + r] });
const cylZ = (x0: number, y0: number, z0: number, z1: number, r: number, e = 1.2): Solid => ({ f: (x, y, z) => { const a = Math.hypot(x - x0, y - y0) - r + e, b = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + e; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e; }, b: [x0 - r, y0 - r, z0, x0 + r, y0 + r, z1] });

/** The syringe rifle, traced from the WEAPON panel of chs-m and painted from it. */
export function addRifle(B: Builder, SOLE: number, S: number, yaw: number) {
  const { cx: CX, axisZ: AZ, add } = B, W = makeWeaponHelper(CX, SOLE, AZ, 1084, 474, S), { gz, gy } = W, V = 427.5;
  const from = (rect: Rect, clip: Pt[][], o: Partial<Decal> = {}, p: Partial<SheetPaint> = {}): Decal => {
    const d = paint('side', [gz(rect[0]), gy(rect[1]), gz(rect[2]), gy(rect[3])], { name: 'chs-m', clip, trim: 1.5, ...p } as SheetPaint, { min: 0.7, inner: true, scale: 3.4, ...o });
    return Object.assign(d, { src: rect });
  };
  const bake = async (d: Decal): Promise<Decal> => { const { src, ...q } = d as Decal & { src: Rect }; return art({ ...q, rect: src }, { to: d.rect }).then((r) => ({ ...r, scale: (d.scale ?? 3.4) / S })); };
  const gun = async () => {
    const put = async (s: Solid, color: string, o: Partial<Part> = {}, d?: Decal) => add(turnY(s, CX, AZ, yaw), color, 'gunR', { step: 1.05, rough: 0.42, err: 0.24, errLo: 1.6, ...o, ...(d && { decals: [await bake(d)] }) });
    const cz = (u0: number, u1: number, r: number, v = V) => cylZ(CX, gy(v), gz(u0), gz(u1), r * S);
    const tube = (a: Pt, b: Pt, r: number) => { // cylinder between two panel points
      const A = [gz(a[0]), gy(a[1])], D = [gz(b[0]) - A[0], gy(b[1]) - A[1]], l = Math.hypot(...D), R = r * S;
      return { f: (x: number, y: number, z: number) => { const t = ((z - A[0]) * D[0] + (y - A[1]) * D[1]) / l, n = ((z - A[0]) * -D[1] + (y - A[1]) * D[0]) / l, p = Math.hypot(x - CX, n) - R + 1, q = Math.abs(t - l / 2) - l / 2 + 1; return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - 1; }, b: [CX - R, Math.min(A[1], A[1] + D[1]) - R, Math.min(A[0], A[0] + D[0]) - R, CX + R, Math.max(A[1], A[1] + D[1]) + R, Math.max(A[0], A[0] + D[0]) + R] } as Solid;
    };
    const stock: Pt[] = [[1027, 421], [1068, 421], [1070, 446], [1052, 446], [1034, 464], [1027, 464]], hole: Pt[] = [[1033, 438], [1047, 438], [1033, 454]];
    await put(cut(W.plate(stock, 5.4 * S, 1.2), W.plate(hole, 12, 0.4)), C.WHITE, {}, from([1022, 416, 1074, 468], [stock]));
    await put(W.plate([[1018, 424], [1022, 421], [1030, 421], [1031, 464], [1022, 464], [1019, 440]], 7 * S, 1.6), C.BLUE, {}, from([1014, 416, 1034, 468], [[[1018, 422], [1029, 422], [1030, 463], [1021, 463]]]));
    await put(cz(1064, 1080, 9, 433), C.STEEL_DK, { metal: 0.3 });
    const body: Pt[] = [[1074, 426], [1082, 419], [1096, 414], [1106, 408], [1150, 408], [1153, 400], [1162, 400], [1164, 412], [1164, 446], [1158, 461], [1148, 461], [1140, 456], [1124, 456], [1120, 448], [1096, 448], [1080, 443], [1075, 438]];
    await put(W.plate(body, 10 * S, 2.4), C.WHITE, {}, from([1070, 396, 1168, 465], [body], { min: 0.9 }));
    const handle: Pt[] = [[1072, 443], [1098, 446], [1122, 448], [1121, 468], [1094, 468], [1088, 486], [1090, 496], [1106, 496], [1114, 489], [1124, 496], [1110, 503], [1084, 503], [1064, 494], [1066, 484], [1080, 462], [1080, 450]];
    await put(cut(W.plate(handle, 6 * S, 1.6), W.plate([[1100, 453], [1118, 453], [1116, 464], [1103, 464]], 12, 0.4)), C.DARK, { rough: 0.6 }, from([1060, 440, 1128, 507], [handle]));
    await put(W.plate([[1112, 420], [1147, 420], [1147, 439], [1112, 439]], 10.8 * S, 1), C.GLOW, { glow: 0.45, rough: 0.2, errLo: 1.2 }, from([1108, 416, 1151, 443], [[[1112, 420], [1147, 420], [1147, 439], [1112, 439]]], { glow: 0.45 }));
    await put(discX([CX, gy(418), gz(1088)], 6 * S, 7 * S), C.STEEL, { metal: 0.35, far: false });
    for (const [a, b, r, m0, m1] of [[[1091, 393], [1105, 413], 5.8, 0.24, 0.74], [[1115, 406.5], [1151, 406.5], 7, 0.3, 0.84], [[1140, 457], [1113, 495], 7.8, 0.24, 0.74]] as [Pt, Pt, number, number, number][]) {
      const at = (t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      await put(union(tube(a, at(m0), r), tube(at(m1), b, r)), C.STEEL, { metal: 0.45, rough: 0.35 });
      await put(tube(at(m0), at(m1), r * 0.88), C.GLOW, { glow: 0.75, rough: 0.15 });
      await put(tube(at(m0 + 0.04), at(m1 - 0.04), r * 0.92), C.GLOW_LT, { glow: 0.9, rough: 0.15, far: false });
      B.parts.pop(); // a plain bright tube reads cleaner than a second layer
    }
    await put(cz(1161, 1172, 15), C.STEEL_DK, { metal: 0.35 });
    await put(cz(1170, 1226, 5.6), C.STEEL, { metal: 0.4 });
    const coil: [number, number, number, number][] = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * Math.PI * 6 + 2.2; coil.push([CX + Math.cos(a) * 11 * S, gy(V) + Math.sin(a) * 11 * S, gz(lerp(1176, 1221, t)), 2.6 * S]); }
    await put(strand(coil, 2), C.GLOW, { glow: 0.85, rough: 0.15, errLo: 1.4 });
    await put(W.plate([[1158, 403], [1230, 403], [1230, 411], [1158, 411]], 5 * S, 1.4), C.WHITE);
    await put(W.plate([[1158, 441], [1230, 443], [1230, 453], [1158, 453]], 5.5 * S, 1.4), C.STEEL_DK);
    const guard: Pt[] = [[1162, 445], [1218, 445], [1219, 452], [1217, 463], [1164, 463], [1162, 458]];
    await put(W.plate(guard, 9 * S, 2.4), C.BLUE, { rough: 0.5 }, from([1158, 441, 1223, 467], [guard]));
    const fins: Pt[] = [[1223, 412], [1229, 404], [1232, 396], [1240, 396], [1240, 459], [1232, 459], [1227, 450], [1223, 444]];
    await put(blend(2, W.plate(fins, 6 * S, 1.8), cz(1223, 1242, 16)), C.WHITE, {}, from([1219, 392, 1246, 463], [[[1223, 412], [1229, 404], [1232, 396], [1240, 396], [1242, 416], [1242, 442], [1240, 459], [1232, 459], [1227, 450], [1223, 444]]], { min: 1.1 }));
    await put(union(cz(1241, 1252, 12), cz(1251, 1262, 8)), C.STEEL_DK, { metal: 0.45, rough: 0.35 });
    await put(union(cz(1261, 1284, 5.4), cap([CX, gy(V), gz(1282)], [CX, gy(V), gz(1289)], 4 * S, 1.6 * S)), C.GLOW, { glow: 0.8, rough: 0.12 });
    await put(cap([CX, gy(V), gz(1286)], [CX, gy(V), gz(1310)], 1.5 * S, 0.6), C.STEEL, { metal: 0.6, rough: 0.3 });
  };
  return gun();
}

/** Tank backpack. `y0` is the top of the big cap, tank center (CX, zc), `hoses` in part coordinates. */
export function addPack(B: Builder, o: { zc: number; r: number; cap: number; top: number; band: number; bot: number; end: number; plate: [y0: number, y1: number, half: number, z0: number, z1: number]; gauge: number; gaugeArt: Decal; hoses: [number, number, number, number][][]; ports: [number, number, number][] }) {
  const { cx: CX, backCx: BK, add } = B, { zc, r } = o, S = { step: 1.2, rough: 0.35, metal: 0.4, errLo: 1.6 } as const;
  const liquid = (c: number, view: 'back' | 'side'): Decal => ({ view, rect: [c - r - 1, o.top - 2, c + r + 1, o.bot + 2], scale: 3, glow: 0.55, min: view === 'back' ? 1.6 : 0,
    svg: `<defs><linearGradient id="q"><stop offset="0" stop-color="#1c86cf"/><stop offset=".3" stop-color="#35c4f3"/><stop offset=".6" stop-color="#5fe8ff"/><stop offset="1" stop-color="#1f93d8"/></linearGradient></defs>
      <rect x="${c - r - 1}" y="${o.top - 2}" width="${r * 2 + 2}" height="${o.bot - o.top + 4}" fill="url(#q)"/><rect x="${c - r - 1}" y="${o.top - 2}" width="${r * 2 + 2}" height="17" fill="#9ccfe2"/><rect x="${c - r - 1}" y="${o.top + 13}" width="${r * 2 + 2}" height="3" fill="#b6f7ff"/>
      ${[-0.42, 0.4].map((k) => `<ellipse cx="${c + r * k}" cy="${o.top + 7}" rx="4.5" ry="3.6" fill="#f2fcff"/>`).join('')}<rect x="${c - r * 0.72}" y="${o.top + 18}" width="4" height="${o.bot - o.top - 24}" rx="2" fill="#c9f8ff" opacity=".6"/>
      ${[[0.45, 24, 1.8], [0.2, 30, 1.1], [-0.2, 27, 1.4], [0.6, 58, 1.6], [-0.35, 66, 1.4], [0.5, 80, 2], [-0.15, 88, 1.5], [0.1, 97, 1.2]].map(([k, y, q]) => `<circle cx="${c + r * k}" cy="${o.top + y}" r="${q}" fill="#dcfbff" opacity=".85"/>`).join('')}` });
  add(both(cylY(CX, zc, o.top - 4, o.bot + 4, r, 6), { f: (x, y, z) => Math.hypot(x - CX, z - zc) - r + Math.max(0, o.top + 8 - y) * 0.35 }, 2), C.GLOW, 'chest', { step: 1.2, glow: 0.5, rough: 0.12, errLo: 1.3, decals: [liquid(BK, 'back'), liquid(zc, 'side')] });
  add(union(cylY(CX, zc, o.cap, o.top + 1, r - 1.5, 3.5), cylY(CX, zc, o.cap - 7, o.cap + 2, 13, 2), cylY(CX, zc, o.cap - 13, o.cap - 5, 7.5, 2)), C.STEEL, 'chest', S);
  add(union(cylY(CX, zc, o.bot - 2, o.end - 6, r + 2, 2), blend(3, cylY(CX, zc, o.end - 8, o.end, r - 5, 4), cylY(CX, zc, o.end - 2, o.end + 6, 8, 2))), C.STEEL, 'chest', S);
  add(cylY(CX, zc, o.band, o.band + 13, r + 3, 2), C.STEEL_DK, 'chest', S);
  const [p0, p1, ph, z0, z1] = o.plate;
  add(rbox([CX, (p0 + p1) / 2, (z0 + z1) / 2], [ph, (p1 - p0) / 2, (z1 - z0) / 2], 6), C.PLATE, 'chest', { step: 1.4, rough: 0.55, errLo: 1.6 });
  for (const s of [-1, 1]) add(rbox([CX + s * (ph - 9), (p0 + p1) / 2 + 12, z0 - 0.5], [6, 20, 2.5], 1.8), C.STEEL, 'chest', { step: 1.1, rough: 0.45, metal: 0.3, far: false });
  // Gauge with its lead pipe, on the back of the tank.
  add(cylZ(CX, o.gauge, zc - r - 5, zc - r + 6, 15), C.STEEL, 'chest', { ...S, step: 1 });
  add(cylZ(CX, o.gauge, zc - r - 6, zc - r, 12.2, 0.6), C.WHITE, 'chest', { step: 0.9, rough: 0.4, errLo: 1, decals: [o.gaugeArt] });
  add(union(cap([CX, o.gauge + 14, zc - r - 1], [CX, o.gauge + 31, zc - r - 1], 2.6), ell([CX, o.gauge + 33, zc - r - 1], [7, 7, 4])), C.STEEL_DK, 'chest', { step: 1, rough: 0.4, metal: 0.4 });
  for (const h of o.hoses) add(strand(h, 6), C.GLOW, 'chest', { step: 1.1, glow: 0.55, rough: 0.15, errLo: 1.4 });
  for (const p of o.ports) add(ell(p, [6.5, 7, 5.5]), C.STEEL_DK, 'chest', { step: 1.1, rough: 0.4, metal: 0.4 });
}

/** One boot in its own axes, then turned out: white shell, blue sole, heel counter, two instep straps, tongue tab. zb and zf are the drawn heel and toe. */
export function addBoots(B: Builder, FX: number, turn: number, top: number, SOLE: number, zb: number, zf: number, halfToe: number, k = 1) {
  const D = 47 * k, BOOT = '#d9dce5', mid = zb + 25, r = 20, T = (s: Solid) => turnY(s, FX, mid, turn), toeC = zf - 21;
  const put = (s: Solid, c: string, o: Partial<Part> = {}) => B.pair(T(s), c, (k) => `shin${k}`, { step: 1.15, rough: 0.55, err: 0.22, errLo: 1.5, ...o });
  const shell = blend(9, loft([[top + 3, FX, 20.5 * k, zb + 2, zb + D], [top + 26, FX, 19.5 * k, zb + 2, zb + D], [top + 44, FX, 19.5 * k, zb + 1, zb + D + 6], [SOLE - 4, FX, 20 * k, zb + 1, zb + D + 19]], 3), ell([FX + 1, SOLE - 14, toeC], [halfToe - 2.5, 17, 18.5]), ell([FX, SOLE - 28, toeC - 15], [16, 14, 19]));
  put(both(shell, { f: (_x, y) => y - SOLE + 8 }), BOOT, { decals: [{ view: 'side', inner: true, min: 1.2, rect: [zb, top + 4, zf - 4, SOLE - 8], scale: 4, svg: `${BLUR}<g fill="#9aa2ba" filter="url(#b)" opacity=".6"><path d="M${zb} ${SOLE - 17} H${zf} V${SOLE} H${zb}Z"/><path d="M${zb + 25} ${top + 34} L${zb + 52} ${top + 12} L${zb + 58} ${top + 24} L${zb + 34} ${top + 46}Z"/><path d="M${zb} ${top} H${zf} V${top + 17} H${zb}Z"/></g><path d="M${zb + 3} ${top + 20} H${zb + 21} Q${zb + 24} ${top + 20} ${zb + 24} ${top + 23} V${top + 33} H${zb + 3} M${zf - 26} ${SOLE - 10} Q${zf - 24} ${SOLE - 24} ${zf - 32} ${SOLE - 33} M${zb + 25} ${SOLE - 14} Q${zb + 34} ${SOLE - 28} ${zb + 44} ${SOLE - 14}" fill="none" stroke="#8a93a8" stroke-width=".9"/><g fill="#9aa3b4" stroke="#59636f" stroke-width=".7"><circle cx="${zb + 30}" cy="${top + 19}" r="1.7"/><circle cx="${zb + 30}" cy="${top + 27}" r="1.7"/></g>` }] });
  const plan: F = (x, _y, z) => { const t = smooth(zb + 20, toeC, z), c = Math.max(zb + r, Math.min(toeC, z)); return Math.hypot((x - FX - t) * (21 / lerp(20.5 * k, halfToe + 1, t)), z - c) - 21; };
  const topOf = (z: number) => SOLE - 14.5 - 4 * smooth(toeC + 6, toeC + 16, z) - 2 * smooth(zb + 22, zb + 6, z);
  put({ f: (x, y, z) => { const a = plan(x, y, z) + 2, b = Math.max(topOf(z) - y, y - SOLE + Math.max(0, 1.6 * Math.cos(z * 0.5) - 0.4)) + 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - 2; }, b: [FX - 27, SOLE - 23, zb - 3, FX + 29, SOLE, zf + 2] }, C.BLUE, { rough: 0.6 });
  // Straps lie across the instep and run down and back on both sides, as in the side view.
  const t = (y: number, z: number) => (z - zb - D) * 0.66 + (y - top - 24) * 0.75, run = (y: number, z: number) => (zb + D - z) * 0.75 + (y - top - 24) * 0.66;
  put(union(band(shell, 1.5, (_x, y, z) => Math.max(Math.abs(t(y, z) - 0.5) - 7.9, run(y, z) - 20.5)), band(shell, 1.5, (_x, y, z) => Math.max(Math.abs(t(y, z) - 17.5) - 6.9, run(y, z) - 18.5))), C.INK, { step: 1, errLo: 1.6, rough: 0.6 });
  put(band(shell, 2.4, (_x, y, z) => Math.max(Math.abs(t(y, z) - 0.5) - 6.4, run(y, z) - 19)), C.BLUE, { step: 0.95, errLo: 1, rough: 0.5 });
  put(band(shell, 2.4, (_x, y, z) => Math.max(Math.abs(t(y, z) - 17.5) - 5.4, run(y, z) - 17)), C.BLUE, { step: 0.95, errLo: 1, rough: 0.5 });
  put(band(shell, 1.6, (x, y, z) => Math.max((Math.hypot((z - zb) / 29, (y - SOLE + 12) / 28, (x - FX) / 27) - 1) * 23, y - SOLE + 14)), C.BLUE_LT, { step: 1, errLo: 1.1 });
  // Padded cuff, open at the front for the tongue.
  put(band(shell, 1.8, (_x, y, z) => Math.max(y - top - 15, top + 3 - y, z - zb - 34)), BOOT, { step: 1.1, errLo: 1.3 });
  put(rbox([FX, top + 9, zb + D - 1], [9.5 * k, 11, 3.4], 2.6), BOOT, { step: 1 });
  put(rbox([FX, top + 5.5, zb + D + 2.6], [5.6, 6, 1.6], 1), C.BLUE, { step: 0.9, errLo: 0.9 });
  put(rbox([FX, top + 11, zb], [5.4, 7, 1.8], 1), C.BLUE, { step: 0.9, errLo: 0.9 });
}

/** Bare hand, fingers curled as if around a grip; `hx` is the wrist center, `y0` the wrist. */
export function addHand(B: Builder, hx: number, y0: number, z0: number, skin: string, dark: string, s = 1) {
  const w = (k: 'L' | 'R') => `fore${k}` as const, o = { step: 0.95, rough: 0.6, err: 0.2, errLo: 1.7 };
  B.pair(blend(4, loft([[y0 - 6, hx, 9.5 * s, z0 - 13 * s, z0 + 13 * s], [y0 + 8, hx, 9.5 * s, z0 - 16 * s, z0 + 17 * s], [y0 + 22 * s, hx - 0.5, 9 * s, z0 - 17 * s, z0 + 18 * s], [y0 + 31 * s, hx - 1.5, 7.5 * s, z0 - 16 * s, z0 + 16 * s]], 3), cap([hx - 6, y0 + 8, z0 + 10 * s], [hx - 10, y0 + 19 * s, z0 + 18 * s], 5.4 * s, 4.8 * s)), skin, w, o);
  for (const dz of [-12, -4, 4.4, 12.4]) B.pair(strand([[hx - 0.5, y0 + 27 * s, z0 + dz * s, 4.7 * s], [hx - 1, y0 + 37 * s, z0 + (dz + 1) * s, 4.4 * s], [hx - 5.5, y0 + 43 * s, z0 + (dz + 1.5) * s, 4.2 * s], [hx - 12, y0 + 41 * s, z0 + (dz + 1.5) * s, 3.9 * s], [hx - 13.5, y0 + 35 * s, z0 + (dz + 1) * s, 3.5 * s]], 3), dz === 4.4 || dz === -12 ? skin : dark, w, o);
  B.pair(strand([[hx - 9, y0 + 16 * s, z0 + 16 * s, 4.8 * s], [hx - 13, y0 + 27 * s, z0 + 19 * s, 4.3 * s], [hx - 14, y0 + 36 * s, z0 + 17 * s, 3.6 * s]], 3), skin, w, o);
}

/** Standing collar: white shell, blue lining and blue edge. `lip(z)` is its top edge, `gap(y)` half the opening at the front. */
export function addCollar(B: Builder, ring: Solid, lip: (z: number) => number, gap: (y: number) => number, zFront: number, c0 = B.cx) {
  const open: F = (x, y, z) => (z > zFront ? gap(y) - Math.abs(x - c0) : -9), o = { step: 1, rough: 0.6, errLo: 1.1 } as const;
  const wall = (a: number, b: number, extra: F): Solid => both(cut(inflate(ring, a), inflate(ring, b)), { f: (x, y, z) => Math.max(lip(z) - y, open(x, y, z), extra(x, y, z)) }, 1);
  const edge: F = (x, y, z) => Math.max(lip(z) - y, open(x, y, z) * 0.95);
  B.add(wall(0, -3.4, (x, y, z) => 3.4 + edge(x, y, z)), C.WHITE, 'chest', o);
  B.add(wall(0.7, -4, (x, y, z) => -4 - edge(x, y, z)), C.BLUE_LT, 'chest', o);
  B.add(wall(-3, -4.6, (x, y, z) => 2 + edge(x, y, z)), C.BLUE_DK, 'chest', o);
}
/** Harness strap drawn along a center line (points for the hero's left; the right is mirrored): gray webbing, blue pad, white tie, darker lower end. */
export function strapDecal(cx: number, mid: (y: number) => number, y0: number, y1: number, tie: number, dark: number, k = 1): Decal {
  const p = (a: number, b: number) => { const q: string[] = []; for (let y = a; y <= b; y += 4) q.push(`${(cx + mid(y)).toFixed(1)} ${y}`); return `M${q.join(' L')}`; };
  const one = `<path d="${p(y0, y1)}" fill="none" stroke="#59636f" stroke-width="30"/><path d="${p(y0, y1)}" fill="none" stroke="${C.INK}" stroke-width="${14 * k}"/><path d="${p(y0, dark)}" fill="none" stroke="${C.BLUE_LT}" stroke-width="${12.4 * k}"/><path d="${p(dark, y1)}" fill="none" stroke="${C.BLUE}" stroke-width="${12.4 * k}"/>
    <rect x="${cx + mid(tie) - 12}" y="${tie - 5}" width="24" height="10" fill="${C.INK}"/><rect x="${cx + mid(tie) - 12}" y="${tie - 4}" width="24" height="8" fill="#e4e6ec"/>`;
  return { view: 'front', rect: [cx - 82, y0, cx + 82, y1], scale: 3, min: 0.9, svg: `${one}<g transform="translate(${cx * 2} 0) scale(-1 1)">${one}</g>` };
}
export const line = (d: string, c: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
export const soft = (d: string, o = 0.5) => `<path d="${d}" fill="#a9afc4" opacity="${o}" filter="url(#b)"/>`;
export const BLUR = '<defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>';
/** Stethoscope round the neck, lying on the tunic. */
export function addScope(B: Builder, torso: Solid, disc: Pt, left: Pt[], loop: Pt[], right: Pt[]) {
  const on = (p: Pt[], r: number, sub = 4) => strand(p.map(([x, y]) => [x, y, frontZ(torso, x, y) + r * 0.7, r]), sub), o = { step: 0.9, rough: 0.4, errLo: 1.1 };
  B.add(union(on(left, 2), on(right, 2), on(loop.slice(0, 5), 2.1)), C.INK, 'chest', o);
  B.add(union(on(loop.slice(4), 1.2), on([loop[0], ...loop.slice(-3).reverse()], 1.2)), C.STEEL, 'chest', { ...o, metal: 0.4 });
  const [x, y] = disc, z = frontZ(torso, x, y);
  B.add(cylZ(x, y, z - 2, z + 4, 9.5, 1.5), C.STEEL, 'chest', { step: 0.9, rough: 0.35, metal: 0.35, errLo: 1, decals: [{ view: 'front', rect: [x - 10, y - 10, x + 10, y + 10], scale: 6, min: 2, svg: `<rect x="${x - 10}" y="${y - 10}" width="20" height="20" fill="#5b6675"/><circle cx="${x}" cy="${y}" r="8" fill="#a5b0bd"/><circle cx="${x}" cy="${y}" r="5.4" fill="#dfe5ec" stroke="#66717f" stroke-width="1"/><circle cx="${x - 1.2}" cy="${y - 1.2}" r="2.6" fill="#f7f9fb"/>` }] });
}
/** Clip-on ID card. */
export function addBadge(B: Builder, torso: Solid, x: number, y: number) {
  const z = frontZ(torso, x, y);
  B.add(rbox([x, y, z + 0.8], [14, 10, 1.8], 1), '#e9edf3', 'chest', { step: 0.95, rough: 0.4, errLo: 1, decals: [{ view: 'front', rect: [x - 16, y - 12, x + 16, y + 12], scale: 6, min: 2, svg: `<rect x="${x - 16}" y="${y - 12}" width="32" height="24" fill="#eef1f6"/><rect x="${x - 16}" y="${y - 12}" width="32" height="7" fill="${C.BLUE}"/><rect x="${x - 11}" y="${y - 2.5}" width="8" height="9.5" rx="1" fill="#9aa5b5"/><circle cx="${x - 7}" cy="${y + 0.8}" r="2" fill="#6f7b8d"/><path d="M${x} ${y - 1} h11 M${x} ${y + 2.5} h9 M${x} ${y + 6} h10" stroke="#98a4b8" stroke-width="1.3"/>` }] });
  B.add(rbox([x, y - 11, z + 1.4], [2.6, 5, 1.8], 1), C.STEEL, 'chest', { step: 0.8, rough: 0.35, metal: 0.4 });
}
/** Seams, folds and shading of the white tunic, drawn from the parts of the sheet that the rifle leaves free. `u` are half widths of armhole, waist and hem, `y` the heights of shoulder, armpit, waist, hem. */
export function clothArt(c: number, [ua, uw, uh]: number[], [ys, ya, yw, yh]: number[], back = false) {
  const both2 = (f: (s: number) => string) => f(-1) + f(1), P = '#8a92a8';
  return BLUR + both2((s) => `<g fill="#9aa1bb" filter="url(#b)"><path opacity=".42" d="M${c + s * (ua + 8)} ${ya - 6} L${c + s * (ua - 9)} ${ya + 8} L${c + s * (uw - 6)} ${yw} L${c + s * (uh - 9)} ${yh} H${c + s * (uh + 6)} L${c + s * (uw + 5)} ${yw}Z"/>
    <path opacity=".6" d="M${c + s * (ua - 2)} ${ya + 4} L${c + s * (uw - 26)} ${ya + 30} L${c + s * (ua - 6)} ${ya + 18}Z"/><path opacity=".5" d="M${c + s * (uw - 2)} ${yw - 14} L${c + s * (uw - 34)} ${yw + 8} L${c + s * (uw - 4)} ${yw - 1}Z"/><path opacity=".5" d="M${c + s * (uw - 14)} ${yw + 10} L${c + s * (uh - 22)} ${yh - 6} L${c + s * (uh - 30)} ${yh - 6}Z"/><path opacity=".35" d="M${c + s * 14} ${ya + 26} L${c + s * 24} ${yw + 22} L${c + s * 18} ${yw + 24}Z"/></g>
    ${line(`M${c + s * (ua - 5)} ${ys} Q${c + s * (ua - 11)} ${(ys + ya) / 2} ${c + s * (ua - 3)} ${ya}`, P, 0.8)}${line(`M${c + s * (uw - 8)} ${ya + 14} Q${c + s * (uw - 13)} ${yw} ${c + s * (uh - 14)} ${yh - 6}`, P, 0.7, 0.75)}${line(`M${c + s * (uw - 3)} ${yw - 12} L${c + s * (uw - 20)} ${yw - 3} M${c + s * (uw - 2)} ${yw - 4} L${c + s * (uw - 14)} ${yw + 6}`, P, 0.7, 0.7)}`)
    + line(`M${c - uh - 2} ${yh - 7} Q${c} ${yh - 1} ${c + uh + 2} ${yh - 7}`, P, 0.8) + line(`M${c - uh - 2} ${yh - 4.6} Q${c} ${yh + 1.4} ${c + uh + 2} ${yh - 4.6}`, P, 0.5, 0.7)
    + (back ? line(`M${c - ua} ${ys + 14} Q${c} ${ys + 24} ${c + ua} ${ys + 14}`, P, 0.8) + line(`M${c} ${yw + 14} V${yh - 5}`, P, 0.6, 0.6) : '');
}
/** The tunic's side panel between front and back paint, shaded to meet both. */
export function flankArt(z0: number, z1: number, y0: number, y1: number): Decal {
  const w = z1 - z0, Z = (t: number) => z0 + w * t, Y = (t: number) => y0 + (y1 - y0) * t;
  return { view: 'side', rect: [z0, y0, z1, y1], scale: 2, min: 0.5, svg: `${BLUR}<rect x="${z0 - 9}" y="${y0 - 9}" width="${w + 18}" height="${y1 - y0 + 18}" fill="#9aa1bb" opacity=".42"/><g filter="url(#b)"><path fill="#fff" opacity=".35" d="M${Z(0.44)} ${Y(0.3)} L${Z(0.52)} ${Y(0.3)} L${Z(0.52)} ${Y(1)} L${Z(0.42)} ${Y(1)}Z"/><path fill="#9aa1bb" opacity=".6" d="M${Z(0.1)} ${Y(0.56)} L${Z(0.7)} ${Y(0.66)} L${Z(0.12)} ${Y(0.64)}Z M${Z(0.9)} ${Y(0.6)} L${Z(0.36)} ${Y(0.74)} L${Z(0.9)} ${Y(0.68)}Z"/></g>${line(`M${z0} ${y1 - 13} H${z1}`, '#8a92a8', 0.8)}` };
}
/** Sleeve folds and armhole seam, seen from the front or back; points are [offset, y]. */
export function sleeveArt(view: 'front' | 'back', c: number, u0: number, u1: number, y0: number, y1: number): Decal {
  const w = u1 - u0, X = (t: number) => c + u0 + w * t, Y = (t: number) => y0 + (y1 - y0) * t;
  const one = `<g fill="#9aa1bb" filter="url(#b)"><path opacity=".6" d="M${X(0)} ${Y(0.3)} L${X(0.3)} ${Y(0.55)} L${X(0.34)} ${Y(1.1)} L${X(0)} ${Y(1.1)}Z"/><path opacity=".55" d="M${X(0.22)} ${Y(0.34)} L${X(0.62)} ${Y(0.86)} L${X(0.5)} ${Y(0.9)}Z"/><path opacity=".4" d="M${X(0.5)} ${Y(0.3)} L${X(0.84)} ${Y(0.7)} L${X(0.74)} ${Y(0.74)}Z"/></g>
    ${line(`M${X(0.3)} ${Y(0.02)} Q${X(0.12)} ${Y(0.3)} ${X(0.16)} ${Y(0.7)}`, '#8a92a8', 0.8)}${line(`M${X(0.24)} ${Y(0.52)} L${X(0.5)} ${Y(0.7)} M${X(0.2)} ${Y(0.68)} L${X(0.4)} ${Y(0.82)}`, '#8a92a8', 0.7, 0.7)}`;
  return { view, rect: [c - u1 - 2, y0 - 2, c + u1 + 2, y1 + 6], scale: 2.5, min: 0.9, svg: `${BLUR}${one}<g transform="translate(${c * 2} 0) scale(-1 1)">${one}</g>` };
}
/** Painted form shading on bare arms: inner edge, elbow, forearm muscle. `m` gives the arm's middle and half width at y. */
export function armArt(view: 'front' | 'back', c: number, m: (y: number) => [number, number], y0: number, el: number, y1: number, shade: string, light: string): Decal {
  const p = (y: number, t: number) => { const [a, h] = m(y); return `${(c + a + h * t).toFixed(1)} ${y}`; }, ys = [y0, (y0 + el) / 2, el, (el + y1) / 2, y1], back = view === 'back';
  const one = `<g filter="url(#b)"><path fill="${shade}" opacity=".6" d="M${ys.map((y) => p(y, -1.4)).join(' L')} L${ys.map((y, i) => p(y, [-0.35, -0.5, -0.2, -0.5, -0.6][i])).reverse().join(' L')}Z"/><path fill="${shade}" opacity=".55" d="M${p(y0, -1.3)} L${p(y0, 1.3)} L${p(y0 + 9, 1.3)} L${p(y0 + 15, -1.3)}Z"/>
    <path fill="${light}" opacity=".55" d="M${p(el + 8, 0.2)} L${p(el + 20, 0.55)} L${p(y1 - 12, 0.3)} L${p(el + 24, 0.05)}Z"/>${back ? `<path fill="${shade}" opacity=".9" d="M${p(el - 3, -0.45)} L${p(el + 5, 0)} L${p(el - 3, 0.5)} L${p(el + 10, 0.25)} L${p(el + 10, -0.25)}Z"/><path fill="${light}" opacity=".7" d="M${p(el - 11, -0.2)} L${p(el - 11, 0.3)} L${p(el - 1, 0.2)} L${p(el - 1, -0.2)}Z"/>` : `<path fill="${shade}" opacity=".7" d="M${p(el - 6, -0.9)} L${p(el, 0.3)} L${p(el + 3, 0.25)} L${p(el + 2, -0.9)}Z"/>`}</g>
    ${back ? line(`M${p(el + 2, -0.35)} Q${p(el + 7, 0)} ${p(el + 2, 0.4)}`, shade, 0.9, 0.9) : line(`M${p(el - 3, -0.7)} Q${p(el + 1, -0.2)} ${p(el, 0.25)}`, shade, 0.9, 0.9)}`;
  const [a, h] = m(y1); return { view, rect: [c - a - h - 9, y0, c + a + h + 9, y1], scale: 2.5, min: 1.1, svg: `${BLUR}${one}<g transform="translate(${c * 2} 0) scale(-1 1)">${one}</g>` };
}
/** Knee pad face: dark rim, beveled plate, bright upper facet, four slots. The outline is [offset, y] about the pad's middle. */
export function kneeArt(cx: number, kx: number, out: Pt[]): Decal {
  const y0 = Math.min(...out.map((p) => p[1])), y1 = Math.max(...out.map((p) => p[1])), h = y1 - y0, m = (y0 + y1) / 2, pts = (k: number, g = 0) => out.map(([u, y]) => `${(kx + u * k).toFixed(1)},${(m + (y - m) * k + g).toFixed(1)}`).join(' '), Y = (t: number) => y0 + h * t;
  const slot = (u: number, t: number, a: number) => `<rect x="${kx + u - 1.3}" y="${Y(t) - 2.8}" width="2.6" height="5.6" rx="1.2" fill="${C.INK}" transform="rotate(${a} ${kx + u} ${Y(t)})"/>`;
  const one = `<rect x="${kx - 26}" y="${y0 - 4}" width="52" height="${h + 8}" fill="#24507a"/><polygon points="${pts(0.92)}" fill="#3c86bd"/><polygon points="${pts(0.76)}" fill="url(#k)" stroke="#265a88" stroke-width="1.1"/><path d="M${kx - 9.5} ${Y(0.2)} L${kx + 8.5} ${Y(0.2)} L${kx + 9.5} ${Y(0.42)} L${kx + 5} ${Y(0.54)} L${kx - 6} ${Y(0.54)} L${kx - 10.5} ${Y(0.42)}Z" fill="#6fb9e2" opacity=".75"/>${slot(-8, 0.24, -28)}${slot(8, 0.24, 28)}${slot(-6.5, 0.78, 24)}${slot(6.5, 0.78, -24)}`;
  return { view: 'front', rect: [cx - 72, y0 - 3, cx + 72, y1 + 3], scale: 4, min: 0.35, svg: `<defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9fd2"/><stop offset=".5" stop-color="#3f8ac0"/><stop offset="1" stop-color="#2a6293"/></linearGradient></defs>${one}<g transform="translate(${cx * 2} 0) scale(-1 1)">${one}</g>` };
}
export { cylY, cylZ, mirrorX };

// ================================================================ chs-m
// Measured with tools/trace.py and tools/grid.py. The side view faces left, so z = 2 * AZ - sheet x.
const CX = 148, BACK = 846, AZ = 616, SOLE = 698, SCALE = 0.0052;
const B = makeBuilder(CX, BACK, AZ, true), { add, pair, x0 } = B, { front, side, back } = brushes('chs-m', CX, AZ, BACK, true);
const SKIN = '#d2905f', HAIR = '#2f2c2f';
const armW = B.armW(300, 376), legW = B.legW(476, 552), pantsW = B.pantsW(476, 552);

// ---------------------------------------------------------------- head
const skull = loft([[166, CX, 18, 604, 648], [182, CX, 25.5, 596, 657], [198, CX, 26.6, 593, 660], [210, CX, 26.8, 595, 659], [221, CX, 26.5, 600, 659.5], [231, CX, 24, 608, 659], [239, CX, 19, 620, 657.5], [246, CX, 13, 631, 655.5], [251.5, CX, 6, 640, 651]], 4);
const face = blend(5, cut(cut(skull, ell([CX - 14.5, 208, 665], [9, 6, 6]), 5), ell([CX + 14, 208, 665], [9, 6, 6]), 5),
  cap([CX - 0.5, 207, 656.5], [CX - 0.5, 219, 661.5], 2, 3), ell([CX - 0.5, 222, 661.5], [5.2, 3.6, 4.6]), ell([CX, 232, 657.5], [9, 3, 4]), ell([CX - 0.5, 246, 651.5], [7.5, 4.5, 5]));
const neck: Ring[] = [[228, CX, 18.5, 604, 641], [245, CX, 17.5, 602, 639], [262, CX, 23, 596, 644], [280, CX, 26.5, 596, 649]];
add(connectNeck(face, neck, 4.8), SKIN, (_x, y) => ['chest', 'head', smooth(276, 247.5, y)], { step: 1.05, rough: 0.62, err: 0.16, errLo: 1.2, decals: [
  front([118, 180, 180, 254], { hd: true, min: 0.5, scale: 9, trim: 1.0, fade: 1.5, clip: [[[122, 203], [125, 192], [132, 190], [137, 194], [142, 190], [147, 188], [150, 183], [167, 183], [170, 193], [174.5, 195], [175, 210], [171.5, 222], [168.5, 232], [163, 240.5], [156, 247], [149, 250.5], [142, 248], [134, 241], [128.5, 231], [124, 218]]] }),
  jawShade(CX, 249.5, 17.5)] });
pair(refinedEar([CX + 30.5, 216, 615], { rx: 5.5, ry: 11.6, rz: 7.4 }), SKIN, () => 'head', { step: 0.95, rough: 0.62, err: 0.14, errLo: 1.3, decals: [side([606, 202, 626, 229], { min: 1.5, trim: 2.2, scale: 4, clip: [[[610, 207], [617, 204], [623, 208], [622, 217], [617, 225], [611, 226], [609, 217]]] })] });

// ---------------------------------------------------------------- hair
const hairArt = [
  front([100, 144, 194, 212], { hd: true, trim: 2.2, scale: 6, clip: [[[100, 144], [192, 144], [190, 194], [181, 210], [175, 203], [174, 190], [169, 182], [160, 180], [150, 180], [146, 186], [141, 189], [136, 193], [130, 188], [126, 194], [121, 206], [112, 204], [100, 194]]] }),
  back([802, 144, 894, 240], { trim: 2.4, scale: 4, clip: [[[802, 144], [894, 144], [890, 194], [874, 206], [868, 216], [862, 228], [860, 232], [832, 232], [822, 214], [816, 202], [806, 192]]] }),
  side([556, 144, 652, 236], { trim: 2.2, scale: 4, clip: [[[556, 144], [650, 144], [648, 200], [630, 228], [622, 220], [622, 206], [615, 202], [609, 206], [607, 215], [604, 214], [602, 203], [597, 194], [596, 186], [591, 190], [588, 182], [574, 182], [568, 194], [558, 192]]] }),
];
const hairline: F = (x, y, z) => {
  const u = x0(x), brow = lerp(184, 198, smooth(17, 27, u)); // forehead, temple with sideburn, over the ear, nape
  const sideY = z > 624 ? lerp(216, 194, smooth(628.5, 634, z)) : z > 607 ? 207 : lerp(233, 218, smooth(598, 607, z));
  return y - lerp(sideY, brow, smooth(636, 648, z));
};
const capHair = both(loft([[157, CX, 14, 604, 642], [163, CX, 25, 595, 654], [174, CX, 31.5, 589, 661.5], [186, CX, 31.5, 588.5, 663.5], [198, CX, 29.6, 591, 663], [208, CX, 28.6, 593, 658], [220, CX, 26, 599, 648], [234, CX, 21, 605, 636]], 4), { f: hairline }, 2);
const lk = (...p: [number, number, number, number][]) => leaf(p, [CX, 202, 618], 0.55, 8, 1);
const mop = union(capHair,
  // top, swept forward and to the hero's right from the crown
  lk([158, 168, 610, 8], [150, 160, 622, 11], [141, 157, 630, 8], [131, 148, 634, 0]), lk([156, 170, 628, 8], [142, 164, 642, 12], [130, 164, 648, 8], [116, 159, 650, 0]),
  lk([148, 174, 638, 8], [131, 170, 652, 11], [118, 172, 652, 8], [105, 167, 646, 0]), lk([150, 170, 640, 8], [140, 167, 656, 10], [132, 167, 663, 6], [126, 163, 668, 0]),
  lk([138, 178, 648, 8], [124, 180, 650, 11], [115, 185, 642, 8], [105, 191, 634, 0]), lk([130, 184, 648, 7], [120, 190, 643, 8], [117, 196, 639, 5], [113, 202, 635, 0]),
  lk([158, 164, 618, 9], [156, 160, 634, 9], [152, 160, 644, 6], [147, 154, 652, 0]),
  // fringe
  lk([150, 174, 655, 8], [140, 178, 664, 9], [136, 187, 666.5, 5.5], [135, 197, 664, 0]), lk([154, 174, 656, 7], [148, 178, 665, 7], [144, 186, 666.5, 4], [143, 195, 664, 0]), lk([138, 176, 654, 9], [128, 183, 662, 9], [123, 193, 657, 6], [121, 206, 648, 0]),
  lk([160, 173, 654, 8], [150, 177, 664, 8], [154, 180, 666, 6], [160, 184, 666, 0]), lk([156, 172, 654, 9], [165, 178, 662, 9], [170, 188, 659, 6], [171, 198, 654, 0]), lk([162, 172, 642, 8], [173, 177, 648, 9], [177, 188, 642, 6], [177, 204, 634, 0]),
  // crown tufts on the hero's left
  lk([160, 170, 608, 8], [164, 160, 618, 8], [161, 156, 624, 6], [155, 150, 630, 0]), lk([162, 170, 602, 7], [170, 163, 606, 7], [170, 159, 608, 5], [167, 153, 612, 0]), lk([162, 172, 604, 8], [174, 169, 608, 8], [179, 169, 608, 5], [184, 171, 608, 0]),
  lk([166, 174, 608, 8], [177, 176, 612, 8], [181, 178, 610, 5], [186, 182, 608, 0]), lk([168, 180, 612, 8], [179, 184, 612, 7], [182, 187, 609, 5], [187, 191, 606, 0]),
  // sides, ending above the fade
  ...[1, -1].flatMap((s) => [[640, 632], [624, 614], [610, 598]].map(([a, b]) => lk([CX + s * 25, 172, a, 8], [CX + s * 31, 180, (a + b) / 2, 9], [CX + s * 32, 187, b + 2, 6], [CX + s * 32, 196, b, 0]))),
  // back, falling from the crown
  lk([158, 168, 600, 10], [158, 178, 590, 11], [160, 187, 587, 7], [163, 195, 583, 0]), lk([150, 168, 600, 10], [146, 180, 589, 12], [144, 191, 587, 7], [144, 201, 586, 0]), lk([142, 170, 602, 9], [132, 180, 592, 11], [128, 189, 590, 7], [126, 199, 589, 0]),
  lk([164, 170, 600, 9], [170, 180, 594, 10], [172, 189, 592, 7], [175, 198, 590, 0]), lk([156, 164, 602, 8], [154, 168, 592, 8], [153, 170, 588, 5], [152, 173, 583, 0]), lk([152, 172, 594, 9], [154, 184, 588, 9], [155, 192, 587, 6], [153, 201, 586, 0]));
add(mop, HAIR, 'head', { step: 1.1, rough: 0.55, err: 0.24, errLo: 1.6, decals: hairArt, guide: capHair });

// ---------------------------------------------------------------- tunic
const torso = loft([[256, CX, 26, 594, 642], [263, CX, 44, 588, 646], [273, CX, 57, 584, 651], [290, CX, 59, 580, 659], [312, CX, 57, 580, 664], [345, CX, 55, 583, 666], [380, CX, 54.5, 585, 666], [410, CX, 57, 583, 665], [430, CX, 60, 578, 665], [448, CX, 61, 575, 664]], 4);
const topW: Part['w'] = (_x, y) => ['chest', 'hips', smooth(398, 436, y)];
const placket = 'M121 254 L144 298 M168 254 L144 298 Q138 304 138 314 L138 452', PEN = '#7d879c';
const tunicFront: Decal = { view: 'front', rect: [84, 252, 212, 452], min: 0.6, scale: 3, svg: `${clothArt(CX, [58, 54.5, 61], [262, 345, 384, 447])}${line('M151 304 L146 316 L146 440', PEN, 0.6, 0.7)}
  <path d="M125 250 L166 250 L146 289Z" fill="${SKIN}"/><path d="M125 250 L166 250 L158 266 Q146 274 133 266Z" fill="#a5623f" opacity=".6"/>
  ${line('M129 254 L146.5 288 L163 254', '#f1f1f4', 5)}${line('M132 254 L146.5 284 L160 254', '#a0a5b5', 0.7)}${line(placket, C.INK, 6.6)}${line(placket, C.BLUE_LT, 5)}
  ${line('M152 440 L149 412 L186 410 L190 438', PEN, 0.8, 0.8)}${line('M126 440 L129 412 L102 411 L98 438', PEN, 0.8, 0.8)}` };
const tunicBack: Decal = { view: 'back', rect: [780, 252, 912, 452], min: 0.6, scale: 2.5, svg: `${clothArt(BACK, [58, 54.5, 61], [262, 345, 384, 447], true)}${soft('M800 384 L892 384 L884 404 L812 404Z', 0.9)}` };
const slit = (x: number): Decal => ({ view: 'side', rect: [x - 6, 412, x + 6, 450], scale: 3, svg: `<path d="M${x} 418 L${x - 3.5} 452 L${x + 3.5} 452Z" fill="#6f7a92"/>${line(`M${x} 418 L${x - 3.5} 451 M${x} 418 L${x + 3.5} 451`, C.INK, 0.9)}` });
add(torso, C.WHITE, topW, { step: 1.4, rough: 0.65, err: 0.26, errLo: 2, decals: [slit(612), tunicFront, tunicBack, flankArt(540, 690, 262, 454)] });
addCollar(B, loft([[230, CX, 38, 589, 658], [256, CX, 36, 591, 656], [288, CX, 31, 594, 659]], 1), (z) => 236 + Math.max(0, z - 594) * 0.34, (y) => lerp(26, 4, smooth(250, 292, y)), 628, CX - 1);

// Harness straps over the shoulders, down the chest and under the arms: raised, with the strap paint of the sheet.
const strapMid = (y: number) => lerp(47, 60, smooth(322, 362, y));
pair(band(torso, 2.8, (x, y, z) => Math.max(Math.abs(x0(x) - (z > 618 ? strapMid(y) : 46)) - 9.5, y - 366, z < 618 ? y - 300 : -9)), C.BLUE_DK, () => 'chest', { step: 1.1, rough: 0.6, errLo: 1.5, decals: [strapDecal(CX, strapMid, 250, 370, 277, 318)] });
pair(cut(rbox([CX + 47, 305, frontZ(torso, CX + 47, 305) + 3], [8.4, 8.5, 2.8], 1.6), rbox([CX + 47, 309, 680], [5, 2, 16], 0.8)), C.STEEL_DK, () => 'chest', { step: 0.95, rough: 0.4, metal: 0.35, errLo: 1 });
addScope(B, torso, [167, 305], [[119, 266], [118, 274], [119, 281]], [[119, 281], [113.5, 284], [111.5, 292], [111.5, 300], [111.5, 306], [113, 316], [117, 323], [122, 321], [126, 312], [127.5, 298], [125, 286]], [[179, 262], [174, 280], [168, 297]]);
addBadge(B, torso, 169, 338);

// ---------------------------------------------------------------- arms: hanging as in the back view
const sleeveBody = loft([[268, CX + 50, 10, 592, 618], [275, CX + 57, 15, 585, 624], [284, CX + 62.5, 17.5, 580, 627], [300, CX + 67, 19.5, 576, 631], [320, CX + 72, 21.5, 575, 632], [338, CX + 76, 23, 574.5, 632], [358, CX + 79, 23, 574.5, 632]], 5);
const sleeve = bump(sleeveBody, (x, y, z) => 0.6 * Math.sin(y * 0.22 + z * 0.12 + x * 0.1) * smooth(296, 326, y));
const hemY = (x: number) => 344 - (x0(x) - 76) * 0.42;
const sideSleeve = side([600, 276, 658, 332], { min: 1.5, scale: 5, trim: 2, fade: 5, clip: [[[602, 284], [628, 276], [654, 284], [656, 331], [602, 331]]] });
const flip = (r: Rect, c: number): Rect => [2 * c - r[2], r[1], 2 * c - r[0], r[3]];
pair(both(sleeve, { f: (x, y) => y - hemY(x) }, 1), C.WHITE, armW, { step: 1.35, rough: 0.65, err: 0.28, errLo: 2, decals: [sideSleeve, sleeveArt('front', CX, 50, 98, 268, 344), sleeveArt('back', BACK, 50, 98, 268, 344)] });
pair(both(cut(inflate(sleeveBody, 1.6), inflate(sleeveBody, -4)), { f: (x, y) => Math.max(y - hemY(x) - 1, hemY(x) - 9.5 - y) }, 1), C.BLUE_LT, armW, { step: 1.1, rough: 0.55, errLo: 1.2 });
const arm = blend(5, loft([[330, CX + 74.5, 17, 585, 625], [350, CX + 78, 17.6, 585, 625], [364, CX + 82.5, 16, 588, 622], [374, CX + 85.5, 16, 588, 622], [388, CX + 88, 18.3, 588, 626], [402, CX + 91, 16.5, 591, 625], [416, CX + 95, 12.6, 596, 623], [436, CX + 97, 11, 598, 621]], 4), ell([CX + 85, 372, 590], [7, 9, 6]));
const armMid = (y: number): [number, number] => [lerp(76, 97, smooth(335, 432, y)), lerp(17.5, 12, smooth(390, 425, y))];
pair(arm, SKIN, armW, { step: 1.3, rough: 0.6, errLo: 1.8, decals: [armArt('front', CX, armMid, 338, 372, 418, '#a8643f', '#e9b487'), armArt('back', BACK, armMid, 338, 372, 418, '#a8643f', '#e9b487')] });
pair(loft([[417, CX + 95.5, 14.5, 592, 626], [435, CX + 97, 14, 594, 626]], 2.5), C.BAND, (s) => `fore${s}`, { step: 1.15, rough: 0.6, errLo: 1.4 });
addHand(B, CX + 97, 438, 610, SKIN, '#cb8a5a', 1.04);

// ---------------------------------------------------------------- trousers
const leg = loft([[456, CX + 29, 28, 588, 656], [480, CX + 31, 29.5, 588, 652], [500, CX + 32, 26, 589, 648], [518, CX + 37, 26.5, 590, 644], [530, CX + 39, 27.5, 588, 643], [545, CX + 41, 24.5, 590, 641], [560, CX + 42.5, 23, 588, 638], [575, CX + 45, 24.5, 581, 632], [590, CX + 46, 25.5, 579, 631], [600, CX + 47, 23.5, 581, 630], [611, CX + 49, 25, 578, 629], [624, CX + 50, 20.5, 582, 626]], 5);
const seat = loft([[428, CX, 53, 586, 656], [446, CX, 57, 586, 658], [462, CX, 59, 586, 656], [472, CX, 56, 589, 652], [480, CX, 42, 596, 644]], 5);
const legs = blend(6, seat, leg, mirrorX(CX, leg));
// Below the hips the front view stands 5 pixels to the side, so each drawn leg moves onto its modelled one.
const LL: Pt[] = [[91, 484], [143, 484], [138, 500], [138, 532], [132, 542], [131, 560], [135, 585], [131, 606], [126, 616], [92, 614], [87, 606], [89, 590], [88, 580], [92, 566], [87, 548], [88, 524]], RL: Pt[] = LL.map(([x, y]) => [297 - x, y]);
const kneeCut: Pt[][] = [[[80, 526], [118, 526], [140, 540], [140, 566], [118, 580], [80, 580]], [[216, 526], [176, 526], [158, 540], [160, 566], [178, 580], [222, 580]]];
const legF = [
  front([82, 448, 214, 486], { min: 0.9, fade: 5, clip: [[[92, 456], [206, 456], [209, 488], [89, 488]]], hide: [[[78, 462], [92, 462], [90, 500], [78, 500]], [[191, 463], [222, 463], [222, 500], [196, 500]], [[122, 440], [150, 440], [146, 463], [140, 463]]] }),
  await art(front([80, 477, 146, 628], { min: 0.9, fade: 6, clip: [LL], hide: kneeCut }), { to: [78, 477, 144, 628] }),
  await art(front([154, 477, 220, 628], { min: 0.9, fade: 6, clip: [[[154, 484], [160, 500], [163, 532], [170, 542], [172, 564], [176, 585], [180, 606], [186, 618], [218, 616], [224, 606], [219, 590], [221, 580], [214, 560], [214, 524], [204, 512], [201, 484]]], hide: [...kneeCut, [[190, 462], [222, 462], [222, 522], [198, 520]]] }), { to: [152, 477, 218, 628] })];
const BL: Pt[] = [[791, 446], [845, 446], [845, 474], [838, 500], [833, 522], [833, 534], [828, 542], [825, 562], [826, 585], [820, 602], [821, 612], [814, 620], [783, 620], [775, 612], [778, 600], [777, 585], [782, 562], [781, 542], [783, 520], [789, 500]];
const strapCut: Pt[][] = [[[776, 536], [832, 540], [828, 566], [778, 560]], [[916, 536], [860, 540], [864, 566], [914, 560]]];
add(legs, C.WHITE, pantsW, { step: 1.55, rough: 0.8, err: 0.32, errLo: 2, decals: [...legF,
  back([768, 444, 924, 628], { min: 0.9, fade: 6, clip: [BL, BL.map(([x, y]) => [1692 - x, y])], hide: strapCut }),
  side([572, 446, 660, 628], { min: 1.2, fade: 10, clip: [[[588, 450], [646, 450], [640, 500], [640, 530], [638, 540], [640, 560], [650, 582], [648, 600], [652, 612], [646, 622], [612, 622], [606, 600], [604, 580], [590, 536], [588, 500], [582, 470]]], hide: [[[580, 526], [645, 536], [645, 560], [612, 566], [606, 582], [580, 560]], [[593, 464], [638, 464], [638, 522], [596, 522]]] })] });
const pocketArt = side([590, 460, 642, 526], { min: 1.7, scale: 3.4, trim: 1.6, clip: [[[595.5, 470], [634, 467], [635, 488], [637, 512], [632, 519], [604, 520], [600, 516], [599, 490], [596, 486]]] });
pair(both(union(rbox([CX + 61, 494, 616.5], [5.5, 25, 18], 3), rbox([CX + 61.5, 478, 616.5], [7.5, 10.5, 20], 2.5)), { f: () => -9 }), C.WHITE, (s) => (_x, y) => ['hips', `thigh${s}`, smooth(470, 492, y)], { step: 1.15, rough: 0.8, errLo: 1.5, decals: [pocketArt] });
pair(band(leg, 2, (x, y) => Math.abs(y - 552 - (x0(x) - 42) * -0.06) - 10.5), C.STRAP, legW, { step: 1.2, rough: 0.75, errLo: 1.1 });
// Knee pads: the drawn outline, as a shell that stands off the leg.
const KX = CX + 43, knee: Pt[] = [[-16, 541], [-11, 531], [-7, 528], [8, 528], [15, 537], [17, 550], [13, 569], [5, 579], [-8, 579], [-15, 566], [-17, 552]].map(([x, y]) => [KX + x, y]);
const kneeSolid = both(slab(knee, 'z', 618, 660, 1.5), { f: (x, y, z) => Math.max(leg.f(x, y, z) - 6.2, -leg.f(x, y, z) - 1) }, 3);
const kneeOut: Pt[] = knee.map(([x, y]) => [x - KX, y]);
pair(kneeSolid, C.BLUE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.45, errLo: 1, decals: [kneeArt(CX, KX, kneeOut)] });
pair(both(slab(kneeOut.map(([u, y]) => [KX + u * 0.72, 553.5 + (y - 553.5) * 0.76]), 'z', 618, 664, 1.5), { f: (x, y, z) => Math.max(leg.f(x, y, z) - 8, -leg.f(x, y, z) + 3) }, 2.5), C.BLUE, (s) => () => [`thigh${s}`, `shin${s}`, 0.5], { step: 1, rough: 0.4, errLo: 1.2, decals: [kneeArt(CX, KX, kneeOut)] });

addBoots(B, CX + 52, 0.3, 617, SOLE, 578, 671, 23);

// ---------------------------------------------------------------- backpack and rifle
const packX = (sx: number) => CX - (sx - BACK);
addPack(B, { zc: 546, r: 25.5, cap: 245, top: 257, band: 290, bot: 371, end: 388, plate: [250, 384, 42, 568, 586], gauge: 326,
  gaugeArt: await art(back([834, 324, 859, 349], { min: 1.8, scale: 7, clip: [[[835, 336], [838, 328], [846, 324.5], [855, 328], [858, 336], [855, 345], [846, 348.5], [838, 345]]] }), { to: [833.5, 313.5, 858.5, 338.5] }),
  hoses: [[[CX, 236, 546, 4.2], [packX(849), 224, 546, 4.2], [packX(864), 218, 546, 4.2], [packX(882), 226, 547, 4.2], [packX(890), 246, 549, 4.2], [packX(886), 270, 553, 4], [packX(878), 292, 560, 4], [packX(877), 312, 566, 4]], [[CX, 390, 546, 4], [packX(860), 404, 546, 4], [packX(880), 402, 548, 4], [packX(893), 386, 552, 4], [packX(890), 364, 557, 4], [packX(874), 354, 562, 4]]],
  ports: [[packX(878), 314, 565], [packX(874), 354, 564]] });
await addRifle(B, SOLE, 0.8, 0.2);

export default { name: 'chs-m', cx: CX, backCx: BACK, sole: SOLE, axisZ: AZ, scale: SCALE, parts: B.parts } satisfies Sculpt;
