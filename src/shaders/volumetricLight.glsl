// Volumetric sunlight, at half resolution. The eye ray is walked through the sun's shadow map, so a shaft appears
// wherever leaves, pillars or towers let the light through and the mist gives it something to fall on.
varying vec2 vUv;
uniform sampler2D tC, tDepth;
uniform highp sampler2DShadow tShadow;
uniform mat4 uInv, uCam, uShadow;
uniform vec2 uSun;
uniform float uRay, uHas, uSteps, uFogSteps;
uniform highp sampler3D tN;
uniform vec3 uSunCol;
float hg(float c, float g) { float q = g * g; return (1.0 - q) / pow(1.0 + q - 2.0 * g * c, 1.5) * 0.0796; }
void main() {
  float z = texture2D(tDepth, vUv).x, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 sum = vec3(0.0);
  if (uSteps > 0.5 && uHas > 0.5 && uIn < 0.98) {
    vec4 q = uInv * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0); vec3 v = mat3(uCam) * (q.xyz / q.w); float far = length(v), len = min(far, 95.0); vec3 d = v / far;
    float lit = 0.0, all = 0.0;
    for (int i = 0; i < 40; i++) { if (float(i) >= uSteps) break;
      float k = (float(i) + j) / uSteps, t = len * k * k; vec3 p = cameraPosition + d * t; vec4 s = uShadow * vec4(p, 1.0); vec3 c = s.xyz / s.w;
      float e = max(abs(c.x - 0.5), abs(c.y - 0.5)); float on = e < 0.5 && c.z < 1.0 ? texture(tShadow, vec3(c.xy, c.z - 0.002)) : 1.0;
      float n = 0.45 + 1.1 * vnoise(p * vec3(0.10, 0.16, 0.10) + vec3(uTime * 0.09, -uTime * 0.03, uTime * 0.05)), w = 2.0 * k * len / uSteps * n * (0.0040 + uMist * 0.7) * exp(-t * 0.012);
      lit += on * w; all += w; }
    float mu = dot(d, uSunDir), dark = all - lit; // where part of the ray is in shade, the lit part stands out; open air is left as it is
    sum = uSunCol * lit * (min(hg(mu, 0.62), 0.35) * 4.2 + 0.12) * smoothstep(0.03, 0.40, dark / max(all, 1e-5)) * 2.6 * (1.0 - uIn);
  }
  // Volumetric fog: banks of mist lying in the valleys, walked through step by step. Each step is lit by the sun,
  // dimmed by cloud shadows and by whatever stands in the light, and hides what is behind it.
  vec3 fog = vec3(0.0); float T = 1.0;
  if (uFogSteps > 0.5 && uIn < 0.5) {
    vec4 q = uInv * vec4(vec3(vUv, min(z, 0.99999)) * 2.0 - 1.0, 1.0); vec3 v = mat3(uCam) * (q.xyz / q.w); float far = z > 0.99999 ? 1500.0 : length(v), len = min(far, 1500.0); vec3 d = normalize(v);
    float mu = dot(d, uSunDir), ph = min(hg(mu, 0.68), 0.55) * 5.0 + 0.55, last = 0.0; vec3 up = skyBase(vec3(d.x, 0.35, d.z)) * 0.85;
    for (int i = 0; i < 40; i++) { if (float(i) >= uFogSteps || T < 0.03) break;
      float k = (float(i) + 1.0) / uFogSteps, e = len * pow(k, 1.8), dt = e - last, t = last + dt * j; last = e; vec3 p = cameraPosition + d * t; if (p.y > 260.0 && d.y > 0.0) break;
      vec2 u = landUv(p.xz); vec4 g = textureLod(uLand, u, 0.0); float h = max(p.y - g.r, 0.0); if (h > 70.0) continue;
      vec3 w = p + vec3(uTime * 1.1, 0.0, uTime * 0.6); float n = texture(tN, w * vec3(0.0021, 0.0052, 0.0021)).r * 0.68 + texture(tN, w * vec3(0.0088, 0.017, 0.0088)).g * 0.32;
      float bank = g.g * smoothstep(0.50, 0.70, n) * exp(-h / 12.0) * 0.016, veil = smoothstep(0.35, 0.7, n) * exp(-h / 5.0) * 0.0010 * smoothstep(2.0, 14.0, t), r = (bank + veil) * smoothstep(1500.0, 900.0, t); if (r < 1e-5) continue;
      float on = cloudShade(p); if (uHas > 0.5 && t < 95.0) { vec4 s = uShadow * vec4(p, 1.0); vec3 c = s.xyz / s.w; if (max(abs(c.x - 0.5), abs(c.y - 0.5)) < 0.5 && c.z < 1.0) on *= texture(tShadow, vec3(c.xy, c.z - 0.002)); }
      float a = 1.0 - exp(-r * dt); vec3 c = uSunCol * on * ph * 0.42 + up; c = mix(c, skyBase(vec3(d.x, max(d.y, 0.0) + 0.015, d.z)), 1.0 - exp(-uHaze * t)); fog += c * a * T; T *= 1.0 - a; }
  }
  gl_FragColor = vec4(sum + fog + lightShafts(tC, tDepth, vUv, uSun, uRay, j), T);
}
