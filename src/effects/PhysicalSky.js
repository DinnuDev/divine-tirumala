// The colour of the sky worked out from the air itself: sunlight scattered by molecules (Rayleigh), by dust and
// moisture (Mie), and filtered by ozone, along each line of sight. The answer is kept in a small table that the sky,
// all haze, the clouds and every reflection read, so they always agree. It is redone only when the sun moves.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { G } from '../core/shared.js';

const FRAG = `varying vec2 vUv; uniform vec3 uSunDir; uniform float uGold;
const float R = 6360.0, TOP = 6460.0; const vec3 BR = vec3(5.80, 13.56, 33.1) * 1e-3, OZ = vec3(0.65, 1.88, 0.085) * 1e-3;
float exitD(vec3 p, vec3 d, float r) { float b = dot(p, d), c = dot(p, p) - r * r; return -b + sqrt(max(b * b - c, 0.0)); }
vec3 air(vec3 p) { float h = max(length(p) - R, 0.0); return vec3(exp(-h / 8.0), exp(-h / 1.2), max(0.0, 1.0 - abs(h - 25.0) / 15.0)); } // molecules, dust, ozone
void main() {
  float mie = mix(3.2e-3, 7.0e-3, uGold), y = vUv.y * vUv.y, a = 2.0 * asin(clamp(vUv.x, 0.0, 1.0)), f = sqrt(max(1.0 - y * y, 0.0));
  float se = asin(clamp(uSunDir.y, -1.0, 1.0)), sh = cos(se); vec3 d = vec3(cos(a) * f, y, sin(a) * f), s = vec3(sh, uSunDir.y, 0.0);
  // sunrise is told by how much air the light has crossed, so the path is lengthened as the morning turns gold
  float low = se * mix(1.0, 0.26, uGold); vec3 sl = vec3(cos(low), sin(low), 0.0);
  float mu = dot(d, s), g = 0.78, pr = 0.0597 * (1.0 + mu * mu), pm = 0.1194 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  vec3 p0 = vec3(0.0, R + 0.25, 0.0), L = vec3(0.0), od = vec3(0.0); float D = exitD(p0, d, TOP), last = 0.0;
  for (int i = 0; i < 28; i++) { float t = D * pow((float(i) + 1.0) / 28.0, 2.2), dt = t - last; vec3 p = p0 + d * (last + dt * 0.5), k = air(p) * dt; last = t; od += k * 0.5;
    float ls = exitD(p, sl, TOP) / 8.0; vec3 o = vec3(0.0); for (int j = 0; j < 8; j++) o += air(p + sl * ls * (float(j) + 0.5)) * ls;
    vec3 q = od + o, T = exp(-(BR * q.x + mie * 1.11 * q.y + OZ * q.z)), M = exp(-(BR * (od.x + 5.0) + mie * (od.y + 0.6) + OZ * od.z));
    // light scattered once, and an even share for light scattered many times
    L += T * (BR * k.x * pr + mie * k.y * pm) + M * (BR * k.x + mie * k.y * 0.7) * mix(vec3(0.020), vec3(0.026, 0.019, 0.017), uGold); od += k * 0.5; }
  gl_FragColor = vec4(L * mix(12.5, 17.5, uGold), 1.0);
}`;
export class PhysicalSky {
  constructor(renderer) {
    this.r = renderer; this.rt = new THREE.WebGLRenderTarget(192, 96, { type: THREE.HalfFloatType, depthBuffer: false }); this.key = new THREE.Vector4(9, 9, 9, 9); this.now = new THREE.Vector4();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uSunDir: G.uSunDir, uGold: G.uGold }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG })); G.uSky.value = this.rt.texture;
  }
  update() { const k = this.now.set(...G.uSunDir.value, G.uGold.value); if (k.clone().sub(this.key).length() < 0.004) return; this.key.copy(k); const was = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.quad.render(this.r); this.r.setRenderTarget(was); }
}
