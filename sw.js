/* Mi Dinero — guarda la app en el teléfono para que abra sin conexión. */
var CACHE = 'mi-dinero-2026-12-07-83a0a8';
var ARCHIVOS = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

/* Al instalar se piden copias frescas, sin pasar por el cache del navegador. */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ARCHIVOS.map(function (u) {
        return fetch(new Request(u, { cache: 'reload' }))
          .then(function (r) { return r.ok ? c.put(u, r) : null; })
          .catch(function () { });
      }));
    }).catch(function () { })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Primero la red, para recibir las mejoras; si no hay señal, lo guardado.
   La pagina y el manifiesto se piden siempre al servidor: asi una actualizacion
   se ve al instante y no hay que esperar a que venza el cache del navegador. */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  var ruta = url.pathname;
  var esDocumento = e.request.mode === 'navigate' || ruta === '/' ||
    /\/$|\.html$|\.webmanifest$/.test(ruta);
  var pedido = esDocumento ? new Request(e.request.url, { cache: 'no-store' }) : e.request;
  e.respondWith(
    fetch(pedido).then(function (r) {
      var copia = r.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copia); }).catch(function () { });
      return r;
    })['catch'](function () {
      return caches.match(e.request).then(function (r) {
        return r || caches.match('./index.html');
      });
    })
  );
});
