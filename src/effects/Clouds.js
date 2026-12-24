// Sky dome with layered procedural clouds, lit from the sun's side.
import * as THREE from 'three';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export function buildSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: withGlobals({ uCloud: { value: 1 } }),
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uCloud; ${atmosphereGLSL}
      #ifdef LITE
      #define OCT 3
      #else
      #define OCT 6
      #endif
      float cl(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<OCT;i++){ s+=a*vnoise(vec3(p,float(i)*3.1+uTime*0.006)); p=mat2(1.6,1.2,-1.2,1.6)*p+7.0; a*=0.5;} return s; }
      void main(){
        vec3 d = normalize(vD); vec3 c = skyBase(d);
        float mu = max(dot(d, uSunDir), 0.0);
        if (d.y > 0.005) {
          vec2 p = d.xz / (d.y + 0.10) * 0.85 + vec2(uTime * 0.004, 0.0);
          float n = cl(p * vec2(1.0, 1.7)); float dens = smoothstep(0.47, 0.76, n);
          
          #ifdef LITE
          float lit = 0.72;
          #else
          float n2 = cl(p * vec2(1.0, 1.7) + uSunDir.xz * 0.16); float lit = clamp(0.55 + (n - n2) * 4.0, 0.0, 1.0);
          #endif

          vec3 warm = mix(vec3(1.0, 0.97, 0.93), vec3(1.05, 0.72, 0.48), uGold), cool = mix(vec3(0.52, 0.58, 0.68), vec3(0.45, 0.36, 0.40), uGold);
          vec3 cc = mix(cool, warm, lit) + vec3(1.0, 0.6, 0.3) * pow(mu, 8.0) * 0.55 * (1.0 - dens * 0.6);
          c = mix(c, cc, dens * smoothstep(0.0, 0.17, d.y) * 0.82 * uCloud);
          
          #ifndef LITE
          float ci = cl(p * vec2(0.35, 2.6) + 20.0); c = mix(c, warm * 1.02, smoothstep(0.5, 0.8, ci) * 0.28 * smoothstep(0.1, 0.4, d.y));
          #endif

        }
        c += vec3(1.0, 0.82, 0.58) * smoothstep(0.99955, 0.99985, dot(d, uSunDir)) * 14.0;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); m.frustumCulled = false; m.renderOrder = 2; m.name = 'sky'; return m;
}
