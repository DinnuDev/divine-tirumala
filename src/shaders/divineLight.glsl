// Long shafts from beyond the reach of the shadow map: march across the screen towards the sun and gather only
// bright sky. Hills, towers and clouds in the way cut the light into rays.
vec3 lightShafts(sampler2D src, sampler2D dep, vec2 uv, vec2 sun, float amount, float jitter) {
  if (amount <= 0.001) return vec3(0.0);
  vec2 stepv = (sun - uv) * (0.94 / 44.0), p = uv + stepv * jitter; float w = 1.0, tw = 1e-4, open = 0.0; vec3 s = vec3(0.0);
  for (int i = 0; i < 44; i++) {
    p += stepv;
    if (p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0) { float glow = exp(-dot(p - sun, p - sun) * 26.0), sky = step(0.99999, textureLod(dep, p, 0.0).x) * glow; s += min(textureLod(src, p, 0.0).rgb, vec3(1.4)) * sky * w; open += sky * w; tw += glow * w; }
    w *= 1.015; // what stands close to the sun matters most
  }
  // rays are the difference between open and blocked lines to the sun: a clear sky gets no veil
  float f = open / tw, cut = 4.0 * f * (1.0 - f); vec3 c = s / tw; float near = length((sun - uv) * vec2(1.4, 1.0));
  return c * c * (0.10 + 0.90 * cut) * amount * 0.88 * smoothstep(1.2, 0.0, near);
}
