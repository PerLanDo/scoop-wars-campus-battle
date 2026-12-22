import * as THREE from 'three';
import { ball, cyl, Kit } from './build';
import { LOOKS, SCULPTS, sculpted, type Look, type Sculpted } from './looks';
import { loadSculpt, sculptMaterials, type SculptArt } from './sculpt';
import { asset, fighterId } from '../util';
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
const DOWN = new THREE.Vector3(0, -1, 0);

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

/** Skeleton for a sculpted fighter. Its limbs rest at the angles drawn on the sheet. */
function sculptBones(look: Look, s: Sculpted) {
  const bones = {} as Record<BoneName, THREE.Bone>, at = ([x, y, z]: readonly number[], side = 1) => new THREE.Vector3((x - s.center) * side, s.sole - y, z - s.axis).multiplyScalar(s.scale);
  const put = (n: BoneName, parent: BoneName | null, p: THREE.Vector3, rest = new THREE.Quaternion()) => {
    const b = (bones[n] = new THREE.Bone());
    if (parent) bones[parent].add(b);
    b.parent?.updateWorldMatrix(true, false);
    b.position.copy(parent ? bones[parent].worldToLocal(p.clone()) : p);
    b.quaternion.copy(parent ? bones[parent].getWorldQuaternion(new THREE.Quaternion()).invert() : new THREE.Quaternion()).multiply(rest);
  };
  const toward = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(DOWN, b.clone().sub(a).normalize());
  put('hips', null, at(s.hips)); put('chest', 'hips', at(s.chest)); put('head', 'chest', at(s.head)); put('eyes', 'head', at(s.head));
  for (const [k, side] of [['R', -1], ['L', 1]] as const) {
    const a = at(s.shoulder, side), e = at(s.elbow, side), h = at(s.hand, side), t = at(s.thigh, side), n = at(s.knee, side);
    put(`arm${k}`, 'chest', a, toward(a, e)); put(`fore${k}`, `arm${k}`, e, toward(e, h));
    n.z = t.z; // the walk cycle swings legs from straight down
    put(`thigh${k}`, 'hips', t, toward(t, n)); put(`shin${k}`, `thigh${k}`, n);
  }
  put('gunR', 'chest', new THREE.Vector3()); put('gunL', 'chest', new THREE.Vector3()); put('back', 'chest', at(s.back ?? s.chest));
  bones.gunR.position.set(...look.hold); bones.gunL.position.set(-look.hold[0], look.hold[1], look.hold[2]);
  bones.hips.updateMatrixWorld(true);
  return bones;
}
const line: (() => void)[] = [];
let loading = 0, lanes = 1;
/** Battle models load in turn, so that they do not crowd out game messages; several at once only while the connection proves fast. */
async function inTurn<T>(job: () => Promise<T>): Promise<T> {
  if (loading >= lanes) await new Promise<void>((go) => line.push(go));
  loading++;
  const t = performance.now();
  try { return await job(); } finally {
    loading--;
    lanes = performance.now() - t < 700 ? 3 : 1;
    for (let k = loading; k < lanes; k++) line.shift()?.();
  }
}
let closeUps = new AbortController();
const sculpts = new Map<string, Promise<SculptArt>>();
const sculpt = (key: string, closeUp: boolean) => {
  const id = key + closeUp;
  let r = sculpts.get(id);
  if (!r) { r = closeUp ? loadSculpt(key, true, closeUps.signal) : inTurn(() => loadSculpt(key, false)); r.catch(() => sculpts.delete(id)); sculpts.set(id, r); }
  return r;
};

let inMatch = false;
let waiting: [college: number, female: boolean][] = [];
/** Downloads the battle models ahead of time, the given ones first, so picking a fighter is instant and matches start with everyone visible. */
export function preloadFighters(first: [college: number, female: boolean][] = []) {
  inMatch = false;
  fetchFighters([...first, ...[false, true].flatMap((f) => COLLEGES.map((_, i) => [i, f] as [number, boolean]))]);
}
function fetchFighters(list: [college: number, female: boolean][]) {
  const mine = (waiting = list);
  const next = async (): Promise<void> => {
    const f = mine === waiting ? mine.shift() : undefined;
    if (!f) return;
    const key = fighterId(COLLEGES[f[0]].id, f[1]);
    await (sculpted.on ? sculpt(key, false) : rig(...f)).catch(() => {});
    return next();
  };
  void next();
}

/** A match has begun: from here on only its own fighters may use the connection, in the given order. */
export function onlyFighters(list: [college: number, female: boolean][]) {
  inMatch = true; // no detailed lobby models until it is over
  closeUps.abort();
  closeUps = new AbortController();
  fetchFighters(list);
}

interface Rig { geo: THREE.BufferGeometry; map: THREE.Texture }
const cache = new Map<string, Promise<Rig>>();

/**
 * Loads a fighter cut from its design sheet (see scripts/cut-heroes.py) and fills the joints
 * between the painted parts. Shared by every instance.
 * Texture x below zero marks sculpted parts: -1 is shaded vertex color, -2 glows.
 */
