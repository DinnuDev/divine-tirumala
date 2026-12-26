// Procedural PBR material baker. One tile per material; albedo, normal and ORM are rendered from
// the same surface function so that colour, relief and roughness always agree.
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform int uMode;

vec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float gn(vec2 p, float per) { // periodic gradient noise
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define GG(o) dot(h2(mod(i + o, per)) * 2.0 - 1.0, f - o)
  return mix(mix(GG(vec2(0,0)), GG(vec2(1,0)), u.x), mix(GG(vec2(0,1)), GG(vec2(1,1)), u.x), u.y);
}
float fb(vec2 uv, float per, int oct) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < oct; i++) { s += a * gn(uv * per + float(i) * 0.37, per); per *= 2.0; a *= 0.5; }
  return s;
}
vec3 vor(vec2 uv, float per) { // F1, edge distance, id
  vec2 p = uv * per, i = floor(p), f = fract(p), mr = vec2(0.0), mg = vec2(0.0); float md = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + h2(mod(i + g, per)) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float e = 8.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y), r = g + h2(mod(i + g, per)) - f; if (dot(mr - r, mr - r) > 1e-5) e = min(e, dot(0.5 * (mr + r), normalize(r - mr))); }
  return vec3(sqrt(md), e, h1(mod(i + mg, per)));
}
struct S { float h; vec3 c; float r; float m; float ao; };

