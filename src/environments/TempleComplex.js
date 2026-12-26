// Chapter 5. The temple of Sri Venkateswara, Swami Pushkarini and the Varaha Swamy shrine.
// Plan follows the published sequence: Mahadwaram, dhwajasthambham and bali pitham, Vendi Vakili,
// Tirumamani mandapam, Bangaru Vakili, and the sanctum beneath the Ananda Nilayam.
import * as THREE from 'three';
import { M, sweep, rect, ngon, ratha, panel, lathe, spline, tube, scaleProf, PROF } from '../core/geo.js';
import { YP, floors, box, colliders, TANK } from '../core/layout.js';
import { gopuram, mandapam, storey, pillar, pillarPlain, standingLamp, smallLamp, hangingBell, plate, MAT, kuta, kudu, kalasam, barrel, pilaster } from './Architecture.js';
import { stillWater, damp, polishedFloor } from '../effects/Water.js';
import { emblems } from './Alipiri.js';

export const T = { gate: -484, wallX: 34, back: -606, inner: -516, innerX: 21, innerBack: -592, blockX: 6.6, door: -536, sanctum: -566 };
const Y = YP;

function wall(B, x0, z0, x1, z1, h, t = 1.1) {
  const L = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = along ? L : t, d = along ? t : L;
  B.add('ashlar', sweep(rect(w, d), [[0.35, 0], [0.35, 0.5], [0.2, 0.6], [0.2, 1], [0, 1.12], [0, h - 0.5], [0.22, h - 0.38], [0.22, h - 0.12], [-0.1, h]], { uv: 0.3 }), M(cx, Y, cz));
  const n = Math.round(L / 2.6); for (let i = 0; i < n; i++) { const p = -L / 2 + ((i + 0.5) * L) / n; B.inst('plaster', kudu(), M(cx + (along ? p : 0), Y + h - 0.04, cz + (along ? 0 : p), along ? 0 : Math.PI / 2, [0.8, 0.9, 1.3])); }
  box(cx - w / 2 - 0.2, cx + w / 2 + 0.2, cz - d / 2 - 0.2, cz + d / 2 + 0.2);
}
const engraved = (txt, size = 62) => (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(16,12,9,.82)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px "Tiro Telugu", serif`; const L = txt.split('\n'); L.forEach((t, i) => g.fillText(t, w / 2, (h * (i + 0.5)) / L.length, w * 0.96)); };

export function buildTemple(ctx) {
  const { B, group, fire, figs, assets, smoke, waters, q } = ctx, t = T;
  B.add('paving', sweep(rect(100, 62), [[0, -1], [0, 0.03]]), M(6, Y, -452)); // Mada street plaza
  B.add('paving', sweep(rect(t.wallX * 2, t.gate - t.back), [[0, -1], [0, 0.035]]), M(0, Y, (t.gate + t.back) / 2));
  for (const s of [-1, 1]) B.add('paving', sweep(rect(14, 132), [[0, -1], [0, 0.028]]), M(s * (t.wallX + 7), Y, -546)); B.add('paving', sweep(rect(96, 14), [[0, -1], [0, 0.028]]), M(0, Y, t.back - 7));
  floors.push({ x0: -44, x1: 48, z0: -619, z1: -424, y: Y + 0.03 });

  // ---- Mahadwaram
  if (assets.models.gopuram) { assets.models.gopuram.position.set(0, Y, t.gate); group.add(assets.models.gopuram); } else gopuram(B, figs, { x: 0, y: Y, z: t.gate, w: 15, d: 9.4, open: 3.8, openH: 5.4, base: 6.6, tiers: 5, tierH: 2.5, m: MAT.cream, kal: 7, doors: 'carved' });
  { const e = plate(assets, 4.4, 1.6, emblems, { emissive: 0xffe0a8, emissiveIntensity: 0.25 }); e.position.set(0, Y + 8.95, t.gate + 5.35); e.rotation.x = -0.03; group.add(e); }
  for (const s of [-1, 1]) { wall(B, s * 7.6, t.gate, s * t.wallX, t.gate, 6); wall(B, s * t.wallX, t.gate, s * t.wallX, t.back, 6); }
  wall(B, -t.wallX, t.back, t.wallX, t.back, 6);
  for (const [s, txt] of [[-1, 'శ్రీ వేంకటేశాయ నమః'], [1, 'ఓం నమో నారాయణాయ']]) { const e = plate(assets, 5.4, 0.62, engraved(txt, 46)); e.position.set(s * 14, Y + 0.8, t.gate + 0.78); group.add(e); }
  // festival garland over the gate
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const g = tube([[s * (0.1 + i * 0.7), 5.2, 5.1], [s * (0.45 + i * 0.7), 4.5 - i * 0.05, 5.2], [s * (0.8 + i * 0.7), 5.2, 5.1]], 0.075, 20, 6); B.add('paint', g, M(0, Y, t.gate), i % 2 ? 0xe2a11a : 0xc8501a); }
  for (const s of [-1, 1]) { standingLamp(B, fire, s * 2.9, Y + 0.03, t.gate + 6.8, 1.35, 'brass', 1.4); standingLamp(B, fire, s * 1.5, Y + 0.03, t.gate - 6, 1.0); }

  // ---- open plaza before the gate: lamp column (deepa sthambham) and flanking halls
  { const x = 0, z = -446; B.add('granite', sweep(ngon(8, 1.5), [[0.2, 0], [0.2, 0.35], [0, 0.4], [0, 0.9], [-0.6, 1]]), M(x + 13, Y, z)); B.add('bronze', lathe(spline([[0.4, 0], [0.42, 0.3], [0.2, 0.6], [0.19, 6.6], [0.3, 6.8], [0.05, 7.6], [0.001, 8]], 40), 20), M(x + 13, Y + 1, z));
    for (let k = 0; k < 6; k++) { const y = Y + 2 + k * 0.98, r = 0.95 - k * 0.09; B.add('bronze', lathe([[0.19, 0], [r, 0.05], [r + 0.04, 0.12], [r - 0.05, 0.11], [0.19, 0.08]], 24), M(x + 13, y, z)); for (let i = 0; i < 9; i++) { const a = i * 0.698; fire.add(x + 13 + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r, 0.055, i === 3 && k === 1 ? 1.6 : 0); } } colliders.push({ x: x + 13, z, r: 1.7 }); }
  mandapam(B, { x0: -38, x1: -26, z0: -470, z1: -438, y: Y, h: 4.4, sp: 4, trim: 'plaster', pil: pillarPlain() }); for (const z of [-442, -454, -466]) smallLamp(B, fire, -26, Y + 0.28, z + 2, 0.6);

  // ---- first enclosure: colonnades along the walls, flagstaff and bali pitham
  for (const s of [-1, 1]) mandapam(B, { x0: s > 0 ? 28.2 : -32.6, x1: s > 0 ? 32.6 : -28.2, z0: -602, z1: -490, y: Y + 0.03, h: 4.2, sp: 4.4, plinth: 0.35, crown: false, trim: 'plaster' });
  for (const s of [-1, 1]) { mandapam(B, { x0: s > 0 ? 4.6 : -13.4, x1: s > 0 ? 13.4 : -4.6, z0: -511, z1: -494, y: Y + 0.03, h: 4.6, sp: 2.95, plinth: 0.3, pil: pillar(), pilMat: 'carved', trim: 'plaster' }); for (const z of [-496, -502.5, -509]) smallLamp(B, fire, s * 4.25, Y + 0.33, z, 0.8); }
  { const z = -505.5; B.add('gold', sweep(rect(2.1, 2.1), scaleProf(PROF.plinth, 0.35, 1.3)), M(0, Y, z)); B.add('gold', sweep(ngon(8, 0.7), [[0.12, 1.3], [0.12, 1.5], [0, 1.6], [-0.1, 2.1], [0.05, 2.2], [-0.35, 2.4]]), M(0, Y, z));
    const seg = []; for (let i = 0; i < 15; i++) { const r = 0.27 - i * 0.009, y = 2.35 + i * 0.7; seg.push([r + 0.055, y], [r + 0.055, y + 0.09], [r, y + 0.13], [r - 0.004, y + 0.66]); } seg.push([0.001, 12.9]); B.add('goldCarved', lathe(seg, 24), M(0, Y, z));
    for (let i = 0; i < 3; i++) { B.box('gold', 0.09, 0.08, 1.9 - i * 0.15, 0, Y + 11.4 + i * 0.42, z + 0.75); for (let k = 0; k < 4; k++) B.add('gold', lathe([[0.001, 0.12], [0.03, 0.1], [0.05, 0], [0.001, 0.01]], 8), M(0, Y + 11.24 + i * 0.42, z + 0.5 + k * 0.32)); } B.inst('gold', kalasam(), M(0, Y + 12.8, z, 0, 0.42)); colliders.push({ x: 0, z, r: 1.45 }); }
  { const z = -510; B.add('gold', sweep(rect(1.3, 1.3), scaleProf(PROF.plinth, 0.25, 0.8)), M(0, Y, z)); const pet = lathe(spline([[0.2, 0], [0.5, 0.1], [0.62, 0.3], [0.42, 0.5], [0.3, 0.55], [0.45, 0.72], [0.3, 0.86], [0.001, 0.9]], 30), 40, (a) => 1 + 0.05 * Math.abs(Math.cos(a * 6))); B.add('gold', pet, M(0, Y + 0.8, z)); colliders.push({ x: 0, z, r: 1.05 }); }

  // ---- Vendi Vakili, the silver entrance, and the inner enclosure
  gopuram(B, figs, { x: 0, y: Y, z: t.inner, w: 10, d: 5.6, open: 3, openH: 4.4, base: 5.3, tiers: 3, tierH: 2.05, m: { ...MAT.cream, base: 'silver' }, kal: 5, doors: 'silver' });
  for (const s of [-1, 1]) { wall(B, s * 5, t.inner, s * t.innerX, t.inner, 5); wall(B, s * t.innerX, t.inner, s * t.innerX, t.innerBack, 5); mandapam(B, { x0: s > 0 ? 17 : -20.2, x1: s > 0 ? 20.2 : -17, z0: -589, z1: -520, y: Y + 0.03, h: 3.7, sp: 3.4, plinth: 0.3, crown: false, trim: 'plaster' }); standingLamp(B, fire, s * 2.2, Y + 0.03, t.inner + 3.9, 1, 'brass', 1.2); }
  wall(B, -t.innerX, t.innerBack, t.innerX, t.innerBack, 5);
  // small shrines in the Vimana pradakshinam
  for (const [x, z, r] of [[-13.2, -582, Math.PI / 2], [13.2, -582, -Math.PI / 2], [13.6, -530, -Math.PI / 2]]) { B.push(M(x, Y, z, r)); B.add('carved', sweep(ratha(3.2, 3, 0.15), [[0.25, 0], [0.25, 0.6], [0, 0.7], [0, 2.7], [0.45, 2.8], [0.35, 3.1], [-0.3, 3.3]])); B.add('dark', new THREE.PlaneGeometry(1.1, 1.7), M(0, 1.6, 1.68)); for (const s of [-1, 1]) B.inst('carved', pilaster(), M(s * 0.72, 0.7, 1.7, 0, [1.4, 2.0, 1.4])); B.add('plaster', kuta().clone(), M(0, 3.2, 0, 0, 2.3)); B.pop(); box(x - 1.9, x + 1.9, z - 1.9, z + 1.9); const f = new THREE.Vector3(0, 0, 2.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), r); smallLamp(B, fire, x + f.x, Y + 0.05, z + f.z, 0.9); }

  // ---- Tirumamani mandapam before the golden door
  mandapam(B, { x0: -6.2, x1: 6.2, z0: -535.2, z1: -523.6, y: Y + 0.03, h: 4.5, sp: 3.05, plinth: 0.35, pil: pillar(), pilMat: 'carved', trim: 'plaster', skip: (x) => Math.abs(x) < 1.6 });
  floors.push({ x0: -6.7, x1: 6.7, z0: -535.8, z1: -523, y: Y + 0.38 }); floors.unshift(floors.pop());
  for (const s of [-1, 1]) { standingLamp(B, fire, s * 2.6, Y + 0.38, -534.4, 1.15, 'brass', 1.3); hangingBell(B, s * 2.4, Y + 4.5, -526.6, 1.3); B.inst('bronze', figs.dvaraHi, M(s * 3.9, Y + 0.75, -535, 0, [s * -1.18, 1.22, 1.18])); B.box('granite', 1.3, 0.38, 1, s * 3.9, Y + 0.38, -535); colliders.push({ x: s * 3.9, z: -535, r: 0.8 }); }
  smoke.push({ x: -2.6, y: Y + 2.1, z: -534.4, h: 2.6, w: 0.5, n: 7 });

  // ---- Swami Pushkarini
  const K = TANK, wy = Y - 1.9;
  const water = stillWater(new THREE.PlaneGeometry(K.w - 7, K.d - 7), 0, q, { deep: 0x12362b, ripple: 0.85, range: 150, depth: 2.6, bed: ctx.assets.tex.bake('paving').map }); water.position.set(K.x, wy, K.z); group.add(water); waters.push(water); damp(K.x, wy, K.z, 34);
  if (q.reflect && !q.lite && q.ao) { const wet = polishedFloor(72, 58, 0, Y + 0.036, -453.5, q, ctx.assets.tex.bake('paving'), { scale: 0.22, puddles: 1, gloss: 1.25 }); group.add(wet); waters.push(wet); }
  for (let i = 0; i < 9; i++) { const o = i * 0.42, h = i * 0.26, W = K.w - o * 2, D = K.d - o * 2; for (const s of [-1, 1]) { B.box('granite', W, 0.3, 0.46, K.x, Y - h - 0.26, K.z + s * (D / 2 - 0.2)); B.box('granite', 0.46, 0.3, D, K.x + s * (W / 2 - 0.2), Y - h - 0.26, K.z); } }
  for (const s of [-1, 1]) { B.add('paving', new THREE.BoxGeometry(K.w + 9, 0.6, 5), M(K.x, Y - 0.27, K.z + s * (K.d / 2 + 2.4))); B.add('paving', new THREE.BoxGeometry(5, 0.6, K.d + 9), M(K.x + s * (K.w / 2 + 2.4), Y - 0.27, K.z)); }
  floors.push({ x0: K.x - K.w / 2 - 5, x1: K.x + K.w / 2 + 5, z0: K.z - K.d / 2 - 5, z1: K.z + K.d / 2 + 5, y: Y + 0.04 }); box(K.x - K.w / 2 + 0.6, K.x + K.w / 2 - 0.6, K.z - K.d / 2 + 0.6, K.z + K.d / 2 - 0.6);
  { // low railing posts with lamps
    const n = 11; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const zz = K.z - K.d / 2 + (K.d * i) / n; if (s < 0 && i > 3 && i < 8) continue; const x = K.x + s * (K.w / 2 + 0.4); B.add('granite', sweep(rect(0.34, 0.34), [[0.05, 0], [0.05, 0.12], [0, 0.15], [0, 0.72], [0.08, 0.78], [0.05, 0.92]]), M(x, Y, zz)); if (i % 2 === 0) smallLamp(B, fire, x, Y + 0.92, zz, 0.5); } }
  // central water pavilion
  const pv = { x: K.x + 2, z: K.z - 2 }; B.add('granite', sweep(ratha(7.6, 7.6, 0.4), [[0.4, -1.5], [0.4, 0.4], [0.1, 0.5], [0.1, 1.5], [0.35, 1.6], [0.35, 1.85]]), M(pv.x, wy, pv.z)); mandapam(B, { x0: pv.x - 2.8, x1: pv.x + 2.8, z0: pv.z - 2.8, z1: pv.z + 2.8, y: wy + 1.8, h: 3.5, sp: 2.8, plinth: 0.1, trim: 'plaster', collide: false });
  B.push(M(pv.x, 0, pv.z)); { let y = wy + 1.8 + 3.5 + 1.1; y = storey(B, y, 4.6, 4.6, 2.1, MAT.cream, figs, { proj: 0.14 }); y = storey(B, y, 3.1, 3.1, 1.6, MAT.cream, figs, { proj: 0.1, door: false }); B.add('plaster', lathe(spline([[1.0, 0], [0.95, 0.5], [1.5, 0.7], [1.55, 1.2], [1.1, 1.9], [0.3, 2.35]], 24), 8), M(0, y)); B.inst('gold', kalasam(), M(0, y + 2.3, 0, 0, 0.8)); } B.pop();
  ctx.pavilion = pv; for (const s of [-1, 1]) smallLamp(B, fire, pv.x + s * 2.2, wy + 1.92, pv.z + 2.4, 1);

  // ---- Sri Varaha Swamy shrine, on the north-west bank of the tank
  const v = { x: 72, z: -506 }; B.push(M(v.x, Y, v.z));
  B.add('ashlar', sweep(ratha(9, 9, 0.35), [...scaleProf(PROF.plinth, 0.45, 1.3), [0, 1.32], [0, 4.2]], { uv: 0.4 })); facePanels(B, 9, 9, 1.4, 2.7); B.add('plaster', sweep(ratha(9, 9, 0.35), scaleProf(PROF.kapota, 0.7, 0.9, 4.2))); B.pop();
  B.push(M(v.x, 0, v.z)); { let y = Y + 5.0; y = storey(B, y, 7.4, 7.4, 2.5, MAT.cream, figs, {}); y = storey(B, y, 5.4, 5.4, 2.1, MAT.cream, figs, { seed: 1, proj: 0.16 }); B.add('carvedPlaster', sweep(ngon(16, 1.55), [[0, 0], [0, 0.9], [0.35, 1], [0.3, 1.15]]), M(0, y)); B.add('plaster', lathe(spline([[1.9, 0], [2.25, 0.4], [2.15, 1.1], [1.4, 1.9], [0.4, 2.3], [0.3, 2.45]], 26), 32, (a) => 1 + 0.03 * Math.abs(Math.cos(a * 8))), M(0, y + 1.1)); for (let i = 0; i < 4; i++) B.inst('plaster', kudu(), M(0, y + 1.1, 0, (i * Math.PI) / 2).multiply(M(0, 0, 1.95, 0, [1.7, 1.6, 1.6]))); B.inst('gold', kalasam(), M(0, y + 3.5, 0, 0, 0.95)); } B.pop();
  box(v.x - 4.9, v.x + 4.9, v.z - 4.9, v.z + 4.9);
  mandapam(B, { x0: v.x - 3.6, x1: v.x + 3.6, z0: v.z + 5.6, z1: v.z + 12.8, y: Y, h: 4, sp: 3.6, plinth: 0.35, pil: pillar(), pilMat: 'carved', trim: 'plaster' }); B.add('dark', new THREE.PlaneGeometry(1.6, 2.6), M(v.x, Y + 1.9, v.z + 4.95)); for (const s of [-1, 1]) { B.inst('carved', pilaster(), M(v.x + s * 1, Y + 0.4, v.z + 5, 0, [1.8, 3, 2])); standingLamp(B, fire, v.x + s * 1.5, Y + 0.35, v.z + 5.9, 1, 'brass', 1.2); } hangingBell(B, v.x, Y + 4, v.z + 12.2, 0.9);
  floors.push({ x0: v.x - 4.2, x1: v.x + 4.2, z0: v.z + 5, z1: v.z + 13.4, y: Y + 0.35 }); floors.unshift(floors.pop());
  B.add('paving', sweep(rect(34, 40), [[0, -0.8], [0, 0.02]]), M(60, Y, -502)); floors.push({ x0: 42, x1: 80, z0: -524, z1: -480, y: Y + 0.03 });
  // ---- Vakula Devi: a small shrine by the tank
  { const x = 51, z = -497; B.push(M(x, Y, z, 0)); B.add('carved', sweep(ratha(3.4, 3.2, 0.15), [[0.3, 0], [0.3, 0.55], [0, 0.65], [0, 2.9], [0.5, 3], [0.4, 3.3], [-0.3, 3.5]])); B.add('dark', new THREE.PlaneGeometry(1.2, 1.9), M(0, 1.65, 1.77)); B.inst('bronze', figs.mother, M(0, 0.66, 1.95, 0, 0.96)); for (const s of [-1, 1]) B.inst('carved', pilaster(), M(s * 0.8, 0.65, 1.82, 0, [1.5, 2.2, 1.6])); B.add('plaster', barrel(3.4, 1.25, 14), M(0, 3.45)); for (const s of [-1, 1]) B.add('plaster', kudu().clone(), M(s * 1.7, 3.35, 0, (s * Math.PI) / 2, [2.9, 2.6, 2])); for (const p of [-1, 0, 1]) B.inst('gold', kalasam(), M(p, 5.3, 0, 0, 0.45)); B.pop(); box(x - 2.1, x + 2.1, z - 2, z + 2); standingLamp(B, fire, x + 1.6, Y + 0.03, z + 2.6, 0.9, 'brass', 1.1); }
}
function facePanels(B, w, d, y, h) { for (let k = 0; k < 4; k++) { const L = k % 2 ? d : w, D = (k % 2 ? w : d) / 2; for (const s of [-1, 1]) { const pw = L * 0.3; B.add('carved', panel(pw, h, 1, 2), M(0, 0, 0, (k * Math.PI) / 2).multiply(M(s * L * 0.33, y + h / 2, D + 0.03))); } for (const p of [-0.49, -0.34, -0.18, 0.18, 0.34, 0.49]) B.inst('carved', pilaster(), M(0, 0, 0, (k * Math.PI) / 2).multiply(M(p * L, y, D + (Math.abs(p) < 0.17 ? 0.35 : 0.05), 0, [1.5, h, 1.5]))); } }
