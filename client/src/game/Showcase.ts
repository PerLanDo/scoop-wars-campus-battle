import * as THREE from 'three';
import { COLLEGES } from '../../../shared/colleges';
import { sfx } from '../audio';
import { stage, toStage } from '../stage';
import { asset } from '../util';
import { Kit, ball, cyl, hoop, slab, starShape } from './build';
import { EMBLEMS } from './Buildings';
import { Hero } from './Hero';
import { GLOW, STAR, STREAK, Sprites, color } from './Sprites';

/** Stage pixels per world unit at the fighters' depth. */
const PX = 74, FOV = 26;
const CONFETTI_COUNT = 160;
const MAX_SPARKS = 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

interface CastEntry {
  hero: Hero;
  spot: string;
  stand: THREE.Group;
  win: boolean;
  i: number;
  emblem?: THREE.Group;
  outerRing?: THREE.Group;
  innerRing?: THREE.Group;
}

interface SpiralSpark {
  angle: number;
  radius: number;
  vr: number;
  angVel: number;
  y: number;
  vy: number;
  age: number;
  dur: number;
  size: number;
  col: THREE.Color;
}

interface FireworkRocket {
  x: number; y: number; z: number;
  tx: number; ty: number; tz: number;
  age: number;
  dur: number;
  colHex: string;
}

interface FireworkSpark {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number;
  dur: number;
  size: number;
  drag: number;
  gravity: number;
  frame: number;
  col: THREE.Color;
  twinkle: number;
}

function makePillarTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.12, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  // Subtle vertical energy filaments for holographic beam texture
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 16; i++) {
    const x = (i + 0.5) * 8;
    const lg = g.createLinearGradient(x - 3, 0, x + 3, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0.55)');
    lg.addColorStop(0.5, 'rgba(255,255,255,1)');
    lg.addColorStop(1, 'rgba(255,255,255,0.55)');
    g.fillStyle = lg;
    g.fillRect(x - 3, 0, 6, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeSegmentedRing(radius: number, tube: number, count: number, arcRatio: number, hex: string, opacity = 0.92) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: hex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const step = (Math.PI * 2) / count;
  const arc = step * arcRatio;
  const arcGeo = hoop(radius, tube, arc, 20);
  const dotGeo = ball(tube * 2.1, 8);
  for (let k = 0; k < count; k++) {
    const a = k * step;
    const m = new THREE.Mesh(arcGeo, mat);
    m.rotation.set(Math.PI / 2, 0, a);
    g.add(m);
    const dot = new THREE.Mesh(dotGeo, mat);
    dot.position.set(Math.cos(a) * radius, 0, -Math.sin(a) * radius);
    g.add(dot);
  }
  return g;
}

function disposeObject(root: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      if (o.geometry) geos.add(o.geometry);
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) if (m) mats.add(m);
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

/**
 * 3D fighters shown behind the lobby and results pages. The camera looks straight ahead, so a
 * fighter can be lined up with any HTML element by converting its pixel position directly.
 */
export class Showcase {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 60);
  private cast: CastEntry[] = [];
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private confetti: THREE.InstancedMesh;
  private key = '';
  private next = 3.2;
  private sprites = new Sprites();
  private beams = new THREE.Group();
  private beamMeshes: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private at = new THREE.Vector3();
  private baseCamZ: number;
  private standPos = new THREE.Vector3(0, -1.2, 0);
  private isPodium = false;

  // Pedestal pick-burst & lock-in spectacle meshes
  private fxGroup = new THREE.Group();
  private shock1: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private shock2: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private pillar: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private burstAge = -1;
  private burstDur = 0.85;
  private burstMaxScale = 2.8;
  private camPunchAge = -1;
  private camPunchDur = 0.65;
  private camPunchAmt = 0;

  // Lobby 360° touch & mouse drag-to-rotate state
  private dragEl: HTMLElement | null = null;
  private dragging = false;
  private dragPointerId = -1;
  private lastPointerX = 0;
  private spinAngle = 0;
  private spinVel = 0;
  private idleDragTimer = 4;
  private resetSpin = false;
  private introBusy = 0;
  private saluteBusy = 0;

  // Custom showcase sparks (spiral pedestal bursts & 3D podium fireworks)
  private spirals: SpiralSpark[] = [];
  private rockets: FireworkRocket[] = [];
  private fwSparks: FireworkSpark[] = [];
  private fireworkTimer = 0.4;
  private champSparkTimer = 0;
  private confettiDummy = new THREE.Object3D();

  // Bound pointer event listeners for clean attach/detach
  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, label, select, textarea')) return;
    this.dragging = true;
    this.dragPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.spinVel = 0;
    this.idleDragTimer = 0;
    this.resetSpin = false;
    if (this.dragEl) {
      this.dragEl.style.cursor = 'grabbing';
      try { this.dragEl.setPointerCapture(e.pointerId); } catch { /* ignore synthetic events */ }
    }
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;
    const sens = 0.011 / Math.max(0.45, stage.scale || 1);
    const delta = dx * sens;
    this.spinAngle += delta;
    this.spinVel = THREE.MathUtils.clamp(this.spinVel * 0.4 + (delta * 60) * 0.6, -16, 16);
    this.idleDragTimer = 0;
  };
  private onPointerUp = (e: PointerEvent) => {
    if (!this.dragging || e.pointerId !== this.dragPointerId) return;
    this.dragging = false;
    this.dragPointerId = -1;
    if (this.dragEl) {
      this.dragEl.style.cursor = 'grab';
      try { this.dragEl.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    }
  };

  constructor() {
    this.scene.background = new THREE.Color('#0a1a33');
    const sun = new THREE.DirectionalLight('#fff3d6', 2.6), rim = new THREE.DirectionalLight('#8fd0ff', 1.4);
    sun.position.set(-3, 5, 6); rim.position.set(4, 3, -4);
    this.scene.add(sun, rim, new THREE.HemisphereLight('#dff1ff', '#334866', 1.8));
    this.baseCamZ = 540 / PX / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.position.z = this.baseCamZ;

    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!, fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, '#fff'); fade.addColorStop(0.45, '#ffffff66'); fade.addColorStop(1, '#fff0');
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.5, depthWrite: false }));
    this.glow.position.z = -4;
    this.scene.add(this.glow);

    // The title painting, shrunk until only its light and color are left, as an out-of-focus campus.
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#6f82ab', depthWrite: false }));
    back.position.z = -7; back.scale.set(27, 15.2, 1); back.renderOrder = -2;
    new THREE.ImageLoader().load(asset('splash'), (img) => {
      const b = document.createElement('canvas');
      b.width = 40; b.height = 22;
      b.getContext('2d')!.drawImage(img, 0, 0, 40, 22);
      const map = new THREE.CanvasTexture(b);
      map.colorSpace = THREE.SRGBColorSpace;
      back.material.map = map; back.material.needsUpdate = true;
      this.scene.add(back);
    });

    // Spotlights from above (2 side sweeping beams + 1 central champion beam).
    const ray = document.createElement('canvas');
    ray.width = 64; ray.height = 128;
    const r = ray.getContext('2d')!, px = r.createImageData(64, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
      const k = y / 127, half = 5 + k * 26, a = Math.max(0, 1 - Math.abs(x - 31.5) / half) ** 1.4 * (1 - k) ** 1.2;
      px.data.set([255, 255, 255, a * 255], (y * 64 + x) * 4);
    }
    r.putImageData(px, 0, 0);
    const rayTex = new THREE.CanvasTexture(ray);
    for (const [bx, rz, w, op] of [[-2.3, 0.42, 3.4, 0.3], [2.3, -0.42, 3.4, 0.3], [0, 0, 4.2, 0.22]] as const) {
      const mat = new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 8.6).translate(0, -4.3, 0), mat);
      m.position.set(bx, 4.5, -3); m.rotation.z = rz;
      this.beamMeshes.push(m);
      this.beams.add(m);
    }
    this.scene.add(this.beams, this.sprites.mesh);

    // Pedestal burst effects (shockwave rings + vertical fading light-pillar flare)
    const ringGeo = new THREE.RingGeometry(0.76, 1.0, 48).rotateX(-Math.PI / 2);
    this.shock1 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }));
    this.shock1.position.y = 0.03;
    this.shock1.visible = false;

    this.shock2 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }));
    this.shock2.position.y = 0.05;
    this.shock2.visible = false;

    const pillarTex = makePillarTexture();
    const pillarGeo = new THREE.CylinderGeometry(1.12, 1.4, 4.9, 32, 1, true);
    pillarGeo.translate(0, 2.45, 0);
    this.pillar = new THREE.Mesh(pillarGeo, new THREE.MeshBasicMaterial({
      map: pillarTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }));
    this.pillar.visible = false;
    this.fxGroup.add(this.shock1, this.shock2, this.pillar);
    this.scene.add(this.fxGroup);

    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.23), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONFETTI_COUNT);
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const hex = i % 4 === 0 ? '#ffd54a' : i % 4 === 1 ? '#fbf8ee' : COLLEGES[i % 7].glow;
      this.confetti.setColorAt(i, new THREE.Color(hex));
    }
    this.confetti.frustumCulled = false;
    this.confetti.visible = false;
    this.scene.add(this.confetti);
  }

  get active() { return this.cast.some((c) => document.querySelector(c.spot)); }

  resize() {
    this.camera.aspect = stage.w / stage.h;
    this.camera.updateProjectionMatrix();
  }

  lobby(college: number, female: boolean) {
    const key = `lobby${college}${female}`;
    const changed = key !== this.key || !this.active;
    this.show(key, [[college, female, '.lobby .hero i']], false);
    this.bindLobbyDrag();
    if (changed && this.cast[0]) {
      const c = COLLEGES[college];
      this.cast[0].hero.intro();
      this.introBusy = 1.4;
      this.saluteBusy = 0;
      this.spinVel = 0;
      this.dragging = false;
      this.resetSpin = true;
      this.idleDragTimer = 2.2;
      this.triggerBurst(c.glow, c.trim, 2.8, 0.85, 28, false);
      this.triggerCameraPunch(0.72, 0.95);
      sfx.heroPick(college);
    }
  }

  podium(top: { i: number; female: boolean }[]) {
    this.attachDrag(null);
    const key = `podium${top.map((f) => `${f.i}${f.female ? 'f' : 'm'}`).join(',')}`;
    const changed = key !== this.key || !this.active;
    this.show(key, top.map((f, k) => [f.i, f.female, `.stand .p${k + 1} figcaption`]), true);
    if (changed) {
      this.fireworkTimer = 0.28;
      this.champSparkTimer = 0;
      this.triggerCameraPunch(0.75, 0.65);
    }
  }

  /** Ready-Up "LOCK IN" spectacle on the lobby hero pedestal. */
  lockIn() {
    const entry = this.cast[0];
    if (!entry || entry.win) return;
    entry.hero.salute();
    this.saluteBusy = 0.95;
    this.spinVel = 0;
    this.dragging = false;
    this.resetSpin = true;
    this.idleDragTimer = 0;
    this.triggerBurst('#ffd54a', '#fff4c2', 3.25, 0.9, 38, true);
    this.triggerCameraPunch(0.55, 0.85);
    sfx.lockIn();
  }

  /** Cleanly tears down showcase fighters, fireworks, timers, and listeners. */
  hide() {
    this.key = '';
    this.isPodium = false;
    this.clearCast();
    this.attachDrag(null);
    this.confetti.visible = false;
    this.shock1.visible = false;
    this.shock2.visible = false;
    this.pillar.visible = false;
    this.burstAge = -1;
    this.camPunchAge = -1;
    this.camPunchAmt = 0;
    this.camera.position.set(0, 0, this.baseCamZ);
    this.spirals.length = 0;
    this.rockets.length = 0;
    this.fwSparks.length = 0;
    this.fireworkTimer = 0.4;
    this.champSparkTimer = 0;
    this.next = 3.2;
    this.spinAngle = 0;
    this.spinVel = 0;
    this.idleDragTimer = 4;
    this.resetSpin = false;
    this.introBusy = 0;
    this.saluteBusy = 0;
    this.sprites.mesh.visible = false;
  }

  private clearCast() {
    for (const c of this.cast) {
      this.scene.remove(c.hero.group, c.stand);
      c.hero.dispose();
      disposeObject(c.stand);
    }
    this.cast = [];
  }

  private attachDrag(el: HTMLElement | null) {
    if (this.dragEl === el) return;
    if (this.dragEl) {
      this.dragEl.removeEventListener('pointerdown', this.onPointerDown);
      this.dragEl.removeEventListener('pointermove', this.onPointerMove);
      this.dragEl.removeEventListener('pointerup', this.onPointerUp);
      this.dragEl.removeEventListener('pointercancel', this.onPointerUp);
    }
    this.dragEl = el;
    this.dragging = false;
    this.dragPointerId = -1;
    if (el) {
      el.style.touchAction = 'none';
      el.style.cursor = 'grab';
      el.addEventListener('pointerdown', this.onPointerDown);
      el.addEventListener('pointermove', this.onPointerMove);
      el.addEventListener('pointerup', this.onPointerUp);
      el.addEventListener('pointercancel', this.onPointerUp);
    }
  }

  private bindLobbyDrag() {
    const el = document.querySelector<HTMLElement>('.lobby .hero');
    this.attachDrag(el);
  }

  private triggerBurst(primaryHex: string, secondaryHex: string, maxScale: number, dur: number, sparkCount: number, golden: boolean) {
    this.burstAge = 0;
    this.burstDur = dur;
    this.burstMaxScale = maxScale;
    this.shock1.material.color.set(primaryHex);
    this.shock2.material.color.set(secondaryHex);
    this.pillar.material.color.set(primaryHex);
    this.shock1.visible = true;
    this.shock2.visible = true;
    this.pillar.visible = true;

    const c1 = color(primaryHex);
    const c2 = color(secondaryHex);
    const white = color('#ffffff');
    for (let k = 0; k < sparkCount; k++) {
      if (this.spirals.length >= MAX_SPARKS) this.spirals.shift();
      const frac = k / sparkCount;
      const col = golden ? (k % 3 === 0 ? white : k % 2 ? c1 : c2) : (k % 4 === 0 ? white : k % 2 ? c1 : c2);
      this.spirals.push({
        angle: frac * Math.PI * 2 + Math.random() * 0.5,
        radius: 0.75 + Math.random() * 0.75,
        vr: (golden ? 0.55 : 0.12) + (Math.random() - 0.5) * 0.45,
        angVel: (k % 2 ? 1 : -1) * (2.6 + Math.random() * 2.4),
        y: Math.random() * 0.45,
        vy: 1.9 + Math.random() * 2.2,
        age: 0,
        dur: 0.65 + Math.random() * 0.48,
        size: 0.14 + Math.random() * 0.14,
        col,
      });
    }
  }

  private triggerCameraPunch(dur: number, amt: number) {
    this.camPunchAge = 0;
    this.camPunchDur = dur;
    this.camPunchAmt = amt;
  }

  private launchFirework() {
    const winnerCols = this.cast.map((c) => COLLEGES[c.i].glow);
    const palette = [...winnerCols, '#ffd54a', '#ff7ae5', '#68f0ff'];
    const colHex = palette[Math.floor(Math.random() * palette.length)];
    const w = Math.min(5.2, (stage.w / PX) * 0.42);
    const tx = (Math.random() - 0.5) * 2 * w;
    const ty = 1.0 + Math.random() * 2.05;
    const tz = -1.7 - Math.random() * 1.5;
    this.rockets.push({
      x: tx + (Math.random() - 0.5) * 0.9,
      y: ty - 2.4,
      z: tz,
      tx, ty, tz,
      age: 0,
      dur: 0.22,
      colHex,
    });
    sfx.firework();
  }

  private explodeFirework(x: number, y: number, z: number, colHex: string) {
    const main = color(colHex);
    const gold = color('#ffd54a');
    const white = color('#ffffff');

    // Bright starburst core flash + soft glow halo
    this.fwSparks.push(
      { x, y, z, vx: 0, vy: 0, vz: 0, age: 0, dur: 0.28, size: 1.95, drag: 0, gravity: 0, frame: STAR, col: white, twinkle: 0 },
      { x, y, z, vx: 0, vy: 0, vz: 0, age: 0, dur: 0.42, size: 2.8, drag: 0, gravity: 0, frame: GLOW, col: main, twinkle: 0 },
    );

    // Outer 3D radial spark ring / sphere
    const count = 26;
    for (let k = 0; k < count; k++) {
      if (this.fwSparks.length >= MAX_SPARKS) this.fwSparks.shift();
      const phi = Math.acos(1 - (2 * (k + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * k + Math.random() * 0.35;
      const spd = 2.6 + Math.random() * 1.65;
      this.fwSparks.push({
        x, y, z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 0.45,
        vz: Math.sin(phi) * Math.sin(theta) * spd * 0.65,
        age: 0,
        dur: 0.72 + Math.random() * 0.38,
        size: 0.14 + Math.random() * 0.09,
        drag: 2.1,
        gravity: 3.1,
        frame: STREAK,
        col: k % 4 === 0 ? gold : main,
        twinkle: 14 + Math.random() * 14,
      });
    }

    // Inner bright golden/white glitter ring
    for (let k = 0; k < 10; k++) {
      if (this.fwSparks.length >= MAX_SPARKS) this.fwSparks.shift();
      const a = (k / 10) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 1.35 + Math.random() * 0.65;
      this.fwSparks.push({
        x, y, z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 0.3,
        vz: (Math.random() - 0.5) * 0.7,
        age: 0,
        dur: 0.62 + Math.random() * 0.28,
        size: 0.16,
        drag: 1.9,
        gravity: 2.4,
        frame: STAR,
        col: k % 2 ? white : gold,
        twinkle: 20,
      });
    }
  }

  private show(key: string, list: [number, boolean, string][], win: boolean) {
    if (key === this.key && this.active) return;
    this.key = key;
    this.isPodium = win;
    this.clearCast();
    this.confetti.visible = win;
    this.glow.material.color.set(win ? '#ffd54a' : COLLEGES[list[0][0]].glow);
    this.glow.material.opacity = win ? 0.58 : 0.5;
    this.next = 3.2;

    if (!win) {
      this.rockets.length = 0;
      this.fwSparks.length = 0;
    }

    this.cast = list.map(([i, female, spot], k) => {
      const hero = new Hero(i, female, win ? 0.86 : 1.16, false, true);
      const stand = new THREE.Group();
      const c = COLLEGES[i];
      let emblem: THREE.Group | undefined;
      let outerRing: THREE.Group | undefined;
      let innerRing: THREE.Group | undefined;

      if (!win) {
        // Holographic MLBB-style multi-tier pedestal
        stand.add(
          new Kit()
            .add(cyl(1.44, 1.56, 0.13, 44), '#27364f', [0, -0.125, 0])
            .glow(cyl(1.48, 1.48, 0.036, 44), c.glow, [0, -0.05, 0])
            .add(cyl(1.36, 1.41, 0.075, 44), '#17233a', [0, -0.03, 0])
            .glow(hoop(1.06, 0.014, Math.PI * 2, 48), c.glow, [0, 0.01, 0], [Math.PI / 2, 0, 0])
            .glow(hoop(0.68, 0.01, Math.PI * 2, 36), c.trim, [0, 0.012, 0], [Math.PI / 2, 0, 0])
            .mesh(),
        );

        // Flat holographic emblem inlay inside the pedestal surface
        const floorEmblem = new THREE.Mesh(
          slab(EMBLEMS[i], 0.018),
          new THREE.MeshBasicMaterial({
            color: c.glow, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending,
          }),
        );
        floorEmblem.rotation.x = -Math.PI / 2;
        floorEmblem.scale.setScalar(0.82);
        floorEmblem.position.y = 0.014;
        stand.add(floorEmblem);

        // Glowing slowly rotating 3D College Emblem floating behind the holographic pedestal
        emblem = new THREE.Group();
        const embGeo = slab(EMBLEMS[i], 0.14);
        const embOuter = new THREE.Mesh(
          embGeo,
          new THREE.MeshBasicMaterial({
            color: c.glow, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending,
          }),
        );
        const embCore = new THREE.Mesh(
          embGeo,
          new THREE.MeshBasicMaterial({
            color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending,
          }),
        );
        embCore.scale.set(0.84, 0.84, 1.15);
        const embFrame = new THREE.Mesh(
          hoop(1.24, 0.016, Math.PI * 2, 44),
          new THREE.MeshBasicMaterial({
            color: c.trim, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending,
          }),
        );
        emblem.add(embOuter, embCore, embFrame);
        emblem.position.set(0, 1.58, -1.25);
        emblem.scale.setScalar(1.06);
        stand.add(emblem);

        // Dual counter-rotating neon pedestal rings tinted to the selected college
        outerRing = makeSegmentedRing(1.62, 0.022, 3, 0.62, c.glow, 0.9);
        outerRing.position.y = 0.04;
        innerRing = makeSegmentedRing(1.24, 0.017, 4, 0.55, c.trim, 0.85);
        innerRing.position.y = 0.16;
        stand.add(outerRing, innerRing);
      } else if (k === 0) {
        // Podium #1 Champion rotating golden halo rings + golden emblem aura
        outerRing = makeSegmentedRing(1.38, 0.03, 4, 0.68, '#ffd54a', 0.95);
        outerRing.position.y = 0.04;
        innerRing = makeSegmentedRing(1.02, 0.02, 3, 0.6, '#fff4b8', 0.9);
        innerRing.position.y = 0.16;

        const baseDisc = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 1.32, 40).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: '#ffd54a', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          }),
        );
        baseDisc.position.y = 0.015;

        emblem = new THREE.Group();
        const champStar = new THREE.Mesh(
          slab(starShape(8, 0.95, 0.44), 0.1),
          new THREE.MeshBasicMaterial({
            color: '#ffd54a', transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending,
          }),
        );
        const champHalo = new THREE.Mesh(
          hoop(1.18, 0.022, Math.PI * 2, 44),
          new THREE.MeshBasicMaterial({
            color: '#fff2b2', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending,
          }),
        );
        emblem.add(champStar, champHalo);
        emblem.position.set(0, 1.32, -1.15);
        emblem.scale.setScalar(0.95);
        stand.add(baseDisc, outerRing, innerRing, emblem);
      }

      hero.face(0);
      hero.revive();
      this.scene.add(hero.group, stand);
      return { hero, spot, stand, win, i, emblem, outerRing, innerRing };
    });
  }

  update(t: number, dt: number) {
    if (!this.cast.length) return;

    // Keep lobby drag listener synced even if screens.ts re-renders .lobby .hero
    if (!this.isPodium) {
      const heroEl = document.querySelector<HTMLElement>('.lobby .hero');
      if (heroEl !== this.dragEl) this.attachDrag(heroEl);
    }

    this.introBusy = Math.max(0, this.introBusy - dt);
    this.saluteBusy = Math.max(0, this.saluteBusy - dt);

    // Update user drag spin inertia & gentle turntable resume after ~4s inactivity
    if (!this.isPodium) {
      if (!this.dragging) {
        if (this.resetSpin) {
          const delta = wrap(-this.spinAngle);
          this.spinAngle += delta * (1 - Math.exp(-8 * dt));
          if (Math.abs(delta) < 0.01) {
            this.spinAngle = 0;
            this.resetSpin = false;
          }
        } else {
          this.spinAngle += this.spinVel * dt;
          this.spinVel *= Math.exp(-5.5 * dt);
          if (Math.abs(this.spinVel) < 0.04) {
            this.spinVel = 0;
            this.idleDragTimer += dt;
          }
        }
      }
    }

    // Periodic lobby combat flourish demo (never interrupts entrance, salute, or dragging)
    this.next -= dt;
    const act = this.next < 0 && !this.dragging && this.introBusy <= 0 && this.saluteBusy <= 0;
    if (act) this.next = 3.5;

    let focusX = 0, focusY = 0;
    this.cast.forEach(({ hero, spot, stand, win, i, emblem, outerRing, innerRing }, k) => {
      const el = document.querySelector(spot);
      if (!el) return;
      const r = el.getBoundingClientRect(), p = toStage({ clientX: r.left + r.width / 2, clientY: r.top + (win ? 0 : r.height / 2) });
      const x = (p.x - stage.w / 2) / PX, y = (stage.h / 2 - p.y) / PX;

      if (act && !win) {
        if (Math.floor(t / 3.5) % 3 === 0) hero.ult();
        else if (hero.shown) {
          hero.fire();
          const a = hero.group.rotation.y;
          for (const left of hero.dual ? [true, false] : [false]) {
            this.sprites.muzzle(hero.muzzle(left, this.at), Math.sin(a), Math.cos(a), COLLEGES[i].glow, COLLEGES[i].shot);
          }
        }
      }
      if (!win) el.parentElement!.classList.toggle('loading', !hero.shown);

      let aim: number;
      if (win) {
        aim = k === 0 ? Math.sin(t * 1.4) * 0.2 : Math.sin(t * 1.15 + k * 1.7) * 0.24;
      } else {
        const swayBlend = this.dragging || this.resetSpin || this.saluteBusy > 0
          ? 0
          : Math.min(1, Math.max(0, (this.idleDragTimer - 4.0) / 1.4));
        aim = this.spinAngle + Math.sin(t * 0.65) * 0.28 * swayBlend;
        if (this.dragging) hero.face(aim);
      }

      hero.update(dt, { heading: 0, speed: 0, aim, win, rank: win ? k : undefined, lobby: !win });
      hero.group.position.x = x;
      hero.group.position.y += y;
      stand.position.set(x, y, 0);

      // Animate pedestal rings & floating 3D emblem
      if (emblem) {
        emblem.rotation.y = t * (win ? 0.85 : 0.62);
        emblem.position.y = (win ? 1.32 : 1.58) + Math.sin(t * 1.8 + k) * 0.11;
      }
      if (outerRing) outerRing.rotation.y = t * (win ? 0.95 : 0.85);
      if (innerRing) {
        innerRing.rotation.y = -t * (win ? 1.45 : 1.35);
        innerRing.position.y = 0.15 + Math.sin(t * 2.4) * 0.035;
      }

      if (k === 0) {
        focusX = x; focusY = y;
        this.standPos.set(x, y, 0);
        this.fxGroup.position.set(x, y, 0);
        this.glow.position.set(x, y + 1.6, -4);
        this.beams.position.x = x;
      }
    });

    // Animate sweeping spotlight beams (brighter & more dynamic on podium)
    this.beamMeshes.forEach((m, idx) => {
      if (this.isPodium) {
        if (idx === 0) m.rotation.z = 0.42 + Math.sin(t * 1.25) * 0.26;
        else if (idx === 1) m.rotation.z = -0.42 + Math.sin(t * 1.25 + 2.2) * 0.26;
        else m.rotation.z = Math.sin(t * 0.85) * 0.14;
        m.material.opacity = idx === 2 ? 0.34 + Math.sin(t * 3.2) * 0.08 : 0.46 + Math.sin(t * 2.4 + idx) * 0.08;
        m.material.color.set(idx === 2 ? '#ffe58f' : '#ffffff');
      } else {
        if (idx === 0) m.rotation.z = 0.42 + Math.sin(t * 0.45) * 0.05;
        else if (idx === 1) m.rotation.z = -0.42 - Math.sin(t * 0.45) * 0.05;
        else m.rotation.z = 0;
        m.material.opacity = idx === 2 ? 0.14 : 0.28;
        m.material.color.set('#ffffff');
      }
    });

    // Update pick-burst & lock-in shockwave rings + vertical light pillar
    if (this.burstAge >= 0) {
      this.burstAge += dt;
      const u = this.burstAge / this.burstDur;
      if (u >= 1) {
        this.burstAge = -1;
        this.shock1.visible = false;
        this.shock2.visible = false;
        this.pillar.visible = false;
      } else {
        const s1 = 0.45 + (1 - (1 - u) ** 2.4) * this.burstMaxScale;
        this.shock1.scale.setScalar(s1);
        this.shock1.material.opacity = Math.max(0, (1 - u) ** 1.4 * 0.95);

        const u2 = Math.max(0, (this.burstAge - 0.1) / (this.burstDur - 0.1));
        this.shock2.visible = u2 > 0 && u2 < 1;
        if (this.shock2.visible) {
          this.shock2.scale.setScalar(0.4 + (1 - (1 - u2) ** 2) * (this.burstMaxScale * 1.15));
          this.shock2.material.opacity = Math.max(0, (1 - u2) ** 1.6 * 0.72);
        }

        const pFade = Math.sin(Math.min(1, u / 0.15) * (Math.PI / 2)) * (1 - u) ** 1.35;
        this.pillar.scale.set(0.85 + u * 0.55, 0.75 + Math.min(1, u * 3) * 0.4, 0.85 + u * 0.55);
        this.pillar.rotation.y = t * 1.8;
        this.pillar.material.opacity = Math.max(0, pFade * 0.68);
      }
    }

    // Dramatic camera zoom-in punch that smoothly settles back
    if (this.camPunchAge >= 0) {
      this.camPunchAge += dt;
      const u = this.camPunchAge / this.camPunchDur;
      if (u >= 1) {
        this.camPunchAge = -1;
        this.camera.position.set(0, 0, this.baseCamZ);
      } else {
        const attack = Math.min(1, u / 0.16);
        const release = 1 - Math.max(0, (u - 0.16) / 0.84);
        const env = (attack * attack * (3 - 2 * attack)) * (release * release);
        const punch = env * this.camPunchAmt;
        this.camera.position.set(focusX * punch * 0.1, (focusY + 1.0) * punch * 0.06, this.baseCamZ - punch);
      }
    } else {
      this.camera.position.set(0, 0, this.baseCamZ);
    }

    // Update & render pedestal spiral energy sparks
    for (let i = this.spirals.length - 1; i >= 0; i--) {
      const sp = this.spirals[i];
      sp.age += dt;
      if (sp.age >= sp.dur) {
        this.spirals[i] = this.spirals[this.spirals.length - 1];
        this.spirals.pop();
        continue;
      }
      const k = sp.age / sp.dur;
      sp.angle += sp.angVel * dt;
      sp.radius = Math.max(0.25, sp.radius + sp.vr * dt);
      sp.y += sp.vy * dt;
      sp.vy *= Math.exp(-1.1 * dt);
      const px = this.standPos.x + Math.cos(sp.angle) * sp.radius;
      const py = this.standPos.y + sp.y;
      const pz = this.standPos.z + Math.sin(sp.angle) * sp.radius;
      const vx = -Math.sin(sp.angle) * sp.angVel * sp.radius + Math.cos(sp.angle) * sp.vr;
      const vz = Math.cos(sp.angle) * sp.angVel * sp.radius + Math.sin(sp.angle) * sp.vr;
      const spd = Math.hypot(vx, sp.vy, vz) || 1;
      const alpha = Math.sin(Math.min(1, k * 6) * (Math.PI / 2)) * (1 - k * k);
      this.sprites.streak(this.at.set(px, py, pz), vx / spd, sp.vy / spd, vz / spd, 0.38 * (1 - k * 0.4), sp.size * (1 - k * 0.45), sp.col, alpha);
    }

    // Podium 3D fireworks & champion pedestal ascending sparkles
    if (this.isPodium) {
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.launchFirework();
        this.fireworkTimer = 0.85 + Math.random() * 0.45;
      }

      // Subtle rising golden shimmer sparks around #1 Champion's pedestal
      this.champSparkTimer -= dt;
      if (this.champSparkTimer <= 0 && this.spirals.length < MAX_SPARKS - 20) {
        this.champSparkTimer = 0.14;
        const a = Math.random() * Math.PI * 2;
        this.spirals.push({
          angle: a,
          radius: 0.75 + Math.random() * 0.55,
          vr: 0.04,
          angVel: 1.4,
          y: 0.05,
          vy: 1.4 + Math.random() * 0.9,
          age: 0,
          dur: 0.95 + Math.random() * 0.4,
          size: 0.11,
          col: color(Math.random() < 0.3 ? '#ffffff' : '#ffd54a'),
        });
      }
    }

    // Update & render ascending firework rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rk = this.rockets[i];
      rk.age += dt;
      const u = Math.min(1, rk.age / rk.dur);
      const ease = 1 - (1 - u) ** 2;
      const cx = rk.x + (rk.tx - rk.x) * ease;
      const cy = rk.y + (rk.ty - rk.y) * ease;
      const cz = rk.z + (rk.tz - rk.z) * ease;
      const dx = rk.tx - rk.x, dy = rk.ty - rk.y, dz = rk.tz - rk.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      this.sprites.streak(this.at.set(cx, cy, cz), dx / len, dy / len, dz / len, 0.7, 0.13, color('#ffe699'), 0.9);
      this.sprites.draw(this.at.set(cx, cy, cz), 0.28, color(rk.colHex), 0.95, GLOW);
      if (rk.age >= rk.dur) {
        this.explodeFirework(rk.tx, rk.ty, rk.tz, rk.colHex);
        this.rockets[i] = this.rockets[this.rockets.length - 1];
        this.rockets.pop();
      }
    }

    // Update & render 3D firework burst sparks
    for (let i = this.fwSparks.length - 1; i >= 0; i--) {
      const fw = this.fwSparks[i];
      fw.age += dt;
      if (fw.age >= fw.dur) {
        this.fwSparks[i] = this.fwSparks[this.fwSparks.length - 1];
        this.fwSparks.pop();
        continue;
      }
      const k = fw.age / fw.dur;
      fw.vy -= fw.gravity * dt;
      const dampDrag = Math.exp(-fw.drag * dt);
      fw.vx *= dampDrag; fw.vy *= dampDrag; fw.vz *= dampDrag;
      fw.x += fw.vx * dt; fw.y += fw.vy * dt; fw.z += fw.vz * dt;
      const flicker = fw.twinkle > 0 ? 0.65 + 0.35 * Math.sin(t * fw.twinkle + i * 2.1) : 1;
      const alpha = (1 - k * k) * flicker;
      if (fw.frame === STREAK) {
        const spd = Math.hypot(fw.vx, fw.vy, fw.vz) || 1;
        this.sprites.streak(this.at.set(fw.x, fw.y, fw.z), fw.vx / spd, fw.vy / spd, fw.vz / spd, Math.min(0.65, spd * 0.16 + 0.12), fw.size * (1 - k * 0.45), fw.col, alpha);
      } else {
        const sz = fw.frame === STAR ? fw.size * (0.65 + k * 0.85) : fw.size * (0.7 + k * 0.7);
        this.sprites.draw(this.at.set(fw.x, fw.y, fw.z), sz, fw.col, alpha, fw.frame, 1, t * 2 + i);
      }
    }

    // Dust drifting through the light.
    for (let j = 0; j < 22; j++) {
      const y = ((j * 0.37 + t * (0.035 + (j % 4) * 0.012)) % 1) * 7 - 3.4;
      this.sprites.draw(this.at.set(this.beams.position.x + Math.sin(j * 5.1 + t * 0.2) * 3.4, y, -2 + (j % 5) * 0.6), 0.05 + (j % 3) * 0.03, this.glow.material.color, 0.5 + 0.4 * Math.sin(t * 1.3 + j));
    }
    this.sprites.update(dt);

    if (this.confetti.visible) {
      const o = this.confettiDummy, w = stage.w / PX;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const speed = 0.55 + (i % 7) * 0.13;
        const drift = Math.sin(t * (1.2 + (i % 3) * 0.4) + i) * 0.55;
        o.position.set(((i * 0.618034) % 1 - 0.5) * w + drift, 4.6 - ((t * speed + i * 0.37) % 9.2), -2.4 + (i % 4) * 0.9);
        o.rotation.set(t * (2.1 + (i % 3) * 0.5) + i, t * (3.2 + (i % 4) * 0.4) + i, i * 0.7);
        o.scale.setScalar(0.8 + (i % 3) * 0.22);
        o.updateMatrix();
        this.confetti.setMatrixAt(i, o.matrix);
      }
      this.confetti.instanceMatrix.needsUpdate = true;
    }
  }
}
