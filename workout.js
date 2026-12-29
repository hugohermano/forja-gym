'use strict';
/* Forja: entreno en directo, cronómetro de descanso y resumen. */

let sessionClock = 0, rest = null, audioCtx = null;

const session = () => $('#session');
const elapsed = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + pad(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + pad(s % 60); };

function buildExercise(item) {
  const sug = suggest(item.exId, item);
  const sets = Array.from({length: item.sets || 3}, (_, j) => {
    const s = sug && (sug.sets[j] || sug.sets.at(-1));
    return {w: s ? s.w : '', reps: s ? s.reps : item.min || 8, rpe: null, done: false};
  });
  return {exId: item.exId, min: item.min || 8, max: item.max || 12, rest: item.rest || S.profile.restDefault || 120, sets, why: sug?.why || '', up: !!sug?.up};
}
async function startWorkout(name, items, routineId = null) {
  if (S.draft && !await confirmBox('Ya tienes un entreno en curso. ¿Descartarlo y empezar otro?', 'Descartar')) return;
  closeAllSheets();
  S.draft = {id: newId(), name, routineId, start: Date.now(), at: 0, exercises: items.map(buildExercise)};
  Store.saveDraft();
  openSession();
  render();
}
ACT.start = el => {
  const r = S.routines.find(x => x.id === el.dataset.id);
  startWorkout(r ? r.name : 'Entreno libre', r ? r.items : [], r?.id);
};
ACT.repeat = el => {
  const w = S.workouts.find(x => x.id === el.dataset.id);
  startWorkout(w.name, w.exercises.map(e => ({exId: e.exId, sets: e.sets.length, min: Math.min(...e.sets.map(s => s.reps)), max: Math.max(...e.sets.map(s => s.reps))})));
};
ACT.resume = () => openSession();

function openSession() {
  if (!S.draft) return;
  session().hidden = false;
  renderSession();
  clearInterval(sessionClock);
  sessionClock = setInterval(tick, 250);
}
function closeSession(discardRest) {
  session().hidden = true;
  if (discardRest) rest = null;
  if (!rest) clearInterval(sessionClock);
}

const finished = e => e.sets.length > 0 && e.sets.every(s => s.done);
/* ejercicio en pantalla; un entreno guardado antes de tener esta vista empieza por el primero pendiente */
function currentIndex() {
  const list = S.draft.exercises;
  if (S.draft.at == null) S.draft.at = Math.max(0, list.findIndex(e => !finished(e)));
  return S.draft.at = clamp(S.draft.at, 0, Math.max(0, list.length - 1));
}
const listView = () => S.profile.sessionView === 'list';
const noteOf = exId => S.profile.notes?.[exId] || '';

