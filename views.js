'use strict';
/* Forja: pantallas (inicio, rangos, entrenar, progreso, perfil). */

const ROUTES = ['inicio', 'rangos', 'entrenar', 'progreso'];
const UI = {route: 'inicio', rankTab: 'mapa', progressTab: 'actividad', strengthEx: null};

const initials = name => (String(name || '?').trim()[0] || '?').toUpperCase();
const avatar = (name, size = 40) => `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${size * .44}px">${esc(initials(name))}</span>`;
const stats = () => {
  const best = bestByExercise(S.workouts);
  const muscles = muscleRanks(best);
  return {best, muscles, v: overallV(muscles)};
};
const rankColor = muscles => m => muscles[m] ? RANKS[rankInfo(muscles[m].v).i].color : '#34322e';
const bar = (p, color) => `<div class="bar"><i style="width:${Math.round(clamp(p, 0, 1) * 100)}%;background:${color}"></i></div>`;

function render() {
  if (Store.mode === 'loading') return;
  const onboarding = !S.profile?.onboarded;
  $('#app').classList.toggle('onboarding', onboarding);
  if (onboarding) return renderOnboarding();
  const view = $('#view');
  view.innerHTML = VIEWS[UI.route]();
  $$('.tab').forEach(t => t.setAttribute('aria-current', t.dataset.v === UI.route ? 'page' : 'false'));
  $('#profileBtn').innerHTML = avatar(S.profile.name, 38);
  $('#demoBar').hidden = Store.mode !== 'demo';
}
function go(route) {
  if (location.hash === '#' + route) { onRoute(); return; }
  location.hash = route;
}
function onRoute() {
  const h = location.hash.slice(1);
  UI.route = ROUTES.includes(h) ? h : 'inicio';
  closeAllSheets();
  render();
  $('#view').scrollTop = 0;
}
ACT.go = el => go(el.dataset.v);

/* ================= INICIO ================= */
function nextRoutine() {
  const list = [...S.routines].sort((a, b) => a.created - b.created);
  if (!list.length) return null;
  const last = sortedWorkouts().find(w => list.some(r => r.name === w.name));
  return last ? list[(list.findIndex(r => r.name === last.name) + 1) % list.length] : list[0];
}
function weeklyVolume(n) {
  const start = addDays(weekStart(new Date()), -(n - 1) * 7);
  return Array.from({length: n}, (_, i) => {
    const d = addDays(start, i * 7), key = dayKey(d);
    const list = S.workouts.filter(w => weekKey(w.date) === key);
    const value = Math.round(toUnit(sum(list, workoutVolume)));
    return {label: fmtShort(d), value, tip: `Semana del ${fmtShort(d)}: ${fmtNum(value, 0)} ${units()} en ${plural(list.length, 'entreno')}`};
  });
}

const estimateMinutes = items => Math.max(5, Math.round(sum(items, i => (+i.sets || 3) * ((+i.rest || 90) + 40)) / 300) * 5);
const thumbStrip = (items, live = false) => `<div class="strip">${items.slice(0, 5).map((it, i) => demoButton(it.exId, live && i === 0)).join('')}</div>`;
const routineFacts = r => `${plural(r.items.length, 'ejercicio')} · ${plural(sum(r.items, i => +i.sets || 0), 'serie')} · unos ${estimateMinutes(r.items)} min`;

function todayCard(next) {
  if (S.draft) {
    const sets = S.draft.exercises.flatMap(e => e.sets), done = sets.filter(s => s.done).length;
    return `<section class="card hero"><span class="kicker">Entreno en curso</span><h2>${esc(S.draft.name)}</h2>
      <p class="muted">Llevas ${done} de ${plural(sets.length, 'serie')}</p>
      <button class="btn primary block" data-act="resume">${icon('play', 16)} Continuar</button></section>`;
  }
  if (!next) return `<section class="card hero"><span class="kicker">Empieza aquí</span><h2>Crea tu rutina</h2>
    <p class="muted">Elige tus ejercicios, series y repeticiones.</p>
    <button class="btn primary block" data-act="routine-new">${icon('plus', 18)} Crear mi rutina</button></section>`;
  return `<section class="card hero"><span class="kicker">Hoy te toca</span><h2>${esc(next.name)}</h2>
    <p class="muted">${routineFacts(next)}</p>
    ${thumbStrip(next.items, true)}
    <button class="btn primary block" data-act="start" data-id="${esc(next.id)}">${icon('play', 16)} Empezar entreno</button></section>`;
}

const VIEWS = {};
VIEWS.inicio = () => {
  const {v} = stats();
  const goal = S.profile.weeklyGoal || 3;
  const done = trainedDaysByWeek(S.workouts).get(dayKey(weekStart(new Date()))) || new Set();
  const streak = streakWeeks(S.workouts, goal);
  const ws = weekStart(new Date()), today = dayKey(new Date());
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((l, i) => {
    const k = dayKey(addDays(ws, i));
    return `<span class="day ${done.has(k) ? 'on' : ''} ${k === today ? 'today' : ''}"><i>${done.has(k) ? icon('check', 15) : ''}</i>${l}</span>`;
  }).join('');
  const last = sortedWorkouts()[0];
  const info = v != null ? rankInfo(v) : null;

  return `
  <header class="greet"><span class="kicker">${new Date().toLocaleDateString('es', {weekday: 'long', day: 'numeric', month: 'long'})}</span>
    <h1>Hola, <b>${esc(S.profile.name)}</b></h1></header>

  ${todayCard(nextRoutine())}

  ${backupDue() ? `<section class="card remind"><div class="card-head"><span class="row-icon">${icon('shield', 20)}</span><span class="grow"><b>Guarda una copia</b><small>Llevas más de dos semanas sin hacerla. Si borras la app sin copia, pierdes tus datos.</small></span></div>
    <div class="two"><button class="btn small" data-act="backup-later">Ahora no</button><button class="btn small primary" data-act="backup">Guardar copia</button></div></section>` : ''}

  <button class="card week-card" data-act="streak">
    <span class="card-head"><span><span class="kicker">Esta semana</span><strong class="count">${done.size}<small>de ${goal} entrenos</small></strong></span>
      <span class="streak-pill">${icon('flame', 16)} ${streak ? plural(streak, 'semana') + ' de racha' : 'Empieza tu racha'}</span></span>
    <span class="week">${days}</span>
  </button>

  <button class="card rank-hero" data-act="go" data-v="rangos" style="--glow:${info ? info.color : '#d6b26e'}">
    ${badge(v, 76)}
    <span class="rank-meta">
      <span class="kicker">Rango global</span>
      <strong class="rank-name" style="color:${info ? info.color : 'var(--ink)'}">${info ? info.label : 'Sin rango'}</strong>
      ${info ? bar(info.progress, info.color) + `${info.nextLabel ? `<small>Siguiente: ${info.nextLabel}</small>` : ''}`
        : '<small>Registra tu primer entreno para descubrirlo.</small>'}
    </span>
  </button>

  <section class="card">
    <div class="card-head"><h3>Volumen semanal</h3><span class="muted tiny">${units()}</span></div>
    ${barChart(weeklyVolume(8), {height: 130})}
  </section>

  ${last ? `<h2 class="sec">Último entreno</h2>${workoutRow(last)}` : ''}`;
};

