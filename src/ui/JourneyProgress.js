// The progress line is the route itself in profile: plain, stair, seven hills, forest, gopuram, dome.
import { CHAPTERS } from '../data/journey.js';

const D = [[0, 44], [14, 43], [18, 42], [22, 40], [31, 26], [34, 22], [36, 23], [38.5, 14], [40.5, 17], [42.5, 11], [44.5, 15], [46.5, 8], [48.5, 13], [50.5, 6], [52.5, 12], [54.5, 7], [56, 13], [58, 9], [60, 18], [66, 17], [72, 19], [79, 18], [80, 18], [80.5, 10], [81.4, 10], [81.8, 4], [84.2, 4], [84.6, 10], [85.5, 10], [86, 18], [92, 18], [92.6, 12], [94, 7], [95, 1], [96, 7], [97.4, 12], [98, 18], [100, 18]];
const X = [3, 22, 40, 62, 80, 95];
export class JourneyProgress {
  constructor(app) {
    this.app = app; const r = (this.el = document.getElementById('route')), d = 'M' + D.map((p) => p.join(' ')).join('L');
    r.innerHTML = `<svg viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true"><path class="all" vector-effect="non-scaling-stroke" d="${d}"/><clipPath id="rc"><rect x="-2" y="-9" height="70" width="0"/></clipPath><path class="done" clip-path="url(#rc)" vector-effect="non-scaling-stroke" d="${d}"/></svg><svg class="dot" aria-hidden="true"><circle class="me" r="4.500"/></svg>`.replace('4.500', '4.5'); this.rect = r.querySelector('rect'); this.dot = r.querySelector('circle');
    this.btn = CHAPTERS.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = X[i] + '%'; b.textContent = c.n; const e = document.createElement('em'); e.textContent = c.title; b.append(e); b.setAttribute('aria-label', `Chapter ${c.n}: ${c.title}`); b.onclick = () => app.goto(i); r.append(b); return b; });
  }
  set(ch, f, unlocked) { // f = fraction through the chapter
    const a = X[ch] - (ch ? 0 : 3), b = X[ch + 1] ?? 98, x = a + (b - a) * Math.min(1, Math.max(0, f)); this.rect.setAttribute('width', x + 2); let i = 0; while (i < D.length - 2 && D[i + 1][0] < x) i++; const [x0, y0] = D[i], [x1, y1] = D[i + 1], y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); this.dot.setAttribute('cx', x + '%'); this.dot.setAttribute('cy', y); this.btn.forEach((q, k) => { q.disabled = k > unlocked; q.toggleAttribute('aria-current', k === ch); if (k === ch) q.setAttribute('aria-current', 'step'); });
  }
}
