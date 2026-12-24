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
    m.normalScale.set(normal, normal);
    m.name = name; m.userData.uvScale = scale;
    if (interior) patch(m, 'int' + interior.join(), (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', AMB.replace('AMB_D', interior[0].toFixed(3)).replace('AMB_S', interior[1].toFixed(3)));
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
