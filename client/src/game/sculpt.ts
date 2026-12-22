import * as THREE from 'three';

export interface SculptArt { geo: THREE.BufferGeometry; map: THREE.Texture }

/** Reads a fighter written by scripts/sculpt, resting as drawn on the sheet. `closeUp` is the detailed lobby model. */
export async function loadSculpt(key: string, closeUp: boolean): Promise<SculptArt> {
  const [buf, map] = await Promise.all([
    fetch(`/assets/sculpt-${key}${closeUp ? '' : '-far'}.bin`).then((x) => { if (!x.ok) throw new Error(`sculpt-${key}: ${x.status}`); return x.arrayBuffer(); }),
    new THREE.TextureLoader().loadAsync(`/assets/sculpt-${key}.webp`),
  ]);
  map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
  const [n, ...counts] = new Uint32Array(buf, 0, 3);
  let o = 12;
  const take = <T,>(make: (b: ArrayBuffer, o: number, n: number) => T, count: number, size: number) => { const a = make(buf, o, count); o += count * size; return a; };
  const pos16 = take((b, a, c) => new Int16Array(b, a, c), n * 3, 2), uv = take((b, a, c) => new Uint16Array(b, a, c), n * 2, 2);
  const [solid, glass] = counts, index = take((b, a, k) => new Uint16Array(b, a, k), solid + glass, 2);
  const nor = take((b, a, c) => new Int8Array(b, a, c), n * 3, 1), col = take((b, a, c) => new Uint8Array(b, a, c), n * 4, 1);
  const surf = take((b, a, c) => new Uint8Array(b, a, c), n * 4, 1), bone = take((b, a, c) => new Uint8Array(b, a, c), n * 2, 1), share = take((b, a, c) => new Uint8Array(b, a, c), n, 1);
  const pos = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
  for (let i = 0; i < n * 3; i++) pos[i] = pos16[i] / 8000;
  for (let i = 0; i < n; i++) { si[i * 4] = bone[i * 2]; si[i * 4 + 1] = bone[i * 2 + 1]; sw[i * 4] = 255 - share[i]; sw[i * 4 + 1] = share[i]; }
  const geo = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries({
    position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3, true), uv: new THREE.BufferAttribute(uv, 2, true),
    paint: new THREE.BufferAttribute(col, 4, true), surf: new THREE.BufferAttribute(surf, 4, true),
    skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true),
  })) geo.setAttribute(k, a);
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.addGroup(0, solid, 0);
  if (glass) geo.addGroup(solid, glass, 1);
  return { geo, map };
}

/** Lit material: painted color with stylized AO shading, drawn-on artwork, gloss, glow, subtle ink contour and rim light. */
export function sculptMaterials(map: THREE.Texture, tint: { value: THREE.Color }) {
  const make = (glass: boolean) => {
    const m = new THREE.MeshStandardMaterial({ map, transparent: glass, depthWrite: !glass, opacity: glass ? 0.42 : 1 });
    m.onBeforeCompile = (s) => {
      s.uniforms.tint = tint;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 paint;\nattribute vec4 surf;\nvarying vec4 vPaint;\nvarying vec4 vSurf;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = vec4(pow(paint.rgb, vec3(2.2)), paint.a); vSurf = surf;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPaint;\nvarying vec4 vSurf;\nuniform vec3 tint;')
        .replace('#include <map_fragment>', 'vec4 art = texture2D(map, vMapUv);\nvec3 base = mix(vPaint.rgb, art.rgb, art.a);\nfloat shade = pow(vPaint.a, 1.32);\nvec3 shadowTint = vec3(shade * shade * 0.88, shade * shade * 0.90, shade * 0.98);\ndiffuseColor.rgb = base * mix(shadowTint, vec3(1.04), shade);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vSurf.x, 0.52, art.a);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
        .replace('#include <opaque_fragment>', `float ndv = saturate(dot(normal, normalize(vViewPosition)));
float rim = pow(1.0 - ndv, 2.8);
float glowAmt = max(vSurf.z, vSurf.w * art.a * 0.88);
${glass
  ? `outgoingLight = mix(outgoingLight, base * 1.15, 0.72);
outgoingLight += mix(base, vec3(1.0), 0.35) * rim * 0.75; // the lens keeps its own color
diffuseColor.a = min(0.88, diffuseColor.a + rim * 1.15);`
  : `float upRim = smoothstep(-0.1, 0.55, normal.y);
outgoingLight += base * rim * vec3(0.58, 0.80, 1.0) * (0.48 * upRim + 0.14) * shade;
float ink = smoothstep(0.28, 0.08, ndv) * (1.0 - glowAmt) * (1.0 - upRim * 0.45);
outgoingLight = mix(outgoingLight, base * vec3(0.16, 0.17, 0.24), ink * 0.62);
outgoingLight = mix(outgoingLight, base * 1.18, glowAmt);`}
outgoingLight += tint;
#include <opaque_fragment>`);
    };
    return m;
  };
  return [make(false), make(true)];
}
