// Global uniforms, and the hook that threads them through every Three.js material.
import * as THREE from 'three';
import atmosphere from '../shaders/atmosphere.glsl?raw';

const noiseTexture = () => {
  const N = 256, r = new Uint8Array(N * N), d = new Uint8Array(N * N * 4); let s = 90210;
  for (let i = 0; i < r.length; i++) { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); r[i] = (t ^ (t >>> 14)) >>> 24; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; d[o] = r[y * N + x]; d[o + 1] = r[((y + 239) % N) * N + ((x + 37) % N)]; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
export const G = {
  uNoise: { value: noiseTexture() },
  uTime: { value: 0 },
  uHaze: { value: 0.0009 }, // uniform aerial haze, per metre
  uMist: { value: 0.006 }, // valley mist density at ground level
  uGold: { value: 1 }, // 1 = sunrise palette, 0 = clear morning
  uIn: { value: 0 }, // 1 = inside the sanctum
  uSunDir: { value: new THREE.Vector3(0.7, 0.25, -0.5).normalize() },
  uSunCol: { value: new THREE.Color(1, 0.8, 0.6) },
  uWind: { value: 1 },
  uSerp: { value: 0 }, // visibility of the Adisesha ridge line in chapter 3
};
export const atmosphereGLSL = atmosphere;

THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vAir;\n' + atmosphere + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = applyAtmosphere(gl_FragColor.rgb, vAir, cameraPosition);\n#endif';

// Lamps out of reach contribute nothing, so skip their shading entirely.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');

export const bindGlobals = (s) => { for (const k in G) s.uniforms[k] = G[k]; };
THREE.Material.prototype.onBeforeCompile = function (s) { bindGlobals(s); };

// Compose extra shader edits on top of the global hook. `key` keeps program caching correct.
export function patch(mat, key, fn) {
  mat.onBeforeCompile = (s, r) => { bindGlobals(s); fn(s, r); };
  mat.customProgramCacheKey = () => key;
  return mat;
}
// Custom ShaderMaterials share the same uniforms by reference.
export const withGlobals = (u = {}) => Object.assign({}, G, u);
