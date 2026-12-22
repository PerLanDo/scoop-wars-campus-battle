import * as THREE from 'three';
import { COLLEGES } from '../../../shared/colleges';
import { stage, toStage } from '../stage';
import { asset } from '../util';
import { Kit, cyl, hoop } from './build';
import { Hero } from './Hero';
import { Sprites } from './Sprites';

/** Stage pixels per world unit at the fighters' depth. */
const PX = 74, FOV = 26;

/**
 * 3D fighters shown behind the lobby and results pages. The camera looks straight ahead, so a
 * fighter can be lined up with any HTML element by converting its pixel position directly.
 */
export class Showcase {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 60);
  private cast: { hero: Hero; spot: string; stand: THREE.Group; win: boolean; i: number }[] = [];
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private confetti: THREE.InstancedMesh;
  private key = '';
  private next = 2;
  private sprites = new Sprites();
  private beams = new THREE.Group();
  private at = new THREE.Vector3();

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

    // Spotlights from above.
    const ray = document.createElement('canvas');
    ray.width = 64; ray.height = 128;
    const r = ray.getContext('2d')!, px = r.createImageData(64, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
      const k = y / 127, half = 5 + k * 26, a = Math.max(0, 1 - Math.abs(x - 31.5) / half) ** 1.4 * (1 - k) ** 1.2;
      px.data.set([255, 255, 255, a * 255], (y * 64 + x) * 4);
    }
    r.putImageData(px, 0, 0);
    const light = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ray), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8).translate(0, -4, 0), light);
      m.position.set(s * 2.3, 4.4, -3); m.rotation.z = -s * 0.42;
      this.beams.add(m);
    }
    this.scene.add(this.beams, this.sprites.mesh);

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
      const hero = new Hero(i, female, win ? 0.86 : 1.16, false, true), stand = new THREE.Group(), c = COLLEGES[i];
      if (!win) stand.add(new Kit().add(cyl(1.42, 1.5, 0.12, 40), '#27364f', [0, -0.12, 0]).glow(cyl(1.45, 1.45, 0.035, 40), c.glow, [0, -0.05, 0]).add(cyl(1.36, 1.4, 0.07, 40), '#17233a', [0, -0.03, 0]).glow(hoop(1.08, 0.012, Math.PI * 2, 48), c.glow, [0, 0.008, 0], [Math.PI / 2, 0, 0]).mesh());
      hero.face(0); hero.revive();
      this.scene.add(hero.group, stand);
      return { hero, spot, stand, win, i };
    });
  }

  update(t: number, dt: number) {
    this.next -= dt;
    const act = this.next < 0;
    if (act) this.next = 2.6;
    this.cast.forEach(({ hero, spot, stand, win, i }, k) => {
      const el = document.querySelector(spot);
      if (!el) return;
      const r = el.getBoundingClientRect(), p = toStage({ clientX: r.left + r.width / 2, clientY: r.top + (win ? 0 : r.height / 2) });
      const x = (p.x - stage.w / 2) / PX, y = (stage.h / 2 - p.y) / PX;
      if (act && !win) { if (Math.floor(t / 2.6) % 3 === 0) hero.ult();
        else if (hero.shown) {
          hero.fire();
          const a = hero.group.rotation.y;
          for (const left of hero.dual ? [true, false] : [false]) this.sprites.muzzle(hero.muzzle(left, this.at), Math.sin(a), Math.cos(a), COLLEGES[i].glow, COLLEGES[i].shot);
        }
      }
      if (!win) el.parentElement!.classList.toggle('loading', !hero.shown);
      hero.update(dt, { heading: 0, speed: 0, aim: win ? Math.sin(t + k) * 0.25 : 0.35 + Math.sin(t * 0.7) * 0.55, win });
      hero.group.position.x = x; hero.group.position.y += y;
      stand.position.set(x, y, 0);
      if (k === 0) { this.glow.position.set(x, y + 1.6, -4); this.beams.position.x = x; }
    });
    // Dust drifting through the light.
    for (let j = 0; j < 22; j++) {
      const y = ((j * 0.37 + t * (0.035 + (j % 4) * 0.012)) % 1) * 7 - 3.4;
      this.sprites.draw(this.at.set(this.beams.position.x + Math.sin(j * 5.1 + t * 0.2) * 3.4, y, -2 + (j % 5) * 0.6), 0.05 + (j % 3) * 0.03, this.glow.material.color, 0.5 + 0.4 * Math.sin(t * 1.3 + j));
    }
    this.sprites.update(dt);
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
