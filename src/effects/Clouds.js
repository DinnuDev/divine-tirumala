// Sky dome. The clouds in it are volumetric (see VolumetricClouds.js), under a veil of high cirrus. Light mode paints flat ones.
import * as THREE from 'three';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export function buildSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: withGlobals({ uCloud: { value: 1 }, tCloudA: { value: null }, tCloudB: { value: null }, uCloudMix: { value: 0 } }),
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uCloud, uCloudMix; uniform sampler2D tCloudA, tCloudB; ${atmosphereGLSL}
      #ifdef LITE
      #define OCT 3
      #else
      #define OCT 6
      #endif
      float cl(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<OCT;i++){ s+=a*vnoise(vec3(p,float(i)*3.1+uTime*0.006)); p=mat2(1.6,1.2,-1.2,1.6)*p+7.0; a*=0.5;} return s; }
      // four taps between texels: hides the march's grain where the panorama is magnified
      vec4 soft(sampler2D t, vec2 u){ vec2 e = vec2(1.3, 1.2) / vec2(textureSize(t, 0)); return (textureLod(t, u + e, 0.0) + textureLod(t, u - e, 0.0) + textureLod(t, u + vec2(e.x, -e.y), 0.0) + textureLod(t, u + vec2(-e.x, e.y), 0.0)) * 0.25; }
      void main(){
        vec3 d = normalize(vD); vec3 c = skyBase(d);
        float mu = max(dot(d, uSunDir), 0.0);
#ifdef LITE
        if (d.y > 0.005) {
          vec2 p = d.xz / (d.y + 0.10) * 0.85 + vec2(uTime * 0.004, 0.0); float dens = smoothstep(0.47, 0.76, cl(p * vec2(1.0, 1.7)));
          vec3 warm = mix(vec3(1.0, 0.97, 0.93), vec3(1.05, 0.72, 0.48), uGold), cool = mix(vec3(0.52, 0.58, 0.68), vec3(0.45, 0.36, 0.40), uGold);
          vec3 cc = mix(cool, warm, 0.72) + vec3(1.0, 0.6, 0.3) * pow(mu, 8.0) * 0.55 * (1.0 - dens * 0.6); c = mix(c, cc, dens * smoothstep(0.0, 0.17, d.y) * 0.82 * uCloud);
        }
        c += vec3(1.0, 0.82, 0.58) * smoothstep(0.99955, 0.99985, dot(d, uSunDir)) * 14.0;
#else
        vec3 disc = vec3(1.0, 0.82, 0.58) * smoothstep(0.99955, 0.99985, dot(d, uSunDir)) * 14.0;
        if (d.y > 0.0) {
          vec2 p = d.xz / (d.y + 0.10) * 0.85 + vec2(uTime * 0.004, 0.0); vec3 warm = mix(vec3(1.0, 0.97, 0.93), vec3(1.05, 0.72, 0.48), uGold);
          c = mix(c, warm, smoothstep(0.5, 0.85, cl(p * vec2(0.35, 2.2) + 20.0)) * 0.22 * smoothstep(0.08, 0.4, d.y)); c += disc;
          float az = atan(d.z, d.x) / 6.2831853; vec2 uv = vec2(az, sqrt(asin(min(d.y, 1.0)) / 1.5707963));
          vec4 k = mix(soft(tCloudA, uv), soft(tCloudB, uv), uCloudMix) * uCloud * smoothstep(0.0, 0.05, d.y); c = c * (1.0 - k.a) + k.rgb;
        } else c += disc;
#endif
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); m.frustumCulled = false; m.renderOrder = 2; m.name = 'sky'; return m;
}
