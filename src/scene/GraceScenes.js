// The five scenes of grace: their figures, light and movement. Everything is a function of the scene's own
// clock, so pausing, slowing or skipping never leaves anything half done. The Lord is shown only by his
// discus, by light, and by the still image in the sanctum, which is never moved.
import * as THREE from 'three';
import { Builder, M, lathe, spline, tube, detail } from '../core/geo.js';
import { sculpt, figure, smin, ell, cap } from '../core/sdf.js';
import { rng } from '../core/noise.js';
import { withGlobals, patch } from '../core/shared.js';
import { groundH } from '../core/layout.js';
import { shaft } from '../effects/LightRays.js';
import { Fire } from '../effects/Fire.js';
import { boulder } from '../environments/SevenHills.js';
import { garudaFlying } from '../environments/Alipiri.js';
import { deepa, kuta } from '../environments/Architecture.js';
import { GRACE, POND, AK, HUT, F, flight, partId } from '../data/graceScenes.js';

const V = THREE.Vector3, { smoothstep: ss, lerp } = THREE.MathUtils, bump = (t, a, b, c, d) => ss(t, a, b) * (1 - ss(t, c, d));

// ---- shared pieces
const lotus = (open = 1) => { // one flower, about 0.5 m across, as a list of petals for the builder
  const o = []; for (const [n, r, tilt, s] of [[8, 0.12, 1.15 * open, 1], [8, 0.07, 0.75 * open, 0.9], [5, 0.03, 0.35 * open, 0.75]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + n * 0.2 + r * 9; o.push(M(0, 0.02, 0, a).multiply(M(0, 0, r, 0, [s, s, s], tilt))); } return o;
};
const petal = () => { const g = new THREE.SphereGeometry(1, 7, 6); g.translate(0, 1, 0); g.scale(0.065, 0.13, 0.022); return g; };
export function addLotus(B, m, x, y, z, s = 1, open = 1, tint = 0xe99aae) { const p = (addLotus.g ??= petal()); lotus(open).forEach((q, i) => B.inst(m, p, M(x, y, z, 0, s).multiply(q), i > 15 ? 0xf7d3d6 : tint)); B.inst(m, (addLotus.c ??= new THREE.CylinderGeometry(0.05, 0.03, 0.06, 9)), M(x, y + 0.06 * s, z, 0, s), 0xd9b23c); }
export function addPad(B, m, x, y, z, s, a) { B.inst(m, (addPad.g ??= new THREE.CircleGeometry(0.5, 14, 0.2, 5.9).rotateX(-Math.PI / 2)), M(x, y, z, a, s), [0x2c5a2b, 0x3a6a30, 0x46702f][(Math.abs(x * 7) | 0) % 3]); }

const elephant = (k) => sculpt('eleph4', (x, y, z) => { // a tusker with his trunk raised, facing +z, 3 m at the shoulder
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 2.0, -0.45, 0.92, 0.98, 1.5); d = smin(d, ell(x, y, z, 0, 2.12, 0.65, 0.8, 0.95, 0.75), 0.4); d = smin(d, ell(x, y, z, 0, 2.0, -1.35, 0.8, 0.9, 0.7), 0.35);
  d = smin(d, ell(x, y, z, 0, 2.72, 1.5, 0.52, 0.66, 0.56), 0.22); d = smin(d, ell(ax, y, z, 0.2, 3.12, 1.42, 0.27, 0.3, 0.32), 0.14); // head, with its two domes
  const T = [[0, 2.45, 1.95, 0.3], [0, 2.02, 2.42, 0.235], [0, 2.02, 2.9, 0.19], [0, 2.5, 3.2, 0.155], [0, 3.1, 3.18, 0.125], [0, 3.6, 3.0, 0.1], [0, 3.86, 3.16, 0.085]]; let tr = 9;
  for (let i = 0; i < T.length - 1; i++) tr = smin(tr, cap(x, y, z, T[i], T[i + 1], T[i][3], T[i + 1][3]), 0.07); d = smin(d, tr + 0.007 * Math.sin((y - z) * 34) * (z > 1.9 ? 1 : 0), 0.16);
  d = smin(d, cap(x, y, z, [0, 2.2, 1.85], [0, 1.95, 1.98], 0.16, 0.07), 0.1); // lower lip
  const ez = z - 1.05 + (ax - 0.5) * 0.42; d = smin(d, Math.max(ell(ax, y, z, 0.88, 2.5, 1.0 - (ax - 0.5) * 0.42, 0.52, 0.72, 0.4), Math.abs(ez) - 0.062 - 0.012 * Math.sin(ax * 11 + y * 5)) * 0.8, 0.07); // ears
  for (const [z0, kz, r] of [[0.75, 0.8, 0.3], [-1.45, -1.55, 0.34]]) d = smin(d, Math.min(cap(ax, y, z, [0.45, 1.7, z0], [0.46, 0.9, kz], r + 0.06, r - 0.04), cap(ax, y, z, [0.46, 0.9, kz], [0.46, 0.05, z0], r - 0.05, r - 0.02)), 0.18);
  d = smin(d, cap(x, y, z, [0, 2.4, -2.05], [0.05, 1.3, -2.25], 0.06, 0.035), 0.08); d += 0.006 * Math.sin(y * 21 + Math.sin(z * 6) * 1.4) * Math.sin(z * 9 + x * 5);
  return Math.min(d, cap(ax, y, z, [0.27, 2.28, 1.9], [0.38, 1.98, 2.5], 0.075, 0.06), cap(ax, y, z, [0.38, 1.98, 2.5], [0.36, 2.12, 2.98], 0.06, 0.02));
}, [-1.5, -0.05, -2.5], [1.5, 4.1, 3.5], 0.052 / Math.max(1, k), (x, y, z) => { const ax = Math.abs(x), tusk = Math.min(cap(ax, y, z, [0.27, 2.28, 1.9], [0.38, 1.98, 2.5], 0.085, 0.07), cap(ax, y, z, [0.38, 1.98, 2.5], [0.36, 2.12, 2.98], 0.07, 0.03)) < 0.012, eye = Math.hypot(ax - 0.44, y - 2.72, z - 1.86) < 0.07, fr = ss(noise(x, y, z), 0.45, 0.8) * (z > 1.2 ? 1 : 0); if (tusk) return [0.78, 0.7, 0.55]; if (eye) return [0.01, 0.008, 0.006]; const w = 0.8 + 0.3 * noise(x * 3, y * 3, z * 3); return [(0.105 + 0.13 * fr) * w, (0.092 + 0.07 * fr) * w, (0.083 + 0.055 * fr) * w]; });
const noise = (x, y, z) => 0.5 + 0.25 * (Math.sin(x * 5.1 + y * 3.3) + Math.sin(z * 4.7 - y * 6.1 + x));
const crocodile = (k) => sculpt('croc2', (x, y, z) => { // 5 m long, facing +z, jaws a little open
  const ax = Math.abs(x); let d = ell(x, y, z, 0, 0, -0.2, 0.46, 0.27, 1.25); d = smin(d, cap(x, y, z, [0, 0, 0.8], [0, 0.05, 1.4], 0.3, 0.25), 0.2);
  d = smin(d, Math.max(cap(x, y * 1.5, z, [0, 0.17, 1.4], [0, 0.42, 2.5], 0.27, 0.13)), 0.08); d = Math.min(d, cap(x, y * 1.5, z, [0, -0.02, 1.4], [0, -0.08, 2.4], 0.23, 0.1)); // jaws
  d = smin(d, ell(ax, y, z, 0.15, 0.27, 1.5, 0.075, 0.08, 0.11), 0.05); d = smin(d, ell(x, y, z, 0, 0.36, 2.44, 0.09, 0.05, 0.08), 0.04);
  d = smin(d, cap(x, y, z, [0, 0, -1.2], [0.25 * Math.sin(1), 0, -2.9], 0.27, 0.05), 0.16); d = smin(d, cap(ax, y, z, [0.35, -0.05, 0.5], [0.75, -0.2, 0.75], 0.1, 0.06), 0.06);
  const s = 0.05 * Math.max(0, Math.sin(z * 17)) * Math.max(0, 1 - Math.abs(ax - 0.14) * 14) * (z < 1.2 && y > 0 ? 1 : 0); for (let i = 0; i < 9; i++) d = Math.min(d, cap(ax, y, z, [0.13 - i * 0.004, 0.18 + i * 0.02, 1.62 + i * 0.09], [0.13 - i * 0.004, 0.12 + i * 0.02, 1.62 + i * 0.09], 0.02, 0.004));
  return (d - s) * 0.9;
}, [-0.95, -0.45, -3.1], [0.95, 0.55, 2.8], 0.046 / Math.max(1, k), (x, y, z) => { const w = 0.7 + 0.5 * noise(x * 6, y * 6, z * 5); return Math.hypot(Math.abs(x) - 0.17, y - 0.31, z - 1.55) < 0.06 ? [0.6, 0.42, 0.05] : y < -0.08 ? [0.3 * w, 0.28 * w, 0.18 * w] : [0.075 * w, 0.085 * w, 0.04 * w]; });

