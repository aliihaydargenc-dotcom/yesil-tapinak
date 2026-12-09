const CACHE = '__PRECACHE_NAME__';
const PRECACHE = __PRECACHE_ENTRIES__;
const APP_SHELL = new URL('index.html', self.registration.scope).href;
const LOCAL_FILES = new Set(PRECACHE.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    PRECACHE.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('yesil-tapinak-pwa-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' &&
      (url.pathname === new URL(self.registration.scope).pathname || url.pathname === new URL(APP_SHELL).pathname)) {
    // Let the network serve updates or a rollback; keep this worker’s shell for offline use.
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(APP_SHELL)) || Response.error();
    }));
    return;
  }
  if (!LOCAL_FILES.has(url.href)) return;
  if (url.pathname.endsWith('/pwa.js') || url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) || Response.error();
    }));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || fetch(request)));
});
