// Service worker. vite.config.js copies this to sw.js and fills in the file list and version.
// The page itself comes from the network when there is one, so updates arrive on the next visit;
// hashed files come from the cache. With no connection, the last visited version runs whole.
const FILES = __FILES__, CACHE = 'tirumala-__VERSION__';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('tirumala-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const fresh = () => fetch(r).then((a) => { if (a.ok && a.status === 200) { const copy = a.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(r.mode === 'navigate' ? './' : r, copy))); } return a; });
  if (r.mode === 'navigate') {
    if (u.pathname !== new URL('./', self.registration.scope).pathname && !u.pathname.endsWith('/index.html')) return;
    e.respondWith(fresh().catch(async () => (await caches.match('./')) ?? Response.error()));
  } else e.respondWith(caches.match(r, { ignoreSearch: true }).then((a) => a ?? fresh()));
});
