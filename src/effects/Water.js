// Still water with planar reflections, and falling water that follows the rock.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { G, withGlobals, atmosphereGLSL } from '../core/shared.js';

const VERT = `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vAir, vW; void main(){ vR = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vAir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = (reflect) => `varying vec4 vR; varying vec3 vAir, vW; uniform sampler2D tDiffuse; uniform vec3 color, uDeep; uniform vec3 uSunCol; uniform float uRip; ${atmosphereGLSL}
  float wh(vec2 p){ return vnoiseP(vec3(p * 1.1 + uTime * 0.13, uTime * 0.35)) * 0.55 + vnoiseP(vec3(p * 2.7 - uTime * 0.17, uTime * 0.5)) * 0.3 + vnoiseP(vec3(p * 7.0, uTime * 0.9)) * 0.15; }
  void main(){ vec2 p = vW.xz; float e = 0.08, h = wh(p); vec3 n = normalize(vec3((h - wh(p + vec2(e, 0.0))) * uRip, e * 6.0, (h - wh(p + vec2(0.0, e))) * uRip));
    float d = length(vAir); vec3 v = vAir / d; float fr = 0.03 + 0.97 * pow(1.0 - max(dot(-v, mix(n, vec3(0.0, 1.0, 0.0), 0.5)), 0.0), 5.0); vec3 r = reflect(v, n); r.y = abs(r.y);
    ${reflect ? 'vec2 uv = vR.xy / vR.w + n.xz * 0.055; vec3 ref = texture2D(tDiffuse, uv).rgb;' : 'vec3 ref = mix(vec3(0.075, 0.10, 0.065), skyBase(r) * 0.72, smoothstep(0.10, 0.42, r.y));'}
    vec3 deep = uDeep * (0.7 + 0.5 * vnoise(vec3(p * 0.12, 1.0))); vec3 c = mix(deep, ref, clamp(fr * 1.12 + 0.10, 0.0, 0.96));
    c += uSunCol * pow(max(dot(r, uSunDir), 0.0), 420.0) * 1.6; gl_FragColor = vec4(applyAtmosphere(c, vAir, cameraPosition), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const noReflect = [], warming = { on: false };
export function stillWater(geo, y, q, { deep = 0x0e2a22, ripple = 1, range = 120, mirrored = true } = {}) {
  const group = new THREE.Group(), uni = { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() }, uDeep: { value: new THREE.Color(deep) }, uRip: { value: ripple } };
  const plain = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: withGlobals(uni), vertexShader: VERT, fragmentShader: FRAG(false) }));
  plain.rotation.x = -Math.PI / 2; plain.position.y = y; group.add(plain);
  let mirror = null;
  if (q.reflect && mirrored) {
    mirror = new Reflector(geo, { textureWidth: q.reflect, textureHeight: q.reflect, clipBias: 0.02, multisample: 0, shader: { name: 'TankWater', uniforms: { ...uni }, vertexShader: VERT, fragmentShader: FRAG(true) } });
    for (const k in G) mirror.material.uniforms[k] = G[k]; // Reflector clones uniforms; relink the shared ones
    mirror.rotation.x = -Math.PI / 2; mirror.position.y = y; mirror.visible = false; group.add(mirror);
    // the reflection is refreshed every other frame, without mist or spray
    const draw = mirror.onBeforeRender; let n = 0; mirror.userData.fresh = true;
    mirror.onBeforeRender = (r, s, cam) => { if (warming.on || (!mirror.userData.fresh && n++ % 2)) return; mirror.userData.fresh = false; const was = noReflect.map((o) => o.visible); noReflect.forEach((o) => (o.visible = false)); draw.call(mirror, r, s, cam); noReflect.forEach((o, i) => (o.visible = was[i])); };
  }
  const c = new THREE.Vector3(); geo.computeBoundingSphere();
  group.userData.update = (cam, allow) => { c.copy(geo.boundingSphere.center).applyMatrix4(plain.matrixWorld); const on = !!mirror && allow && c.distanceTo(cam) < range && cam.y > y; if (mirror) { if (on && !mirror.visible) mirror.userData.fresh = true; mirror.visible = on; } plain.visible = !on; };
  return group;
}

// pts: [x,y,z,width] from lip to pool. The sheet drapes along them.
export function fallingWater(pts, { speed = 1, thin = 0.5, seg = 60 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), pos = [], uv = [], ix = [], CN = 6;
  const len = curve.getLength(), t = new THREE.Vector3(), side = new THREE.Vector3(), first = pts[0], last = pts.at(-1);
  const dir = new THREE.Vector3(last[0] - first[0], 0, last[2] - first[2]); if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0); dir.normalize(); side.set(-dir.z, 0, dir.x);
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPointAt(u), f = u * (pts.length - 1), k = Math.min(Math.floor(f), pts.length - 2), w = pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (f - k);
    for (let j = 0; j <= CN; j++) { const s = j / CN - 0.5, b = 0.12 * w * (0.25 - s * s); t.copy(p).addScaledVector(side, s * w).addScaledVector(dir, b); pos.push(t.x, t.y + b * 0.3, t.z); uv.push(s * w, u * len); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < CN; j++) { const a = i * (CN + 1) + j; ix.push(a, a + CN + 1, a + 1, a + 1, a + CN + 1, a + CN + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const W = Math.max(...pts.map((p) => p[3]));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: withGlobals({ uSp: { value: speed }, uThin: { value: thin }, uLen: { value: len }, uW: { value: W }, uRise: { value: 1.1 } }),
    vertexShader: 'varying vec2 vU; varying vec3 vAir; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vAir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vU; varying vec3 vAir; uniform float uSp, uThin, uLen, uW, uRise; uniform vec3 uSunCol; ${atmosphereGLSL}
      void main(){ float k = 9.0 / uW, fall = vU.y / uLen; float y = vU.y * (1.0 - 0.35 * fall) - uTime * 5.2 * uSp;
      float a = vnoise(vec3(vU.x * 3.4 * k, y * 0.42, 1.0)), b = vnoise(vec3(vU.x * 9.0 * k, y * 0.95, 5.0)), c = vnoise(vec3(vU.x * 26.0 * k, y * 2.1, 9.0));
      float s = a * 0.45 + b * 0.35 + c * 0.2; float edge = 1.0 - smoothstep(0.30, 0.5, abs(vU.x) / uW + (a - 0.5) * 0.22);
      float al = smoothstep(uThin * 0.62, uThin * 0.62 + 0.36, s + fall * 0.10) * edge * smoothstep(0.0, 0.03, fall) * (1.0 - smoothstep(uRise - 0.06, uRise, fall));
      vec3 col = mix(vec3(0.42, 0.52, 0.56), vec3(0.95, 0.97, 0.98), smoothstep(0.4, 0.72, s)); col *= 0.62 + uSunCol * 0.22;
      gl_FragColor = vec4(applyAtmosphere(col, vAir, cameraPosition), al * 0.92);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }`,
  });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 4; return m;
}