function setRow(e, ex, s, i, j, prev) {
  const p = prev && prev.sets[j], next = !s.done && e.sets.findIndex(x => !x.done) === j;
  return `<div class="set-row ${s.done ? 'done' : next ? 'next' : ''}">
    <button type="button" class="set-n" data-act="s-set-menu" data-i="${i}" data-j="${j}" aria-label="Opciones de la serie ${j + 1}${s.done && s.pr ? ', récord' : ''}">${s.done && s.pr ? icon('trophy', 16) : j + 1}</button>
    <span class="prev">${p ? (ex.type === 'w' ? `${fmtNum(toUnit(p.w))}<wbr> × ${p.reps}` : p.reps + (ex.type === 't' ? ' s' : '')) : '—'}</span>
    ${ex.type === 't' ? '<span></span>' : `<input id="w-${i}-${j}" aria-label="Peso, serie ${j + 1}" inputmode="decimal" data-oninput="s-set" data-i="${i}" data-j="${j}" data-k="w" value="${inputWeight(s.w)}" placeholder="${ex.type === 'bw' ? '0' : '—'}">`}
    <span class="reps"><input id="r-${i}-${j}" aria-label="${repsLabel(ex)}, serie ${j + 1}" inputmode="numeric" data-oninput="s-set" data-i="${i}" data-j="${j}" data-k="reps" value="${esc(s.reps)}" placeholder="${e.min}-${e.max}">${s.rpe ? `<small>RPE ${fmtNum(s.rpe)}</small>` : ''}</span>
    <button type="button" class="check" data-act="s-check" data-i="${i}" data-j="${j}" aria-pressed="${s.done}" aria-label="Serie ${j + 1} hecha">${icon('check', 18)}</button></div>`;
}
/* botones y series: lo mismo en las dos vistas */
function exerciseBlock(e, i, rank) {
  const ex = getEx(e.exId), prev = lastPerformance(e.exId), note = noteOf(e.exId), v = rank && stats().best.get(e.exId)?.v;
  const chip = (act, ic, label) => `<button type="button" class="chip" data-act="${act}" data-i="${i}" data-id="${esc(e.exId)}">${icon(ic, 15)}${label}</button>`;
  return `<div class="s-acts">${v != null ? badge(v, 34) : ''}${chip('exercise', 'play', 'Tutorial')}${chip('s-swap', 'swap', 'Reemplazar')}${chip('s-rest', 'timer', 'Descanso: ' + elapsed(e.rest * 1000))}${chip('s-note', 'edit', 'Notas')}</div>
    ${note ? `<button type="button" class="s-note" data-act="s-note" data-i="${i}">${icon('edit', 14)}<span>${esc(note)}</span></button>` : ''}
    <div class="s-table">
      <div class="set-row head"><span>Serie</span><span>Previa</span><span>${ex.type === 't' ? '' : weightLabel(ex)}</span><span>${ex.type === 't' ? 'Seg' : 'Repes'}</span>${e.why ? `<button type="button" class="why" data-act="s-why" data-i="${i}" aria-label="Sobrecarga progresiva: ${esc(e.why)}">${icon(e.up ? 'arrowUp' : 'info', 16)}</button>` : '<span></span>'}</div>
      ${e.sets.map((s, j) => setRow(e, ex, s, i, j, prev)).join('')}</div>
    <button type="button" class="btn s-more" data-act="s-add-set" data-i="${i}">${icon('plus', 18)} Añadir serie</button>`;
}
const moreButton = i => `<button type="button" class="s-dots" data-act="s-menu" data-i="${i}" aria-label="Modificar ${esc(getEx(S.draft.exercises[i].exId).name)}">${icon('more', 20)}</button>`;

/* vista guiada: un ejercicio a la vez, con todos en círculos arriba */
function guidedHtml(list, at) {
  const e = list[at], ex = getEx(e.exId), all = finished(e);
  const figure = hasAnim(e.exId) ? `<span class="thumb"><svg viewBox="${viewBoxFor(e.exId, 1.5)}" data-anim="${esc(e.exId)}" aria-hidden="true">${figureSVG(e.exId, 0)}</svg></span>` : `<span class="thumb none">${icon('dumbbell', 64)}</span>`;
  return `<nav class="s-rail" aria-label="Ejercicios del entreno">${list.map((x, i) => `<button type="button" class="s-dot" data-act="s-go" data-i="${i}"${i === at ? ' aria-current="step"' : ''} aria-label="${esc(getEx(x.exId).name)}, ${x.sets.filter(s => s.done).length} de ${x.sets.length} series">${thumbHTML(x.exId)}${finished(x) ? `<i>${icon('check', 12)}</i>` : ''}</button>`).join('')}
      <button type="button" class="s-dot add" data-act="s-add" aria-label="Añadir ejercicio">${icon('plus', 24)}</button></nav>
    <section class="s-now"><button type="button" class="s-hero" data-act="exercise" data-id="${esc(e.exId)}" aria-label="Ver cómo se hace ${esc(ex.name)}">${figure}</button>
      <div class="s-title"><h2>${esc(ex.name)}</h2>${moreButton(at)}</div>
      ${exerciseBlock(e, at)}
      ${all ? `<div class="s-next">${list[at + 1] ? `<button type="button" class="btn primary block" data-act="s-go" data-i="${at + 1}"><span class="cut">Siguiente: ${esc(getEx(list[at + 1].exId).name)}</span>${icon('chevron', 17)}</button>` : '<button type="button" class="btn primary block" data-act="s-finish">Terminar entreno</button>'}</div>` : ''}</section>`;
}
/* vista de lista: todos los ejercicios seguidos */
const listHtml = list => list.map((e, i) => `<section class="s-item">
    <div class="s-title"><button type="button" class="s-dot" data-act="s-see" data-i="${i}" aria-label="Ver ${esc(getEx(e.exId).name)} en grande">${thumbHTML(e.exId)}${finished(e) ? `<i>${icon('check', 11)}</i>` : ''}</button>
      <h2>${esc(getEx(e.exId).name)}</h2>${moreButton(i)}</div>
    ${exerciseBlock(e, i, true)}</section>`).join('') + `<button type="button" class="btn primary block round" data-act="s-add">${icon('plus', 18)} Añadir ejercicio</button>`;

