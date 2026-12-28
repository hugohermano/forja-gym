'use strict';
/* Solo en la versión web: funciona sin conexión y se actualiza sola. */
if ('serviceWorker' in navigator) {
  let updating = !!navigator.serviceWorker.controller; // la primera vez no hay nada que cambiar
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const busy = S.draft || Store.mode !== 'local' || document.querySelector('.sheet, .summary, .onboarding');
    if (updating && !busy) location.reload(); // si estás a medias de algo, la versión nueva sale al volver a abrir
    updating = true;
  });
  navigator.serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
navigator.storage?.persist?.().catch(() => {});
