// Volumetric clouds, marched through a layer of noise above the hills. Drawn as a panorama: u goes round the
// horizon, v climbs to the zenith with most of its rows low down, where the clouds are seen.
varying vec2 vUv;
uniform highp sampler3D tN;
uniform float uT, uSteps;
const float LOW = 900.0, HIGH = 2300.0, EARTH = 90000.0;
float remap(float x, float a, float b) { return clamp((x - a) / (b - a), 0.0, 1.0); }
float shell(vec3 d, float h) { float b = EARTH * d.y; return -b + sqrt(b * b + 2.0 * EARTH * h + h * h); }
float density(vec3 p, bool fine) {
  float y = length(p + vec3(0.0, EARTH, 0.0)) - EARTH, k = (y - LOW) / (HIGH - LOW); if (k <= 0.0 || k >= 1.0) return 0.0;
  p.xz += vec2(uT * 9.0 + k * 260.0, uT * 3.0);
  float cover = texture(tN, vec3(p.xz / 13000.0, 0.31)).r * 0.72 + texture(tN, vec3(p.zx / 5200.0, 0.77)).r * 0.28;
  cover = smoothstep(0.40, 0.66, cover); if (cover <= 0.01) return 0.0;
  // flat bases, rounded tops that climb higher where the cover is thick
  float shape = smoothstep(0.0, 0.10, k) * smoothstep(0.35 + 0.65 * cover, 0.10 + 0.25 * cover, k);
  vec4 n = texture(tN, p / 2900.0); float body = remap(n.r * 0.55 + n.g * 0.45, 1.0 - cover * shape * 0.86, 1.0); if (body <= 0.0 || !fine) return body * 1.6;
  float d = texture(tN, p / 640.0).g * 0.65 + texture(tN, p / 260.0).b * 0.35; return remap(body, (1.0 - d) * 0.34 * (1.0 - body), 1.0) * 1.6;
}
float hg(float c, float g) { float q = g * g; return (1.0 - q) / pow(1.0 + q - 2.0 * g * c, 1.5) * 0.0796; }
void main() {
  float az = vUv.x * 6.2831853, el = vUv.y * vUv.y * 1.5707963; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
  float a = shell(d, LOW), b = min(shell(d, HIGH), a + 9000.0), st = (b - a) / uSteps, mu = dot(d, uSunDir);
  float t = a + st * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), T = 1.0, reach = 0.0, wt = 0.0; vec3 L = vec3(0.0);
  float phase = mix(hg(mu, 0.72), hg(mu, -0.18), 0.45) + 0.05; phase = min(phase, 0.30);
  vec3 sun = mix(vec3(1.0, 0.95, 0.88), vec3(1.12, 0.70, 0.42), uGold) * 11.5, up = mix(vec3(0.46, 0.57, 0.74), vec3(0.44, 0.44, 0.56), uGold), down = mix(vec3(0.40, 0.43, 0.48), vec3(0.50, 0.37, 0.33), uGold);
  for (int i = 0; i < 80; i++) { if (float(i) >= uSteps || T < 0.02) break; vec3 p = d * t; float r = density(p, true);
    if (r > 0.0) { float s = 0.0, l = 55.0; for (int j = 0; j < 5; j++) { s += density(p + uSunDir * l, false) * l * 0.9; l *= 1.75; }
      float od = s * 0.0052, beer = max(exp(-od), 0.32 * exp(-od * 0.22)), sugar = 1.0 - 0.55 * exp(-r * 5.0), k = clamp((p.y - LOW) / (HIGH - LOW), 0.0, 1.0);
      vec3 e = sun * beer * phase * sugar + mix(down, up, 0.25 + 0.75 * k) * 0.82; float dT = exp(-r * st * 0.0062); L += e * T * (1.0 - dT); reach += t * T * (1.0 - dT); wt += T * (1.0 - dT); T *= dT; }
    t += st; }
  float A = 1.0 - T; if (A > 0.0) { float far = 1.0 - exp(-max(reach / max(wt, 1e-4) - 1500.0, 0.0) / 9500.0); L = mix(L, skyBase(d) * A, far); }
  gl_FragColor = vec4(max(L, 0.0), A);
}
