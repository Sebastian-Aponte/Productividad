const CACHE_NAME = 'cota-shell-v11';
const APP_SHELL = [
  new URL('./', self.location).href,
  new URL('./index.html', self.location).href,
  new URL('./apps/productividad/', self.location).href,
  new URL('./apps/finanzas/', self.location).href,
  new URL('./apps/notas/', self.location).href,
  new URL('./apps/fichas-estudio/', self.location).href,
  new URL('./apps/raiz/', self.location).href,
  new URL('./apps/selah/', self.location).href,
  new URL('./shared/cota-core.js', self.location).href,
  new URL('./manifest.webmanifest', self.location).href,
  new URL('./favicon.svg', self.location).href
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('cota-shell-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const appShell = await caches.match(new URL('./index.html', self.registration.scope).href);
          if (appShell) return appShell;
        }
        return Response.error();
      })
  );
});
