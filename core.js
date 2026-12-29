'use strict';
/* Forja: utilidades, cálculo de rangos, sobrecarga progresiva y guardado. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sum = (list, fn) => list.reduce((acc, x) => acc + fn(x), 0);
const clean = obj => JSON.parse(JSON.stringify(obj));

/* ---------- fechas y números ---------- */
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const weekStart = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const weekKey = d => dayKey(weekStart(new Date(d)));
const fmtDate = d => new Date(d).toLocaleDateString('es', {weekday: 'short', day: 'numeric', month: 'short'});
const fmtShort = d => new Date(d).toLocaleDateString('es', {day: 'numeric', month: 'short'});
const fmtNum = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('es', {maximumFractionDigits: d, useGrouping: 'always'});
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const parseNum = s => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };

/* ---------- estado ---------- */
const S = {profile: null, routines: [], workouts: [], draft: null};

const LB = 2.2046226;
const units = () => S.profile?.units === 'lb' ? 'lb' : 'kg';
const toUnit = kg => units() === 'lb' ? kg * LB : kg;
const fromUnit = v => units() === 'lb' ? v / LB : v;
const fmtW = kg => fmtNum(toUnit(kg)) + '\u00a0' + units();
const inputValue = v => v == null || v === '' ? '' : String(Math.round(v * 100) / 100).replace('.', ',');
const inputWeight = kg => kg == null || kg === '' ? '' : inputValue(Math.round(toUnit(kg) * 10) / 10);

/* ---------- ejercicios ---------- */
const getEx = id => EXERCISES.get(id) || (S.profile?.custom || []).find(e => e.id === id) ||
  {id, name: 'Ejercicio eliminado', m: 'pecho', sec: [], eq: 'barra', type: 'w', std: 1.5, tip: ''};
const allExercises = () => [...EXERCISES.values(), ...(S.profile?.custom || [])];
const isDumbbell = ex => ex.eq === 'mancuernas';
const weightLabel = ex => ex.type === 'bw' ? '+' + units() : isDumbbell(ex) ? units() + ' c/u' : units();
const repsLabel = ex => ex.type === 't' ? 'Seg' : 'Reps';
const defaultRange = id => getEx(id).type === 't' ? {min: 30, max: 60} : {min: 8, max: 12};

/* ---------- rangos ---------- */
const e1rm = (w, reps) => !w || !reps ? 0 : reps <= 1 ? w : w * (1 + Math.min(reps, 15) / 30);

