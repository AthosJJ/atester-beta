/* À tester — service worker.
   Ne garde que des fichiers de l'app : la coquille et le SDK Firebase
   (versionnés, pré-cachés), les tuiles et les styles de la carte
   (OpenFreeMap, repli OpenStreetMap) et les pochettes de podcasts, en cache
   limité. Jamais les requêtes Firebase (comptes, base de données) ni TMDB
   (API et affiches), ni les autres API (Photon, iTunes, Google Books) : toujours
   le réseau.
   Publier une version = incrémenter CACHE_VERSION (et APP_VERSION dans js/config.js).
   Vérifier la liste : node tools/check-sw.mjs */
const CACHE_VERSION = '2.9.0';
// La bêta partage le domaine de la version publiée : chacune ses caches (js/config.js).
const PREFIX = /^\/atester-beta\//i.test(self.location.pathname) ? 'atester-beta-' : 'a-tester-';
const SHELL_CACHE = `${PREFIX}v${CACHE_VERSION}`;
const TILE_CACHE = `${PREFIX}tiles-ofm`; // 1.2 : tuiles OpenFreeMap et OSM (l'ancien cache CARTO est purgé)
const MAP_CACHE = `${PREFIX}map`;        // styles, polices et icônes de la carte
const MAP_HOST = 'tiles.openfreemap.org';
const IMG_CACHE = `${PREFIX}images`;     // 2.0 : pochettes de podcasts seulement (plus d'affiches TMDB)
const MAX_TILES = 500;
const MAX_IMAGES = 300;

/* SDK Firebase, CDN officiel, même version que js/services/firebase.js :
   gardé comme un fichier de l'app pour que l'app s'ouvre hors ligne. */
const SDK = [
  'https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js'
];

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/app.css',
  './css/atecete.css',
  './js/app.js',
  './js/config.js',
  './js/router.js',
  './js/utils.js',
  './js/store/cloud.js',
  './js/store/events.js',
  './js/store/filters.js',
  './js/store/hearts.js',
  './js/store/pages.js',
  './js/store/persons.js',
  './js/store/picks.js',
  './js/store/recap.js',
  './js/store/recommendations.js',
  './js/store/settings.js',
  './js/store/social.js',
  './js/services/account.js',
  './js/services/backup.js',
  './js/services/books.js',
  './js/services/demo.js',
  './js/services/firebase.js',
  './js/services/freshen.js',
  './js/services/geo.js',
  './js/services/http.js',
  './js/services/itunes.js',
  './js/services/keys.js',
  './js/services/legacy.js',
  './js/services/map.js',
  './js/services/osm.js',
  './js/services/photo.js',
  './js/services/photon.js',
  './js/services/platforms.js',
  './js/services/share.js',
  './js/services/tmdb.js',
  './js/services/viewport.js',
  './js/views/add.js',
  './js/views/content-tab.js',
  './js/views/conversation.js',
  './js/views/empty.js',
  './js/views/exchanges.js',
  './js/views/login.js',
  './js/views/person-detail.js',
  './js/views/persons.js',
  './js/views/profile.js',
  './js/views/places.js',
  './js/views/podcasts.js',
  './js/views/recap.js',
  './js/views/reco-detail.js',
  './js/views/screens.js',
  './js/views/settings.js',
  './js/components/avatar-sheet.js',
  './js/components/bottom-sheet.js',
  './js/components/celebrate.js',
  './js/components/contacts.js',
  './js/components/directions.js',
  './js/components/filter-sheet.js',
  './js/components/fold.js',
  './js/components/hearts.js',
  './js/components/icons.js',
  './js/components/luck.js',
  './js/components/person-avatar.js',
  './js/components/photo-crop.js',
  './js/components/picks.js',
  './js/components/rating.js',
  './js/components/recap-image.js',
  './js/components/reco-actions.js',
  './js/components/reco-card.js',
  './js/components/send.js',
  './js/components/swipe.js',
  './js/components/tabbar.js',
  './js/components/text-tabs.js',
  './js/components/toast.js',
  './vendor/fonts/bagel-fat-one.woff2',
  './vendor/fonts/gabarito.woff2',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/images/layers.png',
  './vendor/leaflet/images/layers-2x.png',
  './vendor/leaflet/images/marker-icon.png',
  './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png',
  './vendor/leaflet.markercluster/leaflet.markercluster.js',
  './vendor/leaflet.markercluster/MarkerCluster.css',
  './vendor/maplibre/maplibre-gl.mjs',
  './vendor/maplibre/maplibre-gl-shared.mjs',
  './vendor/maplibre/maplibre-gl-worker.mjs',
  './vendor/maplibre/maplibre-gl.css',
  './vendor/maplibre-gl-leaflet/leaflet-maplibre-gl.js',
  './icons/atecete/e.svg',
  './icons/atecete/logo-trois-lignes.svg',
  './icons/atecete/logo-trois-lignes-nuit.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png',
  './icons/powered-by-google.png',
  './icons/tmdb.svg'
];

