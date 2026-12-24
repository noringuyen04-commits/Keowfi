// Keowfi service worker: lets the app install, open offline and show notifications.
const V = 'keowfi-v5';
const FILES = ['./', './index.html', './app.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './font_jakarta.woff2', './font_jakarta_ext.woff2', './font_jakarta_vi.woff2',
  './favicon.png', './ui_rays.webp', './p_latte.webp', './p_flat.webp', './p_caramel.webp', './p_capp.webp', './p_americano.webp', './p_espresso.webp', './p_coldbrew.webp', './p_mocha.webp', './p_hotchoc.webp', './p_matcha.webp', './p_straw.webp', './p_hojicha.webp', './p_chai.webp', './p_peach.webp', './p_lemonade.webp', './p_croissant.webp', './p_roll.webp', './p_cardamom.webp', './p_cookie.webp', './p_muffin.webp', './p_almond.webp', './p_pistachio.webp', './p_banana.webp', './p_pie.webp', './ui_logo.webp', './ui_logow.webp', './ui_mascot.webp', './p_combo_fika.webp', './p_combo_cardamom.webp', './p_combo_iced.webp', './p_combo_joulu.webp', './p_frappe_caramel.webp', './p_frappe_strawberry.webp', './p_frappe_chocolate.webp', './p_frappe_coconut.webp', './p_runeberg.webp', './p_smoothie.webp', './p_smoothie_mango.webp', './p_smoothie_straw.webp', './p_smoothie_green.webp', './p_yogurt.webp', './p_bagel.webp', './p_ojuice.webp', './p_toastie.webp', './p_salmon.webp', './p_blacktea.webp', './p_sptea.webp', './p_cortado.webp', './p_hotlatte.webp', './p_tonic.webp', './p_lingon.webp', './p_kombucha.webp', './p_sparkling.webp', './p_joulu.webp', './p_gingerlatte.webp', './p_glogi.webp', './p_hero_latte.webp', './p_hero_straw.webp', './p_hero_croissant.webp', './p_hero_combo_fika.webp', './ui_rabo.webp', './ui_rabb.webp'];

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
  // Pictures and fonts: show the saved copy at once and refresh it in the background.
  if (new URL(r.url).origin === location.origin && /\.(webp|woff2)(\?|$)/.test(r.url)) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => {
      const f = fetch(r).then(res => { if (res.status === 200) c.put(r, res.clone()); return res; });
      if (m) { f.catch(() => {}); return m; }
      return f;
    })));
    return;
  }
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
