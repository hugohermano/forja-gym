'use strict';
/* Forja: iconos, insignias, mapa muscular, gráficas y componentes. */

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  shield: '<path d="M12 2.5 20 6v6c0 5-3.500 8.300-8 9.500-4.500-1.200-8-4.500-8-9.500V6z"/><path d="m8.500 12 2.500 2.500 4.500-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chart: '<path d="M5 20v-8M12 20V5M19 20v-5M2 20h20"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.7-4 4-6 8-6s7.300 2 8 6"/>',
  flame: '<path d="M12 22c4 0 7-2.800 7-6.800 0-3-1.800-5.200-3.400-6.800-.4 1.500-1.300 2.400-2.100 2.800C14 7.500 12 4 9 2c.3 3.200-1 4.800-2.200 6.400C5.600 10 5 12 5 15.200 5 19.200 8 22 12 22z"/>',
  dumbbell: '<path d="M6.500 6.500v11M17.500 6.500v11M3 9.500v5M21 9.500v5M6.500 12h11"/>',
  check: '<path d="m4.500 12.500 5 5 10-11"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
  timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500 15 10.500M9.500 2.500h5M12 2.500V6"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
  skip: '<path d="m5 6 6 6-6 6M12.500 6l6 6-6 6"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1.200"/><circle cx="4" cy="12" r="1.200"/><circle cx="4" cy="18" r="1.200"/>',
  focus: '<rect x="4" y="9" width="16" height="12" rx="3"/><path d="M5.500 4h.01M12 4h.01M18.500 4h.01" stroke-width="3.500"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  play: '<path d="M7 4.500v15L20 12z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8M9 18h6"/>'
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------- insignias de rango ---------- */
const EMBLEMS = [
  '<path d="M21 36 32 27l11 9" fill="none" stroke="url(#G)" stroke-width="5"/>',
  '<path d="M21 32 32 23l11 9M21 42 32 33l11 9" fill="none" stroke="url(#G)" stroke-width="4.500"/>',
  '<path d="M21 28 32 19l11 9M21 36 32 27l11 9M21 44 32 35l11 9" fill="none" stroke="url(#G)" stroke-width="4"/>',
  '<path d="m32 17 4.700 9.600 10.500 1.500-7.600 7.400 1.800 10.500-9.400-5-9.400 5 1.800-10.500-7.600-7.400 10.500-1.500z" fill="url(#G)"/>',
  '<path d="M25 19h14l8 10-15 17-15-17z" fill="url(#G)"/><path d="M17 29h30M25 19l7 27 7-27" fill="none" stroke="#fff" stroke-opacity=".5"/>',
  '<path d="M24 18h16l5 6v17l-5 6H24l-5-6V24z" fill="url(#G)"/><path d="M26 25h12v15H26z" fill="none" stroke="#fff" stroke-opacity=".55"/>',
  '<path d="M23 19h18l8 10-17 19-17-19z" fill="url(#G)"/><path d="M15 29h34M23 19l3 10 6-10 6 10 3-10M26 29l6 19 6-19" fill="none" stroke="#fff" stroke-opacity=".6"/>',
  '<path d="m16 23 9 8 7-13 7 13 9-8-4 21H20z" fill="url(#G)"/><path d="M20 47h24" stroke="url(#G)" stroke-width="3"/>',
  '<path d="M32 49c8 0 13-5 13-12 0-5-3-9-6-12-1 3-2 4-4 5 1-6-2-11-8-15 1 6-2 9-4 12s-4 5-4 10c0 7 5 12 13 12z" fill="url(#G)"/><path d="M32 46c3.500 0 6-2.500 6-6 0-3-2-5-4-7-1 3-3 4-5 5-2 1.500-3 3-3 4 0 2.500 2.500 4 6 4z" fill="#fff3d0"/>'
];
function badge(v, size = 48) {
  if (v == null) return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 64 64" aria-label="Sin rango"><path d="M32 4 56.500 18v28L32 60 7.500 46V18z" fill="none" stroke="#3b3934" stroke-width="3" stroke-dasharray="6 5"/><path d="M24 32h16" stroke="#65615a" stroke-width="4" stroke-linecap="round"/></svg>`;
  const info = rankInfo(v), g = 'rk' + info.i;
  const pips = info.div ? Array.from({length: info.div}, (_, k) => {
    const x = 32 + (k - (info.div - 1) / 2) * 8;
    return `<path d="M${x} 49.500l3 3-3 3-3-3z" fill="#fff"/>`;
  }).join('') : '';
  return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${info.label}">
    <path d="M32 2 58 17v30L32 62 6 47V17z" fill="url(#${g})"/>
    <path d="M32 8 53 20v24L32 56 11 44V20z" fill="#141416"/>
    <g transform="${info.div ? 'translate(4.800 2) scale(.85)' : ''}">${EMBLEMS[info.i].replaceAll('#G)', '#' + g + ')')}</g>${size >= 36 ? pips : ''}</svg>`;
}
function installGradients() {
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${RANKS.map((r, i) =>
    `<linearGradient id="rk${i}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${r.color}"/><stop offset="1" stop-color="${r.dark}"/></linearGradient>`).join('')}</defs></svg>`);
}