function renderSession(dir = 0) {
  const d = S.draft, host = session();
  if (!d) return closeSession(true);
  const at = currentIndex(), some = d.exercises.length > 0, list = listView();
  const scroll = dir ? 0 : $('.s-body', host)?.scrollTop || 0, slid = $('.s-rail', host)?.scrollLeft || 0;
  const sets = d.exercises.flatMap(e => e.sets), done = sets.filter(s => s.done).length;
  host.innerHTML = `
    <header class="s-head">
      <button type="button" class="s-tool" data-act="s-min" aria-label="Minimizar">${icon('down', 22)}</button>
      <div class="grow"><b class="s-time" id="sElapsed">${elapsed(Date.now() - d.start)}</b>
        <input id="sName" class="s-name" value="${esc(d.name)}" data-oninput="s-name" aria-label="Nombre del entreno" maxlength="40"></div>
      ${some ? `<button type="button" class="s-tool" data-act="s-view" aria-label="${list ? 'Ver un ejercicio a la vez' : 'Ver todos en lista'}">${icon(list ? 'focus' : 'list', 21)}</button>` : ''}
      <button type="button" class="s-tool" data-act="s-timer" aria-label="Temporizador de descanso">${icon('timer', 22)}</button>
      <button type="button" class="btn small outline" data-act="s-finish">Terminar</button>
      <i class="s-progress" role="progressbar" aria-label="Series hechas" aria-valuemin="0" aria-valuemax="${sets.length}" aria-valuenow="${done}" style="width:${sets.length ? done / sets.length * 100 : 0}%"></i>
    </header>
    <div class="s-body">
      ${!some ? `<div class="s-empty"><button type="button" class="s-dot add" data-act="s-add" aria-label="Añadir ejercicio">${icon('plus', 34)}</button><p class="muted">Añade tu primer ejercicio.</p></div>` : list ? listHtml(d.exercises) : guidedHtml(d.exercises, at)}
      <button type="button" class="link dim s-discard" data-act="s-discard">Descartar entreno</button>
    </div>
    <div class="rest" id="restBar" hidden></div>`;
  const body = $('.s-body', host), rail = $('.s-rail', host);
  if (list && dir) body.scrollTop = $$('.s-item', body)[at]?.offsetTop - body.offsetTop - 8;
  else body.scrollTop = scroll;
  if (rail) {
    if (dir) $('.s-now', host).classList.add(dir > 0 ? 'from-right' : 'from-left');
    const dot = rail.children[at];
    rail.scrollLeft = slid;
    rail.scrollTo({left: dot.offsetLeft - (rail.clientWidth - dot.offsetWidth) / 2, behavior: calm || !dir ? 'auto' : 'smooth'});
  }
  drawRest();
}
function goTo(i) {
  const at = currentIndex();
  if (i === at || i < 0 || i >= S.draft.exercises.length) return;
  S.draft.at = i;
  Store.saveDraft(); renderSession(i - at);
}
/* tocar el círculo en el que ya estás abre sus opciones */
ACT['s-go'] = el => +el.dataset.i === currentIndex() ? ACT['s-menu'](el) : goTo(+el.dataset.i);
function setView(view, at) {
  S.profile.sessionView = view;
  if (at != null) S.draft.at = at;
  Store.saveProfile(); renderSession(1);
}
ACT['s-view'] = () => setView(listView() ? 'guided' : 'list');
ACT['s-see'] = el => setView('guided', +el.dataset.i);
ACT['s-why'] = el => toast(S.draft.exercises[+el.dataset.i].why);
{ // deslizar a los lados cambia de ejercicio
  let from = null;
  session().addEventListener('touchstart', e => { from = e.touches.length === 1 && e.target.closest('.s-now') && !e.target.closest('input, .s-acts') ? e.touches[0] : null; }, {passive: true});
  session().addEventListener('touchend', e => {
    if (!from || !S.draft) return;
    const to = e.changedTouches[0], dx = to.clientX - from.clientX, dy = to.clientY - from.clientY;
    from = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) goTo(currentIndex() + (dx < 0 ? 1 : -1));
  }, {passive: true});
}

