// Geometry kit: mitred moulding sweeps, box-projected UVs, and a builder that merges static
// geometry per material and gathers repeated ornament into instanced meshes.
import * as THREE from 'three';
import { reachOf } from './shared.js';
import { carving } from './relief.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = THREE.Vector3;
export const M = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => {
  const sv = Array.isArray(s) ? new V(...s) : new V(s, s, s);
  return new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), sv);
};

export function rawGeo(pos, nor, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.userData.keepUV = true;
  return g;
}

export function boxUV(g, scale) {
  const p = g.attributes.position.array, n = p.length / 9, uv = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    const nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx);
    for (let k = 0; k < 3; k++) {
      const x = p[o + k * 3], y = p[o + k * 3 + 1], z = p[o + k * 3 + 2], j = i * 6 + k * 2;
      if (ny > nx && ny > nz) { uv[j] = x; uv[j + 1] = z; } else if (nx > nz) { uv[j] = z; uv[j + 1] = y; } else { uv[j] = x; uv[j + 1] = y; }
      uv[j] *= scale; uv[j + 1] *= scale;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const tint = new THREE.Color();
function prep(src, scale, matrix, color) {
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  if (matrix) g.applyMatrix4(matrix);
  if (matrix && matrix.determinant() < 0) flip(g);
  if (!src.userData.keepUV || !g.attributes.uv) boxUV(g, scale);
  if (!g.attributes.color || color != null) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3), old = g.attributes.color?.array; tint.set(color ?? 0xffffff);
    for (let i = 0; i < n; i++) { c[i * 3] = tint.r * (old ? old[i * 3] : 1); c[i * 3 + 1] = tint.g * (old ? old[i * 3 + 1] : 1); c[i * 3 + 2] = tint.b * (old ? old[i * 3 + 2] : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  return g;
}
function flip(g) {
  for (const k in g.attributes) {
    const a = g.attributes[k], s = a.itemSize, r = a.array;
    for (let i = 0; i < a.count; i += 3) for (let c = 0; c < s; c++) { const x = (i + 1) * s + c, y = (i + 2) * s + c, t = r[x]; r[x] = r[y]; r[y] = t; }
  }
}

// How finely turned and curved parts are cut; set once from the quality preset
export const detail = { k: 1, relief: [12, 16] };
export class Builder {
  constructor(mats) { this.m = mats; this.lists = {}; this.insts = new Map(); this.mirrors = new Map(); this.base = new THREE.Matrix4(); this.stack = []; this.orn = 1; this.near = 1; }
  push(m) { this.stack.push(this.base.clone()); this.base.multiply(m); return this; }
  pop() { this.base = this.stack.pop(); return this; }
  add(mat, geo, matrix, color) {
    const m = this.base.clone(); if (matrix) m.multiply(matrix);
    (this.lists[mat] ??= []).push(prep(geo, this.m[mat].userData.uvScale ?? 1, m, color));
    return this;
  }
  // geo objects are used as identity keys, so reuse the same geometry for repeated ornament
  inst(mat, geo, matrix, color) {
    const m = this.base.clone(); if (matrix) m.multiply(matrix);
    if (m.determinant() < 0) { // instancing cannot flip winding, so mirrored items get a mirrored geometry
      let g = this.mirrors.get(geo); if (!g) { const turn = (x) => { const y = x.index ? x.toNonIndexed() : x.clone(); y.userData = { ...x.userData }; y.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)); flip(y); return y; }; g = turn(geo); if (geo.userData.fine) g.userData.fine = turn(geo.userData.fine); this.mirrors.set(geo, g); }
      m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); geo = g;
    }
    let byMat = this.insts.get(geo); if (!byMat) this.insts.set(geo, (byMat = {}));
    (byMat[mat] ??= []).push([m, color]);
    return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0, color) { return this.add(mat, new THREE.BoxGeometry(w, h, d), M(x, y + h / 2, z, ry), color); }
  build(group, { shadow = true, local = false } = {}) {
    for (const k in this.lists) {
      const g = mergeGeometries(this.lists[k]); this.lists[k].forEach((x) => x.dispose());
      const mesh = new THREE.Mesh(g, this.m[k]); mesh.castShadow = mesh.receiveShadow = shadow; mesh.name = k; group.add(mesh);
    }
    const c = new THREE.Color(), CELL = 26;
    for (const [geo, byMat] of this.insts) for (const k in byMat) {
      const all = byMat[k], g = prep(geo, this.m[k].userData.uvScale ?? 1), anyCol = all.some((l) => l[1] != null); g.computeBoundingSphere();
      // repeated ornament is split by location, so that what is off screen is never drawn. Items that carry a
      // finer model (userData.fine) show it close by and hand over to the plain one with distance.
      const fine = !local && geo.userData.fine ? prep(geo.userData.fine, this.m[k].userData.uvScale ?? 1) : null, hand = fine ? geo.userData.fineAt * this.near : 0; fine?.computeBoundingSphere();
      const split = (size) => { const cells = new Map(); for (const l of all) { const e = l[0].elements, id = !local && all.length > 24 ? Math.floor(e[12] / size) + ',' + Math.floor(e[14] / size) + (size < CELL ? ',' + Math.floor(e[13] / size) : '') : ''; if (!cells.has(id)) cells.set(id, []); cells.get(id).push(l); } return cells.values(); };
      const lay = (lists, which) => { for (const list of lists) {
        let big = 0; for (const [m] of list) big = Math.max(big, m.getMaxScaleOnAxis());
        const r = g.boundingSphere.radius * big, far = local ? 0 : Math.max(45, r * 520 * this.orn);
        const put = (src, a, b) => {
          const mesh = new THREE.InstancedMesh(local ? src : reachOf(src, a, b), this.m[k], list.length); list.forEach(([m, col], i) => { mesh.setMatrixAt(i, m); if (anyCol) mesh.setColorAt(i, c.set(col ?? 0xffffff)); });
          if (!local) { mesh.userData.reach = b; mesh.userData.from = a; mesh.userData.fine = src === fine; } mesh.receiveShadow = shadow; mesh.castShadow = shadow && !local && src !== fine && r > (this.lite ? 1.1 : 0.62); mesh.computeBoundingSphere(); mesh.name = 'i_' + k; group.add(mesh);
        };
        if (which) put(fine, 0, hand); else put(g, hand, far);
      } };
      lay(split(CELL), 0); if (fine) lay(split(this.lite ? 16 : 8), 1);
    }
    this.lists = {}; this.insts.clear();
    return group;
  }
}

