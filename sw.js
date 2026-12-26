const PREFIX = 'numbers-kingdom-' + self.registration.scope;
const CACHE = PREFIX + 'v4';
const ASSETS = ['./index.html', './game.js?v=4', './questions.js', './translations.js',
  './device-check.js', './style.css?v=3', './tap.wav', './manifest.json', './icon-512.png',
  ...Array.from({length: 11}, (_, n) => './sounds/he-' + n + '.mp3')];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX + 'v') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

// A media player can probe a few bytes before requesting the full clip.
// Serve those ranges locally too, including when the tablet is offline.
async function audioRange(response, range) {
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!match) return response;
  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  }
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type'),
      'Accept-Ranges': 'bytes',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Content-Length': String(end - start + 1)
    }
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const url = new URL(req.url);
    if (url.pathname === new URL(self.registration.scope).pathname) url.pathname += 'index.html';
    const cached = await cache.match(url.href, {ignoreSearch: true});
    if (cached && req.headers.has('Range') && /\.(mp3|wav)$/.test(url.pathname)) {
      return audioRange(cached, req.headers.get('Range'));
    }
    return cached || fetch(req);
  })());
});