function thresholds(ex, sex) {
  const group = MUSCLES[ex.m]?.group;
  let k = 1;
  if (sex === 'f') {
    if (ex.type === 'w') k = group === 'upper' ? .6 : group === 'core' ? .7 : .75;
    else if (ex.type === 'bw') k = group === 'upper' ? .5 : .8;
    else k = .9;
  }
  return ex.type === 'w' ? RANK_FRACTIONS.map(f => f * ex.std * k) : ex.std.map(t => t * k);
}
function interp(x, T) {
  if (!(x > 0)) return 0;
  if (x >= T[8]) return 8;
  let i = 0;
  while (i < 8 && x >= T[i + 1]) i++;
  return i + (x - T[i]) / ((T[i + 1] - T[i]) || 1);
}
/* Medida comparable de una serie: 1RM/peso corporal, repeticiones equivalentes o segundos. */
function setScore(ex, set, bodyweight) {
  const reps = +set.reps || 0, w = +set.w || 0;
  if (!reps) return 0;
  if (ex.type === 'w') return e1rm(w, reps) / bodyweight;
  if (ex.type === 'bw') { const r = Math.min(reps, 100); return r + (30 + r) * w / bodyweight; }
  return reps;
}
function bestByExercise(workouts, profile = S.profile) {
  const out = new Map(), bw = profile?.weight || 70, sex = profile?.sex;
  for (const wk of workouts) {
    for (const e of wk.exercises || []) {
      const ex = getEx(e.exId), T = thresholds(ex, sex);
      for (const s of e.sets) {
        const x = setScore(ex, s, bw);
        if (!x) continue;
        const cur = out.get(e.exId);
        if (!cur || x > cur.x) out.set(e.exId, {x, v: interp(x, T), set: s, date: wk.date});
      }
    }
  }
  return out;
}
function muscleRanks(best) {
  const out = {};
  const apply = (m, v, exId, b, direct) => {
    if (MUSCLES[m] && (!out[m] || v > out[m].v)) out[m] = {v, exId, direct, set: b.set, date: b.date};
  };
  for (const [exId, b] of best) {
    const ex = getEx(exId);
    apply(ex.m, b.v, exId, b, true);
    for (const m of ex.sec || []) apply(m, b.v * .8, exId, b, false);
  }
  return out;
}
function overallV(muscles) {
  const regions = {};
  for (const [m, r] of Object.entries(muscles)) {
    const region = MUSCLES[m].region, v = typeof r === 'number' ? r : r.v;
    regions[region] = Math.max(regions[region] || 0, v);
  }
  const values = Object.values(regions);
  return values.length ? sum(values, v => v) / Math.max(values.length, 4) : null;
}
function rankLabel(v) {
  const i = clamp(Math.floor(v + 1e-9), 0, 8);
  return RANKS[i].name + (i < 8 ? ' ' + 'I'.repeat(clamp(Math.floor((v - i) * 3 + 1e-9) + 1, 1, 3)) : '');
}
function rankInfo(v) {
  const i = clamp(Math.floor(v + 1e-9), 0, 8);
  const nextV = i >= 8 ? null : (Math.floor(v * 3 + 1e-9) + 1) / 3;
  return {
    i, label: rankLabel(v), color: RANKS[i].color,
    div: i < 8 ? clamp(Math.floor((v - i) * 3 + 1e-9) + 1, 1, 3) : 0,
    nextV, nextLabel: nextV == null ? null : rankLabel(nextV),
    progress: i >= 8 ? 1 : clamp(v * 3 - Math.floor(v * 3 + 1e-9), 0, 1)
  };
}
function loadStep(ex) {
  if (units() === 'lb') return fromUnit(ex.eq === 'maquina' || ex.eq === 'polea' ? 10 : 5);
  return ex.eq === 'maquina' || ex.eq === 'polea' ? 5 : ex.eq === 'mancuernas' ? 2 : 2.5;
}
function targetFor(ex, vTarget, reps = 8) {
  const T = thresholds(ex, S.profile.sex), i = clamp(Math.floor(vTarget - 1e-9), 0, 7);
  const x = T[i] + (vTarget - i) * (T[i + 1] - T[i]);
  if (ex.type !== 'w') return {reps: Math.max(1, Math.ceil(x - 1e-6))};
  const kg = x * (S.profile.weight || 70) / (reps <= 1 ? 1 : 1 + reps / 30);
  const step = units() === 'lb' ? 5 : ex.eq === 'mancuernas' ? 1 : 2.5;
  return {w: fromUnit(Math.ceil(toUnit(kg) / step - 1e-6) * step), reps};
}
function describeTarget(ex, t) {
  if (ex.type === 't') return t.reps + ' s';
  if (ex.type === 'bw') return t.reps + (t.reps === 1 ? ' repetición' : ' repeticiones');
  return `${fmtW(t.w)}${isDumbbell(ex) ? ' c/u' : ''} × ${t.reps}`;
}
function describeSet(ex, s) {
  if (ex.type === 't') return s.reps + ' s';
  if (ex.type === 'bw') return s.reps + ' reps' + (s.w ? ` (+${fmtW(s.w)})` : '');
  return `${fmtW(s.w || 0)} × ${s.reps}`;
}

/* ---------- entrenos ---------- */
const volumeOf = (exId, sets) => { const ex = getEx(exId); return sum(sets, s => (+s.w || 0) * (+s.reps || 0) * (ex.type === 't' ? 0 : isDumbbell(ex) ? 2 : 1)); };
const workoutVolume = wk => sum(wk.exercises || [], e => volumeOf(e.exId, e.sets));
const workoutSets = wk => sum(wk.exercises || [], e => e.sets.length);
const sortedWorkouts = () => [...S.workouts].sort((a, b) => b.date.localeCompare(a.date));

/* Récords que bate una serie frente a las anteriores del mismo ejercicio.
   La primera vez no cuenta: todavía no hay nada que superar. */
