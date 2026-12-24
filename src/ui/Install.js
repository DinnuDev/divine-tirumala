// Installing as an app. A button is shown only when the browser can really install; where installing
// is done from the browser's own menu (Safari), the steps are shown instead.
let offer = null; const watchers = [], tell = () => watchers.forEach((f) => f());
export const installed = () => ['standalone', 'fullscreen', 'minimal-ui'].some((m) => m !== 'fullscreen' && matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
if (__INSTALLABLE__) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; tell(); });
  addEventListener('appinstalled', () => { offer = null; tell(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && import.meta.env.PROD) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Offline use is not available', e)));
}
export const canInstall = () => !!offer;
export async function install() { const e = offer; if (!e) return false; offer = null; tell(); e.prompt(); const { outcome } = await e.userChoice; return outcome === 'accepted'; }
export function steps() {
  if (!__INSTALLABLE__ || installed()) return ''; const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return 'To install: open the Share menu, then choose Add to Home Screen.';
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return 'To install: in the File menu, choose Add to Dock.';
  return '';
}
export const onInstall = (f) => { watchers.push(f); f(); };
