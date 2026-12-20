// Service worker FitTracker.
// __BUILD_ID__ est remplacé au déploiement (voir .github/workflows/deploy.yml).
const VERSION = '__BUILD_ID__'
const CACHE = `fittracker-${VERSION}`
const SCOPE = self.registration.scope
const NETWORK_TIMEOUT_MS = 4000

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll([
          SCOPE,
          `${SCOPE}manifest.webmanifest`,
          `${SCOPE}icons/icon-192.png`,
          `${SCOPE}icons/icon-512.png`,
          `${SCOPE}icons/apple-touch-icon.png`,
        ]),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// La page envoie la liste de ses fichiers au premier chargement (avant que le SW ne contrôle la page).
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'CACHE_URLS') return
  const urls = (event.data.urls || []).filter((u) => u.startsWith(SCOPE))
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(urls.map((u) => cache.add(u).catch(() => undefined)))),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (url.pathname.includes('/_next/static/')) {
    event.respondWith(cacheFirst(request))
  } else {
    event.respondWith(networkFirst(request))
  }
})

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS)),
    ])
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const hit = (await cache.match(request)) || (request.mode === 'navigate' ? await cache.match(SCOPE) : undefined)
    if (hit) return hit
    return fetch(request)
  }
}
