// A devotional representation of Sri Venkateswara, standing in samabhanga: dark stone, four arms,
// chakra and shankha in the upper hands, lower right hand in varada, lower left resting at the
// thigh (katyavalambita), the broad white Namam, kirita crown, silk and flower garlands.
// It is an artist's interpretation of published iconography, not a copy of the sanctum image,
// which is never photographed. Nothing on the figure is animated.
import * as THREE from 'three';
import { M, lathe, spline, tube, Builder } from '../core/geo.js';
import { sculpt, smin, ell, cap, rbox } from '../core/sdf.js';
import { patch } from '../core/shared.js';
import { rng } from '../core/noise.js';
import { kuduFine } from './Architecture.js';
const kudu = () => kuduFine(true);
import { petalGeo } from './AnandaNilayam.js';

const RA = [[-0.265, 1.645, 0], [-0.39, 1.31, 0.03], [-0.375, 1.02, 0.20]]; // lower right arm (viewer's left)
const LA = [[0.265, 1.645, 0], [0.43, 1.33, 0.02], [0.262, 1.075, 0.215]];
const RU = [[-0.27, 1.64, -0.03], [-0.485, 1.47, -0.05], [-0.49, 1.80, 0.05]];
const LU = [[0.27, 1.64, -0.03], [0.485, 1.47, -0.05], [0.49, 1.80, 0.05]];

