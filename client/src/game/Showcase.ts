import * as THREE from 'three';
import { COLLEGES } from '../../../shared/colleges';
import { stage, toStage } from '../stage';
import { Kit, cyl } from './build';
import { Hero } from './Hero';

/** Stage pixels per world unit at the fighters' depth. */
const PX = 74, FOV = 26;

/**
 * 3D fighters shown behind the lobby and results pages. The camera looks straight ahead, so a
 * fighter can be lined up with any HTML element by converting its pixel position directly.
 */
export class Showcase {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 60);
  private cast: { hero: Hero; spot: string; stand: THREE.Group; win: boolean }[] = [];
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private confetti: THREE.InstancedMesh;
  private key = '';
  private next = 2;

  constructor() {
    this.scene.background = new THREE.Color('#0a1a33');
    const sun = new THREE.DirectionalLight('#fff3d6', 2.6), rim = new THREE.DirectionalLight('#8fd0ff', 1.4);
    sun.position.set(-3, 5, 6); rim.position.set(4, 3, -4);
    this.scene.add(sun, rim, new THREE.HemisphereLight('#dff1ff', '#334866', 1.8));
    this.camera.position.z = 540 / PX / 2 / Math.tan((FOV * Math.PI) / 360);

    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!, fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, '#fff'); fade.addColorStop(0.45, '#ffffff66'); fade.addColorStop(1, '#fff0');
    g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.75, depthWrite: false }));
    this.glow.position.z = -4;
    this.scene.add(this.glow);

    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.22), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90);
    for (let i = 0; i < 90; i++) this.confetti.setColorAt(i, new THREE.Color(i % 3 ? COLLEGES[i % 7].glow : '#fbf8ee'));
    this.confetti.frustumCulled = false;
    this.scene.add(this.confetti);
  }

  get active() { return this.cast.some((c) => document.querySelector(c.spot)); }

  resize() {
    this.camera.aspect = stage.w / stage.h;
    this.camera.updateProjectionMatrix();
  }

  lobby(college: number, female: boolean) { this.show(`lobby${college}${female}`, [[college, female, '.lobby .hero i']], false); }
  podium(top: { i: number; female: boolean }[]) { this.show(`podium${top.map((f) => f.i)}`, top.map((f, k) => [f.i, f.female, `.stand .p${k + 1} figcaption`]), true); }

  private show(key: string, list: [number, boolean, string][], win: boolean) {
    if (key === this.key && this.active) return;
    this.key = key;
    for (const c of this.cast) { this.scene.remove(c.hero.group, c.stand); c.hero.dispose(); }
    this.confetti.visible = win;
    this.glow.material.color.set(COLLEGES[list[0][0]].glow);
    this.next = 1.6;
    this.cast = list.map(([i, female, spot]) => {
      const hero = new Hero(i, female, win ? 0.86 : 1.02, false, true), stand = new THREE.Group(), c = COLLEGES[i];
      if (!win) stand.add(new Kit().add(cyl(1.35, 1.55, 0.3, 6), c.color, [0, -0.17, 0]).glow(cyl(1.4, 1.4, 0.05, 6), c.glow, [0, -0.03, 0]).add(cyl(1.28, 1.28, 0.06, 6), '#14233c', [0, -0.02, 0]).mesh());
      hero.face(0); hero.revive();
      this.scene.add(hero.group, stand);
      return { hero, spot, stand, win };
    });
  }

  update(t: number, dt: number) {
    this.next -= dt;
    const act = this.next < 0;
    if (act) this.next = 2.6;
    this.cast.forEach(({ hero, spot, stand, win }, k) => {
      const el = document.querySelector(spot);
      if (!el) return;
      const r = el.getBoundingClientRect(), p = toStage({ clientX: r.left + r.width / 2, clientY: r.top + (win ? 0 : r.height / 2) });
      const x = (p.x - stage.w / 2) / PX, y = (stage.h / 2 - p.y) / PX;
      if (act && !win) { if (Math.floor(t / 2.6) % 3 === 0) hero.ult(); else hero.fire(); }
      hero.update(dt, { heading: 0, speed: 0, aim: win ? Math.sin(t + k) * 0.25 : 0.35 + Math.sin(t * 0.7) * 0.55, win });
      hero.group.position.x = x; hero.group.position.y += y;
      stand.position.set(x, y, 0);
      if (k === 0) this.glow.position.set(x, y + 1.6, -4);
    });
    if (this.confetti.visible) {
      const o = new THREE.Object3D(), w = stage.w / PX;
      for (let i = 0; i < 90; i++) {
        o.position.set(((i * 0.618) % 1 - 0.5) * w + Math.sin(t + i) * 0.4, 4.4 - ((t * (0.6 + (i % 5) * 0.14) + i * 0.37) % 9), -2 + (i % 3));
        o.rotation.set(t * 2 + i, t * 3 + i, i);
        o.updateMatrix();
        this.confetti.setMatrixAt(i, o.matrix);
      }
      this.confetti.instanceMatrix.needsUpdate = true;
    }
  }
}
