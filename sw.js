const CACHE = 'symphony-v26';
const FILES = [
  './', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png',
  './voice/index.json', './voice/m_gx.mp3', './voice/m_g0.mp3', './assets/objects/toy-rainbow.webp',
  ...['land-test', 'port-2'].flatMap(view => ['day','night'].map(time =>
    './assets/backgrounds/meadow-' + view + '-' + time + '.webp')),
  ...Array.from({ length: 34 }, (_, i) => './assets/objects/animal-' + String(i + 1).padStart(2, '0') + '.webp')
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (/^symphony-v\d+$/.test(key) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const path = request.url.slice(self.registration.scope.length);
    if (/^(assets|voice|snd)\//.test(path)) {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    try {
      const response = await fetch(request);
      if (response.status === 200) await cache.put(request, response.clone()).catch(() => {});
      return response;
    } catch {
      const hit = await cache.match(request, { ignoreSearch: true });
      if (hit) return hit;
      if (request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
