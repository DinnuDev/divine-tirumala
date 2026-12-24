// Chapter 2. Alipiri: the great Garuda, the entrance gopuram, and the stone stair to Gali Gopuram.
import * as THREE from 'three';
import { M, sweep, rect, ratha, lathe, spline } from '../core/geo.js';
import { sculpt, smin, ell, cap } from '../core/sdf.js';
import { STEPS, pathX, pathY, floors, box } from '../core/layout.js';
import { rng } from '../core/noise.js';
import { pathStrip } from './Terrain.js';
import { gopuram, mandapam, smallLamp, standingLamp, plate, MAT, kuta, hangingBell } from './Architecture.js';

// Garuda kneeling on one knee with palms joined, wings raised behind. About 1.75 units tall.
async function garuda(k) {
  const f = (x, y, z) => {
    const ax = Math.abs(x);
    let d = ell(x, y, z, 0, 1.36, 0.03, 0.115, 0.14, 0.125); // head
    d = smin(d, cap(x, y, z, [0, 1.13, 0], [0, 1.28, 0.01], 0.075), 0.06);
    d = smin(d, ell(ax, y, z, 0.055, 1.35, 0.115, 0.05, 0.04, 0.045), 0.03); // cheeks
    d = smin(d, cap(x, y, z, [0, 1.375, 0.13], [0, 1.315, 0.20], 0.028, 0.012), 0.025); // beaked nose
    d = smin(d, ell(x, y, z, 0, 0.98, 0, 0.25, 0.22, 0.155), 0.09);
    d = smin(d, ell(x, y, z, 0, 0.72, 0.01, 0.17, 0.17, 0.14), 0.09);
    d = smin(d, ell(x, y, z, 0, 0.55, -0.02, 0.22, 0.14, 0.17), 0.08);
    // arms folded in anjali before the chest
    let a = min2(cap(ax, y, z, [0.26, 1.08, 0], [0.36, 0.83, 0.13], 0.075, 0.058), cap(ax, y, z, [0.36, 0.83, 0.13], [0.035, 0.98, 0.30], 0.055, 0.04)); d = smin(d, a, 0.04);
    d = smin(d, ell(ax, y, z, 0.022, 1.06, 0.315, 0.024, 0.11, 0.045), 0.012);
    // right knee raised, left knee on the ground
    d = smin(d, min2(cap(x, y, z, [-0.12, 0.52, 0], [-0.22, 0.56, 0.40], 0.125, 0.09), cap(x, y, z, [-0.22, 0.56, 0.40], [-0.21, 0.09, 0.36], 0.085, 0.06)), 0.05);
    d = smin(d, cap(x, y, z, [-0.21, 0.05, 0.33], [-0.23, 0.045, 0.56], 0.06, 0.045), 0.03);
    d = smin(d, min2(cap(x, y, z, [0.13, 0.5, 0], [0.24, 0.12, 0.26], 0.13, 0.09), cap(x, y, z, [0.24, 0.1, 0.26], [0.2, 0.08, -0.26], 0.085, 0.06)), 0.05);
    d = smin(d, Math.max(Math.abs(x) - 0.085 - (0.6 - y) * 0.09, Math.abs(z - 0.19 - (0.55 - y) * 0.16 - 0.012 * Math.sin(x * 60)) - 0.022, y - 0.62, 0.16 - y) * 0.8, 0.02); // front fall of the dhoti
    // crown
    d = smin(d, Math.max(Math.hypot(x, z - 0.01) - 0.13 + (y - 1.45) * 0.24 - 0.007 * Math.sin((y - 1.45) * 70), 1.44 - y, y - 1.8) * 0.9, 0.02);
    d = smin(d, Math.hypot(x, y - 1.82, z - 0.01) - 0.045, 0.02); d = Math.min(d, Math.max(Math.abs(Math.hypot(ax - 0.135, y - 1.3) - 0.035) - 0.014, Math.abs(z - 0.02) - 0.02));
    // wings: scalloped feather rows on a curved blade
    const X = ax - 0.15, Yw = y - 0.92, bend = z + 0.15 + X * X * 0.34; // wing axis rises up and outward
    const u = X * 0.62 + Yw * 0.785, v = X * 0.785 - Yw * 0.62, t = Math.min(1, Math.max(0, u / 1.02)), rows = Math.abs(Math.sin(u * 17));
    const lead = -0.07 - 0.10 * Math.sin(t * 3.1), trail = 0.12 + 0.36 * Math.sin(Math.min(1, t * 1.25 + 0.1) * 2.5) * (1 - t * 0.45) + 0.035 * rows;
    const w = Math.max(u - 1.0 - 0.02 * rows, -u - 0.06, lead - v, v - trail, Math.abs(bend) - 0.036 - 0.012 * rows * Math.max(0, Math.min(1, v * 5)));
    d = smin(d, w * 0.6, 0.03);
    return d;
  };
  return sculpt('garuda4', f, [-1.15, -0.05, -0.75], [1.15, 1.98, 0.7], 0.0165 / k, (x, y, z) => {
    const ax = Math.abs(x); const gold = [0.52, 0.33, 0.12], skin = [0.40, 0.225, 0.105], cloth = [0.25, 0.075, 0.04], green = [0.17, 0.155, 0.075];
    if (y > 1.45 && ax < 0.2) return gold; const X = ax - 0.15, Yw = y - 0.92, v = X * 0.785 - Yw * 0.62; if (z < -0.06 && y > 0.75 && (ax > 0.25 || y > 1.2)) return v < 0.03 ? gold : v < 0.16 ? cloth : v < 0.27 ? green : gold;
    if (y > 0.76 && y < 0.8 && z > 0.05) return gold; if (y < 0.66 && y > 0.2 && !(z > 0.3 && y < 0.35)) return y < 0.26 ? gold : cloth;
    const nk = Math.hypot(x, (y - 1.17) * 1.3); if (z > 0.06 && ax < 0.2 && nk > 0.13 && nk < 0.17) return gold; if (ax > 0.09 && ax < 0.19 && y > 1.24 && y < 1.34 && z < 0.08) return gold;
    return skin;
  });
}
const min2 = Math.min;

