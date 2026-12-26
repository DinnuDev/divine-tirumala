// Chapter 4. Upper Tirumala: forest path, Akasa Ganga, Papavinasanam, deer in the clearings.
import * as THREE from 'three';
import { detail, M, sweep, rect, lathe } from '../core/geo.js';
import { sculpt, smin, ell, cap } from '../core/sdf.js';
import { terrainH, pathX, pathY, YP, floors, colliders, box, BRANCHES } from '../core/layout.js';
import { noise3, rng } from '../core/noise.js';
import { fallingWater, stillWater, damp } from '../effects/Water.js';
import { boulder } from './SevenHills.js';
import { mandapam, standingLamp, smallLamp, kuta, hangingBell, pilaster } from './Architecture.js';

function cliff(cx, cz, y0, h, r0, a0, a1) { // horseshoe of layered quartzite, open towards the path
  const U = Math.round(90 * detail.k), W = Math.round(56 * detail.k), pos = [], uv = [], ix = [];
  for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) {
    const a = a0 + ((a1 - a0) * i) / U, face = Math.min(1, j / (W * 0.78)), back = Math.max(0, (j / W - 0.78) / 0.22), ca = Math.cos(a), sa = Math.sin(a), side = Math.pow(Math.abs((i / U) * 2 - 1), 3);
    let y = y0 - 0.6 + face * h * (1 - side * 0.93); const st = y * 0.62 + noise3(ca * 2, y * 0.15, sa * 2) * 1.4, f = st - Math.floor(st);
    let r = r0 + face * 1.6 + (f < 0.82 ? 0 : (f - 0.82) * 3.4) * (0.6 + noise3(Math.floor(st) * 3.1, ca * 3, sa * 3)) + noise3(ca * 4 + 3, y * 0.35, sa * 4) * 2.2 + noise3(ca * 13, y * 1.1, sa * 13) * 0.55 + noise3(ca * 34, y * 3, sa * 34) * 0.2;
    if (back) { r += back * 13 * (1 - side * 0.7); y = THREE.MathUtils.lerp(y, terrainH(cx + ca * (r + 1), cz + sa * (r + 1)) - 1.2, back ** 1.6); }
    pos.push(cx + ca * r, y, cz + sa * r); uv.push(a * r0 * 0.12, y * 0.12 + back);
  }
  for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; ix.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.userData.keepUV = true; return g;
}
export const deer = (k, grazing) => sculpt('deer' + (grazing ? 'G' : 'S'), (x, y, z) => { // about 1 m at the shoulder, facing +z
  const ax = Math.abs(x); let d = ell(x, y, z, 0, 0.84, -0.02, 0.15, 0.19, 0.46); d = smin(d, ell(x, y, z, 0, 0.86, 0.28, 0.13, 0.2, 0.2), 0.08); d = smin(d, ell(x, y, z, 0, 0.88, -0.34, 0.145, 0.18, 0.2), 0.08);
  const hd = grazing ? [0, 0.34, 0.86] : [0, 1.42, 0.62]; d = smin(d, cap(x, y, z, [0, 0.95, 0.38], hd, 0.095, 0.05), 0.09); const nz = grazing ? [0, 0.16, 0.96] : [0, 1.33, 0.84]; d = smin(d, cap(x, y, z, hd, nz, 0.062, 0.03), 0.03);
  d = Math.min(d, cap(ax, y, z, [0.04, hd[1] + 0.05, hd[2] - 0.03], [0.14, hd[1] + 0.12, hd[2] - 0.07], 0.028, 0.012));
  for (const [z0, kz, f] of [[0.3, 0.33, 0.3], [-0.38, -0.46, -0.4]]) d = smin(d, Math.min(cap(ax, y, z, [0.08, 0.76, z0], [0.085, 0.4, kz], 0.07, 0.028), cap(ax, y, z, [0.085, 0.4, kz], [0.085, 0.02, f], 0.027, 0.02)), 0.04);
  return smin(d, cap(x, y, z, [0, 0.95, -0.5], [0, 0.78, -0.58], 0.035, 0.02), 0.03);
}, [-0.3, -0.05, -0.75], [0.3, 1.75, 1.1], 0.034 / k, (x, y, z) => (y < 0.72 && Math.abs(z) < 0.35 && Math.abs(x) < 0.12 && y > 0.6 ? [0.5, 0.42, 0.33] : y > 0.72 && y < 1.02 && noise3(x * 17, y * 17, z * 17) > 0.36 ? [0.62, 0.52, 0.4] : [0.27, 0.13, 0.055]));

