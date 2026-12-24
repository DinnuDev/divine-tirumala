// Visible shafts where daylight or lamplight enters a dark room: thin additive slabs with drifting dust.
import * as THREE from 'three';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export function shaft(from, to, w0, w1, color = 0xffb060, strength = 0.12) {
  const g = new THREE.CylinderGeometry(w0, w1, 1, 24, 1, true), a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: withGlobals({ uC: { value: new THREE.Color(color) }, uS: { value: strength } }),
    vertexShader: 'varying vec3 vN, vV, vW; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vY = position.y + 0.5; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vV, vW; varying float vY; uniform vec3 uC; uniform float uS; ${atmosphereGLSL} void main(){ float e = pow(abs(dot(normalize(vN), vV)), 2.2); float n = vnoise(vW * 1.6 + vec3(0.0, -uTime * 0.05, uTime * 0.03)); gl_FragColor = vec4(uC * uS * e * (0.45 + 0.8 * n) * smoothstep(0.0, 0.35, vY) * smoothstep(1.0, 0.9, vY), 1.0); }`,
  }));
  const d = a.clone().sub(b), L = d.length(); m.scale.set(1, L, 1); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.renderOrder = 6; return m;
}
