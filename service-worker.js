// Anvix offline support: pages, games and icons are saved on first visit and work without internet.
const CACHE = 'manux-v235';
const FILES = ['./', './index.html', './games.html', './manifest.json','./manifest-v10.json', './icon-192.png?v=12', './icon-512.png?v=12', './me.jpg','./updates.html','./settings.html','./settings-icon.webp','./settings-icon-lg.webp','./kingdom-defense.html','./qr.html','./tools.html','./nexora.html','./nexora.jpg','./404.html','./nexora-config.js','./nexora-more.js','./nexora-ref.js','./og-image.jpg','./slide.css','./slide.js','./max-orb.webp','./pal-index.js','./pal-bot.webp','./nexora-3d.js','./g3d.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // add each file on its own so one missing file never breaks the install
      Promise.all(FILES.map((f) => cache.add(f).catch(() => null)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) =>
          hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())
        )
      )
  );
});
