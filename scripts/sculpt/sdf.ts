/**
 * Small sculpting kit. A solid is a signed distance function plus its bounds. Everything is
 * written in pixels of the character sheet: x and y as in the front view (y points down), and
 * z as the x pixel of the side view, so numbers can be read straight off the drawing.
 */
export type F = (x: number, y: number, z: number) => number;
export type V3 = [number, number, number];
export interface Solid { f: F; b: [number, number, number, number, number, number] }

const { min, max, abs, hypot, sqrt } = Math;
export const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const box6 = (...p: V3[]): Solid['b'] => [min(...p.map((q) => q[0])), min(...p.map((q) => q[1])), min(...p.map((q) => q[2])), max(...p.map((q) => q[0])), max(...p.map((q) => q[1])), max(...p.map((q) => q[2]))];
const grow = (b: Solid['b'], r: number): Solid['b'] => [b[0] - r, b[1] - r, b[2] - r, b[3] + r, b[4] + r, b[5] + r];

export const ell = ([cx, cy, cz]: V3, [rx, ry, rz]: V3): Solid => ({
  f: (x, y, z) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = hypot(a, b, c), g = hypot(a / rx, b / ry, c / rz);
    return g < 1e-9 ? -min(rx, ry, rz) : (k * (k - 1)) / g;
  },
  b: [cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz],
});
/** Tapered capsule. */
export const cap = (a: V3, b: V3, ra: number, rb = ra): Solid => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, r = max(ra, rb);
  return {
    f: (x, y, z) => {
      const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l);
      return hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - ra - (rb - ra) * t;
    },
    b: grow(box6(a, b), r),
  };
};
/** Rounded box, half sizes. */
export const rbox = ([cx, cy, cz]: V3, [hx, hy, hz]: V3, r = 2): Solid => ({
  f: (x, y, z) => {
    const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r;
    return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
  },
  b: [cx - hx, cy - hy, cz - hz, cx + hx, cy + hy, cz + hz],
});
/** Disc with its axis along x. */
export const discX = ([cx, cy, cz]: V3, r: number, h: number, e = 1.5): Solid => ({
  f: (x, y, z) => { const a = hypot(y - cy, z - cz) - r + e, b = abs(x - cx) - h + e; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e; },
  b: [cx - h, cy - r, cz - r, cx + h, cy + r, cz + r],
});
/** Extruded outline. `uv` picks which axes the points use; the third axis runs from lo to hi. */
export const slab = (pts: [number, number][], axis: 'x' | 'z', lo: number, hi: number, e = 1): Solid => {
  const us = pts.map((p) => p[0]), vs = pts.map((p) => p[1]), n = pts.length, mid = (lo + hi) / 2, h = (hi - lo) / 2;
  const d2 = (u: number, v: number) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = u - ax, wy = v - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
      d = min(d, hypot(wx - ex * t, wy - ey * t));
      if ((ay > v) !== (by > v) && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) s = -s;
    }
    return d * s;
  };
  const f = (u: number, v: number, w: number) => { const a = d2(u, v) + e, b = abs(w - mid) - h + e; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e; };
  const [u0, u1, v0, v1] = [min(...us), max(...us), min(...vs), max(...vs)];
  return axis === 'x' ? { f: (x, y, z) => f(z, y, x), b: [lo, v0, u0, hi, v1, u1] } : { f: (x, y, z) => f(x, y, z), b: [u0, v0, lo, u1, v1, hi] };
};
/** Body of stacked cross-sections: [y, centre x, half width, back z, front z, squareness]. */
export type Ring = [y: number, cx: number, rx: number, back: number, front: number, pow?: number];
export const loft = (rings: Ring[], e = 3): Solid => {
  const n = rings.length, at = (y: number) => {
    let i = 0; while (i < n - 2 && y > rings[i + 1][0]) i++;
    const a = rings[max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[min(n - 1, i + 2)], t = clamp((y - b[0]) / (c[0] - b[0]));
    return [1, 2, 3, 4, 5].map((k) => {
      const p = (r: Ring) => (r[k] ?? 2.3) as number, h = c[0] - b[0];
      let m0 = a === b ? 0 : ((p(c) - p(a)) / (c[0] - a[0])) * h, m1 = d === c ? 0 : ((p(d) - p(b)) / (d[0] - b[0])) * h;
      const s = p(c) - p(b); // no overshoot
      if (s === 0) m0 = m1 = 0; else { m0 = clamp(m0 / s, 0, 3) * s; m1 = clamp(m1 / s, 0, 3) * s; }
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p(b) + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * p(c) + (t3 - t2) * m1;
    });
  };
  const y0 = rings[0][0], y1 = rings[n - 1][0], memo = new Map<number, number[]>();
  return {
    f: (x, y, z) => {
      let r = memo.get(y); if (!r) { if (memo.size > 5000) memo.clear(); memo.set(y, (r = at(y))); }
      const [cx, rx, zb, zf, p] = r, rz = (zf - zb) / 2, u = abs(x - cx) / rx, w = abs(z - (zf + zb) / 2) / rz, m = (u ** p + w ** p) ** (1 / p);
      const side = m < 1e-6 ? -min(rx, rz) : (m - 1) * (m * hypot(rx * u, rz * w)) / max(1e-6, m * m) * (hypot(u, w) > 0 ? 1 : 0), end = max(y0 - y, y - y1);
      const a = max(side, -min(rx, rz)) + e, b = end + e;
      return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e;
    },
    b: [min(...rings.map((r) => r[1] - r[2])), y0, min(...rings.map((r) => r[3])), max(...rings.map((r) => r[1] + r[2])), y1, max(...rings.map((r) => r[4]))],
  };
};
/** A lock of hair or a bent tube: points with radii, softly joined. `flat` squashes it toward its z-ish side. */
export const strand = (pts: [number, number, number, number][], sub = 5): Solid => {
  const c: [number, number, number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < sub; s++) {
    const a = pts[max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[min(pts.length - 1, i + 2)], t = s / sub;
    c.push([0, 1, 2, 3].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3)) as typeof c[0]);
  }
  c.push(pts[pts.length - 1]);
  return union(...c.slice(1).map((q, i) => cap([c[i][0], c[i][1], c[i][2]], [q[0], q[1], q[2]], max(0.3, c[i][3]), max(0.3, q[3]))));
};

