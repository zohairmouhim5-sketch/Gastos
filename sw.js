// Cada instalación mantiene su propia caché, incluso en GitHub Pages.
const base = self.registration.scope;
const prefijo = 'gastos:' + base + ':';
const cacheActual = prefijo + '2';
const rutas = ['index.html', 'manifest.json', 'icono-192.png', 'icono-512.png'];
const archivos = rutas.map(ruta => new URL(ruta, base).href);

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(cacheActual).then(cache => cache.addAll(archivos)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', evento => {
  evento.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      if (nombre.startsWith(prefijo) && nombre !== cacheActual) await caches.delete(nombre);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', evento => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;
  const url = new URL(peticion.url);
  url.search = '';
  const pagina = url.href === base || url.href === archivos[0];
  if (!pagina && !archivos.includes(url.href)) return;
  evento.respondWith((async () => {
    const cache = await caches.open(cacheActual);
    const clave = pagina ? archivos[0] : url.href;
    if (pagina) {
      try {
        const respuesta = await fetch(peticion);
        if (respuesta.ok) {
          await cache.put(clave, respuesta.clone());
          return respuesta;
        }
      } catch { /* Al perder la conexión, se abre la última versión guardada. */ }
    }
    return await cache.match(clave) || fetch(peticion);
  })());
});
