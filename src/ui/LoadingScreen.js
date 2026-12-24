import { softwareDrawn } from '../core/quality.js';
import { fillSoon } from './FullScreen.js';

export class LoadingScreen {
  constructor() { this.el = document.getElementById('loading'); this.bar = this.el.querySelector('.bar'); this.fill = this.bar.firstElementChild; this.stage = document.getElementById('stage'); }
  // resolves after the browser has painted, so that each stage is visible while it runs
  step(p, text) { (this.times ??= []).push([Math.round(performance.now()), text]); this.fill.style.transform = `scaleX(${p})`; this.bar.setAttribute('aria-valuenow', Math.round(p * 100)); if (text) this.stage.textContent = text; return new Promise((r) => { const t = setTimeout(r, 80); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); }
  askSound(full) { this.bar.hidden = this.stage.hidden = true; const s = document.getElementById('sound'); s.hidden = false; document.getElementById('soft').hidden = !softwareDrawn(); document.getElementById('withsound').focus({ preventScroll: true }); return new Promise((ok) => { document.getElementById('withsound').onclick = () => { if (full) fillSoon(); ok(true); }; document.getElementById('nosound').onclick = () => { if (full) fillSoon(); ok(false); }; }); }
  hide() { this.el.classList.add('off'); this.el.inert = true; }
  fail(msg) { this.el.classList.remove('off'); this.el.inert = false; this.bar.hidden = this.stage.hidden = true; document.getElementById('sound').hidden = true; const f = document.getElementById('fail'); f.hidden = false; f.textContent = msg; }
}