const join = (s: Solid[]): Solid['b'] => [0, 1, 2, 3, 4, 5].map((k) => (k < 3 ? min : max)(...s.map((q) => q.b[k]))) as Solid['b'];
/** Distance to a solid's bounds; lets unions skip members that cannot matter. */
const away = (b: Solid['b'], x: number, y: number, z: number) => { const u = max(b[0] - x, 0, x - b[3]), v = max(b[1] - y, 0, y - b[4]), w = max(b[2] - z, 0, z - b[5]); return u + v + w === 0 ? 0 : sqrt(u * u + v * v + w * w); };
export const union = (...s: Solid[]): Solid => ({ f: (x, y, z) => { let d = Infinity; for (const q of s) if (away(q.b, x, y, z) < d) d = min(d, q.f(x, y, z)); return d; }, b: join(s) });
const sm = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - (h * h * k) / 4; };
/** Union with a soft fillet of about k pixels. */
export const blend = (k: number, ...s: Solid[]): Solid => ({ f: (x, y, z) => { let d = s[0].f(x, y, z); for (let i = 1; i < s.length; i++) if (away(s[i].b, x, y, z) < d + k) d = sm(d, s[i].f(x, y, z), k); return d; }, b: grow(join(s), k / 4) });
export const cut = (a: Solid, b: { f: F }, k = 0.01): Solid => ({ f: (x, y, z) => -sm(-a.f(x, y, z), b.f(x, y, z), k), b: a.b });
export const both = (a: Solid, b: { f: F }, k = 0.01): Solid => ({ f: (x, y, z) => -sm(-a.f(x, y, z), -b.f(x, y, z), k), b: a.b });
export const inflate = (a: Solid, r: number): Solid => ({ f: (x, y, z) => a.f(x, y, z) - r, b: grow(a.b, r) });
/** Hollow skin reaching t inside the surface. */
export const skin = (a: Solid, t: number): Solid => ({ f: (x, y, z) => { const d = a.f(x, y, z); return max(d, -d - t); }, b: a.b });
/** Pushes the surface outward by n(x, y, z) pixels; used for folds and ribs. */
export const bump = (a: Solid, n: F, room = 2): Solid => ({ f: (x, y, z) => a.f(x, y, z) - n(x, y, z), b: grow(a.b, room) });
/** Raised layer following a surface, limited to a region: straps, stripes, seams. */
export const band = (a: Solid, out: number, region: F, depth = 3): Solid => both(skin(inflate(a, out), out + depth), { f: region }, 0.8);
export const mirror = (a: Solid, cx: number): Solid => ({ f: (x, y, z) => a.f(2 * cx - x, y, z), b: [2 * cx - a.b[3], a.b[1], a.b[2], 2 * cx - a.b[0], a.b[4], a.b[5]] });
/** Turn about the vertical line through (cx, cz); positive swings the front (+z) toward +x. */
export const turnY = (a: Solid, cx: number, cz: number, ang: number): Solid => {
  const c = Math.cos(ang), s = Math.sin(ang), pts: V3[] = [];
  for (const x of [a.b[0], a.b[3]]) for (const z of [a.b[2], a.b[5]]) for (const y of [a.b[1], a.b[4]]) pts.push([cx + (x - cx) * c + (z - cz) * s, y, cz - (x - cx) * s + (z - cz) * c]);
  return { f: (x, y, z) => a.f(cx + (x - cx) * c - (z - cz) * s, y, cz + (x - cx) * s + (z - cz) * c), b: box6(...pts) };
};
/** Tilt in the front view about (cx, cy). */
export const tilt = (a: Solid, cx: number, cy: number, ang: number): Solid => {
  const c = Math.cos(ang), s = Math.sin(ang), pts: V3[] = [];
  for (const x of [a.b[0], a.b[3]]) for (const y of [a.b[1], a.b[4]]) for (const z of [a.b[2], a.b[5]]) pts.push([cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z]);
  return { f: (x, y, z) => a.f(cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c, z), b: box6(...pts) };
};
/** z of the front-most surface at (x, y). */
export const frontZ = (a: Solid, x: number, y: number) => { let z = a.b[5] + 2; for (let i = 0; i < 80; i++) { const d = a.f(x, y, z); if (d < 0.05) break; z -= max(0.05, d * 0.7); } return z; };
/**
 * One clump of hair: a curved leaf, wide and flat, with a crest along the middle and a sharp tip.
 * Points are [x, y, z, half width]; the flat side faces away from `core`, `groove` combs lines into it.
 */