// Chakra, Namam and Shankha, the emblems that light up on Gali Gopuram
export function emblems(g, w, h) {
  g.clearRect(0, 0, w, h); const c = w / 2, u = h;
  g.fillStyle = '#fffdf4'; g.beginPath(); g.moveTo(c - u * 0.26, u * 0.08); g.lineTo(c - u * 0.12, u * 0.08); g.quadraticCurveTo(c - u * 0.12, u * 0.62, c, u * 0.70); g.quadraticCurveTo(c + u * 0.12, u * 0.62, c + u * 0.12, u * 0.08); g.lineTo(c + u * 0.26, u * 0.08); g.quadraticCurveTo(c + u * 0.28, u * 0.72, c + u * 0.05, u * 0.82); g.lineTo(c, u * 0.95); g.lineTo(c - u * 0.05, u * 0.82); g.quadraticCurveTo(c - u * 0.28, u * 0.72, c - u * 0.26, u * 0.08); g.fill();
  g.fillStyle = '#b3261a'; g.beginPath(); g.moveTo(c - u * 0.03, u * 0.08); g.lineTo(c + u * 0.03, u * 0.08); g.lineTo(c + u * 0.02, u * 0.6); g.lineTo(c, u * 0.64); g.lineTo(c - u * 0.02, u * 0.6); g.fill();
  g.strokeStyle = g.fillStyle = '#ffe9b0'; g.lineWidth = u * 0.035; const x = w * 0.16, y = u * 0.48; g.beginPath(); g.arc(x, y, u * 0.24, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, u * 0.06, 0, 7); g.fill(); g.lineWidth = u * 0.02; for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * u * 0.3, y + Math.sin(a) * u * 0.3); g.stroke(); }
  const s = w * 0.84; g.beginPath(); g.moveTo(s, u * 0.10); g.bezierCurveTo(s + u * 0.12, u * 0.2, s + u * 0.30, u * 0.35, s + u * 0.18, u * 0.62); g.bezierCurveTo(s + u * 0.12, u * 0.75, s + u * 0.03, u * 0.82, s, u * 0.92); g.bezierCurveTo(s - u * 0.02, u * 0.75, s - u * 0.22, u * 0.68, s - u * 0.18, u * 0.42); g.bezierCurveTo(s - u * 0.15, u * 0.25, s - u * 0.05, u * 0.2, s, u * 0.10); g.fill(); g.strokeStyle = '#7a4a1c'; g.lineWidth = u * 0.016; for (let i = 0; i < 4; i++) { const yy = u * (0.2 + i * 0.07), hw = u * (0.05 + i * 0.035); g.beginPath(); g.moveTo(s - hw, yy + u * 0.03); g.quadraticCurveTo(s, yy + u * 0.05, s + hw * 1.15, yy - u * 0.02); g.stroke(); } g.fillStyle = '#7a4a1c'; g.beginPath(); g.ellipse(s + u * 0.03, u * 0.6, u * 0.035, u * 0.14, 0.25, 0, 7); g.fill(); for (const q of [-1, 0, 1]) { g.fillStyle = '#ffe9b0'; g.beginPath(); g.ellipse(s + q * u * 0.24, q ? u * 0.42 : u * 0.03, u * 0.025, u * 0.06, q * 1.3, 0, 7); g.fill(); }
}

