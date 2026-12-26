// Materials, optional external models, and an IndexedDB cache for sculpted meshes.
import * as THREE from 'three';
import { TextureManager } from './TextureManager.js';
import { loadModels } from './ModelLoader.js';
import { G, patch } from '../core/shared.js';

const DB = 'tirumala', STORE = 'kv';
let dbp;
const db = () => (dbp ??= new Promise((ok) => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null);
    setTimeout(() => ok(null), 1500);
  } catch { ok(null); }
}));
export const store = {
  async get(k) {
    const d = await db(); if (!d) return undefined;
    return new Promise((ok) => { try { const r = d.transaction(STORE).objectStore(STORE).get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); } catch { ok(undefined); } });
  },
  async set(k, v) { const d = await db(); if (!d) return; await new Promise((ok) => { try { const t = d.transaction(STORE, 'readwrite'); t.oncomplete = t.onerror = t.onabort = ok; t.objectStore(STORE).put(v, k); } catch { ok(); /* private browsing: nothing is kept */ } }); },
};

// strength of the close-up grain for each baked material
const DETAIL = { granite: 0.7, ashlar: 0.75, plaster: 0.55, paving: 0.6, carved: 0.6, rock: 0.9, bark: 0.5, gold: 0.14, goldCarved: 0.14 };
// how deep the relief looks, in metres, when parallax is on
const DEPTH = { ashlar: 0.035, paving: 0.028, carved: 0.03, rock: 0.22, goldCarved: 0.025, granite: 0.012, plaster: 0.01 };
const AMB = '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= AMB_D; reflectedLight.indirectSpecular *= AMB_S;';

export class AssetManager {
  constructor(renderer, q) { this.tex = new TextureManager(renderer, q); this.q = q; this.mats = {}; this.models = {}; }
  async loadExternal() { this.models = await loadModels(); return Object.keys(this.models).length; }

