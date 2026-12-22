import * as THREE from 'three';
import { COLLEGES } from '../../../shared/colleges';
import { ULT_RADIUS } from '../../../shared/world';
import { EMBLEMS } from './Buildings';
import { GLOW, STAR, STREAK, Sprites, color as spriteColor } from './Sprites';
import { blob } from './Surfaces';

const MAX_PAPERS = 220;
const MAX_FADES = 96;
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

/** Flying newspaper pages, shockwave rings and, through `sprites`, flashes, sparks, trails and smoke. */
export class Effects {
  readonly group = new THREE.Group();
  private papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshBasicMaterial({ map: newsprint(), side: THREE.DoubleSide }), MAX_PAPERS);
  readonly sprites = new Sprites();
  private pb: Bit[] = [];
  private rings: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; r: number; life: number; dur: number; inward: boolean }[] = [];
  private ringGeo = new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2);
  private dashRingGeo = new THREE.RingGeometry(0.74, 1, 32);
  private fades: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; life: number; dur: number; step: (k: number) => void }[] = [];
  private scorchGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  private beamGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
  private emblems = EMBLEMS.map((p) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2));
  private tmp = new THREE.Object3D();
  private vec = new THREE.Vector3();

  constructor() {
    this.papers.frustumCulled = false; this.papers.count = 0;
    this.group.add(this.papers, this.sprites.mesh);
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
    this.sprites.sparks(x, 1.3, z, color, n, speed, up);
  }
  ring(x: number, z: number, color: string, r: number, dur = 0.5, inward = false) {
    const old = this.rings.length > 24 ? this.rings.shift() : undefined;
    if (old) this.removeRing(old.mesh);
    const mesh = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    mesh.position.set(x, 0.25, z);
    this.group.add(mesh);
    this.rings.push({ mesh, r, life: dur, dur, inward });
  }
  private fade(geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, dur: number, opacity: number, step: (m: THREE.Mesh, k: number) => void, map: THREE.Texture | null = null) {
    if (this.fades.length >= MAX_FADES) {
      const old = this.fades.shift();
      if (old) this.removeRing(old.mesh);
    }
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    this.fades.push({ mesh, life: dur, dur, step: (k) => { mesh.material.opacity = opacity * (1 - k * k); step(mesh, k); } });
  }
  /** Burn mark left on the ground by an explosion. */
  scorch(x: number, z: number) {
    this.fade(this.scorchGeo, '#17120e', x, 0.1 + Math.random() * 0.02, z, 3.5, 0.65, (m) => m.scale.setScalar(1.5), blob());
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

  /** Dramatic 3D elimination burst using the eliminated fighter's college color. */
  death(i: number, x: number, z: number): void {
    const idx = ((i % COLLEGES.length) + COLLEGES.length) % COLLEGES.length;
    const col = COLLEGES[idx];

    // Dual expanding ground shockwave rings (fast bright inner + slower wide outer)
    this.ring(x, z, col.glow, 4.4, 0.32);
    this.ring(x, z, col.color, 8.4, 0.74);

    // Ascending translucent vertical shatter beam (~0.75s) + bright core flash beam
    this.fade(this.beamGeo, col.color, x, 0.1, z, 0.75, 0.66, (m, k) => {
      const r = 1.55 * (1 - k * 0.72);
      m.position.y = 0.1 + k * 5.2;
      m.scale.set(r, 3.6 + k * 7.8, r);
    });
    this.fade(this.beamGeo, '#ffffff', x, 0.15, z, 0.45, 0.72, (m, k) => {
      const r = 0.65 * (1 - k * 0.8);
      m.position.y = 0.15 + k * 6.5;
      m.scale.set(r, 4.5 + k * 8.5, r);
    });

    // Spinning rising 3D college emblem badge + glowing shard ring
    this.fade(this.emblems[idx], col.color, x, 1.0, z, 0.95, 0.95, (m, k) => {
      const ease = 1 - (1 - k) ** 3;
      const s = k < 0.18 ? 0.35 + (k / 0.18) * 1.15 : 1.5 - (k - 0.18) * 0.35;
      m.position.y = 1.0 + ease * 3.8;
      m.rotation.set(0.42, k * Math.PI * 3.5, 0);
      m.scale.setScalar(s);
    });
    this.fade(this.dashRingGeo, col.trim, x, 1.0, z, 0.85, 0.8, (m, k) => {
      const ease = 1 - (1 - k) ** 3;
      m.position.y = 1.0 + ease * 3.6;
      m.rotation.set(Math.PI * 0.35 + k * 2.4, k * 4.2, k * 1.8);
      m.scale.setScalar(0.8 + ease * 1.5);
    });

    // ~22 flying newspaper pages exploding outward
    for (let n = 0; n < 22 && this.pb.length < MAX_PAPERS; n++) {
      this.pb.push(this.bit(x, 1.5, z, 9.5, 11.5, 1.85, 0.85 + Math.random() * 0.65));
    }

    // Core flash + ~30 bright sparks
    this.sprites.puff(x, 1.5, z, 0, 0, 0, '#ffffff', { life: 0.16, from: 2.5, to: 4.3, frame: STAR });
    this.sprites.puff(x, 1.5, z, 0, 0, 0, col.color, { life: 0.34, from: 3.8, to: 1.4, alpha: 0.82 });
    this.sprites.sparks(x, 1.4, z, col.color, 18, 12, 9);
    this.sprites.sparks(x, 1.5, z, col.glow, 12, 14, 11);

    // Lingering dark scorch mark + scorch ring on the ground
    this.scorch(x, z);
    this.fade(this.ringGeo, '#14100d', x, 0.13, z, 3.4, 0.55, (m) => m.scale.setScalar(2.6));
  }

  /** Rising emerald/cyan glowing sparkles + soft expanding ground heal ring. */
  healPulse(x: number, z: number): void {
    this.fade(this.ringGeo, '#34d399', x, 0.2, z, 0.55, 0.72, (m, k) => {
      m.scale.setScalar(0.6 + 2.1 * (1 - (1 - k) ** 3));
    });
    this.sprites.puff(x, 0.25, z, 0, 0, 0, '#5eead4', { life: 0.42, from: 2.1, to: 3.1, alpha: 0.32, frame: GLOW });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const rad = 0.4 + Math.random() * 0.95;
      const c = i % 2 === 0 ? '#34d399' : '#5eead4';
      this.sprites.puff(
        x + Math.cos(a) * rad,
        0.35 + Math.random() * 0.8,
        z + Math.sin(a) * rad,
        Math.cos(a) * 0.45,
        2.6 + Math.random() * 1.9,
        Math.sin(a) * 0.45,
        c,
        { life: 0.56, from: 0.34, to: 0.07, alpha: 0.92, frame: i % 3 === 0 ? STAR : GLOW, drag: 1.1, gravity: 0 },
      );
    }
  }

  /** Directional speed streaks + small tilted shock ring left behind on dash. */
  dashTrail(x: number, z: number, dx: number, dz: number, color: string): void {
    const len = Math.hypot(dx, dz);
    const nx = len > 1e-4 ? dx / len : 0;
    const nz = len > 1e-4 ? dz / len : 1;
    const px = -nz, pz = nx; // perpendicular in XZ plane
    const tint = spriteColor(color);

    // Immediate crisp directional speed streaks
    for (const side of [-0.55, 0, 0.55]) {
      const y = side === 0 ? 1.25 : 0.95 + Math.abs(side) * 0.3;
      this.vec.set(x + px * side, y, z + pz * side);
      this.sprites.streak(this.vec, nx, 0, nz, side === 0 ? 2.4 : 1.75, side === 0 ? 0.32 : 0.22, tint, 0.92);
    }
    // Lingering trailing streak particles whipping backward
    for (let i = 0; i < 6; i++) {
      const side = (Math.random() - 0.5) * 1.3;
      const spd = 4.5 + Math.random() * 5.5;
      this.sprites.puff(
        x + px * side - nx * 0.25,
        0.7 + Math.random() * 1.0,
        z + pz * side - nz * 0.25,
        -nx * spd + px * (Math.random() - 0.5) * 1.2,
        0.2 + Math.random() * 0.6,
        -nz * spd + pz * (Math.random() - 0.5) * 1.2,
        i % 3 === 0 ? '#ffffff' : color,
        { life: 0.22, from: 0.26, to: 0.05, alpha: 0.9, frame: STREAK, drag: 3.2, gravity: 0, stretch: 0.14 },
      );
    }
    // Small tilted shock ring left behind on dash
    const yaw = Math.atan2(nx, nz);
    this.fade(this.dashRingGeo, color, x - nx * 0.45, 1.15, z - nz * 0.45, 0.28, 0.85, (m, k) => {
      m.rotation.order = 'YXZ';
      m.rotation.set(0.24, yaw, 0);
      m.scale.setScalar(0.55 + 1.35 * (1 - (1 - k) ** 3));
    });
  }

  /** Pulsing golden carrier aura sparks rising gently around the Scoop carrier. */
  scoopAura(x: number, z: number, t: number): void {
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    // Zero-allocation pulsing golden ground aura + orbiting star glints
    this.vec.set(x, 0.32, z);
    this.sprites.draw(this.vec, 2.2 + pulse * 0.55, spriteColor('#fbbf24'), 0.26 + pulse * 0.12, GLOW, 1);

    for (let k = 0; k < 2; k++) {
      const a = t * 3.1 + k * Math.PI;
      const lift = (t * 0.85 + k * 0.5) % 1;
      const rad = 0.85 + Math.sin(t * 4 + k) * 0.15;
      this.vec.set(x + Math.cos(a) * rad, 0.55 + lift * 1.9, z + Math.sin(a) * rad);
      this.sprites.draw(this.vec, 0.42 * (1 - lift * 0.55), spriteColor(k === 0 ? '#fde047' : '#fffbeb'), 0.85 * Math.sin(lift * Math.PI), STAR, 1, t * 2);
    }

    // Gentle rising golden aura sparks (rate-controlled for per-frame calls)
    if (Math.random() < 0.5) {
      const a = Math.random() * Math.PI * 2;
      const rad = 0.35 + Math.random() * 0.85;
      const palette = ['#facc15', '#fde047', '#fef08a'];
      this.sprites.puff(
        x + Math.cos(a) * rad,
        0.45 + Math.random() * 0.5,
        z + Math.sin(a) * rad,
        -Math.sin(a) * 0.55,
        1.7 + Math.random() * 1.2,
        Math.cos(a) * 0.55,
        palette[(Math.random() * palette.length) | 0],
        { life: 0.65, from: 0.24, to: 0.04, alpha: 0.88, frame: Math.random() < 0.35 ? STAR : GLOW, drag: 1.0, gravity: 0 },
      );
    }
  }

  /** Multi-ring 3D firework burst for podium celebrations. */
  firework(x: number, y: number, z: number, color: string): void {
    // Bright white flash core + colored bloom
    this.sprites.puff(x, y, z, 0, 0, 0, '#ffffff', { life: 0.18, from: 2.3, to: 3.9, frame: STAR });
    this.sprites.puff(x, y, z, 0, 0, 0, color, { life: 0.38, from: 3.3, to: 1.0, alpha: 0.76, frame: GLOW });

    // Outer 3D spherical burst ring of radial colored sparks
    const outerCount = 24;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < outerCount; i++) {
      const dy = 1 - (i / (outerCount - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - dy * dy));
      const theta = golden * i + Math.random() * 0.25;
      const spd = 6.5 + Math.random() * 4.0;
      this.sprites.puff(
        x, y, z,
        Math.cos(theta) * rad * spd,
        dy * spd + 1.2,
        Math.sin(theta) * rad * spd,
        color,
        { life: 0.95, from: 0.22, to: 0.05, alpha: 0.98, frame: STREAK, drag: 1.9, gravity: 6.5, stretch: 0.085 },
      );
    }

    // Inner tilted ring of bright white/gold sparks
    const innerCount = 14;
    const tilt = (Math.random() - 0.5) * 1.1;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let i = 0; i < innerCount; i++) {
      const a = (i / innerCount) * Math.PI * 2;
      const spd = 3.6 + Math.random() * 2.1;
      const vx = Math.cos(a) * spd;
      const vy = Math.sin(a) * spd * st + 1.0;
      const vz = Math.sin(a) * spd * ct;
      this.sprites.puff(
        x, y, z, vx, vy, vz,
        i % 2 === 0 ? '#ffffff' : '#fde047',
        { life: 0.75, from: 0.18, to: 0.04, alpha: 0.95, frame: STREAK, drag: 2.1, gravity: 5.5, stretch: 0.07 },
      );
    }

    // Glowing embers drifting down with gravity
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1.6 + Math.random() * 3.4;
      this.sprites.puff(
        x + (Math.random() - 0.5) * 0.6,
        y + (Math.random() - 0.5) * 0.6,
        z + (Math.random() - 0.5) * 0.6,
        Math.cos(a) * s,
        0.5 + Math.random() * 2.5,
        Math.sin(a) * s,
        i % 3 === 0 ? '#fff7cc' : color,
        { life: 1.25, from: 0.28, to: 0.04, alpha: 0.9, frame: i % 2 === 0 ? STAR : GLOW, drag: 1.5, gravity: 4.2 },
      );
    }

    // Subtle expanding 3D shock halo ring
    const rx = (Math.random() - 0.5) * Math.PI;
    const ry = Math.random() * Math.PI * 2;
    this.fade(this.dashRingGeo, color, x, y, z, 0.45, 0.55, (m, k) => {
      m.rotation.set(rx, ry, 0);
      m.scale.setScalar(0.45 + 3.0 * (1 - (1 - k) ** 3));
    });
  }

  /** Dramatic power-up pickup explosion: dual shockwave rings, rising beam, and 22 star sparks + white flash. */
  powerPickup(x: number, z: number, color: string): void {
    // Dual expanding shockwave rings
    this.ring(x, z, '#ffffff', 3.4, 0.28);
    this.ring(x, z, color, 6.2, 0.58);

    // Ascending vertical glowing light beam + bright white inner core
    this.fade(this.beamGeo, color, x, 0.1, z, 0.62, 0.64, (m, k) => {
      const r = 1.25 * (1 - k * 0.72);
      m.position.y = 0.1 + k * 4.2;
      m.scale.set(r, 3.2 + k * 7.2, r);
    });
    this.fade(this.beamGeo, '#ffffff', x, 0.15, z, 0.36, 0.72, (m, k) => {
      const r = 0.48 * (1 - k * 0.8);
      m.position.y = 0.15 + k * 5.2;
      m.scale.set(r, 3.8 + k * 7.6, r);
    });

    // Core white flash + colored bloom
    this.sprites.puff(x, 1.55, z, 0, 0, 0, '#ffffff', { life: 0.16, from: 2.3, to: 3.9, frame: STAR });
    this.sprites.puff(x, 1.55, z, 0, 0, 0, color, { life: 0.32, from: 3.2, to: 1.1, alpha: 0.8, frame: GLOW });

    // 22 rising/bursting star sparks in color + white flash accents
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 3.2 + Math.random() * 6.8;
      const up = 4.2 + Math.random() * 6.4;
      const isStar = i % 2 === 0;
      this.sprites.puff(
        x + Math.cos(a) * 0.35,
        1.1 + Math.random() * 0.7,
        z + Math.sin(a) * 0.35,
        Math.cos(a) * spd,
        up,
        Math.sin(a) * spd,
        i % 4 === 0 ? '#ffffff' : color,
        {
          life: 0.55 + Math.random() * 0.25,
          from: isStar ? 0.38 : 0.24,
          to: 0.04,
          alpha: 0.96,
          frame: isStar ? STAR : STREAK,
          drag: 2.0,
          gravity: 6.5,
          stretch: isStar ? 0 : 0.065,
        },
      );
    }
  }

  /** Lightweight ambient energy sparks/streaks emitted periodically around buffed fighters. */
  buffAura(x: number, z: number, color: string, kind: 'power' | 'rapid' | 'haste' | 'armor'): void {
    if (kind === 'power') {
      // Rising fiery embers
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const rad = 0.45 + Math.random() * 0.65;
        this.sprites.puff(
          x + Math.cos(a) * rad,
          0.45 + Math.random() * 0.8,
          z + Math.sin(a) * rad,
          Math.cos(a) * 0.7,
          2.6 + Math.random() * 2.2,
          Math.sin(a) * 0.7,
          i === 0 ? '#ffedd5' : color,
          { life: 0.48, from: 0.28, to: 0.05, alpha: 0.9, frame: i === 0 ? STAR : GLOW, drag: 1.2, gravity: 0 },
        );
      }
      return;
    }
    if (kind === 'rapid') {
      // Electric speed glints darting around fighter
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const rad = 0.65 + Math.random() * 0.55;
        const spd = 4.2 + Math.random() * 3.4;
        this.sprites.puff(
          x + Math.cos(a) * rad,
          0.9 + Math.random() * 1.1,
          z + Math.sin(a) * rad,
          -Math.sin(a) * spd,
          (Math.random() - 0.35) * 2.0,
          Math.cos(a) * spd,
          i === 0 ? '#ffffff' : color,
          { life: 0.22, from: 0.24, to: 0.04, alpha: 0.95, frame: i === 0 ? STAR : STREAK, drag: 2.5, gravity: 0, stretch: i === 0 ? 0 : 0.08 },
        );
      }
      return;
    }
    if (kind === 'haste') {
      // Breezy swirling wind streaks
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const rad = 0.7 + Math.random() * 0.6;
        const spd = 4.6 + Math.random() * 2.6;
        this.sprites.puff(
          x + Math.cos(a) * rad,
          0.35 + Math.random() * 0.9,
          z + Math.sin(a) * rad,
          -Math.sin(a) * spd,
          0.7 + Math.random() * 0.8,
          Math.cos(a) * spd,
          i === 0 ? '#ecfdf5' : color,
          { life: 0.3, from: 0.22, to: 0.04, alpha: 0.86, frame: STREAK, drag: 2.2, gravity: 0, stretch: 0.1 },
        );
      }
      return;
    }
    // armor: floating violet crystalline shield motes
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 0.9 + Math.random() * 0.45;
      this.sprites.puff(
        x + Math.cos(a) * rad,
        0.75 + Math.random() * 1.1,
        z + Math.sin(a) * rad,
        -Math.sin(a) * 1.2,
        1.1 + Math.random() * 0.9,
        Math.cos(a) * 1.2,
        i === 0 ? '#ede9fe' : color,
        { life: 0.52, from: 0.32, to: 0.08, alpha: 0.88, frame: STAR, drag: 1.4, gravity: 0 },
      );
    }
  }

  /** Epic golden + white shockwave rings & firework sparks when the match finishes. */
  finishBurst(x: number, z: number): void {
    // Triple expanding golden + white shockwave rings
    this.ring(x, z, '#ffffff', 5.5, 0.34);
    this.ring(x, z, '#fde047', 10.5, 0.68);
    this.ring(x, z, '#f59e0b', 15.0, 0.96);

    // Radiant vertical golden + white celebration pillar
    this.beam(x, z, '#fde047', 2.4, 14, 0.85);
    this.beam(x, z, '#ffffff', 1.0, 16, 0.5);

    // Central bright flash + celebratory flying newspapers
    this.sprites.puff(x, 1.8, z, 0, 0, 0, '#ffffff', { life: 0.22, from: 3.4, to: 5.6, frame: STAR });
    this.sprites.puff(x, 1.8, z, 0, 0, 0, '#fde047', { life: 0.45, from: 4.8, to: 1.5, alpha: 0.85, frame: GLOW });
    this.news(x, z, 18);

    // High aerial golden firework burst + low radial firework sparks
    this.firework(x, 4.2, z, '#fde047');
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const spd = 5.5 + Math.random() * 9.5;
      const up = 4.5 + Math.random() * 8.5;
      const tint = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fde047' : '#f59e0b';
      this.sprites.puff(
        x, 1.6, z,
        Math.cos(a) * spd, up, Math.sin(a) * spd,
        tint,
        { life: 0.85 + Math.random() * 0.35, from: 0.3, to: 0.05, alpha: 0.98, frame: i % 2 === 0 ? STAR : STREAK, drag: 1.8, gravity: 7.5, stretch: i % 2 === 0 ? 0 : 0.08 },
      );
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
    this.sprites.update(dt);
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
