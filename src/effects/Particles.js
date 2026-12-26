// Particle systems that live on the graphics card. Every particle's place is a function of time and its own seed, so
// thousands cost no work on the processor. Falling leaves and petals, water thrown up by the falls, and lamp sparks.
import * as THREE from 'three';
import { rng } from '../core/noise.js';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

const quad = (n, attrs) => { const pg = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = pg.index; g.attributes.position = pg.attributes.position; for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(attrs[k]), attrs[k].length / n)); g.instanceCount = n; return g; };
const mesh = (g, m, order, name) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.name = name; return o; };
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// A quarter turn each way as they fall, drifting with the same wind that moves the trees. They stop at the ground.
export function buildLeaves(q) {
  const n = Math.round(1500 * q.particles), R = rng(71), s = []; for (let i = 0; i < n * 4; i++) s.push(R());
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: withGlobals({ uLeaf: { value: 0 }, uPetal: { value: 0 } }),
    vertexShader: `attribute vec4 aS; uniform float uTime, uLeaf, uPetal; uniform sampler2D uLand; varying vec2 vP; varying vec3 vAir, vN, vC;
      void main(){ vP = position.xy; bool petal = aS.w > 0.72; float have = petal ? uPetal : uLeaf; vec3 b = vec3(46.0, 17.0, 46.0); float fall = 0.55 + aS.x * 0.6, t = uTime + aS.w * 90.0;
      vec3 c = aS.xyz * b + vec3(t * 0.75 + sin(t * 0.9 + aS.x * 30.0) * 1.1, -t * fall, t * 0.35 + cos(t * 0.7 + aS.z * 30.0) * 1.1); vec3 o = cameraPosition - vec3(0.0, 1.0, 0.0); c = mod(c - o, b) - b * 0.5 + o;
      float a = t * (1.6 + aS.y * 2.2), e = t * (0.9 + aS.x); mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(a), sin(a), 0.0, -sin(a), cos(a)), ry = mat3(cos(e), 0.0, -sin(e), 0.0, 1.0, 0.0, sin(e), 0.0, cos(e)); mat3 m = ry * rx;
      float size = (petal ? 0.045 : 0.085) * (0.7 + 0.6 * aS.y); vec3 v = c - cameraPosition; float d = length(v); size *= step(aS.y, have) * smoothstep(23.0, 17.0, d) * smoothstep(0.5, 1.2, d);
      vec2 u = (c.xz - vec2(-900.0, -1200.0)) / vec2(1800.0, 2200.0); size *= smoothstep(-0.6, 0.2, c.y - textureLod(uLand, u, 0.0).r);
      vec3 w = c + m * vec3(position.x * 0.62, position.y, position.x * position.x * 0.5) * size; vN = m * vec3(0.0, 0.0, 1.0); vAir = w - cameraPosition;
      vC = petal ? mix(vec3(0.85, 0.33, 0.05), vec3(0.95, 0.80, 0.58), step(0.86, aS.w)) : mix(vec3(0.30, 0.22, 0.05), vec3(0.17, 0.24, 0.045), aS.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `varying vec2 vP; varying vec3 vAir, vN, vC; uniform vec3 uSunCol; ${atmosphereGLSL}
      void main(){ vec2 p = vP * 2.0; if (abs(p.x) > (1.0 - p.y * p.y) * (0.72 - 0.2 * p.y)) discard; vec3 w = cameraPosition + vAir; float l = abs(dot(normalize(vN), uSunDir)), thru = pow(max(dot(normalize(vAir), uSunDir), 0.0), 3.0);
      vec3 c = vC * (1.0 - 0.35 * smoothstep(0.08, 0.0, abs(p.x))) * (uSunCol * cloudShade(w) * (0.35 + 0.8 * l + 1.3 * thru) + 0.45 * skyBase(vec3(0.0, 1.0, 0.0)) + landLight(w).rgb * 0.3); gl_FragColor = vec4(applyAtmosphere(c, vAir, cameraPosition), 1.0); ${TAIL} }` });
  const m = mesh(quad(n, { aS: s }), mat, 3, 'leaves'); m.userData.update = (p, inn) => { const u = mat.uniforms, on = THREE.MathUtils.smoothstep, f = on(-p.z, -480, -400) * (1 - on(-p.z, 395, 440)), high = p.y > 175 ? 0 : 1; u.uLeaf.value = (0.18 + 0.72 * on(-p.z, 60, 110)) * f * high * (1 - inn); u.uPetal.value = (0.30 * f + 0.55 * on(-p.z, 420, 450) * (1 - on(-p.z, 525, 532))) * high * (1 - inn); m.visible = u.uLeaf.value + u.uPetal.value > 0.01; }; return m;
}
// Drops thrown from where falling water lands: each follows its own arc, and the light catches it.
// sources: {x, y, z, r: spread, v: speed upwards, n}
export function buildSpray(list, q) {
  const o = [], s = [], R = rng(17); for (const e of list) { const n = Math.round(e.n * q.particles); for (let i = 0; i < n; i++) { const a = R() * 6.283, r = Math.sqrt(R()); o.push(e.x + Math.cos(a) * r * e.r, e.y, e.z + Math.sin(a) * r * (e.rz ?? e.r), e.v * (0.35 + R() * 0.75)); s.push(R() * 6.283, R(), R(), 0.016 + R() * 0.026); } }
  const n = o.length / 4, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: withGlobals(),
    vertexShader: `attribute vec4 aO, aS; uniform float uTime; varying vec2 vP; varying vec3 vAir; varying float vA;
      void main(){ float life = 2.0 * aO.w / 9.8, t = fract(uTime / life + aS.y) * life; vec3 v = vec3(cos(aS.x) * aO.w * 0.33 * aS.z, aO.w, sin(aS.x) * aO.w * 0.33 * aS.z), c = aO.xyz + v * t - vec3(0.0, 4.9 * t * t, 0.0), sp = v - vec3(0.0, 9.8 * t, 0.0);
      vec4 mv = viewMatrix * vec4(c, 1.0); vec2 dir = normalize((viewMatrix * vec4(sp, 0.0)).xy + 1e-4), side = vec2(-dir.y, dir.x); float d = -mv.z, w = max(aS.w, d * 0.0009); vA = smoothstep(75.0, 35.0, d) * smoothstep(0.4, 1.2, d) * aS.w / w;
      mv.xy += side * position.x * w + dir * position.y * w * (1.0 + length(sp) * 0.7); vP = position.xy; vAir = transpose(mat3(viewMatrix)) * mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vP; varying vec3 vAir; varying float vA; uniform vec3 uSunCol; ${atmosphereGLSL}
      void main(){ float e = smoothstep(0.5, 0.15, length(vP)); vec3 d = normalize(vAir); float g = pow(max(dot(d, uSunDir), 0.0), 6.0); vec3 c = skyBase(vec3(d.x, 0.4, d.z)) * 0.9 + uSunCol * (0.35 + 3.0 * g); gl_FragColor = vec4(applyAtmosphere(c, vAir, cameraPosition), e * vA * 0.95 * (1.0 - uIn)); ${TAIL} }` });
  return mesh(quad(n, { aO: o, aS: s }), mat, 7, 'spray');
}
// The odd spark that lifts off a wick.
export function buildSparks(fires, q) {
  const R = rng(23), o = [], s = []; for (const f of fires) for (let i = 0; i < (q.particles > 0.5 ? 3 : 2); i++) { o.push(f.p.x, f.p.y + f.size, f.p.z, f.size); s.push(R(), R(), R(), 0.13 + R() * 0.12); } const n = o.length / 4;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: withGlobals(),
    vertexShader: `attribute vec4 aO, aS; uniform float uTime; varying vec2 vP; varying float vA; void main(){ float t = fract(uTime * aS.w + aS.x), up = t * (0.45 + aS.y * 0.7); vec3 c = aO.xyz + vec3(sin(t * 9.0 + aS.x * 40.0) * 0.07 * t * 2.0, up, cos(t * 7.0 + aS.z * 40.0) * 0.07 * t * 2.0);
      vec4 mv = viewMatrix * vec4(c, 1.0); float d = -mv.z; vA = smoothstep(0.0, 0.05, t) * pow(1.0 - t, 2.0) * step(0.45, aS.z) * smoothstep(22.0, 9.0, d) * (0.6 + 0.4 * sin(uTime * 23.0 + aS.x * 90.0)); mv.xy += position.xy * max(0.011, d * 0.0022); vP = position.xy; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vP; varying float vA; void main(){ float r = length(vP); gl_FragColor = vec4(mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.75, 0.35), smoothstep(0.3, 0.0, r)) * smoothstep(0.5, 0.0, r) * vA * 4.0, 1.0); ${TAIL} }` });
  return mesh(quad(n, { aO: o, aS: s }), mat, 9, 'sparks');
}
