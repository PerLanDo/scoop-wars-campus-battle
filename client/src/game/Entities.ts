import * as THREE from 'three';
import { COLLEGES, type ShotType } from '../../../shared/colleges';
import type { FighterSnap } from '../../../shared/protocol';
import { sprite } from './CampusScene';

const flatRing = (a: number, b: number) => new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2);
const glow = (color: string, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

const RING = flatRing(1.05, 1.3), SHADOW = new THREE.CircleGeometry(1.05, 24).rotateX(-Math.PI / 2);
const ARROW = new THREE.ShapeGeometry(new THREE.Shape([[1.5, -0.45], [2.25, 0], [1.5, 0.45], [1.68, 0]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
const SHIELD = new THREE.SphereGeometry(1.75, 24, 16);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#0b1a08', transparent: true, opacity: 0.32, depthWrite: false });
let scoopTex: THREE.Texture | undefined;
const scoopTexture = () => (scoopTex ??= sprite('scoop'));

/** Hero art aspect ratios (width / height) from the optimised files. */
const ASPECT = [528, 455, 437, 481, 459, 476, 425].map((w) => w / 640);
const HERO_H = 3.9;

export class FighterView {
  readonly group = new THREE.Group();
  readonly pos = this.group.position;
  private body: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private arrow: THREE.Mesh;
  private shield: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private scoop: THREE.Sprite;
  private flash = 0;
  private walk = 0;
  private face = 1;
  private pop = 1;

  constructor(readonly i: number, isMe: boolean, pitch: number) {
    const c = COLLEGES[i];
    // The art stands upright so it sorts correctly against walls, stretched to cancel foreshortening.
    const h = HERO_H / Math.cos(pitch);
    this.body = new THREE.Mesh(
      new THREE.PlaneGeometry(HERO_H * ASPECT[i], h).translate(0, h / 2 - 0.55, 0),
      new THREE.MeshBasicMaterial({ map: sprite(`hero-${c.id.toLowerCase()}`), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }),
    );
    this.body.position.z = 0.3;
    this.body.renderOrder = 2;
    const ring = new THREE.Mesh(RING, glow(isMe ? '#ffffff' : c.glow, 0.95));
    ring.position.y = 0.14;
    this.arrow = new THREE.Mesh(ARROW, glow(isMe ? '#ffffff' : c.glow, isMe ? 0.95 : 0.6));
    this.arrow.position.y = 0.15;
    const shadow = new THREE.Mesh(SHADOW, shadowMat);
    shadow.position.y = 0.12;
    this.shield = new THREE.Mesh(SHIELD, glow('#a5f3fc', 0.3));
    this.shield.position.y = 1.5;
    this.shield.renderOrder = 4;
    this.scoop = new THREE.Sprite(new THREE.SpriteMaterial({ map: scoopTexture(), depthTest: false, transparent: true }));
    this.scoop.scale.setScalar(1.7);
    this.scoop.renderOrder = 6;
    this.group.add(shadow, ring, this.arrow, this.body, this.shield, this.scoop);
  }

  hit() { this.flash = 1; }
  spawned() { this.pop = 0; }

  update(s: FighterSnap, x: number, z: number, ax: number, az: number, t: number, dt: number) {
    const v = dt > 0 ? Math.hypot(x - this.pos.x, z - this.pos.z) / dt : 0;
    const moving = v > 1.5;
    if (Math.abs(ax) > 0.15) this.face = ax > 0 ? 1 : -1;
    this.pos.set(x, 0, z);
    this.group.visible = s.dead <= 0;
    this.walk += dt * (moving ? 15 : 0);
    this.pop = Math.min(1, this.pop + dt * 5);

    const idle = Math.sin(t * 3 + this.i) * 0.025;
    const hop = moving ? Math.abs(Math.sin(this.walk)) * 0.28 : 0;
    const lean = moving ? Math.sin(this.walk) * 0.06 : 0;
    // CCS/CSM/CED/CHS art points right; COE/CEBA/CASS art points left.
    const art = [1, 3, 5].includes(this.i) ? -1 : 1;
    this.body.position.y = hop;
    this.body.rotation.z = lean;
    this.body.scale.set(this.face * art * (1 - idle) * this.pop, (1 + idle) * this.pop, 1);
    this.arrow.rotation.y = -Math.atan2(az, ax);

    this.flash = Math.max(0, this.flash - dt * 7);
    const m = this.body.material.color;
    if (this.flash > 0) m.setRGB(1 + this.flash * 2, 1 + this.flash * 0.6, 1 + this.flash * 0.6);
    else if (s.stun) m.set('#fff7a8');
    else if (s.slow) m.set('#a9b8ff');
    else m.set('#ffffff');

    this.shield.visible = s.shield || s.boost;
    this.shield.material.color.set(s.shield ? '#a5f3fc' : '#fde047');
    this.shield.material.opacity = 0.24 + Math.sin(t * 10) * 0.06;
    this.scoop.visible = s.carry;
    this.scoop.position.set(0, 6.1 + Math.sin(t * 5) * 0.18, 0.4);
  }

  dispose() {
    this.body.geometry.dispose();
    this.body.material.map?.dispose();
    this.body.material.dispose();
  }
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

const SHOT_GEO: Record<ShotType, THREE.BufferGeometry> = {
  rapid: new THREE.CapsuleGeometry(0.13, 1, 3, 8).rotateZ(Math.PI / 2),
  leech: new THREE.CapsuleGeometry(0.16, 0.7, 3, 8).rotateZ(Math.PI / 2),
  spread: new THREE.OctahedronGeometry(0.36).scale(1.6, 0.7, 0.7),
  sniper: new THREE.CapsuleGeometry(0.12, 2.6, 3, 8).rotateZ(Math.PI / 2),
  rocket: new THREE.ConeGeometry(0.38, 1.3, 10).rotateZ(-Math.PI / 2),
  slow: new THREE.SphereGeometry(0.45, 16, 12),
  pierce: new THREE.TorusGeometry(0.95, 0.13, 8, 20, Math.PI * 0.9).rotateZ(-Math.PI * 0.45).rotateX(-Math.PI / 2),
};
const HALO_GEO = new THREE.SphereGeometry(0.5, 12, 8);
const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

export class ShotView {
  readonly mesh = new THREE.Group();
  life: number;
  constructor(readonly owner: number, type: ShotType, x: number, z: number, readonly vx: number, readonly vz: number, life: number) {
    const color = COLLEGES[owner].glow;
    this.life = life + 0.05;
    const solid = type === 'pierce' || type === 'rocket';
    const core = new THREE.Mesh(SHOT_GEO[type], solid ? new THREE.MeshBasicMaterial({ color }) : coreMat);
    const halo = new THREE.Mesh(HALO_GEO, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }));
    halo.scale.set(type === 'sniper' ? 3.4 : type === 'slow' ? 1.5 : 1.7, 0.6, type === 'slow' ? 1.5 : 0.6);
    halo.visible = type !== 'pierce';
    this.mesh.add(core, halo);
    this.mesh.position.set(x, 1.3, z);
    this.mesh.rotation.y = -Math.atan2(vz, vx);
  }
  /** Returns false once expired. */
  update(dt: number) {
    this.mesh.position.x += this.vx * dt;
    this.mesh.position.z += this.vz * dt;
    return (this.life -= dt) > 0;
  }
}
