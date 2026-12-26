// Light that has already touched the land. For every spot on a map of the hills, the horizon is searched in sixteen
// directions: what stands above it hides that much sky, and, where the sun strikes it, sends back light in its own
// colour. Red scarps warm the forest below them and deep valleys go quiet. Worked out once while loading;
// PostProcessing.js adds the close-range half, one bounce between things on the screen.
import * as THREE from 'three';
import { G } from '../core/shared.js';
import { meshH } from '../environments/Terrain.js';
import { pathX } from '../core/layout.js';
import { smooth } from '../core/noise.js';

export const AREA = { x: -900, z: -1200, w: 1800, d: 2200 };
export function bakeGI(q) {
  const N = q.gi ?? 192, H = new Float32Array(N * N), half = THREE.DataUtils.toHalfFloat, at = (i, j) => [AREA.x + ((i + 0.5) / N) * AREA.w, AREA.z + ((j + 0.5) / N) * AREA.d], cx = AREA.w / N, cz = AREA.d / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [x, z] = at(i, j); H[j * N + i] = meshH(x, z); }
  const h = (i, j) => H[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))], sunA = new THREE.Vector3(0.8, 0.31, 0.16).normalize(), sunB = new THREE.Vector3(0.54, 0.39, 0.6).normalize();
  // what each spot gives back: red rock where steep, green canopy elsewhere, times the sun it receives
  const out = new Float32Array(N * N * 3); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const gx = (h(i + 1, j) - h(i - 1, j)) / (2 * cx), gz = (h(i, j + 1) - h(i, j - 1)) / (2 * cz), l = Math.hypot(gx, 1, gz), s = at(i, j)[1] > 45 ? sunA : sunB, lit = Math.max(0, (-gx * s.x + s.y - gz * s.z) / l) * 3.9 + 0.55, r = smooth(0.12, 0.34, 1 - 1 / l), o = (j * N + i) * 3; out[o] = lit * (0.085 + r * 0.30) * 1.0; out[o + 1] = lit * (0.115 + r * 0.14) * 0.82; out[o + 2] = lit * (0.035 + r * 0.09) * 0.62; }
  const gi = new Uint16Array(N * N * 4), ht = new Uint16Array(N * N * 4), D = 16, reach = [1, 2, 3, 5, 8, 12, 18];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h0 = h(i, j) + 1.5; let vis = 0, r = 0, g = 0, b = 0;
    for (let k = 0; k < D; k++) { const a = (k / D) * Math.PI * 2 + 0.13, dx = Math.cos(a), dz = Math.sin(a); let top = 0; for (const s of reach) { const u = Math.round(i + dx * s), v = Math.round(j + dz * s); if (u < 0 || v < 0 || u >= N || v >= N) break; const rise = H[v * N + u] - h0; if (rise <= 0) continue; const run = Math.hypot((u - i) * cx, (v - j) * cz), t = (rise * rise) / (rise * rise + run * run); if (t > top) { const o = (v * N + u) * 3, w = t - top; r += out[o] * w; g += out[o + 1] * w; b += out[o + 2] * w; top = t; } } vis += 1 - top; }
    const o = (j * N + i) * 4, [x, z] = at(i, j); gi[o] = half((r / D) * 3.0); gi[o + 1] = half((g / D) * 3.0); gi[o + 2] = half((b / D) * 3.0); gi[o + 3] = half(vis / D);
    // for the fog and the falling leaves: height of the land, and how readily mist gathers there
    ht[o] = half(h0 - 1.5); ht[o + 1] = half(smooth(108, 62, h0) * smooth(38, 120, Math.abs(x - pathX(z))) * (1 - 0.75 * smooth(380, 520, z))); ht[o + 3] = half(1);
  }
  const tex = (d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; G.uGI.value = tex(gi); G.uLand.value = tex(ht);
}
