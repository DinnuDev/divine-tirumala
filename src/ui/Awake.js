// Keeps the screen from dimming, sleeping or locking while the site is open in front of the visitor.
// The browser drops the lock whenever the page is hidden and may refuse it (battery saver, or before the
// first tap on some phones), so it is asked for again on every return, tap or key press.
let lock = null, asking = false;
async function hold() {
  if (asking || (lock && !lock.released) || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  asking = true;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => setTimeout(hold, 1000)); } catch { /* refused for now; asked again below */ }
  asking = false;
}
export const awake = () => !!lock && !lock.released;
export function keepAwake() {
  hold(); document.addEventListener('visibilitychange', hold); document.addEventListener('fullscreenchange', hold);
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, hold, { passive: true });
  setInterval(hold, 15000);
}
