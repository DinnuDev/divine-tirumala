// Fragment helpers for the hills: soil on the flats, banded quartzite on the scarps, forest canopy
// over everything else, blended by slope and height with world-space projections.
uniform sampler2D tSoil, tSoilN, tRock, tRockN;
uniform float uSerp;
varying vec3 vWp;
varying vec3 vWn;
varying vec3 vMask; // x = distance to the serpent ridge, y = distance along it, z = cleared ground

vec3 unpackN(vec4 t) { return t.xyz * 2.0 - 1.0; }
struct Ground { vec3 col; vec3 nrm; float rough; };

#ifdef LITE
Ground shadeTerrain(float dist) {
  vec3 n = normalize(vWn); float n1 = vnoise(vec3(vWp.xz * 0.021, 1.0)), c1 = vnoise(vec3(vWp.xz * 0.27, 2.0));
  float cliff = smoothstep(0.40, 0.62, 1.0 - n.y + (n1 - 0.5) * 0.2 + (c1 - 0.5) * 0.24);
  vec3 soil = texture2D(tSoil, vWp.xz * 0.12).rgb, rock = texture2D(tRock, vec2(abs(n.x) > abs(n.z) ? vWp.z : vWp.x, vWp.y + n1 * 5.0) * 0.03).rgb * mix(vec3(0.58, 0.60, 0.60), vec3(0.92, 0.76, 0.63), n1);
  // tree tops: clumps from the noise, leaves and gaps from the rock texture's own grain
  float leaf = cliff < 0.98 ? dot(texture2D(tRock, vWp.xz * 0.031).rgb, vec3(1.1)) : 0.5;
  if (dist < 32.0) { float pebble = dot(texture2D(tSoil, vWp.zx * 0.71).rgb, vec3(1.15)), nearBy = 1.0 - smoothstep(5.0, 32.0, dist); soil *= mix(1.0, 0.42 + pebble, nearBy); rock *= mix(1.0, 0.5 + pebble, nearBy * 0.7); }
  vec3 canopy = mix(vec3(0.016, 0.032, 0.010), vec3(0.105, 0.138, 0.036), smoothstep(0.18, 0.86, c1 * 0.55 + leaf * 0.55 - 0.06)); canopy = mix(canopy, vec3(0.13, 0.12, 0.045), smoothstep(0.6, 0.9, n1) * 0.5);
  Ground g; g.col = mix(mix(soil, canopy, (1.0 - cliff) * vMask.z * mix(0.5, 1.0, smoothstep(30.0, 120.0, dist))), rock, cliff); g.nrm = n; g.rough = 1.0; return g;
}
#else
Ground shadeTerrain(float dist) {
  vec3 n = normalize(vWn);
  float slope = 1.0 - n.y;
  float n1 = vnoise(vec3(vWp.xz * 0.021, 1.0)), n2 = vnoise(vec3(vWp.xz * 0.13, 5.0)), n3 = vnoise(vWp * 0.55);
  float cliff = smoothstep(0.38, 0.66, slope + (n1 - 0.5) * 0.16 + (n2 - 0.5) * 0.22 + (n3 - 0.5) * 0.24);

  // soil, with a second rotated scale to hide tiling
  vec2 a = vWp.xz * 0.17, b = mat2(0.8, -0.6, 0.6, 0.8) * vWp.xz * 0.043;
  float far = smoothstep(35.0, 150.0, dist);
  float forest = (1.0 - cliff) * vMask.z * mix(0.55, 1.0, far);
  // fetch only what this pixel shows; gradients are taken outside the branches
  vec2 ax = dFdx(a), ay = dFdy(a), bx = dFdx(b), by = dFdy(b);
  vec3 soil = vec3(0.0), sn = vec3(0.0, 0.0, 1.0);
  if (forest < 0.995 && cliff < 0.995) {
    soil = mix(textureGrad(tSoil, a, ax, ay).rgb, textureGrad(tSoil, b, bx, by).rgb, 0.45);
    // finer pebbles and litter underfoot
    float nearBy = 1.0 - smoothstep(6.0, 30.0, dist); if (nearBy > 0.0) soil *= mix(1.0, 0.42 + dot(textureGrad(tSoil, a * 5.3, ax * 5.3, ay * 5.3).rgb, vec3(1.15)), nearBy);
    if (far < 0.99) sn = unpackN(textureGrad(tSoilN, a, ax, ay));
  }

  // rock: vertical projections so that strata stay horizontal
  vec3 w = abs(n); w.y = 0.0; w = pow(w, vec3(4.0)); w /= (w.x + w.z + 1e-4);
  float wob = (n1 - 0.5) * 5.0;
  vec2 rx = vec2(vWp.z, vWp.y + wob) * 0.052, rz = vec2(vWp.x, vWp.y + wob) * 0.052;
  vec2 xx = dFdx(rx), xy = dFdy(rx), zx = dFdx(rz), zy = dFdy(rz);
  vec3 rock = vec3(0.0), rnx = vec3(0.0, 0.0, 1.0), rnz = rnx;
  if (cliff > 0.01) {
    if (w.x > 0.06) { rock += mix(textureGrad(tRock, rx, xx, xy).rgb, textureGrad(tRock, rx * 0.23, xx * 0.23, xy * 0.23).rgb, 0.5) * w.x; rnx = unpackN(textureGrad(tRockN, rx * 0.6, xx * 0.6, xy * 0.6)); }
    if (w.z > 0.06) { rock += mix(textureGrad(tRock, rz, zx, zy).rgb, textureGrad(tRock, rz * 0.23, zx * 0.23, zy * 0.23).rgb, 0.5) * w.z; rnz = unpackN(textureGrad(tRockN, rz * 0.6, zx * 0.6, zy * 0.6)); }
  }
  rock *= mix(vec3(0.58, 0.60, 0.60), vec3(0.92, 0.76, 0.63), smoothstep(0.25, 0.8, n1));

  // forest canopy seen from afar
  float c1 = vnoise(vec3(vWp.xz * 0.24, 2.0)), c2 = vnoise(vec3(vWp.xz * 0.62, 7.0));
  float crown = c1 * 0.62 + c2 * 0.38;
  vec3 canopy = mix(vec3(0.018, 0.034, 0.011), vec3(0.098, 0.128, 0.034), smoothstep(0.22, 0.80, crown));
  canopy = mix(canopy, vec3(0.15, 0.135, 0.045), smoothstep(0.62, 0.9, n1) * 0.5);
  canopy = mix(canopy, vec3(0.045, 0.085, 0.022), smoothstep(0.55, 0.2, n1) * 0.4);

  Ground g;
  vec3 col = mix(soil, canopy, forest);
  // scrub clinging to ledges
  float ledge = smoothstep(0.44, 0.64, n2 * 0.6 + n3 * 0.4 + (n1 - 0.5) * 0.4);
  col = mix(col, mix(rock, canopy * 1.2, ledge * 0.75), cliff);
  g.col = col;
  vec3 bump = vec3(sn.x, 0.0, sn.y) * 0.8 * (1.0 - far);
  float e = 1.3;
  float cx = vnoise(vec3((vWp.xz + vec2(e, 0.0)) * 0.24, 2.0)), cz = vnoise(vec3((vWp.xz + vec2(0.0, e)) * 0.24, 2.0));
  bump = mix(bump, vec3(c1 - cx, 0.0, c1 - cz) * 3.4 * smoothstep(1800.0, 200.0, dist), forest * far);
  vec3 rb = vec3(rnz.x * w.z, (rnx.y * w.x + rnz.y * w.z) * 0.9, rnx.x * w.x) * 1.15;
  g.nrm = normalize(n + mix(bump, rb, cliff));
  g.rough = mix(0.97, 0.86, cliff);
  return g;
}

#endif

// A thread of light along the ridge that joins the seven hills: Adisesha, whose coils they are.
vec3 serpentLight(float dist) {
  float d = vMask.x, t = vMask.y;
  float reach = smoothstep(t - 0.02, t + 0.05, uSerp);
  float core = exp(-d * d / 26.0), halo = exp(-d / 26.0) * 0.16;
  float scales = 0.72 + 0.28 * sin(t * 260.0 - uTime * 1.6);
  return vec3(1.0, 0.60, 0.22) * (core * scales * 0.85 + halo) * reach * smoothstep(0.0, 0.08, uSerp);
}
