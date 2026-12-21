import * as THREE from 'three';
import { Kit, ball, box, cone, cyl, hoop, slab, starShape } from './build';

type V3 = [number, number, number];
export interface Building { group: THREE.Group; animate: (t: number) => void }

const CREAM = '#efe6d2', STONE = '#d3c8b0', UP: V3 = [-Math.PI / 2, 0, 0];

/** One storeyed block with a roof slab, lit window bands and mullions. */
function wing(k: Kit, x: number, z: number, w: number, h: number, d: number, wall: string, trim: string, glass: string, y = 0) {
  k.add(box(w, h, d), wall, [x, y + h / 2, z]).add(box(w + 0.24, 0.2, d + 0.24), trim, [x, y + h + 0.08, z]).add(box(w + 0.12, 0.22, d + 0.12), trim, [x, y + 0.11, z]);
  const floors = Math.max(1, Math.round(h / 1.1));
  for (let i = 0; i < floors; i++) {
    const fy = y + ((i + 0.56) / floors) * h;
    k.glow(box(w * 0.86, 0.46, d + 0.05), glass, [x, fy, z]).glow(box(w + 0.05, 0.46, d * 0.8), glass, [x, fy, z]);
  }
  for (let i = 0, n = Math.max(2, Math.round(w / 0.7)); i <= n; i++) k.add(box(0.13, h, d + 0.12), wall, [x + (i / n - 0.5) * w * 0.88, y + h / 2, z]);
  for (let i = 0, n = Math.max(2, Math.round(d / 0.7)); i <= n; i++) k.add(box(w + 0.12, h, 0.13), wall, [x, y + h / 2, z + (i / n - 0.5) * d * 0.82]);
}
const gable = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, color: string) =>
  k.add(slab([[-w / 2, 0], [w / 2, 0], [0, h]], d), color, [x, y, z]);

