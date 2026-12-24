// Dravidian building kit: composite pillars, aediculae (kuta, shala), horseshoe gables (kudu),
// gopurams, pillared halls and lamps. All parametric; ornament is real geometry, instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { detail, M, rect, ngon, ratha, sweep, scaleProf, PROF, panel, lathe, spline, boxUV } from '../core/geo.js';
import { sculpt, figure, smin } from '../core/sdf.js';
import { box, colliders } from '../core/layout.js';

const memo = {}, once = (k, f) => (memo[k] ??= f());
// a plain model for the distance, carrying a finer one that is shown within `at` metres
const pair = (k, at, build) => once(k, () => { const k0 = detail.k, plain = build(false); detail.k = detail.lite ? 1 : Math.max(1.5, k0 * 1.5); plain.userData.fine = build(true); plain.userData.fineAt = at; detail.k = k0; return plain; });
const merge = (list) => {
  const g = mergeGeometries(list.map((g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); if (!g.userData.keepUV) boxUV(h, 0.5); return h; }));
  g.userData = { keepUV: true }; return g;
};
const at = (g, ...a) => g.applyMatrix4(M(...a));

// Horseshoe gable (kudu): ogee outline with scrolled feet and a crest, a small figure in the opening. Faces +z, about 1 x 1.
const ogee = () => { const s = new THREE.Shape(); s.moveTo(-0.34, 0); s.quadraticCurveTo(-0.62, -0.02, -0.56, 0.16); s.quadraticCurveTo(-0.46, 0.16, -0.44, 0.22); s.bezierCurveTo(-0.56, 0.5, -0.36, 0.78, -0.14, 0.86); s.quadraticCurveTo(-0.03, 0.92, 0, 1.12); s.quadraticCurveTo(0.03, 0.92, 0.14, 0.86); s.bezierCurveTo(0.36, 0.78, 0.56, 0.5, 0.44, 0.22); s.quadraticCurveTo(0.46, 0.16, 0.56, 0.16); s.quadraticCurveTo(0.62, -0.02, 0.34, 0); s.closePath(); const h = new THREE.Path(); h.moveTo(-0.2, 0.1); h.lineTo(0.2, 0.1); h.bezierCurveTo(0.4, 0.36, 0.26, 0.66, 0, 0.72); h.bezierCurveTo(-0.26, 0.66, -0.4, 0.36, -0.2, 0.1); s.holes.push(h); return s; };
const inner = (n) => [at(new THREE.SphereGeometry(0.13, n, n - 2), 0, 0.26, 0.05, 0, [1.25, 1, 0.6]), at(new THREE.SphereGeometry(0.085, n, n - 2), 0, 0.46, 0.06), at(new THREE.ConeGeometry(0.06, 0.16, n), 0, 0.59, 0.06), at(new THREE.PlaneGeometry(0.62, 0.66), 0, 0.4, 0.0)];
export const kudu = () => once('kudu', () => { const g = merge([new THREE.ExtrudeGeometry(ogee(), { depth: 0.14, bevelEnabled: false, curveSegments: 3 }), at(new THREE.SphereGeometry(0.15, 5, 3), 0, 0.3, 0.05, 0, [1.2, 1.5, 0.6]), at(new THREE.PlaneGeometry(0.62, 0.66), 0, 0.4, 0.0)]); g.userData.fine = kuduFine(); g.userData.fineAt = 26; return g; });
// the same ornament with beaded and petalled borders, for places seen close up
export const kuduFine = (rich = false) => once(rich ? 'kuduRich' : 'kuduFine', () => { // rich: the full model in every quality, for the few that are seen from very near
  const lite = detail.lite && !rich, p = [new THREE.ExtrudeGeometry(ogee(), { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 4 : Math.round(12 * detail.k) }), ...inner(lite ? 6 : Math.round(12 * detail.k))], out = ogee().getSpacedPoints(64), hole = ogee().holes[0].getSpacedPoints(34);
  if (lite) { out.forEach((q, i) => { if (q.y < 0.17 || i % 4) return; p.push(at(new THREE.OctahedronGeometry(0.06).scale(1.4, 0.6, 0.7), q.x * 1.06, 0.42 + (q.y - 0.42) * 1.06, 0.05, 0, 1, 0, Math.atan2(q.y - 0.42, q.x))); }); for (const s of [-1, 1]) p.push(at(new THREE.OctahedronGeometry(0.07), s * 0.5, 0.075, 0.13)); return merge(p); }
  out.forEach((q, i) => { if (q.y < 0.17 || i % 2) return; const a = Math.atan2(q.y - 0.42, q.x), g = new THREE.SphereGeometry(0.05, 7, 5); g.scale(1.5, 0.62, 0.7); p.push(at(g, q.x * 1.06, 0.42 + (q.y - 0.42) * 1.06, 0.05, 0, 1, 0, a)); });
  hole.forEach((q) => p.push(at(new THREE.SphereGeometry(0.017, 6, 4), q.x * 1.13, 0.4 + (q.y - 0.4) * 1.1, 0.165)));
  for (const s of [-1, 1]) { p.push(at(new THREE.TorusGeometry(0.06, 0.022, 6, 16), s * 0.5, 0.075, 0.15), at(new THREE.SphereGeometry(0.03, 8, 6), s * 0.5, 0.075, 0.16)); p.push(at(new THREE.CylinderGeometry(0.02, 0.026, 0.42, 7), s * 0.21, 0.31, 0.12)); }
  p.push(at(new THREE.SphereGeometry(0.06, 10, 8), 0, 0.83, 0.15, 0, [1.3, 1, 0.8]), at(new THREE.SphereGeometry(0.03, 8, 6), 0, 0.97, 0.12)); return merge(p);
});
const barrelShape = (r) => { const s = new THREE.Shape(); s.absarc(0, r * 0.62, r, -0.62, Math.PI + 0.62, false); s.lineTo(-r * 0.72, 0); s.lineTo(r * 0.72, 0); return s; };
export function barrel(len, r, seg = 10) { const g = new THREE.ExtrudeGeometry(barrelShape(r), { depth: len, bevelEnabled: false, curveSegments: Math.round(seg * detail.k) }); g.rotateY(Math.PI / 2); g.translate(-len / 2, 0, 0); return g; }
export const finial = () => pair('finial', 24, () => lathe([[0.02, 0], [0.12, 0.02], [0.05, 0.08], [0.17, 0.2], [0.13, 0.3], [0.04, 0.34], [0.1, 0.4], [0.03, 0.46], [0.012, 0.62], [0, 0.63]], 6));
export const kuta = () => pair('kuta', 34, (fine) => merge([
  sweep(rect(0.86, 0.86), [[0.06, 0], [0.06, 0.08], [0, 0.1], [0, 0.55], [0.16, 0.56], [0.13, 0.68], [-0.08, 0.76], [-0.08, 0.86]]),
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(new THREE.BoxGeometry(0.12, 0.46, 0.12), a * 0.4, 0.32, b * 0.4)),
  at(lathe(spline([[0.3, 0], [0.47, 0.1], [0.45, 0.28], [0.28, 0.48], [0.07, 0.58]], 7), 8), 0, 0.84, 0),
  at((fine ? finial().userData.fine : finial()).clone(), 0, 1.4, 0, 0, 0.7),
  ...(fine ? [0, 1, 2, 3].map((i) => at(kuduFine().clone(), Math.sin(i * 1.5708) * 0.42, 0.88, Math.cos(i * 1.5708) * 0.42, i * 1.5708, 0.42)) : []),
]));
export const shala = () => pair('shala', 34, (fine) => merge([
  sweep(rect(1.9, 0.86), [[0.06, 0], [0.06, 0.08], [0, 0.1], [0, 0.55], [0.16, 0.56], [0.13, 0.68], [-0.06, 0.76], [-0.06, 0.84]]),
  ...[-0.9, -0.45, 0.45, 0.9].map((x) => at(new THREE.BoxGeometry(0.12, 0.46, 0.12), x, 0.32, 0.42)),
  at(barrel(1.95, 0.4, 7), 0, 0.82, 0), at((fine ? kuduFine() : kudu()).clone(), 0, 0.82, 0.36, 0, 0.55),
  at((fine ? kuduFine() : kudu()).clone(), 0.98, 0.8, 0, Math.PI / 2, 0.8), at((fine ? kuduFine() : kudu()).clone(), -0.98, 0.8, 0, -Math.PI / 2, 0.8),
  ...[-0.6, 0, 0.6].map((x) => at(finial().clone(), x, 1.45, 0, 0, 0.6)),
]));
export const pilaster = () => once('pilaster', () => merge([ // unit height
  sweep(rect(0.16, 0.12), [[0.04, 0], [0.04, 0.08], [0, 0.1], [0, 0.72], [0.05, 0.76], [0, 0.8], [0.02, 0.82], [0.08, 0.88], [0.08, 0.92], [0.03, 0.93], [0.1, 1]]),
]));
export const kalasam = () => once('kalasam', () => lathe(spline([[0.02, 0], [0.32, 0.02], [0.3, 0.1], [0.14, 0.18], [0.16, 0.24], [0.4, 0.42], [0.42, 0.6], [0.24, 0.8], [0.11, 0.86], [0.2, 0.95], [0.13, 1.04], [0.06, 1.1], [0.09, 1.2], [0.05, 1.34], [0.012, 1.62], [0.0, 1.66]], 46), 20));

