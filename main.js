'use strict';
/* Forja: arranque. */

installGradients();
installTooltip();
$$('.tab').forEach(t => t.querySelector('i').innerHTML = icon(t.dataset.icon, 22));
window.addEventListener('hashchange', onRoute);
document.addEventListener('visibilitychange', () => { if (document.hidden && S.draft && Store.mode === 'cloud') Store.flushDraft(); });

function start() {
  $('#splash')?.remove();
  Store.dropAutoRoutines();
  onRoute();
}
function splashError() {
  const el = $('#splash');
  if (!el) return;
  $('.spinner', el).hidden = true;
  $('p', el).textContent = 'No pude cargar tus datos. Revisa tu conexión.';
  $('#splashRetry').hidden = false;
  $('#splashLocal').hidden = false;
}
ACT['splash-local'] = () => { Store.useLocal(); start(); };
ACT['splash-retry'] = async () => {
  $('#splashRetry').hidden = true; $('#splashLocal').hidden = true; $('#splash .spinner').hidden = false;
  try { await Store.loadCloud(); start(); } catch (e) { splashError(); }
};

window.claude?.hot?.snapshot?.(() => ({ob: OB, ui: UI}));
async function boot(data) {
  if (data?.ob) Object.assign(OB, data.ob);
  if (data?.ui) Object.assign(UI, data.ui);
  const offline = setTimeout(() => { const b = $('#splashLocal'); if (b) b.hidden = false; }, 8000);
  try { await Store.init(); }
  catch (e) { clearTimeout(offline); if (Store.mode === 'loading') splashError(); return; }
  clearTimeout(offline);
  if ($('#splash')) start();
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