S granite(vec2 uv) {
  S s;
  float g1 = fb(uv, 64.0, 3), g2 = gn(uv * 256.0, 256.0), g3 = gn(uv * 512.0 + 5.0, 512.0), big = fb(uv, 4.0, 5);
  vec3 c = mix(vec3(0.27, 0.25, 0.23), vec3(0.42, 0.39, 0.35), smoothstep(-0.3, 0.35, g1 + big * 0.5));
  c = mix(c, vec3(0.10, 0.095, 0.09), smoothstep(0.22, 0.42, g2) * 0.7);
  c = mix(c, vec3(0.62, 0.56, 0.50), smoothstep(0.25, 0.45, gn(uv * 200.0 + 3.0, 200.0)) * 0.6);
  c *= 1.0 + g3 * 0.45;
  vec3 v = vor(uv + 0.03 * vec2(fb(uv, 8.0, 3), fb(uv + 0.3, 8.0, 3)), 3.0);
  float crack = smoothstep(0.012, 0.0, v.y) * smoothstep(-0.05, 0.2, fb(uv + 0.5, 5.0, 3));
  c *= 1.0 - 0.6 * crack;
  float moss = smoothstep(0.12, 0.34, fb(uv + 0.2, 6.0, 5));
  c = mix(c, vec3(0.13, 0.16, 0.06), moss * 0.32);
  c *= 0.82 + 0.5 * smoothstep(-0.4, 0.4, big);
  s.h = 0.5 + big * 0.35 + g1 * 0.22 + g2 * 0.06 + g3 * 0.05 - crack * 0.45; s.c = c; s.r = 0.80 + 0.14 * moss - 0.1 * g2; s.m = 0.0; s.ao = 1.0 - 0.6 * crack;
  return s;
}
S blocks(vec2 uv, float nx, float ny, float gap, bool brick) {
  vec2 p = uv * vec2(nx, ny);
  float row = floor(p.y);
  if (brick) p.x += 0.5 * mod(row, 2.0) + 0.24 * (h1(vec2(row, 7.0)) - 0.5);
  vec2 id = vec2(mod(floor(p.x), nx), row), f = fract(p);
  vec2 e = min(f, 1.0 - f) / vec2(nx, ny) * nx;
  float wob = fb(uv, 24.0, 3) * 0.02;
  float edge = smoothstep(0.0, gap, min(e.x, e.y) + wob);
  S s = granite(uv + h2(id) * 0.0);
  float t = h1(id + 3.0);
  s.c *= mix(vec3(0.80, 0.79, 0.78), vec3(1.18, 1.10, 1.0), t);
  s.c = mix(vec3(0.07, 0.065, 0.055), s.c, edge);
  s.h = s.h * 0.35 + edge * 0.6 + t * 0.10; s.ao = mix(0.35, s.ao, edge);
  // lime and rain streaks
  s.c *= 1.0 - 0.22 * smoothstep(0.0, 0.4, gn(vec2(uv.x * 40.0, uv.y * 4.0), 40.0));
  return s;
}
S plaster(vec2 uv) {
  S s; float big = fb(uv, 4.0, 5), f = fb(uv, 40.0, 4);
  float streak = smoothstep(-0.05, 0.45, gn(vec2(uv.x * 32.0, uv.y * 3.0), 32.0) + big * 0.6);
  s.c = mix(vec3(0.80, 0.735, 0.615), vec3(0.70, 0.62, 0.49), smoothstep(-0.2, 0.4, big));
  s.c = mix(s.c, vec3(0.40, 0.355, 0.29), streak * 0.36);
  // hairline cracks and flaked lime showing the darker coat beneath
  vec3 v = vor(uv + 0.02 * vec2(fb(uv, 9.0, 3), fb(uv + 0.4, 9.0, 3)), 6.0); float cr = smoothstep(0.014, 0.0, v.y) * smoothstep(-0.02, 0.2, fb(uv + 0.7, 5.0, 3));
  float fl = smoothstep(0.17, 0.21, fb(uv + 0.23, 11.0, 5)); s.c = mix(s.c, vec3(0.46, 0.40, 0.32), fl * 0.55); s.c *= (1.0 - 0.45 * cr) * (1.0 + gn(uv * 256.0, 256.0) * 0.12);
  s.h = 0.5 + big * 0.12 + f * 0.16 - fl * 0.10 - cr * 0.3 + gn(uv * 200.0, 200.0) * 0.03; s.r = 0.86; s.m = 0.0; s.ao = 1.0 - streak * 0.1; return s;
}
float lotus(vec2 p, float n) { float a = atan(p.y, p.x), r = length(p); return smoothstep(0.04, -0.04, r - (0.62 + 0.38 * abs(cos(a * n * 0.5)))); }
S goldBeaten(vec2 uv) {
  S s; vec2 p = uv * 8.0; float row = floor(p.y); p.x += 0.5 * mod(row, 2.0);
  vec2 q = (fract(p) - 0.5) * 2.0;
  float dia = 1.0 - (abs(q.x) + abs(q.y));
  float fl = lotus(q * 2.1, 8.0) * (0.45 + 0.55 * smoothstep(0.05, 0.5, length(q))) ;
  float fr = smoothstep(0.10, 0.02, abs(dia + 0.02));
  float ham = fb(uv, 32.0, 3), wear = fb(uv, 5.0, 5);
  s.h = 0.4 + fl * 0.30 + fr * 0.22 + ham * 0.14;
  float rec = 1.0 - clamp(fl + fr, 0.0, 1.0);
  s.c = mix(vec3(0.95, 0.60, 0.20), vec3(0.72, 0.40, 0.11), rec * 0.55 + smoothstep(0.0, 0.4, wear) * 0.35);
  s.r = 0.27 + 0.13 * rec + 0.20 * smoothstep(-0.1, 0.4, wear) + ham * 0.1; s.m = 1.0; s.ao = 1.0 - rec * 0.28; return s;
}
float ell(vec2 p, vec2 c, vec2 r) { p = (p - c) / r; float d = 1.0 - dot(p, p); return sqrt(max(d, 0.0)); }
float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; float t = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); float k = 1.0 - dot(q - d * t, q - d * t) / (r * r); return sqrt(max(k, 0.0)); }
// Relief frieze: figures standing in arched niches between pilasters, with bead and lotus-petal courses.
float carving(vec2 uv) {
  vec2 p = vec2(uv.x * 4.0, uv.y * 2.0); vec2 id = floor(p); vec2 q = fract(p); q.x = q.x * 2.0 - 1.0; // q.x -1..1, q.y 0..1
  float k = fract(id.x * 0.37 + id.y * 0.61 + 0.13), sg = k > 0.5 ? 1.0 : -1.0, h = 0.0;
  float inY = step(0.17, q.y) * step(q.y, 0.86);
  float pil = smoothstep(0.80, 0.84, abs(q.x)); float cap = smoothstep(0.72, 0.75, q.y) * smoothstep(0.86, 0.85, q.y) * smoothstep(0.70, 0.74, abs(q.x));
  h = max(h, inY * max(pil * (0.52 + 0.10 * sin(q.y * 60.0) + 0.09 * cos((abs(q.x) - 0.92) * 118.0)), cap * (0.68 + 0.12 * sin(q.y * 170.0))));
  float ar = length(vec2(q.x, (q.y - 0.56) * 2.4)); float arch = smoothstep(0.07, 0.03, abs(ar - 0.66)) * step(0.52, q.y);
  h = max(h, arch * (0.6 + 0.2 * sin(atan(q.y - 0.56, q.x) * 36.0)));
  // niche ground: a shallow lattice, and a halo behind the head
  vec2 la = vec2(q.x * 7.0 + q.y * 14.0, q.x * 7.0 - q.y * 14.0); h = max(h, inY * step(abs(q.x), 0.78) * 0.09 * smoothstep(0.36, 0.44, max(abs(fract(la.x) - 0.5), abs(fract(la.y) - 0.5))));
  float hr = length(vec2(q.x, (q.y - 0.645) * 2.2)); h = max(h, inY * 0.34 * smoothstep(0.03, 0.012, abs(hr - 0.235)) * (0.75 + 0.25 * cos(atan(q.y - 0.645, q.x) * 24.0)));
  vec2 f = vec2(q.x * sg, q.y); f.x += 0.07 * sin(f.y * 9.0 + k * 6.0);
  float b = 0.0;
  b = max(b, ell(f, vec2(0.0, 0.635), vec2(0.105, 0.045)));           // head
  b = max(b, 0.9 * ell(f, vec2(0.0, 0.70), vec2(0.075, 0.075)));       // crown
  b = max(b, ell(f, vec2(0.0, 0.525), vec2(0.19, 0.075)));             // chest
  b = max(b, 0.9 * ell(f, vec2(0.02, 0.44), vec2(0.13, 0.06)));
  b = max(b, ell(f, vec2(0.03, 0.385), vec2(0.20, 0.055)));            // hips
  b = max(b, 0.95 * seg(f, vec2(-0.09, 0.37), vec2(-0.11, 0.20), 0.085));
  b = max(b, 0.95 * seg(f, vec2(0.11, 0.37), vec2(0.16 + 0.12 * k, 0.29), 0.085));
  b = max(b, 0.9 * seg(f, vec2(0.16 + 0.12 * k, 0.29), vec2(0.12, 0.20), 0.07));
  b = max(b, 0.8 * seg(f, vec2(-0.19, 0.55), vec2(-0.36, 0.49), 0.06)); b = max(b, 0.8 * seg(f, vec2(-0.36, 0.49), vec2(-0.32, 0.61 + 0.03 * k), 0.05));
  b = max(b, 0.8 * seg(f, vec2(0.19, 0.55), vec2(0.37, 0.47), 0.06)); b = max(b, 0.8 * seg(f, vec2(0.37, 0.47), vec2(0.22, 0.42), 0.05));
  // dress: crown tiers, necklace, girdle, folds of cloth
  float on = smoothstep(0.05, 0.3, b);
  b += on * 0.10 * smoothstep(0.665, 0.68, f.y) * step(f.y, 0.77) * sin(f.y * 210.0);
  b += on * 0.16 * smoothstep(0.018, 0.006, abs(length(vec2(f.x, (f.y - 0.60) * 1.7)) - 0.115)) * step(f.y, 0.60);
  b += on * 0.14 * smoothstep(0.012, 0.005, abs(f.y - 0.415 - f.x * f.x * 0.8));
  b += on * 0.09 * step(f.y, 0.40) * step(0.2, f.y) * sin(f.x * 62.0 + f.y * 34.0 * sign(f.x));
  h = max(h, b * 0.92 * inY);
  float bx = fract(q.x * 6.0) * 2.0 - 1.0;
  h = max(h, 0.7 * sqrt(max(1.0 - bx * bx - pow((q.y - 0.145) / 0.022, 2.0), 0.0)));
  float px = fract(q.x * 3.0) * 2.0 - 1.0; float pet = 1.0 - pow(abs(px), 2.4) - pow(clamp((0.125 - q.y) / 0.125, 0.0, 1.0), 3.0); 
  h = max(h, step(q.y, 0.122) * clamp(pet * 0.9 + 0.1, 0.0, 0.8));
  float ty = clamp((q.y - 0.87) / 0.13, 0.0, 1.0); float kx = fract(q.x * 2.0 + 0.5) * 2.0 - 1.0;
  float koo = length(vec2(kx * 0.7, (ty - 0.42) * 1.0)); 
  h = max(h, step(0.87, q.y) * max(0.35, max(smoothstep(0.1, 0.03, abs(koo - 0.42)), 0.7 * sqrt(max(1.0 - koo * koo * 22.0, 0.0)))));
  return h;
}
S carved(vec2 uv, bool gold) {
  S s = granite(uv); float c = carving(uv), n = fb(uv, 60.0, 3), age = fb(uv, 5.0, 5);
  s.h = c * 0.9 + n * 0.05; s.ao = 0.55 + 0.45 * smoothstep(0.0, 0.5, c);
  if (gold) { s.c = mix(vec3(0.58, 0.30, 0.07), vec3(0.98, 0.64, 0.23), smoothstep(0.02, 0.6, c)); s.c *= 0.9 + age * 0.4; s.r = 0.46 - 0.20 * smoothstep(0.1, 0.8, c) + 0.10 * age + 0.08 * n; s.m = 1.0; }
  else { s.c = mix(vec3(0.235, 0.20, 0.165), vec3(0.45, 0.395, 0.325), smoothstep(0.0, 0.6, c)) * (0.95 + age * 0.9 + n * 0.4); s.r = 0.82; s.m = 0.0; }
  return s;
}
S rock(vec2 uv) {
  S s; float w = fb(uv, 4.0, 5);
  float st = uv.y * 9.0 + w * 1.6; float band = fract(st), id = h1(vec2(mod(floor(st), 9.0), 2.0));
  float led = smoothstep(0.0, 0.10, band) * smoothstep(1.0, 0.80, band);
  vec3 v = vor(vec2(uv.x, uv.y * 0.999), 7.0); float joint = smoothstep(0.05, 0.0, v.y);
  float f = fb(uv, 24.0, 5);
  s.c = mix(vec3(0.30, 0.205, 0.145), vec3(0.46, 0.35, 0.26), id * 0.7 + f);
  s.c = mix(s.c, vec3(0.33, 0.305, 0.275), smoothstep(0.0, 0.3, w) * 0.65);
  s.c *= mix(0.42, 1.0, led) * (1.0 - joint * 0.12) * (1.0 + f * 0.9);
  s.c = mix(s.c, vec3(0.12, 0.14, 0.055), smoothstep(0.08, 0.3, fb(uv + 0.4, 8.0, 4)) * 0.45);
  s.h = 0.35 + led * 0.35 + v.x * 0.15 + f * 0.5 - joint * 0.05; s.r = 0.9; s.m = 0.0; s.ao = mix(0.45, 1.0, led) * (1.0 - joint * 0.1); return s;
}
S soil(vec2 uv) {
  S s; float w = fb(uv, 4.0, 5), f = fb(uv, 32.0, 5); vec3 v = vor(uv, 26.0), g = vor(uv + 0.37, 64.0);
  vec3 dirt = mix(vec3(0.24, 0.145, 0.085), vec3(0.36, 0.235, 0.145), 0.5 + f);
  float peb = smoothstep(0.34, 0.2, v.x) * step(0.62, v.z);
  dirt = mix(dirt, vec3(0.40, 0.34, 0.28), peb);
  vec3 gr = mix(vec3(0.075, 0.115, 0.028), vec3(0.19, 0.225, 0.06), g.z);
  float cov = smoothstep(-0.10, 0.14, w + f * 0.5);
  s.c = mix(dirt, gr, cov); s.c = mix(s.c, vec3(0.32, 0.19, 0.07), step(0.90, g.z) * 0.6); // leaf litter
  s.h = 0.4 + f * 0.4 + peb * 0.25 + cov * (0.25 - g.x * 0.3); s.r = 0.95; s.m = 0.0; s.ao = 0.75 + 0.25 * s.h; return s;
}
// Forest floor: fallen leaves lying over one another on dark humus, each with its own curl, colour and gloss.
S litter(vec2 uv) {
  S s; float f = fb(uv, 40.0, 4), w = fb(uv, 5.0, 4); s.c = mix(vec3(0.15, 0.10, 0.06), vec3(0.27, 0.185, 0.115), 0.5 + f * 1.4); s.h = 0.18 + f * 0.25; s.r = 0.97; s.ao = 0.6; s.m = 0.0;
  for (int L = 0; L < 4; L++) { float per = 13.0 + float(L) * 3.0; vec2 p = uv * per + float(L) * 3.7, i = floor(p), q = fract(p);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y), id = mod(i + g, per) + float(L) * 57.0, r = h2(id), o = q - g - 0.2 - 0.6 * r; float a = h1(id + 9.0) * 6.283, k = h1(id + 21.0); if (k < 0.22) continue;
      o = mat2(cos(a), -sin(a), sin(a), cos(a)) * o; float len = 0.42 + 0.2 * r.y, t = o.x / len, wid = 0.19 * (1.0 - t * t) * (1.0 + 0.25 * t); if (abs(t) > 1.0) continue; float e = abs(o.y) / max(wid, 1e-3); if (e > 1.0) continue;
      float vein = smoothstep(0.10, 0.0, e) + 0.4 * smoothstep(0.75, 1.0, sin((abs(o.y) * 1.2 - o.x) * 62.0)), hh = 0.30 + float(L) * 0.13 + 0.10 * e * e + 0.10 * t * t * (r.x - 0.3);
      if (hh > s.h) { vec3 c = mix(vec3(0.44, 0.25, 0.10), vec3(0.58, 0.41, 0.19), r.x); c = mix(c, vec3(0.32, 0.165, 0.08), step(0.72, k)); c = mix(c, vec3(0.27, 0.29, 0.10), step(0.90, k)); s.c = c * (0.72 + 0.3 * vein + f * 0.7) * (0.8 + 0.2 * smoothstep(1.0, 0.8, e)); s.h = hh + vein * 0.02; s.r = 0.62 + 0.25 * r.y; s.ao = 0.70 + 0.075 * float(L); }
    } }
  s.c *= 0.9 + w * 0.5; return s;
}
S paving(vec2 uv) { S s = blocks(uv, 4.0, 4.0, 0.045, true); s.c = mix(s.c, vec3(0.46, 0.40, 0.33), 0.35); s.r = 0.62 + 0.2 * fb(uv, 12.0, 4); return s; }
S bark(vec2 uv) {
  S s; vec2 p = uv; p.x += 0.025 * gn(uv * 8.0, 8.0); float r = abs(gn(vec2(p.x * 18.0, p.y * 4.0), 36.0)) + 0.5 * abs(gn(vec2(p.x * 36.0, p.y * 10.0), 180.0)); float f = fb(uv, 40.0, 3);
  s.h = clamp(r * 1.7, 0.0, 1.0) + f * 0.2; s.c = mix(vec3(0.075, 0.055, 0.04), vec3(0.32, 0.255, 0.195), s.h) * (1.0 + f); s.c = mix(s.c, vec3(0.30, 0.33, 0.24), smoothstep(0.1, 0.3, fb(uv + 0.6, 5.0, 4)) * 0.4);
  s.r = 0.94; s.m = 0.0; s.ao = 0.5 + 0.5 * clamp(s.h, 0.0, 1.0); return s;
}
S silk(vec2 uv) {
  S s; vec2 p = uv * 6.0; float row = floor(p.y); p.x += 0.5 * mod(row, 2.0); vec2 q = (fract(p) - 0.5) * 2.0;
  float but = lotus(q * 3.1, 6.0); float dot_ = smoothstep(0.10, 0.06, length(q - vec2(0.0, 0.62))) ;
  float weave = 0.5 + 0.5 * sin(uv.x * 1600.0) * sin(uv.y * 1600.0); float z = clamp(but + dot_, 0.0, 1.0);
  float border = smoothstep(0.155, 0.15, uv.y); float bz = border * step(0.35, fract(uv.y * 60.0)) ;
  vec3 base = mix(vec3(0.80, 0.42, 0.035), vec3(0.42, 0.018, 0.022), border);
  float mg = clamp(max(z * (1.0 - border), border * max(bz * step(0.1, uv.y), lotus((fract(vec2(uv.x * 14.0, uv.y * 14.0)) - 0.5) * 2.6, 8.0))), 0.0, 1.0);
  s.c = mix(base * (0.88 + 0.2 * weave), vec3(0.96, 0.66, 0.24), mg);
  s.h = 0.4 + mg * 0.25 + weave * 0.04; s.r = mix(0.52, 0.34, mg); s.m = mg * 0.9; s.ao = 1.0; return s;
}
// One small program per material (MAT is defined by the baker). A single program holding all of
// them takes most of a minute to compile on Windows.
S surf(vec2 uv) {
  uv = fract(uv);
#if MAT == 0
  return granite(uv);
#elif MAT == 1
  return blocks(uv, 3.0, 6.0, 0.03, true);
#elif MAT == 2
  return plaster(uv);
#elif MAT == 3
  return goldBeaten(uv);
#elif MAT == 4
  return rock(uv);
#elif MAT == 5
  return soil(uv);
#elif MAT == 6
  return paving(uv);
#elif MAT == 7
  return bark(uv);
#elif MAT == 8
  return silk(uv);
#elif MAT == 9
  return carved(uv, false);
#elif MAT == 11
  return litter(uv);
#else
  return carved(uv, true);
#endif
}
void main() { // 0 colour, 1 height, 2 occlusion + roughness + metalness
  S s = surf(vUv);
  outColor = uMode == 0 ? vec4(max(s.c, 0.0), 1.0) : uMode == 1 ? vec4(s.h, 0.0, 0.0, 1.0) : vec4(clamp(s.ao, 0.0, 1.0), clamp(s.r, 0.05, 1.0), s.m, 1.0);
}
