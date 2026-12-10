/* LUMEN · service worker для установки на домашний экран и офлайн-оболочки */
const VERSION = 'lumen-v2'
// пути считаем относительно scope, чтобы работать и из подкаталога (GitHub Pages)
const BASE = new URL('./', self.location).pathname
const shell = (path) => BASE + path.replace(/^\//, '')
const SHELL = ['/', 'index.html', 'favicon.svg', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'].map(shell)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL).catch(() => undefined))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  // навигация: сеть, при офлайне — закешированная оболочка (SPA-роутинг работает).
  // Ответы с ошибкой не кешируем, чтобы страница не «залипала» на битой сборке.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(VERSION).then((cache) => cache.put(shell('index.html'), copy))
          }
          return response
        })
        .catch(() => caches.match(shell('index.html')).then((cached) => cached || Response.error())),
    )
    return
  }

  // статика: сначала кеш, затем сеть с обновлением кеша
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone()
            caches.open(VERSION).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
