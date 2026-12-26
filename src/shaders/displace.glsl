// Shape of the ground at walking scale. The same function moves the vertices of the close-up patch and
// tilts the normals in the fragment shader, so that light, colour and silhouette always agree.
float vn2(vec2 p, float k) { return vnoise(vec3(p, k)); }
vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
// x = height in metres, y = how much of it is stone, z = the stone's own shade
vec3 groundRelief(vec2 p) {
  float h = (vn2(p * 0.85, 4.0) - 0.5) * 0.30 + (vn2(p * 2.1, 9.0) - 0.5) * 0.13, chip = vn2(p * 4.3, 3.0) - 0.5, few = mix(0.86, 0.36, smoothstep(0.35, 0.75, vn2(p * 0.06, 6.0)));
  vec2 q = p / 1.35, i = floor(q), f = fract(q); float s = 0.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y); vec3 r = h32(i + g); if (r.z < few) continue;
    float rad = 0.13 + 0.27 * fract(r.z * 17.3); vec2 o = g + 0.15 + 0.7 * r.xy - f; o *= mat2(0.8, 0.6, -0.6, 0.8) * mat2(1.0 + 0.5 * r.x, 0.0, 0.0, 1.0);
    float d = length(o) / (rad * (1.0 + 0.7 * chip)), k = 1.0 - d * d; if (k > 0.0) { float e = min(sqrt(k), 0.82) * rad * 0.86; if (e > s) { s = e; id = r.x; } }
  }
  return vec3(h + s, smoothstep(0.015, 0.06, s), id);
}
