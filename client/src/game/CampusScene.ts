import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLLEGES } from '../../../shared/colleges';
import { ARENA_R, BASES, BASE_RING_R, DOME_MIN, TREES, WALLS, baseAngle } from '../../../shared/world';
import { asset } from '../util';
import * as Buildings from './Buildings';
import { Kit, ball, box as cube, cyl } from './build';
import { clock, softShadow, surface, tree, tuft, type Kind } from './Surfaces';

export const loader = new THREE.TextureLoader();
export function sprite(name: string) {
  const t = loader.load(asset(name));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mat = (color: number | string, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

/** Texture coordinates in meters along the two directions a face spans, taken before it is moved into place. */
function inMeters(geo: THREE.BufferGeometry) {
  const { position: p, normal: n, uv } = geo.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    if (y > x && y > z) uv.setXY(i, p.getX(i), p.getZ(i)); else if (x > z) uv.setXY(i, p.getZ(i), p.getY(i)); else uv.setXY(i, p.getX(i), p.getY(i));
  }
  return geo;
}

/** Glowing territory shield: bright at the rim, nearly clear in the middle, with a faint hex grid. */
function domeMaterial(color: string) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTime; uniform float uFlash;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float hexEdge(vec2 p) {
        p = abs(fract(p * vec2(1.0, 0.57735)) - 0.5) * vec2(1.0, 1.73205);
        return abs(max(p.x * 0.5 + p.y * 0.866, p.x) - 0.5);
      }
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        vec2 uv = vec2(atan(vP.z, vP.x) * 3.0, vP.y * 5.0);
        float grid = 1.0 - smoothstep(0.0, 0.05, hexEdge(uv));
        float foot = smoothstep(0.12, 0.0, vP.y);
        float sweep = smoothstep(0.08, 0.0, abs(vP.y - fract(uTime * 0.12)));
        float a = 0.06 + rim * 0.55 + grid * 0.07 + foot * 0.45 + sweep * 0.12 + uFlash * 0.4;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), rim * 0.3 + uFlash * 0.4), a);
        #include <colorspace_fragment>
      }`,
  });
}

/** Everything that is always there: ground, scenery, the Silahis Tower and the 7 territories. */
export class CampusScene {
  readonly group = new THREE.Group();
  private domes: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; r: number; goal: number }[] = [];
  private buildings: Buildings.Building[] = [];
  private signal: THREE.Mesh[] = [];
  private shades: THREE.Matrix4[] = [];
  /** Static geometry grouped by surface, merged into one mesh each to keep draw calls low on phones. */
  private batches = new Map<string, THREE.BufferGeometry[]>();

  constructor(private view: THREE.Quaternion) {
    this.ground();
    this.scenery();
    this.surroundings();
    this.meadow();
    this.tower();
    COLLEGES.forEach((_, i) => this.territory(i));
    this.bake();
  }

  private batch(kind: Kind, color: string, geo: THREE.BufferGeometry, m: THREE.Matrix4) {
    const key = `${kind} ${color}`, list = this.batches.get(key) ?? [];
    list.push(inMeters(geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m));
    this.batches.set(key, list);
  }
  private bake() {
    for (const [key, geos] of this.batches) {
      const [kind, color] = key.split(' '), mesh = new THREE.Mesh(mergeGeometries(geos), surface(kind as Kind, color));
      mesh.castShadow = mesh.receiveShadow = true;
      if (kind !== 'leaf') mesh.renderOrder = 0.3; // paths after what stands on them, see the lawn
      this.group.add(mesh);
    }
    this.batches.clear();
    const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), softShadow(0.5), this.shades.length);
    this.shades.forEach((m, i) => shade.setMatrixAt(i, m));
    this.group.add(shade);
  }

  private flat(geo: THREE.BufferGeometry, kind: Kind, color: string, y: number, x = 0, z = 0, rot = 0) {
    const o = new THREE.Object3D();
    o.rotation.set(-Math.PI / 2, 0, rot);
    o.position.set(x, y, z);
    o.updateMatrix();
    this.batch(kind, color, geo, o.matrix);
  }

  private ground() {
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(120, 48), surface('grass', '#74964a'));
    inMeters(lawn.geometry);
    lawn.geometry.rotateX(-Math.PI / 2);
    lawn.position.y = -0.06;
    lawn.receiveShadow = true;
    lawn.renderOrder = 0.6; // the costliest shading: drawn last of the scenery, so hidden parts are skipped
    this.group.add(lawn);
    this.flat(new THREE.RingGeometry(ARENA_R - 1.2, ARENA_R + 5, 96), 'asphalt', '#4c5056', 0.02);
    this.flat(new THREE.RingGeometry(ARENA_R - 1.7, ARENA_R - 1.2, 96), 'stone', '#c9bfa8', 0.03);
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      this.flat(new THREE.PlaneGeometry(0.25, 1.8), 'asphalt', '#d9d6cb', 0.05, Math.cos(a) * (ARENA_R + 2), Math.sin(a) * (ARENA_R + 2), -a);
    }
    // Lanes from the plaza to each college, with a darker kerb underneath.
    for (let i = 0; i < 7; i++) {
      const a = baseAngle(i), r = (BASE_RING_R + 8) / 2 + 3;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      this.flat(new THREE.PlaneGeometry(BASE_RING_R - 3, 6.4), 'stone', '#a89c84', 0.0, x, z, -a);
      this.flat(new THREE.PlaneGeometry(BASE_RING_R - 3, 5.6), 'paver', '#c2b296', 0.02, x, z, -a);
    }
    // Plaza with a 7-point compass, one point per college.
    this.flat(new THREE.CircleGeometry(12.2, 64), 'stone', '#a89c84', 0.04);
    this.flat(new THREE.CircleGeometry(11.6, 64), 'paver', '#c2b296', 0.05);
    this.flat(new THREE.RingGeometry(8.6, 9, 64), 'stone', '#7d1512', 0.06);
    const star = new THREE.Shape();
    for (let i = 0; i < 14; i++) {
      const a = -baseAngle(0) + (i / 14) * Math.PI * 2, r = i % 2 ? 4.4 : 8.4;
      star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    this.flat(new THREE.ShapeGeometry(star), 'stone', '#d8ccb0', 0.07);
    this.flat(new THREE.RingGeometry(4.2, 4.5, 48), 'stone', '#c98a24', 0.08);
  }

  /** Copies of one shape, split into slices of the campus so that those behind the camera's view are skipped. */
  private scatter(geo: THREE.BufferGeometry, m: THREE.Material, places: THREE.Matrix4[], tone?: (p: THREE.Matrix4) => THREE.Color) {
    const slices: THREE.Matrix4[][] = Array.from({ length: 8 }, () => []);
    for (const p of places) slices[Math.floor((Math.atan2(p.elements[14], p.elements[12]) / (Math.PI * 2) + 0.5) * 7.999)].push(p);
    return slices.filter((l) => l.length).map((list) => {
      const mesh = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((p, i) => { mesh.setMatrixAt(i, p); if (tone) mesh.setColorAt(i, tone(p)); });
      this.group.add(mesh);
      return mesh;
    });
  }

  private scenery() {
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, places: THREE.Matrix4[]) => {
      for (const mesh of this.scatter(geo, m, places)) mesh.castShadow = mesh.receiveShadow = true;
    };
    const at = (x: number, y: number, z: number, s = 1, ry = 0) =>
      new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

    // Trees: solid ones inside the arena, plus decoration beyond the ring road.
    const trees: [number, number, number][] = TREES.map((t) => [t.x, t.z, 1]);
    for (let i = 0; i < 74; i++) {
      const a = i * 2.399, r = ARENA_R + 8 + ((i * 37) % 100) / 5;
      trees.push([Math.cos(a) * r, Math.sin(a) * r, 0.9 + ((i * 13) % 10) / 14]);
    }
    const t = tree(), spots = trees.map(([x, z, s], i) => at(x, 0, z, s, i)), hue = new THREE.Color();
    add(t.trunk, t.bark, spots);
const tone = (p: THREE.Matrix4) => { const h = Math.abs(p.elements[12] * 7 + p.elements[14] * 3); return hue.setRGB(0.88 + (h % 1) * 0.3, 0.92 + ((h * 3) % 1) * 0.16, 0.8 + ((h * 7) % 1) * 0.25); };
    for (const [geo, m] of [[t.core, t.inner], [t.leaves, t.leaf]] as const) for (const mesh of this.scatter(geo, m, spots, tone)) mesh.castShadow = mesh.receiveShadow = true;
    for (const [x, z, s] of trees) this.shade(x, z, 4 * s, 4 * s);

    // Cover: clipped hedges in stone planters, exactly matching the collision boxes.
    for (const w of WALLS) {
      const box = (h: number, y: number, pad: number, kind: Kind, color: string) =>
        this.batch(kind, color, new THREE.BoxGeometry(w.hw * 2 - pad, h, w.hd * 2 - pad), at(w.x, y, w.z, 1, -w.rot));
      box(0.45, 0.22, 0, 'stone', '#b5a88c');
      box(0.8, 0.8, 0.22, 'leaf', '#4a7a33');
      box(0.12, 1.22, 0.4, 'leaf', '#6f9c42');
      this.shade(w.x, w.z, w.hw * 2 + 1.6, w.hd * 2 + 1.6, -w.rot);
    }

    // Lamp posts and maroon banners around the plaza.
    const lamps = Array.from({ length: 14 }, (_, i) => baseAngle(0) + ((i + 0.5) / 14) * Math.PI * 2);
    add(new THREE.CylinderGeometry(0.07, 0.1, 3, 6), mat('#39404a'), lamps.map((a) => at(Math.cos(a) * 12.4, 1.5, Math.sin(a) * 12.4)));
    add(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2c4' }), lamps.map((a) => at(Math.cos(a) * 12.4, 3.1, Math.sin(a) * 12.4)));
    add(new THREE.BoxGeometry(0.7, 1.3, 0.05), mat('#8B0000'), lamps.map((a) => at(Math.cos(a) * 12.4 + 0.42, 2.2, Math.sin(a) * 12.4)));
  }

  /** Soft darkening where something meets the ground. */
  private shade(x: number, z: number, w: number, d: number, turn = 0) {
    this.shades.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.1, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(w, 1, d)));
  }

  private place(b: Buildings.Building, x: number, z: number, turn = 0) {
    this.shade(x, z, x || z ? 11 : 9.5, x || z ? 8.5 : 9.5, turn);
    b.group.position.set(x, 0.05, z);
    b.group.rotation.y = turn;
    this.buildings.push(b);
    this.group.add(b.group);
  }

  /** Boundary railing, stands and benches. Everything here is outside the playable circle. */
  private surroundings() {
    const railing = new Kit(), at = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
    const N = 84;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, [x, z] = at(a, ARENA_R + 0.3);
      const c = COLLEGES[((Math.round((a - baseAngle(0)) / ((Math.PI * 2) / 7)) % 7) + 7) % 7];
      railing.add(cube(0.36, 1, 0.36), '#efe6d2', [x, 0.5, z], [0, -a, 0]).add(cube(0.46, 0.14, 0.46), c.glow, [x, 1.05, z], [0, -a, 0]);
      const [mx, mz] = at(a + Math.PI / N, ARENA_R + 0.3);
      railing.add(cube(0.14, 0.42, 3.1), c.color, [mx, 0.55, mz], [0, -a - Math.PI / N, 0]).add(cube(0.18, 0.08, 3.2), '#efe6d2', [mx, 0.82, mz], [0, -a - Math.PI / N, 0]);
    }
    for (let i = 0; i < 7; i++) {
      const k = new Kit();
      const c = COLLEGES[i], mid = baseAngle(i) + Math.PI / 7;
      // Newsstand between every two colleges, flanked by benches.
      const [x, z] = at(mid, ARENA_R + 6), r: [number, number, number] = [0, -mid - Math.PI / 2, 0];
      k.add(cube(3, 1.1, 1.6), '#8b1420', [x, 0.55, z], r).add(cube(3.2, 0.14, 1.8), '#efe6d2', [x, 1.15, z], r).add(cube(3.4, 0.2, 2.3), '#8b1420', [x, 2.6, z], r).add(cube(2.4, 0.22, 2.4), '#efe6d2', [x, 2.62, z], r).add(cube(2.8, 1.3, 0.2), '#5a2b22', [x + Math.cos(mid) * 0.6, 1.8, z + Math.sin(mid) * 0.6], r).glow(cube(1.8, 0.4, 0.1), '#ffd98a', [x - Math.cos(mid) * 1.2, 2.62, z - Math.sin(mid) * 1.2], r);
      for (const s of [-1, 1]) {
        const a = mid + s * 0.1, [bx, bz] = at(a, ARENA_R + 6), br: [number, number, number] = [0, -a - Math.PI / 2, 0];
        k.add(cube(2, 0.14, 0.6), '#a8703f', [bx, 0.55, bz], br).add(cube(2, 0.5, 0.12), '#a8703f', [bx + Math.cos(a) * 0.3, 0.95, bz + Math.sin(a) * 0.3], br).add(cube(1.7, 0.5, 0.4), '#39404a', [bx, 0.25, bz], br);
      }
      // Fans in college colors behind each base.
      for (let n = 0; n < 16; n++) {
        const row = n % 2, a = baseAngle(i) + (n - 7.5) * 0.026, [fx, fz] = at(a, ARENA_R + 5.6 + row * 1.5), y = row * 0.7;
        const skin = ['#c98458', '#a8683f', '#e0a878'][n % 3], shirt = n % 3 ? c.color : n % 2 ? '#e9e6dc' : c.glow, side: [number, number] = [-Math.sin(a), Math.cos(a)], cheer = (n * 7) % 5 > 1;
        k.add(cyl(0.25, 0.2, 0.72, 7), shirt, [fx, y + 1.05, fz]).add(cube(0.34, 0.62, 0.34), ['#2b3242', '#3d3a36', '#46536b'][(n * 5) % 3], [fx, y + 0.42, fz], [0, -a, 0]).add(cyl(0.08, 0.08, 0.12, 5), skin, [fx, y + 1.45, fz])
          .add(ball(0.21, 7), skin, [fx, y + 1.65, fz]).add(ball(0.225, 7), n % 4 ? '#1d1614' : '#3a2417', [fx + Math.cos(a) * 0.05, y + 1.72, fz + Math.sin(a) * 0.05]);
        for (const q of [-1, 1]) k.add(cyl(0.05, 0.065, 0.62, 5), skin, [fx + side[0] * q * 0.32, y + (cheer ? 1.6 : 1), fz + side[1] * q * 0.32], [side[1] * q * (cheer ? 0.3 : -0.15), 0, -side[0] * q * (cheer ? 0.3 : -0.15)]);
      }
      for (const row of [0, 1]) for (let n = 0; n < 5; n++) { const a = baseAngle(i) + (n - 2) * 0.09, [sx, sz] = at(a, ARENA_R + 5.6 + row * 1.5); k.add(cube(1.5, 0.3 + row * 0.7, 4.9), '#c9bda3', [sx, 0.12 + row * 0.35, sz], [0, -a, 0]); }
      this.group.add(k.mesh());
    }
    this.group.add(railing.mesh());
  }

  /** Grass tufts and flowers, kept off the paths. */
  private meadow() {
    const tufts: THREE.Matrix4[] = [], flowers: THREE.Matrix4[] = [], o = new THREE.Object3D();
    for (let i = 0; i < 1900; i++) {
      const a = ((i * 0.7548777) % 1) * Math.PI * 2, r = 13.5 + Math.sqrt((i * 0.5698403) % 1) * 28;
      const seg = (Math.PI * 2) / 7, off = Math.abs((((a - baseAngle(0)) % seg) + seg * 1.5) % seg - seg / 2) * r; // sideways distance from the nearest lane
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (off < 4.2 || BASES.some((b) => Math.hypot(b.x - x, b.z - z) < 5.5)) continue;
      o.position.set(x, -0.06, z); o.rotation.set(0, i, 0); o.scale.setScalar(0.7 + ((i * 13) % 10) / 14); o.updateMatrix();
      (((i * 7919) % 1009) % 14 ? tufts : flowers).push(o.matrix.clone());
    }
    const grass = tuft(), flower = new Kit();
    flower.add(new THREE.ConeGeometry(0.04, 0.4, 3), '#4d6e2e', [0, 0.17, 0]);
    for (let p = 0; p < 5; p++) flower.add(ball(0.07, 4), '#f6f0de', [Math.cos(p * 1.257) * 0.1, 0.38, Math.sin(p * 1.257) * 0.1], [0, 0, 0], [1, 0.5, 1]);
    flower.add(ball(0.06, 4), '#e8b021', [0, 0.41, 0]);
    for (const [geo, m, list] of [[grass.geo, grass.mat, tufts], [flower.geometry('solid')!, new THREE.MeshLambertMaterial({ vertexColors: true }), flowers]] as const) {
      for (const mesh of this.scatter(geo, m, list)) mesh.receiveShadow = true;
    }
  }

  private tower() {
    this.place(Buildings.tower(), 0, 0);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#ffd35c', transparent: true, depthWrite: false }),
      );
      ring.position.y = 0.12;
      this.signal.push(ring);
      this.group.add(ring);
    }
  }

  private territory(i: number) {
    const c = COLLEGES[i], b = BASES[i], id = c.id.toLowerCase();
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1, 56), mat(c.glow, { transparent: true, opacity: 0.24, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(b.x, 0.09, b.z);
    this.group.add(pad);
    this.place(Buildings.college(i), b.x, b.z, -0.22);

    // Crest flags mark the entrance on the plaza side.
    const d = Math.hypot(b.x, b.z);
    for (const s of [-1, 1]) {
      const x = b.x - (b.x / d) * 4.6 - (b.z / d) * s * 4.4, z = b.z - (b.z / d) * 4.6 + (b.x / d) * s * 4.4;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), mat('#e5e7eb'));
      pole.position.set(x, 1.7, z);
      pole.castShadow = true;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.75), new THREE.MeshBasicMaterial({ map: sprite(`crest-${id}`), transparent: true, alphaTest: 0.3 }));
      flag.position.set(x, 3.7, z);
      flag.quaternion.copy(this.view);
      this.group.add(pole, flag);
    }

    const m = domeMaterial(c.glow);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m);
    mesh.position.set(b.x, 0.05, b.z);
    mesh.renderOrder = 5;
    this.group.add(mesh);
    this.domes[i] = { mesh, mat: m, r: DOME_MIN, goal: DOME_MIN };
    mesh.userData.pad = pad;
  }

  setDome(i: number, r: number, flash = false) {
    this.domes[i].goal = r;
    if (flash) this.domes[i].mat.uniforms.uFlash.value = 1;
  }

  update(t: number, dt: number) {
    clock.value = t;
    for (const b of this.buildings) b.animate(t);
    this.signal.forEach((s, i) => {
      const k = (t * 0.28 + i / 3) % 1;
      s.scale.setScalar(4 + k * 8);
      (s.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k);
    });
    for (const d of this.domes) {
      d.r += (d.goal - d.r) * Math.min(1, dt * 4);
      const u = d.mat.uniforms;
      u.uTime.value = t;
      u.uFlash.value = Math.max(0, u.uFlash.value - dt * 1.6);
      // Squashed so the shield never swallows the camera's view of the fight.
      d.mesh.scale.set(d.r, d.r * 0.72, d.r);
      (d.mesh.userData.pad as THREE.Mesh).scale.set(d.r, d.r, 1);
    }
  }
}
