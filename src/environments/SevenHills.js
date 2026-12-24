// Chapter 3. The overlook, the big falls, rocks and cliff shrine. The seven summits themselves are
// part of the terrain (see core/layout.js), joined by the ridge line that stands for Adisesha.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { detail, M, sweep, ngon } from '../core/geo.js';
import { terrainH, pathX, pathY, floors, colliders, clearD } from '../core/layout.js';
import { noise3, rng } from '../core/noise.js';
import { meshH } from './Terrain.js';
import { fallingWater } from '../effects/Water.js';
import { mandapam, standingLamp, smallLamp, kuta, hangingBell } from './Architecture.js';

export function boulder(seed, sub = Math.round(3 * detail.k ** 1.4)) {
  let g = new THREE.IcosahedronGeometry(1, sub); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = noise3(v.x * 1.1 + seed, v.y * 1.1, v.z * 1.1) * 0.7 + noise3(v.x * 3 + seed, v.y * 3, v.z * 3) * 0.22 + noise3(v.x * 8 + seed, v.y * 8, v.z * 8) * 0.07, st = Math.round(v.y * 4 + n) * 0.03;
    v.multiplyScalar(1 + n + st); v.y *= 0.72; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
// walk downhill from a point, giving a natural line for a cascade
export function descend(x, z, n, step, w0, w1) {
  const out = []; let dx = 0, dz = 0;
  for (let i = 0; i < n; i++) {
    out.push([x, meshH(x, z) + 1.3, z, w0 + ((w1 - w0) * i) / n]); const e = 6, gx = meshH(x + e, z) - meshH(x - e, z), gz = meshH(x, z + e) - meshH(x, z - e), l = Math.hypot(gx, gz) || 1;
    dx = dx * 0.5 - (gx / l) * 0.5; dz = dz * 0.5 - (gz / l) * 0.5; const m = Math.hypot(dx, dz) || 1; x += (dx / m) * step; z += (dz / m) * step;
  }
  return out;
}
export function buildSevenHills(ctx) {
  const { B, group, fire, smoke, q } = ctx, ox = pathX(62) - 13, oy = pathY(62);
  // overlook terrace
  B.add('paving', sweep(ngon(8, 9), [[0, -9], [0, 0.04]], { uv: 0.22 }), M(ox, oy, 62)); floors.push({ x0: ox - 8.3, x1: ox + 8.3, z0: 53.7, z1: 70.3, y: oy + 0.04 }, { x0: ox + 5, x1: pathX(62) - 3, z0: 57, z1: 67, y: oy + 0.04 });
  B.add('paving', new THREE.BoxGeometry(8, 0.5, 6), M(ox + 6, oy - 0.215, 62));
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 8 - (i / 8) * Math.PI * 2, b = a - Math.PI / 4, xa = Math.cos(a) * 8.7, za = Math.sin(a) * 8.7, xb = Math.cos(b) * 8.7, zb = Math.sin(b) * 8.7; if ((xa + xb) / 2 > 7) continue; const L = Math.hypot(xb - xa, zb - za), ry = Math.atan2(xb - xa, zb - za); B.add('ashlar', new THREE.BoxGeometry(0.42, 0.9, L), M(ox + (xa + xb) / 2, oy + 0.4, 62 + (za + zb) / 2, ry)); B.add('granite', new THREE.BoxGeometry(0.58, 0.13, L + 0.1), M(ox + (xa + xb) / 2, oy + 0.9, 62 + (za + zb) / 2, ry)); for (let t = 0.1; t < 1; t += 0.2) colliders.push({ x: ox + xa + (xb - xa) * t, z: 62 + za + (zb - za) * t, r: 0.7 }); }
  mandapam(B, { x0: ox - 2, x1: ox + 2, z0: 67.2 - 1.2, z1: 70 - 0.4, y: oy + 0.04, h: 3, sp: 4, plinth: 0.12, crown: true, trim: 'plaster' });
  B.add('carved', kuta().clone(), M(ox, oy + 0.16, 68.4, 0, 1.3)); smallLamp(B, fire, ox - 0.5, oy + 0.18, 67.2, 0.8); standingLamp(B, fire, ox - 3.4, oy + 0.04, 67, 1); hangingBell(B, ox, oy + 3, 66.3, 0.8);
  // cascades
  const falls = [descend(-262, -30, 40, 2.4, 4, 9), descend(-318, 232, 38, 2.4, 3, 7), descend(-470, 60, 46, 2.5, 5, 10)];
  for (const f of falls) { group.add(fallingWater(f, { speed: 1.9, thin: 0.42, seg: 160 })); const e = f.at(-1); smoke.push({ x: e[0], y: e[1], z: e[2], h: 9, w: 17, n: 8, spray: true, sx: 8, sz: 8 }); }
  ctx.valleyFalls = falls;
  // boulders on the slopes beside the route
  const R = rng(66), geos = [boulder(1), boulder(5.5), boulder(9.1)], N = Math.round(420 * (0.4 + q.trees * 0.6));
  for (let i = 0; i < N; i++) { const z = 640 - R() * 1040, x = pathX(z) + (R() < 0.5 ? -1 : 1) * (6 + R() ** 1.4 * 60); if (clearD(x, z) < 2.4) continue; const s = 0.35 + R() ** 3 * 2.6; B.inst('rock', geos[i % 3], M(x, terrainH(x, z) + s * 0.1, z, R() * 6, [s * (0.8 + R() * 0.6), s, s * (0.8 + R() * 0.6)]), new THREE.Color().setScalar(0.8 + R() * 0.5).getHex()); if (s > 0.9) colliders.push({ x, z, r: s * 0.9 }); }
}