CHANGE['s-name'] = el => { S.draft.name = el.value; Store.saveDraft(); };
CHANGE['s-set'] = el => {
  const set = S.draft.exercises[+el.dataset.i].sets[+el.dataset.j], k = el.dataset.k;
  const v = parseNum(el.value);
  set[k] = v == null ? '' : k === 'w' ? Math.round(fromUnit(v) * 1000) / 1000 : Math.round(v);
  if (set.done) {
    const e = S.draft.exercises[+el.dataset.i];
    set.pr = recordsFor(getEx(e.exId), set, pastSets(e.exId, set)).length > 0;
  }
  Store.saveDraft();
};
ACT['s-min'] = () => { closeSession(); Store.flushDraft(); render(); };
/* ---------- récords en directo ---------- */
const doneSets = (e, skip) => e.sets.filter(s => s.done && s !== skip);
/* todo lo hecho antes de esta serie: historial y series ya marcadas hoy */
const pastSets = (exId, skip) => [...setsOf(exId), ...S.draft.exercises.filter(e => e.exId === exId).flatMap(e => doneSets(e, skip))];
function rankUp(m, set) {
  const at = skip => muscleRanks(bestByExercise([...S.workouts, {date: '', exercises: S.draft.exercises.map(e => ({exId: e.exId, sets: doneSets(e, skip)}))}]))[m]?.v;
  const from = at(set), to = at(null);
  return from != null && to > from && rankLabel(to) !== rankLabel(from) ? {m, from, to} : null;
}
const RECORD_TITLES = {rm: 'Nuevo 1RM', w: 'Récord de peso', reps: 'Récord de reps', vol: 'Récord de volumen', time: 'Récord de tiempo'};
function celebrate(ex, set) {
  const recs = recordsFor(ex, set, pastSets(ex.id, set)), up = rankUp(ex.m, set), key = set.w + 'x' + set.reps;
  set.pr = recs.length > 0;
  if (!recs.length && !up || set.told === key) return;
  set.told = key;
  const banner = (medal, kicker, name, value, color = '') => `<span class="medal">${medal}</span>
    <div class="grow"><p class="kicker">${kicker}</p><b class="notice-name">${esc(name)}</b></div><span class="notice-value"${color && ` style="color:${color}"`}>${value}</span>`;
  // un mensaje por aviso: primero el récord y después, si toca, el rango
  notice([
    recs.length && banner(`<i class="disc">${icon('trophy', 21)}</i>`, recs.length > 1 ? 'Nuevo récord' : RECORD_TITLES[recs[0].k], ex.name, describeSet(ex, set)),
    up && banner(badge(up.to, 44), 'Subes de rango', MUSCLES[up.m].name, rankLabel(up.to), rankInfo(up.to).color)
  ].filter(Boolean));
}
ACT['s-check'] = el => {
  S.draft.at = +el.dataset.i;
  const i = +el.dataset.i, j = +el.dataset.j, e = S.draft.exercises[i], s = e.sets[j], ex = getEx(e.exId);
  if (!s.done) {
    if (!(+s.reps > 0)) return toast(ex.type === 't' ? 'Escribe los segundos.' : 'Escribe las repeticiones.');
    if (ex.type === 'w' && !(+s.w > 0)) return toast('Escribe el peso de esta serie.');
    s.done = true;
    for (const next of e.sets.slice(j + 1)) if (next.w === '' && !next.done) next.w = s.w;
    unlockAudio();
    celebrate(ex, s);
    const last = i === S.draft.exercises.length - 1 && e.sets.every(x => x.done);
    if (!last) startRest(e.rest, ex.name);
  } else { s.done = s.pr = false; notice([]); }
  Store.saveDraft();
  renderSession();
};
ACT['s-add-set'] = el => {
  const e = S.draft.exercises[+el.dataset.i], last = e.sets.at(-1);
  e.sets.push({w: last?.w ?? '', reps: last?.reps ?? e.min, rpe: null, done: false});
  Store.saveDraft(); renderSession();
};
ACT['s-add'] = () => openPicker(ids => {
  S.draft.at = S.draft.exercises.length;
  for (const exId of ids) S.draft.exercises.push(buildExercise({exId, sets: 3, ...defaultRange(exId)}));
  Store.saveDraft(); renderSession(1);
});
/* cambiar por otro ejercicio: empieza por los del mismo músculo y respeta las series ya hechas */
ACT['s-swap'] = el => {
  const i = +el.dataset.i, old = S.draft.exercises[i], was = getEx(old.exId);
  openPicker(([exId]) => {
    const done = old.sets.filter(s => s.done), range = getEx(exId).type === was.type ? {min: old.min, max: old.max} : defaultRange(exId);
    const fresh = buildExercise({exId, ...range, rest: old.rest, sets: Math.max(1, old.sets.length - done.length)});
    fresh.before = done.length + (old.before || 0); // series que ya llevaba este hueco de la rutina
    closeAllSheets();
    if (done.length) { old.sets = done; old.left = true; S.draft.exercises.splice(i + 1, 0, fresh); S.draft.at = i + 1; toast('Las series que ya hiciste se quedan guardadas.'); }
    else S.draft.exercises[i] = fresh;
    Store.saveDraft(); renderSession(1);
  }, {title: 'Reemplazar por…', muscle: was.m, skip: old.exId});
};
ACT['s-set-menu'] = el => {
  const {i, j} = el.dataset, e = S.draft.exercises[+i], rpe = e.sets[+j].rpe;
  openSheet(`<p class="muted">¿Cuánto te costó? 10 es que no podías ni una repetición más; 8, que te quedaban dos.</p>
    <div class="rpe-grid">${[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(v => `<button class="btn" data-act="s-rpe-set" data-i="${i}" data-j="${j}" data-v="${v}" aria-pressed="${v === rpe}">${fmtNum(v)}</button>`).join('')}</div>
    ${rpe ? `<button class="btn ghost block" data-act="s-rpe-set" data-i="${i}" data-j="${j}" data-v="">Quitar esfuerzo</button>` : ''}
    ${e.sets.length > 1 ? `<button class="btn danger block" data-act="s-del-set" data-i="${i}" data-j="${j}">Quitar esta serie</button>` : ''}`, {title: `Serie ${+j + 1}`});
};
ACT['s-rpe-set'] = el => {
  S.draft.exercises[+el.dataset.i].sets[+el.dataset.j].rpe = el.dataset.v ? +el.dataset.v : null;
  Store.saveDraft(); closeSheet(); renderSession();
};
ACT['s-del-set'] = el => { S.draft.exercises[+el.dataset.i].sets.splice(+el.dataset.j, 1); Store.saveDraft(); closeSheet(); renderSession(); };
/* descanso de un ejercicio, o ponerlo a contar a mano */
const restGrid = (act, i, now) => `<div class="rpe-grid">${[30, 45, 60, 90, 120, 150, 180, 240].map(v => `<button class="btn" data-act="${act}" data-i="${i}" data-v="${v}" aria-pressed="${v === now}">${elapsed(v * 1000)}</button>`).join('')}</div>`;
ACT['s-rest'] = el => { openSheet(`<p class="muted">Empieza solo cada vez que marcas una serie.</p>${restGrid('s-rest-set', el.dataset.i, S.draft.exercises[+el.dataset.i].rest)}`, {title: 'Descanso entre series'}); };
ACT['s-rest-set'] = el => { S.draft.exercises[+el.dataset.i].rest = +el.dataset.v; Store.saveDraft(); closeSheet(); renderSession(); };
ACT['s-timer'] = () => { openSheet(`<p class="muted">Elige cuánto quieres descansar.</p>${restGrid('s-timer-go', 0)}`, {title: 'Temporizador'}); };
ACT['s-timer-go'] = el => { unlockAudio(); startRest(+el.dataset.v); closeSheet(); drawRest(); };
/* la nota se queda con el ejercicio y vuelve a salir en el próximo entreno */
ACT['s-note'] = el => {
  const {exId} = S.draft.exercises[+el.dataset.i];
  openSheet(`<label class="field"><span>Por ejemplo, el ajuste del asiento. La verás siempre que hagas este ejercicio.</span><textarea id="noteText" rows="3" maxlength="200">${esc(noteOf(exId))}</textarea></label>
    <button class="btn primary block" data-act="s-note-save" data-id="${esc(exId)}">Guardar</button>`, {title: 'Notas'});
};
ACT['s-note-save'] = el => {
  const notes = {...S.profile.notes}, text = $('#noteText').value.trim();
  if (text) notes[el.dataset.id] = text; else delete notes[el.dataset.id];
  S.profile.notes = notes;
  Store.saveProfile(); closeSheet(); renderSession();
};
/* modificar el ejercicio */
const stepper = (label, value, i, k, step = 1) => `<div class="step-row"><span>${label}</span><div class="stepper">
  <button type="button" data-act="s-step" data-i="${i}" data-k="${k}" data-d="${-step}" aria-label="Menos: ${label}">−</button><b>${value}</b>
  <button type="button" data-act="s-step" data-i="${i}" data-k="${k}" data-d="${step}" aria-label="Más: ${label}">+</button></div></div>`;