const body = (x, y, z) => {
  const ax = Math.abs(x);
  let d = cap(x, y, z, [0, 1.6, -0.01], [0, 1.82, 0.005], 0.082, 0.07);
  d = smin(d, ell(x, y, z, 0, 1.5, 0, 0.245, 0.2, 0.145), 0.09); d = smin(d, cap(ax, y, z, [0.05, 1.655, 0], [0.255, 1.635, 0], 0.085, 0.08), 0.07);
  d = smin(d, ell(ax, y, z, 0.105, 1.53, 0.085, 0.1, 0.085, 0.06), 0.06);
  d = smin(d, ell(x, y, z, 0, 1.25, 0.01, 0.17, 0.2, 0.125), 0.11); d = smin(d, ell(x, y, z, 0, 1.04, 0, 0.215, 0.14, 0.15), 0.08);
  const arm = (P, r0, r1, r2) => Math.min(cap(x, y, z, P[0], P[1], r0, r1), cap(x, y, z, P[1], P[2], r1, r2));
  let a = Math.min(arm(RU, 0.066, 0.052, 0.036), arm(LU, 0.066, 0.052, 0.036)); a = Math.min(a, ell(ax, y, z, 0.49, 1.84, 0.055, 0.038, 0.05, 0.04));
  // two raised fingers that hold the emblems
  a = smin(a, Math.min(cap(ax, y, z, [0.475, 1.86, 0.065], [0.472, 1.925, 0.06], 0.013, 0.01), cap(ax, y, z, [0.503, 1.86, 0.065], [0.507, 1.925, 0.06], 0.013, 0.01)), 0.012);
  a = Math.min(a, arm(RA, 0.075, 0.056, 0.04), arm(LA, 0.075, 0.056, 0.04));
  return smin(d, a, 0.045);
};
const head = (x, y, z) => {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 1.965, 0.02, 0.108, 0.142, 0.122); d = smin(d, ell(x, y, z, 0, 1.885, 0.055, 0.078, 0.066, 0.076), 0.05); // jaw
  d = smin(d, ell(x, y, z, 0, 1.845, 0.108, 0.026, 0.02, 0.022), 0.03); d = smin(d, ell(ax, y, z, 0.052, 1.915, 0.095, 0.036, 0.034, 0.034), 0.035); // chin, cheeks
  d = smin(d, cap(x, y, z, [0, 1.99, 0.135], [0, 1.922, 0.163], 0.0095, 0.0145), 0.022); d = smin(d, ell(ax, y, z, 0.0145, 1.917, 0.15, 0.0105, 0.009, 0.012), 0.008); // nose
  d = smin(d, ell(x, y, z, 0, 1.887, 0.133, 0.031, 0.0075, 0.012), 0.008); d = smin(d, ell(x, y, z, 0, 1.873, 0.131, 0.024, 0.0085, 0.012), 0.006); // lips, faint smile
  d = smin(d, cap(ax, y, z, [0.031, 1.8885, 0.126], [0.037, 1.892, 0.12], 0.004), 0.008);
  d = smin(d, cap(ax, y, z, [0.016, 2.0, 0.142], [0.066, 2.006, 0.112], 0.007, 0.004), 0.016); // brow
  d = smin(d, ell(ax, y, z, 0.043, 1.968, 0.118, 0.026, 0.013, 0.017), 0.008); // lowered eyelids
  d = smin(d, ell(ax, y, z, 0.112, 1.95, 0.0, 0.015, 0.05, 0.03), 0.012); d = smin(d, cap(ax, y, z, [0.115, 1.91, 0], [0.118, 1.85, 0.005], 0.012, 0.014), 0.01); // long ear lobes
  return Math.max(d, 1.835 - y - Math.max(0, (Math.abs(z - 0.06) - 0.06) * 0.4) - 0.02);
};
const golds = (x, y, z) => { // gilt hands and feet
  let d = 9; const ax = Math.abs(x);
  { // varada: open palm to the viewer, fingers down
    const cx = -0.375; let h = rbox(x, y, z, cx, 0.965, 0.212, 0.047, 0.052, 0.02, 0.018);
    for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.0235, L = [0.082, 0.098, 0.093, 0.07][i]; h = smin(h, cap(x, y, z, [cx + u, 0.922, 0.216], [cx + u * 1.12, 0.922 - L, 0.226], 0.0118, 0.0092), 0.008); }
    h = smin(h, cap(x, y, z, [cx + 0.045, 0.985, 0.218], [cx + 0.076, 0.918, 0.238], 0.0145, 0.0105), 0.014); d = Math.min(d, smin(h, cap(x, y, z, [cx, 1.0, 0.207], [cx, 1.055, 0.19], 0.039, 0.044), 0.02));
  }
  { // katyavalambita: hand resting on the thigh, fingers inclined inward
    const o = [0.245, 1.035, 0.228], c = 0.90, s = 0.43, X = x - o[0], Yy = y - o[1], u = X * c - Yy * s, v = X * s + Yy * c; let h = rbox(u, v, z, 0, 0, o[2], 0.044, 0.05, 0.02, 0.018);
    for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 0.0225, L = [0.07, 0.09, 0.094, 0.078][i]; h = smin(h, cap(u, v, z, [k, -0.04, o[2] + 0.004], [k * 1.05, -0.04 - L, o[2] - 0.004], 0.0115, 0.009), 0.008); }
    h = smin(h, cap(u, v, z, [-0.042, 0.012, o[2] + 0.004], [-0.074, -0.05, o[2] + 0.006], 0.014, 0.0105), 0.014); d = Math.min(d, smin(h, cap(x, y, z, [0.262, 1.065, 0.222], [0.30, 1.125, 0.18], 0.038, 0.045), 0.02));
  }
  let f = ell(ax, y, z, 0.1, 0.04, 0.13, 0.05, 0.036, 0.115); f = smin(f, cap(ax, y, z, [0.1, 0.05, 0.05], [0.1, 0.16, 0.03], 0.045, 0.05), 0.03);
  for (let i = 0; i < 5; i++) f = smin(f, ell(ax, y, z, 0.068 + i * 0.0165, 0.022, 0.243 - i * i * 0.0035, 0.0105 - i * 0.0008, 0.0125, 0.021), 0.007);
  return Math.min(d, f);
};
// silk: elliptical section, fuller at the hem
const silkR = (y) => { const t = Math.max(0, (1.09 - y) / 1.03); return [0.222 + 0.055 * Math.sin(Math.min(1, t * 1.25) * 1.57) + 0.035 * t * t, 0.158 + 0.028 * t]; };
function frontZ(x, y) { // drape height for ornaments
  let z = 0.5; for (let i = 0; i < 40 && z > -0.1; i++) { const d = Math.min(body(x, y, z), golds(x, y, z) + 0.004); if (d < 0.002) break; z -= d * 0.8; }
  if (y < 1.09) { const [rx, rz] = silkR(y), q = 1 - (x / rx) ** 2; if (q > 0) z = Math.max(z, rz * Math.sqrt(q) + 0.018); } return z;
}

