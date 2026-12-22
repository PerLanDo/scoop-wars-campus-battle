import * as THREE from 'three';
import type { ShotType } from '../../../shared/colleges';

const MAX = 520;
/** Pictures in the shared texture, left to right. */
export const GLOW = 0, STAR = 1, SMOKE = 2, STREAK = 3;

function atlas() {
  const S = 128, c = document.createElement('canvas');
  c.width = S * 4; c.height = S;
  const g = c.getContext('2d')!, px = g.createImageData(S * 4, S);
  const puffs = Array.from({ length: 11 }, (_, i) => [Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0.2 + ((i * 7) % 5) * 0.022]);
  const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S - 0.5, v = (y + 0.5) / S - 0.5, r = Math.hypot(u, v) * 2, a = Math.atan2(v, u);
    // Muzzle star: uneven spikes around a hot middle.
    const spike = 0.3 + 0.62 * Math.abs(Math.cos(a * 2.5 + 0.4)) ** 7 + 0.3 * Math.abs(Math.cos(a * 3.5 + 1.9)) ** 11;
    let cloud = 0;
    for (const [px0, py0, pr] of puffs) cloud = Math.max(cloud, smooth(pr, pr * 0.25, Math.hypot(u - px0, v - py0)));
    const along = u + 0.5, thick = 0.06 + 0.4 * along ** 0.7 * smooth(1, 0.9, along); // tapers toward the tail
    const m = [
      Math.max(0, 1 - r) ** 2.2, smooth(spike, spike * 0.25, r) + Math.max(0, 1 - r) ** 3,
      cloud * smooth(1, 0.6, r) * (0.75 + 0.25 * Math.sin(u * 19 + 2) * Math.sin(v * 23)), smooth(thick, 0, Math.abs(v)) * smooth(0, 0.35, along) * smooth(1, 0.93, along),
    ];
    m.forEach((q, k) => { const o = (y * S * 4 + k * S + x) * 4; px.data[o] = px.data[o + 1] = px.data[o + 2] = Math.min(1, q) * 255; px.data[o + 3] = 255; });
  }
  g.putImageData(px, 0, 0);
  return new THREE.CanvasTexture(c);
}

interface Particle {
  p: THREE.Vector3; v: THREE.Vector3; age: number; dur: number; from: number; to: number; rot: number; spin: number;
  color: THREE.Color; alpha: number; add: number; frame: number; drag: number; gravity: number;
  /** Seconds of travel a spark is stretched over; 0 for round pictures. */
  stretch: number;
}
export interface Puff { life?: number; from: number; to?: number; alpha?: number; add?: number; frame?: number; drag?: number; gravity?: number; stretch?: number }

const NONE = new THREE.Vector3(), axis = new THREE.Vector3(), at = new THREE.Vector3();
const rand = (n: number) => (Math.random() - 0.5) * 2 * n;
const colors = new Map<string, THREE.Color>();
export const color = (c: string) => { let r = colors.get(c); if (!r) colors.set(c, (r = new THREE.Color(c))); return r; };