// Square base, carved cubes joined by octagonal bands, lotus-bud corbels: the Vijayanagara composite pillar
export const pillar = () => pair('pillar', 17, (fine) => { // 4 m tall, 0.56 wide
  const W = 0.5, o = (r) => ngon(8, r), p = [];
  p.push(sweep(rect(W, W), [[0.12, 0], [0.12, 0.18], [0.06, 0.22], [0.06, 0.32], [0, 0.36]], { uv: 0.5 }));
  for (const y of [0.36, 1.42, 2.44]) for (let k = 0; k < 4; k++) { const g = panel(W, 0.66, 1, 1, fine ? 1.15 : 0); g.translate(0, y + 0.33, W / 2); g.rotateY((k * Math.PI) / 2); p.push(g); }
  for (const y of [1.02, 2.08, 3.1]) p.push(sweep(o(0.26), [[0.02, y], [0.05, y + 0.05], [0, y + 0.1], [-0.02, y + 0.14], [0.03, y + 0.18], [-0.02, y + 0.22], [0, y + 0.27], [0.05, y + 0.31], [0.02, y + 0.36]], { uv: 0.6, cap: false }));
  for (const y of [1.02, 1.42, 2.08, 2.44, 3.1]) p.push(at(new THREE.BoxGeometry(W, 0.02, W), 0, y, 0));
  p.push(sweep(o(0.24), [[0, 3.44], [0.16, 3.52], [0.18, 3.6], [0.02, 3.66]], { uv: 0.6 }), sweep(rect(0.5, 0.5), [[0, 3.64], [0.08, 3.68], [0.08, 3.76]]));
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // corbel arms with pendant buds
    p.push(at(new THREE.BoxGeometry(x ? 0.55 : 0.3, 0.24, z ? 0.55 : 0.3), x * 0.42, 3.88, z * 0.42), at(lathe([[0.01, 0], [0.07, 0.05], [0.11, 0.14], [0.06, 0.2], [0.1, 0.26]], 8), x * 0.62, 3.52, z * 0.62));
  }
  return merge(p);
});
export const pillarPlain = () => once('pillarPlain', () => merge([
  sweep(rect(0.46, 0.46), [[0.08, 0], [0.08, 0.2], [0, 0.24], [0, 0.9]]), sweep(ngon(8, 0.25), [[0, 0.9], [-0.01, 1.7]], { cap: false }), at(new THREE.BoxGeometry(0.46, 0.6, 0.46), 0, 2, 0),
  sweep(ngon(8, 0.25), [[0, 2.3], [-0.01, 3.1]], { cap: false }), sweep(rect(0.42, 0.42), [[0, 3.05], [0.14, 3.2], [0.14, 3.3]]), at(new THREE.BoxGeometry(1.3, 0.26, 0.42), 0, 3.42, 0), at(new THREE.BoxGeometry(0.42, 0.26, 1.3), 0, 3.42, 0),
]));

