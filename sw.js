const PREFIX = 'numbers-kingdom-' + self.registration.scope;
const CACHE = PREFIX + 'v1';
const ASSETS = ['./index.html', './game.js', './questions.js', './translations.js',
  './style.css', './tap.wav', './manifest.json', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX + 'v') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(req.url);
    if (url.pathname === new URL(self.registration.scope).pathname) url.pathname += 'index.html';
    const cached = await cache.match(url.href, {ignoreSearch: true});
    return cached || fetch(req);
  })());
});