/** Every glow, muzzle flash, spark, trail and puff of smoke, drawn together in one call. */
export class Sprites {
  readonly mesh: THREE.Mesh;
  private pos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private axis = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private shape = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); // width, rotation, picture, additive
  private tint = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private geo = new THREE.InstancedBufferGeometry();
  private list: Particle[] = [];
  private n = 0;

  constructor() {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.index = q.index;
    this.geo.setAttribute('position', q.attributes.position);
    for (const [k, a] of Object.entries({ aPos: this.pos, aAxis: this.axis, aShape: this.shape, aTint: this.tint })) this.geo.setAttribute(k, a.setUsage(THREE.DynamicDrawUsage));
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec3 aPos; attribute vec3 aAxis; attribute vec4 aShape; attribute vec4 aTint;
        varying vec2 vUv; varying vec4 vTint; varying float vAdd;
        void main() {
          vec3 c = (modelViewMatrix * vec4(aPos, 1.0)).xyz;
          vec2 q = position.xy;
          if (dot(aAxis, aAxis) > 0.0) {
            vec3 a = mat3(modelViewMatrix) * aAxis;
            c += a * q.x + normalize(cross(a, c)) * q.y * aShape.x;
          } else {
            float s = sin(aShape.y), k = cos(aShape.y);
            c.xy += mat2(k, s, -s, k) * q * aShape.x;
          }
          vUv = vec2((aShape.z + 0.5 + q.x * 0.98) * 0.25, q.y + 0.5); vTint = aTint; vAdd = aShape.w;
          gl_Position = projectionMatrix * vec4(c, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; varying vec2 vUv; varying vec4 vTint; varying float vAdd;
        void main() {
          float m = texture2D(map, vUv).r, a = m * vTint.a;
          // Glowing pictures burn white in the middle.
          gl_FragColor = vec4(mix(vTint.rgb, vec3(1.0), smoothstep(0.6, 1.0, m) * vAdd * 0.65), 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd * 0.75));
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }

  /** Draws one picture for this frame only. `along` stretches it from its middle, bright end first. */
  draw(p: THREE.Vector3, width: number, c: THREE.Color, alpha: number, frame = GLOW, add = 1, rot = 0, along = NONE) {
    if (this.n >= MAX) return;
    const i = this.n++;
    this.pos.setXYZ(i, p.x, p.y, p.z);
    this.axis.setXYZ(i, along.x, along.y, along.z);
    this.shape.setXYZW(i, width, rot, frame, add);
    this.tint.setXYZW(i, c.r, c.g, c.b, alpha);
  }
  /** A streak whose bright end is at `head`, trailing back by `length` along the unit direction. */
  streak(head: THREE.Vector3, dx: number, dy: number, dz: number, length: number, width: number, c: THREE.Color, alpha: number) {
    axis.set(dx, dy, dz).multiplyScalar(length);
    this.draw(at.copy(head).addScaledVector(axis, -0.5), width, c, alpha, STREAK, 1, 0, axis);
  }

  puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: string, o: Puff) {
    if (this.list.length > MAX - 120) return;
    this.list.push({
      p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), age: -1, dur: (o.life ?? 0.3) * (0.8 + Math.random() * 0.4), from: o.from, to: o.to ?? o.from,
      rot: Math.random() * 6.3, spin: rand(1.5), color: color(c), alpha: o.alpha ?? 1, add: o.add ?? 1, frame: o.frame ?? GLOW, drag: o.drag ?? 3, gravity: o.gravity ?? 0, stretch: o.stretch ?? 0,
    });
  }
  /** Sparks thrown out from a point, mostly toward (dx, dz). */
  sparks(x: number, y: number, z: number, c: string, n: number, speed: number, up = 4, dx = 0, dz = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3, s = speed * (0.35 + Math.random() * 0.65);
      this.puff(x, y, z, Math.cos(a) * s + dx * speed, up * (Math.random() * 1.2 - 0.15), Math.sin(a) * s + dz * speed, c, { life: up > 8 ? 0.7 : 0.34, from: 0.17, to: 0.05, frame: STREAK, drag: 2.5, gravity: 16, stretch: 0.075 });
    }
  }
  smoke(x: number, y: number, z: number, n: number, size: number, c = '#8d8a86', vx = 0, vz = 0) {
    for (let i = 0; i < n; i++) this.puff(x + rand(size * 0.25), y, z + rand(size * 0.25), vx + rand(1.1), 0.7 + Math.random(), vz + rand(1.1), c, { life: 0.75, from: size * 0.45, to: size * 1.5, alpha: 0.42, add: 0, frame: SMOKE, drag: 2.5 });
  }

  /** Flash, forward flare, sparks and smoke at the end of a barrel. (dx, dz) is the way it points. */
  muzzle(p: THREE.Vector3, dx: number, dz: number, c: string, type: ShotType) {
    const [size, sparks, smoke] = MUZZLE[type], x = p.x + dx * size * 0.2, z = p.z + dz * size * 0.2;
    this.puff(x, p.y, z, dx, 0, dz, c, { life: 0.09, from: size, to: size * 1.35, frame: STAR, drag: 0 });
    this.puff(x, p.y, z, 0, 0, 0, c, { life: 0.13, from: size * 2.1, to: size * 1.2, alpha: 0.6 });
    this.puff(p.x + dx * size * 0.9, p.y, p.z + dz * size * 0.9, dx * 9, 0, dz * 9, c, { life: 0.09, from: size * 0.55, to: size * 0.2, frame: STREAK, drag: 0, stretch: size * 0.17 });
    this.puff(p.x, 0.2, p.z, 0, 0, 0, c, { life: 0.12, from: size * 3, alpha: 0.28 }); // light thrown on the ground
    this.sparks(p.x, p.y, p.z, c, sparks, 4, 2, dx * 1.4, dz * 1.4);
    if (smoke) this.smoke(x, p.y, z, smoke, size * 0.5, '#a8a39d', dx * 2.2, dz * 2.2);
  }
  /** Spent shells thrown out to the right of a weapon. */
  shells(p: THREE.Vector3, dx: number, dz: number, n: number) {
    for (let i = 0; i < n; i++) this.puff(p.x - dx * 0.9, p.y, p.z - dz * 0.9, -dz * (2.5 + Math.random() * 2) - dx, 4 + Math.random() * 2, dx * (2.5 + Math.random() * 2) - dz, '#ffcf6b', { life: 0.6, from: 0.16, frame: STREAK, drag: 0.6, gravity: 18, stretch: 0.045, add: 0.35 });
  }
  /** Bright confirmation that one of our shots did damage. */
  hit(x: number, z: number, c: string, strong: boolean) {
    const k = strong ? 1.5 : 1;
    this.puff(x, 1.7, z, 0, 0, 0, '#ffffff', { life: 0.12, from: 1.5 * k, to: 2.3 * k, frame: STAR });
    this.puff(x, 1.7, z, 0, 0, 0, c, { life: 0.22, from: 2.6 * k, to: 1.2 * k, alpha: 0.7 });
    this.sparks(x, 1.7, z, '#fff1c9', strong ? 12 : 5, strong ? 9 : 6, 5);
  }
  /** Where a shot lands; (dx, dz) is the way it was flying, so sparks bounce back. */
  impact(x: number, y: number, z: number, dx: number, dz: number, c: string, type: ShotType) {
    const big = type === 'rocket', size = big ? 3.4 : type === 'sniper' ? 2 : 1.25;
    this.puff(x, y, z, 0, 0, 0, c, { life: 0.13, from: size * 0.7, to: size * 1.2, frame: STAR });
    this.puff(x, y, z, 0, 0, 0, c, { life: 0.2, from: size * 1.8, to: size * 0.8, alpha: 0.65 });
    this.sparks(x, y, z, c, big ? 18 : type === 'sniper' ? 12 : 6, big ? 11 : 6, big ? 8 : 5, -dx * 0.6, -dz * 0.6);
    this.smoke(x, y * 0.7, z, big ? 7 : 1, big ? 1.7 : 0.55, big ? '#57504b' : '#9a9792');
    if (big) for (let i = 0; i < 6; i++) this.puff(x + rand(0.5), y + rand(0.4), z + rand(0.5), rand(3), 1 + Math.random() * 2, rand(3), i % 2 ? '#ff7a2a' : '#ffc255', { life: 0.32, from: 1.1, to: 2.1, alpha: 0.85, frame: SMOKE, add: 0.9 });
  }

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      b.age = b.age < 0 ? 0 : b.age + dt; // always seen whole for one frame, however slow the device
      if (b.age >= b.dur) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); continue; }
      const k = b.age / b.dur, size = b.from + (b.to - b.from) * (1 - (1 - k) ** 2);
      b.v.y -= b.gravity * dt;
      b.v.multiplyScalar(Math.exp(-b.drag * dt));
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.12) { b.p.y = 0.12; b.v.y *= -0.35; }
      b.rot += b.spin * dt;
      if (b.stretch) this.draw(b.p, size, b.color, b.alpha * (1 - k * k), b.frame, b.add, 0, axis.copy(b.v).multiplyScalar(b.stretch));
      else this.draw(b.p, size, b.color, b.alpha * (1 - k) * (b.add ? 1 : Math.min(1, k * 8)), b.frame, b.add, b.rot);
    }
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    for (const a of [this.pos, this.axis, this.shape, this.tint]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
    this.n = 0;
  }
}
/** Flash size, sparks and smoke puffs of each weapon. */
const MUZZLE: Record<ShotType, [size: number, sparks: number, smoke: number]> = {
  rapid: [0.95, 2, 0], rocket: [2, 8, 4], slow: [1.25, 3, 0], spread: [1.5, 6, 1], sniper: [1.8, 7, 2], pierce: [1.2, 2, 0], leech: [0.95, 3, 0],
};
