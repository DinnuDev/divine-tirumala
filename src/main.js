import './styles/main.css';
import { gsap } from 'gsap';
import * as THREE from 'three';
import { SceneManager } from './scene/SceneManager.js';
import { CameraController } from './scene/CameraController.js';
import { Navigation } from './interaction/Navigation.js';
import { Hotspots } from './interaction/Hotspots.js';
import { StoryController } from './interaction/StoryController.js';
import { AudioManager } from './audio/AudioManager.js';
import { Interface } from './ui/Interface.js';
import { LoadingScreen } from './ui/LoadingScreen.js';
import { CHAPTERS, SHOTS } from './data/journey.js';
import { defaultPreset, PRESETS, isMobile } from './core/quality.js';
import { GRACE, partId } from './data/graceScenes.js';
import { keepAwake, awake } from './ui/Awake.js';
import { store } from './assets/AssetManager.js';
import { LOOKS } from './scene/ColorGrade.js';
import { G } from './core/shared.js';
import { groundH, collide } from './core/layout.js';

const $ = (i) => document.getElementById(i), wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
class App {
  constructor() { this.loading = new LoadingScreen(); this.audio = new AudioManager(); this.started = false; this.mode = 'cinema'; this.chapter = 0; this.unlocked = 0; this.pace = 1; }
  async boot() {
    const saved = (await store.get('settings')) ?? {}; this.picked = !!saved.picked && !!PRESETS[saved.quality]; this.quality = this.picked ? saved.quality : defaultPreset(); // only a deliberate choice is remembered
    // tablets close a page that asks too much of them: after two loads in a row that never finished, start with the light picture
    try { const n = +(localStorage.getItem('tirumala-try') ?? 0); if (isMobile && n >= 2) this.quality = 'light'; localStorage.setItem('tirumala-try', n + 1); } catch { /* storage is off */ }
    this.pace = saved.pace ?? 1; this.full = saved.full ?? true; this.graceOn = saved.grace ?? true; this.graceSeen = new Set(); this.invert = !!saved.invert; Object.assign(this.audio.vol, saved.vol); this.unlocked = Math.min(5, (await store.get('unlocked')) ?? 0);
    try { this.sm = new SceneManager($('scene'), this.quality); } catch (e) { console.error(e); return this.loading.fail('This journey needs WebGL 2, which this browser could not start. Turn on hardware acceleration, or open the page in a current version of Chrome, Edge, Firefox or Safari.'); }
    if (LOOKS[saved.look]) this.sm.look = saved.look;
    this.sm.onLost = () => this.loading.fail('The graphics system stopped responding. Reload the page to continue. If it happens again, choose Performance in Settings.');
    await Promise.all(['400 40px "Tiro Telugu"', '400 16px "Hind"'].map((f) => document.fonts.load(f, 'తిA').catch(() => 0)));
    await this.sm.build((p, t) => this.loading.step(p, t)); this.camera = this.sm.camera; this.cam = new CameraController(this.camera, this); this.nav = new Navigation(this.camera, $('scene'), this); this.story = new StoryController(this); this.ui = new Interface(this); this.spots = new Hotspots(this.camera, this); this.cam.setSpeed(this.pace); this.nav.speed = 3.4 * this.pace; this.nav.invert = this.invert;
    $('begin').onclick = () => this.begin(); $('skipintro').onclick = () => this.introDone?.(); addEventListener('beforeunload', () => this.save()); document.addEventListener('visibilitychange', () => this.audio.suspend(document.hidden));
    // first frame compiles every shader; show it behind the loading screen
    this.cam.play('intro'); this.cam.tween.pause(); this.cam.update(0); await this.loading.step(1, 'Opening the gate'); this.sm.frame(0.016, true); this.loop(); setTimeout(() => { try { localStorage.removeItem('tirumala-try'); } catch { /* storage is off */ } }, 4000); 
    const sound = await this.loading.askSound(this.full); if (sound) { try { await this.audio.start(); } catch (e) { console.warn('Audio could not start', e); } } this.ui.syncSound(); this.opening();
  }
  loop() { let last = performance.now(); this.sm.renderer.setAnimationLoop((now) => { const raw = (now - last) / 1000; if (this.sm.lite && raw < 0.0305) return; last = now; if (this.hold) return; const dt = Math.min(raw, 0.1); this.tick(dt); this.sm.adapt(raw); }); }
  tick(dt, snap) { this.cam.update(dt); this.nav.update(dt); if (this.scene != null) this.sm.grace.update(this.cam.state.t, this.part); this.sm.frame(dt, snap); if (this.started) { this.spots.update(dt, this.scene == null && !this.story.current && !this.ending && (this.mode === 'walk' || this.cam.active)); if (this.scene == null) this.follow(); } this.water(); }
  water() { const p = this.camera.position; let w = 0; for (const [x, y, z, r, k] of [[-81, 112, -185, 48, 1], [82, 108, -285, 34, 0.55], [-262, 100, -30, 210, 0.5]]) { const d = Math.hypot(p.x - x, p.y - y, p.z - z); w = Math.max(w, k * Math.max(0, 1 - d / r) ** 1.6); } this.audio.setWater(w * (1 - G.uIn.value)); }

