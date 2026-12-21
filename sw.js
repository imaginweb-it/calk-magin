/* Calk:Magin PWA — GPL v3. Increment VERSION on every published revision. */
'use strict';
const VERSION = '2.1.1-pwa.1';
const SCOPE = self.registration.scope;
const PREFIX = 'calk-magin-pwa:' + SCOPE + ':';
const CACHE = PREFIX + VERSION;
const ASSETS = [
  'index.html', 'calk.html', 'manifest.json', 'favicon.ico',
  'css/calk.css', 'script/engine.js', 'script/calk.js', 'script/pwa.js',
  'images/logo.png', 'images/stemmaImagin.gif', 'images/calkmagin_help.png',
  'images/risultato.jpg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];
const URLS = ASSETS.map(path => new URL(path, SCOPE).href);
const BY_PATH = new Map(URLS.map(url => [new URL(url).pathname, url]));
const ROOT_PATH = new URL(SCOPE).pathname;
const HOME = new URL('calk.html', SCOPE).href;

self.addEventListener('install', event => {
  // Download the whole version together. No automatic skipWaiting: an open
  // calculation must not be reloaded without consent.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await cache.addAll(URLS.map(url => new Request(url, { cache: 'reload' })));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Limit cleanup to this app AND this installation path; never clear other
    // GitHub Pages projects or browser storage (including localStorage).
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'CALKMAGIN_ACTIVATE_UPDATE') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== new URL(SCOPE).origin) return;
  // Only serve the packaged files. Do not cache unrelated domains, pages, or data.
  const key = request.mode === 'navigate' && url.pathname === ROOT_PATH
    ? HOME : BY_PATH.get(url.pathname);
  if (!key) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    if (cached) return cached;
    // Storage could be evicted by the browser. Try the network without mixing
    // a new version into the pre-cached shell.
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode !== 'navigate') throw error;
      return new Response(
        'Calk:Magin: i file offline non sono disponibili. Riconnettiti e apri di nuovo l’app.',
        { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }
  })());
});