// ---- small sculpted figures used on the towers ----
export async function loadFigures(k = 1) {
  const lo = [-0.62, 0, -0.32], hi = [0.62, 2.1, 0.42], L = (s, kn, f) => [s, kn, f];
  const f = {
    sama: figure({ arms: [[-1, [-0.36, 1.18, 0.02], [-0.3, 0.92, 0.12]], [1, [0.36, 1.18, 0.02], [0.24, 0.98, 0.12]], [-1, [-0.42, 1.3, 0], [-0.4, 1.62, 0.04]], [1, [0.42, 1.3, 0], [0.4, 1.62, 0.04]]], legs: [L(-1, [-0.1, 0.5, 0.02], [-0.1, 0.06, 0]), L(1, [0.1, 0.5, 0.02], [0.1, 0.06, 0])], crown: 1.1, skirt: true }),
    tribhanga: figure({ arms: [[-1, [-0.4, 1.24, 0.03], [-0.46, 1.54, 0.08]], [1, [0.36, 1.14, 0.02], [0.4, 0.84, 0.06]]], legs: [L(-1, [-0.1, 0.5, 0.03], [-0.06, 0.06, 0]), L(1, [0.2, 0.52, 0.12], [0.03, 0.1, 0.04])], crown: 0.9, bust: 1, skirt: true }),
    dvara: figure({ arms: [[-1, [-0.42, 1.2, 0.05], [-0.36, 0.86, 0.16]], [1, [0.44, 1.26, 0.04], [0.5, 1.58, 0.1]], [-1, [-0.46, 1.34, -0.02], [-0.5, 1.68, 0]], [1, [0.36, 1.12, 0.05], [0.2, 0.96, 0.16]]], legs: [L(-1, [-0.12, 0.5, 0.03], [-0.1, 0.06, 0]), L(1, [0.27, 0.56, 0.16], [0.12, 0.24, 0.12])], crown: 1.25, wide: 1.15 }),
  };
  const out = {};
  for (const n in f) { out[n] = await sculpt('fig2-' + n, f[n], lo, hi, k < 0.7 ? 0.105 : 0.085); out[n].userData.fine = await sculpt('fig2f-' + n, f[n], lo, hi, detail.lite ? 0.062 : Math.min(0.042, 0.036 / k)); out[n].userData.fineAt = detail.lite ? 20 : 28; }
  const lady = figure({ arms: [[-1, [-0.27, 1.18, 0.12], [-0.03, 1.24, 0.26]], [1, [0.27, 1.18, 0.12], [0.03, 1.24, 0.26]]], legs: [L(-1, [-0.09, 0.5, 0.02], [-0.09, 0.06, 0]), L(1, [0.09, 0.5, 0.02], [0.09, 0.06, 0])], skirt: true, bust: 0.6 });
  // Vakula Devi: draped, veiled, palms joined
  out.mother = await sculpt('mother', (x, y, z) => { const veil = Math.max(Math.abs(Math.hypot(x / 1.05, (y - 1.62) * 0.8, z + 0.005) - 0.15) - 0.013, z - 0.045 - Math.max(0, 1.5 - y) * 0.1, 1.46 - y), t = (1.6 - y) / 1.2, cape = Math.max(Math.abs(Math.hypot(x / (1.25 + t * 0.5), z * 1.15) - 0.175 - 0.05 * t - 0.006 * Math.sin(Math.atan2(z, x) * 16)) - 0.014, z - 0.035, y - 1.55, 0.35 - y); return smin(lady(x, y, z), Math.min(veil, cape) * 0.8, 0.02); }, lo, hi, 0.026 / k);
  out.dvaraHi = await sculpt('fig-dvara-hi', f.dvara, lo, hi, 0.024 / k);
  return out;
}

