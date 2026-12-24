// Oil-lamp flames: a sprite batch with a small shaped flame and soft glow, plus a pool of real
// point lights that move to whichever lamps are nearest to the visitor.
import * as THREE from 'three';
import { withGlobals, atmosphereGLSL } from '../core/shared.js';

export class Fire {
  constructor() { this.list = []; this.group = new THREE.Group(); this.lights = []; }
  // size: flame height in metres; light: contribution when chosen as a real light
  add(x, y, z, size = 0.09, light = 1, room = false) { this.list.push({ p: new THREE.Vector3(x, y, z), size, light, seed: (this.list.length * 7.31) % 10, room }); }
  build(nLights = 5) {
    const n = this.list.length, o = new Float32Array(n * 3), s = new Float32Array(n * 2);
    this.list.forEach((f, i) => { f.p.toArray(o, i * 3); s[i * 2] = f.size; s[i * 2 + 1] = f.seed; });
    const pg = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = pg.index; g.attributes.position = pg.attributes.position;
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 2)); g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: withGlobals(),
      vertexShader: `attribute vec3 aO; attribute vec2 aS; varying vec2 vP; varying float vS, vFar; uniform float uTime;
        void main(){ vP = position.xy * 7.0; vS = aS.y; vec4 mv = viewMatrix * vec4(aO, 1.0); float d = -mv.z; vFar = 1.0 - smoothstep(120.0, 420.0, d);
        float k = aS.x * (1.0 + smoothstep(12.0, 160.0, d) * 2.0); mv.xy += position.xy * 7.0 * k; mv.z += 0.03; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vP; varying float vS, vFar; ${atmosphereGLSL}
        void main(){ float t = uTime * 5.0 + vS * 17.0; vec2 p = vP; float fl = 0.86 + 0.14 * sin(t * 1.3) * sin(t * 0.71 + vS);
        p.x += (sin(t + p.y * 2.2) * 0.07 + sin(t * 0.37) * 0.05) * smoothstep(-0.2, 1.0, p.y);
        float w = 0.24 * sqrt(max(p.y + 0.42, 0.0)) * smoothstep(0.95 * fl, -0.35, p.y) * 1.35 + 1e-3;
        float f = smoothstep(w, w * 0.25, abs(p.x)) * step(-0.42, p.y) * step(p.y, fl);
        vec3 c = mix(vec3(1.0, 0.36, 0.05), vec3(1.0, 0.80, 0.42), smoothstep(0.0, 0.8, f)) * f * 3.0;
        c = mix(c, vec3(0.15, 0.25, 0.9) * f, smoothstep(-0.2, -0.42, p.y) * 0.7);
        float r = length(vP); c += vec3(1.0, 0.46, 0.13) * (exp(-r * 1.7) * 0.34 * fl) * smoothstep(3.5, 1.6, r);
        gl_FragColor = vec4(c * vFar, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }`,
    });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 8; this.group.add(m);
    for (let i = 0; i < nLights; i++) { const l = new THREE.PointLight(0xff9a45, 0, 16, 1.7); l.userData = { f: null, k: 0 }; this.lights.push(l); this.group.add(l); }
    return this.group;
  }
  update(t, dt, cam, gain, snap) {
    const room = cam.z < -537 && Math.abs(cam.x) < 8;
    this.tick = (this.tick ?? 0) - dt; if (snap || this.tick <= 0 || !this.cand) { this.tick = 0.25;
    this.cand = this.list.filter((f) => f.light > 0 && f.room === room && Math.abs(f.p.z - cam.z) < 26).map((f) => [f, f.p.distanceTo(cam) / f.light]).sort((a, b) => a[1] - b[1]).slice(0, this.lights.length).map((c) => c[0]); }
    const cand = this.cand, used = new Set(this.lights.filter((l) => l.userData.f && cand.includes(l.userData.f)).map((l) => l.userData.f));
    const free = cand.filter((f) => !used.has(f));
    for (const l of this.lights) {
      const u = l.userData;
      if (snap) { u.f = cand[this.lights.indexOf(l)] ?? null; u.k = 1; if (u.f) l.position.copy(u.f.p).add(new THREE.Vector3(0, 0.12, 0)); }
      if (!cand.includes(u.f)) { u.k = Math.max(0, u.k - dt * 3); if (u.k <= 0) { u.f = free.shift() ?? null; if (u.f) l.position.copy(u.f.p).add(new THREE.Vector3(0, 0.12, 0)); } } else u.k = Math.min(1, u.k + dt * 1.5);
      const s = u.f ? u.f.seed : 0;
      l.intensity = u.f ? u.k * u.f.light * gain * (3.1 + 0.32 * Math.sin(t * 9.1 + s) + 0.22 * Math.sin(t * 15.7 + s * 3)) : 0;
    }
  }
}