function workoutRow(w) {
  return `<button class="row-card" data-act="workout" data-id="${esc(w.id)}">
    <span class="row-icon">${icon('dumbbell', 22)}</span>
    <span class="grow"><b>${esc(w.name)}</b><small>${[fmtDate(w.date), w.duration ? w.duration + '\u00a0min' : '', fmtNum(toUnit(workoutVolume(w)), 0) + '\u00a0' + units()].filter(Boolean).join(' · ')}</small></span>
    ${w.prs?.length ? `<span class="pill gold">${w.prs.length} PR</span>` : ''}${icon('chevron', 18)}</button>`;
}

const workoutTiles = w => `<div class="tiles">${w.duration ? `<div><b>${w.duration}</b><span>${w.duration === 1 ? 'Minuto' : 'Minutos'}</span></div>` : ''}
    <div><b>${bigNum(toUnit(workoutVolume(w)))}</b><span>${units()}</span></div><div><b>${workoutSets(w)}</b><span>${workoutSets(w) === 1 ? 'Serie' : 'Series'}</span></div></div>`;

ACT.streak = () => {
  const goal = S.profile.weeklyGoal || 3, {run: streak, best: bestRun} = streakRuns(S.workouts, goal);
  openSheet(`<div class="streak-hero"><span class="big-flame ${streak ? 'on' : ''}">${icon('flame', 96)}</span>
      <b>${streak}</b><span>${streak === 1 ? 'semana' : 'semanas'} cumpliendo ${plural(goal, 'entreno')}</span></div>
    <p class="muted s-only">Si fallas una semana suelta, la racha sigue. Se pierde si fallas dos seguidas.</p>
    <div class="tiles"><div><b>${bestRun}</b><span>Mejor racha</span></div><div><b>${S.workouts.length}</b><span>${S.workouts.length === 1 ? 'Entreno' : 'Entrenos'} en total</span></div></div>
    <div class="card">${heatmap(16)}</div>`, {title: 'Tu racha'});
};

/* ================= RANGOS ================= */
VIEWS.rangos = () => {
  const {best, muscles, v} = stats();
  let body;
  if (UI.rankTab === 'mapa') {
    const rows = Object.keys(MUSCLES).sort((a, b) => (muscles[b]?.v ?? -1) - (muscles[a]?.v ?? -1)).map(m => {
      const r = muscles[m], info = r ? rankInfo(r.v) : null;
      return `<button class="row-card" data-act="muscle" data-m="${m}">${badge(r ? r.v : null, 42)}
        <span class="grow"><b>${MUSCLES[m].name}</b>${r ? bar(info.progress, info.color) : '<small>Aún sin datos</small>'}</span>
        <span class="rank-tag" style="color:${info ? info.color : 'var(--faint)'}">${info ? info.label : ''}</span></button>`;
    }).join('');
    body = `<section class="card map-card">
        <div class="map-head">${badge(v, 52)}<span><span class="kicker">Global</span><b>${v != null ? rankLabel(v) : 'Sin rango'}</b></span></div>
        ${bodyMap(rankColor(muscles), {clickable: true})}
        <div class="legend">${RANKS.map(r => `<span><i style="background:${r.color}"></i>${r.name}</span>`).join('')}</div>
      </section>
      <h2 class="sec">Por músculo</h2><div class="list">${rows}</div>`;
  } else {
    const list = [...best].sort((a, b) => b[1].v - a[1].v);
    body = list.length ? `<div class="list">${list.map(([id, b]) => {
      const ex = getEx(id), info = rankInfo(b.v);
      return `<button class="row-card" data-act="exercise" data-id="${esc(id)}">${badge(b.v, 42)}
        <span class="grow"><b>${esc(ex.name)}</b><small>${describeSet(ex, b.set)}${ex.type === 'w' ? ' · 1RM ' + fmtW(e1rm(b.set.w, b.set.reps)) : ''}</small></span>
        <span class="rank-tag" style="color:${info.color}">${info.label}</span></button>`;
    }).join('')}</div>` : '<p class="empty">Cuando registres series, aquí verás el rango de cada ejercicio.</p>';
  }
  return `<h1 class="page">Tus rangos</h1>
    ${seg('Vista', [['mapa', 'Mapa muscular'], ['ejercicios', 'Ejercicios']], UI.rankTab, 'rank-tab')}
    ${body}
    <button class="btn ghost block" data-act="rank-info">${icon('info', 18)} ¿Cómo funcionan los rangos?</button>`;
};
ACT['rank-tab'] = el => { UI.rankTab = el.dataset.v; render(); };
ACT['rank-info'] = () => openSheet(`
  <p class="muted">Cada ejercicio compara tu fuerza con tu peso corporal y tu sexo. Cada músculo toma tu mejor ejercicio, y el rango global promedia tus zonas. Del Hierro al Campeón hay tres divisiones (I, II, III).</p>
  <div class="list">${RANKS.map((r, i) => `<div class="row-card">${badge(i, 46)}<b class="grow" style="color:${r.color}">${r.name}</b></div>`).reverse().join('')}</div>
  <p class="note">Los umbrales son estimaciones orientativas de Forja, no una estadística oficial.</p>`, {title: 'Rangos'});

ACT.muscle = el => {
  const m = el.dataset.m, {best, muscles} = stats(), r = muscles[m];
  const info = r ? rankInfo(r.v) : null;
  let goalHtml = '';
  if (r && info.nextV != null) {
    const ex = getEx(r.exId), scale = r.direct ? 1 : .8, target = info.nextV / scale;
    if (target <= 8) goalHtml = `<div class="goal-box">${icon('arrowUp', 20)}<span>Para <b>${info.nextLabel}</b>: ${describeTarget(ex, targetFor(ex, target))} en ${esc(ex.name)}</span></div>`;
  }
  const list = allExercises().filter(e => e.m === m).sort((a, b) => (best.get(b.id)?.v ?? -1) - (best.get(a.id)?.v ?? -1));
  openSheet(`<div class="hero-rank">${badge(r ? r.v : null, 110)}
      <strong style="color:${info ? info.color : 'var(--muted)'}">${info ? info.label : 'Sin datos todavía'}</strong>
      ${r ? `<small>Mejor marca: ${esc(getEx(r.exId).name)}, ${describeSet(getEx(r.exId), r.set)} (${fmtShort(r.date)})</small>` : '<small>Registra un ejercicio de la lista para obtener rango.</small>'}</div>
    ${goalHtml}
    <h2 class="sec">Ejercicios para ${MUSCLES[m].name.toLowerCase()}</h2>
    <div class="list">${list.map(e => exerciseRow(e, best)).join('')}</div>`, {title: MUSCLES[m].name});
};
function exerciseRow(e, best, act = 'exercise', selected = false) {
  const b = best.get(e.id);
  return `<button class="row-card ${selected ? 'selected' : ''}" data-act="${act}" data-id="${esc(e.id)}">
    ${thumbHTML(e.id)}
    <span class="grow"><b>${esc(e.name)}</b><small>${MUSCLES[e.m].name} · ${EQUIPMENT[e.eq]}</small></span>
    ${b ? badge(b.v, 30) : ''}
    ${act !== 'pick' ? icon('chevron', 18) : `<span class="tick">${selected ? icon('check', 18) : icon('plus', 18)}</span>`}</button>`;
}

