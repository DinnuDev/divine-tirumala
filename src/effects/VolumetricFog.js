// Drifting banks of mist in the valleys: large camera-facing sheets with eroded edges. The bulk of
// the haze is analytic (see atmosphere.glsl); these give it shape and movement.
import * as THREE from 'three';
import { rng } from '../core/noise.js';
import { natural, pathX } from '../core/layout.js';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export function buildMist(q) {
  const R = rng(77), n = Math.round(64 * q.particles) + (q.lite ? 8 : 18), off = [], dat = [];
  while (off.length / 3 < n) {
    const x = -760 + R() * 1250, z = 400 - R() * 1340; if (Math.abs(x - pathX(z)) < 70) continue;
    const y = natural(x, z); if (y > 95) continue;
    off.push(x, y + 14 + R() * 26, z); dat.push(90 + R() * 130, 22 + R() * 34, R() * 100, 0.4 + R() * 0.6);
  }
  const g = new THREE.InstancedBufferGeometry(); g.index = new THREE.PlaneGeometry(1, 1).index; g.attributes.position = new THREE.PlaneGeometry(1, 1).attributes.position;
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(off), 3)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(dat), 4));
  g.instanceCount = off.length / 3;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: withGlobals({ uAmt: { value: 0.75 } }),
    vertexShader: `attribute vec3 aO; attribute vec4 aD; varying vec2 vP; varying vec4 vD; varying vec3 vAir; uniform float uTime;
      void main(){ vP = position.xy; vD = aD; vec3 c = aO; c.x += sin(uTime * 0.02 + aD.z) * 30.0; c.z += cos(uTime * 0.016 + aD.z * 2.0) * 16.0;
      vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * aD.xy; vAir = transpose(mat3(viewMatrix)) * mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vP; varying vec4 vD; varying vec3 vAir; uniform float uAmt; ${atmosphereGLSL}
      void main(){ vec2 p = vP * vec2(vD.x / vD.y, 1.0); float t = uTime * 0.03;
      float n = vnoise(vec3(p * 2.6 + vD.z, t + vD.z)) * 0.6 + vnoise(vec3(p * 6.1 + vD.z, t * 1.7)) * 0.28 + vnoise(vec3(p * 13.0, t * 2.0 + vD.z)) * 0.12;
      float e = 1.0 - smoothstep(0.12, 0.5, length(vP)); float a = smoothstep(0.30, 0.78, n * 0.75 + e * 0.42) * e;
      float d = length(vAir); a *= vD.w * 0.62 * uAmt * smoothstep(30.0, 110.0, d) * (1.0 - uIn);
      vec3 dir = vAir / d; vec3 c = skyBase(normalize(vec3(dir.x, 0.06, dir.z))) * 1.04 + vec3(1.0, 0.7, 0.45) * pow(max(dot(dir, uSunDir), 0.0), 4.0) * 0.12;
      gl_FragColor = vec4(applyAtmosphere(c, vAir, cameraPosition), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.name = 'mist'; return m;
}
