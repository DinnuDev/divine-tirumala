// Small lamp-like markers anchored to places. They appear on approach and open a story.
import * as THREE from 'three';
import { HOTSPOTS } from '../data/journey.js';
import { STORIES } from '../data/puranicStories.js';

export class Hotspots {
  constructor(camera, app) {
    this.camera = camera; this.app = app; this.root = document.getElementById('hotspots'); this.v = new THREE.Vector3(); this.near = null;
    this.items = HOTSPOTS.map((h) => { const b = document.createElement('button'); b.className = 'spot'; b.type = 'button'; const s = STORIES[h.id]; const l = document.createElement('span'); l.textContent = s.title; b.append(document.createElement('i'), l); b.setAttribute('aria-label', 'Story: ' + s.title); b.addEventListener('click', () => app.story.open(h.id)); b.style.display = 'none'; this.root.append(b); return { ...h, b, s, a: 0, on: false, pos: new THREE.Vector3(...h.p) }; });
  }
  update(dt, show) {
    const c = this.camera, W = innerWidth, H = innerHeight; let best = null, bd = 1e9;
    for (const h of this.items) {
      const d = h.pos.distanceTo(c.position), inZone = (!h.zone || (c.position.z < h.zone[0] && c.position.z > h.zone[1])) && (!h.band || (c.position.z < 440 && c.position.z > h.band[1] && (c.position.y > 128 || Math.abs(c.position.z - 62) < 13)));
      this.v.copy(h.pos).project(c); const vis = show && inZone && d < h.r && this.v.z < 1 && Math.abs(this.v.x) < 0.93 && Math.abs(this.v.y) < 0.86, x = (this.v.x * 0.5 + 0.5) * W, y = (0.5 - this.v.y * 0.5) * H;
      h.a += ((vis ? 1 : 0) - h.a) * Math.min(1, dt * 4); const on = h.a > 0.02; if (on !== h.on) { h.on = on; h.b.style.display = on ? '' : 'none'; } h.b.tabIndex = vis ? 0 : -1; if (!on) continue;
      const near = d < h.r * 0.5 || h.hill; h.b.classList.toggle('near', near); h.b.style.opacity = h.a.toFixed(2); h.b.style.pointerEvents = vis ? '' : 'none'; if (vis || h.a > 0.3) h.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
      if (vis) { const sc = h.hill ? 60 + Math.hypot(this.v.x, this.v.y) * 120 : d; if (sc < bd) { bd = sc; best = h; } }
    }
    if (best?.id !== this.near?.id) { this.near = best; this.app.ui.nearby(best ? best.s : null, best?.id); }
  }
}
