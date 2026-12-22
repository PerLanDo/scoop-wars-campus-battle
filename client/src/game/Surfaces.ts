import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Horizontal direction toward the sun, for painted shadows. */
export const SUN = { x: -0.77, z: 0.64 };
/** Seconds, for drifting cloud shadows and swaying leaves. */
export const clock = { value: 0 };
/** 1 for the full ground shading; the engine sets 0 on devices that cannot keep up. */
export const fine = { value: 1 };

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
function canvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = color ? 2 : 1; // the camera looks down steeply, so more would only cost speed
  return t;
}
const memo = <T>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };

/** Draws at every wrapped position, so the picture repeats without seams. */
const wrapped = (g: CanvasRenderingContext2D, S: number, x: number, y: number, r: number, draw: () => void) => {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    if (x + ox < -r || x + ox > S + r || y + oy < -r || y + oy > S + r) continue;
    g.save(); g.translate(x + ox, y + oy); draw(); g.restore();
  }
};

/** Large soft blotches, for patchy grass and clouds. */
const blotches = memo(() => canvas(256, 256, (g) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 150; i++) {
    const r = 14 + rnd() * 44, light = rnd() > 0.5;
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, r);
    fill.addColorStop(0, light ? '#ffffff38' : '#00000038'); fill.addColorStop(1, light ? '#fff0' : '#0000');
    wrapped(g, 256, rnd() * 256, rnd() * 256, r, () => { g.fillStyle = fill; g.fillRect(-r, -r, r * 2, r * 2); });
  }
}, false));

