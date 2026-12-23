import * as THREE from 'three';
import { COLLEGES, type ShotType } from '../../../shared/colleges';
import { POWERS, type PowerKind } from '../../../shared/powers';
import type { FighterSnap } from '../../../shared/protocol';
import { ball, box, cyl, hoop, Kit } from './build';
import { sprite } from './CampusScene';
import { softShadow, SUN } from './Surfaces';
import type { Effects } from './Effects';
import { color } from './Sprites';
import { Hero } from './Hero';

const flatRing = (a: number, b: number) => new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2);
const glow = (color: string, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

const RING = flatRing(1.08, 1.22), BUFF_RING = flatRing(1.26, 1.52), SHADOW = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const ARROW = new THREE.ShapeGeometry(new THREE.Shape([[1.5, -0.45], [2.25, 0], [1.5, 0.45], [1.68, 0]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
const SHIELD = new THREE.SphereGeometry(1.75, 24, 16);
const shadowMat = softShadow(0.62);
let scoopTex: THREE.Texture | undefined;
const scoopTexture = () => (scoopTex ??= sprite('scoop'));

const CHEVRON = new THREE.ShapeGeometry(new THREE.Shape([[-0.35, -0.7], [0.35, 0], [-0.35, 0.7], [0.1, 0.7], [0.8, 0], [0.1, -0.7]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);

const POWER_CRYSTAL = new THREE.OctahedronGeometry(0.68, 0);
const POWER_CORE = new THREE.OctahedronGeometry(0.38, 0);
const POWER_RING_A = new THREE.TorusGeometry(0.95, 0.055, 8, 28);
const POWER_RING_B = new THREE.TorusGeometry(1.16, 0.04, 8, 28);
const POWER_BEACON = flatRing(0.85, 1.32);
const POWER_PILLAR = new THREE.CylinderGeometry(0.45, 0.72, 4.2, 14, 1, true).translate(0, 2.1, 0);

export class FighterView {
  readonly group = new THREE.Group();
  readonly pos = this.group.position;
  readonly hero: Hero;
  /** When this fighter last fired, and how many shots of that volley have been drawn. */
  shotAt = 0;
  volley = 0;
  private marks = new THREE.Group();
  private arrow: THREE.Mesh;
  private buffRing: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private shield: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private scoop: THREE.Sprite;
  private guide: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private vx = 0;
  private vz = 0;
  private wasDead = false;
  get down() { return this.wasDead; }

  constructor(readonly i: number, readonly isMe: boolean, female: boolean) {
    const c = COLLEGES[i];
    this.hero = new Hero(i, female, 1.22, isMe);
    const ring = new THREE.Mesh(RING, glow(isMe ? '#ffffff' : c.glow, 0.95));
    ring.position.y = 0.14;
    this.buffRing = new THREE.Mesh(BUFF_RING, glow('#fde047', 0.72));
    this.buffRing.position.y = 0.16;
    this.buffRing.visible = false;
    this.arrow = new THREE.Mesh(ARROW, glow(isMe ? '#ffffff' : c.glow, isMe ? 0.95 : 0.6));
    this.arrow.position.y = 0.15;
    const shadow = new THREE.Mesh(SHADOW, shadowMat);
    // A dark patch under the feet, and a longer one leaning away from the sun.
    shadow.position.y = 0.12; shadow.scale.set(2.1, 1, 1.9);
    const cast = new THREE.Mesh(SHADOW, shadowMat);
    cast.position.set(-SUN.x * 1.1, 0.11, -SUN.z * 1.1); cast.scale.set(3.3, 1, 1.5); cast.rotation.y = -Math.atan2(SUN.z, SUN.x);
    this.marks.add(cast, shadow, ring, this.buffRing, this.arrow);
    this.shield = new THREE.Mesh(SHIELD, glow('#38bdf8', 0.3));
    this.shield.position.y = 1.7;
    this.shield.scale.setScalar(1.2);
    this.shield.renderOrder = 4;
    this.scoop = new THREE.Sprite(new THREE.SpriteMaterial({ map: scoopTexture(), depthTest: false, transparent: true }));
    this.scoop.scale.setScalar(1.7);
    this.scoop.renderOrder = 6;
    if (isMe) for (let k = 0; k < 3; k++) {
      const g = new THREE.Mesh(CHEVRON, glow('#ffd54a'));
      this.guide.push(g);
      this.group.add(g);
    }
    this.group.add(this.marks, this.hero.group, this.shield, this.scoop);
  }

  /** Chevrons on the ground from our fighter toward a goal; `strong` while carrying a Scoop. */
  pointTo(goal: { x: number; z: number } | null, strong: boolean, t: number) {
    const dx = goal ? goal.x - this.pos.x : 0, dz = goal ? goal.z - this.pos.z : 0, d = Math.hypot(dx, dz);
    this.guide.forEach((g, k) => {
      g.visible = !!goal && d > 7 && (strong || k === 0);
      const r = 3 + k * 1.15 + ((t * 1.6) % 1) * 0.5;
      g.position.set((dx / d) * r, 0.2, (dz / d) * r);
      g.rotation.y = -Math.atan2(dz, dx);
      g.material.opacity = strong ? 0.45 + 0.55 * Math.max(0, Math.sin(t * 7 - k * 1.2)) : 0.55;
    });
  }

  update(s: FighterSnap, x: number, z: number, ax: number, az: number, t: number, dt: number, win = false) {
    const dead = s.dead > 0;
    if (dead !== this.wasDead) {
      this.wasDead = dead;
      if (dead) this.hero.die(); else this.hero.revive();
    }
    const dx = x - this.pos.x, dz = z - this.pos.z, jump = Math.hypot(dx, dz) > 5;
    const k = 1 - Math.exp(-25 * dt);
    if (dt > 0) {
      this.vx += ((jump || dead ? 0 : dx / dt) - this.vx) * k;
      this.vz += ((jump || dead ? 0 : dz / dt) - this.vz) * k;
    }
    this.pos.set(x, 0, z);
    const speed = Math.hypot(this.vx, this.vz);
    this.hero.update(dt, {
      heading: Math.atan2(this.vx, this.vz), speed, aim: win ? 0 : Math.atan2(ax, az), dash: speed > 17,
      carry: s.carry, stun: s.stun, slow: s.slow, boost: s.boost, win,
    });
    this.hero.group.visible = !this.hero.gone;
    this.marks.visible = !dead;
    this.arrow.rotation.y = -Math.atan2(az, ax);

    this.shield.visible = !dead && (s.shield || s.armor || s.boost);
    this.shield.material.color.set(s.shield ? '#38bdf8' : s.armor ? '#a78bfa' : '#fde047');
    this.shield.material.opacity = 0.24 + Math.sin(t * 10) * 0.06;

    this.buffRing.visible = !dead && (s.power || s.rapid || s.haste || s.armor || s.boost);
    if (this.buffRing.visible) {
      const buffColor = s.power ? '#fb7185' : s.rapid ? '#fde047' : s.haste ? '#34d399' : s.armor ? '#a78bfa' : '#fde047';
      const bp = 0.5 + 0.5 * Math.sin(t * 8 + this.i);
      this.buffRing.material.color.set(buffColor);
      this.buffRing.scale.setScalar(0.96 + bp * 0.12);
      this.buffRing.material.opacity = 0.48 + bp * 0.36;
    }

    this.scoop.visible = s.carry && !dead;
    this.scoop.position.set(0, 4.75 + Math.sin(t * 5) * 0.12, 0);
  }

  dispose() { this.hero.dispose(); }
}

export class ScoopView {
  readonly group = new THREE.Group();
  private icon: THREE.Sprite;
  private halo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  constructor(readonly id: number, x: number, z: number) {
    this.icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: scoopTexture(), transparent: true }));
    this.icon.scale.setScalar(2.4);
    this.halo = new THREE.Mesh(flatRing(0.7, 1.15), glow('#ffd54a', 0.8));
    this.halo.position.y = 0.16;
    this.group.position.set(x, 0, z);
    this.group.add(this.halo, this.icon);
  }
  update(t: number, x: number, z: number, dt: number) {
    const p = this.group.position, k = Math.min(1, dt * 10);
    p.x += (x - p.x) * k; p.z += (z - p.z) * k;
    this.icon.position.y = 1.5 + Math.sin(t * 3 + this.id) * 0.25;
    this.halo.scale.setScalar(1 + Math.sin(t * 4 + this.id) * 0.16);
  }
}

export class PowerView {
  readonly group = new THREE.Group();
  private orb = new THREE.Group();
  private crystal: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshLambertMaterial>;
  private core: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshBasicMaterial>;
  private ringA: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private ringB: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private beacon: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private pillar: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;

  constructor(readonly id: number, readonly kind: PowerKind, x: number, z: number) {
    const def = POWERS[kind];
    this.crystal = new THREE.Mesh(
      POWER_CRYSTAL,
      new THREE.MeshLambertMaterial({
        color: def.color,
        emissive: def.glow,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.86,
      }),
    );
    this.core = new THREE.Mesh(
      POWER_CORE,
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    );
    this.ringA = new THREE.Mesh(POWER_RING_A, glow(def.glow, 0.92));
    this.ringB = new THREE.Mesh(POWER_RING_B, glow(def.color, 0.78));
    this.orb.position.y = 1.65;
    this.orb.add(this.crystal, this.core, this.ringA, this.ringB);

    this.beacon = new THREE.Mesh(POWER_BEACON, glow(def.glow, 0.82));
    this.beacon.position.y = 0.17;

    this.pillar = new THREE.Mesh(
      POWER_PILLAR,
      new THREE.MeshBasicMaterial({
        color: def.glow,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.pillar.position.y = 0.1;
    this.pillar.renderOrder = 3;

    this.group.position.set(x, 0, z);
    this.group.add(this.beacon, this.pillar, this.orb);
  }

  update(t: number, x: number, z: number, dt: number): void {
    const p = this.group.position, k = Math.min(1, dt * 10);
    p.x += (x - p.x) * k;
    p.z += (z - p.z) * k;

    const phase = t * 3.2 + this.id * 1.7;
    this.orb.position.y = 1.65 + Math.sin(phase) * 0.28;

    this.crystal.rotation.y = t * 2.1 + this.id;
    this.crystal.rotation.x = Math.sin(t * 1.4 + this.id) * 0.28;
    this.core.rotation.y = -t * 3.4 - this.id;
    this.core.rotation.z = t * 2.2;

    this.ringA.rotation.set(Math.PI * 0.34 + Math.sin(t * 1.8 + this.id) * 0.18, t * 2.4 + this.id, Math.PI * 0.15);
    this.ringB.rotation.set(-Math.PI * 0.32 + Math.cos(t * 1.5 + this.id) * 0.18, -t * 2.9 - this.id, -Math.PI * 0.2);

    const pulse = 0.5 + 0.5 * Math.sin(t * 4.5 + this.id);
    this.beacon.scale.setScalar(0.92 + pulse * 0.24);
    this.beacon.material.opacity = 0.58 + pulse * 0.32;
    this.pillar.material.opacity = 0.13 + pulse * 0.09;
  }

  dispose(): void {
    this.crystal.material.dispose();
    this.core.material.dispose();
    this.ringA.material.dispose();
    this.ringB.material.dispose();
    this.beacon.material.dispose();
    this.pillar.material.dispose();
  }
}

type Built = { solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null };
/** Projectiles fly along +x. Each college fires something recognisably its own. */
const SHOT_KIT: Record<ShotType, (k: Kit, c: string) => void> = {
  rapid: () => {}, // pure light, drawn by STREAKS
  rocket: (k) => k.add(cyl(0.26, 0.3, 0.7, 10), '#b01224', [-0.3, 0, 0], [0, 0, -Math.PI / 2]).add(cyl(0.33, 0.33, 0.14, 10), '#d9a441', [0.05, 0, 0], [0, 0, -Math.PI / 2])
    .add(new THREE.ConeGeometry(0.26, 0.7, 10), '#e8c98a', [0.45, 0, 0], [0, 0, -Math.PI / 2]).add(box(0.34, 0.03, 0.8), '#7d0d18', [-0.5, 0, 0]).add(box(0.34, 0.8, 0.03), '#7d0d18', [-0.5, 0, 0]),
  slow: (k, c) => k.glow(ball(0.24, 12), '#f3e4ff').glow(hoop(0.5, 0.035, Math.PI * 1.6), c, [0, 0, 0], [1.2, 0, 0]).glow(hoop(0.5, 0.035, Math.PI * 1.6), '#e6c8ff', [0, 0, 0], [0.4, 1, 0]),
  spread: (k) => k.glow(cyl(0.36, 0.36, 0.12, 16), '#ffc928', [0, 0, 0], [0.5, 0, 0]).glow(cyl(0.22, 0.22, 0.16, 12), '#fff3b8', [0, 0, 0], [0.5, 0, 0]),
  sniper: () => {},
  pierce: (k, c) => { for (let i = 0; i < 3; i++) k.glow(new THREE.TorusGeometry(0.55 + i * 0.3, 0.1 - i * 0.015, 6, 16, Math.PI * 0.8).rotateZ(-Math.PI * 0.4).rotateX(-Math.PI / 2), i === 1 ? '#d6ffe4' : c, [i * 0.22 - 0.5, 0, 0]); },
  leech: (k, c) => k.glow(cyl(0.13, 0.13, 0.7, 8), c, [0, 0, 0], [0, 0, Math.PI / 2]).add(cyl(0.17, 0.17, 0.12, 8), '#ffffff', [-0.35, 0, 0], [0, 0, Math.PI / 2]).add(new THREE.ConeGeometry(0.06, 0.5, 6), '#e8f2fa', [0.6, 0, 0], [0, 0, -Math.PI / 2])
    .glow(box(0.08, 0.05, 0.42), '#ffffff', [-0.55, 0, 0]),
};
const built = new Map<number, Built>();
const shotGeo = (owner: number, type: ShotType) => {
  let b = built.get(owner);
  if (!b) {
    const k = new Kit();
    SHOT_KIT[type](k, COLLEGES[owner].glow);
    built.set(owner, (b = { solid: k.geometry('solid'), glow: k.geometry('glow') }));
  }
  return b;
};
const shotLit = new THREE.MeshLambertMaterial({ vertexColors: true }), shotGlow = new THREE.MeshBasicMaterial({ vertexColors: true });
const SHOT_Y = 1.5, PUFF_EVERY = 0.035;
/** Light around a shot: [glow size, tail length, tail width], drawn every frame. */
const STREAKS: Record<ShotType, [glow: number, tail: number, width: number]> = {
  rapid: [0.95, 2.6, 0.46], rocket: [1.7, 1.9, 0.75], slow: [1.9, 1.5, 0.7], spread: [1, 1.6, 0.42], sniper: [1.5, 6.5, 0.5], pierce: [1.3, 0, 0], leech: [0.95, 2, 0.36],
};
const end = new THREE.Vector3(), dir = new THREE.Vector3();
const WHITE = new THREE.Color('#ffffff'), FIRE = new THREE.Color('#ff8a2a');

export class ShotView {
  readonly mesh = new THREE.Group();
  private model = new THREE.Group();
  private age = 0;
  private puffed = 0;
  /** From the simulated path to the barrel; fades out so shots visibly leave the weapon. */
  private lag = new THREE.Vector3();
  x: number;
  z: number;
  /** Rivals this shot has already been shown hitting. */
  readonly hits = new Set<number>();
  private color: THREE.Color;
  readonly dx: number;
  readonly dz: number;
  life: number;
  constructor(readonly owner: number, readonly type: ShotType, x: number, z: number, readonly vx: number, readonly vz: number, life: number, muzzle?: THREE.Vector3) {
    this.life = life + 0.05;
    this.x = x; this.z = z;
    const v = Math.hypot(vx, vz) || 1;
    this.dx = vx / v; this.dz = vz / v;
    this.color = color(COLLEGES[owner].glow);
    const g = shotGeo(owner, type);
    if (g.solid) this.model.add(new THREE.Mesh(g.solid, shotLit));
    if (g.glow) this.model.add(new THREE.Mesh(g.glow, shotGlow));
    this.mesh.add(this.model);
    if (muzzle && Math.hypot(muzzle.x - x, muzzle.z - z) < 5) this.lag.set(muzzle.x - x, muzzle.y - SHOT_Y, muzzle.z - z);
    this.mesh.position.set(x, SHOT_Y, z).add(this.lag);
    this.mesh.rotation.y = -Math.atan2(vz, vx);
  }
  /** Returns false once expired. */
  update(dt: number, fx: Effects) {
    this.age += dt;
    const p = this.mesh.position, s = fx.sprites, { dx, dz, color: c } = this, t = this.age;
    this.x += this.vx * dt; this.z += this.vz * dt;
    p.set(this.x, SHOT_Y, this.z).addScaledVector(this.lag, Math.exp(-t * 11));
    if (this.type === 'slow') this.model.rotation.set(t * 6, t * 4, 0);
    else if (this.type === 'spread') this.model.rotation.y = t * 16;
    else if (this.type === 'pierce') this.model.scale.setScalar(0.7 + Math.min(1, t * 2.4) * 0.5);
    else this.model.rotation.x = t * 12;

    const [glow, tail, width] = STREAKS[this.type], fade = Math.min(1, this.life * 9), flicker = 0.9 + Math.sin(t * 70 + this.owner) * 0.1;
    const long = Math.min(tail, t * Math.hypot(this.vx, this.vz) + 0.5);
    const tip = this.type === 'rocket' ? end.copy(p).addScaledVector(dir.set(dx, 0, dz), -0.75) : p; // a rocket burns behind its body
    s.draw(tip, glow * flicker, c, 0.6 * fade);
    if (tail) {
      s.streak(tip, dx, 0, dz, long, width * 1.9, c, 0.6 * fade);
      s.streak(tip, dx, 0, dz, long * 0.8, width * 0.8, this.type === 'rocket' ? FIRE : c, fade);
      if (this.type === 'rapid' || this.type === 'sniper') s.streak(p, dx, 0, dz, long * 0.5, width * 0.27, WHITE, 0.85 * fade);
    }
    // Bits left hanging in the air behind the shot.
    if ((this.puffed += dt) > PUFF_EVERY) {
      this.puffed = 0;
      const x = p.x - dx * 0.7, z = p.z - dz * 0.7;
      if (this.type === 'rocket') {
        s.smoke(x, p.y, z, 1, 0.7, '#7b746e');
        s.puff(x, p.y, z, -dx * 3, 0, -dz * 3, '#ff7a2a', { life: 0.2, from: 0.75, to: 0.25, alpha: 0.9 });
      } else if (this.type === 'sniper') s.puff(x, p.y, z, 0, 0, 0, COLLEGES[this.owner].glow, { life: 0.3, from: 0.55, to: 0.15, alpha: 0.55 });
      else if (this.type === 'slow' || this.type === 'leech') s.puff(x, p.y, z, (Math.random() - 0.5) * 2, Math.random(), (Math.random() - 0.5) * 2, COLLEGES[this.owner].glow, { life: 0.35, from: 0.4, to: 0.08, alpha: 0.7 });
      else if (this.type === 'spread') s.puff(x, p.y, z, 0, 0.5, 0, '#ffe27a', { life: 0.22, from: 0.3, to: 0.05 });
    }
    return (this.life -= dt) > 0;
  }
}
