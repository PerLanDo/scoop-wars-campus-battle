import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { glassMaterial, wallMaterial } from './Surfaces';

type V3 = [number, number, number];

/** Shorthand shapes used to sculpt heroes and buildings. */
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const soft = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r: number, seg = 14) => new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7));
export const cyl = (top: number, bottom: number, h: number, seg = 12) => new THREE.CylinderGeometry(top, bottom, h, seg);
export const cone = (r: number, h: number, seg = 8) => new THREE.ConeGeometry(r, h, seg);
export const pill = (r: number, len: number, seg = 10) => new THREE.CapsuleGeometry(r, len, 3, seg);
export const hoop = (r: number, tube: number, arc = Math.PI * 2, seg = 20) => new THREE.TorusGeometry(r, tube, 6, seg, arc);
/** Flat outline with thickness, centred on z = 0. */
export function slab(points: [number, number][], depth: number) {
  return new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}
export const starShape = (points: number, outer: number, inner: number): [number, number][] =>
  Array.from({ length: points * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / points, r = i % 2 ? inner : outer;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

/**
 * Collects painted shapes and merges them into one vertex-colored mesh (plus one for glowing
 * parts), so a detailed model costs one or two draw calls instead of dozens.
 */
export class Kit {
  private lists = { solid: [] as THREE.BufferGeometry[], glow: [] as THREE.BufferGeometry[], glass: [] as THREE.BufferGeometry[] };
  private bone = -1;
  private base = new THREE.Matrix4();

  /** Following shapes are positioned relative to this bone and move rigidly with it. */
  on(index: number, bindMatrix: THREE.Matrix4) { this.bone = index; this.base = bindMatrix; return this; }

  add(geo: THREE.BufferGeometry, color: string, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 | number = 1, list: 'solid' | 'glow' | 'glass' = 'solid') {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const s = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), s));
    g.applyMatrix4(this.base);
    const n = g.attributes.position.count, c = new THREE.Color(color), rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    if (this.bone >= 0) {
      const idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { idx[i * 4] = this.bone; w[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
    }
    this.lists[list].push(g);
    return this;
  }
  glow(geo: THREE.BufferGeometry, color: string, pos?: V3, rot?: V3, scale?: V3 | number) { return this.add(geo, color, pos, rot, scale, 'glow'); }
  /** Window bands; the color is that of lit rooms. */
  glass(geo: THREE.BufferGeometry, color: string, pos?: V3) { return this.add(geo, color, pos, undefined, undefined, 'glass'); }

  geometry(which: 'solid' | 'glow' | 'glass') {
    const l = this.lists[which];
    return l.length ? mergeVertices(mergeGeometries(l)) : null;
  }
  /** For static scenery. */
  mesh() {
    const group = new THREE.Group(), solid = this.geometry('solid'), glow = this.geometry('glow'), glass = this.geometry('glass');
    if (solid) {
      const m = new THREE.Mesh(solid, wallMaterial());
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    }
    if (glow) group.add(new THREE.Mesh(glow, new THREE.MeshBasicMaterial({ vertexColors: true })));
    if (glass) group.add(new THREE.Mesh(glass, glassMaterial()));
    return group;
  }
}