// Detail pictures are mid-grey on average: they multiply the surface color by up to 2.
const DETAIL = {
  grass: memo(() => canvas(512, 512, (g) => {
    g.fillStyle = '#5a5f4c'; g.fillRect(0, 0, 512, 512);
    g.lineCap = 'round';
    for (let i = 0; i < 15000; i++) {
      const k = i / 15000, v = 88 + k * 52 + rnd() * 34, a = rnd() * 6.3, len = 4 + rnd() * 8, dry = rnd() > 0.93;
      g.strokeStyle = dry ? `rgb(${v * 1.25},${v * 1.1},${v * 0.75})` : `rgb(${v * (0.86 + rnd() * 0.22)},${v},${v * (0.7 + rnd() * 0.25)})`;
      g.lineWidth = 0.9 + rnd() * 0.9;
      wrapped(g, 512, rnd() * 512, rnd() * 512, 24, () => { g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, 2, len, 5 * (rnd() - 0.5)); g.stroke(); });
    }
  })),
  asphalt: memo(() => canvas(256, 256, (g) => {
    g.fillStyle = '#828282'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) { const v = 85 + rnd() * 100; g.fillStyle = `rgb(${v},${v},${v * 1.02})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
    g.strokeStyle = '#4a4a4a90'; g.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) { let x = 40 + rnd() * 160, y = 40 + rnd() * 160; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo((x += rnd() * 14 - 5), (y += rnd() * 14 - 7)); g.stroke(); }
  })),
  /** 4 by 2 rows of staggered slabs. */
  paver: memo(() => canvas(512, 512, (g) => {
    g.fillStyle = '#5c564c'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) {
      const h = 512 / 6, x = c * 128 + (r % 2) * 64, y = r * h, id = ((c + 4) % 4) + r * 4, v = 118 + ((id * 37) % 11) * 3.6, warm = ((id * 5) % 7);
      g.fillStyle = `rgb(${v + warm},${v},${v - warm})`; g.fillRect(x + 3, y + 3, 122, h - 6);
      g.fillStyle = '#ffffff30'; g.fillRect(x + 3, y + 3, 122, 3); g.fillRect(x + 3, y + 3, 3, h - 6); // lit edges
      g.fillStyle = '#00000030'; g.fillRect(x + 3, y + h - 6, 122, 3); g.fillRect(x + 122, y + 3, 3, h - 6);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() > 0.5 ? '#ffffff1c' : '#00000022'; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3); }
  })),
  stone: memo(() => canvas(256, 256, (g) => {
    g.fillStyle = '#828282'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { const r = 2 + rnd() * 12; wrapped(g, 256, rnd() * 256, rnd() * 256, r, () => { g.fillStyle = i % 2 ? '#ffffff0a' : '#0000000c'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }); }
    for (let i = 0; i < 3500; i++) { g.fillStyle = rnd() > 0.5 ? '#ffffff20' : '#00000026'; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd(), 1 + rnd()); }
  })),
  leaf: memo(() => canvas(256, 256, (g) => {
    g.fillStyle = '#3c4436'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const v = 60 + (i / 900) * 105 + rnd() * 30; wrapped(g, 256, rnd() * 256, rnd() * 256, 14, () => { g.rotate(rnd() * 6.3); g.fillStyle = `rgb(${v * 0.95},${v},${v * 0.75})`; g.beginPath(); g.ellipse(0, 0, 9, 4.2, 0, 0, 7); g.fill(); }); }
  })),
};
export type Kind = keyof typeof DETAIL;
/** Meters covered by one repeat of each picture. */
const SIZE: Record<Kind, number> = { grass: 6, asphalt: 3.5, paver: 4.4, stone: 3, leaf: 2.2 };

/** Lit ground or masonry with close-up detail. Texture coordinates are meters. */
export function surface(kind: Kind, color: string) {
  const m = new THREE.MeshLambertMaterial({ color });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { detail: { value: DETAIL[kind]() }, blotches: { value: blotches() }, clock, fine });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vD; varying vec3 vW;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvD = uv / ${SIZE[kind].toFixed(2)}; vW = (modelMatrix * vec4(position, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vD; varying vec3 vW;\nuniform sampler2D detail, blotches; uniform float clock, fine;')
      .replace('#include <map_fragment>', `
        vec3 grain = texture2D(detail, vD).rgb * 4.6; // the pictures are stored for the eye; 4.6 brings mid grey back to 1
        float patches = 0.5, small = 0.5, cloud = 0.75;
        ${kind === 'grass' ? 'patches = texture2D(blotches, vW.xz * 0.021).r; small = patches;' : ''}
        if (fine > 0.5) {
          small = texture2D(blotches, vW.zx * 0.093 + 0.37).r;
          cloud = smoothstep(0.42, 0.62, texture2D(blotches, vW.xz * 0.0085 + clock * vec2(0.0045, 0.002)).r);
          ${kind === 'grass' ? 'grain = mix(grain, texture2D(detail, vD.yx * 0.43 + 0.21).rgb * 4.6, 0.38); // a second scale hides the repeat' : ''}
        }
        ${kind === 'grass' ? `grain *= mix(vec3(0.78, 0.86, 0.72), vec3(1.26, 1.16, 1.02), smoothstep(0.3, 0.7, patches * 0.6 + small * 0.4));` : `grain *= 0.91 + small * 0.18;`}
        ${kind === 'asphalt' ? 'float ring = length(vW.xz); grain *= 1.0 - 0.13 * (smoothstep(0.55, 0.0, abs(abs(ring - 46.0) - 1.0)) + smoothstep(0.55, 0.0, abs(abs(ring - 46.0) - 2.1)));' : ''}
        diffuseColor.rgb *= grain * mix(0.8, 1.06, cloud);`);
  };
  m.customProgramCacheKey = () => `surface-${kind}`;
  return m;
}

/** Painted walls and props: fine grain, and grime where they meet the ground. */
export function wallMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.detail = { value: DETAIL.stone() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vD; varying float vH;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvec3 an = abs(normal); vD = (an.y > 0.7 ? position.xz : an.x > an.z ? position.zy : position.xy) / 2.2; vH = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vD; varying float vH;\nuniform sampler2D detail;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, texture2D(detail, vD).r * 4.6, 0.75) * mix(0.66, 1.0, smoothstep(-0.1, 1.3, vH));');
  };
  m.customProgramCacheKey = () => 'wall';
  return m;
}
/** Window bands: separate panes reflecting the sky, some with the lights on. */
export function glassMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvD = vec3(abs(normal.x) > 0.5 ? position.z : position.x, position.y, abs(normal.x) > 0.5 ? 3.0 : 7.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cell = vec2(vD.x / 0.36, vD.y / 1.1); vec2 q = fract(cell);
        float h = fract(sin(dot(floor(cell) + floor(vD.z + 0.5), vec2(12.99, 78.23))) * 43758.5);
        vec3 sky = mix(vec3(0.030, 0.052, 0.085), vec3(0.25, 0.40, 0.56), smoothstep(0.25, 1.0, q.y + q.x * 0.25 + h * 0.3 - 0.2) * 0.75);
        vec3 lit = mix(diffuseColor.rgb, vec3(1.0, 0.76, 0.42), 0.35) * (0.7 + 0.3 * q.y);
        diffuseColor.rgb = mix(sky, lit, step(0.66, h)) * smoothstep(0.0, 0.1, min(q.x, 1.0 - q.x));`);
  };
  m.customProgramCacheKey = () => 'glass';
  return m;
}

export const blob = memo(() => canvas(64, 64, (g) => {
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, '#fff'); f.addColorStop(0.45, '#ffffffb0'); f.addColorStop(1, '#fff0');
  g.fillStyle = f; g.fillRect(0, 0, 64, 64);
}));
/** For flat patches of shade under things. */
export const softShadow = (opacity: number) => new THREE.MeshBasicMaterial({ map: blob(), color: '#0a1206', transparent: true, opacity, depthWrite: false });