export function rig(i: number, female: boolean) {
  const key = fighterId(COLLEGES[i].id, female);
  let r = cache.get(key);
  if (!r) {
    r = Promise.all([
      fetch(asset(`rig-${key}`, 'bin')).then((x) => { if (!x.ok) throw new Error(`rig-${key}: ${x.status}`); return x.arrayBuffer(); }),
      new THREE.TextureLoader().loadAsync(asset(`rig-${key}`)),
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
  /** True when knocked out (alternative to calling die()). */
  ko?: boolean;
  /** Podium placement: 0 = 1st place, 1 = 2nd place, 2 = 3rd place. */
  rank?: number;
  /** True when standing on the lobby hero select pedestal. */
  lobby?: boolean;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
const smoothstep = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const INTRO_DUR = 1.25;
const SALUTE_DUR = 0.8;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion();

/** A jointed 3D fighter. All movement is computed, so legs, aim and weapon blend freely. */
export class Hero {
  readonly group = new THREE.Group();
  private b: Record<BoneName, THREE.Bone>;
  private tint = { value: new THREE.Color(0, 0, 0) };
  private mats: THREE.Material[] = [];
  private skins: THREE.SkinnedMesh[] = [];
  private full: SculptArt | null = null; // the detailed lobby model, once it is here
  private tipR = new THREE.Vector3(0, 0.05, 0.55);
  private tipL = new THREE.Vector3(0, 0.05, 0.55);
  /** True once there is something to see. */
  shown = false;
  private disposed = false;
  private look: Look;
  private skeleton: THREE.Skeleton;
  private collegeGlow: THREE.Color;
  private yaw = 0;
  private hipY = 0.98;
  private hipZ = 0;
  private upper = ARM;
  private lower = ARM;
  private tiltUp = 0.27;
  private wide = 0.62; // how far out a celebrating hand goes
  private hipYaw = 0;
  private phase = 0;
  private run = 0; // 0 standing .. 1 full stride
  private back = 1; // -1 while running backwards
  private recoil = 0;
  private recoilL = 0; // the left pistol of a pair kicks a moment later
  private second = 0;
  private hot = 0; // seconds the weapon stays raised after a shot
  private steady = 0; // 1 while shouldered to shoot
  private hurt = 0;
  private special = 0;
  private dash = 0;
  private carry = 0;
  private stun = 0;
  private clear = 0; // how much less a raised two-handed weapon is lifted
  private sculpted = false;
  private win = 0;
  private dead = -1; // seconds since knocked out, -1 when alive
  private pop = 1;
  private introTime = -1; // 0..INTRO_DUR while hero-pick entrance is playing
  private replayIntroOnShow = false;
  private saluteTime = -1; // 0..SALUTE_DUR while lock-in salute is playing
  private t = Math.random() * 10;
  private handR = new THREE.Vector3();
  private handL = new THREE.Vector3();

  /** `seeThrough` shows a flat silhouette wherever scenery hides the fighter. */
  constructor(readonly i: number, female = false, private baseScale = 1.22, seeThrough = false, closeUp = false) {
    const key = fighterId(COLLEGES[i].id, female), model = sculpted.on ? SCULPTS[key] : undefined;
    this.collegeGlow = new THREE.Color(COLLEGES[i].glow);
    this.look = model ? { ...LOOKS[i], hold: model.hold, ...(model.gripL ? { gripL: model.gripL } : {}) } : LOOKS[i];
    this.b = model ? sculptBones(this.look, model) : makeBones(this.look);
    this.skeleton = new THREE.Skeleton(NAMES.map((n) => this.b[n]));
    if (model) {
      for (const n of ['gunR', 'gunL'] as const) this.skeleton.boneInverses[NAMES.indexOf(n)].identity(); // weapons are modelled around their grip
      this.hipY = this.b.hips.position.y; this.hipZ = this.b.hips.position.z; this.upper = this.b.foreL.position.length(); this.lower = (Math.hypot(...[0, 1, 2].map((k) => model.hand[k] - model.elbow[k]))) * model.scale;
      this.sculpted = true; this.tiltUp = 0.16; this.wide = 0.86; this.clear = model.gripL ? 0.24 : 0;
    }
    this.group.add(this.b.hips);
    this.group.scale.setScalar(baseScale);
    const wear = ({ geo, map }: Rig & { tips?: SculptArt['tips'] }) => {
      if (this.disposed) return;
      for (const s of this.skins) this.group.remove(s);
      for (const m of this.mats) m.dispose();
      this.skins = []; this.mats = [];
      const skin = (mat: THREE.Material | THREE.Material[], order: number) => {
        const s = new THREE.SkinnedMesh(geo, mat);
        s.frustumCulled = false;
        s.renderOrder = order;
        s.bind(this.skeleton, new THREE.Matrix4());
        this.mats.push(...[mat].flat());
        this.skins.push(s);
        this.group.add(s);
      };
      skin(model ? sculptMaterials(map, this.tint) : paint(map, this.tint), 2);
      // after scenery, before any fighter
      if (seeThrough) skin(new THREE.MeshBasicMaterial({ color: '#ffffff', depthFunc: THREE.GreaterDepth, depthWrite: false }), 1);
    };
    // The light model shows first; the detailed one replaces it once it has arrived, unless another fighter was picked by then.
    this.ready = (model ? sculpt(key, false) : rig(i, female)).then((art) => {
      wear(art);
      this.shown = true;
      if (this.replayIntroOnShow) {
        this.introTime = 0;
        this.replayIntroOnShow = false;
        this.pop = 0.7;
      } else {
        this.pop = 0;
      }
      if ('tips' in art) { const { R, L } = (art as SculptArt).tips; this.tipR.set(...R); this.tipL.set(...L); }
      if (model && closeUp) setTimeout(() => {
        if (!this.disposed && !inMatch) sculpt(key, true).then((full) => { this.full = full; if (this.disposed) this.free(); else wear(full); }, () => {});
      }, 250);
    }).catch((e) => console.warn('Fighter art did not load', e));
  }
  /** Resolves once the art is on screen. */
  readonly ready: Promise<void>;

  /** `aim` turns the fighter there at once. The pose is brought up to date, so that muzzle() is right in the same frame. */
  fire(aim = this.yaw) {
    this.yaw = aim;
    this.recoil = 1; this.hot = 0.55; this.steady = Math.max(this.steady, 0.92);
    if (this.look.dual) this.second = 0.05;
    if (this.motion) this.update(0, { ...this.motion, aim });
    this.group.updateWorldMatrix(true, true);
  }
  private motion: Motion | null = null;
  /** World position of a weapon's muzzle. */
  muzzle(left: boolean, out: THREE.Vector3) {
    const l = left && !!this.look.dual;
    return (l ? this.b.gunL : this.b.gunR).localToWorld(out.copy(l ? this.tipL : this.tipR));
  }
  get dual() { return !!this.look.dual; }
  hit() { this.hurt = 1; }
  ult() { this.special = 1; }
  die() { this.dead = 0; }
  revive() { this.dead = -1; this.pop = 0; }
  face(yaw: number) { this.yaw = yaw; }
  /** Starts a 1.25s dramatic hero-pick drop-in, flourish twist, and weapon brandish entrance. */
  intro() {
    this.introTime = 0;
    this.replayIntroOnShow = !this.shown;
    this.saluteTime = -1;
    this.special = 0;
  }
  /** Starts a 0.8s Ready-Up "LOCK IN" heroic salute and weapon-hoist pose with a bright rim glow pulse. */
  salute() {
    this.saluteTime = 0;
    this.introTime = -1;
    this.replayIntroOnShow = false;
  }
  /** True once the knockout animation has finished. */
  get gone() { return this.dead > 1.5; }

  update(dt: number, m: Motion) {
    const { b, look } = this;
    this.motion = m;
    const t = (this.t += dt);
    this.recoil = Math.max(0, this.recoil - dt * 6);
    this.recoilL = Math.max(0, this.recoilL - dt * 6);
    if (this.second > 0 && (this.second -= dt) <= 0) this.recoilL = 1;
    this.hot = Math.max(0, this.hot - dt);
    this.steady = damp(this.steady, this.hot > 0 ? 1 : 0, this.hot > 0 ? 22 : 7, dt);
    this.hurt = Math.max(0, this.hurt - dt * 5);
    this.special = Math.max(0, this.special - dt * 1.25);
    this.pop = Math.min(1, this.pop + dt * 3.5);
    if (m.ko && this.dead < 0) this.dead = 0;
    if (this.dead >= 0) this.dead += dt;
    if (this.introTime >= 0) {
      this.introTime += dt;
      if (this.introTime >= INTRO_DUR) this.introTime = -1;
    }
    if (this.saluteTime >= 0) {
      this.saluteTime += dt;
      if (this.saluteTime >= SALUTE_DUR) this.saluteTime = -1;
    }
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
    const alive = this.dead < 0 ? 1 : 0;
    const idle = (1 - this.run) * alive;
    const lobby = m.lobby ? 1 : 0;
    const idleAmp = idle * (1 - this.win * 0.85) * (1 - this.stun * 0.7) * (lobby ? 1.3 : 1);

    // --- Hero-pick 1.25s entrance curves ---
    let dropY = 0, introAir = 0, introImpact = 0, introSpin = 0, introSpinEnergy = 0, introBrandish = 0, introGlow = 0;
    if (this.introTime >= 0) {
      const u = this.introTime / INTRO_DUR;
      const d = Math.min(1, u / 0.24);
      dropY = (1 - d) ** 2 * 2.35;
      introAir = 1 - d;
      const impU = THREE.MathUtils.clamp((u - 0.21) / 0.23, 0, 1);
      introImpact = Math.sin(impU * Math.PI) * (1 - impU * 0.2);
      const spU = THREE.MathUtils.clamp((u - 0.27) / 0.44, 0, 1);
      introSpin = smoothstep(0, 1, spU) * Math.PI * 2;
      introSpinEnergy = Math.sin(spU * Math.PI);
      const brU = THREE.MathUtils.clamp((u - 0.54) / 0.46, 0, 1);
      introBrandish = smoothstep(0, 0.28, brU) * (1 - smoothstep(0.62, 1, brU));
      introGlow = introImpact * 0.55 + introBrandish * 0.35;
    }

    // --- Ready-Up 0.8s LOCK IN salute curves ---
    let salDip = 0, sal = 0, salGlow = 0;
    if (this.saluteTime >= 0) {
      const su = this.saluteTime / SALUTE_DUR;
      salDip = su < 0.16 ? Math.sin((su / 0.16) * Math.PI) : 0;
      sal = smoothstep(0.06, 0.26, su) * (1 - smoothstep(0.68, 1, su));
      salGlow = Math.sin(Math.min(1, su / 0.85) * Math.PI) ** 0.75;
    }

    const cineSuppress = Math.max(introAir, introImpact, introSpinEnergy, introBrandish, sal);
    const liveIdle = idleAmp * (1 - cineSuppress * 0.85);

    // --- Continuous always-moving idle + 7 college personalities + 4.2s micro-flourish ---
    const breath = Math.sin(t * 2.75);
    const breath2 = Math.sin(t * 1.38 + 0.7);
    const shift = Math.sin(t * 1.35);
    const flCycle = (t + this.i * 0.63) % 4.2;
    const flRaw = flCycle < 1.15 ? Math.sin((flCycle / 1.15) * Math.PI) ** 2 : 0;
    const fl = flRaw * liveIdle * (1 - this.steady * 0.9) * (1 - this.special) * (1 - this.carry * 0.7);

    // Base continuous lively idle motion (breathing, hip weight-shift, shoulder counterbalance, head micro-glances)
    let idHipX = shift * 0.042 * liveIdle;
    let idHipY = (breath * 0.024 + Math.abs(shift) * 0.012) * liveIdle;
    let idHipYaw = Math.sin(t * 1.35 + 0.5) * 0.08 * liveIdle;
    let idHipRoll = shift * 0.045 * liveIdle;
    let idChestX = (breath * 0.032 + breath2 * 0.014) * liveIdle;
    let idChestY = -idHipYaw * 0.85 + Math.sin(t * 1.1 + 1.2) * 0.045 * liveIdle;
    let idChestZ = -shift * 0.055 * liveIdle + breath * 0.018 * liveIdle;
    let idHeadX = (breath * 0.035 + Math.sin(t * 1.9 + 0.4) * 0.03) * liveIdle;
    let idHeadY = (Math.sin(t * 0.92) * 0.15 + Math.sin(t * 2.15 + 1.3) * 0.055) * liveIdle * (1 - this.recoil);
    let idHeadZ = Math.sin(t * 0.72 + 0.9) * 0.065 * liveIdle;
    let idStance = 0.14; // default idle leg spread
    let idKneeBias = 0;
    let idGunX = Math.sin(t * 1.35 - 0.5) * 0.025 * liveIdle;
    let idGunY = Math.sin(t * 2.75 - 0.55) * 0.028 * liveIdle;
    let idGunZ = Math.cos(t * 1.35) * 0.015 * liveIdle;
    let idGunRotX = Math.sin(t * 2.75 - 0.7) * 0.045 * liveIdle;
    let idGunRotY = 0;
    let idGunRotZ = Math.sin(t * 1.35 - 0.4) * 0.04 * liveIdle;
    let idGunLX = 0, idGunLY = 0, idGunLRotX = 0, idGunLRotZ = 0;
    let idOffX = 0, idOffY = Math.sin(t * 2.75 - 0.4) * 0.04 * liveIdle, idOffZ = 0;

    // 7 distinct college idle personalities (indexed by COLLEGES 0..6)
    switch (this.i) {
      case 0: { // CCS: agile dual-blaster bounce & quick weapon spin check
        const bounce = Math.abs(Math.sin(t * 4.2));
        idHipY += bounce * 0.042 * liveIdle;
        idKneeBias += (1 - bounce) * 0.12 * liveIdle;
        idChestX += 0.05 * liveIdle;
        idGunY += Math.sin(t * 4.2 - 0.4) * 0.04 * liveIdle + fl * 0.09;
        idGunLY += Math.sin(t * 4.2 + 2.5) * 0.04 * liveIdle - fl * 0.04;
        idGunLX += fl * 0.07;
        // Slick quick right-blaster spin check on flourish
        const spinRamp = flCycle < 1.15 ? smoothstep(0.12, 0.88, flCycle / 1.15) : 0;
        if (liveIdle > 0.35 && this.steady < 0.15 && this.special <= 0 && this.carry < 0.1 && this.win < 0.1) {
          idGunRotX -= spinRamp * Math.PI * 2;
        }
        idGunLRotZ += fl * 0.25;
        idHeadY += Math.sin(t * 2.4) * 0.06 * liveIdle - fl * 0.22;
        idHeadZ += fl * 0.1;
        break;
      }
      case 1: { // COE: wide heavy-weapon braced stance with cannon heft & shoulder roll
        const heft = Math.sin(t * 2.1);
        idStance = 0.2;
        idHipY += (-0.035 + heft * 0.025 - fl * 0.04) * liveIdle;
        idKneeBias += (0.14 + fl * 0.1) * liveIdle;
        idChestX += (0.04 - fl * 0.14) * liveIdle;
        idChestZ += Math.sin(t * 1.05) * 0.04 * liveIdle + fl * 0.08;
        idGunY += (heft * 0.035 + fl * 0.13) * liveIdle;
        idGunRotX += (heft * 0.04 - fl * 0.24) * liveIdle;
        idHeadX -= fl * 0.1;
        break;
      }
      case 2: { // CSM: poised analytical aim-sweep & calibration inspect
        const sweep = Math.sin(t * 1.15);
        idHipY += Math.sin(t * 2.2) * 0.015 * liveIdle;
        idChestY += sweep * 0.15 * liveIdle - fl * 0.12;
        idHeadY += sweep * 0.12 * liveIdle - fl * 0.18;
        idHeadZ += (-sweep * 0.05 + fl * 0.14) * liveIdle;
        idGunX += sweep * 0.04 * liveIdle;
        idGunY += fl * 0.09;
        idGunRotY += sweep * 0.08 * liveIdle;
        idGunRotZ += fl * 0.36;
        idGunRotX -= fl * 0.15;
        break;
      }
      case 3: { // CEBA: confident chest-out power stance with coin-blaster poise & swagger
        idHipX += Math.sin(t * 1.55) * 0.03 * liveIdle - fl * 0.05;
        idChestX += (-0.08 - fl * 0.09) * liveIdle;
        idChestY += (0.12 + Math.sin(t * 1.55) * 0.06) * liveIdle;
        idHeadX += (-0.07 - fl * 0.08) * liveIdle;
        idHeadZ += Math.sin(t * 1.55) * 0.07 * liveIdle;
        idGunX -= fl * 0.06;
        idGunY += (0.04 + fl * 0.14) * liveIdle;
        idGunRotX += (-0.1 - fl * 0.35) * liveIdle;
        // Free hand rests with confident swagger sway near waist/hip
        idOffX -= 0.16 * liveIdle;
        idOffY += (0.06 + Math.sin(t * 1.55) * 0.04 + fl * 0.12) * liveIdle;
        idOffZ -= 0.08 * liveIdle;
        break;
      }
      case 4: { // CED: disciplined upright marksman stance with steady rifle sight check
        idStance = 0.12;
        idHipY += Math.sin(t * 2.3) * 0.014 * liveIdle;
        idChestX += (-0.04 + fl * 0.05) * liveIdle;
        idHeadX += (-0.04 + fl * 0.07) * liveIdle;
        idHeadY += Math.sin(t * 0.85) * 0.12 * liveIdle;
        idHeadZ += fl * 0.12;
        idGunY += (0.02 + fl * 0.14) * liveIdle;
        idGunZ += fl * 0.06;
        idGunRotX -= fl * 0.18;
        break;
      }
      case 5: { // CASS: rhythmic charismatic rock-step, hip groove & head nod
        const groove = Math.sin(t * 3.8), beat = Math.sin(t * 7.6);
        idHipX += groove * 0.055 * liveIdle;
        idHipY += Math.abs(groove) * 0.035 * liveIdle;
        idHipRoll += groove * 0.07 * liveIdle;
        idChestY += groove * 0.12 * liveIdle + fl * 0.22;
        idChestZ -= groove * 0.07 * liveIdle;
        idHeadX += (beat * 0.065 + fl * 0.1) * liveIdle;
        idHeadZ += groove * 0.09 * liveIdle;
        idGunX += groove * 0.045 * liveIdle + fl * 0.1;
        idGunY += (Math.abs(groove) * 0.03 + fl * 0.14) * liveIdle;
        idGunRotZ += (groove * 0.1 + fl * 0.28) * liveIdle;
        idGunRotX -= fl * 0.25;
        break;
      }
      case 6: { // CHS: buoyant supportive stance with gentle soothing sway & attentive head tilts
        const buoy = Math.sin(t * 2.5);
        idHipX += Math.sin(t * 1.25) * 0.04 * liveIdle;
        idHipY += (buoy * 0.03 + fl * 0.04) * liveIdle;
        idKneeBias += Math.max(0, -buoy) * 0.08 * liveIdle;
        idChestZ += Math.sin(t * 1.25 + 0.4) * 0.05 * liveIdle;
        idHeadZ += (Math.sin(t * 1.25 + 1.1) * 0.11 + fl * 0.08) * liveIdle;
        idHeadX += (Math.sin(t * 2.5) * 0.045 - fl * 0.1) * liveIdle;
        idGunY += (buoy * 0.032 + fl * 0.11) * liveIdle;
        idGunRotX -= fl * 0.22;
        break;
      }
    }

    // Special issue: crouch, then spring up with the weapon raised.
    const sp = this.special > 0 ? 1 - this.special : 1;
    const crouch = sp < 0.25 ? Math.sin((sp / 0.25) * Math.PI) : 0;
    const raise = sp < 1 ? Math.sin(Math.min(1, Math.max(0, (sp - 0.15) / 0.85)) * Math.PI) : 0;

    // --- Rank-differentiated continuous podium celebrations ---
    const rank = m.rank ?? 0;
    let winHop = 0, winPump = 0, winSway = 0, winHeadX = 0, winHeadZ = 0, winChestX = 0, winChestY = 0;
    let winGunUp = 0, winGunRotX = 0, winGunRotZ = 0, winAside = 0, winOffY = 0, winOffX = 0, winOffZ = 0, winLegLift = 0;
    if (this.win > 0.005) {
      if (rank === 0) {
        // 1st place Champion: energetic fist/weapon victory pump, buoyant rhythmic hop, proud head nod
        const hop = Math.abs(Math.sin(t * 5.2));
        const pump = 0.5 + 0.5 * Math.sin(t * 10.4);
        winHop = hop * 0.28 * this.win;
        winPump = pump * this.win;
        winSway = Math.sin(t * 2.6) * 0.06 * this.win;
        winChestX = (-0.14 - pump * 0.08) * this.win;
        winChestY = Math.sin(t * 2.6) * 0.16 * this.win;
        winHeadX = (-0.12 + Math.sin(t * 5.2) * 0.13) * this.win;
        winHeadZ = Math.sin(t * 2.6) * 0.09 * this.win;
        winGunUp = (0.52 + pump * 0.16) * this.win;
        winGunRotX = (-1.05 - pump * 0.2) * this.win;
        winGunRotZ = Math.sin(t * 5.2) * 0.16 * this.win;
        winAside = this.win;
        winOffX = 0.78;
        winOffY = 0.72 + pump * 0.36;
        winOffZ = 0.14;
        winLegLift = hop * this.win;
      } else if (rank === 1) {
        // 2nd place: rhythmic confident cheer/salute sway
        const sw = Math.sin(t * 3.4);
        const cheerBeat = 0.5 + 0.5 * Math.sin(t * 6.8);
        winHop = (0.06 + cheerBeat * 0.09) * this.win;
        winPump = cheerBeat * 0.7 * this.win;
        winSway = sw * 0.08 * this.win;
        winChestX = (-0.08 - cheerBeat * 0.05) * this.win;
        winChestY = sw * 0.2 * this.win;
        winHeadX = (-0.06 + Math.sin(t * 3.4) * 0.09) * this.win;
        winHeadZ = sw * 0.11 * this.win;
        winGunUp = (0.34 + cheerBeat * 0.12) * this.win;
        winGunRotX = (-0.72 - cheerBeat * 0.15) * this.win;
        winGunRotZ = sw * 0.14 * this.win;
        winAside = this.win * 0.88;
        winOffX = 0.72 + sw * 0.12;
        winOffY = 0.56 + cheerBeat * 0.24;
        winOffZ = 0.16;
        winLegLift = cheerBeat * 0.38 * this.win;
      } else {
        // 3rd place: cool relaxed arm-fold / swagger nod bounce
        const nod = Math.sin(t * 2.8);
        const bounce = Math.abs(Math.sin(t * 2.8));
        winHop = bounce * 0.065 * this.win;
        winSway = nod * 0.065 * this.win;
        winChestX = -0.07 * this.win;
        winChestY = (0.14 + nod * 0.1) * this.win;
        winHeadX = (-0.05 + Math.sin(t * 5.6) * 0.09) * this.win;
        winHeadZ = (0.06 + nod * 0.07) * this.win;
        winGunUp = (0.06 + bounce * 0.05) * this.win;
        winGunRotX = (-0.22 - bounce * 0.08) * this.win;
        winGunRotZ = 0.18 * this.win;
        winAside = this.win * 0.22;
        // Relaxed tucked/crossed arm posture
        winOffX = 0.22;
        winOffY = 0.08 + bounce * 0.06;
        winOffZ = 0.26;
        winLegLift = bounce * 0.18 * this.win;
      }
    }

    // Apply hips, chest, and head transforms
    b.hips.position.x = idHipX + winSway;
    b.hips.position.y = this.hipY + Math.abs(c) * 0.13 * run + idHipY - crouch * 0.28 + raise * 0.45 - this.dash * 0.2 + winHop - run * 0.05
      - introImpact * 0.34 + introSpinEnergy * 0.14 + introBrandish * 0.05 - salDip * 0.13 + sal * 0.08;
    b.hips.position.z = this.hipZ - this.recoil ** 2 * look.kick * 0.05 * (1 - run) + introImpact * 0.05;
    b.hips.rotation.set(
      this.dash * 0.55 * this.back + run * 0.12 * this.back + introAir * 0.22 + introImpact * 0.18,
      this.hipYaw + idHipYaw + Math.sin(this.stun * t * 9) * 0.25 * this.stun - introBrandish * 0.12,
      idHipRoll + winSway * 0.7 + Math.sin(t * 8) * 0.12 * this.stun,
    );

    const chestBreathScale = 1 + breath * 0.015 * liveIdle + sal * 0.028;
    b.chest.scale.set(chestBreathScale, 1 + breath * 0.01 * liveIdle + sal * 0.015, chestBreathScale);
    b.chest.rotation.set(
      0.05 + run * 0.06 + idChestX + winChestX + crouch * 0.3 - raise * 0.25 - this.hurt * 0.45 - this.recoil ** 2 * look.kick * 0.2 + this.steady * 0.07 + this.stun * 0.25
        + introImpact * 0.28 - introBrandish * 0.18 + salDip * 0.14 - sal * 0.24,
      -this.hipYaw + idChestY + winChestY + s * 0.07 * run + raise * Math.sin(sp * Math.PI * 2) * 0.3 + (this.recoil ** 2 - this.recoilL ** 2) * look.kick * 0.1
        + introSpinEnergy * 0.24 + introBrandish * 0.18,
      idChestZ - this.hipYaw * 0.08 - winSway * 0.8,
    );

    b.head.rotation.set(
      -this.tiltUp - b.chest.rotation.x * 0.6 + idHeadX + winHeadX + this.stun * 0.35 - introAir * 0.12 + introImpact * 0.15 - introBrandish * 0.16 - sal * 0.16,
      idHeadY + introBrandish * 0.08,
      idHeadZ + winHeadZ + Math.sin(t * 6) * 0.22 * this.stun + introBrandish * 0.1 - sal * 0.06,
    );

    // Legs (with weight-shift knee counterbalance, intro drop tuck/crouch, salute brace, and rank celebration)
    const stride = 0.95 * run;
    const leg = (thigh: THREE.Bone, shin: THREE.Bone, sin: number, cos: number, side: number) => {
      const lift = Math.max(0, cos);
      const weightBend = Math.max(0, side * shift) * 0.11 * liveIdle + idKneeBias;
      const introThigh = introAir * (side > 0 ? 0.68 : 0.28) + introImpact * 0.78 + introSpinEnergy * (side > 0 ? 0.24 : 0.08);
      const introShin = introAir * (side > 0 ? 1.15 : 0.55) + introImpact * 1.38 + introSpinEnergy * 0.32;
      const salKnee = salDip * 0.36;
      thigh.rotation.set(
        -sin * stride - lift * 0.35 * run - weightBend * 0.55 - crouch * 0.75 - this.dash * (side * 0.7) - raise * (side > 0 ? 0.7 : 0.1) - winLegLift * 0.36 - introThigh - salKnee * 0.7,
        0,
        side * (idStance * idle + 0.03 + crouch * 0.12 + introImpact * 0.14 + sal * 0.07),
      );
      shin.rotation.x = 0.12 + lift * 1.25 * run + Math.max(0, sin) * 0.2 * run + weightBend + crouch * 1.35 + this.dash * 0.75 + raise * (side > 0 ? 1.1 : 0.3) + winLegLift * 0.82 + introShin + salKnee * 1.1;
    };
    leg(b.thighL, b.shinL, s, c, 1);
    leg(b.thighR, b.shinR, -s, -c, -1);

    // Weapon, then hands onto its grips
    const [hx, hy, hz] = look.hold, sway = s * 0.05 * run;
    const salUp = sal * (0.46 - this.clear * 0.45);
    const introUp = introBrandish * (0.28 - this.clear * 0.3) + introSpinEnergy * 0.16;
    const up = raise * (0.5 - this.clear) + winGunUp + salUp + introUp;
    const aside = this.sculpted ? Math.max(raise, winAside, sal * 0.85, introBrandish * 0.45) : Math.max(winAside, sal * 0.7);
    const pull = this.recoil ** 2 * look.kick, ready = this.steady * (1 - aside);
    const place = (g: THREE.Bone, side: number, kick: number) => {
      const isLeft = side < 0;
      const gx = hx * side + sway * 0.4 - side * aside * Math.max(0, this.wide + hx) + side * ready * 0.05
        + (isLeft ? idGunLX : idGunX) - side * introSpinEnergy * 0.14;
      const gy = hy + ready * 0.07 + Math.abs(c) * 0.04 * run + up + (isLeft ? idGunLY + idGunY * 0.6 : idGunY) - introImpact * 0.12;
      const gz = hz + ready * 0.05 - kick * 0.34 - up * 0.22 + idGunZ + introBrandish * 0.24 + sal * 0.08;
      g.position.set(gx, gy, gz);
      g.rotation.set(
        -kick * 0.5 - raise * 0.9 + winGunRotX + this.stun * 0.5 + this.dash * 0.2
          + (isLeft ? idGunLRotX : idGunRotX) - introBrandish * 0.45 - sal * 0.92 + introImpact * 0.25,
        isLeft ? -idGunRotY : idGunRotY,
        side * (raise * 0.2 + sal * 0.18 - introBrandish * 0.16) + winGunRotZ + (isLeft ? idGunLRotZ : idGunRotZ),
      );
    };
    place(b.gunR, 1, pull);
    if (look.dual) { place(b.gunL, -1, this.recoilL ** 2 * look.kick); b.gunL.scale.setScalar(Math.max(0.001, 1 - this.carry)); } // the hand that carries a Scoop puts its pistol away

    this.handR.copy(b.gunR.position);
    if (look.dual) this.handL.copy(b.gunL.position);
    else if (look.gripL) this.handL.set(...look.gripL).applyEuler(b.gunR.rotation).add(b.gunR.position);
    else this.handL.set(
      0.68 - run * 0.08 + idOffX + introSpinEnergy * 0.18,
      -0.12 + Math.abs(s) * 0.12 * run + idOffY + raise * 0.9 + winPump * 0.95 + sal * 0.9 + introBrandish * 0.48,
      0.12 - s * 0.38 * run * this.back + idOffZ + raise * 0.2 + introBrandish * 0.18 + sal * 0.14,
    );
    // Weapon raised (special, win, salute, or intro brandish): the off hand lets go of a two-handed weapon and poses heroically clear of the face.
    if (this.sculpted && !look.dual && aside > 0.01) {
      const targetX = this.win > 0.5 ? winOffX : 0.8;
      const targetY = this.win > 0.5 ? winOffY : 0.62 + sal * 0.25 + introBrandish * 0.12;
      const targetZ = this.win > 0.5 ? winOffZ : 0.12 + sal * 0.1;
      this.handL.lerp(v1.set(targetX, targetY, targetZ), aside);
    } else if (!look.dual && !look.gripL && this.win > 0.01 && rank >= 2) {
      this.handL.lerp(v1.set(winOffX, winOffY, winOffZ), this.win * 0.85);
    }
    // A carried Scoop is held overhead with the free (or front) hand.
    if (this.carry > 0.01) this.handL.lerp(v1.set(0.42, 1.28, 0.05), this.carry);
    this.reach(b.armR, b.foreR, this.handR, -1);
    this.reach(b.armL, b.foreL, this.handL, 1);

    b.back.rotation.set(
      0.12 + run * 0.65 + this.dash * 0.9 + breath * 0.045 * liveIdle + Math.abs(s) * 0.12 * run + introAir * 0.7 + introSpinEnergy * 0.45 + sal * 0.2,
      0,
      s * 0.08 * run + shift * 0.08 * liveIdle + introSpinEnergy * 0.35,
    );

    // Knockout: punchy recoil snap + airborne tumble + ground bounce settle, then sinks out of the way.
    let sink = dropY;
    this.group.rotation.set(0, this.yaw + introSpin, 0, 'YXZ');
    let koFlash = 0;
    if (this.dead >= 0) {
      const d = this.dead;
      const snap = d < 0.16 ? Math.sin((d / 0.16) * Math.PI) : 0;
      const k = Math.min(1, d / 0.48);
      const bounce1 = d > 0.48 && d < 0.72 ? Math.sin(((d - 0.48) / 0.24) * Math.PI) * 0.24 : 0;
      const bounce2 = d > 0.72 && d < 0.88 ? Math.sin(((d - 0.72) / 0.16) * Math.PI) * 0.07 : 0;
      const dir = this.i % 2 ? 1 : -1;
      this.group.rotation.x = -(1 - (1 - k) ** 2.35) * 1.56 - snap * 0.18;
      this.group.rotation.z = (Math.sin(k * Math.PI * 0.85) * 0.42 + bounce1 * 0.45) * dir;
      this.group.rotation.y += k * 0.38 * dir;
      b.chest.rotation.x -= snap * 0.55;
      b.head.rotation.x -= snap * 0.45;
      b.thighL.rotation.x -= k * 0.65 + snap * 0.35;
      b.shinL.rotation.x += k * 0.75;
      b.thighR.rotation.x -= k * 0.35;
      b.shinR.rotation.x += k * 0.5;
      sink = Math.sin(k * Math.PI) * 1.12 + bounce1 + bounce2 + k * 0.35 - Math.max(0, d - 1.05) * 3;
      koFlash = snap;
    }
    this.group.position.y = sink;

    const p = this.pop, spring = p < 1 ? 1 + Math.sin(p * Math.PI * 2.2) * (1 - p) * 0.4 : 1;
    const squashY = 1 - introImpact * 0.1 + sal * 0.035;
    const squashXZ = 1 + introImpact * 0.06 - sal * 0.015;
    this.group.scale.set(squashXZ, spring * squashY, squashXZ).multiplyScalar(this.baseScale * Math.min(1, 0.2 + p * 1.6));

    const e = this.tint.value;
    if (this.hurt > 0.35 || koFlash > 0.25) e.setRGB(0.55, 0.06 + koFlash * 0.18, 0.04 + koFlash * 0.12);
    else if (salGlow > 0.01) e.setRGB(
      (0.42 + this.collegeGlow.r * 0.18) * salGlow,
      (0.32 + this.collegeGlow.g * 0.18) * salGlow,
      (0.10 + this.collegeGlow.b * 0.18) * salGlow,
    );
    else if (introGlow > 0.01) e.setRGB(
      this.collegeGlow.r * 0.36 * introGlow,
      this.collegeGlow.g * 0.36 * introGlow,
      this.collegeGlow.b * 0.36 * introGlow,
    );
    else if (m.stun) e.setRGB(0.1, 0.08, 0);
    else if (m.slow) e.setRGB(0.03, 0.01, 0.18);
    else if (m.boost) e.setRGB(0.12, 0.07, 0);
    else e.setRGB(0, 0, 0);
  }

  /** Two-bone arm solver in chest space: puts the hand on `target` with the elbow low and outward. */
  private reach(upper: THREE.Bone, fore: THREE.Bone, target: THREE.Vector3, side: number) {
    const dir = v1.copy(target).sub(upper.position), d = THREE.MathUtils.clamp(dir.length(), 0.12, (this.upper + this.lower) * 0.995);
    dir.normalize();
    const along = (d * d + this.upper ** 2 - this.lower ** 2) / (2 * d), out = Math.sqrt(Math.max(0, this.upper ** 2 - along * along));
    const pole = v2.set(side * 0.8, -1, -0.45);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = v3.copy(dir).multiplyScalar(along).addScaledVector(pole, out);
    upper.quaternion.setFromUnitVectors(DOWN, pole.copy(elbow).normalize());
    const hand = dir.multiplyScalar(d).sub(elbow).normalize();
    fore.quaternion.copy(q1.copy(upper.quaternion).invert()).multiply(q1.setFromUnitVectors(DOWN, hand));
  }

  /** Detailed art is about 45 MB of graphics memory each, too much for a phone to hold for every fighter looked at. */
  private free() { this.full?.map.dispose(); this.full?.geo.dispose(); }
  dispose() { this.disposed = true; for (const m of this.mats) m.dispose(); this.skeleton.dispose(); this.free(); }
}