export async function buildForest(ctx) {
  const { B, group, fire, smoke, waters, q } = ctx, R = rng(404);
  // ---- Akasa Ganga
  const ax = -72, az = -185, ay = YP - 5; B.add('rock', cliff(ax - 1, az, ay, 17, 11.5, Math.PI * 0.42, Math.PI * 1.58)); colliders.push({ x: ax - 7, z: az, r: 6.4 });
  for (let a = 0.62; a < 1.4; a += 0.06) colliders.push({ x: ax - 1 + Math.cos(a * Math.PI) * 11.4, z: az + Math.sin(a * Math.PI) * 11.4, r: 1.4 });
  ctx.akasa = [fallingWater([[ax - 14.5, ay + 16.2, az, 2.6], [ax - 12.2, ay + 15.6, az, 2.8], [ax - 11.1, ay + 11.5, az + 0.1, 3.0], [ax - 10.5, ay + 7.6, az + 0.2, 3.6], [ax - 9.6, ay + 7.0, az + 0.2, 4.0], [ax - 9.2, ay + 3, az + 0.2, 4.3], [ax - 9, ay, az + 0.2, 4.6]], { speed: 1.05, thin: 0.36 }),
    fallingWater([[ax - 12.4, ay + 14.8, az + 4.2, 0.7], [ax - 11.3, ay + 14, az + 4.1, 0.8], [ax - 10.4, ay + 7, az + 4, 0.9], [ax - 9.9, ay, az + 4, 1.1]], { speed: 0.95, thin: 0.5 })]; group.add(...ctx.akasa);
  smoke.push({ x: ax - 8.4, y: ay + 0.1, z: az, h: 3.2, w: 4.6, n: 13, spray: true, sx: 2, sz: 4 });
  const pool = stillWater(new THREE.CircleGeometry(7.4, 48), 0, q, { deep: 0x173c36, ripple: 1.3, detail: 0.5, range: 60, depth: 1.3, bed: ctx.assets.tex.bake('rock').map, fall: [ax - 9, az, 1] }); pool.position.set(ax - 6.2, ay + 0.12, az); group.add(pool); waters.push(pool); damp(ax - 6.2, ay + 0.12, az, 7.4);
  const bg = [boulder(2.2), boulder(7.7), boulder(4.1)];
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = 7 + R() * 2.2, s = 0.35 + R() * 0.8; const x = ax - 6.2 + Math.cos(a) * r, z = az + Math.sin(a) * r; if (Math.cos(a) > 0.86) continue; B.inst('rock', bg[i % 3], M(x, ay + 0.05, z, R() * 6, [s * 1.2, s * 0.8, s])); }
  // fallen blocks bank up against both ends of the horseshoe, with scrub between them
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = s * (1.32 + R() * 0.75), r = 11 + R() * 9, sc = 0.7 + R() * 2.4 * Math.min(1, Math.abs(a) - 0.9), x = ax - 1 + Math.cos(a) * r, z = az + Math.sin(a) * r; if (Math.abs(z - az) < 7.5 && x > ax) continue; B.inst('rock', bg[i % 3], M(x, terrainH(x, z) + sc * 0.2, z, R() * 6, [sc * 1.3, sc, sc])); if (sc > 1) colliders.push({ x, z, r: sc }); }
  B.add('carved', sweep(rect(1.4, 1.2), [[0.12, -0.2], [0.12, 0.3], [0, 0.35], [0, 1.4]]), M(ax + 2, ay, az - 8.2)); B.add('plaster', kuta().clone(), M(ax + 2, ay + 1.4, az - 8.2, 0, 1.3)); smallLamp(B, fire, ax + 2, ay + 0.4, az - 7.3, 0.9);

  // ---- Papavinasanam: water from the hillside, led through a row of stone spouts
  const px = 74, pz = -285, py = YP - 4, wx = px + 9;
  B.add('ashlar', new THREE.BoxGeometry(2.2, 6.4, 25), M(wx + 1.1, py + 2.8, pz)); B.add('granite', sweep(rect(2.4, 25.2), [[0, 0], [0.22, 0.1], [0.22, 0.32], [0, 0.45]]), M(wx + 1.1, py + 6, pz)); box(wx, wx + 4, pz - 13, pz + 13);
  for (let i = 0; i < 7; i++) {
    const z = pz - 9 + i * 3; B.add('carved', sweep(rect(1.15, 1.15), [[0, 0], [0.05, 0.12], [0, 0.3], [0, 0.72], [0.12, 0.8], [0, 0.95]]), M(wx - 0.15, py + 2.75, z)); B.add('granite', lathe([[0.001, 0], [0.24, 0], [0.2, 0.55], [0.15, 0.8], [0.09, 0.8], [0.08, 0.6]], 12), M(wx - 0.6, py + 3.22, z, 0, 1, 0, Math.PI / 2 + 0.12));
    for (const s of [-1, 1]) B.inst('granite', pilaster(), M(wx - 0.02, py + 0.2, z + s * 1.5, -Math.PI / 2, [1.8, 5.6, 2]));
    group.add(fallingWater([[wx - 1.35, py + 3.13, z, 0.3], [wx - 1.62, py + 2.9, z, 0.32], [wx - 1.95, py + 1.9, z, 0.36], [wx - 2.1, py + 0.15, z, 0.5]], { speed: 0.8, thin: 0.22, seg: 24 }));
  }
  smoke.push({ x: wx - 2.1, y: py + 0.1, z: pz, h: 1.1, w: 1.7, n: 14, spray: true, sz: 19 });
  const basin = stillWater(new THREE.PlaneGeometry(6.6, 22), 0, q, { deep: 0x15403d, ripple: 1.1, detail: 0.5, range: 60, depth: 0.7, bed: ctx.assets.tex.bake('paving').map }); basin.position.set(wx - 3.35, py + 0.16, pz); group.add(basin); waters.push(basin); damp(wx - 3.35, py + 0.16, pz, 6);
  B.add('granite', new THREE.BoxGeometry(0.6, 0.55, 23), M(wx - 6.9, py + 0.12, pz)); for (const s of [-1, 1]) B.add('granite', new THREE.BoxGeometry(7, 0.55, 0.6), M(wx - 3.4, py + 0.12, pz + s * 11.3)); box(wx - 7.1, wx, pz - 11.5, pz + 11.5);
  B.add('paving', sweep(rect(9, 23), [[0, -0.5], [0, 0.03]]), M(wx - 11.6, py, pz)); floors.push({ x0: wx - 16, x1: wx - 7, z0: pz - 11.5, z1: pz + 11.5, y: py + 0.03 });
  mandapam(B, { x0: wx - 15.4, x1: wx - 11.4, z0: pz + 13, z1: pz + 17, y: py, h: 3.1, sp: 4, trim: 'granite', crown: true }); standingLamp(B, fire, wx - 9, py + 0.03, pz + 10, 0.9);

  // ---- side paths
  for (const b of BRANCHES) { const x0 = pathX(b.z), n = Math.ceil(Math.abs(b.x1 - x0) / 1.35); for (let i = 2; i < n; i++) { const x = x0 + ((b.x1 - x0) * i) / n; B.inst('granite', bg2, M(x, terrainH(x, b.z) - 0.06, b.z + (R() - 0.5) * 0.4, R() * 0.4 - 0.2)); } }
  // ---- oil lamps along the forest path, and a tree shrine
  for (let z = 176; z > -420; z -= 24) for (const s of [-1, 1]) { const x = pathX(z) + s * 3.1, y = pathY(z); if (Math.abs(z - 62) < 9 && s < 0) continue; B.add('granite', sweep(rect(0.36, 0.36), [[0.1, -0.4], [0.1, 0.2], [0, 0.25], [-0.03, 0.95], [0.08, 1.03], [0.08, 1.15]]), M(x, y, z)); smallLamp(B, fire, x, y + 1.15, z, 0.8); }
  { const z = -118, x = pathX(z) + 6.4, y = terrainH(x, z); mandapam(B, { x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6, y, h: 2.9, sp: 3.2, trim: 'plaster' }); B.add('carved', sweep(rect(1.3, 1.3), [[0.15, 0], [0.15, 0.3], [0, 0.4], [0, 1.5]]), M(x, y + 0.2, z)); B.inst('bronze', ctx.figs.sama, M(x - 0.8, y + 0.62, z, -Math.PI / 2, 0.5)); smallLamp(B, fire, x - 1.1, y + 0.3, z + 0.5, 0.9); hangingBell(B, x - 1.6, y + 2.8, z, 0.7); }
  // ---- deer
  const dm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), ds = await deer(q.sdf, false), dg = await deer(q.sdf, true);
  for (const [x, z, g, ry, s] of [[-17, -58, 0, 1.9, 1], [-20, -61, 1, 2.6, 0.95], [-22, -55, 1, 0.8, 1.05], [19, -232, 0, -2, 1], [22, -228, 1, -1.2, 0.9], [-14, 118, 1, 1.2, 1], [-17, 121, 0, 1.7, 1.08]]) { const X = pathX(z) + x, m = new THREE.Mesh(g ? dg : ds, dm); m.position.set(X, terrainH(X, z) - 0.02, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = true; group.add(m); }
}
const bg2 = sweep(rect(1.15, 2.6), [[0, 0], [0, 0.12], [-0.03, 0.15]]);
