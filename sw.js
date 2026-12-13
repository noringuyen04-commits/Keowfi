// Keowfi service worker: lets the app install, open offline and show notifications.
const V = 'keowfi-v2';
const FILES = ['./', './app.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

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
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res.ok && new URL(r.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(V).then(c => c.put(r, copy));
        }
        return res;
      })
      .catch(() => caches.match(r).then(m => m || caches.match('./app.html')))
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