export async function buildDeity(ctx) {
  const { assets, q } = ctx, root = new THREE.Group(); root.name = 'deity';
  if (assets.models.deity) { root.add(assets.models.deity); return root; }
  const k = q.lite ? 0.62 : Math.max(q.sdf, 0.9), env = assets.interiorEnv, amb = [0.06, 1], R = rng(108);
  assets.pbr('dGoldC', 'goldCarved', { scale: 2.3, normal: 1.1, interior: amb, envMap: env, envMapIntensity: 0.8 }); assets.pbr('dGold', 'gold', { scale: 7, normal: 0.8, interior: amb, envMap: env, envMapIntensity: 0.8 });
  const stoneO = { color: 0x14110f, roughness: 0.3, metalness: 0, envMap: env, envMapIntensity: 0.55, vertexColors: false };
  assets.plain('dStone', stoneO, amb); assets.plain('dGem', { roughness: 0.07, metalness: 0.15, envMap: env, envMapIntensity: 1.6 }, amb); assets.plain('dPetal', { roughness: 0.75 }, [0.12, 0.3]);
  const B = new Builder(assets.mats);

  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  mesh(await sculpt('d-body', body, [-0.6, 0.86, -0.24], [0.6, 1.98, 0.3], 0.0105 / k), assets.mats.dStone);
  // the face, with the Namam painted per fragment so that its edges stay crisp at any distance
  const face = new THREE.MeshStandardMaterial(stoneO); face.name = 'dStone'; patch(face, 'face', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; float gNam;
      float rb(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }`)
      .replace('#include <map_fragment>', `vec2 p = vec2(abs(vO.x), vO.y); float px = fwidth(vO.y) + 1e-5;
        float side = rb(p - vec2(0.0425, 1.996), vec2(0.0265 + (vO.y - 1.996) * 0.05, 0.060), 0.017);
        float foot = max(rb(p - vec2(0.0, 1.946), vec2(0.046 + (vO.y - 1.946) * 0.6, 0.015), 0.012), -9.0); float w = min(side, foot);
        float nam = smoothstep(px, -px, w) * step(0.03, vO.z); float red = smoothstep(px, -px, rb(p - vec2(0.0, 2.008), vec2(0.0085 + (vO.y - 2.0) * 0.03, 0.050), 0.006)) * step(0.03, vO.z);
        float chin = smoothstep(px, -px, length(vec2(vO.x, vO.y - 1.8475)) - 0.0115) * step(0.05, vO.z);
        gNam = max(max(nam, red), chin); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.85, 0.77), max(nam, chin)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.022, 0.012), red);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.85, gNam);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= 0.10;');
  });
  mesh(await sculpt('d-head', head, [-0.15, 1.8, -0.13], [0.15, 2.13, 0.2], 0.0046 / k), face);
  const gm = new THREE.MeshStandardMaterial({ color: 0xe8a13f, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 0.8 }); mesh(await sculpt('d-gold', golds, [-0.5, -0.02, -0.06], [0.36, 1.16, 0.3], 0.0062 / k), gm);

  // ---- silk pitambara with pleats and a woven border
  const silk = assets.pbr('dSilk', 'silk', { interior: [0.1, 0.5], envMap: env, envMapIntensity: 0.35, side: THREE.DoubleSide, normal: 0.7 });
  const cloth = (y0, y1, a0, a1, off, pleat, un, U = 220, V = 70) => {
    const pos = [], uv = [], ix = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const v = j / V, y = y0 + (y1 - y0) * v, a = a0 + ((a1 - a0) * i) / U, [rx, rz] = silkR(y), fr = Math.exp(-((a - Math.PI / 2) ** 2) / 0.16), dn = (1.09 - y) / 1.03;
      const legs = 0.05 * Math.max(0, dn - 0.12) * Math.cos((a - Math.PI / 2) * 2) * -1 * (1 - fr), p = pleat * (Math.sin(a * 46) * 0.0045 * (0.25 + dn) + fr * Math.sin((a - Math.PI / 2) * 74) * 0.0085 * (0.35 + dn)) + 0.004 * Math.sin(y * 9 + a * 5) * dn;
      const r = 1 + (off + p) / rx - legs * 0.7, hem = v === 0 ? 0 : 0; pos.push(Math.cos(a) * rx * r, y + hem, Math.sin(a) * rz * (1 + (off + p) / rz - legs * 0.7)); uv.push((i / U) * un, v * (y1 - y0) * 1.05); }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; ix.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.userData.keepUV = true; return g; };
  B.add('dSilk', cloth(0.065, 1.09, -Math.PI, Math.PI, 0.008, 1, 2)); B.add('dSilk', cloth(0.30, 1.085, 1.15, 1.99, 0.03, 1.2, 0.36, 70)); // second, shorter front fall
  // red uttariya looped at the hips
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, x = s * (0.02 + 0.255 * u), y = 0.93 + 0.115 * u * u; pts.push([x, y, frontZ(x * 0.93, y) + 0.018 - u * 0.03]); } B.add('dSilk', tube(pts, 0.024, 40, 8), null, 0xb03a2a); B.add('dSilk', tube([[s * 0.268, 1.045, 0.03], [s * 0.315, 0.86, 0.06], [s * 0.325, 0.6, 0.075], [s * 0.35, 0.36, 0.08]], 0.028, 30, 8), null, 0xb03a2a); }

  // ---- kirita mukuta
  const cr = spline([[0.122, 0], [0.133, 0.012], [0.131, 0.05], [0.123, 0.062], [0.131, 0.085], [0.133, 0.13], [0.127, 0.145], [0.131, 0.165], [0.128, 0.26], [0.121, 0.275], [0.125, 0.292], [0.115, 0.385], [0.106, 0.398], [0.108, 0.414], [0.086, 0.485], [0.052, 0.53], [0.03, 0.545], [0.043, 0.565], [0.04, 0.585], [0.018, 0.602], [0.008, 0.64], [0.001, 0.655]], 110), y0 = 2.035, CZ = 0.02;
  B.add('dGoldC', lathe(cr, 56, (a, y) => 1 + 0.012 * Math.abs(Math.cos(a * 12)) * (y > 0.06 && y < 0.48 ? 1 : 0)), M(0, y0, CZ, 0, [1, 1, 1.05]));
  const bead = new THREE.IcosahedronGeometry(1, q.lite ? 0 : 1), stone = new THREE.OctahedronGeometry(1, q.lite ? 0 : 1), RED = 0x8a0410, GRN = 0x03662c, WHT = 0xf4f1ea, BLU = 0x0b2a78;
  const ring = (y, r, n, c, s, el = 1) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; B.inst(c == null ? 'dGold' : 'dGem', c == null ? bead : stone, M(Math.cos(a) * r, y0 + y, CZ + Math.sin(a) * r * 1.05, 0, [s, s * el, s]), Array.isArray(c) ? c[i % c.length] : c); } };
  ring(0.03, 0.135, 34, [RED, WHT, GRN, WHT], 0.0088); ring(0.008, 0.134, 60, null, 0.005); ring(0.056, 0.13, 60, null, 0.005); ring(0.108, 0.136, 22, [WHT, RED], 0.012, 1.25); ring(0.152, 0.131, 56, null, 0.005); ring(0.212, 0.133, 18, [GRN, WHT, RED, WHT], 0.0125, 1.4); ring(0.284, 0.126, 50, null, 0.005); ring(0.336, 0.123, 16, [RED, WHT], 0.011, 1.4); ring(0.406, 0.11, 42, null, 0.0045); ring(0.45, 0.101, 12, [WHT, GRN], 0.009, 1.4);
  // front crest and side plaques
  for (const [a, s, y] of [[0, 0.125, 0.045], [0.75, 0.09, 0.045], [-0.75, 0.09, 0.045], [0, 0.085, 0.2]]) { const rr = 0.138; B.add('dGold', kudu().clone(), M(Math.sin(a) * rr, y0 + y, CZ + Math.cos(a) * rr * 1.05, a, [s, s * 1.25, 0.09])); B.inst('dGem', stone, M(Math.sin(a) * (rr + 0.018), y0 + y + s * 0.53, CZ + Math.cos(a) * (rr + 0.018) * 1.05, a, [s * 0.15, s * 0.2, 0.007]), a ? GRN : RED); }
  // halo disc behind the crown (siraschakra)
  { const g = lathe([[0.001, 0], [0.13, 0], [0.135, 0.01], [0.16, 0.004], [0.165, 0.014], [0.188, 0.008], [0.19, 0.0]], 48, (a) => 1 + 0.03 * Math.abs(Math.cos(a * 16))); B.add('dGold', g, M(0, 2.06, -0.135, 0, 1, Math.PI / 2)); }
  // makara kundala
  for (const s of [-1, 1]) { B.add('dGold', new THREE.TorusGeometry(0.03, 0.0095, 8, 24), M(s * 0.135, 1.822, 0.035, s * 0.55)); B.add('dGoldC', new THREE.SphereGeometry(0.021, 14, 10), M(s * 0.137, 1.822, 0.037, 0, [1, 1, 0.5])); B.inst('dGem', stone, M(s * 0.139, 1.822, 0.05, 0, [0.0095, 0.0095, 0.006]), RED); B.inst('dGold', bead, M(s * 0.129, 1.868, 0.02, 0, 0.0125)); for (let i = -1; i < 2; i++) B.inst('dGem', bead, M(s * 0.135 + i * 0.013, 1.779, 0.037, 0, [0.005, 0.0085, 0.005]), WHT); }

  // ---- necklaces and garlands of beads, draped on the figure
  const swag = (w, yT, yB, n, r, o = {}) => { for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, x = u * w, y = yB + (yT - yB) * Math.pow(Math.abs(u), o.p ?? 2.2), z = frontZ(x, y) + r * (o.lift ?? 0.7), g = o.gem && i % o.gem === 0; B.inst(g || o.c != null ? 'dGem' : 'dGold', g ? stone : bead, M(x, y, z, 0, g ? r * 1.45 : r), g ? (o.gc ?? [RED, GRN])[(i / o.gem) % 2 | 0] : o.c); } };
  swag(0.092, 1.745, 1.665, 26, 0.0085); swag(0.115, 1.735, 1.635, 30, 0.0105, { gem: 3 }); swag(0.14, 1.725, 1.6, 34, 0.0105); swag(0.155, 1.72, 1.565, 30, 0.014, { gem: 2, gc: [RED, WHT] });
  swag(0.17, 1.715, 1.49, 58, 0.0085, { c: WHT }); swag(0.18, 1.71, 1.43, 46, 0.012, { gem: 4 }); swag(0.19, 1.705, 1.30, 74, 0.0092); swag(0.2, 1.7, 1.17, 64, 0.0125, { gem: 5, gc: [GRN, RED], p: 2.8 });
  for (const [y, s, c] of [[1.595, 0.02, RED], [1.415, 0.026, GRN], [1.15, 0.032, RED]]) { const z = frontZ(0, y) + 0.012; B.add('dGold', lathe([[0.001, 0], [1.25, 0.05], [1.35, 0.2], [1.1, 0.42], [0.001, 0.5]], 18, (a) => 1 + 0.1 * Math.abs(Math.cos(a * 4))), M(0, y, z, 0, s, Math.PI / 2)); B.inst('dGem', stone, M(0, y, z + s * 0.5, 0, [s * 0.62, s * 0.75, s * 0.35]), c); }
  // Lakshmi on the right side of the chest (Vyuha Lakshmi), shown as a gold plaque
  { const x = -0.105, y = 1.53, z = frontZ(x, y) + 0.004; B.add('dGoldC', new THREE.CylinderGeometry(0.036, 0.04, 0.012, 4, 1), M(x, y, z + 0.006, 0, 1, Math.PI / 2, 0)); B.inst('dGold', ctx.figs.sama, M(x, y - 0.03, z + 0.01, 0, 0.034)); }
  // yajnopavita
  { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, x = 0.17 - 0.33 * u, y = 1.68 - 0.56 * u + 0.05 * Math.sin(u * 3.14); pts.push([x, y, frontZ(x, y) + 0.004]); } for (const o of [0, 0.011, 0.022]) B.add('dGold', tube(pts.map((p) => [p[0] + o, p[1] + o * 0.3, p[2]]), 0.0042, 60, 6)); }
  // waist belts with hanging strings
  for (const [y, h, m] of [[1.075, 0.026, 'dGoldC'], [1.035, 0.013, 'dGold'], [1.008, 0.011, 'dGold']]) { const [rx, rz] = silkR(y), pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([Math.cos(a) * (rx + 0.02), y, Math.sin(a) * (rz + 0.026)]); } B.add(m, tube(pts, h, 120, 8, true)); }
  { const z = frontZ(0, 1.05) + 0.022; B.add('dGoldC', new THREE.SphereGeometry(0.05, 20, 14), M(0, 1.055, z, 0, [1.15, 0.95, 0.42])); B.inst('dGem', stone, M(0, 1.055, z + 0.02, 0, [0.02, 0.024, 0.01]), RED); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.inst('dGem', bead, M(Math.cos(a) * 0.043, 1.055 + Math.sin(a) * 0.036, z + 0.012, 0, 0.0062), i % 2 ? WHT : GRN); } }
  for (const [x0, x1, dy] of [[-0.2, -0.05, 0.09], [0.05, 0.2, 0.09], [-0.13, 0.0, 0.16], [0.0, 0.13, 0.16]]) for (let i = 0; i <= 22; i++) { const u = i / 22, x = x0 + (x1 - x0) * u, y = 1.0 - dy * 4 * u * (1 - u); B.inst('dGold', bead, M(x, y, frontZ(x, y) + 0.022, 0, 0.0068)); }
  // armlets, bracelets, anklets, shoulder ornaments
  const band = (P, i, u, r, m = 'dGold') => { const a = new THREE.Vector3(...P[i]), b = new THREE.Vector3(...P[i + 1]), d = b.clone().sub(a).normalize(), p = a.clone().lerp(b, u), g = new THREE.TorusGeometry(r, 0.0105, 8, 26), g2 = new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.03, 26, 1, true); g2.rotateX(Math.PI / 2); const m4 = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d), new THREE.Vector3(1, 1, 1)); B.add('dGoldC', g2, m4); for (const o of [-0.015, 0.015]) B.add(m, g, m4.clone().multiply(M(0, 0, o))); return p; };
  for (const P of [RA, LA]) { const p = band(P, 0, 0.52, 0.073); B.add('dGold', kudu().clone(), M(p.x, p.y + 0.01, p.z + 0.07, P === RA ? -0.4 : 0.4, [0.07, 0.085, 0.05])); B.inst('dGem', stone, M(p.x, p.y + 0.046, p.z + 0.085, 0, [0.011, 0.013, 0.007]), RED); band(P, 1, 0.7, 0.051); band(P, 1, 0.84, 0.049); }
  for (const P of [RU, LU]) { band(P, 0, 0.6, 0.064); band(P, 1, 0.72, 0.045); band(P, 1, 0.86, 0.043); }
  for (const s of [-1, 1]) { B.add('dGoldC', lathe(spline([[0.001, 0.05], [0.04, 0.044], [0.075, 0.02], [0.088, -0.012], [0.08, -0.03]], 16), 24, (a) => 1 + 0.05 * Math.abs(Math.cos(a * 7))), M(s * 0.262, 1.69, 0.0, 0, [1, 1, 1.05], 0, -s * 0.42)); B.add('dGold', new THREE.TorusGeometry(0.056, 0.0095, 8, 24), M(s * 0.1, 0.125, 0.04, 0, 1, Math.PI / 2)); B.add('dGold', new THREE.TorusGeometry(0.058, 0.007, 8, 24), M(s * 0.1, 0.1, 0.042, 0, 1, Math.PI / 2)); }

  // ---- Sudarsana chakra (viewer's left) and Panchajanya shankha (viewer's right)
  { const c = [-0.49, 2.035, 0.055]; B.push(M(...c)); B.add('dGold', new THREE.TorusGeometry(0.083, 0.0095, 10, 48)); B.add('dGold', new THREE.TorusGeometry(0.069, 0.0045, 8, 40)); B.add('dGoldC', new THREE.CylinderGeometry(0.083, 0.083, 0.007, 40), M(0, 0, 0, 0, 1, Math.PI / 2)); B.add('dGold', new THREE.SphereGeometry(0.023, 18, 12), M(0, 0, 0.004, 0, [1, 1, 0.65])); B.inst('dGem', stone, M(0, 0, 0.021, 0, [0.0095, 0.0095, 0.005]), RED);
    for (let i = 0; i < 16; i++) B.add('dGold', new THREE.CapsuleGeometry(0.0042, 0.04, 3, 6), M(0, 0, 0.004, 0, 1, 0, (i * Math.PI) / 8).multiply(M(0, 0.045, 0))); for (const a of [0, Math.PI / 2, -Math.PI / 2]) flame(B, a, 0.088, 0.05); B.add('dGold', new THREE.CylinderGeometry(0.008, 0.012, 0.055, 8), M(0, -0.108, 0)); B.pop(); }
  { const c = [0.49, 2.03, 0.055]; B.push(M(...c, 0, 1.0)); const sh = lathe(spline([[0.001, -0.1], [0.014, -0.088], [0.03, -0.06], [0.05, -0.02], [0.057, 0.015], [0.047, 0.045], [0.03, 0.06], [0.032, 0.068], [0.019, 0.08], [0.02, 0.086], [0.009, 0.097], [0.001, 0.105]], 60), 40, (a, y) => 1 + 0.10 * Math.cos(a - 1.2 + y * 22) + 0.03 * Math.sin(a * 2 + y * 55)); B.add('dGold', sh, M(0, 0, 0, 0, 1.02), 0xffe9c4); B.add('dGold', new THREE.TorusGeometry(0.045, 0.006, 8, 30), M(0, 0.047, 0, 0, 1, Math.PI / 2)); B.add('dGold', new THREE.TorusGeometry(0.038, 0.005, 8, 30), M(0, -0.045, 0, 0, 1, Math.PI / 2)); B.inst('dGem', stone, M(0, 0.005, 0.058, 0, [0.009, 0.011, 0.005]), GRN); for (const a of [0, Math.PI / 2, -Math.PI / 2]) flame(B, a, a ? 0.058 : 0.098, 0.05); B.add('dGold', new THREE.CylinderGeometry(0.008, 0.012, 0.045, 8), M(0, -0.108, 0)); B.pop(); }

  // ---- flower garlands
  const fl = flower(q.lite ? 0 : q.sdf < 0.8 ? 1 : 2), leafG = new THREE.SphereGeometry(1, 6, 4), JAS = 0xf6efd8, MAR = 0xe58a10, ROS = 0x9d1024, TUL = 0x2c5418, YEL = 0xf0bd2c;
  const garland = (pts, r, pat, closed = false) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), L = cv.getLength(), st = r * 0.62, n = Math.round(L / st), F = cv.computeFrenetFrames(n, closed); for (let i = 0; i <= n; i++) { const u = i / n, p = cv.getPointAt(u), c = pat[Math.floor((i / n) * L / 0.052) % pat.length], m = c === TUL ? 7 : 6; for (let j = 0; j < m; j++) { const a = (j / m) * 6.283 + i * 0.5, off = F.normals[i].clone().multiplyScalar(Math.cos(a) * r * 0.72).addScaledVector(F.binormals[i], Math.sin(a) * r * 0.72), q = p.clone().add(off); if (q.z < p.z - r * 0.35 && !closed && p.z > 0) continue; const s = r * (0.5 + R() * 0.16), h = off.normalize(), qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), h); const col = new THREE.Color(c).multiplyScalar(0.8 + R() * 0.4).getHex(); B.inst('dPetal', c === TUL ? leafG : fl, new THREE.Matrix4().compose(q, qn, new THREE.Vector3(s, c === TUL ? s * 0.35 : s, c === TUL ? s * 1.3 : s)), col); } } };
  const long = (w0, wm, yb, r, pat, lift) => { const P = []; for (const s of [1, -1]) { const a = []; for (let i = 0; i <= 12; i++) { const u = i / 12, y = 1.755 - (1.755 - yb) * u, x = s * (w0 + (wm - w0) * Math.sin(Math.min(1, u * 1.45) * 1.571)) * (u > 0.72 ? Math.sqrt(Math.max(0, 1 - ((u - 0.72) / 0.28) ** 2)) : 1); a.push([x, y, frontZ(x, y) + lift + (y < 1.2 && Math.abs(x) > 0.2 ? 0.02 : 0)]); } P.push(...(s > 0 ? a : a.reverse().slice(1))); } garland(P, r, pat); };
  long(0.15, 0.225, 0.22, 0.043, [JAS, JAS, MAR, JAS, JAS, ROS, TUL], 0.035); long(0.135, 0.165, 0.62, 0.032, [YEL, YEL, TUL, MAR, MAR, TUL], 0.03);
  // crown garland falling to the shoulders
  for (const s of [-1, 1]) garland([[s * 0.09, 2.2, -0.12], [s * 0.165, 2.12, -0.04], [s * 0.195, 1.98, 0.0], [s * 0.215, 1.84, 0.02], [s * 0.255, 1.735, 0.035]], 0.029, [JAS, JAS, ROS, JAS, TUL]);
  // tulasi at the feet
  for (let i = 0; i < 150; i++) { const a = R() * 3.1416, r = 0.24 + R() * 0.16; B.inst('dPetal', R() > 0.5 ? fl : leafG, M(Math.cos(a) * r * 1.15, 0.012 + R() * 0.012, 0.06 + Math.sin(a) * r * 0.75, R() * 6, 0.011 + R() * 0.007), [TUL, TUL, JAS, MAR, ROS][(R() * 5) | 0]); }

  // ---- lotus pedestal
  B.push(M(0, -0.44, 0)); B.add('dGoldC', lathe(spline([[0.62, 0], [0.64, 0.05], [0.58, 0.09], [0.5, 0.12], [0.47, 0.2], [0.5, 0.27], [0.56, 0.33], [0.54, 0.4], [0.47, 0.438], [0.001, 0.44]], 50), 64)); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; B.inst('dGold', petalGeo(), M(0, 0.235, 0, a).multiply(M(0, 0, 0.485, 0, [0.115, 0.175, 0.12], 0.3))); B.inst('dGold', petalGeo(), M(0, 0.2, 0, a + 0.112).multiply(M(0, 0, 0.5, 0, [0.12, -0.16, 0.12], -0.35))); } B.pop();

  // ---- makara torana behind the figure
  B.push(M(0, -0.44, -0.4)); const ar = 0.8, ay = 2.1;
  for (const s of [-1, 1]) { B.add('dGoldC', new THREE.CylinderGeometry(0.075, 0.075, 1.6, 20), M(s * ar, 1.0, 0)); for (const y of [0.1, 0.22, 0.75, 1.3, 1.74, 1.84]) B.add('dGold', lathe([[0.075, -0.035], [0.115, -0.01], [0.115, 0.02], [0.075, 0.045]], 24), M(s * ar, y, 0)); B.add('dGold', new THREE.BoxGeometry(0.28, 0.12, 0.28), M(s * ar, 0.04, 0)); B.add('dGold', new THREE.BoxGeometry(0.3, 0.07, 0.24), M(s * ar, 1.93, 0));
    // makara: scrolling snout and tail at the springing of the arch
    const sc = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * 7.6, r = 0.13 * (1 - u * 0.82); sc.push([s * (ar + 0.10 + Math.cos(a) * r), 2.06 + Math.sin(a) * r, 0.03]); } B.add('dGold', tube(sc, 0.024, 90, 8)); }
  const arch = (r, rr, m, sq = 1) => B.add(m, new THREE.TorusGeometry(r, rr, 14, 80, Math.PI), M(0, ay - 0.13, 0, 0, [1, 1.08, sq])); arch(ar, 0.055, 'dGoldC'); arch(ar - 0.085, 0.02, 'dGold'); arch(ar + 0.085, 0.022, 'dGold');
  { const g = new THREE.RingGeometry(ar - 0.2, ar - 0.07, 80, 1, 0, Math.PI); B.add('dGoldC', g, M(0, ay - 0.13, -0.01, 0, [1, 1.08, 1])); }
  for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI; B.inst('dGold', petalGeo(), M(Math.cos(a) * (ar + 0.09), ay - 0.13 + Math.sin(a) * (ar + 0.09) * 1.08, 0, 0, 1, 0, a - Math.PI / 2).multiply(M(0, 0, 0, 0, [0.075, 0.17, 0.05]))); if (i % 2) B.inst('dGem', stone, M(Math.cos(a) * ar, ay - 0.13 + Math.sin(a) * ar * 1.08, 0.056, 0, [0.014, 0.014, 0.008]), i % 4 === 1 ? RED : GRN); }
  // kirtimukha at the apex
  B.push(M(0, ay + 0.79, 0.05)); B.add('dGoldC', new THREE.SphereGeometry(0.115, 24, 18), M(0, 0, 0, 0, [1.15, 1, 0.65])); for (const s of [-1, 1]) { B.add('dGold', new THREE.SphereGeometry(0.03, 14, 10), M(s * 0.05, 0.03, 0.062)); B.inst('dGem', bead, M(s * 0.05, 0.03, 0.09, 0, 0.0115), RED); B.add('dGold', tube([[s * 0.07, 0.07, 0.03], [s * 0.13, 0.14, 0.02], [s * 0.1, 0.21, 0.01]], 0.017, 16, 8)); B.add('dGold', new THREE.ConeGeometry(0.012, 0.05, 8), M(s * 0.045, -0.085, 0.066, 0, 1, Math.PI)); } B.add('dGold', new THREE.SphereGeometry(0.028, 12, 10), M(0, -0.01, 0.078)); B.add('dGold', tube([[-0.075, -0.05, 0.055], [0, -0.068, 0.08], [0.075, -0.05, 0.055]], 0.0115, 16, 6)); for (let i = -2; i <= 2; i++) B.inst('dGold', petalGeo(), M(i * 0.045, 0.085, 0, 0, [0.055, 0.15 - Math.abs(i) * 0.025, 0.05], 0, -i * 0.3)); B.pop(); B.pop();
  const g2 = new THREE.Group(); B.build(g2, { local: true }); root.add(g2); return root;
}
function flame(B, a, r, s) { for (const o of [-0.35, 0, 0.35]) B.inst('dGold', petalGeo(), M(0, 0, 0, 0, 1, 0, a + o * 0.6).multiply(M(0, r, 0, 0, [s * 0.36, s * (o ? 0.75 : 1.15), s * 0.25]))); }
const flower = (d) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 0.86 + 0.16 * Math.cos(a * 6 + Math.round(y * 3) * 0.6) * (1 - y * y); p.setXYZ(i, x * k, y * 0.8, z * k); } g.computeVertexNormals(); return g; };