const facePts = (w, d) => [[0, d / 2, 0, w], [Math.PI, -d / 2, 0, w], [Math.PI / 2, 0, w / 2, d], [-Math.PI / 2, 0, -w / 2, d]]; // ry, z, x, length

// One storey of a tower. Returns the height at which the next storey stands.
export function storey(B, y, w, d, h, m, figs, { proj = 0.22, door = true, first = false, seed = 0, hara = true } = {}) {
  const pl = ratha(w, d, proj, 0.34, 0.34), H = h * 0.6;
  B.add(m.wall, sweep(pl, [[0.16, 0], [0.16, h * 0.05], [0.07, h * 0.06], [0.07, h * 0.1], [0, h * 0.12], [0, H]], { uv: 0.4 }), M(0, y));
  B.add(m.trim, sweep(pl, scaleProf(PROF.kapota, 0.42, h * 0.2, H), { uv: 0.4 }), M(0, y));
  const s = Math.min(1, h / 3), ph = H * 0.86;
  facePts(w, d).forEach(([ry, z, x, len], fi) => {
    const F = M(x, y, z, ry), n = Math.max(2, Math.round(len / (1.25 * s))), step = len / n, long = fi < 2;
    B.push(F);
    for (let i = 0; i <= n; i++) {
      const px = -len / 2 + i * step, inC = Math.abs(px) < len * 0.17 ? proj : 0;
      if (door && Math.abs(px) < 0.62 * s && long) continue;
      B.inst(m.trim, pilaster(), M(px, h * 0.1, inC + 0.03, 0, [s * 1.1, ph, s]));
      if (i < n) { const cx = px + step / 2, c2 = Math.abs(cx) < len * 0.17 ? proj : 0; if (door && Math.abs(cx) < 0.95 * s && long) continue; const k = (i + seed + fi) % 3; B.inst(m.fig, k === 0 ? figs.tribhanga : figs.sama, M(cx, h * 0.12, c2 + 0.12, 0, [s * 0.72 * (i % 2 ? -1 : 1) || s * 0.72, (ph / 2.0) * 0.98, s * 0.72])); }
    }
    if (door && long) {
      B.add('dark', new THREE.PlaneGeometry(0.8 * s, ph * 0.86), M(0, h * 0.12 + ph * 0.43, proj + 0.015));
      for (const q of [-1, 1]) { B.inst(m.trim, pilaster(), M(q * 0.5 * s, h * 0.1, proj + 0.06, 0, [s * 1.3, ph, s * 1.4])); B.inst(m.fig, figs.dvara, M(q * 1.0 * s, h * 0.1, proj + 0.2, 0, [q * -s * 0.95, (ph / 2) * 1.06, s * 0.95])); }
      B.inst(m.trim, kudu(), M(0, h * 0.12 + ph * 0.84, proj + 0.1, 0, [1.1 * s, 0.5 * s, 1]));
    }
    const nk = Math.max(3, Math.round(len / (1.15 * s)));
    for (let i = 0; i < nk; i++) { const px = -len / 2 + ((i + 0.5) * len) / nk; B.inst(m.trim, kudu(), M(px, H + h * 0.035, 0.32 + (Math.abs(px) < len * 0.17 ? proj : 0), 0, [0.55 * s, 0.6 * s, 0.7], -0.25)); }
    if (hara) {
      const yy = H + h * 0.19, big = long ? 1.25 : 1.05;
      B.inst(m.trim, shala(), M(0, yy, proj - 0.02, 0, [s * big, s * 0.92, s * 0.95]));
      const span = len / 2 - 0.5 * s, inner = 1.25 * s * big, m2 = Math.floor((span - inner) / (1.02 * s));
      for (const q of [-1, 1]) for (let i = 0; i < m2; i++) { const px = q * (inner + ((i + 0.5) * (span - inner)) / m2); (i % 2 ? B.inst(m.fig, figs.tribhanga, M(px, yy, 0.02, 0, 0.62 * s)) : B.inst(m.trim, kudu(), M(px, yy, 0, 0, [0.8 * s, 0.85 * s, 1.6]))); }
    }
    B.pop();
  });
  if (hara) for (const a of [-1, 1]) for (const b of [-1, 1]) B.inst(m.trim, kuta(), M(a * (w / 2 - 0.1 * s), y + H + h * 0.19, b * (d / 2 - 0.1 * s), 0, [0.92 * s, 0.95 * s, 0.92 * s]));
  return y + h * 0.8;
}

