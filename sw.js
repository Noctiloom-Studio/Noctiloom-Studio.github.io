/* Noctiloom Studio – service worker de la boutique.
   La boutique est à la racine du domaine : il ne doit toucher ni aux pages des jeux
   (dépôts voisins) ni à leurs caches. */
const PREFIXE = 'noctiloom-boutique-';
const CACHE = PREFIXE + 'v2';
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'icon.svg', 'catalog.json'];

// Fichiers qui appartiennent réellement à la boutique.
const PROPRES = ['/', '/index.html', '/style.css', '/app.js', '/icon.svg', '/catalog.json', '/manifest.webmanifest'];
const estProprio = (url) => PROPRES.includes(url.pathname) || url.pathname.startsWith('/covers/');

// Installation : mise en cache des fichiers de base.
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE))); self.skipWaiting(); });

// Activation : suppression des anciens caches de la boutique uniquement.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => (k.startsWith(PREFIXE) || k === 'noctiloom-store-v1') && k !== CACHE).map((k) => caches.delete(k))
  )));
  self.clients.claim();
});

// Requêtes : réseau d'abord, cache en secours hors-ligne, uniquement pour la boutique.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !estProprio(url)) return;
  e.respondWith(fetch(e.request).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