function menuHtml(i) {
  const e = S.draft.exercises[i], time = getEx(e.exId).type === 't', unit = time ? 'segundos' : 'reps', step = time ? 5 : 1, last = S.draft.exercises.length - 1;
  return `<div class="card steps">${stepper('Series', e.sets.length, i, 'sets')}${stepper('Mínimo de ' + unit, e.min, i, 'min', step)}${stepper('Máximo de ' + unit, e.max, i, 'max', step)}${stepper('Descanso', elapsed(e.rest * 1000), i, 'rest', 15)}</div>
    <button class="btn block" data-act="s-swap" data-i="${i}">${icon('swap', 18)} Reemplazar ejercicio</button>
    ${last ? `<div class="two"><button class="btn" data-act="s-move" data-i="${i}" data-d="-1"${i ? '' : ' disabled'}>${icon('back', 18)} Antes</button>
      <button class="btn" data-act="s-move" data-i="${i}" data-d="1"${i < last ? '' : ' disabled'}>Después ${icon('chevron', 18)}</button></div>` : ''}
    <button class="btn danger block" data-act="s-remove" data-i="${i}">Quitar del entreno</button>
    ${draftRoutine(S.draft) ? '<p class="muted tiny s-only">Al terminar podrás guardar estos cambios en tu rutina.</p>' : ''}`;
}
ACT['s-menu'] = el => { openSheet(menuHtml(+el.dataset.i), {title: getEx(S.draft.exercises[+el.dataset.i].exId).name}).id = 'sMenu'; };
ACT['s-step'] = el => {
  const i = +el.dataset.i, e = S.draft.exercises[i], k = el.dataset.k, d = +el.dataset.d;
  if (k === 'sets') {
    if (d > 0 && e.sets.length < 12) e.sets.push({w: e.sets.at(-1)?.w ?? '', reps: e.sets.at(-1)?.reps ?? e.min, rpe: null, done: false});
    else if (d < 0 && e.sets.length > 1) { if (e.sets.at(-1).done) return toast('Esa serie ya está hecha. Desmárcala antes de quitarla.'); e.sets.pop(); }
  } else if (k === 'rest') e.rest = clamp(e.rest + d, 15, 600);
  else {
    e[k] = clamp(e[k] + d, 1, 600);
    if (k === 'min') e.max = Math.max(e.max, e.min); else e.min = Math.min(e.min, e.max);
  }
  Store.saveDraft(); $('#sMenu').innerHTML = menuHtml(i); renderSession();
};
ACT['s-move'] = el => {
  const list = S.draft.exercises, i = +el.dataset.i, j = i + +el.dataset.d;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  S.draft.at = j;
  Store.saveDraft(); $('#sMenu').innerHTML = menuHtml(j); renderSession();
};
ACT['s-remove'] = el => { S.draft.exercises.splice(+el.dataset.i, 1); Store.saveDraft(); closeSheet(); renderSession(); };
ACT['s-discard'] = async () => {
  if (!await confirmBox('¿Descartar este entreno? No se guardará.', 'Descartar')) return;
  Store.clearDraft(); notice([]); closeSession(true); render();
};

