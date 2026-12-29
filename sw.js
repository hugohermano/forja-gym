/* Guarda la app entera en el móvil. Hay que cambiar VERSION en cada actualización: es lo que avisa de que hay algo nuevo. */
const VERSION = '2026-12-29.1';
const CACHE = 'forja-' + VERSION;
const FILES = ['./', 'styles.css', 'data.js', 'core.js', 'ui.js', 'anim.js', 'views.js', 'workout.js', 'main.js', 'pwa.js', 'manifest.webmanifest',
  'fonts/fonts.css', 'fonts/outfit.woff2', 'fonts/manrope.woff2', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

/* se descargan todos o ninguno, para no mezclar archivos de dos versiones */
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async file => {
    const res = await fetch(`${file}?v=${VERSION}`, {cache: 'reload'});
    if (!res.ok) throw new Error(file + ' ' + res.status);
    await cache.put(file, res);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('forja-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(request.mode === 'navigate' ? './' : request, {ignoreSearch: true}) || fetch(request);
  })());
});