function recordsFor(ex, set, previous) {
  const w = +set.w || 0, reps = +set.reps || 0, past = previous.filter(p => +p.reps > 0), out = [];
  if (!reps || !past.length) return out;
  const best = (fn, list = past) => list.reduce((m, p) => Math.max(m, fn(p)), 0);
  const add = (k, label, v, before, text) => { if (v > before + 1e-9) out.push({k, label, v, now: text(v)}); };
  const count = v => String(v), kilos = v => fmtNum(toUnit(v), 0) + '\u00a0' + units();
  const heavier = past.filter(p => (+p.w || 0) >= w - .01);
  if (ex.type === 't') { add('time', 'Tiempo', reps, best(p => +p.reps), v => v + '\u00a0s'); return out; }
  if (ex.type === 'bw') {
    if (heavier.length) add('reps', w ? `Reps con +${fmtW(w)}` : 'Repeticiones', reps, best(p => +p.reps, heavier), count);
    else add('w', 'Peso añadido', w, best(p => +p.w || 0), fmtW);
    return out;
  }
  add('rm', reps === 1 ? '1RM' : '1RM estimado', e1rm(w, reps), best(p => e1rm(+p.w || 0, +p.reps)), fmtW);
  add('w', 'Peso máximo', w, best(p => +p.w || 0), fmtW);
  if (heavier.some(p => +p.w <= w + .01)) add('reps', `Reps con ${fmtW(w)}`, reps, best(p => +p.reps, heavier), count);
  add('vol', 'Volumen', volumeOf(ex.id, [set]), best(p => volumeOf(ex.id, [p])), kilos);
  return out;
}
const setsOf = (exId, workouts = S.workouts) => workouts.flatMap(w => (w.exercises || []).filter(e => e.exId === exId).flatMap(e => e.sets));

function lastPerformance(exId) {
  for (const wk of sortedWorkouts()) {
    const e = wk.exercises.find(x => x.exId === exId && x.sets.length);
    if (e) return {sets: e.sets, date: wk.date};
  }
  return null;
}
/* Sobrecarga progresiva: propone peso y repeticiones a partir de la última sesión. */
function suggest(exId, item) {
  const ex = getEx(exId), last = lastPerformance(exId);
  if (!last) return null;
  const min = item.min || 8, max = item.max || 12;
  const prev = last.sets.map(s => ({w: s.w || 0, reps: s.reps}));
  const hitMin = last.sets.every(s => s.reps >= min);
  const hitTop = last.sets.length >= Math.min(item.sets || 1, 3) && last.sets.every(s => s.reps >= max && (s.rpe || 8) <= 9.5);
  if (ex.type === 'w') {
    if (hitTop) {
      const step = loadStep(ex);
      return {sets: prev.map(p => ({w: p.w + step, reps: min})), why: `Llegaste a ${max} reps: hoy sube ${fmtW(step)}`, up: true};
    }
    if (hitMin) return {sets: prev.map(p => ({w: p.w, reps: p.reps < max ? p.reps + 1 : p.reps})), why: 'Mismo peso, busca una repetición más', up: true};
    return {sets: prev, why: 'Repite el peso hasta completar las repeticiones', up: false};
  }
  const add = ex.type === 't' ? 5 : 1, ok = ex.type === 't' || hitMin;
  return {sets: prev.map(p => ({w: p.w, reps: p.reps + (ok ? add : 0)})), why: ok ? (ex.type === 't' ? '+5 segundos por serie' : '+1 repetición por serie') : 'Repite hasta completar', up: ok};
}

function trainedDaysByWeek(workouts) {
  const map = new Map();
  for (const w of workouts) {
    const d = new Date(w.date), k = weekKey(d);
    if (!map.has(k)) map.set(k, new Set());
    map.get(k).add(dayKey(d));
  }
  return map;
}
/* Racha: semanas en las que cumples tu meta. Una semana fallada suelta no la corta; dos seguidas, sí. */
function streakRuns(workouts, goal) {
  const map = trainedDaysByWeek(workouts), met = w => (map.get(dayKey(w))?.size || 0) >= goal, now = weekStart(new Date());
  const first = workouts.reduce((m, w) => w.date < m ? w.date : m, new Date().toISOString());
  let run = 0, missed = 0, best = 0;
  for (let w = weekStart(new Date(first)); w <= now; w = addDays(w, 7)) {
    if (met(w)) { run++; missed = 0; }
    else if (dayKey(w) !== dayKey(now) && ++missed > 1) run = 0; // la semana en curso aún se puede cumplir
    best = Math.max(best, run);
  }
  return {run, best};
}
const streakWeeks = (workouts, goal) => streakRuns(workouts, goal).run;

function makeRoutines(list, source) {
  return list.map(([name, items], i) => ({
    id: newId() + i, name, source, created: Date.now() + i,
    items: items.map(([exId, sets, min, max, rest]) => ({exId, sets, min, max, rest}))
  }));
}

