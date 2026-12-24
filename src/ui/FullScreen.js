// Full screen from the first click. Browsers only allow it from a click, tap or key press, and
// iPhones do not offer it to web pages at all, so every call here may be refused and that is fine.
const el = document.documentElement;
export const canFill = !!(el.requestFullscreen || el.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export async function fill() { if (!canFill || isFull()) return isFull(); try { await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen()); return true; } catch { return false; } }
// Used on entry: if the browser refuses the first time, try again on the next few clicks, then let it be.
export async function fillSoon(tries = 3) {
  if (!canFill || (await fill()) || tries <= 1) return;
  setTimeout(() => addEventListener('click', () => fillSoon(tries - 1), { once: true })); // not within the same click
}
export async function leave() { if (!isFull()) return; try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch { /* already out */ } }
export const toggle = () => (isFull() ? leave() : fill());
export const onChange = (f) => { document.addEventListener('fullscreenchange', f); document.addEventListener('webkitfullscreenchange', f); };