// ---- polygons and moulding sweeps -------------------------------------------------------------
export const rect = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
export const ngon = (n, r, a0 = Math.PI / n) => Array.from({ length: n }, (_, i) => { const a = -a0 - (i / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }).reverse();
// rectangle with stepped central projections (bhadra), as on Dravidian plans
export function ratha(w, d, p = 0.3, fx = 0.4, fz = 0.4) {
  const x = w / 2, z = d / 2, a = (w * fx) / 2, b = (d * fz) / 2;
  return [[-x, z], [-a, z], [-a, z + p], [a, z + p], [a, z], [x, z], [x, b], [x + p, b], [x + p, -b], [x, -b], [x, -z], [a, -z], [a, -z - p], [-a, -z - p], [-a, -z], [-x, -z], [-x, -b], [-x - p, -b], [-x - p, b], [-x, b]];
}
export function sweep(poly, prof, { uv = 0.5, cap = true, smooth = false } = {}) {
  const n = poly.length, pos = [], nor = [], uvs = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const pts = area > 0 ? [...poly].reverse() : poly; // outward = left of travel in xz
  const en = pts.map((a, i) => { const b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l, l]; });
  const mit = pts.map((_, i) => { const a = en[(i + n - 1) % n], b = en[i], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / Math.max(k, 0.2), (a[1] + b[1]) / Math.max(k, 0.2)]; });
  const P = (i, j) => [pts[i][0] + mit[i][0] * prof[j][0], prof[j][1], pts[i][1] + mit[i][1] * prof[j][0]];
  let per = 0;
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n, e = en[i]; let v = 0;
    for (let j = 0; j < prof.length - 1; j++) {
      const dO = prof[j + 1][0] - prof[j][0], dY = prof[j + 1][1] - prof[j][1], L = Math.hypot(dO, dY); if (L < 1e-6) continue;
      const a = P(i, j), b = P(i2, j), c = P(i2, j + 1), d = P(i, j + 1);
      const ny = -dO / L, nh = dY / L;
      const nA = smooth ? norm([mit[i][0] * nh, ny, mit[i][1] * nh]) : [e[0] * nh, ny, e[1] * nh], nB = smooth ? norm([mit[i2][0] * nh, ny, mit[i2][1] * nh]) : nA;
      const u0 = per * uv, u1 = (per + e[2]) * uv, v0 = v * uv, v1 = (v + L) * uv;
      // wind so that the geometric normal agrees with nA
      const g = cross(sub(b, a), sub(d, a)), ok = g[0] * nA[0] + g[1] * nA[1] + g[2] * nA[2] >= 0;
      const q = ok ? [[a, nA, u0, v0], [b, nB, u1, v0], [c, nB, u1, v1], [a, nA, u0, v0], [c, nB, u1, v1], [d, nA, u0, v1]] : [[a, nA, u0, v0], [c, nB, u1, v1], [b, nB, u1, v0], [a, nA, u0, v0], [d, nA, u0, v1], [c, nB, u1, v1]];
      for (const [p, m, u, w] of q) { pos.push(...p); nor.push(...m); uvs.push(u, w); }
      v += L;
    }
    per += e[2];
  }
  if (cap) {
    const j = prof.length - 1, top = pts.map((_, i) => P(i, j)), tri = THREE.ShapeUtils.triangulateShape(top.map((p) => new THREE.Vector2(p[0], p[2])), []);
    for (const t of tri) {
      const [a, b, c] = t.map((i) => top[i]), up = cross(sub(b, a), sub(c, a))[1] > 0;
      for (const p of up ? [a, b, c] : [a, c, b]) { pos.push(...p); nor.push(0, 1, 0); uvs.push(p[0] * uv, p[2] * uv); }
    }
  }
  return rawGeo(pos, nor, uvs);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

