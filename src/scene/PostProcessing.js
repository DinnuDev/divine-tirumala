// Scene pass with depth -> ambient occlusion + light shafts -> bloom -> grade -> output.
// Three r188 no longer ships SSAO/GTAO passes for WebGLRenderer, so the occlusion here is our own.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import shafts from '../shaders/divineLight.glsl?raw';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
class ScenePass extends Pass {
  constructor(scene, camera, q) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = true; this.ao = !!q.ao;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.aoRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.aoMat = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: { tDepth: { value: this.rt.depthTexture }, uInv: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uRad: { value: 0.9 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uInv, uProj; uniform vec2 uRes; uniform float uRad;
        vec3 P(vec2 u){ vec4 p = uInv * vec4(vec3(u, texture2D(tDepth, u).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
        void main(){ float z = texture2D(tDepth, vUv).x; if (z > 0.99999) { gl_FragColor = vec4(1.0); return; } vec3 p = P(vUv); vec2 e = 1.0 / uRes;
          vec3 r = P(vUv + vec2(e.x, 0.0)) - p, l = p - P(vUv - vec2(e.x, 0.0)), u = P(vUv + vec2(0.0, e.y)) - p, d = p - P(vUv - vec2(0.0, e.y));
          vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
          float dist = -p.z, R = uRad * clamp(dist / 14.0, 0.35, 5.0), sr = R * uProj[1][1] / dist * 0.5, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), occ = 0.0;
          for (int s = 0; s < 4; s++) { float a = (float(s) + j) * 0.7854 * 2.0; vec2 dv = vec2(cos(a) * uRes.y / uRes.x, sin(a)) * sr; float h = 0.0; for (int k = 1; k <= 3; k++) { vec3 q = P(vUv + dv * (float(k) - 0.5 + j * 0.5) / 3.0) - p; float L = length(q); h = max(h, (dot(q, n) / max(L, 1e-4) - 0.09) * smoothstep(R * 1.4, R * 0.3, L)); } occ += h; }
          float o = 1.0 - clamp(occ / 4.0 * 1.45, 0.0, 0.85); gl_FragColor = vec4(mix(o, 1.0, smoothstep(140.0, 420.0, dist)), 0.0, 0.0, 1.0); }` });
    this.cmp = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: { tC: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tAO: { value: this.aoRT.texture }, uAO: { value: 1 }, uRes: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector2() }, uRay: { value: 0 }, uNF: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tDepth, tAO; uniform float uAO, uRay; uniform vec2 uRes, uSun, uNF; ${shafts}
        float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
        void main(){ vec3 c = texture2D(tC, vUv).rgb; c = min(c, vec3(40.0)); if (uAO > 0.0) { float z = lin(texture2D(tDepth, vUv).x), s = 0.0, w = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 u = vUv + vec2(x, y) * 1.5 / uRes; float k = exp(-abs(lin(texture2D(tDepth, u).x) - z) / (0.02 * z + 0.02)); s += texture2D(tAO, u).x * k; w += k; } float a = s / max(w, 1e-3); c *= mix(vec3(1.0), mix(vec3(a), vec3(1.0, 0.93, 0.88), a * a) , uAO); }
          float jj = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); c += lightShafts(tC, tDepth, vUv, uSun, uRay, jj); gl_FragColor = vec4(c, 1.0); }` });
    this.quad = new FullScreenQuad();
  }
  setSize(w, h) { this.rt.setSize(w, h); this.aoRT.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.aoMat.uniforms.uRes.value.set(Math.ceil(w / 2), Math.ceil(h / 2)); this.cmp.uniforms.uRes.value.set(Math.ceil(w / 2), Math.ceil(h / 2)); }
  render(r, write) {
    const c = this.camera; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c);
    if (this.ao) { this.aoMat.uniforms.uInv.value.copy(c.projectionMatrixInverse); this.aoMat.uniforms.uProj.value.copy(c.projectionMatrix); this.quad.material = this.aoMat; r.setRenderTarget(this.aoRT); this.quad.render(r); }
    const u = this.cmp.uniforms; u.uAO.value = this.ao ? 1 : 0; u.uNF.value.set(c.near, c.far); this.quad.material = this.cmp; r.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(r);
  }
  dispose() { this.rt.dispose(); this.aoRT.dispose(); this.aoMat.dispose(); this.cmp.dispose(); this.quad.dispose(); }
}
const Grade = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uWarm: { value: 0.5 }, uFade: { value: 0 }, uVeil: { value: new THREE.Vector3(0.02, 0.017, 0.014) }, uAsp: { value: 1.7 } },
  vertexShader: VS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT, uWarm, uFade, uAsp; uniform vec3 uVeil;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.09); c *= mix(vec3(0.95, 0.985, 1.04), vec3(1.035, 1.0, 0.955), smoothstep(0.02, 0.7, l) * (0.4 + uWarm)); 
      vec2 p = (vUv - 0.5) * vec2(min(uAsp, 1.8) / 1.5, 1.0); c *= 1.0 - 0.42 * smoothstep(0.28, 0.95, length(p));
      c = mix(c, uVeil, uFade); c += (fract(sin(dot(vUv * 913.0 + fract(uT), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.011 * (0.4 + sqrt(max(l, 0.0))); gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
};
export class PostProcessing {
  constructor(renderer, scene, camera, q) {
    this.renderer = renderer; this.camera = camera; this.q = q; this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.scenePass = new ScenePass(scene, camera, q); this.composer.addPass(this.scenePass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.0); this.bloom.enabled = q.bloom; this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade); this.composer.addPass(new OutputPass()); if (!q.msaa) this.composer.addPass(new FXAAPass()); this.rays = q.rays; this.v = new THREE.Vector3();
  }
  setSize(w, h, dpr) { this.composer.setPixelRatio(dpr); this.composer.setSize(w, h); this.grade.uniforms.uAsp.value = w / h; }
  render(dt, sunDir, rayAmt) {
    const c = this.camera, v = this.v.copy(sunDir).multiplyScalar(900).add(c.position).project(c), f = c.getWorldDirection((this.d ??= new THREE.Vector3())).dot(sunDir), u = this.scenePass.cmp.uniforms;
    u.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.uRay.value = this.rays && f > 0 ? rayAmt * THREE.MathUtils.smoothstep(f, 0.35, 0.8) : 0; this.grade.uniforms.uT.value += dt; this.composer.render(dt);
  }
  dispose() { this.scenePass.dispose(); this.composer.dispose(); }
}
