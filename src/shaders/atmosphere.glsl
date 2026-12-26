// Shared by the sky dome and by every material's fog, so distant hills dissolve into exactly
// the colour of the sky behind them (aerial perspective).
uniform float uTime, uHaze, uMist, uGold, uIn;
uniform vec3 uSunDir;
uniform sampler2D uNoise;

#ifdef LITE
vec3 skyBase(vec3 d) {
  float mu = max(dot(d, uSunDir), 0.0), h = max(d.y, 0.0), low = exp(-h * 3.0), m2 = mu * mu;
  vec3 c = mix(mix(vec3(0.12, 0.25, 0.50), vec3(0.18, 0.26, 0.43), uGold), mix(vec3(0.60, 0.68, 0.76), vec3(0.84, 0.60, 0.43), uGold), low * low);
  return c + vec3(1.0, 0.52, 0.22) * (m2 * m2 * mu * 0.42 * low * (0.35 + uGold));
}
#else
// Looked up in the table made by effects/PhysicalSky.js: across = angle from the sun round the horizon, up = height.
uniform sampler2D uSky, uGI, uLand;
vec3 skyBase(vec3 d) {
  vec2 a = d.xz, b = uSunDir.xz; float c = dot(a, b) / max(sqrt(dot(a, a) * dot(b, b)), 1e-5);
  return textureLod(uSky, vec2(sqrt(clamp(0.5 - 0.5 * c, 0.0, 1.0)), sqrt(clamp(d.y, 0.0, 1.0))), 0.0).rgb;
}
vec2 landUv(vec2 p) { return (p - vec2(-900.0, -1200.0)) / vec2(1800.0, 2200.0); }
vec4 landLight(vec3 p) { vec4 g = textureLod(uGI, landUv(p.xz), 0.0); return mix(g, vec4(0.0, 0.0, 0.0, 1.0), uIn); }
#endif

float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// Value noise in one texture fetch: green holds the slice above red.
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec2 t = textureLod(uNoise, (i.xy + vec2(37.0, 239.0) * i.z + f.xy + 0.5) / 256.0, 0.0).rg;
  return mix(t.x, t.y, f.z);
}
// Exact version, for water, where slopes are taken from tiny differences.
float vnoiseP(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
}

#ifdef LITE
float cloudShade(vec3 p) { return 1.0; }
#else
// Shadows of the clouds, drifting over the hills. Same wind as the clouds themselves.
float cloudShade(vec3 p) {
  vec2 q = (p.xz - uSunDir.xz / max(uSunDir.y, 0.2) * p.y) * 0.0031 - vec2(uTime * 0.012, uTime * 0.004);
  float n = vnoise(vec3(q, 2.0)) * 0.65 + vnoise(vec3(q * 2.7 + 5.0, 6.0)) * 0.35;
  return mix(1.0, 0.45, smoothstep(0.58, 0.76, n) * (1.0 - uIn));
}
// Stone and soil stay dark and shiny beside open water. xyz = centre at the water line, w = radius
uniform vec4 uWet[4];
float wetness(vec3 p) {
  float k = 0.0; for (int i = 0; i < 4; i++) { vec4 w = uWet[i]; float d = length(p.xz - w.xz) - w.w; if (d < 4.0) k = max(k, smoothstep(3.0, 0.0, d + vnoise(vec3(p.xz * 0.9, 1.0)) * 2.0) * smoothstep(1.1, 0.05, p.y - w.y + vnoise(vec3(p.xz * 1.7, 2.0)) * 0.6)); }
  return k;
}
#endif

// v = world-space vector from camera to surface
vec3 applyAtmosphere(vec3 col, vec3 v, vec3 cam) {
  float d = length(v);
  vec3 dir = v / max(d, 1e-4);
  float ky = 0.034;
  float t = ky * v.y;
  float slab = abs(t) < 1e-3 ? 1.0 : (1.0 - exp(-clamp(t, -30.0, 30.0))) / t;
  // valley mist, broken up by slow drifting noise where the ray lands
  vec3 hit = cam + v;
#ifdef LITE
  float n = 0.5;
#else
  float n = vnoise(vec3(hit.xz * 0.011 + uTime * 0.012, uTime * 0.02)) * 0.65 + vnoise(vec3(hit.xz * 0.031 - uTime * 0.017, 3.0)) * 0.35;
#endif
  float mist = uMist * (0.35 + 1.4 * n) * exp(-max(cam.y - 6.0, -10.0) * ky) * slab * d;
  float haze = uHaze * d;
  float f = (1.0 - exp(-(mist + haze))) * (1.0 - uIn);
  vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, 0.0) + 0.015, dir.z)));
  return mix(col, air, f);
}