/* ---------- mapa muscular (media figura, se refleja) ---------- */
const SILHOUETTE = 'M100.500 10C88 10 81 20 81 32c0 10 5 18 9 20v10c-8 6-18 6-28 10-14 5-16 18-15 32-3 14-5 24-7 36-6 20-10 42-12 58-4 8-4 22 2 24s10-8 10-16c6-16 12-36 18-56 4-10 8-18 10-32 2 12 4 32 4 52-2 12-6 26-6 40-2 30 2 60 10 80-2 10-6 18-6 32 0 22 8 44 12 54l-2 10-14 8 4 6h24v-22c0-22 0-48-2-68 2-10 0-20 0-24 4-24 7-50 8.500-72z';
const BODY_FRONT = {
  trapecio: ['M90 55c0 8-4 11-12 15h17l3-8z'],
  hombros: ['M66 73c-12 1-17 11-17 24 0 6 1 9 3 11 4-10 10-18 20-22 6-4 8-11 2-14z'],
  pecho: ['M99 76c-9-2-19-1-23 2 0 6-6 12-8 18-2 10 4 16 14 18 8 1 15-2 17-6z'],
  biceps: ['M52 112c3-10 9-16 14-16 2 12 0 26-6 38-3 6-10 7-14 3 0-9 2-18 6-25z'],
  antebrazos: ['M44 143c5 3 11 3 13 0-2 17-9 37-18 53l-7-3c1-17 5-36 12-50z'],
  abdomen: ['M86 119q6-2 12-1v13q-6 1-12 0-2-6 0-12z', 'M86 134q6-1 12 0v13q-6 1-12 0-2-7 0-13z',
    'M86 150q6-1 12 0v13q-6 1-11 0-2-7-1-13z', 'M87 166q5 0 11 0v24q-6-2-10-10z',
    'M70 112c4 6 10 10 13 12l1 46c-3 6-7 10-10 14-1-16 1-34-2-46-2-10-4-18-2-26z'],
  cuadriceps: ['M74 188c8 0 18 8 23 20 0 24-3 50-7 70-3 8-10 10-14 4-6-20-10-46-8-70 1-12 2-20 6-24z'],
  gemelos: ['M76 300c6-4 14 0 15 10 1 20-2 42-5 60h-6c-6-20-11-40-8-58 1-6 2-10 4-12z']
};
const BODY_BACK = {
  trapecio: ['M99 52v66c-5-14-13-26-27-38 8-6 16-12 19-20z'],
  hombros: ['M68 75c-12 0-18 11-19 24 0 5 2 9 4 11 4-11 11-19 21-23z'],
  triceps: ['M51 112c4-12 12-18 17-12 1 14-3 28-9 40-6 4-12 2-13-3 0-10 2-18 5-25z'],
  antebrazos: ['M44 143c5 3 11 3 13 0-2 17-9 37-18 53l-7-3c1-17 5-36 12-50z'],
  espalda: ['M72 92c10 4 20 16 26 32v22c-6 8-12 14-16 18-4-16-10-30-14-50 0-10 1-18 4-22z'],
  lumbar: ['M99 150c-6 10-13 18-16 20l-1 14c6 3 13 4 17 5z'],
  gluteos: ['M99 191c-9-3-20-3-25 2-5 9-6 21-3 30 8 9 21 9 28 1z'],
  femorales: ['M71 230c7 6 21 7 27 1-1 19-4 39-8 53-4 6-12 6-15 0-5-18-7-36-4-54z'],
  gemelos: ['M76 296c8-6 17 2 17 14 0 14-3 26-5 36l-4 26h-4c-2-16-10-34-10-50 0-13 2-22 6-26z']
};
function bodyMap(colorFor, {clickable = false} = {}) {
  const half = (paths) => `<path d="${SILHOUETTE}" fill="#222120"/>` + Object.entries(paths).map(([m, list]) =>
    list.map(d => `<path d="${d}" fill="${colorFor(m)}" stroke="#111112" stroke-width="1.200"${clickable ? ` data-act="muscle" data-m="${m}" style="cursor:pointer"` : ''}><title>${MUSCLES[m].name}</title></path>`).join('')).join('');
  const figure = (paths, x, label) => `<g transform="translate(${x} 0)"><g>${half(paths)}</g><g transform="translate(200 0) scale(-1 1)">${half(paths)}</g>
    <text x="100" y="422" text-anchor="middle" fill="#928d83" font-size="12" font-weight="700">${label}</text></g>`;
  return `<svg class="bodymap" viewBox="24 4 352 424" role="img" aria-label="Mapa muscular">${figure(BODY_FRONT, 0, 'Frente')}${figure(BODY_BACK, 200, 'Espalda')}</svg>`;
}

