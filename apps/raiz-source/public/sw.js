const CACHE_NAME = 'raiz-app-shell-v5'
const appBase = new URL('./', self.registration.scope)
const appUrl = (path = '') => new URL(path, appBase).href
const appPath = new URL('./', appBase).pathname
const APP_SHELL = [
  appUrl('manifest.webmanifest'),
  appUrl('icon.svg'),
  appUrl('data/rvr1909.json'),
]

async function cacheAppShell() {
  const indexResponse = await fetch(appBase.href)
  if (!indexResponse.ok) {
    throw new Error(`No se pudo precargar la aplicación: HTTP ${indexResponse.status}.`)
  }

  const indexHtml = await indexResponse.clone().text()
  const assets = Array.from(
    indexHtml.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g),
    (match) => new URL(match[1], appBase).href,
  ).filter((url) => new URL(url).origin === appBase.origin)
  const cache = await caches.open(CACHE_NAME)
  await cache.put(appBase.href, indexResponse)
  await cache.addAll([...APP_SHELL, ...assets])

  const currentAssets = new Set(assets)
  const assetPath = new URL('assets/', appBase).pathname
  const staleAssets = (await cache.keys()).filter((request) => {
    const url = new URL(request.url)
    return url.pathname.startsWith(assetPath) && !currentAssets.has(request.url)
  })
  await Promise.all(staleAssets.map((request) => cache.delete(request)))
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([cacheAppShell(), self.skipWaiting()]),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith('raiz-') && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName)),
      ),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const requestUrl = new URL(request.url)

  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return

  if (request.mode === 'navigate' && requestUrl.pathname.startsWith(appPath)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseCopy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, responseCopy))
          }
          return response
        })
        .catch(async () => {
          const cachedPage = await caches.match(request)
          if (cachedPage) return cachedPage
          const appShell = await caches.match(appBase.href)
          if (!appShell) throw new Error('No se encontró la aplicación guardada para uso sin conexión.')
          return appShell
        }),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse
      return fetch(request).then((response) => {
        if (response.ok) {
          const responseCopy = response.clone()
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, responseCopy))
        }
        return response
      })
    }),
  )
})
