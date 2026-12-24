// Keowfi service worker: lets the app install, open offline and show notifications.
const V = 'keowfi-v4';
const FILES = ['./', './index.html', './app.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './font_jakarta.woff2', './font_jakarta_ext.woff2', './font_jakarta_vi.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (so updates arrive), cache as the offline fallback.
// Videos and byte-range requests go straight to the network: they are large,
// and partial (206) responses cannot be stored in the cache.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range') || /\.(mp4|webm)(\?|$)/.test(r.url)) return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res.status === 200 && new URL(r.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(V).then(c => c.put(r, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match(new URL(r.url).pathname.endsWith('/') || /index\.html$/.test(r.url) ? './index.html' : './app.html') : undefined)))
  );
});

// Push messages from a server (used once a database is connected).
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { d = { title: 'Keowfi', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Keowfi', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'kw-order', data: { url: d.url || './app.html' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(cs => {
    const c = cs.find(x => x.url.includes('app.html'));
    return c ? c.focus() : clients.openWindow((e.notification.data && e.notification.data.url) || './app.html');
  }));
});