// Gateway tower with a real passage. Local axes: passage runs along z.
export function gopuram(B, figs, { x = 0, y = 0, z = 0, ry = 0, w = 14, d = 9, open = 3.6, openH = 5.2, base = 6.6, tiers = 5, tierH = 2.6, taper = 0.62, m, kal = 7, doors = null, solid = true }) {
  B.push(M(x, y, z, ry));
  const hw = (w - open) / 2, bm = m.base ?? 'carved';
  for (const s of [-1, 1]) {
    const cx = s * (open / 2 + hw / 2);
    B.add('ashlar', sweep(rect(hw, d), scaleProf(PROF.plinth, 0.4, 1.5), { uv: 0.45 }), M(cx));
    B.add('ashlar', sweep(rect(hw, d), [[0.05, 1.5], [0.05, base]], { uv: 0.4, cap: false }), M(cx));
    for (const [r2, zz] of [[0, d / 2 + 0.07], [Math.PI, -d / 2 - 0.07]]) { // two carved registers on each face
      const pw = hw - 0.3; B.add(bm, panel(pw, base - 2.1, 2), M(cx, 1.5 + (base - 2.1) / 2 + 0.15, zz, r2));
      const n = Math.max(2, Math.round(hw / 1.5)); for (let i = 0; i <= n; i++) B.inst(bm, pilaster(), M(cx - hw / 2 + 0.12 + (i * (hw - 0.24)) / n, 1.5, zz * 1.012, r2, [1.5, base - 1.7, 1.4]));
    }
    B.add(bm, panel(d - 0.4, base - 2.1, 2), M(cx + s * (hw / 2 + 0.07), 1.5 + (base - 2.1) / 2 + 0.15, 0, (s * Math.PI) / 2));
    B.add(bm, panel(d - 0.3, openH - 1.7, 2), M(s * (open / 2 - 0.065), 1.5 + (openH - 1.7) / 2, 0, (-s * Math.PI) / 2));
    B.inst(bm, figs.dvaraHi, M(s * (open / 2 + 0.85), 1.5, d / 2 + 0.36, 0, [s * -1.25, 1.35, 1.25]));
    for (const zz of [d / 2 + 0.05, -d / 2 - 0.05]) B.box(bm, 0.36, openH, 0.5, s * (open / 2 + 0.1), 0, zz);
    if (solid) {
      const c = [x + Math.cos(ry) * cx, z - Math.sin(ry) * cx], q = Math.abs(Math.cos(ry)) > 0.7; box(c[0] - (q ? hw : d) / 2 - 0.25, c[0] + (q ? hw : d) / 2 + 0.25, c[1] - (q ? d : hw) / 2 - 0.25, c[1] + (q ? d : hw) / 2 + 0.25);
    }
  }
  B.box('ashlar', open + 0.1, base - openH, d, 0, openH, 0);
  for (const s of [1, -1]) { B.box(bm, open + 0.7, 0.5, 0.55, 0, openH - 0.1, s * (d / 2 + 0.05)); B.inst(m.trim, kuduFine(), M(0, openH + 0.3, s * (d / 2 + 0.2), s > 0 ? 0 : Math.PI, [2.6, 1.1, 1.6])); }
  if (doors) for (const s of [-1, 1]) for (const zz of [0]) { // tall leaves folded back against the passage
    B.add(doors, panel(1.7, openH - 0.3, 3, 2), M(s * (open / 2 - 0.12), (openH - 0.3) / 2 + 0.05, zz, (-s * Math.PI) / 2)); }
  const pl = ratha(w, d, 0.25, 0.34, 0.34); B.add(m.trim, sweep(pl, scaleProf(PROF.kapota, 0.7, 0.95, base), { uv: 0.4 }));
  facePts(w, d).forEach(([r, zz, xx, len]) => { const n = Math.round(len / 1.3); for (let i = 0; i < n; i++) B.inst(m.trim, kudu(), M(...rot(r, -len / 2 + ((i + 0.5) * len) / n, 0.62), 0, 0.75).premultiply(M(xx, base + 0.16, zz)).multiply(M(0, 0, 0, r))); });
  let yy = base + 0.85, W = w * 0.93, D = d * 0.9;
  for (let i = 0; i < tiers; i++) {
    const t = i / Math.max(1, tiers - 1), k = 1 - 0.22 * t; yy = storey(B, yy, W, D, tierH * k * 1.22, m, figs, { seed: i, proj: 0.24 - 0.08 * t });
    W -= (w * 0.93 * (1 - taper)) / tiers; D -= (d * 0.9 * (1 - taper * 0.86)) / tiers;
  }
  // neck and wagon-vault crown
  B.add(m.wall, sweep(ratha(W - 0.5, D - 0.5, 0.15), [[0, 0], [0, 1.0], [0.4, 1.1], [0.45, 1.25], [0.2, 1.4]], { uv: 0.4 }), M(0, yy));
  { const n = Math.max(3, Math.round(W / 1.3)); for (const s of [0, Math.PI]) for (let i = 0; i < n; i++) B.inst(m.fig, i % 2 ? figs.sama : figs.tribhanga, M(0, yy, 0, s).multiply(M(-W / 2 + ((i + 0.5) * W) / n, 0.02, D / 2 - 0.08, 0, 0.56))); }
  yy += 1.35; const r = D * 0.47;
  B.add(m.trim, barrel(W * 0.98, r, 18), M(0, yy));
  { const n = Math.round(W / 0.55), pts = 15; // ribs over the vault
    for (let i = 0; i <= n; i++) { const g = new THREE.TorusGeometry(r * 1.005, 0.055, 5, pts, Math.PI + 1.1); g.rotateZ(-0.55); g.rotateY(Math.PI / 2); B.add(m.trim, g, M(-W * 0.47 + (i * W * 0.94) / n, yy + r * 0.62)); } }
  for (const s of [-1, 1]) { B.inst(m.trim, kuduFine(), M(s * W * 0.49, yy - 0.2, 0, (s * Math.PI) / 2, [r * 2.45, r * 2.15, 2.2])); B.inst(m.fig, figs.sama, M(s * (W * 0.49 + 0.2), yy + r * 0.28, 0, (s * Math.PI) / 2, r * 0.42)); }
  for (const s of [0, Math.PI]) for (const q of [-0.28, 0, 0.28]) B.inst(m.trim, kuduFine(), M(0, yy, 0, s).multiply(M(q * W, 0.05, r * 0.94, 0, [r * (q ? 0.7 : 1.05), r * (q ? 0.7 : 1.05), 1.8])));
  const top = yy + r * 1.6;
  B.box(m.trim, W * 0.94, 0.16, 0.34, 0, top - 0.02, 0);
  for (let i = 0; i < kal; i++) B.inst('gold', kalasam(), M(-W * 0.42 + (i * W * 0.84) / Math.max(1, kal - 1) + (kal === 1 ? W * 0.42 : 0), top + 0.12, 0, 0, Math.min(1.1, (W * 0.84) / kal / 0.9)));
  B.pop();
  return y + top + 1.9;
}

