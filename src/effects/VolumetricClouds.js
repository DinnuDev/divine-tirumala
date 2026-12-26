// Real clouds in depth. Marching them for every pixel of every frame would be far too slow, so the whole sky is
// kept as a panorama that is redrawn a few rows per frame; the sky blends from each finished panorama to the next.
// Sky, water reflections and light shafts all read the same picture, which costs them one texture fetch.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { G, withGlobals, atmosphereGLSL } from '../core/shared.js';
import src from '../shaders/clouds.glsl?raw';

// 64 x 64 x 64 repeating noise. red: soft billows. green: medium cells. blue: fine cells.
function noise() {
  const N = 64, d = new Uint8Array(N ** 3 * 4), cells = [4, 8, 16].map((n) => { let s = n * 7919; const r = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; return [n, Float32Array.from({ length: n ** 3 * 4 }, r)]; });
  const worley = ([n, p], x, y, z) => { x *= n; y *= n; z *= n; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const o = (((Z + c + n) % n) * n * n + ((Y + b + n) % n) * n + ((X + a + n) % n)) * 4, u = X + a + p[o] - x, v = Y + b + p[o + 1] - y, w = Z + c + p[o + 2] - z, e = u * u + v * v + w * w; if (e < m) m = e; } return Math.max(0, 1 - Math.sqrt(m)); };
  const value = ([n, p], x, y, z) => { x *= n; y *= n; z *= n; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), q = (a, b, c) => p[(((Z + c) % n) * n * n + ((Y + b) % n) * n + ((X + a) % n)) * 4 + 3], l = (a, b, t) => a + (b - a) * t; return l(l(l(q(0, 0, 0), q(1, 0, 0), u), l(q(0, 1, 0), q(1, 1, 0), u), v), l(l(q(0, 0, 1), q(1, 0, 1), u), l(q(0, 1, 1), q(1, 1, 1), u), v), w); };
  const [A, B, C] = cells; let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const x = i / N, y = j / N, z = k / N, w1 = worley(A, x, y, z), w2 = worley(B, x, y, z), w3 = worley(C, x, y, z);
    d[o] = 255 * Math.min(1, value(A, x, y, z) * 0.52 + value(B, x, y, z) * 0.30 + value(C, x, y, z) * 0.18); d[o + 1] = 255 * (w1 * 0.55 + w2 * 0.30 + w3 * 0.15); d[o + 2] = 255 * (w2 * 0.6 + w3 * 0.4); }
  const t = new THREE.Data3DTexture(d, N, N, N); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export class VolumetricClouds {
  constructor(renderer, sky, [w, h, steps, strips]) {
    this.r = renderer; this.steps = steps; this.strips = strips; this.w = w; this.h = h; this.row = 0; this.live = true; this.key = new THREE.Vector4(9, 9, 9, 9); this.now = new THREE.Vector4();
    const rt = (a, b) => new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }); this.rts = [rt(w, h), rt(w, h), rt(w, h)]; this.small = rt(256, 96);
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: withGlobals({ tN: { value: noise() }, uT: { value: 0 }, uSteps: { value: steps } }), vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: atmosphereGLSL + src });
    this.noise = this.mat.uniforms.tN.value; this.quad = new FullScreenQuad(this.mat); this.u = sky.material.uniforms;
  }
  draw(rt, y0, y1, steps) { const r = this.r, was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; this.mat.uniforms.uSteps.value = steps; rt.scissorTest = true; rt.scissor.set(0, y0, rt.width, y1 - y0); r.setRenderTarget(rt); this.quad.render(r); r.setRenderTarget(was); r.autoClear = auto; }
  // for the image-based light, baked while loading
  forLight() { this.draw(this.small, 0, 96, 20); this.show(this.small, this.small, 0); }
  show(a, b, k) { this.u.tCloudA.value = a.texture; this.u.tCloudB.value = b.texture; this.u.uCloudMix.value = k; }
  // the whole sky at once: at the start, and after a jump to another place
  fill() { this.mat.uniforms.uT.value = G.uTime.value; for (const t of this.rts.slice(0, 2)) this.draw(t, 0, this.h, this.steps); this.row = 0; this.show(this.rts[0], this.rts[1], 0); this.key.set(...G.uSunDir.value, G.uGold.value); }
  update(snap) {
    const k = this.now.set(...G.uSunDir.value, G.uGold.value); if (snap && k.clone().sub(this.key).length() > 0.12) return this.fill(); if (!this.live) return;
    if (!this.row) { this.mat.uniforms.uT.value = G.uTime.value; this.key.copy(k); }
    const [a, b, c] = this.rts, H = this.h, n = this.strips; this.draw(c, Math.floor((H * this.row) / n), Math.floor((H * (this.row + 1)) / n), this.steps);
    if (++this.row >= n) { this.rts = [b, c, a]; this.row = 0; this.show(b, c, 0); } else this.show(a, b, this.row / n);
  }
}
