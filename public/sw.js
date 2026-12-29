const CACHE_NAME = 'pokeclasseur-cache-v4.3.0';
const IMAGE_CACHE = 'pokeclasseur-images-v1';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/manifest.json',
  '/fonts/dm-sans-latin.woff2',
  '/fonts/dm-sans-latin-ext.woff2',
  '/fonts/press-start-2p-latin.woff2',
  '/fonts/press-start-2p-latin-ext.woff2'
];

// Injecté automatiquement au build par vite.config.js
const BUILD_ASSETS = /*__PRECACHE_BUILD_ASSETS__*/ [];

const ALLOWED_IMAGE_ORIGINS = new Set([
  'https://assets.pokemon.com',
  'https://raw.githubusercontent.com',
  'https://play.pokemonshowdown.com',
  'https://archives.bulbagarden.net'
]);

self.addEventListener('install', (event) => {
  const assetsToCache = [...new Set([...STATIC_ASSETS, ...BUILD_ASSETS])];
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(assetsToCache))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME && name !== IMAGE_CACHE) {
              return caches.delete(name);
            }
            return null;
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isSelfOrigin = url.origin === self.location.origin;
  const isImageCdn = ALLOWED_IMAGE_ORIGINS.has(url.origin);

  // 0. PDFs lourds (/printables/*): laisser passer directement au réseau (ne pas saturer le cache PWA ni écraser /index.html)
  if (isSelfOrigin && (url.pathname.startsWith('/printables/') || url.pathname.endsWith('.pdf'))) {
    return;
  }

  // 1. Navigation HTML: Network-First (évite les chunks orphelins après déploiement)
  if (event.request.mode === 'navigate' && isSelfOrigin) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          }
          return networkResponse;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // 2. Images CDN externes: Cache-First avec support des réponses opaques (status === 0)
  if (isImageCdn) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse.ok || networkResponse.type === 'opaque') {
                cache.put(event.request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => new Response('', { status: 504, statusText: 'Offline' }));
        })
      )
    );
    return;
  }

  // 3. Assets applicatifs même origine (JS, CSS, fonts, icônes): Cache-First puis réseau
  if (isSelfOrigin) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkResponse;
        });
      })
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