/* descanso */
function unlockAudio() {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  } catch (e) {}
}
function beep() {
  try {
    [660, 880, 1320].forEach((f, k) => {
      const t = audioCtx.currentTime + k * .14, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(.25, t + .01);
      g.gain.exponentialRampToValueAtTime(.0001, t + .13);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + .15);
    });
  } catch (e) {}
  try { navigator.vibrate?.([120, 60, 120]); } catch (e) {}
}
function startRest(seconds, name) { rest = {end: Date.now() + seconds * 1000, total: seconds, name}; }
function drawRest() {
  const el = $('#restBar');
  if (!el) return;
  if (!rest) { el.hidden = true; return; }
  const left = rest.end - Date.now();
  if (el.hidden || !el.firstElementChild) {
    el.innerHTML = `<div class="rest-progress"><i></i></div>
      <div class="rest-mid"><span>${icon('moon', 14)} Descanso</span><b></b></div>
      <button type="button" class="rest-btn" data-act="rest-add" data-v="-15">−15s</button>
      <button type="button" class="rest-btn" data-act="rest-add" data-v="15">+15s</button>
      <button type="button" class="rest-btn skip" data-act="rest-skip" aria-label="Saltar descanso">${icon('skip', 22)}</button>`;
    el.hidden = false;
  }
  $('b', el).textContent = elapsed(Math.ceil(left / 1000) * 1000);
  $('i', el).style.width = clamp(left / (rest.total * 1000), 0, 1) * 100 + '%';
}
function tick() {
  if (rest && Date.now() >= rest.end) { rest = null; beep(); toast('¡Descanso terminado! A por la siguiente serie.'); }
  if (!S.draft || (session().hidden && !rest)) { clearInterval(sessionClock); return; }
  if (!session().hidden) {
    const t = $('#sElapsed');
    if (t) t.textContent = elapsed(Date.now() - S.draft.start);
    drawRest();
  }
}
ACT['rest-add'] = el => { rest.end += +el.dataset.v * 1000; rest.total = Math.max(rest.total, (rest.end - Date.now()) / 1000); drawRest(); };
ACT['rest-skip'] = () => { rest = null; drawRest(); };