const leaves = memo(() => canvas(128, 128, (g) => {
  for (let i = 0; i < 120; i++) {
    const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 50, v = 130 + rnd() * 125;
    g.save(); g.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); g.rotate(a + rnd() * 1.6 - 0.8);
    g.fillStyle = `rgb(${v * 0.94},${v},${v * 0.72})`;
    g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -8.5, 14, 0); g.quadraticCurveTo(0, 8.5, -13, 0); g.fill();
    g.strokeStyle = '#00000028'; g.beginPath(); g.moveTo(-12, 0); g.lineTo(13, 0); g.stroke(); g.restore();
  }
}));
const blades = memo(() => canvas(128, 64, (g) => {
  for (let i = 0; i < 26; i++) {
    const x = 14 + rnd() * 100, h = 26 + rnd() * 34, lean = (rnd() - 0.5) * 30, v = 120 + rnd() * 120;
    g.fillStyle = `rgb(${v * 0.92},${v},${v * 0.6})`;
    g.beginPath(); g.moveTo(x - 3, 64); g.quadraticCurveTo(x, 64 - h * 0.6, x + lean, 64 - h); g.quadraticCurveTo(x + 3, 64 - h * 0.5, x + 3, 64); g.fill();
  }
}));

/** Cut-out leaves or grass, lit by their given normals from both sides and stirred by the wind. */
function foliage(map: THREE.Texture, sway: number) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat w = clock * 1.7 + instanceMatrix[3].x * 0.4 + position.x * 1.3; transformed.xz += vec2(sin(w), cos(w * 0.8)) * ${sway.toFixed(3)} * position.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => `foliage${sway}`;
  return m;
}
const paint = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number, i: number) => THREE.Color) => {
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) f(p.getX(i), p.getY(i), p.getZ(i), i).toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
};

/** One leafy tree, about 4.3 m tall: bark, a dark inner mass, and leaf clusters over it. */
export function tree() {
  const BLOBS = [[0, 2.55, 0, 1.12], [0.8, 2.3, 0.35, 0.78], [-0.78, 2.45, -0.3, 0.8], [0.12, 3.35, 0.05, 0.86], [-0.3, 2.3, 0.8, 0.72], [0.3, 2.4, -0.82, 0.74]];
  const dark = new THREE.Color('#1c3a14'), low = new THREE.Color('#35602a'), high = new THREE.Color('#a3c062'), c = new THREE.Color();
  const core = mergeGeometries(BLOBS.map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r * 0.68, 1).translate(x, y, z)));
  paint(core, (_x, y) => c.copy(dark).lerp(low, Math.min(1, Math.max(0, (y - 1.7) / 2))));
  const cards: THREE.BufferGeometry[] = [], mid = new THREE.Vector3(0, 2.2, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < 84; i++) {
    const [x, y, z, r] = BLOBS[i % BLOBS.length], a = i * 2.4, h = 1 - ((i * 0.618) % 1) * 1.45, s = Math.sqrt(1 - h * h);
    n.set(Math.cos(a) * s, h, Math.sin(a) * s);
    const g = new THREE.PlaneGeometry(1.25, 1.25);
    q.setFromUnitVectors(up, n.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5)).normalize());
    g.rotateZ(rnd() * 6.3).applyQuaternion(q).translate(x + n.x * r * 0.8, y + n.y * r * 0.8, z + n.z * r * 0.8);
    const out = new THREE.Vector3().fromBufferAttribute(g.attributes.position, 0).add(new THREE.Vector3().fromBufferAttribute(g.attributes.position, 3)).multiplyScalar(0.5).sub(mid).normalize(), nor = g.attributes.normal;
    for (let k = 0; k < 4; k++) nor.setXYZ(k, out.x, out.y, out.z);
    const tone = 0.82 + rnd() * 0.36;
    cards.push(paint(g, (_x, y2) => c.copy(low).lerp(high, Math.min(1, Math.max(0, (y2 - 1.6) / 2.6))).multiplyScalar(tone)));
  }
  const limb = (r0: number, r1: number, h: number, tilt: number, turn: number, y: number) => new THREE.CylinderGeometry(r0, r1, h, 7).translate(0, h / 2, 0).rotateZ(tilt).rotateY(turn).translate(0, y, 0);
  const trunk = mergeGeometries([limb(0.17, 0.27, 2, 0, 0, 0), limb(0.27, 0.42, 0.28, 0, 0, 0), limb(0.06, 0.12, 1.1, 0.7, 0.4, 1.3), limb(0.06, 0.12, 1.1, -0.75, 1.3, 1.4), limb(0.06, 0.11, 1, 0.7, 3.4, 1.5)]);
  return {
    trunk, core, leaves: mergeGeometries(cards),
    bark: new THREE.MeshLambertMaterial({ color: '#6a4a33' }), inner: new THREE.MeshLambertMaterial({ vertexColors: true }), leaf: foliage(leaves(), 0.012),
  };
}
/** Three crossed cards of long grass. */
export function tuft() {
  const c = new THREE.Color();
  const geo = mergeGeometries([0, 1.05, 2.1].map((a) => {
    const g = new THREE.PlaneGeometry(0.62, 0.36).translate(0, 0.17, 0).rotateY(a), nor = g.attributes.normal;
    for (let k = 0; k < 4; k++) nor.setXYZ(k, 0, 1, 0);
    return paint(g, (_x, y) => c.set(y > 0.2 ? '#b4cc6e' : '#7d9c48'));
  }));
  return { geo, mat: foliage(blades(), 0.12) };
}
