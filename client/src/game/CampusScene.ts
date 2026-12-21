import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLLEGES } from '../../../shared/colleges';
import { ARENA_R, BASES, BASE_RING_R, BUILDING_R, DOME_MIN, TOWER_R, TREES, WALLS, baseAngle } from '../../../shared/world';
import { asset } from '../util';

export const loader = new THREE.TextureLoader();
export function sprite(name: string) {
  const t = loader.load(asset(name));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mat = (color: number | string, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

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
  private beacon!: THREE.Group;
  private signal: THREE.Mesh[] = [];
  /** Static geometry grouped by color, merged into one mesh each to keep draw calls low on phones. */
  private batches = new Map<string, THREE.BufferGeometry[]>();

  constructor(private view: THREE.Quaternion) {
    this.ground();
    this.scenery();
    this.tower();
    COLLEGES.forEach((_, i) => this.territory(i));
    this.bake();
  }

  private batch(color: string, geo: THREE.BufferGeometry, m: THREE.Matrix4) {
    const list = this.batches.get(color) ?? [];
    list.push((geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m));
    this.batches.set(color, list);
  }
  private bake() {
    for (const [color, geos] of this.batches) {
      const mesh = new THREE.Mesh(mergeGeometries(geos), mat(color));
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    this.batches.clear();
  }

  private flat(geo: THREE.BufferGeometry, color: string, y: number, x = 0, z = 0, rot = 0) {
    const o = new THREE.Object3D();
    o.rotation.set(-Math.PI / 2, 0, rot);
    o.position.set(x, y, z);
    o.updateMatrix();
    this.batch(color, geo, o.matrix);
  }

  private ground() {
    this.flat(new THREE.CircleGeometry(120, 48), '#6DA642', -0.06);
    this.flat(new THREE.RingGeometry(ARENA_R - 1.2, ARENA_R + 5, 96), '#59616b', 0.02);
    this.flat(new THREE.RingGeometry(ARENA_R - 1.7, ARENA_R - 1.2, 96), '#e8dcc2', 0.03);
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      this.flat(new THREE.PlaneGeometry(0.25, 1.8), '#f4f1e6', 0.05, Math.cos(a) * (ARENA_R + 2), Math.sin(a) * (ARENA_R + 2), -a);
    }
    // Lanes from the plaza to each college, with a darker kerb underneath.
    for (let i = 0; i < 7; i++) {
      const a = baseAngle(i), r = (BASE_RING_R + 8) / 2 + 3;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      this.flat(new THREE.PlaneGeometry(BASE_RING_R - 3, 6.4), '#B7A685', 0.0, x, z, -a);
      this.flat(new THREE.PlaneGeometry(BASE_RING_R - 3, 5.6), '#D6C7A9', 0.02, x, z, -a);
      for (let k = 0; k < 9; k++) {
        const d = 13 + k * 2.6;
        this.flat(new THREE.PlaneGeometry(0.12, 5.6), '#c4b491', 0.03, Math.cos(a) * d, Math.sin(a) * d, -a);
      }
    }
    // Lighter mown patches break up the grass between the lanes.
    for (let i = 0; i < 7; i++) {
      const a = baseAngle(i) + Math.PI / 7;
      this.flat(new THREE.CircleGeometry(6.5, 28), '#7ab34c', -0.03, Math.cos(a) * 26, Math.sin(a) * 26);
      this.flat(new THREE.CircleGeometry(4, 28), '#85BD52', -0.02, Math.cos(a) * 26, Math.sin(a) * 26);
    }
    // Plaza with a 7-point compass, one point per college.
    this.flat(new THREE.CircleGeometry(12.2, 64), '#B7A685', 0.04);
    this.flat(new THREE.CircleGeometry(11.6, 64), '#D6C7A9', 0.05);
    this.flat(new THREE.RingGeometry(8.6, 9, 64), '#8B0000', 0.06);
    const star = new THREE.Shape();
    for (let i = 0; i < 14; i++) {
      const a = -baseAngle(0) + (i / 14) * Math.PI * 2, r = i % 2 ? 4.4 : 8.4;
      star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    this.flat(new THREE.ShapeGeometry(star), '#e9dcbf', 0.07);
    this.flat(new THREE.RingGeometry(4.2, 4.5, 48), '#F59E0B', 0.08);
  }

  private scenery() {
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, places: THREE.Matrix4[]) => {
      const mesh = new THREE.InstancedMesh(geo, m, places.length);
      places.forEach((p, i) => mesh.setMatrixAt(i, p));
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
    };
    const at = (x: number, y: number, z: number, s = 1, ry = 0) =>
      new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

    // Trees: solid ones inside the arena, plus decoration beyond the ring road.
    const trees: [number, number, number][] = TREES.map((t) => [t.x, t.z, 1]);
    for (let i = 0; i < 74; i++) {
      const a = i * 2.399, r = ARENA_R + 8 + ((i * 37) % 100) / 5;
      trees.push([Math.cos(a) * r, Math.sin(a) * r, 0.9 + ((i * 13) % 10) / 14]);
    }
    add(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 7), mat('#7c5230'), trees.map(([x, z, s]) => at(x, 0.8 * s, z, s)));
    add(new THREE.IcosahedronGeometry(1.45, 1), mat('#3f8f2f', { flatShading: true }), trees.map(([x, z, s], i) => at(x, 2.5 * s, z, s, i)));
    add(new THREE.IcosahedronGeometry(0.95, 1), mat('#63b03c', { flatShading: true }), trees.map(([x, z, s], i) => at(x - 0.25 * s, 3.5 * s, z + 0.2 * s, s, i * 2)));

    // Cover: clipped hedges in stone planters, exactly matching the collision boxes.
    for (const w of WALLS) {
      const box = (h: number, y: number, pad: number, color: string) =>
        this.batch(color, new THREE.BoxGeometry(w.hw * 2 - pad, h, w.hd * 2 - pad), at(w.x, y, w.z, 1, -w.rot));
      box(0.45, 0.22, 0, '#cbb994');
      box(0.8, 0.8, 0.22, '#3d8b34');
      box(0.12, 1.22, 0.4, '#5fae45');
    }

    // Lamp posts and maroon banners around the plaza.
    const lamps = Array.from({ length: 14 }, (_, i) => baseAngle(0) + ((i + 0.5) / 14) * Math.PI * 2);
    add(new THREE.CylinderGeometry(0.07, 0.1, 3, 6), mat('#39404a'), lamps.map((a) => at(Math.cos(a) * 12.4, 1.5, Math.sin(a) * 12.4)));
    add(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2c4' }), lamps.map((a) => at(Math.cos(a) * 12.4, 3.1, Math.sin(a) * 12.4)));
    add(new THREE.BoxGeometry(0.7, 1.3, 0.05), mat('#8B0000'), lamps.map((a) => at(Math.cos(a) * 12.4 + 0.42, 2.2, Math.sin(a) * 12.4)));
  }

  /** Painted isometric art, tilted to face the fixed camera and hinged on its front edge. */
  private standee(name: string, width: number, aspect: number, x: number, z: number) {
    const h = width * aspect, geo = new THREE.PlaneGeometry(width, h).translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: sprite(name), transparent: true, alphaTest: 0.35 }));
    m.quaternion.copy(this.view);
    m.position.set(x, 0.02, z);
    this.group.add(m);
  }

  private tower() {
    this.standee('tower', 10.4, 818 / 640, 0, TOWER_R + 0.4);
    this.beacon = new THREE.Group();
    this.beacon.position.set(0.25, 7.2, -6.4);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 15, 20, 1, true).translate(0, -7.5, 0).rotateZ(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffd873', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    );
    this.beacon.add(beam);
    this.group.add(this.beacon);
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
    const heights: Record<string, number> = { ccs: 477, coe: 496, csm: 414, ceba: 426, ced: 451, cass: 449, chs: 442 };
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1, 56), mat(c.glow, { transparent: true, opacity: 0.24, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(b.x, 0.09, b.z);
    this.group.add(pad);
    this.standee(`base-${id}`, 9.6, heights[id] / 512, b.x, b.z + BUILDING_R - 0.3);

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
    this.beacon.rotation.y = t * 0.9;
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
