import * as THREE from 'three';
import { getSettings, onSettingsChange, type QualityMode } from '../settings';
import { onResize, stage } from '../stage';
import { $ } from '../util';
import { CampusScene } from './CampusScene';
import { Showcase } from './Showcase';
import { fine } from './Surfaces';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const CAM_OFFSET = new THREE.Vector3(0, 24.5, 19);

/** Owns the WebGL2 renderer, camera and static world. */
export class Engine {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 16 / 9, 1, 160);
  readonly renderer: THREE.WebGLRenderer;
  readonly campus: CampusScene;
  readonly webgl2: boolean;
  readonly showcase = new Showcase();
  /** 1 is the battle view; larger pulls back for the match intro. */
  zoom = 1;
  fps = 60;
  private quality = 1;
  private appliedQuality: QualityMode | null = null;
  private shake = 0;
  private frames: number[] = [];
  /** Resolution and frame time before the last step down, to check that it helped. */
  private before: { quality: number; typical: number } | null = null;
  private settled = false;
  private target = new THREE.Vector3();
  private push = { x: 0, z: 0 };
  private v = new THREE.Vector3();
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('#gl'), antialias: true, powerPreference: 'high-performance' });
    this.webgl2 = this.renderer.getContext() instanceof WebGL2RenderingContext;
    this.scene.background = new THREE.Color('#56783a');
    this.scene.fog = new THREE.Fog('#a9b8a0', 50, 110);
    this.camera.position.copy(CAM_OFFSET);
    this.camera.lookAt(0, 0, 0);

    const sun = new THREE.DirectionalLight('#ffe8c2', 3.1);
    sun.position.set(-30, 60, 25);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 160 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.05;
    sun.shadow.radius = 2.5;
    this.scene.add(sun, new THREE.HemisphereLight('#cfe2ff', '#6f7a52', 1.55));

    this.campus = new CampusScene(this.camera.quaternion);
    this.scene.add(this.campus.group);
    // Scenery never moves, so its shadows are rendered once instead of every frame.
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    onResize(() => this.resize());
    this.applyGraphics();
    onSettingsChange(() => this.applyGraphics());
  }

  private applyGraphics() {
    const q = getSettings().quality;
    if (q === this.appliedQuality) return;
    this.appliedQuality = q;
    switch (q) {
      case 'high':
        this.quality = 1;
        this.settled = true;
        fine.value = 1;
        break;
      case 'medium':
        this.quality = 0.8;
        this.settled = true;
        fine.value = 1;
        break;
      case 'low':
        this.quality = 0.58;
        this.settled = true;
        fine.value = 0;
        break;
      case 'auto':
        this.settled = false;
        this.quality = 1;
        fine.value = 1;
        break;
    }
    this.resize();
  }

  private resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2) * stage.scale * this.quality;
    this.renderer.setPixelRatio(Math.max(0.5, ratio));
    this.renderer.setSize(stage.w, stage.h);
    this.camera.aspect = stage.w / stage.h;
    this.camera.updateProjectionMatrix();
    this.showcase.resize();
  }

  addShake(n: number) {
    const st = getSettings();
    if (!st.cameraShake) return;
    this.shake = Math.min(1, this.shake + n * (st.reducedMotion || calm.matches ? 0.25 : 1));
  }

  /** Shoves the view for a moment, against the way a shot goes. */
  recoil(dx: number, dz: number, n: number) {
    const st = getSettings();
    if (!st.cameraShake || st.reducedMotion || calm.matches) return;
    this.push.x -= dx * n; this.push.z -= dz * n;
  }

  follow(x: number, z: number, dt: number, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-9 * dt);
    this.target.x += (x - this.target.x) * k;
    this.target.z += (z - this.target.z) * k;
  }

  /** Ground position to stage pixels, `y` units above the ground. */
  project(x: number, y: number, z: number) {
    this.v.set(x, y, z).project(this.camera);
    return { x: ((this.v.x + 1) / 2) * stage.w, y: ((1 - this.v.y) / 2) * stage.h };
  }
  /** Stage pixels to ground position. */
  pick(sx: number, sy: number) {
    this.ray.setFromCamera(new THREE.Vector2((sx / stage.w) * 2 - 1, 1 - (sy / stage.h) * 2), this.camera);
    return this.ray.ray.intersectPlane(this.plane, this.v) ? { x: this.v.x, z: this.v.z } : null;
  }

  get drawCalls() { return this.renderer.info.render.calls; }

  render(t: number, dt: number) {
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const s = this.shake * this.shake * 0.9;
    this.camera.position.copy(this.target).addScaledVector(CAM_OFFSET, this.zoom);
    this.camera.position.x += Math.sin(t * 61) * s;
    this.camera.position.z += Math.cos(t * 53) * s;
    this.camera.position.x += this.push.x; this.camera.position.z += this.push.z;
    const ease = Math.exp(-14 * dt);
    this.push.x *= ease; this.push.z *= ease;
    this.camera.updateMatrixWorld();
    this.campus.update(t, dt);
    this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }

  /** Lobby and results: 3D fighters behind the HTML. */
  renderShowcase(t: number, dt: number) {
    this.showcase.update(t, dt);
    this.renderer.render(this.showcase.scene, this.showcase.camera);
  }

  /** On devices that cannot hold a smooth frame rate, drops the finest ground shading, then lowers the resolution. Decides within a second. */
  private adapt(dt: number) {
    if (dt <= 0 || dt > 0.5) return;
    this.fps += (1 / dt - this.fps) * 0.03;
    this.frames.push(dt);
    if (this.frames.length < 12 || this.frames.reduce((a, b) => a + b) < 0.7) return;
    const typical = this.frames.sort((a, b) => a - b)[this.frames.length >> 1]; // one long frame does not count
    this.frames = [];
    if (this.settled) return;
    const was = this.before;
    this.before = null;
    // (0.1 s is the longest frame reported, so nothing can be told from it)
    if (was && typical < 0.099 && typical > was.typical * 0.93) {
      // Fewer pixels changed nothing, as with a battery saver that caps the screen at 30 fps: keep the picture sharp.
      this.quality = was.quality;
      this.settled = true;
      return this.resize();
    }
    if (typical < 1 / 42) return;
    if (fine.value) { fine.value = 0; if (typical < 1 / 30) return; }
    if (this.quality <= 0.5) return;
    this.before = { quality: this.quality, typical };
    this.quality = Math.max(0.5, this.quality * (typical > 1 / 30 ? 0.75 : 0.87));
    this.resize();
  }
}
