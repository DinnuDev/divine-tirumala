import { CHAPTERS } from '../data/journey.js';
import { GRACE } from '../data/graceScenes.js';
import { PRESETS, isMobile } from '../core/quality.js';
import { LOOKS } from '../scene/ColorGrade.js';
import { canFill, isFull, fill, leave, toggle, onChange } from './FullScreen.js';
import { canInstall, install, installed, onInstall, steps } from './Install.js';
import { JourneyProgress } from './JourneyProgress.js';

const $ = (i) => document.getElementById(i);
export class Interface {
  constructor(app) {
    this.app = app; this.root = document.documentElement; this.root.classList.toggle('touch', isMobile); this.route = new JourneyProgress(app); const A = app.audio;
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'pen') this.root.classList.toggle('touch', e.pointerType === 'touch' || (isMobile && e.pointerType !== 'mouse')); }, true);
    $('b-sound').onclick = async () => { if (!A.ready) { await A.start(); A.setMuted(false); } else A.setMuted(!A.muted); app.save(); this.syncSound(); };
    $('b-mode').onclick = () => (app.mode === 'cinema' ? app.explore() : app.cinema()); $('b-pause').onclick = () => app.togglePause(); $('next').onclick = () => app.next(); $('b-set').onclick = () => this.settings(!this.open); $('settings').querySelector('.x').onclick = () => { this.settings(false); $('b-set').focus(); }; $('near').onclick = () => app.story.open(this.nearId); $('replay').onclick = () => app.replay(); $('wander').onclick = () => app.explore();
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.open) this.settings(false); if (e.target.closest?.('input') || e.ctrlKey || e.metaKey) return; if (!app.started) return; const k = e.key.toLowerCase(); if (app.scene != null && 'ce'.includes(k)) return; if (k === 'm') $('b-sound').click(); else if (k === 'f' && canFill) $('b-full').click(); else if (k === 'c') $('b-mode').click(); else if (k === 'e' && this.nearId && !app.story.current) app.story.open(this.nearId); else if (k === ' ' && (app.mode === 'cinema' || app.scene != null) && e.target.tagName !== 'BUTTON') { e.preventDefault(); app.togglePause(); } });
    addEventListener('pointermove', () => this.wake()); addEventListener('pointerdown', () => this.wake()); addEventListener('keydown', () => this.wake());
    const q = $('quality'); for (const k in PRESETS) { const l = document.createElement('label'), r = document.createElement('input'); r.type = 'radio'; r.name = 'quality'; r.id = 'q-' + k; r.value = k; r.onchange = () => app.setQuality(k); l.append(r, PRESETS[k].label); q.append(l); }
    const lk = $('look'); lk.hidden = app.sm.lite; for (const k in LOOKS) { const l = document.createElement('label'), r = document.createElement('input'); r.type = 'radio'; r.name = 'look'; r.id = 'l-' + k; r.onchange = () => { app.sm.look = k; app.save(); }; l.append(r, LOOKS[k].label); lk.append(l); }
    const range = (id, get, set, fmt) => { const e = $(id), o = document.querySelector(`label[for=${id}] output`); this.ranges ??= []; const sync = () => { e.value = get(); o.textContent = fmt(+e.value); }; this.ranges.push(sync); e.oninput = () => { set(+e.value); o.textContent = fmt(+e.value); app.save(); }; }; const pc = (v) => Math.round(v * 100) + '%';
    range('s-pace', () => app.pace, (v) => app.setPace(v), (v) => v.toFixed(1) + '\u00d7'); for (const k of ['master', 'ambient', 'music']) range('s-' + k, () => A.vol[k], (v) => { A.vol[k] = v; A.applyVol(); }, pc);
    $('s-lock').onchange = (e) => { app.nav.lockMode = e.target.checked; if (e.target.checked) { this.settings(false); if (app.mode !== 'walk') app.explore(); this.toast('Click the view to look with the mouse. Press Esc to release it.'); } };
    const full = $('b-full'), box = $('s-full'), sync = () => { full.classList.toggle('on', isFull()); full.setAttribute('aria-label', isFull() ? 'Leave full screen' : 'Full screen'); };
    if (canFill) { full.onclick = async () => { const was = isFull(); await toggle(); if (!was && !isFull()) this.toast('This window does not allow full screen. Open the page in its own tab.'); }; box.onchange = () => { app.full = box.checked; app.save(); app.full ? fill() : leave(); }; onChange(sync); sync(); } else { full.hidden = true; box.closest('label').hidden = true; }
    const inv = $('s-invert'), gr = $('s-grace'); inv.onchange = () => { app.invert = app.nav.invert = inv.checked; app.save(); }; gr.onchange = () => { app.graceOn = gr.checked; app.save(); };
    { const b = document.createElement('button'); b.type = 'button'; b.className = 'scene'; b.id = 'fly'; b.textContent = 'Fly the whole route'; b.onclick = () => { this.settings(false); app.flight(); }; $('scenes').before(b); }
    GRACE.forEach((g, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'scene'; b.textContent = g.title; b.onclick = () => { this.settings(false); app.showGrace(k); }; $('scenes').append(b); }); $('skipgrace').onclick = () => app.skipGrace();
    const how = $('howto'), ask = async () => { if (await install()) this.toast('Installed. Open Tirumala from your apps.'); }; $('install0').onclick = $('install1').onclick = ask;
    onInstall(() => { const on = canInstall() && !installed(), t = steps(); $('install0').hidden = $('install1').hidden = !on; how.textContent = t; how.hidden = !t; });
    this.syncSound();
  }
  grace(g) { const c = $('gracecard'); c.classList.toggle('on', !!g); $('skipgrace').hidden = !g; if (g) { c.querySelector('h2').textContent = g.title; c.querySelector('.src').textContent = g.src; this.settings(false); } this.apply(); }
  syncSettings() { this.ranges.forEach((f) => f()); $('q-' + this.app.quality).checked = true; $('l-' + this.app.sm.look).checked = true; $('s-lock').checked = this.app.nav.lockMode; $('s-full').checked = this.app.full; $('s-invert').checked = this.app.invert; $('s-grace').checked = this.app.graceOn; }
  syncSound() { const off = !this.app.audio.ready || this.app.audio.muted; $('b-sound').classList.toggle('muted', off); $('b-sound').setAttribute('aria-label', off ? 'Turn sound on' : 'Turn sound off'); }
  settings(on) { this.open = on; if (on) $('toast').classList.remove('on'); const s = $('settings'); s.classList.toggle('on', on); s.inert = !on; $('b-set').setAttribute('aria-expanded', on); if (on) { this.syncSettings(); this.show(true); } }
  show(on) { this.wanted = on; this.apply(); }
  apply() { const on = this.app.started && this.app.scene == null && !this.app.ending && (this.wanted || this.open || this.awake); this.root.classList.toggle('ui-on', !!on); $('ui').inert = !on; }
  wake() { if (!this.app.started) return; this.awake = true; this.apply(); clearTimeout(this.wt); this.wt = setTimeout(() => { this.awake = false; this.apply(); }, 2600); }
  mode(m) { const film = m === 'cinema'; this.root.classList.toggle('film', film); this.root.classList.toggle('walking', !film); $('scene').classList.toggle('walk', !film); const b = $('b-mode'); b.lastElementChild.textContent = film ? 'Walk freely' : 'Watch the film'; b.setAttribute('aria-label', film ? 'Leave the film and walk freely' : 'Watch the film from here'); $('hint').textContent = film ? 'Playing as a film. Press a movement key to walk.' : isMobile ? 'Left pad to walk, drag to look.' : 'WASD or arrows to walk, drag to look, Shift to hurry.'; if (!film && isMobile && !this.told) { this.told = true; this.toast('Use the pad to walk and drag to look around.'); } }
  paused(p) { $('b-pause').classList.toggle('paused', p); $('b-pause').setAttribute('aria-label', p ? 'Resume the film' : 'Pause the film'); }
  chapter(i, place) { const c = CHAPTERS[i], w = $('where'); w.querySelector('.ch').textContent = c.title; w.querySelector('.pl').textContent = place ?? c.place; const n = CHAPTERS[i + 1]; $('next').textContent = n ? 'Onward to ' + n.title.replace(/^The /, 'the ') : ''; $('next').hidden = !n; }
  nearby(s, id) { this.nearId = id; const n = $('near'); n.hidden = !s; if (s) n.lastElementChild.textContent = s.title; }
  caption(t, hold = 5.2) { const c = $('caption'); clearTimeout(this.ct); if (!t) return c.classList.remove('on'); const go = () => { c.firstElementChild.textContent = t; requestAnimationFrame(() => c.classList.add('on')); this.ct = setTimeout(() => c.classList.remove('on'), hold * 1000); }; if (c.classList.contains('on')) { c.classList.remove('on'); this.ct = setTimeout(go, 900); } else go(); }
  final(on) { const f = $('final'); f.classList.toggle('on', on); f.inert = !on; this.apply(); }
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 4200); }
}
