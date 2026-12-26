// Renderer, frame loop, adaptive resolution, and per-frame updates of the world.
import * as THREE from 'three';
import { G, useLite, liteMaterial } from '../core/shared.js';
import { PRESETS } from '../core/quality.js';
import { pathX, YP } from '../core/layout.js';
import { AssetManager } from '../assets/AssetManager.js';
import { buildSky } from '../effects/Clouds.js';
import { VolumetricClouds } from '../effects/VolumetricClouds.js';
import { PhysicalSky } from '../effects/PhysicalSky.js';
import { setGrade } from './ColorGrade.js';
import { Lighting } from './Lighting.js';
import { PostProcessing } from './PostProcessing.js';
import { warming, carvings } from '../effects/Water.js';
import { buildWorld } from './Environment.js';
import { GraceScenes } from './GraceScenes.js';

export class SceneManager {
  constructor(canvas, quality) {
    this.canvas = canvas; this.quality = quality; this.q = { ...PRESETS[quality] }; this.lite = !!this.q.lite; if (this.lite) useLite();
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false })); globalThis.__tirumalaRenderer = r;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = !this.lite; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0xffffff, 0.001); this.camera = new THREE.PerspectiveCamera(40, 1, 0.12, 4200); this.scene.add(this.camera); this.sky = buildSky(); this.scene.add(this.sky);
    this.assets = new AssetManager(r, this.q); this.light = new Lighting(this.scene, r, this.q, this.sky); if (!this.lite) this.air = new PhysicalSky(r); if (this.q.clouds) this.clouds = new VolumetricClouds(r, this.sky, this.q.clouds); this.look = 'journey'; this.scale = 1; this.ft = []; this.fade = 1; this.pathX = pathX;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onLost?.(); });
    const again = () => { cancelAnimationFrame(this.rz); this.rz = requestAnimationFrame(() => this.resize()); };
    if (globalThis.ResizeObserver) new ResizeObserver(again).observe(canvas); addEventListener('resize', again); addEventListener('orientationchange', () => { again(); setTimeout(again, 350); });
  }
  async build(step) {
    await step(0.03, 'Lighting the lamp'); this.light.bakeEnv(this.clouds, this.air); this.air?.update(); this.clouds?.fill(); this.ctx = await buildWorld({ scene: this.scene, assets: this.assets, q: this.q, step, lighting: this.light, camera: this.camera });
    await step(0.975, 'Remembering the old stories'); this.grace = new GraceScenes(this.assets, this.q, this.ctx); await this.grace.build(); this.grace.attach(this.scene);
    if (this.lite) this.scene.traverse((o) => { if (o.material) o.material = liteMaterial(o.material); }); else this.post = new PostProcessing(this.renderer, this.scene, this.camera, this.q, this.light.sun, this.clouds?.noise);
    this.small = []; for (const z of this.ctx.zones) z.g.traverse((o) => { if (o.userData.reach) this.small.push(o); }); carvings.list = this.small; this.seen = new THREE.Vector3(1e9, 0, 0);
    await step(0.98, 'Preparing the light'); await this.warm();
  }
  // Compile every shader and send every mesh to the graphics card now, so nothing stalls on the way.
  async warm() {
    const r = this.renderer, was = [], c = this.camera; warming.on = true;
    this.scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    c.position.set(0, 120, 200); c.updateMatrixWorld(); this.light.update(c.position, 0.01, this.ctx, true); if (this.post) { this.post.setSize(64, 36, 1); r.setRenderTarget(this.post.scenePass.rt); } else r.setSize(64, 36, false);
    try { await Promise.race([r.compileAsync(this.scene, c), new Promise((ok) => setTimeout(ok, 20000))]); } catch (e) { console.warn('Shaders will compile on first use', e); }
    r.setRenderTarget(null); this.draw(0.01, 0);
    for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } warming.on = false;
    this.scene.traverse((o) => { if (o === c || o.isLight || o === this.light.sun.target) return; o.updateMatrix(); o.matrixAutoUpdate = false; });
    this.grace.ready(); this.w = 0; this.resize();
  }
  draw(dt, ray) { if (this.post) this.post.render(dt, G.uSunDir.value, ray); else this.renderer.render(this.scene, this.camera); }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth || innerWidth), h = Math.max(1, this.canvas.clientHeight || innerHeight), d = Math.min(devicePixelRatio || 1, this.q.dpr, Math.sqrt(this.q.px / (w * h))) * this.scale;
    if (w === this.w && h === this.h && Math.abs(d - this.d) < 0.004 && this.post === this.sized) return; this.w = w; this.h = h; this.d = d; this.sized = this.post;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.renderer.setPixelRatio(d); this.renderer.setSize(w, h, false); this.post?.setSize(w, h, d); if (this.ctx) this.ctx.dust.material.uniforms.uPx.value = d;
    if (this.shown && !this.lost) { this.renderer.info.reset(); this.draw(0, this.light.ray); } // never show a cleared canvas
  }
  setQuality(k) { // resolution, occlusion, shafts, reflections and shadows change at once; geometry on next load
    const p = PRESETS[k]; this.quality = k; Object.assign(this.q, { dpr: p.dpr, px: p.px, ao: p.ao, rays: p.rays, fog: p.fog, shadow: p.shadow, msaa: p.msaa, bloom: p.bloom, live: p.reflect }); if (this.clouds) this.clouds.live = true; this.scale = 1; this.rung = 0; this.held = null; this.settled = false; this.ft = []; const s = this.light.sun.shadow; s.mapSize.set(p.shadow, p.shadow); s.map?.dispose(); s.map = null; s.needsUpdate = true; this.post.dispose(); this.post = new PostProcessing(this.renderer, this.scene, this.camera, this.q, this.light.sun, this.clouds?.noise); this.resize();
  }
  // If frames run long, step down once, look again, and stop as soon as it is smooth. A step that does not help is undone.
  adapt(dt) {
    if (dt > 0.6 || document.hidden) { this.ft = []; return; } if (this.settled) return; this.ft.push(dt); if (this.ft.length < (this.lite ? 30 : 75)) return;
    const a = this.ft.slice(this.lite ? 4 : 12).sort((x, y) => x - y)[this.lite ? 14 : 34]; this.ft = [];
    const P = this.post, steps = this.lite ? [[() => (this.scale = 0.84), () => (this.scale = 1)], [() => (this.scale = 0.7), () => (this.scale = 0.84)], [() => (this.scale = 0.6), () => (this.scale = 0.7)]] : [[() => (this.scale = 0.86), () => (this.scale = 1)], [() => (P.scenePass.ao = false), () => (P.scenePass.ao = !!this.q.ao)], [() => (this.scale = 0.74), () => (this.scale = 0.86)], [() => (P.rays = Math.ceil(this.q.rays * 0.5)), () => (P.rays = this.q.rays)], [() => (this.q.live = 0), () => (this.q.live = 1)], [() => { P.rays = 0; P.scenePass.fog = Math.ceil(this.q.fog * 0.6); }, () => { P.rays = Math.ceil(this.q.rays * 0.5); P.scenePass.fog = this.q.fog; }], [() => { if (this.clouds) this.clouds.live = false; }, () => { if (this.clouds) this.clouds.live = true; }], [() => (this.scale = 0.62), () => (this.scale = 0.74)], [() => (P.bloom.enabled = false), () => (P.bloom.enabled = this.q.bloom)]];
    this.rung ??= 0; this.dud ??= 0;
    if (this.held && a > this.held * 0.96) { if (++this.dud >= 3) { while (this.rung > 0 && this.dud-- > 0) steps[--this.rung][1](); this.settled = true; this.resize(); return; } } else this.dud = 0; // fixed frame rate or processor limit: keep the picture instead
    if (a > (this.lite ? 0.036 : 0.0196) && this.rung < steps.length) { this.held = a; steps[this.rung++][0](); this.resize(); }
  }
  frame(dt, snap = false) {
    if (this.lost) return; const c = this.camera, p = c.position, x = this.ctx, t = (G.uTime.value += dt); this.shown = true; c.updateMatrixWorld(); G.uEye.value.copy(p); this.light.thin = this.post?.scenePass.fog ? 0.45 : 1; this.light.update(p, dt, x, snap); x.leaves?.userData.update(p, G.uIn.value); const inn = G.uIn.value;
    for (const z of x.zones) z.g.visible = p.z > z.z0 - z.far && p.z < z.z1 + z.far; x.terrain.visible = this.sky.visible = inn < 0.97; x.veg.visible = inn < 0.9 && p.z > -640; x.veg.userData.update(p); x.birds.visible = inn < 0.5; x.mist.visible = inn < 0.5 && !this.post?.scenePass.fog; x.fire.update(t, dt, p, 1.1 + inn * 0.1, snap); for (const f of x.updates) f(Math.min(dt, 0.1), p);
    if (snap || this.seen.distanceToSquared(p) > 4) { this.seen.copy(p); const outside = p.z > -478 && p.y < YP + 7; // the temple walls hide whatever stands low behind them
      for (const o of this.small) o.visible = !(outside && o.boundingSphere.center.z < -491 && Math.abs(o.boundingSphere.center.x) < 33 && o.boundingSphere.center.y < YP + 6) && o.boundingSphere.center.distanceTo(p) - o.boundingSphere.radius < o.userData.reach && o.boundingSphere.center.distanceTo(p) + o.boundingSphere.radius > o.userData.from * 0.64; }
    x.terrain.userData.update(p, inn < 0.5); this.air?.update(); if (inn < 0.97) this.clouds?.update(snap); for (const w of x.waters) w.userData.update(p, this.q.live !== 0 && (w.userData.inside ? inn > 0.02 : inn < 0.5)); x.dust.material.uniforms.uAmt.value = 0.22 + inn * 0.12;
    this.renderer.info.reset();
    if (this.post) { const u = this.post.grade.uniforms; u.uFade.value = this.fade; setGrade(u, p.z < -533 && inn < 0.5 ? -520 : p.z, this.look); this.post.bloom.strength = 0.16 - inn * 0.03; } else { this.veil ??= document.getElementById('veil'); const f = this.fade.toFixed(3); if (f !== this.lf) { this.lf = f; this.veil.style.opacity = f; } }
    this.draw(dt, this.light.ray);
  }
}
