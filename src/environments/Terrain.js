import * as THREE from 'three';
import { terrainH, HILLS, clearD, STEPS, pathX, pathY } from '../core/layout.js';
import { patch } from '../core/shared.js';
import glsl from '../shaders/terrain.glsl?raw';

export const ridgeCurve = new THREE.CatmullRomCurve3(HILLS.map((h) => new THREE.Vector3(h.x, h.y, h.z)), false, 'centripetal');

export function buildTerrain(assets, q) {
  const C = q.cols, R = q.rows, X = 1500, Z0 = 1250, Z1 = -1400, A = 4.1, sh = Math.sinh(A);
  const xs = new Float32Array(C + 1), zs = new Float32Array(R + 1);
  for (let i = 0; i <= C; i++) xs[i] = (Math.sinh(A * ((2 * i) / C - 1)) / sh) * X;
  // rows are denser along the walked route
  { let acc = 0; const w = []; for (let j = 0; j <= R; j++) { const z = Z0 + ((Z1 - Z0) * j) / R; w.push(acc); acc += z > 620 ? 2.3 : z < -720 ? 2.6 : 1; } for (let j = 0; j <= R; j++) zs[j] = Z0 + ((Z1 - Z0) * w[j]) / w[R]; }
  const n = (C + 1) * (R + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mask = new Float32Array(n * 3);
  const samples = ridgeCurve.getSpacedPoints(260);
  for (let j = 0, k = 0; j <= R; j++) for (let i = 0; i <= C; i++, k++) {
    const x = xs[i], z = zs[j]; pos[k * 3] = x; pos[k * 3 + 1] = terrainH(x, z); pos[k * 3 + 2] = z;
    let best = 1e9, bt = 0;
    if (x < 160 && x > -760 && z < 560) for (let s = 0; s <= 260; s++) { const dx = samples[s].x - x, dz = samples[s].z - z, d = dx * dx + dz * dz; if (d < best) { best = d; bt = s / 260; } }
    mask[k * 3] = Math.min(Math.sqrt(best), 400); mask[k * 3 + 1] = bt; mask[k * 3 + 2] = THREE.MathUtils.smoothstep(clearD(x, z), -0.5, 7);
  }
  const W = C + 1;
  meshH = (x, z) => { // height of the drawn surface, which is coarser than terrainH far from the path
    const f = ((Math.asinh((x / X) * sh) / A + 1) / 2) * C, i = Math.min(C - 1, Math.max(0, Math.floor(f))); let a = 0, b = R; while (b - a > 1) { const m = (a + b) >> 1; if (zs[m] > z) a = m; else b = m; }
    const u = f - i, v = (z - zs[a]) / (zs[a + 1] - zs[a]), h = (p, q) => pos[(q * W + p) * 3 + 1]; return (h(i, a) * (1 - u) + h(i + 1, a) * u) * (1 - v) + (h(i, a + 1) * (1 - u) + h(i + 1, a + 1) * u) * v; };
  for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) {
    const k = j * W + i, l = Math.max(i - 1, 0) + j * W, r = Math.min(i + 1, C) + j * W, u = i + Math.max(j - 1, 0) * W, d = i + Math.min(j + 1, R) * W;
    const gx = (pos[r * 3 + 1] - pos[l * 3 + 1]) / (pos[r * 3] - pos[l * 3]), gz = (pos[d * 3 + 1] - pos[u * 3 + 1]) / (pos[d * 3 + 2] - pos[u * 3 + 2]), L = Math.hypot(gx, 1, gz);
    nor[k * 3] = -gx / L; nor[k * 3 + 1] = 1 / L; nor[k * 3 + 2] = -gz / L;
  }
  const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3), ma = new THREE.BufferAttribute(mask, 3);
  const soil = assets.tex.bake('soil'), rock = assets.tex.bake('rock');
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 1 }), 'terrain', (s) => {
    s.uniforms.tSoil = { value: soil.map }; s.uniforms.tSoilN = { value: soil.normalMap }; s.uniforms.tRock = { value: rock.map }; s.uniforms.tRockN = { value: rock.normalMap };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMask; varying vec3 vWp, vWn, vMask;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vWn = normal; vMask = aMask;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', glsl + '\nvoid main() {')
      .replace('#include <map_fragment>', 'Ground gr = shadeTerrain(length(vAir)); diffuseColor.rgb = gr.col;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gr.rough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * gr.nrm);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += serpentLight(length(vAir));');
  });
  const group = new THREE.Group(); group.name = 'terrain';
  const BX = 4, BZ = 9;
  for (let b = 0; b < BZ; b++) for (let a = 0; a < BX; a++) {
    const i0 = Math.round((C * a) / BX), i1 = Math.round((C * (a + 1)) / BX), j0 = Math.round((R * b) / BZ), j1 = Math.round((R * (b + 1)) / BZ), ix = [];
    const bb = new THREE.Box3();
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = j * W + i; ix.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { const k = (j * W + i) * 3; bb.expandByPoint(tmp.set(pos[k], pos[k + 1], pos[k + 2])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('aMask', ma);
    g.setIndex(new THREE.Uint32BufferAttribute(ix, 1)); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.receiveShadow = true; m.castShadow = Math.abs((xs[i0] + xs[i1]) / 2) < 200; group.add(m);
  }
  return group;
}
const tmp = new THREE.Vector3();
export let meshH = terrainH;

// Stone-paved strip that follows the route wherever there are no steps
export function pathStrip(z0, z1, half, lift = 0.02, step = 1.5) {
  const pos = [], uv = [], nor = [], n = Math.ceil((z0 - z1) / step); let len = 0, prev;
  const row = [];
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n, x = pathX(z), y = pathY(z) + lift, dx = pathX(z - 0.5) - pathX(z + 0.5), l = Math.hypot(dx, 1), px = 1 / l, pz = dx / l;
    if (prev) len += Math.hypot(x - prev[0], z - prev[1], y - prev[2]); prev = [x, z, y];
    row.push([x, y, z, px, pz, len]);
  }
  for (let i = 0; i < n; i++) {
    const v = (r, s) => { pos.push(r[0] + r[3] * half * s, r[1], r[2] + r[4] * half * s); uv.push(s * half * 0.22, r[5] * 0.22); nor.push(0, 1, 0); };
    const a = row[i], b = row[i + 1]; v(a, -1); v(a, 1); v(b, 1); v(a, -1); v(b, 1); v(b, -1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.userData.keepUV = true; return g;
}
export { STEPS };