export const leaf = (pts: [number, number, number, number][], core: V3, flat = 0.5, sub = 9, groove = 0): Solid => {
  const c: number[][] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < sub; s++) {
    const a = pts[max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[min(pts.length - 1, i + 2)], t = s / sub;
    c.push([0, 1, 2, 3].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3)));
  }
  c.push([...pts[pts.length - 1]]);
  const n = c.length, frame = c.map((p, i) => {
    const q = c[min(n - 1, i + 1)], o = c[max(0, i - 1)], T = [0, 1, 2].map((k) => q[k] - o[k]), l = hypot(...T); T.forEach((_, k) => (T[k] /= l));
    const N = [0, 1, 2].map((k) => p[k] - core[k]), d = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; N.forEach((_, k) => (N[k] -= d * T[k])); const m = hypot(...N) || 1; N.forEach((_, k) => (N[k] /= m));
    return { N, B: [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]] };
  });
  const R = max(...pts.map((p) => p[3]));
  return {
    f: (x, y, z) => {
      let best = Infinity, bi = 0, bt = 0;
      for (let i = 0; i < n - 1; i++) {
        const a = c[i], b = c[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], t = clamp(((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez));
        const d = (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2 + (z - a[2] - ez * t) ** 2;
        if (d < best) { best = d; bi = i; bt = t; }
      }
      const a = c[bi], b = c[bi + 1], fa = frame[bi], fb = frame[bi + 1], p = [x - lerp(a[0], b[0], bt), y - lerp(a[1], b[1], bt), z - lerp(a[2], b[2], bt)], w = max(0.35, lerp(a[3], b[3], bt)), h = max(0.35, w * flat);
      let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += p[k] * lerp(fa.B[k], fb.B[k], bt); v += p[k] * lerp(fa.N[k], fb.N[k], bt); }
      const end = (bi === 0 && bt === 0) || (bi === n - 2 && bt === 1), rest = end ? sqrt(max(0, best - u * u - v * v)) : 0;
      if (!end) { const g = sqrt(best / max(1e-9, u * u + v * v)); u *= g; v *= g; } // on the outside of a bend
      const m = ((abs(u) / w) ** 1.55 + (abs(v) / h) ** 1.55) ** (1 / 1.55);
      const comb = groove && v > 0 ? groove * 0.75 * smooth(4, 10, w) * (0.5 - 0.5 * Math.cos((u / w) * 9.5 + 1)) * smooth(1, 0.6, abs(u) / w) : 0; // combed grooves
      return hypot(max(0, (m - 1) * h * 0.9), rest) + min(0, (m - 1) * h * 0.9) + comb;
    },
    b: grow(box6(...c.map((q) => [q[0], q[1], q[2]] as V3)), R),
  };
};
