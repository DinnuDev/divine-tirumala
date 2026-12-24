// Screen-space light shafts: march from the pixel towards the sun and gather only bright sky.
vec3 lightShafts(sampler2D src, sampler2D dep, vec2 uv, vec2 sun, float amount, float jitter) {
  if (amount <= 0.001) return vec3(0.0);
  vec2 stepv = (sun - uv) * (0.9 / 28.0);
  vec2 p = uv + stepv * jitter;
  float w = 1.0; vec3 s = vec3(0.0);
  for (int i = 0; i < 28; i++) {
    p += stepv;
    if (p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0) {
      float sky = step(0.99999, texture2D(dep, p).x);
      vec3 c = texture2D(src, p).rgb;
      s += min(max(c - 0.55, 0.0), vec3(1.6)) * sky * w;
    }
    w *= 0.955;
  }
  float fall = smoothstep(1.15, 0.0, length((sun - uv) * vec2(1.4, 1.0)));
  return s / 28.0 * amount * fall;
}