// people: painted by vertex colour. low = how far the upper body is lowered, for seated and kneeling figures
const HAIR = [0.013, 0.011, 0.01], SKIN = [0.27, 0.135, 0.07];
function person(key, k, { arms, legs = [], low = 0, extra, cloth, sash = cloth, hair = HAIR, skirt = false, dim = 1 }) {
  const up = figure({ arms, legs, skirt }), f = low ? (x, y, z) => { let d = Math.max(up(x, y + low, z), 0.86 - (y + low)); for (const s of [-1, 1]) d = smin(d, extra(x * s, y, z), 0.05); return d; } : up;
  return sculpt('gr-' + key, f, [-0.8, -0.05, -0.7], [0.8, 2.05 - low, 0.95], 0.03 / k, (x, y, z) => paintAt(x, y, z).map((v) => v * dim)); function paintAt(x, y, z) { const Y = y + low; if (Y > 1.66 && z < 0.06 + (Y - 1.7) * 0.5) return hair; if (Y < 0.98 && Y > 0.1 + (low ? low : 0) * 0.98) { const c = cloth, e = Y < 0.17 ? 0.6 : 0.86 + 0.14 * Math.sin(Math.atan2(z, x) * 17); return c.map((v) => v * e); } if (Math.abs(x - 0.16 + (1.45 - Y) * 0.1) < 0.055 && Y > 0.98 && Y < 1.5) return sash; return SKIN; }
}
const anjali = [[-1, [-0.27, 1.18, 0.12], [-0.03, 1.26, 0.27]], [1, [0.27, 1.18, 0.12], [0.03, 1.26, 0.27]]];
const crossed = (x, y, z) => Math.min(cap(x, y, z, [0.1, 0.16, 0.02], [0.4, 0.13, 0.3], 0.12, 0.085), cap(x, y, z, [0.4, 0.12, 0.3], [-0.1, 0.07, 0.38], 0.075, 0.05), ell(x, y, z, 0, 0.14, -0.02, 0.21, 0.15, 0.18));
const kneeling = (x, y, z) => Math.min(cap(x, y, z, [0.09, 0.32, -0.08], [0.13, 0.13, 0.36], 0.125, 0.09), cap(x, y, z, [0.13, 0.08, 0.36], [0.1, 0.06, -0.26], 0.075, 0.05), ell(x, y, z, 0, 0.3, -0.12, 0.2, 0.17, 0.18));