function exerciseHistory(id) {
  const ex = getEx(id);
  return [...S.workouts].sort((a, b) => a.date.localeCompare(b.date)).flatMap(w => {
    const sets = w.exercises.filter(e => e.exId === id).flatMap(e => e.sets);
    if (!sets.length) return [];
    const top = sets.reduce((a, s) => setScore(ex, s, S.profile.weight) > setScore(ex, a, S.profile.weight) ? s : a);
    const value = ex.type === 'w' ? Math.round(toUnit(e1rm(top.w, top.reps)) * 10) / 10 : top.reps;
    return [{label: fmtShort(w.date), value, tip: `${fmtShort(w.date)}: ${describeSet(ex, top)}`}];
  }).slice(-20);
}
ACT.exercise = el => {
  const id = el.dataset.id, ex = getEx(id), b = stats().best.get(id);
  const info = b ? rankInfo(b.v) : null;
  const rows = RANKS.map((r, i) => i === 0 ? '' : `<tr class="${info && info.i === i ? 'me' : ''}"><td>${badge(i, 26)} ${r.name}</td><td>${describeTarget(ex, targetFor(ex, i))}</td></tr>`).join('');
  openSheet(`${hasAnim(id) ? playerHTML(id) : ''}
    <p class="chips-line"><span class="pill m1">${MUSCLES[ex.m].name}</span>${(ex.sec || []).map(m => `<span class="pill m2">${MUSCLES[m].name}</span>`).join('')}<span class="pill dim">${EQUIPMENT[ex.eq]}</span></p>
    ${ex.tip ? `<div class="goal-box">${icon('info', 20)}<span>${esc(ex.tip)}</span></div>` : ''}
    <div class="hero-rank">${badge(b ? b.v : null, 96)}
      <strong style="color:${info ? info.color : 'var(--muted)'}">${info ? info.label : 'Sin marca todavía'}</strong>
      ${b ? `<small>Récord: ${describeSet(ex, b.set)}${ex.type === 'w' ? ' · 1RM estimado ' + fmtW(e1rm(b.set.w, b.set.reps)) : ''}</small>` : ''}</div>
    ${info && info.nextV != null ? `<div class="goal-box">${icon('arrowUp', 20)}<span>Para <b>${info.nextLabel}</b>: ${describeTarget(ex, targetFor(ex, info.nextV))}</span></div>` : ''}
    <div class="card"><div class="card-head"><h3>${ex.type === 'w' ? '1RM estimado' : ex.type === 't' ? 'Mejor tiempo' : 'Mejores repeticiones'}</h3><span class="muted">${ex.type === 'w' ? units() : ex.type === 't' ? 's' : 'reps'}</span></div>${lineChart(exerciseHistory(id))}</div>
    <div class="card"><h3>Qué necesitas para cada rango${ex.type === 'w' ? ' (8 reps)' : ''}</h3><table class="table">${rows}</table></div>`, {title: ex.name});
};

/* ================= ENTRENAR ================= */
VIEWS.entrenar = () => {
  const routines = [...S.routines].sort((a, b) => a.created - b.created);
  return `<h1 class="page">Entrenar</h1>
  ${S.draft ? todayCard(null) : ''}
  <div class="two">
    <button class="btn" data-act="start">${icon('plus', 18)} Entreno vacío</button>
    <button class="btn outline" data-act="routine-new">${icon('edit', 17)} Nueva rutina</button>
  </div>
  <h2 class="sec">Mis rutinas</h2>
  <div class="list">${routines.map(r => `<article class="card routine">
      <div class="card-head"><h3>${esc(r.name)}</h3>
        <button class="icon-btn" data-act="routine-edit" data-id="${esc(r.id)}" aria-label="Editar ${esc(r.name)}">${icon('edit', 17)}</button></div>
      <p class="muted tiny">${routineFacts(r)}</p>
      ${thumbStrip(r.items)}
      <button class="btn outline block" data-act="start" data-id="${esc(r.id)}">Empezar</button></article>`).join('')
    || '<p class="empty">Todavía no tienes rutinas. Crea la primera con «Nueva rutina».</p>'}</div>
  <h2 class="sec">Más</h2>
  <div class="list">
    <button class="row-card" data-act="import"><span class="row-icon">${icon('upload', 20)}</span><span class="grow"><b>Importar historial</b><small>Desde Strong, Hevy o texto pegado</small></span>${icon('chevron', 18)}</button>
  </div>`;
};
/* editor de rutinas */
let editing = null;
function editorHtml() {
  return `<label class="field"><span>Nombre</span><input id="rName" data-oninput="r-name" value="${esc(editing.name)}" maxlength="40"></label>
  <div class="list">${editing.items.map((it, i) => {
    const ex = getEx(it.exId);
    return `<div class="card edit-item"><div class="card-head">${demoButton(it.exId)}<div class="grow"><h3>${esc(ex.name)}</h3><span class="tools">
        <button class="icon-btn" data-act="r-move" data-i="${i}" data-d="-1" aria-label="Subir">${icon('up', 16)}</button>
        <button class="icon-btn" data-act="r-move" data-i="${i}" data-d="1" aria-label="Bajar">${icon('down', 16)}</button>
        <button class="icon-btn" data-act="r-del" data-i="${i}" aria-label="Quitar">${icon('trash', 16)}</button></span></div></div>
      <div class="four">${[['sets', 'Series'], ['min', repsLabel(ex) + ' mín'], ['max', repsLabel(ex) + ' máx'], ['rest', 'Desc. (s)']].map(([k, label]) =>
        `<label class="field"><span>${label}</span><input id="r-${k}-${i}" inputmode="numeric" data-oninput="r-num" data-i="${i}" data-k="${k}" value="${esc(it[k])}"></label>`).join('')}</div></div>`;
  }).join('')}</div>
  <button class="btn block" data-act="r-add">${icon('plus', 18)} Añadir ejercicio</button>
  <button class="btn primary block" data-act="r-save">Guardar rutina</button>
  ${S.routines.some(r => r.id === editing.id) ? '<button class="btn danger block" data-act="r-remove">Borrar rutina</button>' : ''}`;
}
function openEditor(routine) {
  editing = clean(routine);
  openSheet(editorHtml(), {title: 'Rutina'}).id = 'editor';
}
const refreshEditor = () => { const el = $('#editor'); if (el) el.innerHTML = editorHtml(); };
ACT['routine-new'] = () => openEditor({id: newId(), name: 'Mi rutina', source: 'custom', created: Date.now(), items: []});
ACT['routine-edit'] = el => openEditor(S.routines.find(r => r.id === el.dataset.id));
CHANGE['r-name'] = el => editing.name = el.value;
CHANGE['r-num'] = el => editing.items[+el.dataset.i][el.dataset.k] = parseInt(el.value, 10) || '';
ACT['r-move'] = el => {
  const i = +el.dataset.i, j = i + +el.dataset.d;
  if (j < 0 || j >= editing.items.length) return;
  [editing.items[i], editing.items[j]] = [editing.items[j], editing.items[i]];
  refreshEditor();
};
ACT['r-del'] = el => { editing.items.splice(+el.dataset.i, 1); refreshEditor(); };
ACT['r-add'] = () => openPicker(ids => {
  for (const exId of ids) editing.items.push({exId, sets: 3, ...defaultRange(exId), rest: S.profile.restDefault || 120});
  refreshEditor();
});
ACT['r-save'] = () => {
  if (!editing.items.length) return toast('Añade al menos un ejercicio.');
  editing.name = editing.name.trim() || 'Mi rutina';
  editing.items.forEach(i => { i.sets = clamp(+i.sets || 3, 1, 12); i.min = +i.min || 8; i.max = Math.max(+i.max || i.min, i.min); i.rest = +i.rest || 90; });
  const k = S.routines.findIndex(r => r.id === editing.id);
  if (k >= 0) S.routines[k] = editing; else S.routines.push(editing);
  Store.save('routines', editing);
  closeSheet(); render(); toast('Rutina guardada');
};
ACT['r-remove'] = async () => {
  if (!await confirmBox('¿Borrar esta rutina? Tu historial no se toca.', 'Borrar')) return;
  S.routines = S.routines.filter(r => r.id !== editing.id);
  Store.remove('routines', editing.id);
  closeSheet(); render();
};