// Pillared hall. skip(x,z) leaves out pillars; roof carries a kapota eave and a parapet of small shrines.
export function mandapam(B, { x0, x1, z0, z1, y, h = 4, sp = 3, mat = 'granite', pil = pillarPlain(), pilMat = mat, roof = true, skip, crown = true, trim = 'plaster', collide = true, plinth = 0.25, ceiling }) {
  const nx = Math.max(1, Math.round((x1 - x0) / sp)), nz = Math.max(1, Math.round((z1 - z0) / sp)), k = h / 4, base = pil === pillarPlain() ? 3.55 : 4;
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (plinth) B.add('paving', sweep(rect(W + 1.1, D + 1.1), [[0.06, -0.3], [0.06, plinth * 0.6], [0, plinth]], { uv: 0.22 }), M(cx, y, cz));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const x = x0 + (W * i) / nx, z = z0 + (D * j) / nz; if (skip?.(x, z)) continue;
    B.inst(pilMat, pil, M(x, y + plinth, z, 0, [1, (h - plinth) / base, 1])); if (collide) colliders.push({ x, z, r: 0.36 });
  }
  for (let j = 0; j <= nz; j++) B.box(mat, W + 0.5, 0.42, 0.44, cx, y + h, z0 + (D * j) / nz);
  for (let i = 0; i <= nx; i++) B.box(mat, 0.44, 0.40, D + 0.5, x0 + (W * i) / nx, y + h + 0.01, cz);
  if (roof) {
    B.box(ceiling ?? mat, W + 0.8, 0.3, D + 0.8, cx, y + h + 0.42, cz);
    B.add(trim, sweep(rect(W + 0.8, D + 0.8), scaleProf(PROF.kapota, 0.85, 0.8, 0), { uv: 0.4, cap: false }), M(cx, y + h + 0.42, cz));
    if (crown) for (const [r, zz, xx, len] of facePts(W + 0.8, D + 0.8)) {
      const n = Math.max(1, Math.round(len / 1.7));
      for (let i = 0; i < n; i++) { const p = -len / 2 + ((i + 0.5) * len) / n; B.inst(trim, kudu(), M(cx + xx, y + h + 0.55, cz + zz, r).multiply(M(p, 0, 0.55, 0, 0.7, -0.2))); if (i % 2 === 0) B.inst(trim, len / n > 1.2 && n > 2 ? shala() : kuta(), M(cx + xx, y + h + 1.2, cz + zz, r).multiply(M(p, 0, -0.35, 0, 0.62))); }
    }
  }
  return k;
}

