// Fort Tintas - service worker
// Versao do cache: incrementar a cada mudanca forcada de atualizacao.
// Ao mudar este arquivo, o navegador instala o novo service worker,
// apaga os caches antigos e a pagina recarrega sozinha (controllerchange).
var CACHE = 'fort-tintas-v2';
var ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // cache: 'reload' ignora o cache HTTP e busca os arquivos frescos
      return cache.addAll(ARQUIVOS.map(function (url) {
        return new Request(url, { cache: 'reload' });
      }));
    }).then(function () { return self.skipWaiting(); })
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
  if (new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // network-first de verdade: 'reload' ignora o cache HTTP do servidor,
    // entao a pagina vem sempre atualizada; cache so se estiver offline
    event.respondWith(
      fetch(req.url, { cache: 'reload' }).then(function (resp) {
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