function discus(mats) { // Sudarsana: hub, sixteen spokes, two rims and tongues of flame
  const B = new Builder(mats), g = new THREE.Group(); B.add('gold', new THREE.TorusGeometry(0.82, 0.05, 10, 72)); B.add('gold', new THREE.TorusGeometry(0.66, 0.025, 8, 60)); B.add('gold', new THREE.TorusGeometry(0.2, 0.05, 10, 36)); B.add('gold', new THREE.SphereGeometry(0.12, 20, 14));
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; B.add('gold', new THREE.CylinderGeometry(0.014, 0.032, 0.5, 8), M(0, 0, 0, 0, 1, 0, a).multiply(M(0, 0.43, 0))); B.add('gold', new THREE.ConeGeometry(0.075, 0.26, 7), M(0, 0, 0, 0, 1, 0, a + 0.196).multiply(M(0, 0.98, 0, 0, [1, 1, 0.45]))); B.add('gold', new THREE.SphereGeometry(0.03, 8, 6), M(0, 0, 0, 0, 1, 0, a).multiply(M(0, 0.74, 0))); }
  B.build(g, { local: true, shadow: false }); return g;
}
export class GraceScenes {
  constructor(assets, q, ctx) { this.assets = assets; this.q = q; this.world = ctx; this.root = new THREE.Group(); this.root.name = 'grace'; this.items = []; }
  glow(color, size) { // a soft light in the air, always facing the viewer
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.assets.tex.soft(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 })); s.scale.setScalar(size); s.renderOrder = 8; return s;
  }
  paint() { return (this.pm ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, name: 'gracePaint' })); }
  mesh(geo, mat = this.paint()) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }
  petals(n, seed, color) { // petals that fall by the scene's clock; at(i, t) gives position or null
    const R = rng(seed), g = new THREE.SphereGeometry(1, 9, 5); g.scale(0.018, 0.004, 0.027); const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0x2a0c04 }), n), c = new THREE.Color(), d = []; m.frustumCulled = false; for (let i = 0; i < n; i++) { d.push([R(), R(), R(), R(), R()]); m.setColorAt(i, c.set(color[i % color.length])); }
    const o = new THREE.Object3D(); m.userData.set = (at) => { for (let i = 0; i < n; i++) { const p = at(d[i], i); if (p) { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3], p[4], p[3] * 0.7); o.scale.setScalar((p[5] ?? 1) * ss(o.position.distanceTo(this.world.camera.position), 0.7, 1.7)); } else o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }; return m;
  }
  async build() {
    const k = this.q.sdf, mats = this.assets.mats; this.assets.plain('leafy', { roughness: 1 }); this.assets.plain('clay', { roughness: 0.95, color: 0x9a5430 }); this.assets.plain('offering', { roughness: 0.9, color: 0xa86540, emissive: 0xffa050, emissiveIntensity: 0 });
    const add = (set, ...o) => { const g = new THREE.Group(); g.add(...o); g.visible = false; this.root.add(g); this.items.push({ g, set }); return g; }, made = (fn) => { const B = new Builder(mats), g = new THREE.Group(); fn(B); B.build(g, { local: true }); return g; };

    // ---- 1. Gajendra
    { const el = new THREE.Group(), cr = this.mesh(await crocodile(k)), flower = made((B) => addLotus(B, 'paint', 0, 0, 0, 1.5)), ch = discus(mats), halo = this.glow(0xffc870, 9), burst = this.glow(0xffe0a8, 26), y0 = POND.y - 1.02; el.add(this.mesh(await elephant(k)), flower, cr);
      el.position.set(POND.x - 5, y0, POND.z - 3); flower.position.set(0, 3.95, 3.2); const beam = shaft([POND.x - 6, POND.y + 62, POND.z - 30], [POND.x - 6, POND.y - 1, POND.z - 1], 0.7, 3.6, 0xffd08a, 0), hit = new V(), from = new V(POND.x - 34, POND.y + 46, POND.z - 60), p = new V();
      const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe6b8, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.position.set(POND.x - 6, POND.y + 0.03, POND.z - 0.6); m.renderOrder = 5; return m; });
      add((t) => {
        const free = ss(t, 16.5, 19.5), pull = 1 - free; el.rotation.set(0.05 * Math.sin(t * 1.7) * pull - 0.03, 1.07 + 0.03 * Math.sin(t * 1.1) * pull, 0.035 * Math.sin(t * 2.3) * pull); el.position.y = y0 + 0.05 * Math.sin(t * 1.4) + free * 0.25; flower.rotation.y = t * 0.1;
        cr.position.set(-2.55 - 0.12 * Math.sin(t * 3.1) * pull, 1.0 + 0.05 * Math.sin(t * 2.6) - ss(t, 16.2, 19) * 1.6, -1.5 - free * 0.6); cr.rotation.set(0.06 * Math.sin(t * 2.9) - free * 0.2, 1.57 + 0.1 * Math.sin(t * 1.9) * pull, 0.12 * Math.sin(t * 3.4) * pull);
        el.updateMatrixWorld(true); hit.set(-1.6, 1.7, -1.4).applyMatrix4(el.matrixWorld); const u = ss(t, 11.2, 16), away = ss(t, 18, 23.5); p.lerpVectors(from, hit, 1 - (1 - u) ** 1.6); p.y += Math.sin(u * 3.14) * 3 + away * away * 30; p.z -= away * 14; ch.visible = t > 11 && t < 23.4; ch.position.copy(p); ch.scale.setScalar(1.25); ch.rotation.set(0.25, 0.55, t * 9); halo.position.copy(p); halo.material.opacity = 0.75 * bump(t, 11.2, 12.4, 21, 23.5);
        burst.position.copy(hit); burst.material.opacity = 0.62 * bump(t, 15, 16.2, 17.2, 21); beam.material.uniforms.uS.value = 0.16 * bump(t, 11.5, 15, 19, 24); rings.forEach((r, i) => { const a = Math.max(0, t - 16 - i * 0.7); r.scale.setScalar(0.4 + a * 2.6); r.material.opacity = a > 0 ? 0.55 * Math.max(0, 1 - a / 4) : 0; });
      }, el, ch, halo, burst, beam, ...rings); }

    // ---- 2. Garuda bringing the hill
    { const { body, wing, mat } = await garudaFlying(k), bird = new THREE.Group(), hill = made((B) => {
        const R = rng(77), g = boulder(5.3, Math.min(9, Math.round(5 * detail.k ** 1.3))), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { let y = p.getY(i); const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); y = y < 0 ? y * (1.5 - r * 0.6) * 1.15 : y * 0.95; p.setY(i, y); const gr = ss(y, 0.02, 0.32) * (0.75 + 0.25 * Math.sin(x * 9 + z * 7)); c.set([lerp(0.75, 0.16, gr), lerp(0.62, 0.27, gr), lerp(0.52, 0.07, gr)], i * 3); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); B.add('rock', g, M(0, 0, 0, 0, 11));
        const tree = boulder(2.2, 2), at = (x, z) => { let y = 0; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 0.13) y = Math.max(y, p.getY(i)); return y * 11; };
        for (let i = 0; i < 90; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 0.86, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < 0.16) continue; const s = 0.55 + R() * 0.65; B.inst('leafy', tree, M(x * 11, at(x, z) + s * 0.5, z * 11, R() * 6, [s * 1.2, s * 1.35, s * 1.2]), [0x2c4a1c, 0x3a5a22, 0x4c6a28, 0x24401a][i % 4]); }
        const y = at(0, 0); B.add('gold', kuta().clone(), M(0, y - 0.4, 0, 0.4, 2.0)); }), left = new THREE.Group(), right = new THREE.Group(), S = 11;
      bird.add(this.mesh(body, mat)); for (const [g, s] of [[right, 1], [left, -1]]) { g.scale.setScalar(1.5); const m = this.mesh(wing(s), mat); m.position.set(-s * 0.16, -0.98, 0.15); g.position.set(s * 0.16, 0.98, -0.15); g.add(m); bird.add(g); } bird.scale.setScalar(S);
      const gold = this.glow(0xffc060, 90), dawn = this.glow(0xffb860, 260), b = new V(), n = new V(); const trail = this.petals(46, 5, [0xffd98a, 0xffc25a]); trail.material = new THREE.MeshBasicMaterial({ color: 0xffd590 }); trail.geometry.scale(6, 20, 5);
      add((t) => {
        b.fromArray(flight(t)); n.fromArray(flight(t + 0.1)).sub(b); const w = Math.sin(t * 2.7), yaw = Math.atan2(n.x, n.z); bird.position.copy(b); bird.position.y += -w * 0.7; bird.rotation.set(0.28, yaw, 0.05 * Math.sin(t * 0.7), 'YXZ'); right.rotation.set(0, -0.12 - 0.12 * w, -0.42 + 0.36 * w); left.rotation.set(0, 0.12 + 0.12 * w, 0.42 - 0.36 * w);
        hill.position.set(b.x + n.x * 8, bird.position.y + 29, b.z + n.z * 8); hill.rotation.y = yaw + 0.6 + t * 0.012; gold.position.set(b.x, b.y + 27, b.z); gold.material.opacity = 0.2 + 0.05 * Math.sin(t); dawn.position.set(-50, 300, -760); dawn.material.opacity = 0.7 * ss(t, 12, 19);
        trail.userData.set(([r1, r2, r3, r4]) => { const a = (t * 0.22 + r1) % 1; return [b.x - n.x * a * 420 + (r2 - 0.5) * 22, b.y + 16 + (r3 - 0.5) * 16 - a * 10, b.z - n.z * a * 420 + (r4 - 0.5) * 22, t + r1 * 6, r2 * 6 + t, 1 - a]; });
      }, bird, hill, gold, dawn, trail); }

    // ---- 3. Tirumalai Nambi and the hunter
    { const white = [0.62, 0.55, 0.42], grey = [0.42, 0.4, 0.38], gy = (x, z) => groundH(x, z), nx = AK.x + 5.6, nz = AK.z + 3.4, hx = AK.x + 3.4, hz = AK.z + 0.6;
      const walk = this.mesh(await person('nambi', k, { arms: [[-1, [-0.36, 1.52, 0.05], [-0.13, 1.83, 0.03]], [1, [0.3, 1.16, 0.02], [0.27, 0.93, 0.12]]], legs: [[-1, [-0.09, 0.5, 0.06], [-0.09, 0.06, 0.03]], [1, [0.09, 0.5, 0], [0.09, 0.07, -0.08]]], skirt: true, cloth: white, hair: grey })), pray = this.mesh(await person('nambi2', k, { arms: anjali, legs: [[-1, [-0.09, 0.5, 0.02], [-0.09, 0.06, 0]], [1, [0.09, 0.5, 0.02], [0.09, 0.06, 0]]], skirt: true, cloth: white, hair: grey }));
      const boy = this.mesh(await person('hunter', k, { arms: [[-1, [-0.24, 1.45, 0.34], [-0.1, 1.5, 0.64]], [1, [0.44, 1.46, 0.02], [0.13, 1.5, 0.2]]], legs: [[-1, [-0.12, 0.5, 0.1], [-0.13, 0.06, 0.1]], [1, [0.13, 0.5, -0.08], [0.15, 0.06, -0.14]]], skirt: true, cloth: [0.52, 0.3, 0.03], sash: [0.05, 0.16, 0.22] }));
      const pot = made((B) => B.add('brass', lathe(spline([[0.001, 0], [0.1, 0.01], [0.17, 0.09], [0.18, 0.17], [0.1, 0.26], [0.075, 0.3], [0.11, 0.33], [0.1, 0.335], [0.06, 0.3]], 26), 28))), bow = made((B) => { const a = []; for (let i = 0; i <= 20; i++) { const u = i / 10 - 1; a.push([0, u * 0.74, -0.2 * u * u + 0.03 * Math.sin(u * 3.14) * u]); } B.add('dark', tube(a, 0.014, 40, 7), M(-0.1, 1.5, 0.68)); B.add('paint', tube([[-0.1, 2.24, 0.48], [0.1, 1.5, 0.24], [-0.1, 0.76, 0.48]], 0.003, 24, 4), undefined, 0xd8c8a0); });
      const arrow = made((B) => { B.add('paint', new THREE.CylinderGeometry(0.009, 0.009, 0.86, 7), M(0, 0, 0, 0, 1, Math.PI / 2), 0xb58a4a); B.add('gold', new THREE.ConeGeometry(0.026, 0.1, 8), M(0, 0, 0.47, 0, 1, Math.PI / 2)); for (const r of [0, 2.1, 4.2]) B.add('paint', new THREE.PlaneGeometry(0.06, 0.16), M(0, 0, -0.34, 0, 1, 0, r).multiply(M(0.03, 0, 0, 0, 1, Math.PI / 2)), 0xd8c9a8); }); boy.add(bow);
      const strike = this.glow(0xfff0cc, 9), around = this.glow(0xffc868, 4.4), tail = this.glow(0xffdf9a, 1.3), sun = shaft([AK.x - 2, AK.y + 40, AK.z + 14], [AK.x - 9, AK.y + 2, AK.z], 1.2, 4.2, 0xffd694, 0), a0 = new V(hx, gy(hx, hz) + 1.42, hz), a1 = new V(AK.x - 12.2, AK.y + 14.4, AK.z + 0.2), dir = a1.clone().sub(a0).normalize();
      boy.position.set(hx, gy(hx, hz), hz); boy.scale.setScalar(0.9); boy.rotation.y = Math.atan2(dir.x, dir.z); pray.position.set(nx, gy(nx, nz), nz); pray.rotation.y = -1.75; pray.scale.setScalar(0.92); walk.scale.setScalar(0.92); arrow.quaternion.setFromUnitVectors(new V(0, 0, 1), dir); strike.position.copy(a1).addScaledVector(dir, -0.6); around.position.set(hx, gy(hx, hz) + 1.1, hz);
      const it = add((t) => {
        const arrive = ss(t, 0, 5.6), x = lerp(nx + 9, nx, arrive), z = lerp(nz + 3.2, nz, arrive), step = Math.sin(arrive * 34); walk.visible = pot.visible = t < 11.6; pray.visible = !walk.visible; walk.position.set(x, gy(x, z) + Math.abs(step) * 0.025, z); walk.rotation.set(0, -1.9, step * 0.02); const o = t > 6.6; pot.scale.setScalar(o ? 0.9 : 1); pot.position.set(o ? nx - 0.45 : x + 0.03, o ? gy(nx, nz) : gy(x, z) + 1.77 + Math.abs(step) * 0.025, o ? nz - 0.35 : z); if (!o) pot.rotation.z = step * 0.02; else pot.rotation.z = 0.0;
        boy.visible = t > 4.4 && t < 19; const u = THREE.MathUtils.clamp((t - 12.4) / 0.62, 0, 1); arrow.visible = t > 7 && t < 19 && boy.visible; arrow.position.lerpVectors(a0, a1, u).addScaledVector(dir, u ? 0 : 0.35); tail.position.copy(arrow.position); tail.material.opacity = u > 0 && u < 1 ? 0.8 : 0;
        around.material.opacity = 0.5 * bump(t, 4.2, 5, 5.6, 7.5) + 0.75 * bump(t, 17.4, 19, 19.6, 22.5); strike.material.opacity = 0.95 * bump(t, 12.9, 13.1, 13.5, 17); sun.material.uniforms.uS.value = 0.12 * bump(t, 13.5, 17, 24, 27.5);
        const r = t < 13 ? -0.05 : 1.1 * ss(t, 13, 17.2); for (const w of this.world.akasa) w.material.uniforms.uRise.value = r;
      }, walk, pray, boy, pot, arrow, strike, around, tail, sun); it.userData.end = () => { for (const w of this.world.akasa) w.material.uniforms.uRise.value = 1.1; }; }

    // ---- 4. Bhima the potter
    { const y = HUT.y, X = HUT.x + 1.4, Z = HUT.z - 2.1, clay = (B, m, x, yy, z, s, c) => { const p = (addLotus.g ??= petal()); lotus(1).forEach((q) => B.inst(m, p, M(x, yy, z, 0, s).multiply(q), c)); }, flowers = [], spots = [[0, 0], [-0.16, 0.09], [0.16, 0.08], [-0.08, -0.12], [0.1, -0.11]];
      const bhima = this.mesh(await person('bhima', k, { arms: anjali, low: 0.76, extra: crossed, cloth: [0.5, 0.42, 0.3] })), king = this.mesh(await person('tondaman', k, { arms: anjali, low: 0.6, extra: kneeling, cloth: [0.42, 0.05, 0.05], sash: [0.62, 0.4, 0.1], dim: 0.42 })); bhima.position.set(X - 0.05, y + 0.02, Z + 1.35); bhima.rotation.y = Math.PI; king.position.set(-0.95, F, -563.5); king.rotation.y = Math.PI - 0.3;
      for (const [dx, dz] of spots) { const f = made((B) => clay(B, 'offering', 0, 0, 0, 0.62, 0xffffff)), g2 = made((B) => clay(B, 'offering', 0, 0, 0, 0.36, 0xffffff)); f.userData.home = [X + dx, y + 0.74, Z + dz]; g2.position.set([0, -0.3, 0.3, -0.58, 0.58][flowers.length], F + 0.12, -566.4 + (flowers.length > 2 ? -0.05 : 0.02)); flowers.push([f, g2]); }
      const fire = new Fire(); fire.add(X - 0.42, y + 0.83, Z + 0.1, 0.05); fire.add(X + 0.42, y + 0.83, Z + 0.1, 0.05); const lamps = made((B) => { for (const s of [-1, 1]) B.inst('brass', deepa(), M(X + s * 0.42, y + 0.74, Z + 0.1, 0, 1)); }), lift = this.glow(0xffd48a, 2.6), feet = this.glow(0xffc070, 2.6); lift.position.set(X, y + 1.0, Z); feet.position.set(0, F + 0.3, -566.2);
      const gold = this.petals(40, 41, [0xffd070, 0xf3e2b0, 0xe0902a]), home = new THREE.Group(), shrine = new THREE.Group(); home.add(bhima, lamps, fire.build(0), lift, ...flowers.map((f) => f[0])); shrine.add(king, feet, gold, ...flowers.map((f) => f[1]));
      add((t, part) => {
        for (const f of flowers) for (const g of f) g.children[0].material.emissiveIntensity = part ? 0.16 : 0.9 * bump(t, 6.8, 9, 12, 13); home.visible = part === 0; shrine.visible = part === 1; if (part === 0) flowers.forEach(([f], i) => { const u = ss(t, 7.6 + i * 0.35, 12.6 + i * 0.2), h = f.userData.home; f.position.set(h[0] + Math.sin(u * 4 + i) * 0.12 * u, h[1] + u * u * 1.7, h[2]); f.rotation.y = u * 3 + i; f.scale.setScalar(Math.max(0.001, 1 - ss(u, 0.72, 1))); }); lift.material.opacity = 0.7 * bump(t, 7.4, 9.5, 11.5, 13); lift.position.y = y + 0.95 + ss(t, 8, 13) * 1.3;
        feet.material.opacity = 0.42 * ss(t, 1, 5); if (part === 1) gold.userData.set(([a, b, c, d]) => { const f = 2.6 - ((t * (0.22 + d * 0.12) + a * 2.6) % 2.6); return [(b - 0.5) * 2.4 + Math.sin(t + a * 9) * 0.06, F + 0.18 + f, -565.2 + (c - 0.5) * 1.6, t * 1.3 + a * 6, b * 6 + t * 0.6]; });
      }, home, shrine); }

    // ---- 5. Kulasekhara at the threshold
    { const king = this.mesh(await person('kula', k, { arms: anjali, low: 0.6, extra: kneeling, cloth: [0.55, 0.36, 0.1], sash: [0.34, 0.05, 0.03], dim: 0.42 })), crown = made((B) => { B.add('gold', lathe(spline([[0.001, 0.26], [0.03, 0.25], [0.05, 0.2], [0.095, 0.15], [0.12, 0.06], [0.135, 0.03], [0.13, 0], [0.12, 0]], 30), 30)); for (let i = 0; i < 10; i++) B.add('inPetal', new THREE.SphereGeometry(0.013, 8, 6), M(Math.sin(i * 0.628) * 0.13, 0.045, Math.cos(i * 0.628) * 0.13), i % 2 ? 0x1f6a3a : 0xb01828); });
      king.position.set(-0.68, F, -556.5); king.rotation.y = Math.PI + 0.12; crown.position.set(-0.08, F, -556.2);
      const cg = new THREE.PlaneGeometry(2.36, 3.36, detail.lite ? 60 : 120, 10), cp = cg.attributes.position, cc = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), yy = cp.getY(i) + 1.68, h = 1 - yy / 3.36; cp.setZ(i, Math.sin(x * 34 + Math.sin(x * 5) * 1.6) * (0.03 + 0.03 * h)); const e = yy < 0.2 || (yy > 0.3 && yy < 0.36) ? 1 : 0; const fold = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(x * 34 + Math.sin(x * 5) * 1.6)); cc.set((e ? [0.85, 0.5, 0.12] : [0.6, 0.12, 0.03]).map((v) => v * fold * (0.6 + 0.4 * h)), i * 3); } cg.computeVertexNormals(); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
      const curtain = this.mesh(cg, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffa050, emissiveIntensity: 0, name: 'tera' }), 'tera', (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb * 2.2;'); })); curtain.castShadow = false; curtain.position.set(0, F + 1.7, -558.62);
      const fire = new Fire(), spots = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) spots.push([s * (0.98 + 0.02 * i), -549.6 - i * 1.28]); spots.forEach(([x, z]) => fire.add(x, F + 0.09, z, 0.055)); const lamps = made((B) => spots.forEach(([x, z]) => B.inst('inBrass', deepa(), M(x, F, z, 0, 1)))), flames = fire.build(0), size = flames.children[0].geometry.attributes.aS;
      const under = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: withGlobals({ uA: { value: 0 } }), vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float uA; void main(){ float e = pow(max(0.0, 1.0 - abs(vU.x - 0.5) * 2.0), 0.8); gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * e * pow(vU.y, 2.2) * uA, 1.0); }' })); under.position.set(0, F + 0.012, -555.3); under.renderOrder = 6;
      const door = this.glow(0xffb45c, 6), rain = this.petals(70, 12, [0xf4ead0, 0xffb63e, 0xe2701c, 0xb0203a]); door.position.set(0, F + 1.7, -558.2);
      add((t) => {
        spots.forEach((_, i) => size.setX(i, 0.055 * ss(t, 0.8 + (i >> 1) * 0.95, 1.4 + (i >> 1) * 0.95))); size.needsUpdate = true; const g = ss(t, 6, 17); curtain.material.emissiveIntensity = 0.06 + 0.8 * g; under.material.uniforms.uA.value = 0.5 * g; door.material.opacity = 0.16 * g; curtain.rotation.x = 0.006 * Math.sin(t * 0.9);
        rain.userData.set(([a, b, c, d], i) => { const s = 9 + a * 6, u = (t - s) * (0.34 + d * 0.16); if (u < 0) return null; const yy = Math.max(0.01, 3.1 - u), on = yy > 0.011; return [(b - 0.5) * 2.1 + (on ? Math.sin(t * 1.1 + i) * 0.05 : Math.sin(s * 1.1 + i) * 0.05), F + yy, -557.7 + c * 3.6, on ? t * 1.4 + a * 6 : 0, b * 6]; });
      }, king, crown, curtain, lamps, flames, under, door, rain); }
    return this.root;
  }
  attach(scene) { this.scene = scene; scene.add(this.root); for (const i of this.items) i.g.visible = true; }
  ready() { this.scene.remove(this.root); this.root.traverse((o) => (o.matrixAutoUpdate = true)); for (const i of this.items) i.g.visible = false; } // compiled and uploaded; out of the way until needed
  show(k) { this.items.forEach((i, n) => (i.g.visible = n === k)); this.scene.add(this.root); this.k = k; }
  hide() { if (this.k == null) return; this.items[this.k].g.userData.end?.(); this.items[this.k].g.visible = false; this.scene.remove(this.root); this.k = null; }
  update(t, part) { if (this.k != null) this.items[this.k].set(t, part); }
}
export { GRACE, partId };
