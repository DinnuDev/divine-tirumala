import * as THREE from 'three';
import { rng } from '../core/noise.js';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export function buildBirds(q) {
  // a small kite-like silhouette: body plus two two-segment wings
  const v = [0, 0, -0.45, 0.09, 0, 0, 0, 0, 0.5, 0, 0, -0.45, 0, 0, 0.5, -0.09, 0, 0], W = (s) => [0.05 * s, 0, -0.22, 0.62 * s, 0, -0.1, 0.05 * s, 0, 0.2, 0.62 * s, 0, -0.1, 0.55 * s, 0, 0.16, 0.05 * s, 0, 0.2, 0.62 * s, 0, -0.1, 1.25 * s, 0, 0.12, 0.55 * s, 0, 0.16];
  v.push(...W(1), ...W(-1), 0, 0, 0.4, 0.13, 0, 0.78, -0.13, 0, 0.78);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const R = rng(31), n = Math.round(46 * (0.5 + q.particles / 2)), a = [], b = [];
  const flocks = [[0, 86, 620, 130, 10], [-190, 150, 330, 150, 12], [-210, 175, 60, 120, 10], [30, 168, -330, 110, 8], [10, 160, -540, 85, 8]];
  for (let i = 0; i < n; i++) { const f = flocks[i % flocks.length]; a.push(f[0], f[1] + R() * 18, f[2], f[3] * (0.7 + R() * 0.5)); b.push(R() * 0.9 + (i % 5), 0.8 + R() * 0.5, R() * 6, i % 2 ? 1 : -1); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: withGlobals(),
    vertexShader: `attribute vec4 aA, aB; uniform float uTime; varying vec3 vAir;
      void main(){ float dir = aB.w, a = dir * uTime * 7.0 * aB.y / aA.w + aB.x * 1.2; vec3 c = aA.xyz + vec3(cos(a) * aA.w, sin(uTime * 0.21 + aB.z) * 5.0, sin(a) * aA.w * 0.7);
      vec3 f = normalize(vec3(-sin(a) * dir, 0.0, cos(a) * 0.7 * dir)); vec3 r = vec3(-f.z, 0.0, f.x);
      float fl = sin(uTime * 7.0 * aB.y + aB.z) * smoothstep(-0.35, 0.5, sin(uTime * 0.6 + aB.z * 2.0));
      vec3 p = position; float w = abs(p.x); p.y = fl * w * 0.55 - fl * smoothstep(0.6, 1.25, w) * 0.4 + w * 0.12;
      vec3 q = c + (r * p.x + vec3(0.0, 1.0, 0.0) * p.y - f * p.z) * 1.35; vec4 mv = viewMatrix * vec4(q, 1.0); vAir = transpose(mat3(viewMatrix)) * mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vAir; ${atmosphereGLSL}
 void main(){ gl_FragColor = vec4(applyAtmosphere(vec3(0.03, 0.026, 0.024), vAir, cameraPosition), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = 'birds'; return m;
}
