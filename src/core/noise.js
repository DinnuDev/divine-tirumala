// Seeded gradient noise and random helpers. Everything in the world is deterministic.
const P = new Uint8Array(512);
{
  let s = 1337;
  const a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255];
}
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function grad(h, x, y, z) {
  h &= 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
}
export function noise3(x, y, z) {
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const X = fx & 255, Y = fy & 255, Z = fz & 255;
  x -= fx; y -= fy; z -= fz;
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z;
  const B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u),
      L(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    L(L(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u),
      L(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
export const noise2 = (x, y) => noise3(x, 7.31, y);
export function fbm(x, y, oct = 5) {
  let a = 0.5, s = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x, i * 3.7 + 0.5, y);
    x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= 0.5;
  }
  return s * 1.6;
}
export function ridged(x, y, oct = 5) {
  let a = 0.5, s = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(noise3(x, i * 5.1 + 0.5, y)) * 1.6;
    n = Math.max(n, 0); n *= n * w;
    w = Math.min(1, n * 1.8);
    s += a * n;
    x = x * 2.07 + 3.1; y = y * 2.07 + 9.2; a *= 0.5;
  }
  return s;
}
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
