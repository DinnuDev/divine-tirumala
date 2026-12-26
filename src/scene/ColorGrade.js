// Colour grading in the manner of a film's: slope, offset and power for each channel, contrast about middle grey,
// split-toned shadows and highlights, and vibrance. Each part of the journey has its own grade and they blend on the way.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const g = (z, slope, offset, power, shadow, light, sat, vib, con) => ({ z, slope, offset, power, shadow, light, sat, vib, con });
// z is the position along the route. shadow and light are the tints of the dark and bright ends.
const ROUTE = [
  g(1000, [1.0, 1.0, 1.03], [0, 0.0004, 0.0014], [1.0, 1.0, 1.0], [0.88, 1.0, 1.14], [1.01, 1.0, 0.99], 1.14, 0.30, 1.22), // first light over the plain
  g(520, [1.02, 1.0, 0.99], [0, 0.0002, 0.0008], [1.0, 1.0, 1.0], [0.90, 0.99, 1.12], [1.03, 1.0, 0.96], 1.08, 0.26, 1.18), // Alipiri
  g(150, [0.99, 1.0, 1.03], [0, 0.0003, 0.0014], [1.0, 1.0, 1.0], [0.87, 0.99, 1.15], [1.03, 1.0, 0.97], 1.10, 0.32, 1.22), // the seven hills: clear, cool distance
  g(-180, [0.99, 1.02, 0.99], [0, 0.0006, 0.0008], [1.0, 1.0, 1.0], [0.89, 1.01, 1.08], [1.04, 1.01, 0.94], 1.08, 0.24, 1.12), // the forest: deep green, warm sun
  g(-440, [1.02, 1.0, 0.99], [0, 0.0002, 0.0008], [1.0, 1.0, 1.0], [0.89, 0.99, 1.13], [1.04, 1.0, 0.95], 1.08, 0.24, 1.16), // the temple
  g(-520, [1.03, 1.0, 0.97], [0.0002, 0, 0], [1.0, 1.0, 1.0], [0.95, 0.98, 1.06], [1.04, 1.01, 0.94], 1.08, 0.18, 1.14), // gilded court
  g(-548, [1.0, 1.0, 0.97], [0, 0, 0], [1.0, 1.0, 1.0], [1.02, 0.98, 0.94], [1.01, 1.01, 0.95], 1.06, 0.05, 1.08), // lamplight
];
// Looks to choose from in Settings, laid over the grade of the place
export const LOOKS = {
  journey: { label: 'Follows the journey' },
  natural: { label: 'Natural', k: 0 },
  golden: { label: 'Golden hour', slope: [1.09, 1.0, 0.86], shadow: [1.0, 0.96, 0.98], light: [1.05, 1.0, 0.88], sat: 1.04, con: 1.0 },
  monsoon: { label: 'After rain', slope: [0.94, 1.0, 1.05], shadow: [0.90, 1.02, 1.08], light: [0.98, 1.01, 1.0], sat: 0.96, con: 1.04 },
};
const NEUTRAL = g(0, [1, 1, 1], [0, 0, 0], [1, 1, 1], [1, 1, 1], [1, 1, 1], 1.04, 0, 1.04), V = ['slope', 'offset', 'power', 'shadow', 'light'], N = ['sat', 'vib', 'con'];
export const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uFade: { value: 0 }, uVeil: { value: new THREE.Vector3(0.02, 0.017, 0.014) }, uAsp: { value: 1.7 }, ...Object.fromEntries(V.map((k) => [k, { value: new THREE.Vector3(1, 1, 1) }])), ...Object.fromEntries(N.map((k) => [k, { value: 1 }])) },
  vertexShader: VS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT, uFade, uAsp, sat, vib, con; uniform vec3 uVeil, slope, offset, power, shadow, light;
    const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
    void main(){ vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
      c = pow(max(c * slope + offset, 0.0), power);
      float l = max(dot(c, Y), 1e-5); c *= pow(l / 0.18, con - 1.0) * (l > 0.18 ? pow(0.18 / l, (con - 1.0) * 0.55) : 1.0); // contrast on brightness alone, so hues hold; a gentler shoulder than toe
      l = dot(c, Y); float e = clamp(log2(l / 0.18 + 1e-4) / 6.0 + 0.5, 0.0, 1.0); c *= mix(shadow, vec3(1.0), smoothstep(0.12, 0.52, e)) * mix(vec3(1.0), light, smoothstep(0.42, 0.80, e));
      l = dot(c, Y); float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), s = (mx - mn) / max(mx, 1e-4); c = max(mix(vec3(l), c, sat + vib * (1.0 - s) * (1.0 - s)), 0.0); // dull colours are lifted more than vivid ones
      vec2 p = (vUv - 0.5) * vec2(min(uAsp, 1.8) / 1.5, 1.0); c *= 1.0 - 0.38 * smoothstep(0.30, 0.98, length(p));
      c = mix(c, uVeil, uFade); float n = fract(sin(dot(vUv * 913.0 + fract(uT), vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += n * 0.010 * (0.35 + sqrt(l)); gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
};
export function setGrade(u, z, look = 'journey') {
  let i = 0; while (i < ROUTE.length - 2 && z < ROUTE[i + 1].z) i++; const a = ROUTE[i], b = ROUTE[i + 1], t = THREE.MathUtils.smoothstep((a.z - z) / (a.z - b.z), 0, 1), L = LOOKS[look] ?? LOOKS.journey, k = L.k ?? 1;
  const mix = (n, j) => { const x = j == null ? a[n] + (b[n] - a[n]) * t : a[n][j] + (b[n][j] - a[n][j]) * t, y = j == null ? NEUTRAL[n] : NEUTRAL[n][j], o = L[n] == null ? 1 : j == null ? L[n] : L[n][j]; return (y + (x - y) * k) * (n === 'offset' ? 1 : o); };
  for (const n of V) u[n].value.set(mix(n, 0), mix(n, 1), mix(n, 2)); for (const n of N) u[n].value = mix(n);
}
