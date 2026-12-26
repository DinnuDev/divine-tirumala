// Scene pass with depth -> ambient occlusion + volumetric light, both at half size -> bloom -> grade -> output.
// Three r188 no longer ships SSAO/GTAO passes for WebGLRenderer, so the occlusion here is our own.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';
import { GradeShader } from './ColorGrade.js';
import shafts from '../shaders/divineLight.glsl?raw';
import volume from '../shaders/volumetricLight.glsl?raw';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
class ScenePass extends Pass {
  constructor(scene, camera, q, noise3d) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = true; this.ao = !!q.ao;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.aoRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.aoMat = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: { tC: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, uInv: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uRad: { value: 0.9 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tDepth; uniform mat4 uInv, uProj; uniform vec2 uRes; uniform float uRad;
        vec3 P(vec2 u){ vec4 p = uInv * vec4(vec3(u, texture2D(tDepth, u).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
        void main(){ float z = texture2D(tDepth, vUv).x; if (z > 0.99999) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; } vec3 p = P(vUv); vec2 e = 1.0 / uRes;
          vec3 r = P(vUv + vec2(e.x, 0.0)) - p, l = p - P(vUv - vec2(e.x, 0.0)), u = P(vUv + vec2(0.0, e.y)) - p, d = p - P(vUv - vec2(0.0, e.y));
          vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
          float dist = -p.z, R = uRad * clamp(dist / 14.0, 0.35, 5.0), sr = R * uProj[1][1] / dist * 0.5, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), occ = 0.0;
          for (int s = 0; s < 4; s++) { float a = (float(s) + j) * 0.7854 * 2.0; vec2 dv = vec2(cos(a) * uRes.y / uRes.x, sin(a)) * sr; float h = 0.0; for (int k = 1; k <= 3; k++) { vec3 q = P(vUv + dv * (float(k) - 0.5 + j * 0.5) / 3.0) - p; float L = length(q); h = max(h, (dot(q, n) / max(L, 1e-4) - 0.09) * smoothstep(R * 1.4, R * 0.3, L)); } occ += h; }
          float o = 1.0 - clamp(occ / 4.0 * 1.45, 0.0, 0.85); // One bounce of light between surfaces in view: gather what the lit neighbours send this way.
          vec3 gi = vec3(0.0); float RG = R * 3.6, sg = min(RG * uProj[1][1] / dist * 0.5, 0.32); for (int i = 0; i < 10; i++) { float t = (float(i) + j) / 10.0, a = float(i) * 2.399963 + j * 6.2831; vec2 u2 = vUv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * sg * sqrt(t); if (u2.x < 0.0 || u2.x > 1.0 || u2.y < 0.0 || u2.y > 1.0) continue; float zz = texture2D(tDepth, u2).x; if (zz > 0.99999) continue; vec3 q = P(u2) - p; float L = length(q); gi += min(textureLod(tC, u2, 0.0).rgb, vec3(3.0)) * max(dot(q, n) / max(L, 1e-3) - 0.05, 0.0) * smoothstep(RG * 1.2, RG * 0.2, L); }
          float far = smoothstep(140.0, 420.0, dist); gl_FragColor = vec4(gi * 0.115 * (1.0 - far), mix(o, 1.0, far)); }` });
    this.steps = q.rays; this.fog = q.fog ?? 0; this.gi = !!q.ao; this.rayRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.rayMat = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: withGlobals({ tC: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tShadow: { value: null }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, uShadow: { value: new THREE.Matrix4() }, uSun: { value: new THREE.Vector2() }, uRay: { value: 0 }, uHas: { value: 0 }, uSteps: { value: q.rays }, uFogSteps: { value: 0 }, tN: { value: noise3d } }), fragmentShader: atmosphereGLSL + shafts + volume });
    this.cmp = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: { tC: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tAO: { value: this.aoRT.texture }, tRay: { value: this.rayRT.texture }, uAO: { value: 1 }, uRays: { value: 1 }, uRes: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tDepth, tAO, tRay; uniform float uAO, uRays; uniform vec2 uRes, uNF;
        float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
        void main(){ vec3 c = texture2D(tC, vUv).rgb; c = min(c, vec3(40.0));
          if (uAO + uRays > 0.0) { float z = lin(texture2D(tDepth, vUv).x), w = 0.0; vec4 r = vec4(0.0), g = vec4(0.0); // blur both, but never across an edge in depth
            for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 u = vUv + vec2(x, y) * 1.5 / uRes; float k = exp(-abs(lin(texture2D(tDepth, u).x) - z) / (0.02 * z + 0.02)); if (uAO > 0.0) g += texture2D(tAO, u) * k; w += k; if (uRays > 0.0) r += texture2D(tRay, u) * k; }
            w = max(w, 1e-3); g /= w; r /= w;
            if (uAO > 0.0) { float a = g.a, mx = max(max(c.r, c.g), max(c.b, 1e-4)); vec3 own = c / mx * mix(0.25, 0.75, smoothstep(0.0, 0.6, mx)); c = c * mix(vec3(a), vec3(1.0, 0.93, 0.88), a * a) + g.rgb * own; } // occlusion, then the bounced light in the surface's own colour
            if (uRays > 0.0) c = c * r.a + r.rgb; }
          gl_FragColor = vec4(c, 1.0); }` });
    this.quad = new FullScreenQuad();
  }
  setSize(w, h) { this.rt.setSize(w, h); this.rayRT.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.aoRT.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.aoMat.uniforms.uRes.value.set(Math.ceil(w / 2), Math.ceil(h / 2)); this.cmp.uniforms.uRes.value.set(Math.ceil(w / 2), Math.ceil(h / 2)); }
  render(r, write) {
    const c = this.camera; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c);
    if (this.ao) { this.aoMat.uniforms.uInv.value.copy(c.projectionMatrixInverse); this.aoMat.uniforms.uProj.value.copy(c.projectionMatrix); this.quad.material = this.aoMat; r.setRenderTarget(this.aoRT); this.quad.render(r); }
    const on = (this.steps > 0 || this.fog > 0) && this.sun; if (on) { const v = this.rayMat.uniforms, m = this.sun.shadow.map; v.uInv.value.copy(c.projectionMatrixInverse); v.uCam.value.copy(c.matrixWorld); v.uShadow.value.copy(this.sun.shadow.matrix); v.tShadow.value = m?.depthTexture ?? null; v.uHas.value = m ? 1 : 0; v.uSteps.value = this.steps; v.uFogSteps.value = this.fog; this.quad.material = this.rayMat; r.setRenderTarget(this.rayRT); this.quad.render(r); }
    const u = this.cmp.uniforms; u.uRays.value = on ? 1 : 0; u.uAO.value = this.ao ? 1 : 0; u.uNF.value.set(c.near, c.far); this.quad.material = this.cmp; r.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(r);
  }
  dispose() { this.rt.dispose(); this.aoRT.dispose(); this.rayRT.dispose(); this.rayMat.dispose(); this.aoMat.dispose(); this.cmp.dispose(); this.quad.dispose(); }
}
export class PostProcessing {
  constructor(renderer, scene, camera, q, sun, noise3d) {
    this.renderer = renderer; this.camera = camera; this.q = q; this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.scenePass = new ScenePass(scene, camera, q, noise3d); this.scenePass.sun = sun; this.composer.addPass(this.scenePass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.0); this.bloom.enabled = q.bloom; this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader); this.composer.addPass(this.grade); this.composer.addPass(new OutputPass()); if (!q.msaa) this.composer.addPass(new FXAAPass()); this.v = new THREE.Vector3();
  }
  get rays() { return this.scenePass.steps; }
  set rays(n) { this.scenePass.steps = n; }
  setSize(w, h, dpr) { this.composer.setPixelRatio(dpr); this.composer.setSize(w, h); this.grade.uniforms.uAsp.value = w / h; }
  render(dt, sunDir, rayAmt) {
    const c = this.camera, v = this.v.copy(sunDir).multiplyScalar(900).add(c.position).project(c), f = c.getWorldDirection((this.d ??= new THREE.Vector3())).dot(sunDir), u = this.scenePass.rayMat.uniforms;
    u.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.uRay.value = f > 0 ? rayAmt * THREE.MathUtils.smoothstep(f, 0.35, 0.8) : 0; this.grade.uniforms.uT.value += dt; this.composer.render(dt);
  }
  dispose() { this.scenePass.dispose(); this.composer.dispose(); }
}
