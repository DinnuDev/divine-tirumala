// Volumetric sunlight, at half resolution. The eye ray is walked through the sun's shadow map, so a shaft appears
// wherever leaves, pillars or towers let the light through and the mist gives it something to fall on.
varying vec2 vUv;
uniform sampler2D tC, tDepth;
uniform highp sampler2DShadow tShadow;
uniform mat4 uInv, uCam, uShadow;
uniform vec2 uSun;
uniform float uRay, uHas, uSteps;
uniform vec3 uSunCol;
float hg(float c, float g) { float q = g * g; return (1.0 - q) / pow(1.0 + q - 2.0 * g * c, 1.5) * 0.0796; }
void main() {
  float z = texture2D(tDepth, vUv).x, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 sum = vec3(0.0);
  if (uHas > 0.5 && uIn < 0.98) {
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
  gl_FragColor = vec4(sum + lightShafts(tC, tDepth, vUv, uSun, uRay, j), 1.0);
}