self.addEventListener('install', (event) => {
  // cache:'reload' contourne le cache HTTP : jamais d'ancien fichier dans le nouveau cache.
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll([...SHELL, ...SDK].map((url) => new Request(url, { cache: 'reload' }))))
  );
  // Pas de skipWaiting ici : l'app affiche « Nouvelle version disponible — Recharger ».
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith(PREFIX) && ![SHELL_CACHE, TILE_CACHE, MAP_CACHE, IMG_CACHE].includes(k))
        .map((k) => caches.delete(k))))
      .then(dropOldShell)
      .then(purgeTmdb)
      .then(() => self.clients.claim())
  );
});

/* Bêta : jusqu'à la 2.0.2, sa coquille portait un nom de la version publiée.
   Elle se reconnaît à ses fichiers, rangés sous l'adresse de cette app-ci. */
async function dropOldShell() {
  for (const name of await caches.keys()) {
    if (!name.startsWith('a-tester-v') || name === SHELL_CACHE) continue;
    const [first] = await (await caches.open(name)).keys();
    if (first?.url.startsWith(self.registration.scope)) await caches.delete(name);
  }
}

/* 2.0 : les affiches TMDB gardées par les versions précédentes sont retirées. */
async function purgeTmdb() {
  const cache = await caches.open(IMG_CACHE);
  const keys = await cache.keys();
  await Promise.all(keys.filter((k) => new URL(k.url).hostname === 'image.tmdb.org').map((k) => cache.delete(k)));
}

const isOsmTile = (host) => host === 'tile.openstreetmap.org';
const isArtwork = (host) => host.endsWith('.mzstatic.com');
const isSdk = (url) => url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(fromShell(req));
  } else if (url.hostname === MAP_HOST) {
    // Style et TileJSON changent (nouvelles tuiles chaque semaine) : réseau d'abord.
    if (url.pathname.startsWith('/styles/') || url.pathname === '/planet') event.respondWith(networkFirst(req, MAP_CACHE));
    else if (/^\/(fonts|sprites)\//.test(url.pathname)) event.respondWith(cacheFirst(req, MAP_CACHE, 400));
    else event.respondWith(cacheFirst(req, TILE_CACHE, MAX_TILES));
  } else if (isOsmTile(url.hostname)) {
    event.respondWith(cacheFirst(req, TILE_CACHE, MAX_TILES));
  } else if (isArtwork(url.hostname)) {
    event.respondWith(cacheFirst(req, IMG_CACHE, MAX_IMAGES));
  } else if (isSdk(url)) {
    event.respondWith(fromSdk(req));
  }
  // Tout le reste (Firebase, TMDB et ses affiches, Photon, iTunes) : réseau
  // uniquement, jamais en cache.
});

/* SDK Firebase : la copie pré-cachée, sinon le réseau. */
async function fromSdk(req) {
  const hit = await caches.match(req.url, { cacheName: SHELL_CACHE });
  return hit || fetch(req);
}

async function fromShell(req) {
  if (req.mode === 'navigate') {
    const page = await caches.match('./index.html', { cacheName: SHELL_CACHE });
    if (page) return page;
    return fetch(req);
  }
  // Dans ma coquille seulement : une autre version peut encore avoir la sienne.
  const hit = await caches.match(req, { ignoreSearch: true, cacheName: SHELL_CACHE });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy));
    }
    return res;
  } catch {
    return Response.error();
  }
}

/* Réseau d'abord (délai court), copie de secours pour le hors-ligne. */
async function networkFirst(req, name) {
  const cache = await caches.open(name);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(req.url, { mode: 'cors', credentials: 'omit', signal: ctrl.signal });
    if (res.ok) {
      await cache.put(req.url, res.clone());
      return res;
    }
    return (await cache.match(req.url)) || res;
  } catch {
    return (await cache.match(req.url)) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

/* Cache d'abord ; au-delà de la limite, les entrées les plus anciennes partent. */
async function cacheFirst(req, name, max) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  let res;
  try {
    res = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
  } catch {
    // Hôte sans CORS : on affiche quand même (réponse opaque), sans la garder.
    try { return await fetch(req); } catch { return Response.error(); }
  }
  if (res.ok) {
    const copy = res.clone();
    cache.put(req, copy).then(() => trim(cache, name, max)).catch(() => {});
  }
  return res;
}

const trimming = {};
async function trim(cache, name, max) {
  if (trimming[name]) return;
  trimming[name] = true;
  try {
    const keys = await cache.keys();
    if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
  } finally {
    trimming[name] = false;
  }
}
