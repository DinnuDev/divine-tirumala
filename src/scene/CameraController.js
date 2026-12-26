// Choreographed camera. GSAP drives time; position and gaze follow time-aware Catmull-Rom curves.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { SHOTS, INTRO, CHAPTERS } from '../data/journey.js';
import { GRACE, partId } from '../data/graceScenes.js';
import { groundH, terrainH, clearD, pathX, pathY } from '../core/layout.js';
import { FLIGHT } from '../data/journey.js';

const V = THREE.Vector3;
function track(keys) {
  let acc = 0; const T = keys.map((k, i) => (acc += i ? k.t : 0)), P = keys.map((k) => new V(...k.p)), L = keys.map((k) => new V(...k.l)), n = keys.length;
  const tan = (A, i) => { if (i === 0 || i === n - 1) return new V(); const a = A[i].clone().sub(A[i - 1]).divideScalar(T[i] - T[i - 1]), b = A[i + 1].clone().sub(A[i]).divideScalar(T[i + 1] - T[i]); return a.lerp(b, (T[i] - T[i - 1]) / (T[i + 1] - T[i - 1])); };
  const tp = P.map((_, i) => tan(P, i)), tl = L.map((_, i) => tan(L, i));
  const her = (A, tA, i, u, h, out) => { const u2 = u * u, u3 = u2 * u; return out.set(0, 0, 0).addScaledVector(A[i], 2 * u3 - 3 * u2 + 1).addScaledVector(tA[i], (u3 - 2 * u2 + u) * h).addScaledVector(A[i + 1], -2 * u3 + 3 * u2).addScaledVector(tA[i + 1], (u3 - u2) * h); };
  return { T, dur: acc, keys, sample(t, p, l) { let i = 0; while (i < n - 2 && t >= T[i + 1]) i++; const h = T[i + 1] - T[i], u = THREE.MathUtils.clamp((t - T[i]) / h, 0, 1); her(P, tp, i, u, h, p); her(L, tl, i, u, h, l); const s = u * u * (3 - 2 * u); return { fov: keys[i].fov + (keys[i + 1].fov - keys[i].fov) * s, i, u }; } };
}
// One unbroken flight along a drawn path. The path is lifted clear of the ground and trees, smoothed, then measured,
// so that the camera keeps an even speed however far apart the points were placed.
function flight({ points, gaze, time, caps }) {
  const raw = new THREE.CatmullRomCurve3(points.map((p) => new V(...p)), false, 'centripetal'); raw.arcLengthDivisions = 600; const N = 420, a = raw.getSpacedPoints(N);
  const room = a.map((p) => { const open = clearD(p.x, p.z) < 2 || Math.abs(p.x - pathX(p.z)) < 5; return terrainH(p.x, p.z) + (open ? 5 : 21); });
  for (let k = 0; k <= N; k++) { let m = 0; for (let i = -14; i <= 14; i++) { const o = Math.min(N, Math.max(0, k + i)); m = Math.max(m, (room[o] - a[o].y) * Math.cos((i / 15) * 1.57)); } a[k].lift = m; }
  for (let k = 0; k <= N; k++) { let s = 0, w = 0; for (let i = -10; i <= 10; i++) { const o = Math.min(N, Math.max(0, k + i)); s += a[o].lift; w++; } a[k].ny = a[k].y + Math.max(s / w, room[k] - a[k].y); } a.forEach((p) => (p.y = p.ny));
  const c = new THREE.CatmullRomCurve3(a.filter((_, i) => i % 6 === 0 || i === N), false, 'centripetal'); c.arcLengthDivisions = 1200; const len = c.getLength(), end = new V(...gaze), q = new V(), at = (t) => { const u = THREE.MathUtils.clamp(t / time, 0, 1), e = 0.05, v = 1 / (1 - e); return u < e ? (v * u * u) / (2 * e) : u > 1 - e ? 1 - (v * (1 - u) ** 2) / (2 * e) : v * (u - e / 2); }; // eased only at the two ends
  return { T: caps.map((k) => k.t), dur: time, keys: caps, len, sample(t, p, l) { const s = at(t); c.getPointAt(s, p); c.getPointAt(Math.min(1, s + 58 / len), q); const k = THREE.MathUtils.smoothstep(s, 0.90, 0.985); l.copy(q); l.y -= 7; if (s + 58 / len > 1) l.addScaledVector(c.getTangentAt(1), (s + 58 / len - 1) * len); const o = THREE.MathUtils.smoothstep(s, 0.665, 0.735) * (1 - THREE.MathUtils.smoothstep(s, 0.885, 0.925)); l.lerp(q.set(0, 121, -532), o); l.lerp(end, k); return { fov: 52 - 8 * Math.max(k, o * 0.5), i: 0, u: s }; } };
}
export class CameraController {
  constructor(camera, app) { this.camera = camera; this.app = app; this.look = new V(0, 60, 0); this.tracks = { intro: track(INTRO) }; for (const k in SHOTS) this.tracks[k] = track(SHOTS[k]); GRACE.forEach((g, k) => g.parts.forEach((p, i) => (this.tracks[partId(k, i)] = track(p)))); this.tracks.flight = flight(FLIGHT); this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.state = { t: 0 }; this.speed = 1; this.active = null; this.bob = 0; this.drift = 0; }
  play(id, { from = 0, onKey, onDone } = {}) {
    this.stop(); const tr = this.tracks[id]; this.active = id; this.state.t = from; this.onKey = onKey; let last = -1;
    this.tween = gsap.to(this.state, { t: tr.dur, duration: Math.max(0.01, tr.dur - from), ease: 'none', onUpdate: () => { let i = 0; while (i < tr.T.length - 1 && this.state.t >= tr.T[i + 1] - 0.01) i++; while (last < i) { last++; if (tr.T[last] >= from - 0.01) onKey?.(tr.keys[last], last); } }, onComplete: () => { this.active = this.active === id ? 'hold:' + id : this.active; onDone?.(); } });
    this.tween.timeScale(this.speed); return this.tween;
  }
  // never through a step or a rise: a soft floor at eye height over the averaged ground
  above(p) { if (p.y > 112 + 9) return p.y; let g = 0; for (let i = -2; i <= 2; i++) g += groundH(p.x, p.z + i * 1.6); const f = g / 5 + 1.42, d = p.y - f; return d > 3 ? p.y : f + 0.5 * (d + Math.sqrt(d * d + 0.12)); }
  setSpeed(s) { this.speed = s; if (this.tween) gsap.to(this.tween, { timeScale: s, duration: 0.6 }); }
  pause(p) { if (this.tween) { p ? gsap.to(this.tween, { timeScale: 0.0001, duration: 0.8 }) : gsap.to(this.tween, { timeScale: this.speed, duration: 0.8 }); } this.paused = p; }
  stop() { this.tween?.kill(); this.tween = null; this.active = null; this.paused = false; }
  // wider lens on tall screens so that towers still fit; slightly longer on very wide ones
  lens(f) { const a = this.camera.aspect; return a < 1 ? Math.min(78, f * (1 + (1 - a) * 0.75)) : a > 2 ? f * Math.max(0.78, 1 - (a - 2) * 0.16) : f; }
  update(dt) {
    if (!this.active) { this.lift(0); return; } const id = this.active.replace('hold:', ''), tr = this.tracks[id], c = this.camera, s = tr.sample(this.state.t, c.position, this.look); this.drift += dt;
    if (id !== 'sanctum' && id !== 'intro') c.position.y = this.above(c.position);
    if (id === 'alipiri' && s.i > 4) { this.bob += dt * 5.2 * this.speed; c.position.y += Math.sin(this.bob) * 0.028; c.position.x += Math.sin(this.bob / 2) * 0.018; const st = Math.floor(this.bob / Math.PI / 2); if (st !== this.lastStep) { this.lastStep = st; if (!this.paused) this.app.audio.step('stone'); } }
    const d = this.drift, k = id === 'sanctum' ? 0.0016 : 0.004, dist = c.position.distanceTo(this.look); this.tmp ??= new V(); this.tmp.copy(this.look).add(new V(Math.sin(d * 0.31) * dist * k, Math.sin(d * 0.23 + 1) * dist * k * 0.7, 0)); c.lookAt(this.tmp); if ((id === 'hills' || id === 'flight') && !this.still) c.rotateZ(this.bank(tr, id === 'flight' ? 0.42 : 0.30)); const f = this.lens(s.fov); if (Math.abs(f - c.fov) > 0.01) { c.fov = f; c.updateProjectionMatrix(); }
    this.lift(id === 'sanctum' ? THREE.MathUtils.smoothstep(this.state.t, tr.dur - 8, tr.dur) : 0);
  }
  // lean into a turn, as anything that flies does: the lean follows the sideways pull of the path itself
  bank(tr, k) {
    const t = this.state.t, w = 1.1, [a, b, c, l] = (this.pts ??= [new V(), new V(), new V(), new V()]); tr.sample(Math.max(0, t - w), a, l); tr.sample(t, b, l); tr.sample(Math.min(tr.dur, t + w), c, l);
    const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z, m = Math.hypot(ux, uz) * Math.hypot(vx, vz); if (m < 0.4) return 0; const turn = Math.asin(THREE.MathUtils.clamp((ux * vz - uz * vx) / m, -1, 1)) / w, pull = turn * (Math.hypot(vx, vz) / w); return THREE.MathUtils.clamp(-pull * k / 9.8 * 3, -0.2, 0.2) * Math.min(1, t / 3, (tr.dur - t) / 3);
  }
  // the last view makes room for the closing words: the figure moves up on tall screens, aside on wide ones
  lift(k) {
    const c = this.camera, el = (this.finalEl ??= document.getElementById('final')), tall = c.aspect < 1.1, up = k && tall ? k * THREE.MathUtils.clamp((el.offsetHeight / innerHeight) * 0.66, 0.13, 0.24) : 0, side = k && !tall ? k * (innerHeight < 500 ? 0.11 : c.aspect < 1.9 ? 0.05 : 0) : 0;
    if (up === this.up && side === this.side && c.aspect === this.la) return; this.up = up; this.side = side; this.la = c.aspect;
    if (up || side) c.setViewOffset(1000 * c.aspect, 1000, -1000 * c.aspect * side, 1000 * up, 1000 * c.aspect, 1000); else c.clearViewOffset();
  }
}
export { CHAPTERS };
