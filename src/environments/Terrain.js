import * as THREE from 'three';
import { terrainH, HILLS, clearD, STEPS, pathX, pathY } from '../core/layout.js';
import { patch } from '../core/shared.js';
import glsl from '../shaders/terrain.glsl?raw';
import displace from '../shaders/displace.glsl?raw';
import { fbm, noise3, smooth } from '../core/noise.js';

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
  const flat = new Float32Array(q.lite ? 0 : n * 2); if (!q.lite) { for (let k = 0; k < n; k++) { flat[k * 2] = pos[k * 3]; flat[k * 2 + 1] = pos[k * 3 + 2]; } scarps(pos, nor, mask, W, R); }
  const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3), ma = new THREE.BufferAttribute(mask, 3), ga = new THREE.BufferAttribute(flat, 2);
  const soil = assets.tex.bake('soil'), rock = assets.tex.bake('rock');
  const litter = q.lite ? null : assets.tex.bake('litter'), near = { uPatch: { value: new THREE.Vector4(0, 0, 0, 0) } }; // x, z, half width, strength
  const make = (kind) => patch(new THREE.MeshStandardMaterial({ roughness: 1 }), 'terrain' + kind, (s) => {
    s.uniforms.tSoil = { value: soil.map }; s.uniforms.tSoilN = { value: soil.normalMap }; s.uniforms.tRock = { value: rock.map }; s.uniforms.tRockN = { value: rock.normalMap };
    if (litter) { s.uniforms.tSoilO = { value: soil.orm }; s.uniforms.tRockO = { value: rock.orm }; s.uniforms.tLitter = { value: litter.map }; s.uniforms.tLitterN = { value: litter.normalMap }; s.uniforms.tLitterO = { value: litter.orm }; s.uniforms.uPatch = near.uPatch; }
    if (kind === 'near') { Object.assign(s.uniforms, grid); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + NEAR_PARS + displace + NEAR_FN).replace('#include <beginnormal_vertex>', 'vec3 at; vec3 objectNormal; placeGround(at, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = at;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\n worldPosition = vec4(vBase, 1.0);\n#endif'); }
    else s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMask; varying vec3 vWp, vWn, vMask;' + (q.lite ? '' : ' attribute vec2 aG; varying vec2 vG;'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vWn = normal; vMask = aMask;' + (q.lite ? '' : ' vG = aG;'));
    s.fragmentShader = s.fragmentShader.replace('void main() {', (q.lite ? '' : displace) + glsl + (kind === 'near' || q.lite ? '\nvoid main() {' : '\nuniform vec4 uPatch; varying vec2 vG;\nvoid main() { vec2 off = abs(vG - uPatch.xy); if (max(off.x, off.y) < uPatch.z - 0.6) discard;'))
      .replace('#include <map_fragment>', 'Ground gr = shadeTerrain(length(vAir)); diffuseColor.rgb = gr.col;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gr.rough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * gr.nrm);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix(1.0, gr.ao, 0.7); reflectedLight.indirectSpecular *= gr.ao; reflectedLight.directDiffuse *= mix(1.0, gr.ao, 0.35);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += serpentLight(length(vAir));');
  });
  const mat = make('');
  const group = new THREE.Group(); group.name = 'terrain';
  const BX = 4, BZ = 9;
  for (let b = 0; b < BZ; b++) for (let a = 0; a < BX; a++) {
    const i0 = Math.round((C * a) / BX), i1 = Math.round((C * (a + 1)) / BX), j0 = Math.round((R * b) / BZ), j1 = Math.round((R * (b + 1)) / BZ), ix = [];
    const bb = new THREE.Box3();
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = j * W + i; ix.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { const k = (j * W + i) * 3; bb.expandByPoint(tmp.set(pos[k], pos[k + 1], pos[k + 2])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('aMask', ma); if (!q.lite) g.setAttribute('aG', ga);
    g.setIndex(new THREE.Uint32BufferAttribute(ix, 1)); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.receiveShadow = true; m.castShadow = Math.abs((xs[i0] + xs[i1]) / 2) < 200; group.add(m);
  }
  group.userData.update = () => {};
  if (q.disp) { // a finely cut square of ground that travels with the visitor and is really displaced
    const tex = (f) => { const d = new Float32Array(n * 4); for (let k = 0; k < n; k++) f(d, k * 4, k * 3); const t = new THREE.DataTexture(d, W, R + 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    const j1 = zs.findIndex((_, j) => Z0 + ((Z1 - Z0) * j) / R <= 620), j2 = zs.findIndex((_, j) => Z0 + ((Z1 - Z0) * j) / R < -720);
    grid = { uPatch: near.uPatch, tP: { value: tex((d, o, k) => { d[o] = pos[k]; d[o + 1] = pos[k + 1]; d[o + 2] = pos[k + 2]; d[o + 3] = mask[k + 2]; }) }, tQ: { value: tex((d, o, k) => { d[o] = nor[k]; d[o + 1] = nor[k + 1]; d[o + 2] = nor[k + 2]; }) }, uGX: { value: new THREE.Vector4(X, A, sh, C) }, uGZ: { value: new THREE.Vector4(Z0, (2.3 * j1 + (j2 - j1) + 2.6 * (R - j2)) / (Z0 - Z1), j1, j2) }, uGR: { value: R } };
    const [N, half] = q.disp, g = new THREE.PlaneGeometry(half * 2, half * 2, N, N).rotateX(-Math.PI / 2); g.deleteAttribute('uv'); g.deleteAttribute('normal');
    const m = new THREE.Mesh(g, make('near')); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; m.name = 'ground'; group.add(m); const cell = (half * 2) / N;
    group.userData.update = (p, on = true) => { const h = p.y - terrainH(p.x, p.z), k = on ? 1 - smooth(16, 26, h) : 0, u = near.uPatch.value; m.visible = k > 0; u.set(Math.round(p.x / cell) * cell, Math.round(p.z / cell) * cell, k > 0 ? half : -1, k); };
  }
  return group;
}
let grid = {};
// Scarps are not smooth: harder beds jut out and softer ones weather back. Moves the steep parts of the mesh
// along their own normals by up to three metres, then works out the normals again.
function scarps(pos, nor, mask, W, R) {
  for (let j = 1; j < R; j++) for (let i = 1; i < W - 1; i++) {
    const k = (j * W + i) * 3, s = 1 - nor[k + 1]; if (s < 0.30) continue; const x = pos[k], y = pos[k + 1], z = pos[k + 2], away = smooth(14, 40, Math.abs(x - pathX(z))) * mask[k + 2]; if (away <= 0) continue;
    const bed = (y + fbm(x * 0.012, z * 0.012, 2) * 14) / 11, f = bed - Math.floor(bed), jut = smooth(0, 0.18, f) * (1 - 0.7 * smooth(0.35, 1, f)) - 0.45, d = smooth(0.30, 0.52, s) * away * (jut * 3.0 + noise3(x * 0.055, y * 0.055, z * 0.055) * 3.4 + noise3(x * 0.021, y * 0.03, z * 0.021) * 3.0);
    pos[k] += nor[k] * d; pos[k + 1] += nor[k + 1] * d * 0.5; pos[k + 2] += nor[k + 2] * d;
  }
  nor.fill(0); const f = (a, b, c) => { const ax = pos[b] - pos[a], ay = pos[b + 1] - pos[a + 1], az = pos[b + 2] - pos[a + 2], bx = pos[c] - pos[a], by = pos[c + 1] - pos[a + 1], bz = pos[c + 2] - pos[a + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const k of [a, b, c]) { nor[k] += x; nor[k + 1] += y; nor[k + 2] += z; } };
  // rows run towards -z here, so this order faces up, as in the index below
  for (let j = 0; j < R; j++) for (let i = 0; i < W - 1; i++) { const k = (j * W + i) * 3, W3 = W * 3; f(k, k + 3, k + W3); f(k + 3, k + W3 + 3, k + W3); }
  for (let k = 0; k < nor.length; k += 3) { const l = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; nor[k] /= l; nor[k + 1] /= l; nor[k + 2] /= l; }
}
const NEAR_PARS = `uniform sampler2D tP, tQ, uNoise, tRockN; uniform vec4 uPatch, uGX, uGZ; uniform float uGR; varying vec3 vWp, vWn, vMask; vec3 vBase;
float vnoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 t = textureLod(uNoise, (i.xy + vec2(37.0, 239.0) * i.z + f.xy + 0.5) / 256.0, 0.0).rg; return mix(t.x, t.y, f.z); }
`;
// Finds the triangle of the coarse mesh under each fine vertex, so the two surfaces meet exactly at the border.
const NEAR_FN = `
void placeGround(out vec3 at, out vec3 nn) {
  vec2 g = uPatch.xy + position.xz; float fi = (asinh(g.x / uGX.x * uGX.z) / uGX.y + 1.0) * 0.5 * uGX.w, w = (uGZ.x - g.y) * uGZ.y, w1 = 2.3 * uGZ.z, w2 = w1 + uGZ.w - uGZ.z;
  float fj = w < w1 ? w / 2.3 : w < w2 ? uGZ.z + w - w1 : uGZ.w + (w - w2) / 2.6;
  ivec2 c = ivec2(clamp(floor(vec2(fi, fj)), vec2(0.0), vec2(uGX.w, uGR) - 1.0)); float x0 = sinh(uGX.y * (2.0 * float(c.x) / uGX.w - 1.0)) / uGX.z * uGX.x, x1 = sinh(uGX.y * (2.0 * float(c.x + 1) / uGX.w - 1.0)) / uGX.z * uGX.x;
  float u = (g.x - x0) / (x1 - x0), v = fj - float(c.y);
  vec4 a = texelFetch(tP, c, 0), b = texelFetch(tP, c + ivec2(1, 0), 0), d = texelFetch(tP, c + ivec2(0, 1), 0), e = texelFetch(tP, c + ivec2(1, 1), 0);
  vec3 na = texelFetch(tQ, c, 0).xyz, nb = texelFetch(tQ, c + ivec2(1, 0), 0).xyz, nd = texelFetch(tQ, c + ivec2(0, 1), 0).xyz, ne = texelFetch(tQ, c + ivec2(1, 1), 0).xyz;
  vec3 k = u + v < 1.0 ? vec3(1.0 - u - v, u, v) : vec3(u + v - 1.0, 1.0 - v, 1.0 - u); vec4 p = u + v < 1.0 ? a * k.x + b * k.y + d * k.z : e * k.x + b * k.y + d * k.z;
  nn = normalize(u + v < 1.0 ? na * k.x + nb * k.y + nd * k.z : ne * k.x + nb * k.y + nd * k.z); at = vBase = p.xyz; vWn = nn; vMask = vec3(400.0, 0.0, p.w);
  float edge = smoothstep(uPatch.z - 0.8, uPatch.z * 0.72, max(abs(position.x), abs(position.z))) * uPatch.w, cliff = smoothstep(0.30, 0.55, 1.0 - nn.y), amp = edge * p.w;
  if (amp > 0.0) { vec2 ru = vec2(abs(nn.x) > abs(nn.z) ? at.z : at.x, at.y) * 0.052 * 0.6; at.y += (groundRelief(at.xz).x - 0.015) * amp * (1.0 - cliff); at += nn * (textureLod(tRockN, ru, 3.5).a - 0.45) * 1.1 * amp * cliff; }
  vWp = at;
}
`;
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