/* ---------- guardado ---------- */
function firstSnapshot(ref, ms = 10000) {
  return new Promise((resolve, reject) => {
    let last = null, done = false, off = null;
    const finish = (snap, stale) => {
      if (done) return;
      done = true; clearTimeout(timer);
      setTimeout(() => off && off(), 0);
      snap ? resolve({snap, stale}) : reject(new Error('timeout'));
    };
    const timer = setTimeout(() => finish(last, true), ms);
    off = ref.onSnapshot(s => { last = s; if (!s.metadata.fromCache) finish(s, false); },
      err => { if (!done) { done = true; clearTimeout(timer); reject(err); } });
  });
}

const Store = {
  mode: 'loading', db: null, uid: null, queue: new Map(), draftTimer: 0, canWrite: true,

  async init() {
    if (!window.claude?.use) return this.useLocal();
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (this.mode !== 'loading') return;
    const id = user ? await user.id() : null;
    if (!db || !id) return this.useLocal();
    this.db = db; this.uid = id;
    try { this.canWrite = await user.can('data.write') !== false; } catch (e) {}
    if (!this.canWrite) return this.useLocal(); // acceso de solo lectura: se guarda aquí
    await this.loadCloud();
  },
  profileRef() { return this.db.doc(`data/users/${this.uid}/profile`); },
  draftRef() { return this.db.doc(`data/users/${this.uid}/draft`); },
  col(name) { return this.profileRef().collection(name); },
  draftKey() { return 'forja.draft.' + (this.uid || 'local'); },

  async loadCloud() {
    const names = ['routines', 'workouts'];
    const [profile, draft, ...lists] = await Promise.all([
      firstSnapshot(this.profileRef()), firstSnapshot(this.draftRef()),
      ...names.map(n => firstSnapshot(n === 'workouts' ? this.col(n).orderBy('date', 'desc').limit(1000) : this.col(n)))
    ]);
    if (this.mode !== 'loading') return;
    // Sin respuesta confirmada no se carga: guardar el perfil encima podría pisar datos más nuevos.
    if (profile.stale || lists.some(l => l.stale && !l.snap.docs.length)) throw new Error('timeout');
    S.profile = profile.snap.exists ? clean(profile.snap.data()) : null;
    names.forEach((n, i) => { S[n] = lists[i].snap.docs.map(d => clean(d.data())); });
    S.draft = draft.snap.exists ? clean(draft.snap.data()) : null;
    try {
      const local = JSON.parse(localStorage.getItem(this.draftKey()));
      if (local && (!S.draft || local.updatedAt > S.draft.updatedAt)) S.draft = local;
    } catch (e) {}
    if (S.draft && !S.draft.exercises) S.draft = null;
    this.mode = 'cloud';
  },
  useLocal() {
    this.mode = 'local';
    let data = null;
    try { data = JSON.parse(localStorage.getItem('forja.v1')); } catch (e) {}
    Object.assign(S, {profile: null, routines: [], workouts: [], draft: null}, data || {});
    try {
      const draft = JSON.parse(localStorage.getItem(this.draftKey()));
      if (draft?.exercises) S.draft = draft;
    } catch (e) {}
  },
  persistLocal() {
    try { localStorage.setItem('forja.v1', JSON.stringify(S)); }
    catch (e) { toast('No se pudo guardar en este dispositivo.'); }
  },

  write(key, fn) {
    if (this.mode === 'demo') return Promise.resolve();
    if (this.mode === 'local') { this.persistLocal(); return Promise.resolve(); }
    const prev = this.queue.get(key) || Promise.resolve();
    const attempt = async tries => {
      try { return await fn(); }
      catch (err) {
        const retry = err?.code === 'resource_exhausted' ? tries < 5 : err?.code === 'unavailable' && tries < 1;
        if (!retry) throw err;
        await new Promise(r => setTimeout(r, 1000 * (tries + 1) + Math.random() * 800));
        return attempt(tries + 1);
      }
    };
    const next = prev.then(() => attempt(0)).catch(err => this.onWriteError(err));
    this.queue.set(key, next);
    return next;
  },
  onWriteError(err) {
    if (err?.code === 'invalid_argument') { this.mode = 'local'; this.persistLocal(); toast('No pude guardar en la nube. Revisa que tengas permiso de edición; guardo en este dispositivo.'); }
    else if (err?.code === 'quota_exceeded') toast('Se llenó el almacenamiento. Borra entrenos antiguos.');
    else toast('No se pudo guardar. Revisa tu conexión.');
  },
  saveProfile() { return this.write('profile', () => this.profileRef().set(clean(S.profile))); },
  save(list, item) { return this.write(list + '/' + item.id, () => this.col(list).doc(item.id).set(clean(item))); },
  remove(list, id) { return this.write(list + '/' + id, () => this.col(list).doc(id).delete()); },
  /* Antes la app creaba rutinas sola al dar de alta el perfil (source 'plan'): ya no, y las que quedaron se borran. */
  dropAutoRoutines() {
    const auto = S.routines.filter(r => r.source === 'plan');
    if (!auto.length) return;
    S.routines = S.routines.filter(r => r.source !== 'plan');
    auto.forEach(r => this.remove('routines', r.id));
  },

  saveDraft() {
    if (this.mode === 'demo') return;
    if (S.draft) S.draft.updatedAt = Date.now();
    try { localStorage.setItem(this.draftKey(), JSON.stringify(S.draft)); } catch (e) {}
    clearTimeout(this.draftTimer);
    this.draftTimer = setTimeout(() => this.flushDraft(), 2000);
  },
  flushDraft() {
    clearTimeout(this.draftTimer);
    return this.write('draft', () => S.draft ? this.draftRef().set(clean(S.draft)) : this.draftRef().delete());
  },
  clearDraft() {
    S.draft = null;
    if (this.mode === 'demo') return;
    try { localStorage.removeItem(this.draftKey()); } catch (e) {}
    this.flushDraft();
  },

  async wipe() {
    if (this.mode === 'cloud') {
      for (const list of ['routines', 'workouts']) for (const item of S[list]) await this.remove(list, item.id);
      // registros de funciones que ya no existen (medidas y fotos)
      for (const list of ['measures', 'photos']) {
        const old = await firstSnapshot(this.col(list)).catch(() => null);
        for (const d of old?.snap.docs || []) await this.remove(list, d.id);
      }
      await this.write('draft', () => this.draftRef().delete());
      await this.write('profile', () => this.profileRef().delete());
    }
    try { localStorage.removeItem('forja.v1'); localStorage.removeItem(this.draftKey()); } catch (e) {}
    delete S.measures; delete S.photos;
    Object.assign(S, {profile: null, routines: [], workouts: [], draft: null});
  }
};