/* selector de ejercicios */
const picker = {onPick: null, selected: new Set(), q: '', muscle: '', skip: ''};
function pickerList() {
  const {best} = stats(), q = picker.q.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const list = allExercises().filter(e => e.id !== picker.skip && (!picker.muscle || e.m === picker.muscle) &&
    (!q || e.name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').includes(q)));
  return list.map(e => exerciseRow(e, best, picker.skip ? 'pick-one' : 'pick', picker.selected.has(e.id))).join('')
    || '<p class="empty">No hay ejercicios con ese nombre. Puedes crearlo abajo.</p>';
}
/* con «skip» se elige uno solo, para sustituir a ese ejercicio */
function openPicker(onPick, {title = 'Añadir ejercicios', muscle = '', skip = ''} = {}) {
  Object.assign(picker, {onPick, selected: new Set(), q: '', muscle, skip});
  const body = openSheet(`
    <input id="pickerSearch" type="search" placeholder="Buscar entre ${allExercises().length} ejercicios" data-oninput="picker-q" autocomplete="off">
    <div class="chips" id="pickerChips">${[['', 'Todos'], ...Object.entries(MUSCLES).map(([k, m]) => [k, m.name])].map(([k, label]) =>
      `<button class="chip" data-act="picker-m" data-v="${k}" aria-pressed="${k === muscle}">${label}</button>`).join('')}</div>
    <div class="list" id="pickerList">${pickerList()}</div>
    <button class="btn ghost block" data-act="custom-ex">${icon('plus', 18)} Crear ejercicio propio</button>
    ${!skip ? '<div class="sticky"><button class="btn primary block" id="pickerAdd" data-act="picker-add" disabled>Elige ejercicios</button></div>' : ''}`,
    {title});
  body.id = 'picker';
  const chosen = muscle && $('#pickerChips [aria-pressed="true"]');
  if (chosen) chosen.parentNode.scrollLeft = chosen.offsetLeft - 20;
}
const refreshPicker = () => { const el = $('#pickerList'); if (el) el.innerHTML = pickerList(); };
CHANGE['picker-q'] = el => { picker.q = el.value; refreshPicker(); };
ACT['picker-m'] = el => {
  picker.muscle = el.dataset.v;
  $$('#pickerChips .chip').forEach(c => c.setAttribute('aria-pressed', c === el));
  refreshPicker();
};
ACT.pick = el => {
  const id = el.dataset.id;
  picker.selected.has(id) ? picker.selected.delete(id) : picker.selected.add(id);
  refreshPicker();
  const btn = $('#pickerAdd'), n = picker.selected.size;
  btn.disabled = !n;
  btn.textContent = n ? `Añadir ${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}` : 'Elige ejercicios';
};
ACT['pick-one'] = el => picker.onPick([el.dataset.id]);
ACT['picker-add'] = () => { const ids = [...picker.selected], fn = picker.onPick; closeSheet(); fn(ids); };
ACT['custom-ex'] = () => openSheet(`
  <label class="field"><span>Nombre del ejercicio</span><input id="cxName" maxlength="50"></label>
  <label class="field"><span>Músculo principal</span><span class="select"><select id="cxMuscle">${Object.entries(MUSCLES).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select>${icon('down', 18)}</span></label>
  <label class="field"><span>Equipo</span><span class="select"><select id="cxEq">${Object.entries(EQUIPMENT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>${icon('down', 18)}</span></label>
  <button class="btn primary block" data-act="custom-save">Crear ejercicio</button>`, {title: 'Ejercicio propio'});
ACT['custom-save'] = () => {
  const name = $('#cxName').value.trim();
  if (!name) return toast('Ponle un nombre al ejercicio.');
  const ex = customExercise(name, $('#cxMuscle').value, $('#cxEq').value);
  (S.profile.custom ||= []).push(ex);
  Store.saveProfile();
  closeSheet(); refreshPicker(); toast('Ejercicio creado');
};
function customExercise(name, m, eq) {
  const type = eq === 'cuerpo' ? 'bw' : 'w';
  const similar = [...EXERCISES.values()].filter(e => e.m === m && e.type === type && e.eq === eq)[0]
    || [...EXERCISES.values()].filter(e => e.m === m && e.type === type)[0];
  return {id: 'c-' + newId(), name, m, sec: [], eq, type, std: similar ? similar.std : type === 'bw' ? [0, 5, 10, 15, 20, 28, 36, 45, 60] : 1.2, tip: ''};
}

/* ================= PROGRESO ================= */
VIEWS.progreso = () => {
  const tab = PROGRESS[UI.progressTab] ? UI.progressTab : 'actividad';
  return `<h1 class="page">Progreso</h1>
    ${seg('Sección', [['actividad', 'Actividad'], ['fuerza', 'Fuerza']], tab, 'progress-tab')}
    ${PROGRESS[tab]()}`;
};
ACT['progress-tab'] = el => { UI.progressTab = el.dataset.v; render(); };
const PROGRESS = {
  actividad() {
    const list = sortedWorkouts();
    return `<div class="tiles">
        <div><b>${list.length}</b><span>${list.length === 1 ? 'Entreno' : 'Entrenos'}</span></div>
        <div><b>${bigNum(toUnit(sum(list, workoutVolume)))}</b><span>${units()} levantados</span></div>
        <div><b>${streakWeeks(S.workouts, S.profile.weeklyGoal || 3)}</b><span>Racha (sem.)</span></div></div>
      <section class="card"><h3>Últimas 16 semanas</h3>${heatmap(16)}</section>
      <section class="card"><div class="card-head"><h3>Volumen semanal</h3><span class="muted">${units()}</span></div>${barChart(weeklyVolume(12))}</section>
      <h2 class="sec">Historial</h2>
      <div class="list">${list.slice(0, 40).map(workoutRow).join('') || '<p class="empty">Aún no hay entrenos. Empieza uno desde Entrenar.</p>'}</div>`;
  },
  fuerza() {
    const {best} = stats();
    const ids = [...best.keys()].sort((a, b) => getEx(a).name.localeCompare(getEx(b).name));
    if (!ids.length) return '<p class="empty">Registra series para ver tu fuerza.</p>';
    if (!ids.includes(UI.strengthEx)) UI.strengthEx = ids.includes('press-banca') ? 'press-banca' : ids[0];
    const ex = getEx(UI.strengthEx), history = exerciseHistory(ex.id);
    const change = history.length > 1 ? history.at(-1).value - history[0].value : 0;
    return `<label class="field"><span>Ejercicio</span><span class="select"><select id="strengthSelect" data-onchange="strength">${ids.map(id =>
        `<option value="${esc(id)}" ${id === UI.strengthEx ? 'selected' : ''}>${esc(getEx(id).name)}</option>`).join('')}</select>${icon('down', 18)}</span></label>
      <section class="card"><div class="card-head"><h3>${ex.type === 'w' ? '1RM estimado (' + units() + ')' : ex.type === 't' ? 'Segundos' : 'Repeticiones'}</h3>
        ${change ? `<span class="pill ${change > 0 ? 'ok' : ''}">${change > 0 ? '+' : ''}${fmtNum(change)}</span>` : ''}</div>${lineChart(history, {height: 170})}</section>
      <h2 class="sec">Récords personales</h2>
      <div class="list">${[...best].sort((a, b) => b[1].date.localeCompare(a[1].date)).map(([id, b]) => `<button class="row-card" data-act="exercise" data-id="${esc(id)}">
        <span class="row-icon small">${icon('trophy', 18)}</span><span class="grow"><b>${esc(getEx(id).name)}</b><small>${fmtDate(b.date)}</small></span>
        <span class="record">${describeSet(getEx(id), b.set)}</span></button>`).join('')}</div>`;
  }
};
CHANGE.strength = el => { UI.strengthEx = el.value; render(); };

ACT.workout = el => {
  const w = S.workouts.find(x => x.id === el.dataset.id);
  if (!w) return;
  openSheet(`<p class="muted">${fmtDate(w.date)}</p>
    ${workoutTiles(w)}
    ${w.exercises.map(e => { const ex = getEx(e.exId); return `<div class="card"><h3>${esc(ex.name)}</h3><ol class="sets">${e.sets.map(s => `<li>${describeSet(ex, s)}${s.rpe ? ` <span class="muted">RPE ${fmtNum(s.rpe)}</span>` : ''}</li>`).join('')}</ol></div>`; }).join('')}
    <button class="btn block" data-act="repeat" data-id="${esc(w.id)}">Repetir este entreno</button>
    <button class="btn danger block" data-act="workout-del" data-id="${esc(w.id)}">Borrar entreno</button>`, {title: w.name});
};
ACT['workout-del'] = async el => {
  if (!await confirmBox('¿Borrar este entreno del historial?', 'Borrar')) return;
  S.workouts = S.workouts.filter(w => w.id !== el.dataset.id);
  Store.remove('workouts', el.dataset.id);
  closeSheet(); render();
};

/* ================= PERFIL ================= */
function profileHtml() {
  const p = S.profile;
  return `<label class="field"><span>Nombre o apodo</span><input id="pName" value="${esc(p.name)}" maxlength="30" data-onchange="p-name"></label>
    <div class="field"><span>Comparar mis rangos como</span>${seg('Sexo', [['m', 'Hombre'], ['f', 'Mujer']], p.sex, 'p-sex')}</div>
    <label class="field"><span>Peso (${units()})</span><input id="pWeight" inputmode="decimal" value="${inputWeight(p.weight)}" data-onchange="p-weight"></label>
    <div class="field"><span>Unidades</span>${seg('Unidades', [['kg', 'Kilos'], ['lb', 'Libras']], units(), 'p-units')}</div>
    <div class="field"><span>Meta de entrenos por semana</span>${seg('Meta', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], p.weeklyGoal, 'p-goal')}</div>
    <div class="field"><span>Descanso entre series</span>${seg('Descanso', [[60, '60 s'], [90, '90 s'], [120, '2 min'], [180, '3 min']], p.restDefault, 'p-rest')}</div>
    <button class="btn block" data-act="import">${icon('upload', 18)} Importar historial</button>
    ${Store.mode === 'demo' ? '' : `<button class="btn block" data-act="backup">${icon('shield', 18)} Copia de seguridad</button>`}
    ${window.claude ? '<div class="share-row"><claude-share></claude-share></div>' : ''}
    ${Store.mode === 'demo' ? '<button class="btn block" data-act="demo-exit">Salir del modo demo</button>'
      : '<button class="btn block" data-act="demo">Ver con datos de ejemplo</button><button class="btn danger block" data-act="wipe">Borrar todos mis datos</button>'}
    <p class="note">${Store.mode === 'cloud' ? 'Tus datos se guardan en tu cuenta.' : Store.mode === 'demo' ? 'Modo demo: nada de lo que hagas se guarda.' : 'Tus datos se guardan solo en este dispositivo.'}</p>`;
}
ACT.profile = () => { openSheet(profileHtml(), {title: 'Perfil', onClose: () => render()}).id = 'profile'; };
function saveProfileEdit(redraw) {
  Store.saveProfile();
  if (redraw && $('#profile')) $('#profile').innerHTML = profileHtml();
}
CHANGE['p-name'] = el => { S.profile.name = el.value.trim() || 'Atleta'; saveProfileEdit(); };
CHANGE['p-weight'] = el => { const v = parseNum(el.value); if (v && fromUnit(v) > 25 && fromUnit(v) < 350) { S.profile.weight = fromUnit(v); saveProfileEdit(); } };
ACT['p-sex'] = el => { S.profile.sex = el.dataset.v; saveProfileEdit(true); };
ACT['p-units'] = el => { S.profile.units = el.dataset.v; saveProfileEdit(true); };
ACT['p-goal'] = el => { S.profile.weeklyGoal = +el.dataset.v; saveProfileEdit(true); };
ACT['p-rest'] = el => { S.profile.restDefault = +el.dataset.v; saveProfileEdit(true); };
ACT.wipe = async () => {
  if (!await confirmBox('Se borrarán para siempre tu perfil, tus rutinas y tus entrenos.', 'Borrar todo')) return;
  await Store.wipe();
  closeAllSheets(); OB.step = 0; render();
};

/* demo */
let beforeDemo = null;
ACT.demo = () => {
  beforeDemo = {mode: Store.mode, data: clean(S)};
  closeAllSheets(); loadDemo(); go('inicio'); render();
};
ACT['demo-exit'] = () => {
  closeAllSheets(); closeSession(true);
  Object.assign(S, beforeDemo.data);
  Store.mode = beforeDemo.mode;
  OB.step = 0; go('inicio'); render();
};

/* ================= IMPORTAR ================= */
function parseCSV(text) {
  const first = text.split('\n')[0], count = c => first.split(c).length;
  const sep = [',', ';', '\t'].reduce((a, b) => count(b) > count(a) ? b : a);
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
/* fechas de cualquier exportación: ISO, «19 dic 2026, 14:34» en español o inglés, o día/mes/año */
const MONTHS = {ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11, dec: 11};
function parseWhen(value) {
  const s = String(value || '').trim().toLowerCase();
  const time = s.match(/(\d{1,2}):(\d\d)(?::\d\d)?\s*([ap])?/), day = s.replace(/[t,]?\s*\d{1,2}:\d\d.*$/, '');
  let h = time ? +time[1] : 12;
  if (time?.[3]) h = h % 12 + (time[3] === 'p' ? 12 : 0);
  let m, y, mo, d;
  if ((m = day.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/))) [y, mo, d] = [+m[1], m[2] - 1, +m[3]];
  else if ((m = day.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) [d, mo, y] = +m[2] > 12 ? [+m[2], m[1] - 1, +m[3]] : [+m[1], m[2] - 1, +m[3]];
  else if ((m = day.match(/(\d{1,2})\s*(?:de\s+)?([a-z]{3})[a-z]*\.?,?\s*(?:de\s+)?(\d{4})/))) [d, mo, y] = [+m[1], MONTHS[m[2]], +m[3]];
  else if ((m = day.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/))) [d, mo, y] = [+m[2], MONTHS[m[1]], +m[3]];
  const date = new Date(y, mo, d, h, time ? +time[2] : 0);
  return date.getMonth() === mo && date.getDate() === d ? date : null;
}
const spentMinutes = text => { const h = /(\d+)\s*h/.exec(text), m = /(\d+)\s*m/.exec(text); return (h ? h[1] * 60 : 0) + (m ? +m[1] : 0); };
const GUESS = [[/leg curl|femoral|hamstring|isquio/, 'femorales'], [/tricep|frances|skull/, 'triceps'], [/curl|bicep/, 'biceps'], [/calf|gemelo|talon|pantorrilla/, 'gemelos'],
  [/glute|hip thrust|cadera/, 'gluteos'], [/deadlift|peso muerto|lumbar/, 'lumbar'], [/squat|sentadilla|prensa|zancada|lunge|leg|pierna|cuadricep/, 'cuadriceps'],
  [/shrug|trapecio|encogimiento/, 'trapecio'], [/shoulder|hombro|raise|militar|lateral|overhead/, 'hombros'], [/\brow|pull|remo|jalon|dominada|espalda|\blat\b/, 'espalda'],
  [/crunch|plank|plancha|\babs?\b|abdom/, 'abdomen'], [/wrist|muneca|antebrazo/, 'antebrazos']];

function parseHistory(text, fileUnit) {
  const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const rows = parseCSV(text.replace(/^\uFEFF/, '').trim());
  const head = (rows.shift() || []).map(h => norm(h).replaceAll(' ', '_'));
  const col = (...names) => names.map(n => head.indexOf(n)).find(i => i >= 0) ?? -1;
  const c = {
    date: col('start_time', 'date', 'fecha'), name: col('title', 'workout_name', 'entreno'), ex: col('exercise_title', 'exercise_name', 'ejercicio'),
    end: col('end_time'), spent: col('duration', 'duracion', 'minutos'), sets: col('series'),
    kg: col('weight_kg'), lb: col('weight_lbs', 'weight_lb'), weight: col('weight', 'peso'), reps: col('reps', 'repeticiones'),
    secs: col('duration_seconds', 'seconds', 'segundos'), rpe: col('rpe'), type: col('set_type', 'set_order')
  };
  if (c.date < 0 || c.ex < 0) return null;
  const custom = [], workouts = new Map();
  for (const r of rows) {
    const name = (r[c.ex] || '').trim(), date = parseWhen(r[c.date]);
    if (!name || !date || /warm|^w$/i.test(r[c.type] || '')) continue;
    let exId = IMPORT_ALIASES[norm(name)];
    if (!exId) {
      let ex = [...allExercises(), ...custom].find(e => norm(e.name) === norm(name));
      if (!ex) {
        const n = norm(name);
        const guess = GUESS.find(([re]) => re.test(n));
        const eq = /dumbbell|mancuerna/.test(n) ? 'mancuernas' : /cable|polea/.test(n) ? 'polea' : /machine|maquina/.test(n) ? 'maquina' : /bodyweight|peso corporal/.test(n) ? 'cuerpo' : 'barra';
        ex = customExercise(name.slice(0, 50), guess ? guess[1] : 'pecho', eq);
        custom.push(ex);
      }
      exId = ex.id;
    }
    let kg = 0;
    if (c.kg >= 0 && r[c.kg]) kg = parseNum(r[c.kg]) || 0;
    else if (c.lb >= 0 && r[c.lb]) kg = (parseNum(r[c.lb]) || 0) / LB;
    else if (c.weight >= 0) kg = (parseNum(r[c.weight]) || 0) / (fileUnit === 'lb' ? LB : 1);
    const isTime = (EXERCISES.get(exId)?.type) === 't';
    const reps = Math.round(parseNum(isTime && r[c.secs] ? r[c.secs] : r[c.reps]) || 0);
    if (reps <= 0) continue;
    const key = date.toISOString().slice(0, 16);
    if (!workouts.has(key)) workouts.set(key, {id: 'imp-' + date.getTime().toString(36), date: date.toISOString(), name: (r[c.name] || 'Importado').slice(0, 40), duration: 0, exercises: []});
    if (!workouts.get(key).duration) {
      const end = parseWhen(r[c.end]), min = end ? Math.round((end - date) / 60000) : c.spent >= 0 ? spentMinutes(r[c.spent] || '') || parseNum(r[c.spent]) || 0 : 0;
      workouts.get(key).duration = clamp(Math.round(min), 0, 300);
    }
    const w = workouts.get(key);
    let e = w.exercises.find(x => x.exId === exId);
    if (!e) w.exercises.push(e = {exId, sets: []});
    const rpe = parseNum(r[c.rpe]);
    for (let n = clamp(parseNum(r[c.sets]) || 1, 1, 12); n >= 1; n--) e.sets.push({w: Math.round(kg * 100) / 100, reps, ...(rpe ? {rpe} : {})});
  }
  return {workouts: [...workouts.values()], custom};
}
let pendingImport = null;
ACT.import = () => openSheet(`<p class="muted">De Strong o Hevy: exporta tus datos como archivo CSV y elígelo aquí.</p>
  <label class="field"><span>Unidad de peso (si el archivo no la indica)</span><span class="select"><select id="impUnit"><option value="kg">Kilos</option><option value="lb" ${units() === 'lb' ? 'selected' : ''}>Libras</option></select>${icon('down', 18)}</span></label>
  <label class="btn primary block">${icon('upload', 18)} Elegir archivo CSV<input type="file" accept=".csv,text/csv,text/plain" class="vh" data-onchange="import-file"></label>
  <label class="field"><span>O pega tus datos como texto</span><textarea id="impText" rows="4" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="fecha,entreno,ejercicio,peso,reps,series&#10;2026-12-20,Pecho,Press de banca,80,8,3"></textarea></label>
  <button class="btn block" data-act="import-text">Leer el texto pegado</button>
  <div id="impResult"></div>`, {title: 'Importar historial'});
CHANGE['import-file'] = async el => { const file = el.files?.[0]; if (file) readImport(await file.text()); };
ACT['import-text'] = () => { const text = $('#impText').value; text.trim() ? readImport(text) : toast('Pega primero el texto.'); };
function readImport(text) {
  const data = parseHistory(text, $('#impUnit').value), out = $('#impResult');
  if (!data || !data.workouts.length) {
    pendingImport = null;
    out.innerHTML = '<p class="note">No reconocí los datos. La primera línea debe traer los nombres de las columnas, con al menos fecha, ejercicio y reps.</p>';
  } else {
    const existing = new Set(S.workouts.map(w => w.id)), found = data.workouts.length;
    data.workouts = data.workouts.filter(w => !existing.has(w.id)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 600);
    pendingImport = data;
    const n = data.workouts.length;
    out.innerHTML = n ? `<div class="goal-box">${icon('check', 20)}<span>${plural(n, 'entreno nuevo', 'entrenos nuevos')}${data.custom.length ? ` y ${plural(data.custom.length, 'ejercicio que no estaba', 'ejercicios que no estaban')} en Forja` : ''}.</span></div>
      <button class="btn primary block" data-act="import-go">Importar</button>`
      : `<p class="note">${found === 1 ? 'Ese entreno ya estaba' : 'Esos entrenos ya estaban'} en Forja.</p>`;
  }
  out.scrollIntoView({block: 'nearest'});
}
ACT['import-go'] = async el => {
  el.disabled = true; el.textContent = 'Importando…';
  if (pendingImport.custom.length) { (S.profile.custom ||= []).push(...pendingImport.custom); Store.saveProfile(); }
  S.workouts.push(...pendingImport.workouts);
  if (Store.mode === 'cloud') {
    for (const [i, w] of pendingImport.workouts.entries()) { el.textContent = `Importando ${i + 1} de ${pendingImport.workouts.length}…`; await Store.save('workouts', w); }
  } else if (Store.mode === 'local') Store.persistLocal();
  toast(plural(pendingImport.workouts.length, 'entreno importado', 'entrenos importados'));
  closeAllSheets(); render();
};

/* ================= COPIA DE SEGURIDAD =================
   Un texto con el perfil, las rutinas y los entrenos. Recuperar una copia suma lo que falte; nunca borra ni cambia lo que ya hay. */
const backupText = () => JSON.stringify({app: 'forja', v: 1, date: new Date().toISOString(), profile: S.profile, routines: S.routines, workouts: S.workouts});
/* la copia viene de fuera: solo se acepta lo que tiene la forma esperada */
function readBackup(text) {
  let raw = null;
  try { raw = JSON.parse(text); } catch (e) { return null; }
  if (raw?.app !== 'forja' || typeof raw.profile !== 'object') return null;
  const okId = id => typeof id === 'string' && /^[A-Za-z0-9_\-.~:@+]{1,80}$/.test(id);
  const str = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const num = (v, min, max, or = min) => Number.isFinite(+v) && v !== '' && v != null ? clamp(+v, min, max) : or;
  const list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  const date = v => { const d = new Date(v); return typeof v === 'string' && !isNaN(d) ? d.toISOString() : null; };
  const p = raw.profile || {}, pick = (v, options, or) => options.includes(v) ? v : or;
  const custom = list(p.custom).filter(e => okId(e.id) && MUSCLES[e.m] && EQUIPMENT[e.eq]).map(e => ({...customExercise(str(e.name, 50) || 'Ejercicio propio', e.m, e.eq), id: e.id}));
  const known = new Set([...EXERCISES.keys(), ...custom.map(e => e.id)]);
  const profile = {
    name: str(p.name, 30) || 'Atleta', sex: pick(p.sex, ['m', 'f'], 'm'), units: pick(p.units, ['kg', 'lb'], 'kg'), weight: num(p.weight, 25, 350, 70),
    goal: pick(p.goal, GOALS.map(g => g[0]), 'muscle'), weeklyGoal: num(p.weeklyGoal, 1, 7, 3), restDefault: num(p.restDefault, 15, 600, 120), onboarded: true, custom,
    notes: Object.fromEntries(Object.entries(p.notes || {}).filter(([id, note]) => known.has(id) && typeof note === 'string').map(([id, note]) => [id, note.slice(0, 200)])),
    ...(p.sessionView === 'list' ? {sessionView: 'list'} : {})
  };
  const routines = list(raw.routines).filter(r => okId(r.id)).map(r => ({id: r.id, name: str(r.name, 40) || 'Mi rutina', source: 'custom', created: num(r.created, 0, 9e15),
    items: list(r.items).filter(i => known.has(i.exId)).map(i => ({exId: i.exId, sets: num(i.sets, 1, 12, 3), min: num(i.min, 1, 999, 8), max: num(i.max, 1, 999, 12), rest: num(i.rest, 0, 900, 120)}))})).filter(r => r.items.length);
  const workouts = list(raw.workouts).filter(w => okId(w.id) && date(w.date)).map(w => ({id: w.id, date: date(w.date), name: str(w.name, 40) || 'Entreno', duration: num(w.duration, 0, 300),
    exercises: list(w.exercises).filter(e => okId(e.exId)).map(e => ({exId: e.exId, sets: list(e.sets).filter(x => +x.reps > 0).map(x => ({w: num(x.w, 0, 2000), reps: num(x.reps, 1, 9999), ...(+x.rpe ? {rpe: num(x.rpe, 1, 10)} : {})}))})).filter(e => e.sets.length),
    ...(Array.isArray(w.prs) ? {prs: w.prs.filter(id => known.has(id))} : {})})).filter(w => w.exercises.length);
  return {date: date(raw.date), profile, routines, workouts};
}
let pendingBackup = null;
/* Aviso de copia: solo donde los datos viven en este dispositivo. Se guarda cuándo toca volver a avisar. */
const DAY = 864e5;
function remindBackup(days) { try { localStorage.setItem('forja.avisoCopia', Date.now() + days * DAY); } catch (e) {} }
function backupDue() {
  if (window.claude || Store.mode !== 'local' || !S.workouts.length) return false;
  try {
    const at = +localStorage.getItem('forja.avisoCopia');
    if (!at) remindBackup(14);
    return at > 0 && Date.now() > at;
  } catch (e) { return false; }
}
ACT['backup-later'] = () => { remindBackup(3); render(); };
ACT.backup = () => {
  pendingBackup = null;
  openSheet(`${S.profile ? `<p class="muted">${window.claude ? 'Copia tu perfil, tus rutinas y tus entrenos. Luego pega el texto en la otra versión de Forja para pasarlos.' : 'Guarda tu perfil, tus rutinas y tus entrenos en un archivo. Con él los recuperas en otro móvil.'}</p>
    ${window.claude ? '' : `<button class="btn primary block" data-act="backup-save">${icon('upload', 18)} Guardar copia</button>`}
    <button class="btn ${window.claude ? 'primary ' : ''}block" data-act="backup-copy">Copiar como texto</button>
    <h2 class="sec">Recuperar una copia</h2>` : ''}
    <p class="muted">Se añade lo que te falte. No borra nada.</p>
    <label class="btn block">Elegir archivo<input type="file" accept=".json,.txt,application/json,text/plain" class="vh" data-onchange="backup-file"></label>
    <label class="field"><span>O pega aquí el texto de la copia</span><textarea id="backupText" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" data-oninput="backup-text"></textarea></label>
    <div id="backupResult"></div>`, {title: 'Copia de seguridad', onClose: () => { if ($('.remind') && !backupDue()) render(); }});
};
ACT['backup-copy'] = async () => {
  const text = backupText();
  try { await navigator.clipboard.writeText(text); remindBackup(14); toast('Copia lista. Pégala donde quieras guardarla.'); }
  catch (e) { // sin permiso para el portapapeles: se deja seleccionada para copiarla a mano
    const box = $('#backupText');
    box.value = text; box.focus(); box.select(); toast('Mantén pulsado el texto y elige Copiar.');
  }
};
ACT['backup-save'] = async () => {
  const name = `forja-copia-${dayKey(new Date())}.json`, file = new File([backupText()], name, {type: 'application/json'});
  if (navigator.canShare?.({files: [file]})) {
    try { await navigator.share({files: [file]}); return remindBackup(14); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const link = Object.assign(document.createElement('a'), {href: URL.createObjectURL(file), download: name});
  link.click(); remindBackup(14);
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
};
CHANGE['backup-file'] = async el => { const file = el.files?.[0]; if (file) showBackup(await file.text()); };
CHANGE['backup-text'] = el => showBackup(el.value);
function showBackup(text) {
  const out = $('#backupResult'), data = pendingBackup = text.trim() ? readBackup(text.trim()) : null;
  if (!text.trim()) return out.innerHTML = '';
  if (!data) return out.innerHTML = '<p class="note">Eso no es una copia de Forja, o está incompleta.</p>';
  const missing = (list, mine) => { const have = new Set(mine.map(x => x.id)); return list.filter(x => !have.has(x.id)); };
  data.workouts = missing(data.workouts, S.workouts); data.routines = missing(data.routines, S.routines); data.custom = missing(data.profile.custom, S.profile?.custom || []);
  const news = [data.workouts.length && plural(data.workouts.length, 'entreno', 'entrenos'), data.routines.length && plural(data.routines.length, 'rutina', 'rutinas')].filter(Boolean).join(' y ');
  out.innerHTML = news || !S.profile ? `<div class="goal-box">${icon('check', 20)}<span>Copia del ${data.date ? fmtDate(data.date) : 'otro día'}${news ? ': ' + news : ''}.</span></div>
    <button class="btn primary block" data-act="backup-restore">Recuperar</button>` : '<p class="note">Ya tienes todo lo que hay en esa copia.</p>';
  out.scrollIntoView({block: 'nearest'});
}
ACT['backup-restore'] = async el => {
  const {profile, custom, routines, workouts} = pendingBackup;
  el.disabled = true; el.textContent = 'Recuperando…';
  if (S.profile) { (S.profile.custom ||= []).push(...custom); S.profile.notes = {...profile.notes, ...S.profile.notes}; }
  else S.profile = profile;
  S.routines.push(...routines); S.workouts.push(...workouts);
  await Store.saveProfile();
  if (Store.mode === 'cloud') {
    for (const r of routines) await Store.save('routines', r);
    for (const [i, w] of workouts.entries()) { el.textContent = `Recuperando ${i + 1} de ${workouts.length}…`; await Store.save('workouts', w); }
  }
  closeAllSheets(); go('inicio'); render();
  toast('Copia recuperada');
};

/* ================= BIENVENIDA ================= */
const OB = {step: 0, d: {name: '', sex: 'm', units: 'kg', weight: '', goal: 'muscle', days: 3}};
const GOALS = [['muscle', 'Ganar músculo'], ['strength', 'Ganar fuerza'], ['fat', 'Perder grasa'], ['fit', 'Estar en forma']];
const choice = (act, list, value) => `<div class="choices">${list.map(([v, label]) => `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${v === value}">${label}</button>`).join('')}</div>`;

function renderOnboarding() {
  const d = OB.d;
  const sample = {pecho: 3, hombros: 4, biceps: 2, triceps: 3, abdomen: 1, cuadriceps: 6, gemelos: 2, antebrazos: 1, espalda: 5, trapecio: 3, lumbar: 4, gluteos: 6, femorales: 4};
  const steps = [
    () => `<div class="ob-hero"><p class="brand big">FORJA</p><h1>Entrena. Sube de rango. Que se note.</h1>
      ${bodyMap(m => ['#3f3520', '#6a5630', '#92773f', '#bd9a55', '#e6ca8c'][Math.min(4, (sample[m] ?? 0) >> 1)])}</div>
      <button class="btn primary block" data-act="ob-next">Empezar</button>
      <button class="btn ghost block" data-act="backup">Ya tengo una copia de mis datos</button>
      <button class="btn ghost block" data-act="demo">Ver con datos de ejemplo</button>`,
    () => `<h1 class="page">¿Cómo te llamas?</h1>
      <label class="field"><span>Nombre o apodo</span><input id="obName" data-oninput="ob" data-k="name" value="${esc(d.name)}" maxlength="30" placeholder="Atleta"></label>
      <div class="field"><span>Comparar mis rangos como</span>${choice('ob-sex', [['m', 'Hombre'], ['f', 'Mujer']], d.sex)}</div>
      <button class="btn primary block" data-act="ob-next">Continuar</button>`,
    () => `<h1 class="page">Tu cuerpo hoy</h1><p class="muted">Los rangos comparan tu fuerza con tu peso.</p>
      <div class="field"><span>Unidades</span>${choice('ob-units', [['kg', 'Kilos'], ['lb', 'Libras']], d.units)}</div>
      <label class="field"><span>Peso (${d.units})</span><input id="obWeight" inputmode="decimal" data-oninput="ob" data-k="weight" value="${esc(d.weight)}"></label>
      <button class="btn primary block" data-act="ob-next">Continuar</button>`,
    () => `<h1 class="page">¿Qué buscas?</h1><p class="muted">Según tu meta cambia el descanso entre series.</p>${choice('ob-goal', GOALS, d.goal)}
      <div class="field"><span>Días por semana</span>${choice('ob-days', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], d.days)}</div>
      <button class="btn primary block" data-act="ob-finish">Entrar a Forja</button>`
  ];
  OB.step = Math.min(OB.step, steps.length - 1); // una actualización a mitad del alta puede traer un paso que ya no existe
  $('#view').innerHTML = `<div class="ob">${OB.step ? `<div class="ob-top"><button class="link" data-act="ob-back">Atrás</button><span class="ob-dots">${[1, 2, 3].map(i => `<i class="${i <= OB.step ? 'on' : ''}"></i>`).join('')}</span></div>` : ''}${steps[OB.step]()}</div>`;
  $('#demoBar').hidden = true;
}
CHANGE.ob = el => OB.d[el.dataset.k] = el.value;
for (const k of ['sex', 'units', 'goal', 'days']) {
  ACT['ob-' + k] = el => { OB.d[k] = k === 'days' ? +el.dataset.v : el.dataset.v; renderOnboarding(); };
}
ACT['ob-back'] = () => { OB.step--; renderOnboarding(); };
ACT['ob-next'] = () => {
  if (OB.step === 2) {
    const w = parseNum(OB.d.weight), kg = w && (OB.d.units === 'lb' ? w / LB : w);
    if (!kg || kg < 25 || kg > 350) return toast('Escribe tu peso para calcular los rangos.');
  }
  OB.step++; renderOnboarding(); $('#view').scrollTop = 0;
};
ACT['ob-finish'] = () => {
  const d = OB.d, w = parseNum(d.weight) || 70;
  S.profile = {
    name: d.name.trim() || 'Atleta', sex: d.sex, units: d.units, weight: Math.round((d.units === 'lb' ? w / LB : w) * 100) / 100,
    goal: d.goal, weeklyGoal: d.days, restDefault: d.goal === 'strength' ? 180 : d.goal === 'fat' ? 60 : 120, onboarded: true, custom: []
  };
  Store.saveProfile();
  go('inicio'); render();
};
