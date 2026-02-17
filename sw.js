const cacheName = 'contador-pro-v3';
const assets = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './icon.svg'
];

self.addEventListener('install', event => {
    self.skipWaiting(); // Force the new SW to become active immediately
    event.waitUntil(
        caches.open(cacheName).then(cache => {
            return cache.addAll(assets);
        })
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== cacheName).map(key => caches.delete(key))
            );
        })
    );
    self.clients.claim(); // Take control of all clients immediately
});

self.addEventListener('fetch', event => {
    event.respondWith(
        fetch(event.request)
            .catch(() => caches.match(event.request))
    );
});