export const scaleProf = (p, o, y, y0 = 0) => p.map(([a, b]) => [a * o, y0 + b * y]);
export const PROF = {
  plinth: [[1, 0], [1, 0.18], [0.72, 0.2], [0.72, 0.3], [0.8, 0.34], [0.95, 0.42], [1, 0.5], [0.95, 0.58], [0.8, 0.65], [0.5, 0.67], [0.5, 0.8], [0.85, 0.82], [0.85, 0.93], [0.3, 0.95], [0.3, 1]],
  kapota: [[0, 0], [0.12, 0], [0.14, 0.1], [0.22, 0.14], [0.92, 0.02], [1, 0.1], [0.97, 0.28], [0.78, 0.5], [0.45, 0.66], [0.16, 0.72], [0.16, 0.84], [0.3, 0.86], [0.3, 1]],
  cap: [[0, 0], [0.4, 0.15], [1, 0.4], [1, 0.62], [0.55, 0.8], [0.55, 1]],
};
// Vertical face carrying whole registers of the carved figures. The relief is real geometry: every
// figure, arch and pilaster stands out of the wall. fineness scales the grid; 0 leaves it flat.
export function panel(w, h, registers = 1, niches = null, fineness = 1) {
  const k = niches ?? Math.max(1, Math.round((w / (h / registers)) * 1.35)), nx = fineness ? Math.max(4, Math.round(detail.relief[0] * fineness)) * k : 1, ny = fineness ? Math.max(5, Math.round(detail.relief[1] * fineness)) * registers : 1;
  const g = new THREE.PlaneGeometry(w, h, nx, ny), u = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal, dep = Math.min(0.10, (w / k) * 0.11), eu = 0.25 / Math.max(nx / k, 1), ev = 0.5 / Math.max(ny / registers, 1);
  const H = (a, b) => (a < 0.002 || a > k / 4 - 0.002 ? 0 : carving(a, b));
  for (let i = 0; i < u.count; i++) {
    const a = (u.getX(i) * k) / 4, b = (u.getY(i) * registers) / 2; u.setXY(i, a, b); if (!fineness) continue;
    p.setZ(i, H(a, b) * dep); const sx = ((H(a + eu * 0.5, b) - H(a - eu * 0.5, b)) * dep) / (eu * 4 * (w / k)), sy = ((H(a, b + ev * 0.5) - H(a, b - ev * 0.5)) * dep) / (ev * 2 * (h / registers)), l = Math.hypot(sx, sy, 1); n.setXYZ(i, -sx / l, -sy / l, 1 / l);
  }
  g.userData.keepUV = true; return g;
}
export function lathe(pts, seg = 24, mod) {
  seg = Math.round(seg * detail.k);
  const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(p[0], 0.0001), p[1])), seg);
  if (mod) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = mod(a, y); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); }
  return g;
}
// smooth a coarse profile with a Catmull-Rom spline
export const spline = (pts, n = 40) => { n = Math.round(n * detail.k); return new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n).map((p) => [p.x, p.y]); };
export const tube = (pts, r, seg = 48, rs = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p)), closed), Math.round(seg * detail.k), r, Math.round(rs * Math.max(1, detail.k * 0.85)), closed);
