const VERSION = 'delo13-v2'; // Подняли версию, чтобы браузеры сбросили старый кэш
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './config.js',
  './manifest.webmanifest',
  './assets/img/loc-karpushenko.jpg', './assets/img/loc-kroliki.jpg',
  './assets/img/loc-hram.jpg', './assets/img/loc-marata.jpg',
  './assets/img/loc-kirova.jpg', './assets/img/loc-rechnik.jpg',
  './assets/img/loc-naberezhnaya.jpg',
  './assets/img/spirit-zodchiy.svg', './assets/img/spirit-kupets.svg',
  './assets/img/spirit-postrel.svg', './assets/img/spirit-hius.svg',
  './assets/img/spirit-angara.svg', './assets/img/spirit-altyn.svg',
  './assets/img/spirit-decembrist.svg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // шрифты и всё внешнее — сеть, с откатом в кэш
  if (url.origin !== location.origin) {
    e.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }
  // своё — кэш сначала (квест работает без интернета)
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
