/* Guarda la app en el teléfono para abrirla sin internet.
   Al cambiar cualquier archivo de la lista hay que subir VERSION: si no, los teléfonos siguen con la copia vieja.
   Una versión nueva se instala completa o no se instala, y recién se usa cuando se cierra la app. */
const VERSION = 'campo-10';
const ARCHIVOS = ['./index.html', './manifest.webmanifest', './icono-180.png', './icono-512.png', '../base.json', '../nube.js',
  '../coe/calles.json', '../coe/capas-coe.json', '../coe/logo-sar.png', '../coe/inter.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('campo-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(VERSION).then(c => c.match(pedido, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