/* ---------- gráficas ---------- */
function niceMax(v) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(m => m * p).find(m => m >= v);
}
const compact = v => v >= 1e6 ? fmtNum(v / 1e6) + '\u00a0M' : v >= 1000 ? fmtNum(v / 1000, v >= 1e5 ? 0 : 1) + '\u00a0k' : fmtNum(v);
const bigNum = v => v >= 1e5 ? compact(v) : fmtNum(v, 0); // cabe siempre en una tarjeta
function barChart(data, {height = 150, color = '#b8913f'} = {}) {
  const W = 340, H = height, left = 34, bottom = 18, top = 8;
  if (!data.some(d => d.value > 0)) return '<p class="empty">Aquí verás tu volumen cuando registres entrenos.</p>';
  const max = niceMax(Math.max(...data.map(d => d.value)));
  const y = v => top + (H - top - bottom) * (1 - v / max);
  const slot = (W - left) / data.length, bw = Math.min(22, slot - 6), every = Math.ceil(data.length / 6);
  const grid = [0, .5, 1].map(f => `<line x1="${left}" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}" class="grid"/><text x="${left - 6}" y="${y(max * f) + 3}" text-anchor="end" class="axis">${compact(max * f)}</text>`).join('');
  const bars = data.map((d, i) => {
    const x = left + i * slot + (slot - bw) / 2, yy = y(d.value), base = y(0), r = Math.min(4, (base - yy) / 2);
    const bar = d.value > 0 ? `<path d="M${x} ${base}V${yy + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${base}z" fill="${color}"/>` : '';
    const label = (data.length - 1 - i) % every === 0 ? `<text x="${Math.min(x + bw / 2, W - 17)}" y="${H - 4}" text-anchor="middle" class="axis">${esc(d.label)}</text>` : '';
    return `${bar}${label}<rect x="${left + i * slot}" y="${top}" width="${slot}" height="${H - top - bottom}" fill="transparent" data-tip="${esc(d.tip)}"/>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${grid}${bars}</svg>`;
}
function lineChart(points, {height = 150, color = '#b8913f'} = {}) {
  if (!points.length) return '<p class="empty">Todavía no hay datos para la gráfica.</p>';
  const W = 340, H = height, left = 34, right = 14, bottom = 18, top = 18;
  const values = points.map(p => p.value);
  let min = Math.min(...values), max = Math.max(...values);
  // eje con marcas en números redondos
  const rough = Math.max(1, (max - min) / 3 || max * .05), p10 = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map(m => m * p10).find(m => m >= rough - 1e-9);
  min = Math.floor(min / step) * step; max = Math.max(Math.ceil(max / step) * step, min + 2 * step);
  const x = i => points.length === 1 ? (W + left) / 2 : left + 4 + i * (W - left - right - 4) / (points.length - 1);
  const y = v => top + (H - top - bottom) * (1 - (v - min) / (max - min));
  const grid = Array.from({length: Math.round((max - min) / step) + 1}, (_, i) => { const v = min + step * i; return `<line x1="${left}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${left - 6}" y="${y(v) + 3}" text-anchor="end" class="axis">${fmtNum(v)}</text>`; }).join('');
  const line = points.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.value).toFixed(1)).join('');
  const slot = (W - left) / points.length, last = points.length - 1;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${grid}
    <path d="${line}L${x(last)} ${y(min)}L${x(0)} ${y(min)}z" fill="${color}" opacity=".13"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
    ${points.map((p, i) => points.length <= 16 || i === last ? `<circle cx="${x(i)}" cy="${y(p.value)}" r="${i === last ? 4.500 : 3.200}" fill="${color}" stroke="#151517" stroke-width="2"/>` : '').join('')}
    <text x="${x(last)}" y="${y(points[last].value) - 9}" text-anchor="end" class="value">${esc(fmtNum(points[last].value))}</text>
    <text x="${x(0)}" y="${H - 4}" class="axis">${esc(points[0].label)}</text>
    ${last ? `<text x="${x(last)}" y="${H - 4}" text-anchor="end" class="axis">${esc(points[last].label)}</text>` : ''}
    ${points.map((p, i) => `<rect x="${x(i) - slot / 2}" y="${top}" width="${slot}" height="${H - top - bottom}" fill="transparent" data-tip="${esc(p.tip)}"/>`).join('')}</svg>`;
}
function heatmap(weeks = 16) {
  const byDay = new Map();
  for (const w of S.workouts) {
    const k = dayKey(new Date(w.date));
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(w);
  }
  const now = new Date(), start = addDays(weekStart(now), -(weeks - 1) * 7);
  const colors = ['#222123', '#5a4724', '#91733a', '#d9b972'];
  const vols = [...byDay.values()].map(l => sum(l, workoutVolume)).sort((a, b) => a - b);
  const q = f => vols[Math.floor(f * (vols.length - 1))] || 0;
  let cells = '';
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      if (date > now) continue;
      const list = byDay.get(dayKey(date));
      const v = list ? sum(list, workoutVolume) : 0;
      const level = !list ? 0 : v <= q(.33) ? 1 : v <= q(.66) ? 2 : 3;
      const tip = fmtShort(date) + ': ' + (list ? list.map(x => x.name).join(', ') : 'descanso');
      cells += `<rect x="${16 + w * 19}" y="${d * 19}" width="16" height="16" rx="4" fill="${colors[level]}" data-tip="${esc(tip)}"/>`;
    }
  }
  const labels = ['L', '', 'X', '', 'V', '', 'D'].map((l, i) => `<text x="0" y="${i * 19 + 12}" class="axis">${l}</text>`).join('');
  return `<svg class="chart heat" viewBox="0 0 ${16 + weeks * 19 - 3} 130" role="img" aria-label="Calendario de entrenos">${labels}${cells}</svg>`;
}

/* ---------- hojas, avisos y diálogos ---------- */
const sheets = [];
function openSheet(html, {title = '', onClose} = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-act="close-sheet" aria-label="Cerrar">${icon('x')}</button></header>
    <div class="sheet-body">${html}</div></div>`;
  let down = null;
  wrap.addEventListener('pointerdown', e => down = e.target);
  wrap.addEventListener('click', e => { if (e.target === wrap && down === wrap) closeSheet(); });
  dragToClose($('.sheet', wrap), $('.sheet-head', wrap));
  $('#overlays').append(wrap);
  sheets.push({wrap, onClose});
  return $('.sheet-body', wrap);
}
/* la rayita de arriba también sirve: deslizar hacia abajo cierra la hoja */
function dragToClose(sheet, head) {
  let from = null, dy = 0;
  const end = () => {
    if (from == null) return;
    from = null;
    if (dy > 80) return closeSheet();
    sheet.style.transition = 'transform .2s'; sheet.style.transform = '';
  };
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    from = e.clientY; dy = 0; sheet.style.transition = 'none';
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', e => {
    if (from == null) return;
    dy = Math.max(0, e.clientY - from);
    sheet.style.transform = `translateY(${dy}px)`;
  });
  head.addEventListener('pointerup', end);
  head.addEventListener('pointercancel', () => { dy = 0; end(); });
}
function closeSheet() {
  const s = sheets.pop();
  if (!s) return;
  s.wrap.remove();
  s.onClose?.();
}
function closeAllSheets() { while (sheets.length) closeSheet(); }

