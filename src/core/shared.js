// Global uniforms, and the hook that threads them through every Three.js material.
import * as THREE from 'three';
import atmosphere from '../shaders/atmosphere.glsl?raw';

const noiseTexture = () => {
  const N = 256, r = new Uint8Array(N * N), d = new Uint8Array(N * N * 4); let s = 90210;
  for (let i = 0; i < r.length; i++) { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); r[i] = (t ^ (t >>> 14)) >>> 24; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; d[o] = r[y * N + x]; d[o + 1] = r[((y + 239) % N) * N + ((x + 37) % N)]; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
function flatTexture(...c) { const t = new THREE.DataTexture(new Uint16Array(c.map((x) => THREE.DataUtils.toHalfFloat(x))), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
export const G = {
  uEye: { value: new THREE.Vector3() }, // where the visitor is; also used while drawing shadows and reflections
  uNoise: { value: noiseTexture() },
  uTime: { value: 0 },
  uHaze: { value: 0.0009 }, // uniform aerial haze, per metre
  uMist: { value: 0.006 }, // valley mist density at ground level
  uGold: { value: 1 }, // 1 = sunrise palette, 0 = clear morning
  uIn: { value: 0 }, // 1 = inside the sanctum
  uSunDir: { value: new THREE.Vector3(0.7, 0.25, -0.5).normalize() },
  uSunCol: { value: new THREE.Color(1, 0.8, 0.6) },
  uWind: { value: 1 },
  uWet: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -1e4, 0, 0)) }, // open water, for the damp stone around it
  uSky: { value: flatTexture(0.4, 0.45, 0.5, 1) }, // the scattering table of effects/PhysicalSky.js
  uGI: { value: flatTexture(0, 0, 0, 1) }, // rgb: light sent back by the land. a: share of the sky in view
  uLand: { value: flatTexture(0, 0, 0, 1) }, // r: height of the land. g: where mist gathers
  uSerp: { value: 0 }, // visibility of the Adisesha ridge line in chapter 3
};
export let atmosphereGLSL = atmosphere;

THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vAir;\n' + atmosphere + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = applyAtmosphere(gl_FragColor.rgb, vAir, cameraPosition);\n#endif';

// Every repeated item grows in and shrinks away by its own distance, so nothing ever appears all at once.
// aR.x: it takes over from a finer version beyond this distance. aR.y: it is gone beyond this distance. 0 = not used.
THREE.ShaderChunk.batching_pars_vertex += '\n#ifdef USE_INSTANCING\n attribute vec2 aR; uniform vec3 uEye;\n#endif';
THREE.ShaderChunk.project_vertex = `#ifdef USE_INSTANCING
 { float dE = distance((modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz, uEye);
   if (aR.y > 0.0) transformed *= 1.0 - smoothstep(aR.y * 0.80, aR.y, dE);
   if (aR.x > 0.0) transformed *= smoothstep(aR.x * 0.64, aR.x * 0.80, dE); }
#endif\n` + THREE.ShaderChunk.project_vertex;
// one value for the whole mesh: an instanced attribute that never advances
export function reachOf(geo, near = 0, far = 0) {
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (k !== 'aR') g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); geo.boundingSphere ?? geo.computeBoundingSphere(); g.boundingSphere = geo.boundingSphere;
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array([near, far]), 2, false, 1048576)); return g;
}

// Clouds dim the sun as their shadows pass.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
#if defined( USE_FOG ) && !defined( LITE )
 directLight.color *= cloudShade( cameraPosition + vAir );
#endif`);
// Global illumination from the land around: less sky where hills stand close, and their own colour coming back.
THREE.ShaderChunk.lights_fragment_end += `
#if defined( USE_FOG ) && !defined( LITE )
 { vec4 land = landLight( cameraPosition + vAir ); reflectedLight.indirectDiffuse *= mix( 1.0, land.a, 0.75 ); reflectedLight.indirectDiffuse += land.rgb * BRDF_Lambert( material.diffuseColor ); }
#endif`;
// Lamps out of reach contribute nothing, so skip their shading entirely.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');

// Light mode draws straight to the screen, so haze has to be mixed in before tone mapping.
export function useLite() {
  atmosphereGLSL = '\n#define LITE\n' + atmosphere; const C = THREE.ShaderChunk;
  C.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vAir;\n' + atmosphereGLSL + '\n#endif';
  C.tonemapping_fragment = C.fog_fragment + '\n' + C.tonemapping_fragment; C.fog_fragment = '';
}
// The same material with simple shading; every custom shader edit is carried over.
const cheap = new Map();
export function liteMaterial(m) {
  if (!m.isMeshStandardMaterial) return m; if (cheap.has(m)) return cheap.get(m);
  const stone = m.name === 'dStone', metal = m.metalness > 0.4 && /gold|brass|bronze|silver/i.test(m.name + (m.color.r > 0.6 && !m.map ? 'gold' : '')), l = stone ? new THREE.MeshPhongMaterial({ shininess: 26, specular: new THREE.Color(0.30, 0.25, 0.2) }) : metal ? new THREE.MeshPhongMaterial({ shininess: 34, specular: new THREE.Color(0.55, 0.38, 0.17) }) : new THREE.MeshLambertMaterial();
  for (const k of ['map', 'vertexColors', 'alphaTest', 'side', 'transparent', 'opacity', 'emissiveIntensity', 'polygonOffset', 'polygonOffsetFactor', 'depthWrite']) l[k] = m[k]; l.color.copy(m.color); if (stone) l.color.multiplyScalar(1.9); l.emissive.copy(m.emissive); l.name = m.name; l.userData = m.userData;
  if (Object.hasOwn(m, 'onBeforeCompile')) { l.onBeforeCompile = m.onBeforeCompile; l.customProgramCacheKey = () => 'lite' + m.customProgramCacheKey(); }
  cheap.set(m, l); return l;
}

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
