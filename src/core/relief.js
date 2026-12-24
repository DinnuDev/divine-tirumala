// The carved frieze as a height function, 0 to 1. The same drawing as carving() in shaders/materials.glsl,
// so that the modelled relief and the baked texture line up exactly.
const { sin, cos, abs, max, min, sqrt, floor, atan2, hypot } = Math;
const fract = (x) => x - floor(x), step = (a, x) => (x >= a ? 1 : 0), clamp = (x) => min(1, max(0, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ell = (x, y, cx, cy, rx, ry) => sqrt(max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2));
const seg = (x, y, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), u = x - ax - dx * t, v = y - ay - dy * t; return sqrt(max(0, 1 - (u * u + v * v) / (r * r))); };
export function carving(u, v) {
  const px = fract(u) * 4, py = fract(v) * 2, ix = floor(px), iy = floor(py), x = fract(px) * 2 - 1, y = fract(py), k = fract(ix * 0.37 + iy * 0.61 + 0.13), sg = k > 0.5 ? 1 : -1, inY = step(0.17, y) * step(y, 0.86); let h = 0;
  h = max(h, inY * max(ss(0.8, 0.84, abs(x)) * (0.52 + 0.1 * sin(y * 60)), ss(0.72, 0.75, y) * ss(0.86, 0.85, y) * ss(0.7, 0.74, abs(x)) * 0.7));
  h = max(h, ss(0.07, 0.03, abs(hypot(x, (y - 0.56) * 2.4) - 0.66)) * step(0.52, y) * (0.6 + 0.2 * sin(atan2(y - 0.56, x) * 36)));
  if (inY && abs(x) < 0.78) {
    h = max(h, 0.34 * ss(0.03, 0.012, abs(hypot(x, (y - 0.645) * 2.2) - 0.235)));
    const fx = x * sg + 0.07 * sin(y * 9 + k * 6), a = 0.16 + 0.12 * k; let b = 0;
    b = max(ell(fx, y, 0, 0.635, 0.105, 0.045), 0.9 * ell(fx, y, 0, 0.7, 0.075, 0.075), ell(fx, y, 0, 0.525, 0.19, 0.075), 0.9 * ell(fx, y, 0.02, 0.44, 0.13, 0.06), ell(fx, y, 0.03, 0.385, 0.2, 0.055),
      0.95 * seg(fx, y, -0.09, 0.37, -0.11, 0.2, 0.085), 0.95 * seg(fx, y, 0.11, 0.37, a, 0.29, 0.085), 0.9 * seg(fx, y, a, 0.29, 0.12, 0.2, 0.07),
      0.8 * seg(fx, y, -0.19, 0.55, -0.36, 0.49, 0.06), 0.8 * seg(fx, y, -0.36, 0.49, -0.32, 0.61 + 0.03 * k, 0.05), 0.8 * seg(fx, y, 0.19, 0.55, 0.37, 0.47, 0.06), 0.8 * seg(fx, y, 0.37, 0.47, 0.22, 0.42, 0.05));
    h = max(h, b * 0.95);
  }
  const bx = fract(x * 6) * 2 - 1; h = max(h, 0.7 * sqrt(max(0, 1 - bx * bx - ((y - 0.145) / 0.022) ** 2)));
  if (y < 0.122) { const q = fract(x * 3) * 2 - 1; h = max(h, min(0.8, max(0, (1 - abs(q) ** 2.4 - clamp((0.125 - y) / 0.125) ** 3) * 0.9 + 0.1))); }
  if (y > 0.87) { const t = clamp((y - 0.87) / 0.13), q = fract(x * 2 + 0.5) * 2 - 1, o = hypot(q * 0.7, t - 0.42); h = max(h, 0.35, ss(0.1, 0.03, abs(o - 0.42)), 0.7 * sqrt(max(0, 1 - o * o * 22))); }
  return h;
}
