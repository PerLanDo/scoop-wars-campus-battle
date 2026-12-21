import * as THREE from 'three';
import { COLLEGES, type ShotType } from '../../../shared/colleges';
import type { FighterSnap } from '../../../shared/protocol';
import { ball, box, cyl, hoop, Kit, slab, starShape } from './build';
import { sprite } from './CampusScene';
import type { Effects } from './Effects';
import { Hero } from './Hero';

const flatRing = (a: number, b: number) => new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2);
const glow = (color: string, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

const RING = flatRing(1.05, 1.3), SHADOW = new THREE.CircleGeometry(1.05, 24).rotateX(-Math.PI / 2);
const ARROW = new THREE.ShapeGeometry(new THREE.Shape([[1.5, -0.45], [2.25, 0], [1.5, 0.45], [1.68, 0]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
const SHIELD = new THREE.SphereGeometry(1.75, 24, 16);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#0b1a08', transparent: true, opacity: 0.32, depthWrite: false });
let scoopTex: THREE.Texture | undefined;
const scoopTexture = () => (scoopTex ??= sprite('scoop'));

const CHEVRON = new THREE.ShapeGeometry(new THREE.Shape([[-0.35, -0.7], [0.35, 0], [-0.35, 0.7], [0.1, 0.7], [0.8, 0], [0.1, -0.7]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);

export class FighterView {
  readonly group = new THREE.Group();
  readonly pos = this.group.position;
  readonly hero: Hero;
  private marks = new THREE.Group();
  private arrow: THREE.Mesh;
  private shield: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private scoop: THREE.Sprite;
  private guide: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private vx = 0;
  private vz = 0;
  private wasDead = false;

  constructor(readonly i: number, readonly isMe: boolean, female: boolean) {
    const c = COLLEGES[i];
    this.hero = new Hero(i, female, 1.22, isMe);
    const ring = new THREE.Mesh(RING, glow(isMe ? '#ffffff' : c.glow, 0.95));
    ring.position.y = 0.14;
    this.arrow = new THREE.Mesh(ARROW, glow(isMe ? '#ffffff' : c.glow, isMe ? 0.95 : 0.6));
    this.arrow.position.y = 0.15;
    const shadow = new THREE.Mesh(SHADOW, shadowMat);
    shadow.position.y = 0.12;
    this.marks.add(shadow, ring, this.arrow);
    this.shield = new THREE.Mesh(SHIELD, glow('#a5f3fc', 0.3));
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

    this.shield.visible = !dead && (s.shield || s.boost);
    this.shield.material.color.set(s.shield ? '#a5f3fc' : '#fde047');
    this.shield.material.opacity = 0.24 + Math.sin(t * 10) * 0.06;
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

type Built = { solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null };
/** Projectiles fly along +x. Each college fires something recognisably its own. */
const SHOT_KIT: Record<ShotType, (k: Kit, c: string) => void> = {
  rapid: (k, c) => k.glow(new THREE.CapsuleGeometry(0.12, 1.1, 3, 8).rotateZ(Math.PI / 2), '#ffffff').glow(slab([[-1.1, 0], [-0.4, 0.3], [0.7, 0.16], [1, 0], [0.7, -0.16], [-0.4, -0.3]], 0.05), c, [-0.2, 0, 0], [Math.PI / 2, 0, 0]),
  rocket: (k) => k.add(cyl(0.26, 0.3, 0.7, 10), '#b01224', [-0.3, 0, 0], [0, 0, -Math.PI / 2]).add(cyl(0.33, 0.33, 0.14, 10), '#d9a441', [0.05, 0, 0], [0, 0, -Math.PI / 2])
    .glow(new THREE.ConeGeometry(0.3, 0.8, 6), '#ffb066', [0.5, 0, 0], [0, 0, -Math.PI / 2]).glow(new THREE.ConeGeometry(0.26, 1.1, 7), '#ff5a1f', [-1.1, 0, 0], [0, 0, Math.PI / 2]).glow(new THREE.ConeGeometry(0.14, 0.7, 6), '#ffe08a', [-0.95, 0.16, 0], [0, 0, Math.PI / 2]),
  slow: (k, c) => k.glow(ball(0.3, 12), '#ffffff').glow(hoop(0.55, 0.06), c, [0, 0, 0], [1.2, 0, 0]).glow(hoop(0.55, 0.06), '#e6c8ff', [0, 0, 0], [0.4, 1, 0]),
  spread: (k) => k.glow(cyl(0.36, 0.36, 0.12, 16), '#ffc928', [0, 0, 0], [0.5, 0, 0]).glow(cyl(0.22, 0.22, 0.16, 12), '#fff3b8', [0, 0, 0], [0.5, 0, 0]),
  sniper: (k, c) => k.glow(new THREE.CapsuleGeometry(0.09, 3, 3, 8).rotateZ(Math.PI / 2), '#ffffff', [-1, 0, 0]).glow(slab(starShape(4, 0.75, 0.16), 0.06), c, [0.6, 0, 0], [-Math.PI / 2, 0, 0]),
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
const HALO_GEO = new THREE.SphereGeometry(0.5, 12, 8);
const halos = COLLEGES.map((c) => glow(c.glow, 0.45));

export class ShotView {
  readonly mesh = new THREE.Group();
  private model = new THREE.Group();
  private age = 0;
  life: number;
  constructor(readonly owner: number, readonly type: ShotType, x: number, z: number, readonly vx: number, readonly vz: number, life: number) {
    this.life = life + 0.05;
    const g = shotGeo(owner, type);
    if (g.solid) this.model.add(new THREE.Mesh(g.solid, shotLit));
    if (g.glow) this.model.add(new THREE.Mesh(g.glow, shotGlow));
    this.mesh.add(this.model);
    if (type !== 'pierce') {
      const halo = new THREE.Mesh(HALO_GEO, halos[owner]);
      halo.scale.set(type === 'sniper' ? 4 : 2, 0.7, type === 'slow' ? 2 : 0.9);
      this.mesh.add(halo);
    }
    this.mesh.position.set(x, 1.5, z);
    this.mesh.rotation.y = -Math.atan2(vz, vx);
  }
  /** Returns false once expired. */
  update(dt: number, fx: Effects) {
    this.age += dt;
    const p = this.mesh.position;
    p.x += this.vx * dt;
    p.z += this.vz * dt;
    if (this.type === 'slow') this.model.rotation.set(this.age * 6, this.age * 4, 0);
    else if (this.type === 'spread') this.model.rotation.y = this.age * 16;
    else if (this.type === 'pierce') this.model.scale.setScalar(0.7 + Math.min(1, this.age * 2.4) * 0.5);
    else this.model.rotation.x = this.age * 12;
    if (this.type === 'rocket' && Math.random() < dt * 40) fx.burst(p.x, p.z, Math.random() < 0.5 ? '#ff8a3a' : '#6b6460', 1, 1);
    return (this.life -= dt) > 0;
  }
}
