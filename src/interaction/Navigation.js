// Exploration: WASD or arrow keys, drag or pointer-lock look, a touch stick, collisions and ground following.
import * as THREE from 'three';
import { groundH, pathX, collide } from '../core/layout.js';

export class Navigation {
  constructor(camera, el, app) {
    this.camera = camera; this.el = el; this.app = app; this.on = false; this.keys = new Set(); this.yaw = Math.PI; this.pitch = 0; this.ty = 0; this.tp = 0; this.vel = new THREE.Vector3(); this.speed = 3.4; this.eye = 1.68; this.bob = 0; this.y = 0; this.stick = { x: 0, y: 0 }; this.lockMode = false;
    addEventListener('keydown', (e) => { if (e.target.closest?.('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { if (k.startsWith('arrow') && this.on) e.preventDefault(); this.keys.add(k); if (k !== 'shift' && !this.on) app.requestExplore(); } });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); this.drag = null; });
    el.addEventListener('pointerdown', (e) => { if (!this.on) return; if (this.lockMode && e.pointerType === 'mouse' && !document.pointerLockElement) { try { Promise.resolve(el.requestPointerLock()).catch(() => this.lockFailed()); } catch { this.lockFailed(); } } this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointers cannot be captured */ } });
    el.addEventListener('pointermove', (e) => { if (!this.on) return; if (document.pointerLockElement === el) return this.turn(e.movementX, e.movementY, this.invert ? -0.0021 : 0.0021); if (this.drag?.id === e.pointerId) { this.turn(e.clientX - this.drag.x, e.clientY - this.drag.y, (e.pointerType === 'touch' ? 0.0052 : 0.0036) * (this.invert ? -1 : 1)); this.drag.x = e.clientX; this.drag.y = e.clientY; } });
    const up = (e) => { if (this.drag?.id === e.pointerId) this.drag = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { if (this.on) { e.preventDefault(); this.fov = THREE.MathUtils.clamp((this.fov ?? 58) + Math.sign(e.deltaY) * 2.5, 28, 66); } }, { passive: false });
    this.buildStick();
  }
  lockFailed() { this.lockMode = false; this.app.ui.toast('This window does not allow mouse capture. Drag to look around instead.'); this.app.ui.syncSettings(); }
  buildStick() {
    const s = document.getElementById('stick'), k = s.firstElementChild; let id = null; const R = 44;
    const mv = (e) => { const b = s.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, l = Math.hypot(x, y), m = Math.min(1, R / (l || 1)); this.stick.x = (x * m) / R; this.stick.y = (y * m) / R; k.style.transform = `translate(${x * m}px,${y * m}px)`; };
    s.addEventListener('pointerdown', (e) => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); }); const end = () => { id = null; this.stick.x = this.stick.y = 0; k.style.transform = ''; }; s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
  }
  turn(dx, dy, k) { this.ty -= dx * k; this.tp = THREE.MathUtils.clamp(this.tp - dy * k, -1.25, 1.35); }
  enable(on) {
    this.on = on; this.vel.set(0, 0, 0); if (!on) { if (document.pointerLockElement) document.exitPointerLock(); return; }
    const d = this.camera.getWorldDirection(new THREE.Vector3()); this.yaw = this.ty = Math.atan2(-d.x, -d.z); this.pitch = this.tp = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)); this.y = this.camera.position.y; this.fov = 58;
  }
  placeAt(x, z, look) { const y = groundH(x, z) + this.eye; this.camera.position.set(x, y, z); this.y = y; if (look) { const dx = look[0] - x, dy = look[1] - y, dz = look[2] - z; this.yaw = this.ty = Math.atan2(-dx, -dz); this.pitch = this.tp = Math.atan2(dy, Math.hypot(dx, dz)); } this.vel.set(0, 0, 0); this.fov = 58; }
  update(dt) {
    if (!this.on) return; const K = this.keys, c = this.camera, p = c.position; const has = (...a) => a.some((k) => K.has(k));
    let f = (has('w', 'arrowup') ? 1 : 0) - (has('s', 'arrowdown') ? 1 : 0) - this.stick.y, r = (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0) + this.stick.x; const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
    const e = 1 - Math.exp(-dt * 14); this.yaw += (this.ty - this.yaw) * e; this.pitch += (this.tp - this.pitch) * e;
    const sp = this.speed * (K.has('shift') ? 2.6 : 1), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), tx = (-sy * f + cy * r) * sp, tz = (-cy * f - sy * r) * sp, a = 1 - Math.exp(-dt * (l > 0.05 ? 5 : 8)); this.vel.x += (tx - this.vel.x) * a; this.vel.z += (tz - this.vel.z) * a;
    const n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.3)), ox = p.x, oz = p.z;
    for (let i = 0; i < n; i++) { const px = p.x, pz = p.z; p.x += (this.vel.x * dt) / n; p.z += (this.vel.z * dt) / n; collide(p); this.bounds(p); // refuse cliffs
      const g0 = groundH(px, pz), g1 = groundH(p.x, p.z), run = Math.hypot(p.x - px, p.z - pz); if (g1 - g0 > Math.max(0.55, run * 1.5) || g0 - g1 > Math.max(0.95, run * 1.9)) { p.x = px; p.z = pz; this.vel.multiplyScalar(0.4); } }
    const moved = Math.hypot(p.x - ox, p.z - oz), gy = groundH(p.x, p.z); this.y += (gy + this.eye - this.y) * (1 - Math.exp(-dt * 9)); this.bob += moved * 3.9; const amp = Math.min(1, moved / dt / 3) * 0.026 || 0; p.y = this.y + Math.sin(this.bob) * amp;
    const st = Math.floor(this.bob / (Math.PI * 2)); if (st !== this.ls && moved > 0.001) { this.ls = st; this.app.audio.step(p.z < -424 || Math.abs(p.x - pathX(p.z)) < 3.4 ? 'stone' : 'earth'); }
    c.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); const fov = c.aspect < 1 ? this.fov + 10 : this.fov; if (Math.abs(fov - c.fov) > 0.05) { c.fov += (fov - c.fov) * (1 - Math.exp(-dt * 6)); c.updateProjectionMatrix(); }
  }
  bounds(p) { // stay within the crafted country around the route
    const cx = p.z < -395 ? 36 : pathX(p.z), w = p.z < -395 ? 92 : p.z > 445 ? 58 : 92; p.x = THREE.MathUtils.clamp(p.x, cx - w, cx + w); p.z = THREE.MathUtils.clamp(p.z, -640, 960);
  }
}
