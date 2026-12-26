// Planar reflections: still water, and polished or rain-damp stone floors. Also falling water that follows the rock.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { G, withGlobals, atmosphereGLSL } from '../core/shared.js';

const VERT = `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vAir, vW; varying vec2 vL; void main(){ vL = position.xy; vR = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vAir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`;
// The mirrored picture, softened by its own mipmaps where ripples are finer than a pixel, and drawn out towards the viewer as on real water.
const MIRROR = `vec2 at = vR.xy / vR.w, off = n.xz * vec2(0.055, 0.075) * smoothstep(0.0, 7.0, d); at += off; float lod = 0.4 + 1.9 * smoothstep(12.0, 110.0, d) * min(uRip, 1.5), sm = (0.0025 + 0.006 * smoothstep(5.0, 60.0, d)) * uRip;
      vec3 ref = textureLod(tDiffuse, at, lod).rgb * 0.4 + textureLod(tDiffuse, at + vec2(0.0, sm), lod).rgb * 0.3 + textureLod(tDiffuse, at - vec2(0.0, sm), lod).rgb * 0.3; ref = min(ref, vec3(12.0));`;
// Still water. Waves are the sum of moving sines, fine ripple and rings from falling water; the surface mirrors by Fresnel's
// law; and what is not mirrored is the bed seen through the water: bent by refraction, tinted and dimmed with depth, crossed
// by caustics in the shallows, and glowing a little where the sun passes through a crest.
const FRAG = (reflect) => `varying vec4 vR; varying vec3 vAir, vW; varying vec2 vL; uniform sampler2D tDiffuse, tBed; uniform vec3 color, uDeep, uShape, uFall; uniform vec3 uSunCol; uniform float uRip, uDepth; ${atmosphereGLSL}
  float wh(vec2 p){ return vnoiseP(vec3(p * 1.1 + uTime * 0.13, uTime * 0.35)) * 0.55 + vnoiseP(vec3(p * 2.7 - uTime * 0.17, uTime * 0.5)) * 0.3 + vnoiseP(vec3(p * 7.0, uTime * 0.9)) * 0.15; }
  vec2 swell(vec2 p){ vec2 g = vec2(0.0); float k = 0.9, a = 0.0105; vec2 d = vec2(0.86, 0.51); for (int i = 0; i < 5; i++) { float w = dot(d, p) * k + uTime * sqrt(9.8 * k) * 0.42; g += d * k * a * cos(w) * (0.6 + 0.4 * sin(w * 0.31)); k *= 1.73; a *= 0.56; d = mat2(0.74, 0.67, -0.67, 0.74) * d; } return g; }
  float caustic(vec2 p){ float a = abs(vnoise(vec3(p * 2.1, uTime * 0.45)) - 0.5), b = abs(vnoise(vec3(p * 2.1 + 17.0, uTime * 0.52 + 4.0)) - 0.5); return pow(max(1.0 - (a + b) * 2.7, 0.0), 3.0); }
  void main(){ vec2 p = vW.xz; float d = length(vAir); vec3 v = vAir / d; float calm = smoothstep(90.0, 10.0, d), e = 0.08, h = wh(p); vec2 g = vec2(h - wh(p + vec2(e, 0.0)), h - wh(p + vec2(0.0, e))) / (e * 6.0) * uRip - swell(p) * uRip * calm;
    float shore = uShape.z > 0.5 ? uShape.x - length(vL) : min(uShape.x - abs(vL.x), uShape.y - abs(vL.y)); float ring = 0.0;
    if (uFall.z > 0.0) { vec2 q = p - uFall.xy; float r = length(q); ring = exp(-r * 0.42) * uFall.z; g += q / max(r, 0.05) * sin(r * 5.2 - uTime * 7.5) * ring * 0.16; }
    vec3 n = normalize(vec3(g.x, 1.0, g.y)); vec3 flat_ = mix(n, vec3(0.0, 1.0, 0.0), 0.5); float fr = 0.02 + 0.98 * pow(1.0 - max(dot(-v, flat_), 0.0), 5.0); vec3 r = reflect(v, n); r.y = abs(r.y);
    ${reflect ? MIRROR : 'vec3 ref = mix(vec3(0.075, 0.10, 0.065), skyBase(r) * 0.72, smoothstep(0.10, 0.42, r.y));'}
    float depth = uDepth * smoothstep(-0.05, uDepth * 1.6, shore) + 0.04; vec3 t = refract(v, n, 0.752); float way = depth / max(-t.y, 0.3); vec2 bed = p + t.xz * way; float sun = cloudShade(vW);
    vec3 seen = texture2D(tBed, bed * 0.23).rgb * (0.30 + uSunCol * sun * 0.75 + uSunCol * sun * caustic(bed + uSunDir.xz * depth) * 2.2 * exp(-depth * 0.7) * calm);
    vec3 through = exp(-vec3(0.95, 0.36, 0.42) * way * 1.25); vec3 body = uDeep * (0.55 + 0.45 * vnoise(vec3(p * 0.12, 1.0))) * (0.55 + uSunCol * sun * 0.6); vec3 c = seen * through + body * (1.0 - through);
    c += uDeep * vec3(1.2, 2.2, 1.5) * uSunCol * pow(max(dot(v, uSunDir), 0.0), 3.0) * max(h - 0.45, 0.0) * 1.6 * sun; // light through the crests
    c = mix(c, ref, clamp(fr * 1.06 + 0.02, 0.0, 0.97));
    c += uSunCol * sun * (pow(max(dot(r, uSunDir), 0.0), 520.0) * 4.0 + pow(max(dot(r, uSunDir), 0.0), 90.0) * 0.12);
    float lap = smoothstep(0.34, 0.0, shore + (vnoise(vec3(p * 2.3, uTime * 0.3)) - 0.5) * 0.35 + sin(uTime * 0.7 + p.x * 0.6) * 0.05), foam = max(lap * 0.30, smoothstep(0.42, 0.75, vnoise(vec3(p * 5.5, uTime * 1.7)) * 0.5 + ring * 0.62) * 0.8); c = mix(c, (skyBase(vec3(0.0, 1.0, 0.0)) * 0.8 + uSunCol * sun * 0.75) * 0.8, foam * smoothstep(0.3, 0.75, vnoise(vec3(p * 14.0, uTime * 0.8)) + 0.12));
    gl_FragColor = vec4(applyAtmosphere(c, vAir, cameraPosition), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// Reflections are blurred and half seen, so carving is mirrored from its plain models, not the finely cut ones.
export const carvings = { list: [] }; let kept = [];
const plainly = (on) => { if (on) { G.uEye.value.y += 36; kept = carvings.list.map((o) => o.visible); for (const o of carvings.list) if (o.userData.fine || (o.userData.reach > 0 && o.userData.reach <= 46)) o.visible = false; else if (o.userData.from) o.visible = true; } else { G.uEye.value.y -= 36; carvings.list.forEach((o, i) => (o.visible = kept[i])); } };
export const noReflect = [], warming = { on: false };
let busy = false; // a mirror seen in another mirror keeps its last picture
const soften = (m) => { const t = m.getRenderTarget().texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; };
// Water marks the stone around it as damp (see wetness() in atmosphere.glsl).
let pools = 0;
export const damp = (x, y, z, r) => { if (pools < 4) G.uWet.value[pools++].set(x, y, z, r); };

// A stone floor with a sheen: laid just over the paving, it adds what the floor mirrors. tex is the paving's own material, so joints stay
// dull and each slab is a little different. puddles: 0 = evenly polished, 1 = only where the morning's washing has not dried.
export function polishedFloor(w, d, x, y, z, q, tex, { scale = 0.25, puddles = 0, gloss = 1, inside = false, range = 8 } = {}) {
  const size = Math.round(q.reflect * (inside ? 1 : 0.75)), frag = `varying vec4 vR; varying vec3 vAir, vW; uniform sampler2D tDiffuse, tORM, tNormal; uniform vec3 color; uniform float uOn; ${atmosphereGLSL}
    void main(){ float d = length(vAir); vec3 v = vAir / d; vec2 p = vW.xz * ${scale.toFixed(3)}; vec3 o = texture2D(tORM, p).rgb; vec4 m = texture2D(tNormal, p); float joint = smoothstep(0.55, 0.95, o.r);
      float pud = ${puddles ? 'smoothstep(0.42, 0.56, vnoise(vec3(vW.xz * 0.16, 3.0)) * 0.62 + vnoise(vec3(vW.xz * 0.55, 8.0)) * 0.28 + (0.80 - m.a) * 0.45)' : '1.0'}, rough = mix(o.g, ${puddles ? '0.03, pud' : '0.24, 0.6'});
      vec2 bump = (m.xy * 2.0 - 1.0) * ${puddles ? '(1.0 - pud) * 0.05' : '0.014'}; vec2 uv = vR.xy / vR.w + bump; float lod = clamp(rough * 7.0, 0.0, 6.0), s = 0.002 + rough * 0.018;
      vec3 r = textureLod(tDiffuse, uv, lod).rgb * 0.4 + textureLod(tDiffuse, uv + vec2(0.0, s), lod).rgb * 0.3 + textureLod(tDiffuse, uv - vec2(0.0, s), lod).rgb * 0.3; r = min(r, vec3(6.0));
      float f = (0.04 + 0.96 * pow(1.0 - max(-v.y, 0.0), 5.0)) * (1.0 - 0.55 * rough) ${puddles ? '+ 0.05 * pud' : '+ 0.07'}, k = f * ${gloss.toFixed(2)} * uOn * ${puddles ? 'mix(0.10, 1.0, pud)' : 'mix(0.35, 1.0, joint)'}; k *= exp(-uHaze * d) ; k = clamp(k, 0.0, 0.9);
      gl_FragColor = vec4(r * k, clamp(k ${puddles ? '+ 0.34 * pud * uOn' : ''}, 0.0, 0.95));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const uni = { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tORM: { value: null }, tNormal: { value: null }, uOn: { value: 0 } };
  const m = new Reflector(new THREE.PlaneGeometry(w, d), { textureWidth: size, textureHeight: size, clipBias: 0.01, multisample: 0, shader: { name: 'PolishedFloor', uniforms: uni, vertexShader: VERT, fragmentShader: frag } }), u = m.material.uniforms; for (const k in G) u[k] = G[k];
  u.tORM.value = tex.orm; u.tNormal.value = tex.normalMap; Object.assign(m.material, { transparent: true, depthWrite: false, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); soften(m);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 3; m.name = 'polished'; const draw = m.onBeforeRender; let n = 1, fresh = true;
  m.onBeforeRender = (r, s, cam) => { if (warming.on || busy || (!fresh && n++ % 2)) return; fresh = false; const was = noReflect.map((o) => o.visible); noReflect.forEach((o) => (o.visible = false)); busy = true; plainly(true); draw.call(m, r, s, cam); plainly(false); busy = false; noReflect.forEach((o, i) => (o.visible = was[i])); };
  // comes up gently as the visitor steps onto the floor, and costs nothing anywhere else
  m.userData.update = (cam, allow) => { const e = Math.max(Math.abs(cam.x - x) - w / 2, Math.abs(cam.z - z) - d / 2, 0), t = allow && cam.y > y ? THREE.MathUtils.smoothstep(range - e, 0, range * 0.6) * (inside ? 1 : THREE.MathUtils.smoothstep(12 - cam.y + y, 0, 5)) : 0; u.uOn.value = t; const on = t > 0.002; if (on && !m.visible) fresh = true; m.visible = on; };
  m.userData.inside = inside; return m;
}
export function stillWater(geo, y, q, { deep = 0x0e2a22, ripple = 1, range = 120, mirrored = true, detail = 1, depth = 1.5, bed = null, fall = null } = {}) {
  const group = new THREE.Group(), uni = { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() }, uDeep: { value: new THREE.Color(deep) }, uRip: { value: ripple }, tBed: { value: bed }, uDepth: { value: depth }, uShape: { value: new THREE.Vector3(geo.parameters.radius ?? geo.parameters.width / 2, (geo.parameters.height ?? 0) / 2, geo.parameters.radius ? 1 : 0) }, uFall: { value: new THREE.Vector3(...(fall ?? [0, 0, 0])) } };
  const plain = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: withGlobals(uni), vertexShader: VERT, fragmentShader: FRAG(false) }));
  plain.rotation.x = -Math.PI / 2; plain.position.y = y; group.add(plain);
  let mirror = null;
  if (q.reflect && mirrored) {
    mirror = new Reflector(geo, { textureWidth: q.reflect * detail, textureHeight: q.reflect * detail, clipBias: 0.02, multisample: 0, shader: { name: 'TankWater', uniforms: { ...uni, tBed: { value: null } }, vertexShader: VERT, fragmentShader: FRAG(true) } });
    for (const k in G) mirror.material.uniforms[k] = G[k]; mirror.material.uniforms.tBed.value = bed; // Reflector clones uniforms; relink the shared ones
    mirror.rotation.x = -Math.PI / 2; mirror.position.y = y; mirror.visible = false; group.add(mirror); soften(mirror);
    // the reflection is refreshed every other frame, without mist or spray
    const draw = mirror.onBeforeRender; let n = 0; mirror.userData.fresh = true;
    mirror.onBeforeRender = (r, s, cam) => { if (warming.on || busy || (!mirror.userData.fresh && n++ % 2)) return; mirror.userData.fresh = false; const was = noReflect.map((o) => o.visible); noReflect.forEach((o) => (o.visible = false)); busy = true; plainly(true); draw.call(mirror, r, s, cam); plainly(false); busy = false; noReflect.forEach((o, i) => (o.visible = was[i])); };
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