/* ---------- datos de ejemplo ---------- */
function loadDemo() {
  Store.mode = 'demo';
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const now = new Date();
  Object.assign(S, {
    profile: {name: 'Alex', sex: 'm', weight: 76, units: 'kg', goal: 'muscle', weeklyGoal: 4, restDefault: 120, onboarded: true, custom: []},
    routines: makeRoutines(DEMO_ROUTINES, 'demo'), workouts: [], draft: null
  });
  const base = {'press-banca': [62.5, 7], 'press-inc-manc': [22, 9], 'press-militar': [40, 7], 'elevaciones-lat': [10, 13],
    'extension-polea': [30, 11], 'dominadas': [0, 7], 'remo-barra': [60, 8], 'jalon': [55, 10], 'face-pull': [20, 13],
    'curl-barra': [30, 9], 'curl-martillo': [14, 10], 'sentadilla': [85, 7], 'rdl': [80, 8], 'prensa': [150, 10],
    'curl-femoral': [42.5, 10], 'gemelo-pie': [60, 12], 'crunch-polea': [35, 12]};
  const start = weekStart(addDays(now, -63));
  let n = 0;
  for (let week = 0; week < 10; week++) {
    for (const offset of [0, 1, 3, 4]) {
      const date = addDays(start, week * 7 + offset);
      date.setHours(18, 30);
      if (date > now || dayKey(date) === dayKey(now) || (week < 7 && rnd() < .08)) continue;
      const r = S.routines[n++ % 3];
      S.workouts.push({id: 'demo' + n, date: date.toISOString(), name: r.name, duration: 50 + Math.round(rnd() * 20),
        exercises: r.items.map(it => {
          const [w0, r0] = base[it.exId] || [20, 10];
          const w = w0 ? Math.round(w0 * (1 + week * .014) / 2.5) * 2.5 : 0;
          return {exId: it.exId, sets: Array.from({length: it.sets}, (_, i) =>
            ({w, reps: Math.max(4, Math.round(r0 + week * .2 - i * .5 + rnd() - .3)), rpe: 7 + Math.round(rnd() * 2)}))};
        })});
    }
  }
}
