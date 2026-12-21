/* Service worker de la plataforma: la app abre sin conexión con lo último que se vio.
   - Página, logo e íconos: red primero, copia guardada si no hay red.
   - datos/*.bin llevan ?v=<versión>: no cambian nunca, se guardan y se sirven desde la copia.
   - datos/indice.json y el script de Google (POST) siempre van a la red. */
const CACHE = 'af-plataforma-v1';
const BASE = ['plataforma.html', 'config.js', 'logo.png', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const propio = u.origin === location.origin, cdn = /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host);
  if (!propio && !cdn) return;
  if (propio && /\/datos\/indice\.json$/.test(u.pathname)) return;
  if (propio && /\/datos\/.+\.bin$/.test(u.pathname) && u.searchParams.has('v')) {
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { c.put(r, res.clone()); c.keys().then(ks => ks.forEach(k => { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) c.delete(k); })); } return res; }))));
    return;
  }
  e.respondWith(fetch(r).then(res => { if (res.ok && (propio || cdn)) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r, {ignoreSearch: propio}).then(m => m || Response.error())));
});