/* final */
ACT['s-finish'] = async () => {
  const d = S.draft;
  const exercises = d.exercises.map(e => ({exId: e.exId, sets: e.sets.filter(s => s.done).map(s => ({w: +s.w || 0, reps: +s.reps, ...(s.rpe ? {rpe: s.rpe} : {})}))}))
    .filter(e => e.sets.length);
  if (!exercises.length) return toast('Marca al menos una serie como hecha antes de terminar.');
  const pending = sum(d.exercises, e => e.sets.filter(s => !s.done).length);
  if (pending && !await confirmBox(`${pending === 1 ? 'Queda 1 serie' : `Quedan ${pending} series`} sin marcar. Solo se guardan las marcadas.`, 'Terminar')) return;

  const before = bestByExercise(S.workouts), beforeM = muscleRanks(before);
  const workout = {id: d.id, date: new Date(d.start).toISOString(), name: d.name.trim() || 'Entreno',
    duration: clamp(Math.round((Date.now() - d.start) / 60000), 1, 300), exercises};
  const records = new Map(); // ejercicio → sus mejores marcas nuevas de hoy
  for (const e of exercises) {
    const past = setsOf(e.exId), top = records.get(e.exId) || {};
    for (const s of e.sets) for (const r of recordsFor(getEx(e.exId), s, past)) if (!top[r.k] || r.v > top[r.k].v) top[r.k] = r;
    if (Object.keys(top).length) records.set(e.exId, top);
  }
  workout.prs = [...records.keys()];
  S.workouts.push(workout);
  const afterM = muscleRanks(bestByExercise(S.workouts));
  const ups = Object.keys(afterM).filter(m => !beforeM[m] || rankLabel(afterM[m].v) !== rankLabel(beforeM[m].v) && afterM[m].v > beforeM[m].v)
    .map(m => ({m, from: beforeM[m]?.v ?? null, to: afterM[m].v})).sort((a, b) => b.to - a.to);

  const change = routineChange(d);
  Store.save('workouts', workout);
  Store.clearDraft();
  closeSession(true);
  render();
  notice([]);
  showSummary(workout, ups, records, change);
};