function toast(message) {
  const host = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  $('.toast', host)?.remove();
  host.append(el);
  setTimeout(() => el.remove(), 2800);
}
/* avisos de récord: bajan de uno en uno y se quitan solos, al tocarlos o al deslizarlos hacia arriba */
let noticeQueue = [];
function notice(list) {
  noticeQueue = [...list];
  const open = $('.notice:not(.out)');
  open ? closeNotice(open) : nextNotice();
}
function closeNotice(el) {
  if (!el.isConnected || el.classList.contains('out')) return;
  el.style.transform = ''; el.classList.add('out');
  setTimeout(() => { el.remove(); nextNotice(); }, 240);
}
function nextNotice() {
  if (!noticeQueue.length || $('.notice')) return;
  const el = document.createElement('div');
  el.className = 'notice';
  el.innerHTML = noticeQueue.shift();
  $('#toasts').prepend(el);
  let from = null;
  el.addEventListener('pointerdown', e => { from = e.clientY; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (from != null) el.style.transform = `translateY(${Math.min(0, e.clientY - from)}px)`; });
  el.addEventListener('pointerup', () => { from = null; closeNotice(el); });
  el.addEventListener('pointercancel', () => { from = null; el.style.transform = ''; });
  setTimeout(() => closeNotice(el), 3400);
}
function confirmBox(message, okLabel = 'Aceptar') {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap center';
    wrap.innerHTML = `<div class="confirm" role="alertdialog" aria-modal="true"><p>${esc(message)}</p>
      <div class="row"><button class="btn grow" type="button" data-v="0">Cancelar</button><button class="btn ${/^(Borrar|Descartar)/.test(okLabel) ? 'danger-fill' : 'primary'} grow" type="button" data-v="1">${esc(okLabel)}</button></div></div>`;
    wrap.addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      wrap.remove(); resolve(b.dataset.v === '1');
    });
    $('#overlays').append(wrap);
  });
}

