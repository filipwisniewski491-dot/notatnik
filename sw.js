'use strict';
// Przechowuje pliki programu, żeby działał bez internetu. Notatek tu nie ma. Po zmianie programu podnieś numer wersji.
const WERSJA = 'notatnik-2', PLIKI = ['./', 'index.html', 'style.css', 'app.js', 'silnik.js', 'dzialy.js', 'sql-wasm.js', 'sql-wasm.wasm', 'manifest.webmanifest', 'ikona-180.png', 'ikona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI.map(p => new Request(p, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('notatnik-') && x !== WERSJA).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(WERSJA).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request))); });