  // interior: rooms that daylight cannot reach keep only a trace of sky light
  pbr(name, tex, o = {}) {
    if (this.mats[name]) return this.mats[name];
    const t = this.tex.bake(tex), { interior, scale = 1, normal = 1, ...rest } = o;
    const m = new THREE.MeshStandardMaterial({
      map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, metalnessMap: t.orm, aoMap: t.orm,
      roughness: 1, metalness: 1, vertexColors: true, ...rest,
    });
    if (this.q.lite && rest.map === null && t.shade) m.map = t.shade;
    m.normalScale.set(normal, normal);
    m.name = name; m.userData.uvScale = scale;
    const deep = this.q.depth ? DEPTH[tex] ?? 0 : 0, det = this.q.detail ? DETAIL[tex] ?? 0 : 0, grain = det ? this.tex.bake('granite').normalMap : null, out = !interior && !/gold|silk/i.test(tex);
    if (interior || det || deep) patch(m, `pbr${interior ?? ''}|${det}|${out}|${deep}`, (s) => {
      let f = s.fragmentShader; if (interior) f = f.replace('#include <lights_fragment_end>', AMB.replace('AMB_D', interior[0].toFixed(3)).replace('AMB_S', interior[1].toFixed(3)));
      if (det) { // close up: a finer grain over the baked relief. At any distance: weathering in world space, which also hides tiling
        s.uniforms.tGrain = { value: grain };
        f = f.replace('#include <common>', '#include <common>\nuniform sampler2D tGrain;').replace('#include <color_fragment>', `#include <color_fragment>
          float wetK = 0.0; { vec3 wp = cameraPosition + vAir; float w1 = vnoise(wp * 0.31) * 0.6 + vnoise(wp * 1.3) * 0.4; diffuseColor.rgb *= 0.80 + 0.40 * w1;
          ${out ? 'float run = smoothstep(0.52, 0.86, vnoise(vec3(wp.x * 2.6, wp.y * 0.22, wp.z * 2.6)) * 0.7 + w1 * 0.3); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.63, 0.58), run); wetK = wetness(wp); diffuseColor.rgb *= 1.0 - 0.42 * wetK;' : ''} }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.22, wetK * 0.85);')
          .replace('#include <normal_fragment_maps>', `vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0; mapN.xy *= normalScale;
          vec2 gu = vNormalMapUv * 6.7, gx = dFdx(gu), gy = dFdy(gu); float nearBy = 1.0 - smoothstep(4.0, 24.0, length(vAir)); if (nearBy > 0.0) mapN.xy += (textureGrad(tGrain, gu, gx, gy).xy * 2.0 - 1.0) * ${det.toFixed(2)} * nearBy;
          normal = normalize(tbn * mapN);`); }
      if (deep) f = f.replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>
          vec2 flatUv() { return vNormalMapUv; }
          vec2 pUv;
          #define vMapUv pUv
          #define vNormalMapUv pUv
          #define vRoughnessMapUv pUv
          #define vMetalnessMapUv pUv
          #define vAoMapUv pUv`)
        .replace('void main() {', `// Parallax: follow the eye ray down into the height map kept in the normal map's alpha, so that joints,
          // chisel work and strata have depth and hide one another.
          void sink() {
            vec2 uv = flatUv(); pUv = uv; float dist = length(vAir), amt = 1.0 - smoothstep(9.0, 22.0, dist); vec2 gx = dFdx(uv), gy = dFdy(uv); if (amt <= 0.0) return;
            vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), N = normalize(vNormal), a = cross(q1, N), b = cross(N, q0), V = normalize(vViewPosition);
            float det = dot(q0, a); if (abs(det) < 1e-12) return; vec3 T = (a * gx.x + b * gy.x) / det, B = (a * gx.y + b * gy.y) / det; float nv = max(abs(dot(V, N)), 0.22); vec3 Vt = V - N * dot(V, N);
            vec2 dir = -vec2(dot(Vt, T), dot(Vt, B)) / nv * ${deep.toFixed(3)} * amt; float n = mix(22.0, 9.0, nv), st = 1.0 / n, d = 0.0, h = 0.0, ph = 0.0;
            for (int i = 0; i < 22; i++) { h = 1.0 - textureGrad(normalMap, uv + dir * d, gx, gy).a; if (h <= d || d >= 1.0) break; ph = h; d += st; }
            float after = h - d, before = ph - d + st; d -= st * clamp(after / min(after - before, -1e-4), 0.0, 1.0); pUv = uv + dir * d;
          }
          void main() { sink();`);
      s.fragmentShader = f;
    });
    return (this.mats[name] = m);
  }
  plain(name, o, interior) {
    if (this.mats[name]) return this.mats[name];
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); m.name = name;
    if (interior) patch(m, 'pint' + interior.join(), (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', AMB.replace('AMB_D', interior[0].toFixed(3)).replace('AMB_S', interior[1].toFixed(3)));
    });
    return (this.mats[name] = m);
  }
  library() {
    this.pbr('granite', 'granite', { scale: 0.5 });
    this.pbr('ashlar', 'ashlar', { scale: 0.28, normal: 1.2 });
    this.pbr('plaster', 'plaster', { scale: 0.22 });
    this.pbr('paving', 'paving', { scale: 0.22 });
    this.pbr('carved', 'carved', { scale: 0.5, normal: 1.3 });
    this.pbr('carvedPlaster', 'carved', { scale: 0.42, normal: 1.5, map: null, color: 0xd9c9a4 });
    this.pbr('gold', 'gold', { scale: 0.8, envMapIntensity: 1.25 });
    this.pbr('goldCarved', 'goldCarved', { scale: 0.55, normal: 1.35, envMapIntensity: 1.25 });
    this.pbr('silver', 'carved', { scale: 0.55, map: null, color: 0xcfd0cd, metalnessMap: null, metalness: 1, roughnessMap: null, roughness: 0.36, normal: 1.3 });
    this.pbr('rock', 'rock', { scale: 0.12, normal: 1.6 });
    this.plain('bronze', { color: 0x8a5a26, metalness: 1, roughness: 0.38 });
    this.plain('brass', { color: 0xd39a3c, metalness: 1, roughness: 0.26 });
    this.plain('paint', { roughness: 0.6 });
    this.plain('dark', { color: 0x0b0907, roughness: 1 });
    // interiors
    this.pbr('inStone', 'ashlar', { scale: 0.3, normal: 1.2, interior: [0.09, 0.06], color: 0xb8a48c });
    this.pbr('inCarved', 'carved', { scale: 0.5, normal: 1.4, interior: [0.09, 0.06] });
    this.pbr('inFloor', 'paving', { scale: 0.25, roughness: 0.45, interior: [0.08, 0.08], color: 0x8d8074 });
    this.pbr('inGold', 'goldCarved', { scale: 0.55, normal: 1.3, interior: [0.05, 1], envMapIntensity: 0.55 });
    this.pbr('inGoldPlain', 'gold', { scale: 1.6, interior: [0.05, 1], envMapIntensity: 0.6 });
    this.plain('inBrass', { color: 0xe0a243, metalness: 1, roughness: 0.24, envMapIntensity: 0.6 }, [0.05, 1]);
    return this.mats;
  }
  // Interior gold reflects a warm lamp-lit room rather than the open sky.
  setInteriorEnv(env) {
    for (const k of ['inGold', 'inGoldPlain', 'inBrass']) this.mats[k].envMap = env;
    this.interiorEnv = env;
  }
}
export { G };
