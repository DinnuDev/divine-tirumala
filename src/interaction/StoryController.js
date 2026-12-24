// Opens the story sheet and keeps track of what has been read.
import { STORIES } from '../data/puranicStories.js';
import { store } from '../assets/AssetManager.js';

const KIND = { scripture: 'Scriptural narrative', tradition: 'Devotional tradition' };
export class StoryController {
  constructor(app) {
    this.app = app; this.el = document.getElementById('story'); this.read = new Set(); store.get('read').then((r) => r?.forEach((x) => this.read.add(x)));
    this.el.querySelector('.x').addEventListener('click', () => this.close()); addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.current) this.close(); });
  }
  open(id) {
    const s = STORIES[id]; if (!s) return; this.back = document.activeElement; this.current = id; const q = (c) => this.el.querySelector(c), set = (c, t) => { const n = q(c); n.textContent = t ?? ''; n.closest('[data-row]')?.toggleAttribute('hidden', !t); };
    set('.te', s.te); set('h2', s.title); set('.meaning', s.meaning); set('.tale', s.story); set('.kind', KIND[s.kind]); set('.src', s.source); set('.hist', s.history); set('.lookat', s.look);
    this.el.classList.add('on'); this.el.inert = false; this.el.querySelector('.body').scrollTop = 0; this.app.onStory(true); this.app.audio.bell(0.16, 2.4); q('.x').focus({ preventScroll: true }); this.read.add(id); store.set('read', [...this.read]);
  }
  close() { this.el.classList.remove('on'); this.el.inert = true; this.current = null; this.app.onStory(false); if (this.back?.isConnected) this.back.focus({ preventScroll: true }); }
}
