// Full screen from the first click. Browsers only allow it from a click, tap or key press, and
// iPhones do not offer it to web pages at all, so every call here may be refused and that is fine.
const el = document.documentElement;
export const canFill = !!(el.requestFullscreen || el.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export async function fill() { if (!canFill || isFull()) return isFull(); try { await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen()); return true; } catch { return false; } }
export async function leave() { if (!isFull()) return; try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch { /* already out */ } }
export const toggle = () => (isFull() ? leave() : fill());
export const onChange = (f) => { document.addEventListener('fullscreenchange', f); document.addEventListener('webkitfullscreenchange', f); };
