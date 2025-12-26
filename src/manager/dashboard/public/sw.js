const CACHE_NAME = 'bot-manager-v1';
const urlsToCache = [
  '/',
  '/socket.io/socket.io.js',
  '/manifest.json'
];

// Instalação do App
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// Busca de dados (Network First para garantir dados frescos)
self.addEventListener('fetch', event => {
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});