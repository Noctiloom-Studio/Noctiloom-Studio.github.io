/* Noctiloom Studio – service worker de la boutique.
   La boutique est à la racine du domaine : il ne doit toucher ni aux pages des jeux
   (dépôts voisins) ni à leurs caches. */
const PREFIXE = 'noctiloom-boutique-';
const CACHE = PREFIXE + 'v6-icons';
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'noctiloom-profil.js', 'noctiloom-compte.js', 'icon.svg', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'catalog.json'];

// Fichiers qui appartiennent réellement à la boutique.
const PROPRES = ['/', '/index.html', '/style.css', '/app.js', '/noctiloom-profil.js', '/noctiloom-compte.js', '/icon.svg', '/icon-32.png', '/icon-180.png', '/icon-192.png', '/icon-512.png', '/catalog.json', '/manifest.webmanifest'];
const estProprio = (url) => PROPRES.includes(url.pathname) || url.pathname.startsWith('/covers/');

// Installation : mise en cache des fichiers de base (toujours redemandés au serveur).
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

// Activation : suppression des anciens caches de la boutique uniquement.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => (k.startsWith(PREFIXE) || k === 'noctiloom-store-v1') && k !== CACHE).map((k) => caches.delete(k))
  )));
  self.clients.claim();
});

// Requêtes : réseau d'abord, cache en secours hors-ligne, uniquement pour la boutique.
// « no-cache » force le navigateur à vérifier auprès du serveur au lieu de réutiliser une
// copie datant de moins de 10 minutes (GitHub Pages autorise ce délai), pour éviter le mélange
// d'anciens et de nouveaux fichiers après une mise à jour.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !estProprio(url)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
