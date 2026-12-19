/* ==========================================================================
   Service worker: permite jugar SIN CONEXIÓN y que LETRO y TONOS sean
   instalables como dos apps independientes (cada una con su manifiesto).
   - Páginas HTML: primero la red (para recibir actualizaciones); si no hay
     conexión, la copia guardada.
   - Resto (JS, CSS, iconos, idiomas): copia guardada al instante y se
     actualiza en segundo plano.
   VERSION se sustituye automáticamente al publicar para renovar la caché.
   ========================================================================== */
const VERSION = '202612191410';
const CACHE = `retos-${VERSION}`;
const PRECARGA = [
  './', './index.html', './privacidad.html',
  './letro/index.html', './letro/letro.js', './letro/letro.css', './letro/manifest.webmanifest',
  './letro/iconos/icono-192.png', './letro/iconos/icono-512.png', './letro/iconos/favicon-64.png',
  './tonos/index.html', './tonos/tonos.js', './tonos/tonos.css', './tonos/manifest.webmanifest',
  './tonos/iconos/icono-192.png', './tonos/iconos/icono-512.png', './tonos/iconos/favicon-64.png',
  './comun/base.css', './comun/nucleo.js', './comun/idioma.js', './comun/sonido.js',
  './comun/guia.js', './comun/racha.js', './comun/compartir.js',
  './idiomas/es/letro.js', './idiomas/en/letro.js', './idiomas/en/textos.js',
  './iconos/apple-touch-icon.png', './iconos/favicon-64.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECARGA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k.startsWith('retos-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const esPagina = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (esPagina) {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
          return r;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((guardada) => {
      const red = fetch(req)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return r;
        })
        .catch(() => guardada);
      return guardada || red;
    })
  );
});
