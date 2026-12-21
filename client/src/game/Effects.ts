import * as THREE from 'three';
import { COLLEGES } from '../../../shared/colleges';
import { ULT_RADIUS } from '../../../shared/world';
import { EMBLEMS } from './Buildings';

const MAX_PAPERS = 160, MAX_SPARKS = 220;
interface Bit { p: THREE.Vector3; v: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3; life: number; size: number }

function newsprint() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 80;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, 64, 80);
  g.fillStyle = '#8B0000'; g.fillRect(6, 6, 52, 9);
  g.fillStyle = '#9a968a'; g.fillRect(6, 20, 24, 20);
  g.fillStyle = '#6d6a61';
  for (let y = 21; y < 40; y += 5) g.fillRect(34, y, 24, 2);
  for (let y = 46; y < 74; y += 5) { g.fillRect(6, y, 24, 2); g.fillRect(34, y, 24, 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Pooled, instanced particles: flying newspaper pages, sparks and shockwave rings. */
export class Effects {
  readonly group = new THREE.Group();
  private papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshBasicMaterial({ map: newsprint(), side: THREE.DoubleSide }), MAX_PAPERS);
  private sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial(), MAX_SPARKS);
  private pb: Bit[] = [];
  private sb: (Bit & { color: THREE.Color })[] = [];
  private rings: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; r: number; life: number; dur: number; inward: boolean }[] = [];
  private ringGeo = new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2);
  private fades: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; life: number; dur: number; step: (k: number) => void }[] = [];
  private beamGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
  private emblems = EMBLEMS.map((p) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2));
  private tmp = new THREE.Object3D();

  constructor() {
    for (const m of [this.papers, this.sparks]) { m.frustumCulled = false; m.count = 0; this.group.add(m); }
    this.sparks.setColorAt(0, new THREE.Color());
  }

  private bit(x: number, y: number, z: number, speed: number, up: number, life: number, size: number): Bit {
    const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6), r = () => (Math.random() - 0.5) * 12;
    return {
      p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(Math.cos(a) * s, up * (0.5 + Math.random() * 0.5), Math.sin(a) * s),
      rot: new THREE.Euler(r(), r(), r()), spin: new THREE.Vector3(r(), r(), r()), life: life * (0.7 + Math.random() * 0.6), size,
    };
  }

  news(x: number, z: number, n: number) {
    for (let i = 0; i < n && this.pb.length < MAX_PAPERS; i++) this.pb.push(this.bit(x, 1.5, z, 6, 10, 1.6, 0.8 + Math.random() * 0.6));
  }
  burst(x: number, z: number, color: string, n: number, speed = 7, up = 5) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.sb.length < MAX_SPARKS; i++) this.sb.push({ ...this.bit(x, 1.3, z, speed, up, up > 8 ? 0.8 : 0.45, 0.7 + Math.random()), color: c });
  }
  ring(x: number, z: number, color: string, r: number, dur = 0.5, inward = false) {
    const old = this.rings.length > 24 ? this.rings.shift() : undefined;
    if (old) this.removeRing(old.mesh);
    const mesh = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    mesh.position.set(x, 0.25, z);
    this.group.add(mesh);
    this.rings.push({ mesh, r, life: dur, dur, inward });
  }
  private fade(geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, dur: number, opacity: number, step: (m: THREE.Mesh, k: number) => void) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    this.fades.push({ mesh, life: dur, dur, step: (k) => { mesh.material.opacity = opacity * (1 - k * k); step(mesh, k); } });
  }
  /** Column of light. */
  beam(x: number, z: number, color: string, r: number, h: number, dur = 0.7) {
    this.fade(this.beamGeo, color, x, 0.1, z, dur, 0.55, (m, k) => m.scale.set(r * (1 - k * 0.7), h, r * (1 - k * 0.7)));
  }
  /** Special issue: a shared shockwave plus each college's own signature. */
  special(i: number, x: number, z: number) {
    const c = COLLEGES[i].glow, R = ULT_RADIUS;
    this.fade(this.emblems[i], c, x, 0.22, z, 1, 0.8, (m, k) => { m.scale.setScalar(R * 0.75 * (1 - (1 - k) ** 4)); m.rotation.y = i === 0 || i === 6 ? 0 : k * 1.2; });
    this.ring(x, z, c, R, 0.7);
    const around = (n: number, r: number, f: (px: number, pz: number) => void) => { for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; f(x + Math.cos(a) * r, z + Math.sin(a) * r); } };
    switch (i) {
      case 0: around(7, R * 0.6, (px, pz) => { this.beam(px, pz, '#bff0ff', 0.22, 9, 0.35); this.burst(px, pz, c, 4, 6); }); break;
      case 1: this.ring(x, z, '#ffb066', R * 0.8, 0.45); around(8, 3.5, (px, pz) => this.burst(px, pz, '#7a6a58', 4, 5, 13)); this.burst(x, z, '#ff6a2a', 24, 14); break;
      case 2: this.ring(x, z, '#f0dcff', R, 0.9, true); this.ring(x, z, c, R * 0.7, 0.6, true); this.beam(x, z, c, 2.4, 6); this.burst(x, z, c, 24, 9); break;
      case 3: this.beam(x, z, c, 2, 10); this.burst(x, z, '#ffc928', 40, 7, 16); break;
      case 4: this.beam(x, z, '#ffffff', 3.2, 16, 0.8); this.ring(x, z, '#ffffff', R * 1.1, 0.35); this.burst(x, z, '#ffffff', 24, 15); break;
      case 5: for (const r of [0.45, 0.7, 0.9]) this.ring(x, z, '#d6ffe4', R * r, 0.4 + r * 0.5); this.burst(x, z, c, 30, 14); break;
      default: this.beam(x, z, c, 2.2, 8, 1); around(10, 2.4, (px, pz) => this.burst(px, pz, '#ffffff', 2, 1.5, 12)); break;
    }
  }
  private removeRing(m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>) { this.group.remove(m); m.material.dispose(); }

  private step(list: Bit[], mesh: THREE.InstancedMesh, dt: number, gravity: number, drag: number) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.life -= dt;
      if (b.life <= 0) { list[i] = list[list.length - 1]; list.pop(); continue; }
      b.v.y -= gravity * dt;
      b.v.multiplyScalar(Math.exp(-drag * dt));
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.15) { b.p.y = 0.15; b.v.set(0, 0, 0); b.spin.set(0, 0, 0); b.rot.x = Math.PI / 2; b.rot.y = 0; }
      b.rot.x += b.spin.x * dt; b.rot.y += b.spin.y * dt; b.rot.z += b.spin.z * dt;
    }
    list.forEach((b, i) => {
      this.tmp.position.copy(b.p); this.tmp.rotation.copy(b.rot);
      this.tmp.scale.setScalar(b.size * Math.min(1, b.life * 4));
      this.tmp.updateMatrix();
      mesh.setMatrixAt(i, this.tmp.matrix);
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt: number) {
    this.step(this.pb, this.papers, dt, 9, 1.1);
    this.step(this.sb, this.sparks, dt, 12, 1.5);
    this.sb.forEach((b, i) => this.sparks.setColorAt(i, b.color));
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
    this.fades = this.fades.filter((f) => {
      f.life -= dt;
      if (f.life <= 0) { this.removeRing(f.mesh); return false; }
      f.step(1 - f.life / f.dur);
      return true;
    });
    this.rings = this.rings.filter((r) => {
      r.life -= dt;
      const k = 1 - r.life / r.dur;
      if (k >= 1) { this.removeRing(r.mesh); return false; }
      r.mesh.scale.setScalar(Math.max(0.01, r.r * (r.inward ? 1 - k : 1 - (1 - k) ** 3)));
      r.mesh.material.opacity = 0.9 * (1 - k);
      return true;
    });
  }
}