  // ---- opening: darkness, a bell, first light, then the title
  async opening() {
    this.loading.hide(); this.cam.tween.play(); this.cam.tween.restart(); this.sm.fade = 1; const t = $('title'), sk = $('skipintro'); let skip = false; const skipped = new Promise((r) => (this.introDone = () => { skip = true; r(); })), w = (s) => (skip ? 0 : Promise.race([wait(s), skipped])); sk.hidden = false; sk.inert = false;
    await w(1.4); this.audio.bell(0.5, 9, 294); await w(1.6); const f = gsap.to(this.sm, { fade: 0, duration: 9, ease: 'power1.inOut' }); await w(5.5); this.audio.bell(0.22, 8, 392, 0.4); await w(9); if (skip) { f.kill(); gsap.to(this.sm, { fade: 0, duration: 1.2 }); }
    t.classList.add('a'); await w(4); t.inert = false; t.classList.add('b'); sk.hidden = true; $('begin').focus({ preventScroll: true });
  }
  begin() { if (this.started) return; const t = $('title'); t.classList.add('off'); t.inert = true; setTimeout(() => (t.hidden = true), 1500); this.audio.bell(0.4, 7, 349); this.started = true; this.ui.mode('cinema'); this.enter(0); const s = SHOTS.foothills[0], c = this.camera.position.clone(), l = this.cam.look.clone(), fov = this.camera.fov; this.playChapter(0); // ease from wherever the title camera is
    const p = this.cam.tracks.foothills, orig = p.sample; const b = { k: 1 }; p.sample = (tt, a, q) => { const r = orig.call(p, tt, a, q); a.addScaledVector(c.clone().sub(new THREE.Vector3(...s.p)), b.k); q.addScaledVector(l.clone().sub(new THREE.Vector3(...s.l)), b.k); r.fov += (fov - s.fov) * b.k; return r; }; gsap.to(b, { k: 0, duration: 7, ease: 'sine.inOut', onComplete: () => (p.sample = orig) }); }

