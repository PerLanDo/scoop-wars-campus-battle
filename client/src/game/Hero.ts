import * as THREE from 'three';
import { ball, cyl, Kit } from './build';
import { LOOKS, type Look } from './looks';
import { COLLEGES } from '../../../shared/colleges';

/** Skeleton: parent and bind position. The model faces +z, so its right hand is on -x. */
const SKELETON = {
  hips: [null, 0, 0.98, 0], chest: ['hips', 0, 0.2, 0], head: ['chest', 0, 0.7, 0], eyes: ['head', 0, 0.44, 0], // order matches BONES in scripts/cut-heroes.py
  armR: ['chest', -0.39, 0.48, 0], foreR: ['armR', 0, -0.42, 0], armL: ['chest', 0.39, 0.48, 0], foreL: ['armL', 0, -0.42, 0],
  thighR: ['hips', -0.18, -0.08, 0], shinR: ['thighR', 0, -0.4, 0], thighL: ['hips', 0.18, -0.08, 0], shinL: ['thighL', 0, -0.4, 0],
  gunR: ['chest', 0, 0, 0], gunL: ['chest', 0, 0, 0], back: ['chest', 0, 0.55, -0.24],
} as const;
export type BoneName = keyof typeof SKELETON;
const NAMES = Object.keys(SKELETON) as BoneName[];
const ARM = 0.42;

function makeBones(look: Look) {
  const bones = {} as Record<BoneName, THREE.Bone>;
  for (const n of NAMES) {
    const [parent, x, y, z] = SKELETON[n], b = (bones[n] = new THREE.Bone());
    b.position.set(x, y, z);
    if (parent) bones[parent].add(b);
  }
  bones.gunR.position.set(...look.hold);
  bones.gunL.position.set(-look.hold[0], look.hold[1], look.hold[2]);
  bones.hips.updateMatrixWorld(true);
  return bones;
}

interface Rig { geo: THREE.BufferGeometry; map: THREE.Texture }
const cache = new Map<string, Promise<Rig>>();

/**
 * Loads a fighter cut from its design sheet (see scripts/cut-heroes.py) and fills the joints
 * between the painted parts. Shared by every instance.
 * Texture x below zero marks sculpted parts: -1 is shaded vertex color, -2 glows.
 */
export function rig(i: number, female: boolean) {
  const key = `${COLLEGES[i].id.toLowerCase()}-${female ? 'f' : 'm'}`;
  let r = cache.get(key);
  if (!r) {
    r = Promise.all([
      fetch(`/assets/rig-${key}.bin`).then((x) => { if (!x.ok) throw new Error(`rig-${key}: ${x.status}`); return x.arrayBuffer(); }),
      new THREE.TextureLoader().loadAsync(`/assets/rig-${key}.webp`),
    ]).then(([buf, map]) => {
      map.colorSpace = THREE.SRGBColorSpace;
      map.flipY = false;
      map.anisotropy = 4;
      return { geo: assemble(buf, LOOKS[i]), map };
    });
    r.catch(() => cache.delete(key)); // a dropped connection can be retried later
    cache.set(key, r);
  }
  return r;
}