export async function buildAlipiri(ctx) {
  const { B, group, assets, fire, figs, q } = ctx, S = STEPS;
  // ---- Garuda on his pedestal
  const gx = -13.5, gz = 500, gy = 2;
  B.add('granite', sweep(rect(8.4, 8.4), [[0.3, 0], [0.3, 0.3], [0, 0.35], [0, 0.6]]), M(gx, gy, gz)); B.add('carved', sweep(rect(6.2, 6.2), [[0.35, 0.6], [0.35, 0.95], [0.05, 1.05], [0.05, 2.3], [0.4, 2.45], [0.4, 2.7], [0.1, 2.8]], { uv: 0.5 }), M(gx, gy, gz)); B.add('granite', lathe(spline([[2.7, 0], [2.9, 0.18], [2.6, 0.4], [2.45, 0.5], [2.75, 0.7], [2.5, 0.85], [0.01, 0.86]], 30), 32), M(gx, gy + 2.78, gz));
  const ext = assets.models.garuda;
  if (ext) { ext.position.set(gx, gy + 3.6, gz); group.add(ext); } else { const m = new THREE.Mesh(await garuda(q.sdf), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.44, metalness: 0.45 })); m.scale.setScalar(5.2); m.position.set(gx, gy + 3.55, gz); m.rotation.y = 0.35; m.castShadow = m.receiveShadow = true; m.name = 'garuda'; group.add(m);
    const gold = new THREE.MeshStandardMaterial({ color: 0xc08a35, metalness: 0.85, roughness: 0.38 }), ring = (r, t, x, y, z, rx, ry, rz, sx = 1, sy = 1) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 36), gold); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, 1); o.castShadow = true; m.add(o); };
    ring(0.125, 0.018, 0, 1.445, 0.01, 1.57, 0, 0); ring(0.112, 0.014, 0, 1.49, 0.01, 1.57, 0, 0); ring(0.135, 0.016, 0, 1.13, 0.075, 1.0, 0, 0, 1, 1.05); ring(0.185, 0.014, 0, 1.07, 0.075, 0.72, 0, 0, 1, 1.05); ring(0.19, 0.022, 0, 0.665, 0.0, 1.57, 0, 0, 1.03, 0.86); ring(0.2, 0.014, 0, 0.625, 0.0, 1.57, 0, 0, 1.05, 0.88);
    for (const s of [-1, 1]) { ring(0.075, 0.015, s * 0.305, 0.97, 0.055, 1.35, s * -0.35, 0); ring(0.052, 0.011, s * 0.115, 0.945, 0.25, 0.2, s * 1.1, 0); ring(0.052, 0.011, s * 0.145, 0.93, 0.232, 0.2, s * 1.1, 0); }
    ring(0.078, 0.012, -0.212, 0.17, 0.365, 1.57, 0, 0); }
  box(gx - 4.6, gx + 4.6, gz - 4.6, gz + 4.6);
  // ---- resting hall and small shrine opposite
  mandapam(B, { x0: 9, x1: 21, z0: 486, z1: 510, y: gy, h: 4.1, sp: 4, mat: 'granite', trim: 'plaster' });
  for (const z of [490, 498, 506]) smallLamp(B, fire, 9, gy + 0.25, z + 2, 0.4);
  // ---- entrance gopuram
  gopuram(B, figs, { x: 0, y: 2, z: 449, w: 13, d: 7, open: 4.6, openH: 5, base: 6.2, tiers: 3, tierH: 2.4, m: { ...MAT.cream }, kal: 5 });
  for (const s of [-1, 1]) { standingLamp(B, fire, s * 3.4, 2, 455, 1.25); B.box('ashlar', 11, 2.4, 0.7, s * 12, 2, 449); B.add('granite', sweep(rect(11, 0.7), [[0.02, 0], [0.14, 0.08], [0.14, 0.2], [0, 0.32]]), M(s * 12, 4.4, 449)); box(s * 6.4, s * 17.5, 448.6, 449.4); }
  { const e = plate(assets, 3.6, 1.35, emblems, { emissive: 0xffe2b0, emissiveIntensity: 0.15 }); e.position.set(0, 9.35, 453.15); group.add(e); }

  // ---- the stair
  const flight = (i) => ({ z0: S.z0 - i * (S.run + S.landing), y0: S.y0 + (i * (S.y1 - S.y0)) / S.flights });
  const rise = (S.y1 - S.y0) / S.flights, per = 88, R = rng(12), tread = sweep(rect(S.width, S.run / per + 0.05), [[0, 0], [0, 0.24], [-0.015, 0.265]]);
  const mark = new THREE.CircleGeometry(0.04, 9), kum = new THREE.CircleGeometry(0.015, 7);
  for (let i = 0; i < S.flights; i++) {
    const f = flight(i);
    for (let k = 0; k < per; k++) {
      const z = f.z0 - ((k + 0.5) * S.run) / per, y = f.y0 + ((k + 1) * rise) / per, a = Math.atan2(pathX(z - 0.5) - pathX(z + 0.5), 1), t = 0.86 + R() * 0.2;
      B.inst('granite', tread, M(pathX(z) + (R() - 0.5) * 0.03, y - 0.262, z, -a, 1, 0, (R() - 0.5) * 0.004), new THREE.Color(t * 1.1, t * 1.05, t).getHex());
      // turmeric and kumkum, applied by pilgrims to every step
      if (i < 5) for (let j = 0; j < 3; j++) { const px = pathX(z) + (j - 1) * 1.5 + (R() - 0.5) * 0.7, zz = z + S.run / per / 2 + 0.037; B.inst('paint', mark, M(px, y - 0.09 + R() * 0.02, zz, 0, 0.8 + R() * 0.7), 0xd9920e); B.inst('paint', kum, M(px, y - 0.09 + R() * 0.01, zz + 0.004), 0xa3130c); }
    }
  }
  // side walls with coping, lamp niches and a middle handrail
  for (let z = S.z0 - 2; z > S.z1 - 8; z -= 2.5) {
    const z2 = z - 2.5, xa = pathX(z), xb = pathX(z2), ya = pathY(z), yb = pathY(z2), L = Math.hypot(2.5, xb - xa, yb - ya) + 0.05, yaw = Math.atan2(xa - xb, 2.5), pitch = Math.atan2(yb - ya, Math.hypot(2.5, xb - xa));
    for (const s of [-1, 1]) {
      const px = (xa + xb) / 2 + s * (S.width / 2 + 0.28), py = (ya + yb) / 2; if (z < 205 && z > 192 && s < 0) continue;
      B.add('ashlar', new THREE.BoxGeometry(0.5, 1.9, L), M(px, py - 0.3, (z + z2) / 2, yaw, 1, pitch)); B.add('granite', new THREE.BoxGeometry(0.66, 0.14, L), M(px, py + 0.7, (z + z2) / 2, yaw, 1, pitch));
    }
  }
  for (let z = S.z0 - 6, n = 0; z > S.z1; z -= 10, n++) for (const s of [-1, 1]) { // lamp posts
    const x = pathX(z) + s * (S.width / 2 + 0.28), y = pathY(z) + 0.72; B.add('granite', sweep(rect(0.42, 0.42), [[0.06, 0], [0.06, 0.1], [0, 0.13], [0, 0.5], [0.1, 0.58], [0.1, 0.66], [-0.05, 0.7]]), M(x, y, z)); smallLamp(B, fire, x, y + 0.7, z, 0.55);
  }
  // roofed shelters over the landings, each with a wayside shrine
  for (let i = 0; i < S.flights - 1; i++) {
    const z0 = flight(i).z0 - S.run - 1, z1 = z0 - S.landing + 2, zc = (z0 + z1) / 2, cx = pathX(zc), y = pathY(zc), hw = 4.4;
    if (i !== 1) mandapam(B, { x0: cx - hw, x1: cx + hw, z0: z1, z1: z0, y: y - 0.02, h: 3.9, sp: 4.4, plinth: 0, skip: (x) => Math.abs(x - cx) < 2, crown: i !== 0, trim: 'plaster' });
    B.add('paving', sweep(rect(10, S.landing + 0.4), [[0, -0.5], [0, 0.01]]), M(cx, y, zc)); floors.push({ x0: cx - 5, x1: cx + 5, z0: z1 - 1.2, z1: z0 + 1.2, y: (x, z) => pathY(z) });
    const sx = cx + (i % 2 ? -1 : 1) * 6.6, sh = figs.sama;
    B.add('carved', sweep(ratha(2.4, 2.2, 0.12), [[0.2, -1.5], [0.2, 0.5], [0, 0.6], [0, 2.4], [0.4, 2.5], [0.3, 2.75], [-0.3, 2.95]]), M(sx, y, zc)); B.add('plaster', kuta().clone(), M(sx, y + 2.8, zc, 0, 1.9)); const fx = sx - Math.sign(sx - cx) * 1.2;
    B.add('dark', new THREE.PlaneGeometry(1.0, 1.4), M(fx - Math.sign(sx - cx) * 0.14, y + 1.3, zc, sx > cx ? -Math.PI / 2 : Math.PI / 2)); B.inst('bronze', sh, M(fx - Math.sign(sx - cx) * 0.2, y + 0.62, zc, sx > cx ? -Math.PI / 2 : Math.PI / 2, 0.58)); smallLamp(B, fire, fx - Math.sign(sx - cx) * 0.35, y + 0.55, zc + 0.55, 0.7); hangingBell(B, cx, y + 3.85, zc, 0.7);
  }
  // ---- Gali Gopuram, on the skyline above Tirupati
  const gg = 192; gopuram(B, figs, { x: pathX(gg), y: S.y1, z: gg, w: 15, d: 8, open: 4.4, openH: 5.2, base: 6.6, tiers: 5, tierH: 2.6, m: MAT.cream, kal: 7 });
  { const e = plate(assets, 7.4, 2.7, emblems, { emissive: 0xffe2b0, emissiveIntensity: 0.55 }); e.position.set(pathX(gg), S.y1 + 9.6, gg + 5.0); e.name = 'galiEmblem'; group.add(e); }
  B.add('paving', sweep(rect(26, 22), [[0, -4], [0, 0.0]]), M(pathX(gg), S.y1, gg)); floors.push({ x0: pathX(gg) - 13, x1: pathX(gg) + 13, z0: gg - 11, z1: gg + 9, y: S.y1 });
  B.add('paving', pathStrip(182, -428, 2.6, 0.04));
  // paved forecourt
  B.add('paving', sweep(rect(42, 74), [[0, -0.6], [0, 0.02]]), M(3, 2, 484)); floors.push({ x0: -18, x1: 24, z0: 447, z1: 521, y: 2.02 });
}