  // ---- film
  playChapter(i, from = 0) {
    this.mode = 'cinema'; this.nav.enable(false); this.ending = false; this.ui.final(false); this.ui.mode('cinema'); this.ui.paused(false); this.enter(i);
    this.cam.play(CHAPTERS[i].id, { from, onKey: (k) => { if (k.cap && !k.final) this.ui.caption(k.cap); this.ui.show(k.ui !== 'hide'); document.documentElement.classList.toggle('still', k.ui === 'hide' && !k.hill); }, onDone: () => { if (i === 5) this.finish(); else this.grace(i, () => this.playChapter(i + 1)); } });
  }
  // ---- scenes of grace: one after each chapter of the film, or on first reaching the next chapter on foot
  grace(k, then, asked) {
    if (!asked && !this.graceOn) return then(); const g = GRACE[k], root = document.documentElement; if (this.switching) return;
    this.graceSeen.add(k); this.nav.enable(false); this.ui.caption('');
    const end = () => { if (this.graceEnd !== end) return; this.graceEnd = null; this.ui.caption(''); this.audio.hush(); this.veil(() => { this.sm.grace.hide(); this.scene = null; this.cam.stop(); root.classList.remove('grace'); this.ui.grace(null); this.audio.setZone(CHAPTERS[this.chapter].id, 3); then(); }, 0.9); };
    const part = (i) => { this.part = i; this.cam.play(partId(k, i), { onKey: (q) => { if (q.sound) this.audio.bell(0.3, 8, 392); if (q.cap) this.ui.caption(q.cap, 5.4); }, onDone: () => { if (this.graceEnd !== end) return; if (i + 1 < g.parts.length) this.veil(() => { if (this.graceEnd === end) { this.sm.grace.update(0, i + 1); part(i + 1); } }, 0.8); else end(); } }); };
    this.veil(() => { this.scene = k; this.graceEnd = end; this.ending = false; this.ui.final(false); root.classList.remove('still'); root.classList.add('grace'); this.sm.grace.show(k); this.sm.grace.update(0, 0); this.ui.grace(g); this.audio.setZone('grace', 3); this.audio.bell(0.34, 9, 294); this.audio.swell(g.parts.flat().reduce((a, q) => a + q.t, 0) / this.pace + 3); part(0); }, 1.1);
  }
  // the whole route from the air, then back to exactly where the visitor was
  flight() {
    if (this.switching || this.scene != null || !this.started || this.cam.active === 'flight') return; const n = this.nav, was = { walk: this.mode === 'walk', i: this.chapter, t: this.ending ? 0 : this.cam.state.t, p: this.camera.position.clone(), yaw: n.yaw, pitch: n.pitch, y: n.y, fov: n.fov };
    this.veil(() => { n.enable(false); this.mode = 'cinema'; this.ending = false; this.ui.final(false); this.ui.caption(''); this.ui.mode('cinema'); this.ui.paused(false); this.ui.show(false); document.documentElement.classList.remove('still');
      this.cam.play('flight', { onKey: (k) => { if (k.cap) this.ui.caption(k.cap); }, onDone: () => this.veil(() => { this.ui.caption(''); this.chapter = was.i; this.enter(was.i); if (!was.walk) return this.playChapter(was.i, was.t); this.cam.stop(); this.mode = 'walk'; this.camera.position.copy(was.p); this.ui.mode('walk'); this.ui.show(true); n.enable(true); n.yaw = n.ty = was.yaw; n.pitch = n.tp = was.pitch; n.y = was.y; n.fov = was.fov; n.update(0.001); }, 1.2) }); }, 1.0);
  }
  skipGrace() { this.graceEnd?.(); }
  // from the list in Settings: play one, then carry on from exactly here
  showGrace(k) {
    if (this.switching || this.scene != null || !this.started) return; const i = this.chapter;
    if (this.mode === 'walk') return this.graceWalk(k, true); const t = this.ending ? null : this.cam.state.t; this.grace(k, () => { if (t == null) { this.playChapter(5, this.cam.tracks.sanctum.dur - 0.05); } else this.playChapter(i, t); }, true);
  }
  graceWalk(k, asked) { const p = this.camera.position.clone(), n = this.nav, yaw = n.yaw, pitch = n.pitch, y = n.y, fov = n.fov, title = CHAPTERS[this.chapter].title; this.grace(k, () => { this.camera.position.copy(p); this.ui.mode('walk'); this.ui.show(true); n.enable(true); n.yaw = n.ty = yaw; n.pitch = n.tp = pitch; n.y = y; n.fov = fov; n.update(0.001); if (!asked) this.ui.caption(title, 3.6); }, asked); }
  finish() { this.ending = true; this.ui.caption(''); this.ui.final(true); this.audio.bell(0.3, 10, 294); }
  cinema() { // join the film at the nearest shot to where the visitor stands
    const tr = this.cam.tracks[CHAPTERS[this.chapter].id], p = this.camera.position; let best = 0, bd = 1e9; tr.keys.forEach((k, i) => { if (i === tr.keys.length - 1) return; const d = Math.hypot(k.p[0] - p.x, k.p[1] - p.y, k.p[2] - p.z); if (d < bd) { bd = d; best = i; } }); this.veil(() => this.playChapter(this.chapter, tr.T[best]), bd > 12 ? 0.9 : 0.5);
  }
  togglePause() { if ((this.mode !== 'cinema' && this.scene == null) || this.switching || !this.cam.tween || this.ending) return; const p = !this.cam.paused; this.cam.pause(p); this.ui.paused(p); }