// ---- lamps ----
export const deepa = () => once('deepa', () => merge([lathe([[0.001, 0], [0.09, 0], [0.1, 0.02], [0.05, 0.035], [0.09, 0.06], [0.115, 0.085], [0.105, 0.085], [0.07, 0.06], [0.001, 0.055]], 14)]));
export const vilakku = () => once('vilakku', () => lathe(spline([[0.001, 0], [0.24, 0], [0.24, 0.03], [0.17, 0.07], [0.08, 0.12], [0.045, 0.2], [0.07, 0.26], [0.035, 0.34], [0.035, 0.6], [0.075, 0.66], [0.035, 0.72], [0.035, 0.98], [0.065, 1.03], [0.04, 1.08], [0.05, 1.12], [0.2, 1.17], [0.22, 1.22], [0.13, 1.21], [0.04, 1.2], [0.035, 1.26], [0.07, 1.32], [0.04, 1.38], [0.012, 1.5], [0.001, 1.52]], 90), 24));
export function standingLamp(B, fire, x, y, z, s = 1, mat = 'brass', light = 1, room = false) {
  B.inst(mat, vilakku(), M(x, y, z, 0, s)); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; fire.add(x + Math.cos(a) * 0.19 * s, y + 1.27 * s, z + Math.sin(a) * 0.19 * s, 0.05 * s, i ? 0 : light, room); }
}
export function smallLamp(B, fire, x, y, z, light = 0.45, mat = 'brass', room = false) { B.inst(mat, deepa(), M(x, y, z, 0, 1.15)); fire.add(x + 0.07, y + 0.13, z, 0.045, light, room); }
export const bell = () => once('bell', () => merge([lathe(spline([[0.005, 0.52], [0.05, 0.5], [0.12, 0.44], [0.16, 0.3], [0.19, 0.12], [0.25, 0.02], [0.255, 0], [0.225, 0.01], [0.17, 0.12], [0.13, 0.3], [0.02, 0.42]], 30), 22), at(new THREE.TorusGeometry(0.05, 0.016, 6, 12), 0, 0.57, 0), at(new THREE.SphereGeometry(0.05, 8, 8), 0, 0.0, 0), at(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5), 0, 0.2, 0)]));
export function hangingBell(B, x, y, z, s = 1, mat = 'bronze') { B.inst(mat, bell(), M(x, y - 0.6 * s - 0.5, z, 0, s)); B.box(mat, 0.02, 0.52, 0.02, x, y - 0.52, z); }

const rot = (r, x, z) => [Math.cos(r) * x + Math.sin(r) * z, 0, -Math.sin(r) * x + Math.cos(r) * z];

// Painted or engraved lettering and emblems on a plate
export function plate(assets, w, h, draw, o = {}) {
  const px = 512, t = assets.tex.canvas(px, Math.round((px * h) / w), draw), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, ...o })); m.receiveShadow = true; return m;
}
export const MAT = { cream: { wall: 'carvedPlaster', trim: 'plaster', fig: 'plaster' }, gold: { wall: 'goldCarved', trim: 'gold', fig: 'gold', base: 'goldCarved' }, silver: { wall: 'silver', trim: 'silver', fig: 'silver', base: 'silver' } };
