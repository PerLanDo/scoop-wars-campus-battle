import * as THREE from 'three';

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
  private rings: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; r: number; life: number; dur: number }[] = [];
  private ringGeo = new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2);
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
  burst(x: number, z: number, color: string, n: number, speed = 7) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.sb.length < MAX_SPARKS; i++) this.sb.push({ ...this.bit(x, 1.3, z, speed, 5, 0.45, 0.7 + Math.random()), color: c });
  }
  ring(x: number, z: number, color: string, r: number, dur = 0.5) {
    const old = this.rings.length > 24 ? this.rings.shift() : undefined;
    if (old) this.removeRing(old.mesh);
    const mesh = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    mesh.position.set(x, 0.25, z);
    this.group.add(mesh);
    this.rings.push({ mesh, r, life: dur, dur });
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
    this.rings = this.rings.filter((r) => {
      r.life -= dt;
      const k = 1 - r.life / r.dur;
      if (k >= 1) { this.removeRing(r.mesh); return false; }
      r.mesh.scale.setScalar(Math.max(0.01, r.r * (1 - (1 - k) ** 3)));
      r.mesh.material.opacity = 0.9 * (1 - k);
      return true;
    });
  }
}