/* ---------- llevar a la rutina lo que cambiaste entrenando ---------- */
const draftRoutine = d => S.routines.find(r => r.id === d?.routineId);
function routineChange(d) {
  const r = draftRoutine(d);
  if (!r) return null;
  // un ejercicio reemplazado a medias («left») sale de la rutina; el nuevo entra con las series de los dos
  const items = d.exercises.filter(e => !e.left).map(e => ({exId: e.exId, sets: clamp(e.sets.length + (e.before || 0), 1, 12), min: e.min, max: e.max, rest: e.rest}));
  const was = r.items.map(i => ({exId: i.exId, sets: i.sets || 3, min: i.min || 8, max: i.max || 12, rest: i.rest || S.profile.restDefault || 120}));
  if (!items.length || JSON.stringify(items) === JSON.stringify(was)) return null;
  const name = i => getEx(i.exId).name, left = [...was], kept = [], lines = [];
  for (const now of items) {
    const k = left.findIndex(i => i.exId === now.exId);
    if (k < 0) { lines.push(`Nuevo: ${name(now)}`); continue; }
    const [old] = left.splice(k, 1), unit = getEx(now.exId).type === 't' ? 's' : 'reps', diff = [];
    kept.push(old);
    if (old.sets !== now.sets) diff.push(`${old.sets} → ${plural(now.sets, 'serie')}`);
    if (old.min !== now.min || old.max !== now.max) diff.push(`${old.min}-${old.max} → ${now.min}-${now.max} ${unit}`);
    if (old.rest !== now.rest) diff.push(`descanso ${elapsed(old.rest * 1000)} → ${elapsed(now.rest * 1000)}`);
    if (diff.length) lines.push(`${name(now)}: ${diff.join(', ')}`);
  }
  lines.push(...left.map(i => `Fuera: ${name(i)}`));
  if (kept.some((old, i) => was.filter(x => kept.includes(x))[i] !== old)) lines.push('Otro orden de ejercicios');
  return {id: r.id, name: r.name, items, lines};
}
let pendingChange = null;
ACT['routine-keep'] = el => {
  const r = S.routines.find(x => x.id === pendingChange?.id);
  if (!r) return;
  r.items = pendingChange.items;
  Store.save('routines', r);
  el.closest('.keep').innerHTML = `<p class="kept">${icon('check', 18)} Guardado en «${esc(r.name)}»</p>`;
};

function showSummary(w, ups, records, change = null) {
  pendingChange = change;
  const el = document.createElement('div');
  el.className = 'summary';
  const sparks = Array.from({length: 36}, (_, i) => `<i style="--a:${i * 10}deg;--d:${90 + (i * 37) % 110}px;--t:${(i % 6) * .05}s;background:${['#ecd39c', '#d6b26e', '#f5f1e8', '#a8854a'][i % 4]}"></i>`).join('');
  el.innerHTML = `<div class="summary-in">
    <div class="burst"><span class="burst-core">${icon('trophy', 56)}</span>${sparks}</div>
    <h1>¡Entreno completado!</h1><p class="muted">${esc(w.name)}</p>
    ${workoutTiles(w)}
    ${change ? `<section class="card keep"><h3>Hoy cambiaste «${esc(change.name)}»</h3><ul>${change.lines.slice(0, 5).map(l => `<li>${esc(l)}</li>`).join('')}${change.lines.length > 5 ? `<li>y ${change.lines.length - 5} más</li>` : ''}</ul>
      <button class="btn outline block" data-act="routine-keep">Guardar en la rutina</button></section>` : ''}
    ${ups.length ? `<h2 class="sec">Subiste de rango</h2><div class="list">${ups.slice(0, 6).map(u => `<div class="row-card up">
        ${badge(u.from, 34)}<span class="arrow">${icon('chevron', 16)}</span>${badge(u.to, 48)}
        <span class="grow"><b>${MUSCLES[u.m].name}</b><small style="color:${rankInfo(u.to).color}">${rankLabel(u.to)}</small></span></div>`).join('')}</div>` : ''}
    ${w.prs.length ? `<h2 class="sec">Récords personales</h2><div class="list">${w.prs.map(id => `<div class="row-card">
        <span class="row-icon small gold">${icon('trophy', 18)}</span><span class="grow"><b>${esc(getEx(id).name)}</b><small>${Object.values(records.get(id)).map(r => `${r.label}: ${r.now}`).join(' · ')}</small></span></div>`).join('')}</div>` : ''}
    <button class="btn primary block" data-act="summary-close">Listo</button></div>`;
  $('#overlays').append(el);
}
ACT['summary-close'] = () => { $('.summary')?.remove(); render(); };
