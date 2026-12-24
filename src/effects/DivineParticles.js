// Pollen and dust in sunlight, incense smoke, and waterfall spray. All restrained and all soft.
import * as THREE from 'three';
import { rng } from '../core/noise.js';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export function buildDust(q) { // a box of motes that wraps around the camera
  const n = Math.round(900 * q.particles), R = rng(5), p = new Float32Array(n * 3), g = new THREE.BufferGeometry();
  for (let i = 0; i < n * 3; i++) p[i] = R();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: withGlobals({ uAmt: { value: 0.5 }, uPx: { value: 1 } }),
    vertexShader: `uniform float uTime, uPx, uIn; varying float vA; void main(){ vec3 b = mix(vec3(26.0, 12.0, 26.0), vec3(8.0, 5.0, 8.0), uIn);
      vec3 q = position * b + vec3(sin(uTime * 0.11 + position.y * 20.0) * 0.6, uTime * 0.05 * (0.4 + position.x), cos(uTime * 0.09 + position.x * 20.0) * 0.6);
      q = mod(q - cameraPosition, b) - b * 0.5; vec4 mv = viewMatrix * vec4(q + cameraPosition, 1.0); float d = -mv.z;
      vA = smoothstep(0.4, 1.6, d) * smoothstep(b.x * 0.5, b.x * 0.2, length(q)) * (0.55 + 0.45 * sin(uTime * 0.9 + position.z * 60.0));
      gl_PointSize = clamp(uPx * (0.6 + position.x) * 9.0 / d, 1.0, 7.0 * uPx); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform float uAmt; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.76, 0.42) * smoothstep(0.5, 0.0, r) * vA * uAmt, 1.0); }',
  });
  const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = 9; return m;
}
// sources: {x,y,z,h,w,n,spray}
export function buildSmoke(sources) {
  const o = [], d = [], R = rng(9);
  for (const s of sources) for (let i = 0; i < s.n; i++) { o.push(s.x + (R() - 0.5) * (s.sx ?? 0), s.y, s.z + (R() - 0.5) * (s.sz ?? 0)); d.push(i / s.n + R() * 0.04, s.h, s.w, s.spray ? 1 : 0); }
  const pg = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = pg.index; g.attributes.position = pg.attributes.position;
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(o), 3)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(d), 4)); g.instanceCount = d.length / 4;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: withGlobals(),
    vertexShader: `attribute vec3 aO; attribute vec4 aD; uniform float uTime; varying vec2 vP; varying vec3 vI, vAir; varying float vSp;
      void main(){ float sp = aD.w; float t = fract(uTime * mix(0.055, 0.16, sp) + aD.x); vI = vec3(t, aD.x, 0.0); vSp = sp; vP = position.xy; vec3 c = aO; c.y += t * aD.y;
      c.x += sin(t * 5.0 + uTime * 0.4 + aD.x * 4.0) * t * aD.z * 0.55; c.z += cos(t * 4.1 + uTime * 0.33) * t * aD.z * 0.45;
      vec4 mv = viewMatrix * vec4(c, 1.0); float a = aD.x * 9.0 + uTime * 0.2; mv.xy += mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * aD.z * (0.25 + t * 1.5); vAir = transpose(mat3(viewMatrix)) * mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vP; varying vec3 vI, vAir; varying float vSp; ${atmosphereGLSL}
      void main(){ float e = 1.0 - smoothstep(0.05, 0.5, length(vP)); float n = vnoise(vec3(vP * 5.0, vI.y * 30.0 + uTime * 0.25)) * 0.65 + vnoise(vec3(vP * 11.0, vI.y * 50.0)) * 0.35;
      float a = e * smoothstep(0.25, 0.75, n) * smoothstep(0.0, 0.15, vI.x) * (1.0 - vI.x) * mix(0.17, 0.42, vSp);
      vec3 out_ = mix(vec3(0.72, 0.70, 0.68), vec3(0.92, 0.95, 0.97), vSp); vec3 c = mix(out_, vec3(0.34, 0.235, 0.15), uIn); a *= mix(1.0, 0.55, uIn);
      if (length(vAir) > 160.0) discard; gl_FragColor = vec4(applyAtmosphere(c, vAir, cameraPosition), a * smoothstep(0.3, 1.6, length(vAir)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 7; m.name = 'smoke'; return m;
}