  // ---- walking
  requestExplore() { if (this.started && this.scene == null && !this.story.current && this.mode === 'cinema') this.explore(); }
  explore() {
    if (this.switching) return; const p = this.camera.position, g = groundH(p.x, p.z), low = p.y - g < 5 && p.y > g + 0.6, wasEnd = this.ending; this.ending = false; this.ui.final(false); this.ui.caption(''); document.documentElement.classList.remove('still');
    const go = (x, z, look) => { this.cam.stop(); this.mode = 'walk'; if (look) this.nav.placeAt(x, z, look); this.nav.enable(true); if (look) { this.nav.yaw = this.nav.ty = Math.atan2(-(look[0] - x), -(look[2] - z)); } this.ui.mode('walk'); this.ui.show(true); };
    if (low || wasEnd) { const q = { x: p.x, z: p.z }; collide(q); this.camera.position.x = q.x; this.camera.position.z = q.z; go(); } else { const s = CHAPTERS[this.chapter].start; this.veil(() => go(s.p[0], s.p[1], s.look)); }
  }
  goto(i) { if (i > this.unlocked) return; const s = CHAPTERS[i].start; this.ending = false; this.ui.final(false); this.ui.caption(''); if (this.mode === 'cinema') this.veil(() => this.playChapter(i)); else this.veil(() => { this.nav.placeAt(s.p[0], s.p[1], s.look); this.enter(i); }); }
  next() { if (this.chapter < 5) { this.unlock(this.chapter + 1); this.goto(this.chapter + 1); } }
  replay() { this.veil(() => this.playChapter(0), 1.6); }
  // a breath of darkness between distant places
  veil(fn, d = 0.9) { if (this.switching) return; this.switching = true; gsap.killTweensOf(this.sm, 'fade'); gsap.to(this.sm, { fade: 1, duration: d, ease: 'sine.in', onComplete: () => { fn(); this.cam.update(0); this.sm.frame(0.001, true); this.switching = false; gsap.to(this.sm, { fade: 0, duration: d * 1.5, ease: 'sine.out' }); } }); }

  follow() { // chapter follows position when walking, and the film's own chapter when watching
    let i = this.chapter; const z = this.camera.position.z, C = CHAPTERS; if (this.mode === 'walk') { i = 0; C.forEach((c, k) => { if (z < c.z) i = k; }); if (i !== this.chapter) { const on = i === this.chapter + 1 && !this.graceSeen.has(i - 1) && this.graceOn && !this.switching && !this.story.current; this.enter(i, !on); if (on) return this.graceWalk(i - 1); } }
    if (this.cam.active?.endsWith('flight')) { i = 0; C.forEach((c, k) => { if (z < c.z && k < 5) i = k; }); if (i !== this.chapter) { this.chapter = i; this.ui.chapter(i); this.audio.setZone(C[i].id); } }
    let f; if (this.mode === 'cinema' && !this.cam.active?.endsWith('flight')) { const tr = this.cam.tracks[C[i].id]; f = this.cam.state.t / tr.dur; } else { const a = C[i].z, b = C[i + 1]?.z ?? -566; f = (a - z) / (a - b); } this.ui.route.set(i, f, this.unlocked);
    const target = i === 2 && this.mode === 'cinema' ? Math.min(1.1, Math.max(0, (f - 0.13) * 1.55)) * (f > 0.93 ? (1 - f) / 0.07 : 1) : i === 2 ? 0.55 : 0; G.uSerp.value += (target - G.uSerp.value) * 0.03;
  }
  enter(i, announce) { this.chapter = i; this.unlock(i); this.ui.chapter(i); this.audio.setZone(CHAPTERS[i].id); this.ui.route.set(i, 0, this.unlocked); if (announce) this.ui.caption(CHAPTERS[i].title, 3.6); }
  unlock(i) { if (i > this.unlocked) { this.unlocked = i; store.set('unlocked', i); } }
  onStory(open) { if (this.scene != null) return; if (open) $('toast').classList.remove('on'); if (this.mode === 'cinema' && !this.ending) { this.cam.pause(open); this.ui.paused(open); } this.nav.keys.clear(); }
  setPace(v) { this.pace = v; this.cam.setSpeed(v); this.nav.speed = 3.4 * v; }
  async setQuality(k) {
    this.picked = true;
    if (!!PRESETS[k].lite !== this.sm.lite) { this.quality = k; this.ui.toast('Reloading to change the picture.'); await store.set('settings', { quality: k, picked: true, look: this.sm.look, full: this.full, grace: this.graceOn, invert: this.invert, pace: this.pace, vol: { ...this.audio.vol } }); setTimeout(() => location.reload(), 700); return; }
    this.quality = k; this.sm.setQuality(k); this.save(); this.ui.toast('Sharpness, light and shadow changed now. Forest and stone detail follow on the next visit.'); }
  save() { store.set('settings', { quality: this.quality, picked: this.picked, look: this.sm.look, full: this.full, grace: this.graceOn, invert: this.invert, pace: this.pace, vol: { ...this.audio.vol } }); }
}
App.prototype.ground = groundH;
App.prototype.awake = awake; keepAwake();
const app = (globalThis.__tirumala = new App());
app.boot().catch((e) => { console.error(e); app.loading.fail('Something went wrong while preparing the journey. Reload the page to try again.'); });
