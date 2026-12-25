// Fort Tintas - service worker simples
var CACHE = 'fort-tintas-v1';
var ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (nome) {
        return nome === CACHE ? null : caches.delete(nome);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    // network-first: pagina sempre atualizada; cache so se estiver offline
    event.respondWith(
      fetch(req).then(function (resp) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copia); });
        return resp;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }
  // cache-first para manifest, icone e demais arquivos do app
  event.respondWith(
    caches.match(req).then(function (emCache) {
      return emCache || fetch(req).then(function (resp) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copia); });
        return resp;
      });
    })
  );
});
