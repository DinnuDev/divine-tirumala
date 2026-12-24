// Sculpting with signed distance fields, polygonised by naive surface nets.
// Used for the deity, Garuda, guardian figures, pilgrims and deer.
import * as THREE from 'three';
import { store } from '../assets/AssetManager.js';

const { hypot, max, min, abs, sqrt } = Math;
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const X = (x - cx) / rx, Y = (y - cy) / ry, Z = (z - cz) / rz, k0 = hypot(X, Y, Z), k1 = hypot(X / rx, Y / ry, Z / rz);
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
// tapered capsule
export const cap = (x, y, z, a, b, r1, r2 = r1) => {
  const px = x - a[0], py = y - a[1], pz = z - a[2], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = min(1, max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return hypot(px - dx * t, py - dy * t, pz - dz * t) - (r1 + (r2 - r1) * t);
};
export const rbox = (x, y, z, cx, cy, cz, hx, hy, hz, r) => {
  const qx = abs(x - cx) - hx + r, qy = abs(y - cy) - hy + r, qz = abs(z - cz) - hz + r;
  return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};

function nets(f, lo, hi, s) {
  const nx = Math.ceil((hi[0] - lo[0]) / s) + 1, ny = Math.ceil((hi[1] - lo[1]) / s) + 1, nz = Math.ceil((hi[2] - lo[2]) / s) + 1;
  const D = new Float32Array(nx * ny * nz), sx = 1, sy = nx, sz = nx * ny;
  // evaluate on a coarse lattice first and skip cells far from the surface
  const B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + B / 2) * s, lo[1] + (j + B / 2) * s, lo[2] + (k + B / 2) * s), far = abs(c) > s * B * 1.35;
    for (let c2 = k; c2 < min(k + B, nz); c2++) for (let b = j; b < min(j + B, ny); b++) for (let a = i; a < min(i + B, nx); a++)
      D[a + b * sy + c2 * sz] = far ? c : f(lo[0] + a * s, lo[1] + b * s, lo[2] + c2 * s);
  }
  const idx = new Int32Array(D.length).fill(-1), pos = [], tri = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sy + k * sz; let mask = 0;
    for (let c = 0; c < 8; c++) { v[c] = D[o + (c & 1) + ((c >> 1) & 1) * sy + (c >> 2) * sz]; if (v[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) {
      const t = v[a] / (v[a] - v[b]), L = (p, q) => p + (q - p) * t;
      x += L(a & 1, b & 1); y += L((a >> 1) & 1, (b >> 1) & 1); z += L(a >> 2, b >> 2); n++;
    }
    idx[o] = pos.length / 3; pos.push(lo[0] + (i + x / n) * s, lo[1] + (j + y / n) * s, lo[2] + (k + z / n) * s);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? tri.push(a, c, b, a, d, c) : tri.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * sy + k * sz, s0 = D[o] < 0;
    if (s0 !== D[o + sx] < 0) quad(idx[o - sy - sz], idx[o - sz], idx[o], idx[o - sy], !s0);
    if (s0 !== D[o + sy] < 0) quad(idx[o - sx - sz], idx[o - sx], idx[o], idx[o - sz], !s0);
    if (s0 !== D[o + sz] < 0) quad(idx[o - sx - sy], idx[o - sy], idx[o], idx[o - sx], !s0);
  }
  return { pos: new Float32Array(pos), tri: new Uint32Array(tri) };
}

const VERSION = 'v1';
// key: cache name; color(x,y,z) optional -> [r,g,b] linear
export async function sculpt(key, f, lo, hi, step, color) {
  const id = `${VERSION}:${key}:${step.toFixed(4)}`;
  let m = await store.get(id);
  if (!m?.pos?.length) {
    m = nets(f, lo, hi, step);
    const n = m.pos.length, nor = new Float32Array(n), e = step * 0.5, p = m.pos;
    for (let i = 0; i < n; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
      const l = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l;
      const d = f(x, y, z); p[i] -= gx * d; p[i + 1] -= gy * d; p[i + 2] -= gz * d;
      nor[i] = gx; nor[i + 1] = gy; nor[i + 2] = gz;
    }
    m.nor = nor;
    store.set(id, m);
    await new Promise((r) => setTimeout(r)); // keep the loading screen alive
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
  g.setIndex(new THREE.BufferAttribute(m.tri, 1));
  if (color) {
    const c = new Float32Array(m.pos.length);
    for (let i = 0; i < c.length; i += 3) { const q = color(m.pos[i], m.pos[i + 1], m.pos[i + 2]); c[i] = q[0]; c[i + 1] = q[1]; c[i + 2] = q[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  return g;
}

// A standing figure 1.8 units tall, facing +z.
// arms: [shoulderSide, elbow, hand]; legs: [side, knee, foot]
export function figure({ arms, legs, crown = 0, skirt = false, wide = 1, bust = 0 }) {
  return (x, y, z) => {
    let d = ell(x, y, z, 0, 1.63, 0.01, 0.095, 0.125, 0.11);
    d = smin(d, cap(x, y, z, [0, 1.42, -0.01], [0, 1.56, 0], 0.055), 0.05);
    d = smin(d, ell(x, y, z, 0, 1.3, 0, 0.2 * wide, 0.19, 0.115), 0.08);
    d = smin(d, ell(x, y, z, 0, 1.06, 0, 0.13 * wide, 0.16, 0.1), 0.1);
    d = smin(d, ell(x, y, z, 0, 0.92, 0, 0.18 * wide, 0.13, 0.125), 0.08);
    if (bust) d = smin(d, min(hypot(x - 0.075, y - 1.31, z - 0.09), hypot(x + 0.075, y - 1.31, z - 0.09)) - 0.062, 0.04);
    for (const [s, e, h] of arms) {
      const sh = [0.19 * s * wide, 1.42, 0];
      let a = min(cap(x, y, z, sh, e, 0.057, 0.045), cap(x, y, z, e, h, 0.044, 0.032)); a = min(a, hypot(x - h[0], y - h[1], z - h[2]) - 0.05);
      d = smin(d, a, 0.035);
    }
    for (const [s, k, ft] of legs) {
      let a = min(cap(x, y, z, [0.085 * s, 0.9, 0], k, 0.095, 0.065), cap(x, y, z, k, ft, 0.062, 0.042));
      a = min(a, cap(x, y, z, [ft[0], 0.035, ft[2] - 0.02], [ft[0] + 0.02 * s, 0.03, ft[2] + 0.15], 0.042, 0.03));
      d = smin(d, a, 0.04);
    }
    if (skirt) {
      const t = min(1, max(0, (0.95 - y) / 0.85)), w = 0.17 + 0.07 * t, a = Math.atan2(z, x);
      const q = hypot(x / 1.15, z) - w * (1 + 0.05 * Math.sin(a * 14) * t); d = smin(d, max(q * 0.8, y - 0.98, 0.08 - y), 0.03);
    }
    if (crown) {
      const c = max(hypot(x, z) - 0.095 + (y - 1.7) * 0.2 * crown, 1.69 - y, y - 1.7 - 0.24 * crown);
      d = smin(d, c * 0.85, 0.02);
    }
    return d;
  };
}
