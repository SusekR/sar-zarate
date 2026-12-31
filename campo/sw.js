/* Guarda la app en el teléfono para abrirla sin internet.
   Al cambiar cualquier archivo de la lista hay que subir VERSION: si no, los teléfonos siguen con la copia vieja.
   Una versión nueva se instala completa o no se instala. Apenas está lista reemplaza a la anterior y la página se recarga sola
   cuando no hay nada a medio cargar (ver "recargar" en index.html). Al subir VERSION, subir también el ?v= de nube.js en campo y coe, y el de menu.js en campo, coe y mapa. */
const VERSION = 'campo-20';
const ARCHIVOS = ['./index.html', './manifest.webmanifest', './icono-sar-180.png', './icono-sar-512.png', './icono-pestana.png', '../base.json', '../nube.js', '../menu.js',
  '../coe/calles.json', '../coe/capas-coe.json', '../coe/logo-sar.png', '../coe/inter.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(async ks => {
    const viejas = ks.filter(k => k.startsWith('campo-') && k !== VERSION);
    await Promise.all(viejas.map(k => caches.delete(k)));
    await self.clients.claim();
    /* hasta campo-10 la página no sabía recargarse sola. Sin await: la recarga espera a que termine este paso */
    if (viejas.some(k => +k.slice(6) < 11)) self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.navigate(c.url).catch(() => {})));
  }));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(VERSION).then(c => c.match(pedido, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