function installTooltip() {
  const tip = document.createElement('div');
  tip.className = 'tooltip'; tip.hidden = true;
  document.body.append(tip);
  const show = el => {
    const r = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = clamp(r.left + r.width / 2 - w / 2, 6, innerWidth - w - 6) + 'px';
    tip.style.top = Math.max(6, r.top - tip.offsetHeight - 4) + 'px';
  };
  const handle = e => { const el = e.target.closest?.('[data-tip]'); el ? show(el) : tip.hidden = true; };
  document.addEventListener('pointerover', handle);
  document.addEventListener('pointerdown', handle);
  document.addEventListener('scroll', () => tip.hidden = true, true);
}

/* ---------- eventos delegados ---------- */
const ACT = {}, CHANGE = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled || !ACT[el.dataset.act]) return;
  e.preventDefault();
  ACT[el.dataset.act](el, e);
});
for (const type of ['input', 'change']) {
  document.addEventListener(type, e => {
    const el = e.target.closest?.('[data-on' + type + ']');
    if (el) CHANGE[el.getAttribute('data-on' + type)]?.(el, e);
  });
}
ACT['close-sheet'] = () => closeSheet();

const seg = (name, options, value, act) => `<div class="seg" role="group" aria-label="${esc(name)}">${options.map(([v, label]) =>
  `<button type="button" data-act="${act}" data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}">${esc(label)}</button>`).join('')}</div>`;