function entrance(k: Kit, z: number, wall: string, roof: string, columns = 4, w = 2.2) {
  for (let i = 0; i < 3; i++) k.add(box(w + 0.7 - i * 0.2, 0.14, 0.9 - i * 0.22), STONE, [0, 0.07 + i * 0.14, z + 0.35 - i * 0.08]);
  for (let i = 0; i < columns; i++) k.add(cyl(0.1, 0.12, 1.45, 8), wall, [(i / (columns - 1) - 0.5) * (w - 0.3), 1.1, z + 0.15]);
  k.add(box(w, 0.18, 0.8), wall, [0, 1.9, z]);
  gable(k, 0, 1.98, z, w + 0.2, 0.62, 0.85, roof);
}
const gear = (r: number, teeth: number): [number, number][] => Array.from({ length: teeth * 4 }, (_, i) => {
  const a = ((i - 0.5) / (teeth * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.78;
  return [Math.cos(a) * q, Math.sin(a) * q];
});
const M: [number, number][] = [[-0.8, -0.6], [-0.8, 0.6], [-0.42, 0.6], [0, 0], [0.42, 0.6], [0.8, 0.6], [0.8, -0.6], [0.46, -0.6], [0.46, 0.05], [0, -0.55], [-0.46, 0.05], [-0.46, -0.6]];

const DESIGNS: ((k: Kit, part: (y: number, make: (k: Kit) => void) => THREE.Group) => (t: number) => void)[] = [
  (k, part) => { // CCS: circuit-lined tech hub under a holographic folded M
    const w = '#4b5a75', c = '#1746e8', g = '#4fd0ff';
    wing(k, 0, 0, 3.6, 2.7, 3.2, w, c, g); wing(k, -2.3, 0.2, 1.5, 2.1, 3, w, c, g); wing(k, 2.3, 0.2, 1.5, 2.1, 3, w, c, g);
    k.add(cyl(0.9, 1.6, 0.8, 4), c, [0, 3.2, -0.1], [0, Math.PI / 4, 0]).glow(cyl(0.7, 0.7, 0.06, 20), '#c8f4ff', [0, 3.63, -0.1]);
    for (const x of [-2.5, 2.5]) { k.add(cyl(0.3, 0.36, 1.1, 10), w, [x, 2.8, -0.9]).add(cyl(0.05, 0.08, 1.4, 6), '#cfd8e6', [x, 4, -0.9]).glow(ball(0.13, 8), g, [x, 4.75, -0.9]); for (const y of [2.6, 2.95, 3.3]) k.glow(hoop(0.36, 0.05), g, [x, y, -0.9], UP); }
    entrance(k, 1.75, c, c, 2);
    const m = part(4.7, (p) => p.glow(slab(M, 0.22), '#7fdcff'));
    return (t) => { m.rotation.y = t * 0.8; m.position.y = 4.7 + Math.sin(t * 2) * 0.12; };
  },
  (k, part) => { // COE: iron foundry with turning gears and a pen-nib furnace chimney
    const w = '#5a5150', c = '#a81628', g = '#ff9a45';
    wing(k, -1.7, 0.3, 2.4, 2, 3.4, w, '#2d2a2c', g); wing(k, 1.8, 0.5, 2.2, 1.7, 3, w, '#2d2a2c', g); wing(k, 0.2, -1, 2.6, 3, 2.4, w, '#2d2a2c', g);
    gable(k, -1.7, 2.15, 0.3, 2.8, 0.95, 3.6, c); gable(k, 1.8, 1.85, 0.5, 2.6, 0.85, 3.2, c); gable(k, 0.2, 3.15, -1, 3, 0.8, 2.6, c);
    k.add(cyl(0.5, 0.7, 2, 12), c, [0.2, 4.5, -1.1]).add(cyl(0.6, 0.6, 0.2, 12), '#d9a441', [0.2, 5.5, -1.1]).add(cone(0.5, 1, 6), '#38343a', [0.2, 6.1, -1.1]);
    k.add(cyl(0.22, 0.28, 1.6, 8), '#38343a', [2.4, 3, -0.4]).add(cyl(0.22, 0.28, 1.2, 8), '#38343a', [-2.4, 3.1, -0.6]);
    entrance(k, 2.1, '#cbbfae', c, 4, 1.9);
    const gears = [[-0.55, 2.5, 1.25, 0.95, 10], [0.85, 2.9, 1.15, 0.7, 8]].map(([x, y, z, r, n]) => {
      const q = part(y, (p) => p.add(slab(gear(r, n), 0.24), '#c8a04a').add(cyl(r * 0.3, r * 0.3, 0.34, 10), '#6b4a30', [0, 0, 0], [Math.PI / 2, 0, 0]));
      q.position.x = x; q.position.z = z; return q;
    });
    const fire = part(6.6, (p) => p.glow(cone(0.42, 1.3, 7), '#ff6a2a', [0, 0.5, 0]).glow(cone(0.24, 0.9, 6), '#ffe08a', [0, 0.45, 0.2]));
    fire.position.set(0.2, 6.6, -1.1);
    return (t) => { gears[0].rotation.z = t; gears[1].rotation.z = -t * 1.25; fire.scale.set(1 + Math.sin(t * 17) * 0.1, 1 + Math.sin(t * 11) * 0.22, 1); };
  },
  (k, part) => { // CSM: observatory with a faceted dome and crystal spires
    const w = '#f0ecf7', c = '#7a35c4', g = '#b98cff';
    wing(k, 0, -0.2, 3.4, 2.2, 3, w, c, g); wing(k, -2.4, 0.4, 1.5, 1.7, 2.6, w, c, g); wing(k, 2.4, 0.4, 1.5, 1.7, 2.6, w, c, g);
    k.add(cyl(1.4, 1.5, 0.5, 16), w, [0, 2.6, -0.2]).add(cyl(1.5, 1.5, 0.12, 16), c, [0, 2.88, -0.2]).add(new THREE.IcosahedronGeometry(1.35, 1), '#9b57e6', [0, 3.05, -0.2]);
    for (const [x, z] of [[-2.8, 1.4], [2.8, 1.4], [-2.8, -0.6], [2.8, -0.6]]) k.add(cyl(0.2, 0.24, 0.5, 6), w, [x, 2.1, z]).glow(new THREE.OctahedronGeometry(0.3), '#d9a6ff', [x, 2.8, z], [0, 0, 0], [0.8, 1.7, 0.8]);
    entrance(k, 1.6, w, c);
    const orbit = part(3.3, (p) => p.glow(hoop(2, 0.05, Math.PI * 2, 36), '#d9a6ff', [0, 0, 0], [1.2, 0, 0]).glow(hoop(2, 0.05, Math.PI * 2, 36), '#f0dcff', [0, 0, 0], [1.9, 0.4, 0]).glow(ball(0.2, 8), '#ffffff', [2, 0, 0]));
    const inf = part(5.4, (p) => p.glow(hoop(0.42, 0.09), '#e6c8ff', [-0.42, 0, 0]).glow(hoop(0.42, 0.09), '#e6c8ff', [0.42, 0, 0]));
    return (t) => { orbit.rotation.y = t * 0.7; inf.rotation.y = -t * 0.9; inf.position.y = 5.4 + Math.sin(t * 1.7) * 0.1; };
  },
  (k, part) => { // CEBA: tiered golden-glass exchange topped by a quill
    const w = CREAM, c = '#c98f12', g = '#ffc83a';
    wing(k, 0, 0, 5, 1.8, 3.8, w, c, g); wing(k, 0, -0.3, 3.8, 1.3, 2.8, w, c, g, 1.95); wing(k, 0, -0.5, 2.4, 1.1, 1.9, w, c, g, 3.4);
    k.add(cyl(0.7, 0.9, 0.3, 8), '#fff6dc', [0, 4.75, -0.5]);
    for (const x of [-2, 2]) k.add(ball(0.32, 8), '#4f9b3a', [x, 2.15, 1.5]).add(ball(0.26, 8), '#5fae45', [x * 0.72, 2.1, 1.6]);
    entrance(k, 2, '#fffaf0', c, 5, 2.6);
    const quill = part(5.7, (p) => p.glow(slab([[0, -0.9], [0.14, -0.4], [0.5, 0.2], [0.42, 0.9], [0.16, 1.25], [-0.16, 0.7], [-0.2, 0], [-0.06, -0.5]], 0.12), '#fff0b0').add(box(0.05, 2, 0.16), c, [0.06, 0.1, 0], [0, 0, -0.12]));
    const star = part(5.9, (p) => p.glow(slab(starShape(4, 0.5, 0.14), 0.12), '#ffe27a', [-0.95, 0.3, 0]));
    return (t) => { quill.rotation.y = Math.sin(t) * 0.6; quill.position.y = 5.7 + Math.sin(t * 1.6) * 0.1; star.scale.setScalar(0.9 + Math.sin(t * 3) * 0.12); star.rotation.y = t * 0.6; };
  },
  (k, part) => { // CED: columned hall with navy roofs and a guiding star
    const w = '#f7f5ee', c = '#1b4684', g = '#9fcaff';
    wing(k, 0, -0.3, 3, 2.4, 3, w, c, g); wing(k, -2.3, 0.3, 1.8, 1.7, 2.8, w, c, g); wing(k, 2.3, 0.3, 1.8, 1.7, 2.8, w, c, g);
    for (const x of [-2.3, 2.3]) k.add(cyl(0.5, 1.45, 0.7, 4), c, [x, 2.2, 0.3], [0, Math.PI / 4, 0]);
    k.add(cyl(1, 2.1, 0.8, 4), c, [0, 2.95, -0.3], [0, Math.PI / 4, 0]).add(box(1.1, 0.9, 1.1), w, [0, 3.7, -0.3]).add(cyl(0.3, 0.95, 0.6, 4), c, [0, 4.4, -0.3], [0, Math.PI / 4, 0]).add(cone(0.16, 0.7, 6), '#d9a441', [0, 5, -0.3]);
    entrance(k, 1.7, w, c, 5, 2.7);
    const star = part(5.8, (p) => p.glow(slab(starShape(4, 0.85, 0.2), 0.16), '#ffffff').glow(slab(starShape(4, 0.5, 0.2), 0.18), '#cfe4ff', [0, 0, 0], [0, 0, Math.PI / 4]).glow(hoop(0.8, 0.035), '#9fcaff', [0, -0.5, 0], UP));
    star.position.z = -0.3;
    return (t) => { star.rotation.y = t * 0.7; star.scale.setScalar(1 + Math.sin(t * 2.4) * 0.09); };
  },
  (k, part) => { // CASS: open galleries around a green glass atrium, broadcasting from the roof
    const w = '#f3f2ea', c = '#1c7d42', g = '#58c98a';
    wing(k, -1.9, 0.2, 2, 2.5, 3.2, w, '#d8d8cc', g); wing(k, 1.9, 0.2, 2, 2.5, 3.2, w, '#d8d8cc', g); wing(k, 0, -0.4, 2, 3, 2.8, c, w, '#7fe8ab');
    k.add(cyl(0.05, 0.1, 1.5, 6), '#d9dfe6', [0, 3.9, -0.4]).glow(ball(0.16, 8), '#c9ffde', [0, 4.7, -0.4]);
    for (const x of [-1.9, 1.9]) k.add(box(1, 0.4, 0.9), '#d8d8cc', [x, 2.9, -0.4]).add(cyl(0.45, 0.3, 0.3, 12), c, [x, 3.2, 0.7], [1, 0, 0]);
    entrance(k, 1.5, w, c, 2, 2);
    for (const x of [-3, 3]) { k.add(cyl(0.07, 0.1, 1.5, 6), '#8a6240', [x, 0.75, 2]); for (let i = 0; i < 6; i++) k.add(cone(0.14, 1, 4), '#3f9a3f', [x + Math.cos(i) * 0.36, 1.5, 2 + Math.sin(i) * 0.36], [Math.sin(i) * 1.9, 0, -Math.cos(i) * 1.9]); }
    const rings = [0, 1, 2].map(() => { const q = part(4.7, (p) => p.glow(hoop(1, 0.045, Math.PI * 2, 32), '#7dffb0', [0, 0, 0], UP)); q.position.z = -0.4; return q; });
    return (t) => rings.forEach((r, i) => { const u = (t * 0.45 + i / 3) % 1; r.scale.set(0.3 + u * 1.7, 1 - u, 0.3 + u * 1.7); r.position.y = 4.7 + u * 0.3; });
  },
  (k, part) => { // CHS: cross-shaped hospital with a turning medical cross and beating light
    const w = '#fbfdff', c = '#2a94d6', g = '#7fd0f5';
    wing(k, 0, -0.2, 2, 3.4, 2, c, w, g); wing(k, -2, 0, 2.2, 2.1, 1.9, w, '#cfe3ef', g); wing(k, 2, 0, 2.2, 2.1, 1.9, w, '#cfe3ef', g); wing(k, 0, -2.1, 2, 2.3, 1.8, w, '#cfe3ef', g); wing(k, 0, 1.6, 1.8, 1.2, 1.8, w, c, g);
    k.add(box(1.5, 0.14, 0.9), c, [0, 1, 2.7]).add(box(0.1, 1, 0.1), w, [-0.6, 0.5, 3]).add(box(0.1, 1, 0.1), w, [0.6, 0.5, 3]);
    k.add(cyl(0.7, 0.7, 0.08, 20), '#e2353f', [2, 2.32, 0]).add(box(0.8, 0.1, 0.18), w, [2, 2.34, 0]).add(box(0.18, 0.1, 0.8), w, [2, 2.34, 0]);
    const cross = part(4.9, (p) => p.glow(box(0.42, 1.4, 0.3), '#8fe6ff').glow(box(1.4, 0.42, 0.3), '#8fe6ff').add(box(0.5, 1.48, 0.2), w).add(box(1.48, 0.5, 0.2), w));
    cross.position.z = -0.2;
    return (t) => { const b = Math.max(0, Math.sin(t * 5)) ** 8; cross.rotation.y = t * 0.9; cross.scale.setScalar(1 + b * 0.16); };
  },
];

function assemble(design: (typeof DESIGNS)[number]): Building {
  const kit = new Kit(), group = new THREE.Group();
  const animate = design(kit, (y, make) => {
    const p = new Kit(), g = new THREE.Group();
    make(p);
    // Moving parts stay out of the one-time shadow pass, or their first pose would be burned in.
    g.add(p.mesh()); g.traverse((o) => { o.castShadow = false; });
    g.position.y = y;
    group.add(g);
    return g;
  });
  group.add(kit.mesh());
  return { group, animate };
}
export const college = (i: number) => assemble(DESIGNS[i]);

/** The Silahis broadcast tower in the middle of the plaza. */
export function tower(): Building {
  const RED = '#8b1420', GOLD = '#e0a63a';
  const b = assemble((k, part) => {
    k.add(cyl(3.3, 3.45, 0.3, 8), STONE, [0, 0.15, 0]).add(cyl(2.8, 3, 0.3, 8), CREAM, [0, 0.45, 0]).add(cyl(2.2, 2.3, 1.7, 8), RED, [0, 1.4, 0]).add(cyl(2.4, 2.4, 0.18, 8), GOLD, [0, 2.3, 0]).add(cyl(2.35, 2.35, 0.14, 8), GOLD, [0, 0.66, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.glow(box(0.7, 0.9, 0.1), '#ffd98a', [Math.sin(a) * 2.09, 1.3, Math.cos(a) * 2.09], [0, a, 0]); }
    // Four tapering legs with cross-bracing.
    const at = (y: number) => 1.45 - ((y - 2.3) / 5.6) * 1.05;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.add(cyl(0.1, 0.15, 5.9, 6), RED, [sx * 0.93, 5.1, sz * 0.93], [-sz * 0.185, 0, sx * 0.185]);
    for (let n = 0; n < 5; n++) {
      const y = 2.5 + n * 1.1, r = at(y + 0.55), len = Math.hypot(r * 2, 1.1), tilt = Math.atan2(1.1, r * 2);
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2, p: V3 = [Math.sin(a) * r, y + 0.55, Math.cos(a) * r];
        for (const s of [1, -1]) k.add(box(len, 0.07, 0.07), '#b3303c', p, [0, a, 0]).add(new THREE.BoxGeometry(len, 0.07, 0.07).rotateZ(s * tilt), '#b3303c', p, [0, a, 0]);
      }
    }
    k.add(cyl(1.25, 1.1, 0.16, 8), GOLD, [0, 5, 0]).add(cyl(0.8, 0.7, 0.16, 8), GOLD, [0, 7.95, 0]).add(cyl(0.05, 0.1, 1.2, 6), GOLD, [0, 8.6, 0]);
    for (const [a, y] of [[0.5, 4.3], [2.4, 5.7], [-0.9, 6.4], [3.9, 4.6]]) k.add(new THREE.SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, 1.1).rotateX(-Math.PI / 2), '#fff4dc', [Math.sin(a) * (at(y) + 0.1), y, Math.cos(a) * (at(y) + 0.1)], [0, a, 0]);
    const sun = part(9.5, (p) => p.glow(ball(0.42, 12), '#fff0b0').glow(slab(starShape(12, 0.95, 0.5), 0.12), '#ffb52e'));
    return (t) => { sun.rotation.y = t * 1.1; sun.scale.setScalar(1 + Math.sin(t * 3) * 0.07); };
  });
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5e0b14'; g.fillRect(0, 0, 256, 64); g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(3, 3, 250, 58);
  g.fillStyle = '#fff4dc'; g.font = "800 46px 'Barlow Condensed', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SILAHIS', 128, 34);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map }));
  sign.position.set(0, 2.05, 2.5); sign.rotation.x = -0.35;
  b.group.add(sign);
  return b;
}

/** Each college's emblem as a flat shape, stamped on the ground by its special issue. */
export const EMBLEMS: [number, number][][] = [M, gear(1, 10), starShape(6, 1, 0.55), starShape(8, 1, 0.45), starShape(4, 1, 0.24), starShape(16, 1, 0.8),
  [[-0.3, -1], [0.3, -1], [0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3]]];
