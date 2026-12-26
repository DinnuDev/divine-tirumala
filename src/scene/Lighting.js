// Sun, sky fill, image-based light, and how all of it changes along the journey.
import * as THREE from 'three';
import { G } from '../core/shared.js';
import { YP } from '../core/layout.js';

const S = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
// The sun swings only during the flight over the hills, so shadows never jump underfoot.
// Keys by position along the route (z). The light goes from first sunrise to a warm, high-gold morning.
const KEYS = [
  { z: 1000, sun: S(0.8, 0.31, 0.16), gold: 1, sc: 0xffb070, si: 3.3, hemi: 0.42, haze: 0.00026, mist: 0.00042, exp: 0.98, env: 0.62 },
  { z: 560, sun: S(0.8, 0.31, 0.16), gold: 0.9, sc: 0xffbc80, si: 3.6, hemi: 0.45, haze: 0.00058, mist: 0.0022, exp: 0.98, env: 0.62 },
  { z: 420, sun: S(0.8, 0.31, 0.16), gold: 0.7, sc: 0xffcf9a, si: 4.0, hemi: 0.5, haze: 0.0006, mist: 0.0022, exp: 0.96, env: 0.65 },
  { z: 150, sun: S(0.8, 0.31, 0.16), gold: 0.5, sc: 0xffd9ab, si: 4.2, hemi: 0.5, haze: 0.0005, mist: 0.0055, exp: 0.95, env: 0.62 },
  { z: -60, sun: S(0.54, 0.39, 0.6), gold: 0.5, sc: 0xffd8a6, si: 4.3, hemi: 0.5, haze: 0.0007, mist: 0.004, exp: 0.98, env: 0.62 },
  { z: -390, sun: S(0.54, 0.39, 0.6), gold: 0.72, sc: 0xffcf92, si: 4.2, hemi: 0.48, haze: 0.0009, mist: 0.005, exp: 0.95, env: 0.66 },
  { z: -480, sun: S(0.54, 0.39, 0.6), gold: 0.86, sc: 0xffc383, si: 4.2, hemi: 0.46, haze: 0.0009, mist: 0.004, exp: 0.93, env: 0.7 },
  { z: -620, sun: S(0.54, 0.39, 0.6), gold: 0.9, sc: 0xffbf7c, si: 4.2, hemi: 0.46, haze: 0.0009, mist: 0.004, exp: 0.93, env: 0.7 },
];
export class Lighting {
  constructor(scene, renderer, q, sky) {
    this.lite = !!q.lite; this.scene = scene; this.renderer = renderer; this.sun = new THREE.DirectionalLight(0xffffff, 3); this.hemi = new THREE.HemisphereLight(0x9db8d8, 0x4a3a26, 0.5); scene.add(this.sun, this.sun.target, this.hemi);
    const s = this.sun.shadow; this.sun.castShadow = !q.lite; s.mapSize.set(q.shadow, q.shadow); s.bias = -0.00035; s.normalBias = 0.08; s.radius = 1.4; this.range = 0; this.setRange(52); s.autoUpdate = false; s.needsUpdate = true;
    this.pm = new THREE.PMREMGenerator(renderer); this.skyScene = new THREE.Scene(); this.sky = sky; this.shadowDir = new THREE.Vector3(0, 1, 0); this.last = new THREE.Vector3(1e9, 0, 0); this.age = 0; this.ray = 0; this.warm = 0.5; this.tmp = new THREE.Vector3(); this.col = new THREE.Color(); this.col2 = new THREE.Color();
  }
  setRange(r) { if (Math.abs(r - this.range) < 1) return; this.range = r; const c = this.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
  // warm, lamp-lit room used only for reflections inside the sanctum
  roomEnv() {
    if (this.lite) return null;
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(8, 5, 10), new THREE.MeshBasicMaterial({ color: 0x140a04, side: THREE.BackSide })));
    const lamp = (x, y, z, r, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.52, 0.2).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
    for (const x of [-1, 1]) { lamp(x * 2.2, -0.9, 2.5, 0.26, 26); lamp(x * 3, 0.4, 1, 0.2, 20); lamp(x * 1.6, 1.3, 3.6, 0.22, 24); lamp(x * 3.4, -1, -2, 0.24, 14); } lamp(0, 2, 3.5, 0.35, 16); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.62, 0.38), side: THREE.DoubleSide })); p.position.set(0, 0, 4.9); s.add(p);
    return this.pm.fromScene(s, 0.02).texture;
  }
  // sky reflections for each part of the route are baked once, while loading
  bakeEnv(clouds, air) {
    if (this.lite) { this.envs = []; return; }
    const save = [G.uGold.value, G.uSunDir.value.clone(), G.uIn.value], parent = this.sky.parent; G.uIn.value = 0;
    this.skyScene.add(this.sky, new THREE.Mesh(new THREE.CircleGeometry(50, 24).rotateX(-Math.PI / 2).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: 0x3a3222 })));
    this.envs = [0, 2, 3, 5, 7].map((k) => { G.uGold.value = KEYS[k].gold; G.uSunDir.value.copy(KEYS[k].sun); air?.update(); clouds?.forLight(); return { z: KEYS[k].z, tex: this.pm.fromScene(this.skyScene, 0, 0.1, 100).texture }; });
    parent.add(this.sky); [G.uGold.value, , G.uIn.value] = save; G.uSunDir.value.copy(save[1]); this.scene.environment = this.envs[0].tex;
  }
  update(cam, dt, ctx, snap) {
    const z = cam.z; let i = 0; while (i < KEYS.length - 2 && z < KEYS[i + 1].z) i++; const a = KEYS[i], b = KEYS[i + 1], t = THREE.MathUtils.clamp((a.z - z) / (a.z - b.z), 0, 1), L = (k) => a[k] + (b[k] - a[k]) * t;
    // inside: daylight is shut out as the golden door is passed
    const deep = Math.abs(cam.x) < 6 && cam.y < YP + 5.6 ? THREE.MathUtils.smoothstep(-z, 533, 545) : 0; G.uIn.value += (deep - G.uIn.value) * (snap ? 1 : Math.min(1, dt * 2.2)); const inn = G.uIn.value;
    G.uSunDir.value.copy(a.sun).lerp(b.sun, t).normalize(); G.uGold.value = L('gold'); G.uHaze.value = L('haze') * (cam.y > 210 ? 0.8 : 1) * (this.thin < 1 ? 0.8 : 1); G.uMist.value = L('mist') * (this.thin ?? 1);
    this.col.set(a.sc).lerp(this.col2.set(b.sc), t); this.sun.color.copy(this.col); this.sun.intensity = L('si'); G.uSunCol.value.copy(this.col).multiplyScalar(L('si') / 4); this.hemi.intensity = L('hemi') * (1 - inn * 0.6); this.hemi.color.setHSL(0.6 - 0.02 * G.uGold.value, 0.24, 0.72); this.scene.environmentIntensity = L('env');
    this.renderer.toneMappingExposure = (L('exp') * 1.02) * (1 + inn * 0.38); this.warm = 0.3 + 0.35 * G.uGold.value; this.ray = (0.55 + 0.35 * G.uGold.value) * (1 - inn);
    if (this.lite) { this.sun.intensity *= 0.92 * (1 - inn); this.hemi.intensity *= 3.4 * (1 + inn * 5); }
    for (const [l, k] of ctx.keyLights ?? []) l.intensity = k * THREE.MathUtils.smoothstep(-z, 538, 556);
    // the shadow map covers a wide area and is redrawn only after the visitor has moved well into it
    const high = THREE.MathUtils.clamp((cam.y - YP - 26) / 60, 0, 1) * (z > -380 ? 1 : 0.35), want = Math.round((56 + high * 106) / 26) * 26 + 4; this.age += dt;
    const f = this.tmp.set(0, 0, -1).applyQuaternion(ctx.camera.quaternion).setY(0).normalize().multiplyScalar(this.range * 0.5).add(cam); f.y = Math.min(cam.y, z < 200 ? YP + 8 : cam.y);
    const turned = this.shadowDir.dot(G.uSunDir.value) < 0.9995;
    if (snap || (this.age > 0.4 && (want !== this.range || turned || f.distanceToSquared(this.last) > (this.range * 0.24) ** 2))) { this.setRange(want); this.last.copy(f); this.age = 0; this.shadowDir.copy(G.uSunDir.value); const g = (2 * this.range) / this.sun.shadow.mapSize.x * 8; f.set(Math.round(f.x / g) * g, f.y, Math.round(f.z / g) * g); this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(this.shadowDir, 210); this.sun.target.updateMatrixWorld(); this.sun.shadow.needsUpdate = inn < 0.98; }
    if (this.lite) return; let e = this.envs[0]; for (const k of this.envs) if (Math.abs(k.z - z) < Math.abs(e.z - z)) e = k; if (this.scene.environment !== e.tex) this.scene.environment = e.tex;
  }
}