function assemble(buf: ArrayBuffer, look: Look) {
  const [n, count] = new Uint32Array(buf, 0, 2), bones = makeBones(look), kit = new Kit();
  const xyz = new Int16Array(buf, 8, n * 3), uv = new Uint16Array(buf, 8 + n * 6, n * 2);
  const tri = new Uint16Array(buf, 8 + n * 10, count), bone = new Uint8Array(buf, 8 + n * 10 + count * 2, n);
  const on = (b: BoneName) => kit.on(NAMES.indexOf(b), bones[b].matrixWorld);
  // Joints the cut-outs leave open: waist and neck.
  on('hips').add(ball(0.3, 12), look.pants, [0, -0.05, -0.03], [0, 0, 0], [0.85, 0.75, 0.5]);
  on('chest').add(cyl(0.13, 0.17, 0.3, 10), '#b9744a', [0, 0.62, 0]);
  const more = [kit.geometry('solid'), kit.geometry('glow')], total = more.reduce((t, g) => t + (g?.attributes.position.count ?? 0), n);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), tex = new Float32Array(total * 2), col = new Float32Array(total * 3).fill(1);
  const skin = new Uint16Array(total * 4), weight = new Float32Array(total * 4), index = Array.from(tri), v = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    v.fromArray(xyz, k * 3).multiplyScalar(1 / 8000).applyMatrix4(bones[NAMES[bone[k]]].matrixWorld).toArray(pos, k * 3);
    tex[k * 2] = uv[k * 2] / 65535; tex[k * 2 + 1] = uv[k * 2 + 1] / 65535;
    skin[k * 4] = bone[k]; weight[k * 4] = 1;
  }
  // Smooth normals across the seam where the painted front meets the back.
  const a = new THREE.Vector3(), b = new THREE.Vector3(), seam = new Map<string, THREE.Vector3>(), at = (k: number) => `${bone[k]},${xyz[k * 3]},${xyz[k * 3 + 1]},${xyz[k * 3 + 2]}`;
  for (let t = 0; t < count; t += 3) {
    const [p, q, r] = [tri[t], tri[t + 1], tri[t + 2]];
    v.fromArray(pos, p * 3); a.fromArray(pos, q * 3).sub(v); b.fromArray(pos, r * 3).sub(v); a.cross(b);
    for (const k of [p, q, r]) { const id = at(k), sum = seam.get(id); if (sum) sum.add(a); else seam.set(id, a.clone()); }
  }
  for (let k = 0; k < n; k++) (v.copy(seam.get(at(k)) ?? v.set(0, 0, 0)).lengthSq() < 1e-9 ? v.set(0, 1, 0) : v.normalize()).toArray(nor, k * 3);
  let o = n;
  more.forEach((g, glow) => {
    if (!g) return;
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    skin.set(g.attributes.skinIndex.array, o * 4); weight.set(g.attributes.skinWeight.array, o * 4);
    for (let k = 0; k < c; k++) tex[(o + k) * 2] = glow ? -2 : -1;
    for (const k of g.index!.array) index.push(k + o);
    o += c;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(tex, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(skin, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  geo.setIndex(index);
  return geo;
}

/** The paintings already hold their light and shadow, so this only adds a soft top light. */
function paint(map: THREE.Texture, tint: { value: THREE.Color }) {
  const m = new THREE.MeshBasicMaterial({ map, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.tint = tint;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLit;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvLit = (uv.x < 0.0 ? 0.82 : 0.92) + (uv.x < 0.0 ? 0.36 : 0.2) * dot(normalize(transformedNormal), normalize((viewMatrix * vec4(-0.3, 0.85, 0.45, 0.0)).xyz));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;\nuniform vec3 tint;')
      .replace('#include <map_fragment>', 'vec4 painted = texture2D(map, vMapUv);\nif (vMapUv.x >= 0.0) diffuseColor *= painted;')
      .replace('#include <opaque_fragment>', 'if (vMapUv.x > -1.5) outgoingLight *= vLit;\noutgoingLight += tint;\n#include <opaque_fragment>');
  };
  return m;
}

export interface Motion {
  /** Ground velocity direction (radians, 0 = +z) and speed in units per second. */
  heading: number; speed: number;
  aim: number;
  carry?: boolean; stun?: boolean; slow?: boolean; boost?: boolean; dash?: boolean; win?: boolean;
}

const DOWN = new THREE.Vector3(0, -1, 0);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion();

/** A jointed 3D fighter. All movement is computed, so legs, aim and weapon blend freely. */
export class Hero {
  readonly group = new THREE.Group();
  private b: Record<BoneName, THREE.Bone>;
  private tint = { value: new THREE.Color(0, 0, 0) };
  private mats: THREE.Material[] = [];
  private disposed = false;
  private look: Look;
  private skeleton: THREE.Skeleton;
  private yaw = 0;
  private hipYaw = 0;
  private phase = 0;
  private run = 0; // 0 standing .. 1 full stride
  private back = 1; // -1 while running backwards
  private recoil = 0;
  private hurt = 0;
  private special = 0;
  private dash = 0;
  private carry = 0;
  private stun = 0;
  private win = 0;
  private dead = -1; // seconds since knocked out, -1 when alive
  private pop = 1;
  private t = Math.random() * 10;
  private handR = new THREE.Vector3();
  private handL = new THREE.Vector3();

  /** `seeThrough` shows a flat silhouette wherever scenery hides the fighter. */
  constructor(readonly i: number, female = false, private baseScale = 1.22, seeThrough = false) {
    this.look = LOOKS[i];
    this.b = makeBones(this.look);
    this.skeleton = new THREE.Skeleton(NAMES.map((n) => this.b[n]));
    this.group.add(this.b.hips);
    this.group.scale.setScalar(baseScale);
    this.ready = rig(i, female).then(({ geo, map }) => {
      if (this.disposed) return;
      const skin = (mat: THREE.Material, order: number) => {
        const s = new THREE.SkinnedMesh(geo, mat);
        s.frustumCulled = false;
        s.renderOrder = order;
        s.bind(this.skeleton, new THREE.Matrix4());
        this.mats.push(mat);
        this.group.add(s);
      };
      skin(paint(map, this.tint), 2);
      // after scenery, before any fighter
      if (seeThrough) skin(new THREE.MeshBasicMaterial({ color: '#ffffff', depthFunc: THREE.GreaterDepth, depthWrite: false }), 1);
    }).catch((e) => console.warn('Fighter art did not load', e));
  }
  /** Resolves once the art is on screen. */
  readonly ready: Promise<void>;

  fire() { this.recoil = 1; }
  hit() { this.hurt = 1; }
  ult() { this.special = 1; }
  die() { this.dead = 0; }
  revive() { this.dead = -1; this.pop = 0; }
  face(yaw: number) { this.yaw = yaw; }
  /** True once the knockout animation has finished. */
  get gone() { return this.dead > 1.5; }

  update(dt: number, m: Motion) {
    const { b, look } = this;
    const t = (this.t += dt);
    this.recoil = Math.max(0, this.recoil - dt * 7);
    this.hurt = Math.max(0, this.hurt - dt * 5);
    this.special = Math.max(0, this.special - dt * 1.25);
    this.pop = Math.min(1, this.pop + dt * 3.5);
    if (this.dead >= 0) this.dead += dt;
    this.dash = damp(this.dash, m.dash ? 1 : 0, m.dash ? 30 : 9, dt);
    this.carry = damp(this.carry, m.carry ? 1 : 0, 10, dt);
    this.stun = damp(this.stun, m.stun ? 1 : 0, 12, dt);
    this.win = damp(this.win, m.win ? 1 : 0, 8, dt);
    this.run = damp(this.run, Math.min(1, m.speed / 9), 14, dt);

    // Upper body follows the aim; hips turn toward the direction of travel, up to a point.
    this.yaw += wrap(m.aim - this.yaw) * (1 - Math.exp(-18 * dt));
    const rel = wrap(m.heading - this.yaw), backward = m.speed > 1.5 && Math.abs(rel) > 1.85;
    this.back = backward ? -1 : 1;
    const hipGoal = m.speed > 1.5 ? THREE.MathUtils.clamp(backward ? wrap(rel + Math.PI) : rel, -1.15, 1.15) : 0;
    this.hipYaw = damp(this.hipYaw, hipGoal, 14, dt);
    this.phase += dt * (6 + m.speed * 0.95) * this.back * (this.run > 0.04 ? 1 : 0);

    const run = this.run * (1 - this.dash), s = Math.sin(this.phase), c = Math.cos(this.phase);
    const idle = 1 - this.run, breath = Math.sin(t * 2.6);
    // Special issue: crouch, then spring up with the weapon raised.
    const sp = this.special > 0 ? 1 - this.special : 1;
    const crouch = sp < 0.25 ? Math.sin((sp / 0.25) * Math.PI) : 0;
    const raise = sp < 1 ? Math.sin(Math.min(1, Math.max(0, (sp - 0.15) / 0.85)) * Math.PI) : 0;
    const cheer = this.win * (0.5 + 0.5 * Math.sin(t * 7));

    b.hips.position.y = 0.98 + Math.abs(c) * 0.13 * run + breath * 0.012 * idle - crouch * 0.28 + raise * 0.45 - this.dash * 0.2 + cheer * 0.22 - run * 0.05;
    b.hips.rotation.set(this.dash * 0.55 * this.back + run * 0.12 * this.back, this.hipYaw + Math.sin(this.stun * t * 9) * 0.25 * this.stun, Math.sin(t * 8) * 0.12 * this.stun);
    b.chest.rotation.set(
      0.05 + run * 0.06 + crouch * 0.3 - raise * 0.25 - this.hurt * 0.45 - this.recoil * look.kick * 0.18 + this.stun * 0.25,
      -this.hipYaw + s * 0.07 * run + raise * Math.sin(sp * Math.PI * 2) * 0.3,
      breath * 0.012 * idle - this.hipYaw * 0.08,
    );
    b.head.rotation.set(-0.27 - b.chest.rotation.x * 0.6 + breath * 0.02 + this.stun * 0.35, Math.sin(t * 0.9) * 0.12 * idle * (1 - this.recoil), Math.sin(t * 6) * 0.22 * this.stun);

    // Legs
    const stride = 0.95 * run;
    const leg = (thigh: THREE.Bone, shin: THREE.Bone, sin: number, cos: number, side: number) => {
      const lift = Math.max(0, cos);
      thigh.rotation.set(-sin * stride - lift * 0.35 * run - crouch * 0.75 - this.dash * (side * 0.7) - raise * (side > 0 ? 0.7 : 0.1) - cheer * 0.35, 0, side * (0.13 * idle + 0.03 + crouch * 0.12));
      shin.rotation.x = 0.12 + lift * 1.25 * run + Math.max(0, sin) * 0.2 * run + crouch * 1.35 + this.dash * 0.75 + raise * (side > 0 ? 1.1 : 0.3) + cheer * 0.8;
    };
    leg(b.thighL, b.shinL, s, c, 1);
    leg(b.thighR, b.shinR, -s, -c, -1);

    // Weapon, then hands onto its grips
    const [hx, hy, hz] = look.hold, sway = s * 0.05 * run, up = raise * 0.5 + this.win * 0.55;
    const pull = this.recoil * this.recoil * look.kick;
    const place = (g: THREE.Bone, side: number, kick: number) => {
      g.position.set(hx * side + sway * 0.4 - side * this.win * Math.max(0, 0.62 + hx), hy + Math.abs(c) * 0.04 * run + up + breath * 0.012, hz - kick * 0.28 - up * 0.25);
      g.rotation.set(-kick * 0.35 - raise * 0.9 - this.win * 1.1 + this.stun * 0.5 + this.dash * 0.2, 0, side * raise * 0.2);
    };
    place(b.gunR, 1, pull);
    if (look.dual) place(b.gunL, -1, pull * 0.8);

    this.handR.copy(b.gunR.position);
    if (look.dual) this.handL.copy(b.gunL.position);
    else if (look.gripL) this.handL.set(...look.gripL).applyEuler(b.gunR.rotation).add(b.gunR.position);
    else this.handL.set(0.68 - run * 0.08, -0.12 + Math.abs(s) * 0.12 * run + raise * 0.9 + cheer * 1.1, 0.12 - s * 0.38 * run * this.back + raise * 0.2);
    // A carried Scoop is held overhead with the free (or front) hand.
    if (this.carry > 0.01) this.handL.lerp(v1.set(0.42, 1.28, 0.05), this.carry);
    this.reach(b.armR, b.foreR, this.handR, -1);
    this.reach(b.armL, b.foreL, this.handL, 1);

    b.back.rotation.set(0.12 + run * 0.65 + this.dash * 0.9 + breath * 0.03 + Math.abs(s) * 0.12 * run, 0, s * 0.08 * run);

    // Knockout: thrown backwards, flat on the ground, then sinks out of the way.
    let sink = 0;
    this.group.rotation.set(0, this.yaw, 0, 'YXZ');
    if (this.dead >= 0) {
      const k = Math.min(1, this.dead / 0.45), bounce = this.dead > 0.45 && this.dead < 0.75 ? Math.sin(((this.dead - 0.45) / 0.3) * Math.PI) * 0.12 : 0;
      this.group.rotation.x = -(1 - (1 - k) ** 2) * 1.5;
      sink = Math.sin(k * Math.PI) * 0.9 + bounce + k * 0.35 - Math.max(0, this.dead - 1) * 3;
      b.thighL.rotation.x -= k * 0.5; b.shinL.rotation.x += k * 0.6;
    }
    this.group.position.y = sink;
    const p = this.pop, spring = p < 1 ? 1 + Math.sin(p * Math.PI * 2.2) * (1 - p) * 0.4 : 1;
    this.group.scale.set(1, spring, 1).multiplyScalar(this.baseScale * Math.min(1, 0.2 + p * 1.6));

    const e = this.tint.value;
    if (this.hurt > 0.35) e.setRGB(0.5, 0.03, 0.02);
    else if (m.stun) e.setRGB(0.1, 0.08, 0);
    else if (m.slow) e.setRGB(0.03, 0.01, 0.18);
    else if (m.boost) e.setRGB(0.12, 0.07, 0);
    else e.setRGB(0, 0, 0);
  }

  /** Two-bone arm solver in chest space: puts the hand on `target` with the elbow low and outward. */
  private reach(upper: THREE.Bone, fore: THREE.Bone, target: THREE.Vector3, side: number) {
    const dir = v1.copy(target).sub(upper.position), d = THREE.MathUtils.clamp(dir.length(), 0.12, ARM * 1.99);
    dir.normalize();
    const along = d / 2, out = Math.sqrt(Math.max(0, ARM * ARM - along * along));
    const pole = v2.set(side * 0.8, -1, -0.45);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = v3.copy(dir).multiplyScalar(along).addScaledVector(pole, out);
    upper.quaternion.setFromUnitVectors(DOWN, pole.copy(elbow).normalize());
    const hand = dir.multiplyScalar(d).sub(elbow).normalize();
    fore.quaternion.copy(q1.copy(upper.quaternion).invert()).multiply(q1.setFromUnitVectors(DOWN, hand));
  }

  dispose() { this.disposed = true; for (const m of this.mats) m.dispose(); this.skeleton.dispose(); }
}
