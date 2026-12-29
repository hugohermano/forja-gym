'use strict';
/* Forja: animaciones de ejercicios. Maniquí articulado propio, dibujado en SVG. */

const BODY = {torso: 48, neck: 5, head: 10, upper: 27, fore: 25, thigh: 39, shin: 37, foot: 13, hand: 9};
const INK = {near: '#e7e3da', torso: '#cdc8bd', far: '#716c63', m1: '#e8962c', m2: '#a67c4c', far1: '#9a6728', far2: '#6e5a3f',
  metal: '#a8a297', pad: '#413e39', frame: '#33312d', plate: '#5a564f'};

/* ---------- geometría ----------
   Extremidades: 0° hacia abajo, 90° al frente, 180° arriba.
   Tronco: 0° erguido, 90° inclinado al frente, -90° acostado boca arriba. */
const vAdd = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const vLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const vLen = v => Math.hypot(v[0], v[1]);
const vUnit = v => { const l = vLen(v) || 1; return [v[0] / l, v[1] / l]; };
const limbDir = a => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)];
const spineDir = a => [Math.sin(a * Math.PI / 180), -Math.cos(a * Math.PI / 180)];

/* Cinemática inversa de dos huesos: devuelve [articulación, extremo]. */
function reach(root, target, a, b, side) {
  const u = vUnit(vSub(target, root));
  const d = clamp(vLen(vSub(target, root)), Math.abs(a - b) + .01, a + b - .01);
  const base = Math.atan2(u[1], u[0]);
  const bend = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [[root[0] + a * Math.cos(base + side * bend), root[1] + a * Math.sin(base + side * bend)], vAdd(root, u, d)];
}

function sideSkeleton(p, def) {
  const hip = p.hip, t = p.t || 0, t2 = p.t2 ?? t;
  const mid = vAdd(hip, spineDir(t), BODY.torso / 2);
  const sh = vAdd(mid, spineDir(t2), BODY.torso / 2);
  const head = vAdd(sh, spineDir(t2 + (p.nk || 0)), BODY.neck + BODY.head);
  const normal = f => { const u = vUnit(f < .5 ? vSub(mid, hip) : vSub(sh, mid)); return [-u[1], u[0]]; };
  const spine = (f, off = 0) => vAdd(f < .5 ? vLerp(hip, mid, f * 2) : vLerp(mid, sh, (f - .5) * 2), normal(f), off);
  const s = {hip, mid, sh, head, spine, normal, miss: 0,
    chest: spine(.74, 11), back: spine(.9, -7), front: spine(.95, 9), hips: spine(.04, 11),
    nape: vAdd(head, normal(1), -9), face: vAdd(head, normal(1), 9)};
  const point = (abs, rel, root) => typeof abs === 'string' ? s[abs] : rel ? vAdd(root, rel) : abs;
  const limb = (root, a, b, fk, end, joint, side) => {
    if (fk) { const j = vAdd(root, limbDir(fk[0]), a); return [j, vAdd(j, limbDir(fk[1]), b)]; }
    if (joint) return [joint, end];
    const out = reach(root, end, a, b, side);
    s.miss = Math.max(s.miss, vLen(vSub(out[1], end)));
    return out;
  };
  const arm = n => {
    const end = point(p['h' + n], p['hr' + n], sh);
    const joint = p['e' + n] || (p['er' + n] && vAdd(sh, p['er' + n]));
    return limb(sh, BODY.upper, BODY.fore, p['ar' + n] || (!end && [0, 0]), end, joint, def['eb' + n] ?? def.eb ?? 1);
  };
  const leg = n => {
    const fk = p['lg' + n], end = fk ? null : p['f' + n] || [hip[0], 175];
    return limb(hip, BODY.thigh, BODY.shin, fk, end, p['k' + n], def['kb' + n] ?? def.kb ?? -1);
  };
  const has = (keys, n) => keys.some(k => p[k + n] !== undefined);
  [s.elbow, s.hand] = arm('');
  [s.elbow2, s.hand2] = has(['ar', 'h', 'hr', 'e', 'er'], '2') ? arm('2') : [s.elbow, s.hand];
  [s.knee, s.ankle] = leg('');
  [s.knee2, s.ankle2] = has(['lg', 'f', 'k'], '2') ? leg('2') : [s.knee, s.ankle];
  const foot = (ankle, a) => [ankle[0] + BODY.foot * Math.cos(a * Math.PI / 180), ankle[1] + BODY.foot * Math.sin(a * Math.PI / 180)];
  s.toe = foot(s.ankle, p.ft ?? 12);
  s.toe2 = foot(s.ankle2, p.ft2 ?? p.ft ?? 12);
  s.tip = p.wr === undefined ? s.hand : vAdd(s.hand, limbDir(p.wr), BODY.hand);
  s.hands = s.hand;
  return s;
}

/* Vista de frente (o de espaldas). El lado izquierdo es un espejo del derecho salvo que se indique. */
function frontSkeleton(p) {
  const cx = 100, shY = p.shY ?? 51, hipY = p.hipY ?? 99;
  const mirror = q => [2 * cx - q[0], q[1]];
  const root = [cx + 17, shY];
  const fk = ([u, f]) => { const e = vAdd(root, limbDir(u), BODY.upper); return [e, vAdd(e, limbDir(f), BODY.fore)]; };
  const right = p.a ? fk(p.a) : p.e ? [p.e, p.h] : reach(root, p.h || [cx + 20, shY + 51], BODY.upper, BODY.fore, 1);
  const left = p.h2 ? [p.e2, p.h2] : (p.a2 ? fk(p.a2) : right).map(mirror);
  const knee = p.k || [cx + 12, hipY + 39], ankle = p.f || [cx + 13, 175];
  const s = {cx, shY, hipY, sh: root, sh2: mirror(root), hip: [cx + 10, hipY], hip2: [cx - 10, hipY],
    head: [cx, p.headY ?? shY - 15], elbow: right[0], hand: right[1], elbow2: left[0], hand2: left[1],
    knee, knee2: mirror(knee), ankle, ankle2: mirror(ankle), miss: 0};
  s.hands = vLerp(s.hand, s.hand2, .5);
  return s;
}

/* ---------- definiciones ---------- */
const ANIMS = {};
(() => {
  const add = (id, frames, o) => ANIMS[id] = {...o, frames: frames.map((f, i) => i ? {...frames[0], ...f} : f)};
  const DU = ['Baja · toma aire', 'Sube · suelta el aire'];
  const PUSH = ['Baja · toma aire', 'Empuja · suelta el aire'];
  const PULL = ['Tira · suelta el aire', 'Vuelve lento · toma aire'];
  const CURL = ['Sube · suelta el aire', 'Baja lento · toma aire'];
  const HOLD = ['Aguanta · respira tranquilo', 'Aguanta · respira tranquilo'];
  const STAND = {hip: [100, 99], t: 0, f: [100, 175]};

  /* pecho */
  const FLAT = {hip: [118, 128], t: -90, f: [150, 175]};
  const flat = [['bench', 46, 140, 130, 140], ['post', 58, 144, 58, 180], ['post', 118, 144, 118, 180]];
  const incline = [['bench', 66, 112, 116, 141], ['bench', 116, 142, 136, 142], ['post', 86, 126, 80, 180], ['post', 128, 146, 128, 180]];
  add('press-banca', [{...FLAT, h: [74, 79]}, {h: [82, 116]}], {props: [...flat, ['bar', 'hands', 13]], labels: PUSH});
  add('press-inclinado', [{hip: [122, 132], t: -60, f: [152, 175], h: [86, 59]}, {h: [94, 102]}], {props: [...incline, ['bar', 'hands', 13]], labels: PUSH});
  add('press-inc-multipower', [{hip: [122, 132], t: -60, f: [152, 175], h: [88, 59]}, {h: [88, 100]}], {props: [['rail', 88, 20, 88, 180], ...incline, ['bar', 'hands', 13]], labels: PUSH});
  add('press-declinado', [{hip: [118, 120], t: -105, f: [150, 150], h: [76, 82]}, {h: [85, 117]}],
    {props: [['bench', 66, 146, 122, 131], ['post', 80, 146, 80, 180], ['post', 120, 134, 130, 180], ['roller', 'ankle', 7], ['bar', 'hands', 13]], labels: PUSH});
  add('press-banca-manc', [{...FLAT, h: [72, 79]}, {h: [84, 117]}], {props: [...flat, ['db', 'end']], labels: PUSH});
  add('press-inc-manc', [{hip: [122, 132], t: -60, f: [152, 175], h: [84, 59]}, {h: [94, 103]}], {props: [...incline, ['db', 'end']], labels: PUSH});
  add('press-dec-manc', [{hip: [118, 120], t: -105, f: [150, 150], h: [74, 82]}, {h: [87, 118]}],
    {props: [['bench', 66, 146, 122, 131], ['post', 80, 146, 80, 180], ['post', 120, 134, 130, 180], ['roller', 'ankle', 7], ['db', 'end']], labels: PUSH});
  add('aperturas-manc', [{shY: 128, hipY: 132, headY: 124, k: [123, 150], f: [122, 175], a: [168, 208]}, {a: [80, 118]}],
    {view: 'front', lying: true, props: [['box', 84, 139, 32, 8], ['post', 100, 147, 100, 180], ['db', 'end']],
      labels: ['Abre con los codos suaves · toma aire', 'Junta arriba · suelta el aire']});
  add('cruces-polea', [{e: [142, 46], h: [163, 33]}, {e: [128, 76], h: [103, 96]}],
    {view: 'front', props: [['post', 186, 8, 186, 180], ['post', 14, 8, 14, 180], ['cable', [184, 14], 'hand'], ['cable', [16, 14], 'hand2'], ['db', 'grip']],
      labels: ['Junta las manos · suelta el aire', 'Abre despacio · toma aire']});
  add('cruces-polea-baja', [{e: [134, 75], h: [152, 92]}, {e: [127, 73], h: [104, 64]}],
    {view: 'front', props: [['post', 186, 8, 186, 180], ['post', 14, 8, 14, 180], ['cable', [184, 172], 'hand'], ['cable', [16, 172], 'hand2'], ['db', 'grip']],
      labels: ['Sube y junta las manos · suelta el aire', 'Baja despacio · toma aire']});
  add('pec-deck', [{shY: 86, hipY: 134, k: [120, 144], f: [120, 175], e: [145, 90], h: [147, 65]}, {e: [113, 96], h: [105, 70]}],
    {view: 'front', props: [['box', 82, 138, 36, 9], ['post', 100, 147, 100, 180], ['box', 86, 72, 28, 62], ['forepad']],
      labels: ['Junta los brazos · suelta el aire', 'Abre despacio · toma aire']});
  add('pec-deck-inverso', [{shY: 86, hipY: 134, k: [120, 144], f: [120, 175], e: [124, 92], h: [112, 80]}, {e: [143, 90], h: [167, 87]}],
    {view: 'front', back: true, props: [['box', 82, 138, 36, 9], ['post', 100, 40, 100, 180], ['box', 87, 74, 26, 52], ['rail', 60, 40, 140, 40], ['db', 'grip']],
      labels: ['Abre los brazos · suelta el aire', 'Vuelve despacio · toma aire']});
  add('press-maquina', [{hip: [80, 132], t: -5, f: [118, 175], h: [88, 94]}, {h: [125, 92]}],
    {props: [['bench', 66, 82, 70, 132], ['box', 66, 138, 34, 8], ['post', 80, 146, 80, 180], ['post', 142, 40, 142, 180], ['lever', [142, 40], 'hand'], ['db', 'grip']],
      labels: ['Empuja al frente · suelta el aire', 'Vuelve lento · toma aire']});
  const PUSHUP = {f: [30, 168], ft: 78, hip: [101, 141.4], t: 69.5, nk: -8, h: [138, 177]};
  add('flexiones', [PUSHUP, {hip: [105.9, 164], t: 87}], {labels: PUSH});
  add('flexiones-declinadas', [{f: [30, 128], ft: 78, hip: [106, 127.3], t: 89.5, nk: -8, h: [139, 177]}, {hip: [103.4, 147.7], t: 105}],
    {props: [['box', 12, 140, 34, 40]], labels: PUSH});
  add('fondos', [{hip: [90, 101], t: 15, lg: [12, -55], h: [100, 106]}, {hip: [84.5, 127], t: 35, lg: [24, -68]}],
    {props: [['post', 70, 110, 70, 180], ['post', 138, 110, 138, 180], ['rail', 64, 109, 144, 109]], labels: DU});

  /* espalda */
  add('dominadas', [{shY: 62, hipY: 108, headY: 47, h: [134, 16], k: [112, 146], f: [106, 170]}, {shY: 22, hipY: 68, headY: 7, k: [112, 106], f: [106, 130]}],
    {view: 'front', back: true, props: [['pull', 15]], labels: ['Sube el pecho a la barra · suelta el aire', 'Baja controlando · toma aire']});
  add('dominadas-supinas', [{shY: 66, hipY: 112, headY: 51, e: [119, 41], h: [118, 16], k: [112, 150], f: [106, 172]},
    {shY: 22, hipY: 68, headY: 7, e: [126, 46], k: [112, 106], f: [106, 130]}],
    {view: 'front', back: true, props: [['pull', 15]], labels: ['Sube hasta pasar la barbilla · suelta el aire', 'Baja controlando · toma aire']});
  add('remo-invertido', [{f: [24, 174], ft: -75, hip: [99.4, 164.7], t: 83, e: [143.5, 134], h: [140, 110]}, {hip: [93.4, 143], t: 66, e: [124, 141]}],
    {props: [['post', 162, 104, 162, 180], ['rail', 140, 107, 162, 107], ['peg', 140, 108]], labels: PULL});
  add('jalon', [{shY: 92, hipY: 140, k: [118, 151], f: [118, 175], e: [128, 68], h: [135, 44]}, {e: [134, 117], h: [137, 91]}],
    {view: 'front', back: true, props: [['box', 82, 143, 36, 9], ['post', 100, 152, 100, 180], ['cable', [100, 0], 'hands'], ['barW', 15], ['padF', 70, 143, 60, 8]],
      labels: ['Baja la barra al pecho · suelta el aire', 'Sube controlando · toma aire']});
  add('jalon-cerrado', [{hip: [92, 138], t: -10, f: [136, 175], h: [101, 43]}, {t: -16, h: [96, 98]}],
    {props: [['box', 74, 143, 36, 8], ['post', 92, 151, 92, 180], ['cable', [116, 8], 'hand'], ['pad', 'knee', -2, -10, 18, 8], ['db', 'grip']], labels: PULL});
  add('jalon-neutro', [{shY: 92, hipY: 140, k: [118, 151], f: [118, 175], e: [122, 68], h: [122, 43]}, {e: [128, 118], h: [124, 92]}],
    {view: 'front', back: true, props: [['box', 82, 143, 36, 9], ['post', 100, 152, 100, 180], ['cable', [100, 0], 'hands'], ['barW', 6], ['db', 'flat'], ['padF', 70, 143, 60, 8]],
      labels: ['Baja los codos · suelta el aire', 'Sube controlando · toma aire']});
  add('jalon-mano', [{hip: [92, 138], t: -8, f: [136, 175], h: [104, 42], h2: [122, 136]}, {t: -10, h: [98, 98], h2: [122, 136]}],
    {props: [['box', 74, 143, 36, 8], ['post', 92, 151, 92, 180], ['cable', [116, 8], 'hand'], ['pad', 'knee', -2, -10, 18, 8], ['db', 'grip', 'near']], labels: PULL});
  add('pullover-polea', [{hip: [86, 101], t: 22, nk: -8, f: [92, 175], ar: [148, 148]}, {ar: [10, 10]}],
    {props: [['post', 174, -2, 174, 180], ['cable', [170, 0], 'hand'], ['db', 'grip']], labels: ['Baja con los brazos rectos · suelta el aire', 'Sube despacio · toma aire']});
  add('remo-barra', [{hip: [78, 108], t: 60, nk: -22, f: [94, 175], h: [122, 132]}, {h: [102, 101]}], {props: [['bar', 'hands', 14]], labels: PULL});
  add('remo-t', [{hip: [80, 112], t: 55, nk: -20, f: [96, 175], h: [121, 132]}, {h: [104, 103]}], {props: [['landmine', [24, 177]]], labels: PULL});
  add('remo-manc', [{hip: [92, 94], t: 80, nk: -15, k2: [96, 131], f2: [60, 130], ft2: 175, f: [84, 171], ft: 12, h2: [145, 131], h: [136, 135]}, {h: [116, 101]}],
    {props: [['bench', 50, 138, 162, 138], ['post', 62, 141, 62, 180], ['post', 150, 141, 150, 180], ['db', 'flat', 'near']], labels: PULL});
  add('remo-polea', [{hip: [70, 144], t: 12, f: [143, 140], ft: -80, h: [129, 112]}, {t: -8, h: [80, 121]}],
    {props: [['box', 50, 150, 62, 8], ['post', 58, 158, 58, 180], ['post', 104, 158, 104, 180], ['bench', 149, 122, 155, 156], ['post', 188, 126, 188, 180], ['cable', [186, 128], 'hand'], ['db', 'grip']], labels: PULL});
  add('remo-polea-mano', [{hip: [70, 144], t: 10, f: [143, 140], ft: -80, h: [128, 112], h2: [104, 134]}, {t: -4, h: [80, 121], h2: [102, 134]}],
    {props: [['box', 50, 150, 62, 8], ['post', 58, 158, 58, 180], ['post', 104, 158, 104, 180], ['bench', 149, 122, 155, 156], ['post', 188, 126, 188, 180], ['cable', [186, 128], 'hand'], ['db', 'grip', 'near']], labels: PULL});
  const PRONE = {hip: [80, 116], t: 52, nk: -14, f: [58, 168], ft: 62}, prone = [['bench', 88, 130, 122, 103], ['post', 104, 120, 104, 180], ['post', 84, 179, 126, 179]];
  add('remo-inclinado-manc', [{...PRONE, h: [118, 137]}, {h: [98, 106]}], {props: [...prone, ['db', 'end']], labels: PULL});
  add('remo-maquina', [{hip: [80, 132], t: 10, f: [116, 175], h: [130, 94]}, {h: [88, 103]}],
    {props: [['bench', 101, 86, 99, 116], ['post', 101, 118, 106, 180], ['box', 64, 138, 34, 8], ['post', 80, 146, 80, 180], ['post', 152, 34, 152, 180], ['lever', [152, 34], 'hand'], ['db', 'grip']], labels: PULL});

  /* zona lumbar */
  add('peso-muerto', [{hip: [72, 124], t: 72, nk: -32, f: [100, 175], h: [110, 162]}, {hip: [76, 112], t: 58, h: [110, 137]}, {hip: [90, 103], t: 30, nk: -14, h: [108.5, 113]}, {hip: [100, 99], t: 0, nk: 0, h: [104, 101]}],
    {props: [['bar', 'hands', 18]], thumb: .5, labels: ['Empuja el suelo y sube · suelta el aire', 'Baja pegado a las piernas · toma aire']});
  add('hiperextensiones', [{f: [60, 164], ft: -45, hip: [114, 110], t: 148, nk: -10, ar: [-126, 17]}, {t: 45, ar: [-23, 120]}],
    {props: [['post', 116, 128, 116, 180], ['post', 60, 172, 132, 180], ['bench', 108, 130, 124, 114], ['bench', 50, 158, 66, 174]],
      labels: ['Sube hasta alinear el cuerpo · suelta el aire', 'Baja controlando · toma aire']});
  add('buenos-dias', [{...STAND, nk: 0, h: 'back'}, {hip: [82, 105], t: 74, nk: -30}],
    {eb: -1, props: [['bar', 'back', 13]], labels: ['Cadera atrás, espalda recta · toma aire', 'Sube apretando glúteos · suelta el aire']});

  /* hombros */
  add('press-militar', [{...STAND, nk: 0, h: [110, 52]}, {h: [115, 26], nk: -14}, {h: [102, 0], nk: 4}],
    {props: [['bar', 'hands', 13]], labels: ['Sube sobre la cabeza · suelta el aire', 'Baja al pecho · toma aire']});
  add('press-militar-multipower', [{hip: [90, 134], t: -6, f: [128, 175], h: [101, 78]}, {h: [101, 37]}],
    {props: [['rail', 101, 6, 101, 180], ['bench', 74, 84, 79, 134], ['box', 76, 140, 30, 8], ['post', 88, 148, 88, 180], ['bar', 'hands', 13]], labels: ['Empuja hacia arriba · suelta el aire', 'Baja hasta la barbilla · toma aire']});
  const SEAT = {shY: 86, hipY: 134, headY: 71, k: [118, 144], f: [118, 175]};
  const seat = [['box', 86, 74, 28, 62], ['box', 82, 138, 36, 9], ['post', 100, 147, 100, 180]];
  const overhead = ['Empuja hacia arriba · suelta el aire', 'Baja a los hombros · toma aire'];
  add('press-hombro-manc', [{...SEAT, e: [141, 98], h: [142, 72]}, {e: [129, 61], h: [113, 37]}], {view: 'front', props: [...seat, ['db', 'flat']], labels: overhead});
  add('press-arnold', [{...SEAT, e: [122, 115], h: [111, 88]}, {e: [141, 98], h: [142, 72]}, {e: [129, 61], h: [113, 37]}],
    {view: 'front', props: [...seat, ['db', 'flat']], labels: ['Gira y empuja · suelta el aire', 'Baja girando · toma aire']});
  add('press-hombro-maq', [{hip: [90, 134], t: -6, f: [128, 175], h: [99, 86]}, {h: [93, 36]}],
    {props: [['bench', 74, 84, 79, 134], ['box', 76, 140, 30, 8], ['post', 88, 148, 88, 180], ['post', 48, 70, 48, 180], ['lever', [48, 70], 'hand'], ['db', 'grip']], labels: overhead});
  const raise = ['Sube hasta los hombros · suelta el aire', 'Baja lento · toma aire'];
  add('elevaciones-lat', [{a: [9, 6]}, {a: [91, 94]}], {view: 'front', props: [['db', 'end']], labels: raise});
  add('elev-lat-polea', [{a: [-6, -16], e2: [63, 75], h2: [46, 90]}, {a: [91, 91]}],
    {view: 'front', props: [['post', 42, 20, 42, 180], ['cable', [46, 172], 'hand'], ['db', 'grip', 'near']], labels: raise});
  add('elev-lat-maquina', [{...SEAT, e: [123, 112], h: [128, 88]}, {e: [143, 83], h: [147, 60]}],
    {view: 'front', props: [...seat, ['pad', 'elbow', 5, 0, 9, 18], ['pad', 'elbow2', -5, 0, 9, 18]], labels: raise});
  add('elev-lat-inclinado', [{shY: 82, hipY: 118, headY: 68, k: [116, 146], f: [119, 175], e: [123, 106], h: [124, 131]}, {e: [143, 80], h: [167, 77]}],
    {view: 'front', back: true, props: [['box', 77, 72, 46, 60], ['post', 100, 130, 100, 180], ['db', 'end']], labels: raise});
  add('elevaciones-front', [{...STAND, ar: [6, 8]}, {ar: [92, 94]}], {props: [['db', 'end']], labels: raise});
  add('pajaro', [{shY: 98, hipY: 113, headY: 91, k: [115, 143], f: [117, 175], e: [121, 124], h: [116, 148]}, {e: [141, 101], h: [163, 98]}],
    {view: 'front', back: true, headBack: true, props: [['db', 'end']], labels: ['Abre los brazos · suelta el aire', 'Baja lento · toma aire']});
  add('face-pull', [{hip: [84, 99], t: -4, f: [98, 175], f2: [68, 175], e: [106, 50], h: [131, 47]}, {t: -8, e: [57, 42], h: [90, 36]}],
    {props: [['post', 182, 30, 182, 180], ['cable', [178, 36], 'hand', 'rope']], labels: ['Tira a la cara abriendo codos · suelta el aire', 'Vuelve lento · toma aire']});
  add('pike-pushup', [{f: [55, 168], ft: 72, hip: [90, 100], t: 138, nk: -18, h: [148, 177]}, {hip: [107.5, 113], t: 141}], {labels: PUSH});

  /* trapecio */
  const shrug = ['Sube los hombros · suelta el aire', 'Baja lento · toma aire'];
  add('encog-barra', [{shY: 52, headY: 36, e: [117, 78], h: [113, 103]}, {shY: 42, e: [117, 68], h: [113, 93]}], {view: 'front', props: [['barF', 28]], labels: shrug});
  add('encog-manc', [{shY: 52, headY: 36, e: [121, 78], h: [123, 103]}, {shY: 42, e: [121, 68], h: [123, 93]}], {view: 'front', props: [['db', 'end']], labels: shrug});
  add('remo-menton', [{e: [118, 77], h: [108, 103]}, {e: [145, 45], h: [108, 57]}],
    {view: 'front', props: [['barF', 26]], labels: ['Sube con los codos altos · suelta el aire', 'Baja lento · toma aire']});
  add('cargada', [{hip: [72, 124], t: 72, nk: -32, f: [100, 175], ft: 12, e: [114, 136], h: [110, 162]},
    {hip: [77, 112], t: 57, e: [113.5, 110.5], h: [110, 135]},
    {hip: [103, 94], t: -8, nk: 4, f: [102, 168], ft: 55, e: [92, 68], h: [110, 80]},
    {hip: [86, 118], t: 18, nk: -6, f: [100, 175], ft: 12, e: [124, 79], h: [110, 70]},
    {hip: [100, 99], t: 0, nk: 0, e: [122, 60], h: [108, 50]}],
    {props: [['bar', 'hands', 18]], thumb: .75, dur: 1600, labels: ['Explota con la cadera y recibe · suelta el aire', 'Baja la barra · toma aire']});

  /* bíceps */
  const curl = {...STAND, ar: [2, 8]}, curled = {ar: [10, 148]};
  add('curl-barra', [curl, curled], {props: [['bar', 'hands', 11]], labels: CURL});
  add('curl-manc', [curl, curled], {props: [['db', 'end']], labels: CURL});
  add('curl-martillo', [curl, curled], {props: [['db', 'hammer']], labels: CURL});
  add('curl-inclinado', [{hip: [104, 134], t: -45, f: [142, 175], ar: [0, 6]}, {ar: [2, 142]}],
    {props: [['bench', 58, 101, 98, 141], ['bench', 100, 143, 120, 143], ['post', 80, 126, 72, 180], ['post', 112, 147, 112, 180], ['db', 'end']], labels: CURL});
  add('curl-predicador', [{hip: [70, 132], t: 16, f: [106, 175], ar: [52, 62]}, {ar: [52, 158]}],
    {props: [['bench', 86, 98, 110, 116], ['post', 103, 114, 110, 180], ['box', 56, 138, 30, 8], ['post', 70, 146, 70, 180], ['bar', 'hands', 10]], labels: CURL});
  add('curl-predicador-maq', [{hip: [70, 132], t: 16, f: [106, 175], ar: [52, 62]}, {ar: [52, 158]}],
    {props: [['bench', 86, 98, 110, 116], ['post', 103, 114, 118, 180], ['box', 56, 138, 30, 8], ['post', 70, 146, 70, 180], ['lever', [106, 111], 'hand'], ['db', 'grip']], labels: CURL});
  add('curl-polea', [{hip: [88, 99], t: 0, f: [88, 175], ar: [6, 16]}, {ar: [12, 146]}],
    {props: [['post', 172, 150, 172, 180], ['cable', [168, 170], 'hand'], ['db', 'grip']], labels: CURL});
  add('curl-bayesiano', [{hip: [112, 99], t: 6, f: [124, 175], f2: [94, 175], ar: [-34, -28], ar2: [4, 12]}, {ar: [-20, 128]}],
    {props: [['post', 26, 130, 26, 180], ['cable', [30, 166], 'hand'], ['db', 'grip', 'near']], labels: CURL});
  add('curl-arana', [{...PRONE, ar: [4, 8]}, {ar: [6, 138]}], {props: [...prone, ['db', 'end']], labels: CURL});
  add('curl-concentrado', [{hip: [70, 132], t: 40, nk: -14, f: [114, 175], ar: [10, 14], h2: [106, 134]}, {ar: [10, 140]}],
    {props: [['box', 50, 138, 36, 8], ['post', 68, 146, 68, 180], ['db', 'end', 'near']], labels: CURL});

  /* tríceps */
  add('press-cerrado', [{...FLAT, h: [72, 79]}, {h: [87, 117]}], {props: [...flat, ['bar', 'hands', 13]], labels: PUSH});
  add('press-frances', [{...FLAT, ar: [192, 186]}, {ar: [192, 292]}],
    {props: [...flat, ['bar', 'hands', 9]], labels: ['Baja hacia la frente · toma aire', 'Extiende los codos · suelta el aire']});
  add('press-frances-manc', [{...FLAT, ar: [192, 186]}, {ar: [192, 292]}],
    {props: [...flat, ['db', 'end']], labels: ['Baja junto a la cabeza · toma aire', 'Extiende los codos · suelta el aire']});
  const PD = {hip: [86, 100], t: 9, f: [90, 175], ar: [6, 118]};
  const pushdown = ['Extiende los codos · suelta el aire', 'Sube solo el antebrazo · toma aire'];
  const tower = [['post', 176, 14, 176, 180], ['rail', 120, 14, 176, 14]];
  add('extension-polea', [PD, {ar: [6, 8]}], {props: [...tower, ['cable', [120, 16], 'hand'], ['db', 'grip']], labels: pushdown});
  add('extension-cuerda', [PD, {ar: [6, 8]}], {props: [...tower, ['cable', [120, 16], 'hand', 'rope']], labels: pushdown});
  add('extension-polea-mano', [{...PD, ar2: [4, 10]}, {ar: [6, 8]}], {props: [...tower, ['cable', [120, 16], 'hand'], ['db', 'grip', 'near']], labels: pushdown});
  add('extension-overhead-polea', [{hip: [96, 100], t: 18, nk: -4, f: [120, 175], f2: [80, 175], ar: [158, 164]}, {ar: [158, 285]}],
    {props: [['post', 24, 14, 24, 180], ['cable', [28, 62], 'hand', 'rope']], labels: ['Dobla los codos tras la cabeza · toma aire', 'Estira los brazos · suelta el aire']});
  add('extension-overhead', [{...STAND, ar: [176, 182]}, {ar: [176, 322]}],
    {props: [['db', 'hammer', 'near']], labels: ['Baja tras la cabeza · toma aire', 'Extiende arriba · suelta el aire']});
  add('patada-triceps', [{hip: [82, 104], t: 74, nk: -18, f: [98, 175], f2: [66, 175], ar: [-78, 2], h2: [133, 137]}, {ar: [-78, -80]}],
    {props: [['bench', 112, 142, 160, 142], ['post', 150, 145, 150, 180], ['db', 'end', 'near']], labels: ['Estira el brazo atrás · suelta el aire', 'Vuelve a 90° · toma aire']});
  add('fondos-banco', [{hip: [88, 129], t: -6, f: [150, 174], ft: -60, h: [76, 130]}, {hip: [92, 155], t: -7}],
    {props: [['box', 22, 133, 58, 9], ['post', 30, 142, 30, 180], ['post', 72, 142, 72, 180]], labels: DU});
  add('fondos-maquina', [{hip: [84, 134], t: -4, f: [124, 175], h: [100, 107]}, {h: [96, 133]}],
    {props: [['bench', 68, 84, 73, 134], ['box', 70, 140, 34, 8], ['post', 84, 148, 84, 180], ['post', 40, 112, 40, 180], ['lever', [40, 114], 'hand'], ['db', 'grip']],
      labels: ['Empuja hacia abajo · suelta el aire', 'Sube despacio · toma aire']});
  add('flexiones-diamante', [{...PUSHUP, h: [135, 177]}, {hip: [105.9, 164], t: 87}], {props: [['diamond']], labels: PUSH});

  /* antebrazos */
  add('curl-muneca', [{hip: [60, 134], t: 56, nk: -30, f: [102, 175], e: [84, 129], h: [108, 131], wr: 35}, {wr: 135}],
    {zoom: {at: [113, 131], half: 17, place: [142, 80, 58]}, props: [['box', 40, 140, 36, 8], ['post', 58, 148, 58, 180], ['bar', 'tip', 6]], labels: ['Sube solo la muñeca · suelta el aire', 'Baja lento · toma aire']});
  add('curl-inverso', [curl, curled], {props: [['bar', 'hands', 11]], labels: CURL});
  add('colgado', [{shY: 62, hipY: 110, headY: 47, h: [128, 16], k: [112, 148], f: [108, 174]}, {shY: 64, hipY: 112, headY: 49}],
    {view: 'front', props: [['pull', 15]], labels: HOLD, dur: 1700});

  /* abdomen */
  add('plancha', [{f: [15, 168], ft: 78, hip: [90, 157], t: 81.5, nk: -8, e: [139, 176], h: [163, 176]}, {hip: [90, 155]}], {labels: HOLD, dur: 1700});
  add('plancha-lateral', [{f: [15, 171], ft: 60, hip: [90, 158], t: 81, e: [138, 176], h: [151, 178], ar2: [180, 180]}, {hip: [90, 154]}], {labels: HOLD, dur: 1700});
  add('crunch', [{hip: [120, 170], t: -90, t2: -90, f: [150, 174], ar: [112, 255]}, {t: -86, t2: -46, ar: [68, 211]}],
    {props: [['mat', 40, 179, 168]], labels: ['Sube con el abdomen · suelta el aire', 'Baja controlando · toma aire']});
  add('crunch-polea', [{k: [98, 174], f: [62, 172], ft: 150, hip: [94, 137], t: 14, t2: 22, h: 'face'}, {hip: [85, 141], t: 40, t2: 112}],
    {props: [['post', 172, 28, 172, 180], ['cable', [168, 30], 'hand', 'rope']], labels: ['Acerca las costillas a la cadera · suelta el aire', 'Sube despacio · toma aire']});
  add('elev-piernas', [{hip: [100, 96], t: 0, h: [100, -2], lg: [3, 0], ft: 60}, {hip: [92, 95], t: 10, lg: [96, 92], ft: 20}],
    {props: [['post', 58, -16, 58, 180], ['rail', 58, -16, 100, -16], ['rail', 100, -16, 100, -2], ['peg', 100, -2]],
      labels: ['Sube las piernas sin balanceo · suelta el aire', 'Baja lento · toma aire']});
  add('elev-piernas-tumbado', [{hip: [92, 170], t: -90, nk: 0, h: [95, 175], lg: [92, 92], ft: -80}, {lg: [172, 174], ft: -162}],
    {props: [['mat', 24, 179, 156]], labels: ['Sube las piernas · suelta el aire', 'Baja sin tocar el suelo · toma aire']});
  add('rueda', [{k: [62, 175], f: [28, 170], ft: 105, hip: [68, 137], t: 64, nk: -25, h: [124, 167]}, {hip: [93, 152], t: 87, h: [188, 168]}],
    {props: [['mat', 40, 179, 90], ['wheel']], labels: ['Rueda al frente sin arquear · toma aire', 'Vuelve con el abdomen · suelta el aire']});
  add('russian-twist', [{shY: 118, hipY: 167, headY: 103, k: [124, 137], f: [117, 171], e: [104, 142], h: [71, 155], e2: [62, 135], h2: [61, 157]},
    {e: [138, 135], h: [139, 157], e2: [96, 142], h2: [129, 155]}],
    {view: 'front', legsFront: true, props: [['mat', 56, 179, 88], ['disc']], labels: ['Gira a un lado', 'Gira al otro lado'], dur: 900, hold: 150});
  add('escaladores', [{hip: [95, 140], t: 74, nk: -12, h: [146, 177], f: [104, 168], f2: [24, 170], ft: 40, ft2: 75}, {f: [24, 170], f2: [104, 168], ft: 75, ft2: 40}],
    {labels: ['Rodilla al pecho', 'Cambia de pierna'], dur: 430, hold: 60, thumb: 0});
  add('abdominal-maq', [{hip: [84, 134], t: -8, t2: -8, f: [120, 175], h: 'front'}, {t: 14, t2: 68}],
    {props: [['box', 68, 140, 34, 8], ['post', 84, 148, 84, 180], ['bench', 70, 88, 72, 134], ['pad', 'chest', 4, 0, 9, 18]],
      labels: ['Redondea hacia delante · suelta el aire', 'Vuelve despacio · toma aire']});

  /* cuádriceps */
  add('sentadilla', [{...STAND, nk: 0, h: 'back'}, {hip: [74, 142], t: 38, nk: -20}], {eb: -1, props: [['bar', 'back', 15]], labels: DU});
  const RACK = {hr: [9, 0], er: [23, 10]};
  add('sentadilla-frontal', [{...STAND, nk: 0, ...RACK}, {hip: [78, 143], t: 18, nk: -8}], {props: [['bar', 'hands', 15]], labels: DU});
  add('multipower', [{hip: [100, 100], t: 4, nk: 0, f: [116, 175], h: 'back'}, {hip: [80, 140], t: 28, nk: -14}],
    {eb: -1, props: [['rail', 93, 24, 93, 180], ['bar', 'back', 14]], labels: DU});
  add('hack', [{hip: [97, 110], t: -30, nk: 10, f: [134, 170], ft: -25, h: 'front'}, {hip: [111, 134]}],
    {props: [['rail', 34, 30, 120, 179], ['backpad'], ['bench', 130, 180, 154, 168], ['pad', 'sh', 4, -9, 16, 7]], labels: DU});
  const sled = [['rail', 72, 178, 172, 78], ['backpad'], ['bench', 70, 161, 96, 161]];
  add('prensa', [{hip: [78, 150], t: -50, nk: 10, f: [129, 99], ft: -132, h: [78, 152]}, {f: [108, 120]}],
    {props: [...sled, ['plat', 'ankle', 40]], labels: ['Baja la plataforma · toma aire', 'Empuja sin bloquear las rodillas · suelta el aire']});
  add('extension-cuad', [{hip: [80, 126], t: -10, lg: [90, 6], ft: 10, h: [86, 130]}, {lg: [90, 89], ft: -70}],
    {props: [['bench', 65, 80, 71, 126], ['box', 68, 133, 50, 8], ['post', 80, 141, 80, 180], ['post', 112, 141, 112, 180], ['roller', 'ankle', 8]],
      labels: ['Extiende las rodillas · suelta el aire', 'Baja lento · toma aire']});
  add('goblet', [{...STAND, nk: 0, hr: [13, 13], er: [6, 25]}, {hip: [80, 145], t: 18, nk: -6}], {props: [['db', 'up', 'near']], labels: DU});
  add('bulgara', [{hip: [96, 111], t: 8, f: [122, 175], f2: [46, 134], ft: 12, ft2: 160, ar: [0, 2]}, {hip: [94, 141], t: 16}],
    {props: [['box', 22, 139, 36, 8], ['post', 28, 147, 28, 180], ['post', 52, 147, 52, 180], ['db', 'end']], labels: DU});
  add('zancadas', [{hip: [84, 99], t: 0, f: [84, 175], f2: [84, 175], ft2: 12, ar: [0, 2]}, {hip: [93, 106], t: 2, f: [115, 165]},
    {hip: [102, 134], t: 4, f: [134, 175], f2: [62, 167], ft2: 75}],
    {props: [['db', 'end']], labels: ['Paso largo y baja · toma aire', 'Empuja y vuelve · suelta el aire']});
  add('zancada-inversa', [{hip: [118, 99], t: 0, f: [118, 175], f2: [118, 175], ft2: 12, ar: [0, 2]}, {hip: [106, 106], t: 2, f: [118, 175], f2: [80, 165], ft2: 45},
    {hip: [88, 134], t: 6, f: [120, 175], f2: [48, 167], ft2: 75}],
    {props: [['db', 'end']], labels: ['Paso atrás y baja · toma aire', 'Empuja con la de delante · suelta el aire']});
  add('subida-cajon', [{hip: [92, 99], t: 4, f: [96, 175], f2: [86, 175], ar: [0, 2]}, {hip: [100, 106], t: 22, f: [126, 134]},
    {hip: [123, 60], t: 2, f: [126, 134], f2: [119, 134]}],
    {props: [['box', 110, 139, 46, 41], ['db', 'end']], thumb: .5, labels: ['Sube con la pierna de arriba · suelta el aire', 'Baja controlando · toma aire']});
  add('sentadilla-corporal', [{...STAND, nk: 0, ar: [4, 4]}, {hip: [76, 142], t: 36, nk: -16, ar: [92, 92]}], {labels: DU});
  add('pistol', [{hip: [100, 99], t: 0, nk: 0, f: [100, 175], lg2: [18, 14], ft2: 0, ar: [30, 40]}, {hip: [80, 148], t: 40, nk: -18, lg2: [94, 92], ar: [92, 92]}], {labels: DU});
  add('thruster', [{hip: [78, 143], t: 18, nk: -8, f: [100, 175], ...RACK}, {hip: [100, 99], t: 0, nk: 0}, {hip: [100, 99], t: 0, nk: -4, hr: [3, -51], er: [9, -25]}],
    {props: [['bar', 'hands', 14]], dur: 1400, labels: ['Sube y empuja de un impulso · suelta el aire', 'Baja a sentadilla · toma aire']});

  /* femorales */
  const hinge = ['Cadera atrás y espalda recta · toma aire', 'Sube apretando glúteos · suelta el aire'];
  add('rdl', [{...STAND, nk: 0, ar: [4, 4]}, {hip: [79, 106], t: 70, nk: -28, ar: [-12, -12]}], {props: [['bar', 'hands', 15]], labels: hinge});
  add('rdl-manc', [{...STAND, nk: 0, ar: [4, 4]}, {hip: [79, 106], t: 70, nk: -28, ar: [-12, -12]}], {props: [['db', 'end']], labels: hinge});
  add('rdl-una-pierna', [{...STAND, nk: 0, ar: [4, 4], lg2: [-4, -10], ft2: 24}, {hip: [92, 101], t: 76, nk: -26, ar: [-4, -4], lg2: [-80, -82], ft2: 96}],
    {props: [['db', 'end']], labels: hinge});
  add('curl-femoral', [{hip: [92, 127], t: 90, nk: -35, lg: [-90, -90], ft: 110, h: [150, 146]}, {lg: [-90, -212], ft: 200}],
    {props: [['bench', 62, 138, 156, 138], ['post', 80, 142, 80, 180], ['post', 144, 142, 144, 180], ['roller', 'ankle', -8]],
      labels: ['Dobla las rodillas · suelta el aire', 'Baja lento · toma aire']});
  add('curl-femoral-sentado', [{hip: [78, 122], t: -12, lg: [90, 82], ft: -80, h: [82, 124]}, {lg: [90, -14], ft: 10}],
    {props: [['bench', 62, 74, 69, 122], ['box', 64, 129, 46, 8], ['post', 86, 137, 86, 180], ['pad', 'knee', -8, -11, 16, 8], ['roller', 'ankle', -8]],
      labels: ['Lleva los talones atrás · suelta el aire', 'Vuelve lento · toma aire']});
  add('curl-femoral-pie', [{hip: [98, 99], t: 12, f2: [98, 175], ft2: 12, lg: [2, -4], ft: 14, h: [142, 86]}, {lg: [0, -100], ft: 112}],
    {props: [['post', 146, 60, 146, 180], ['rail', 142, 86, 146, 86], ['lever', [112, 136], 'ankle'], ['post', 112, 136, 112, 180], ['roller', 'ankle', -8]],
      labels: ['Lleva el talón arriba · suelta el aire', 'Baja lento · toma aire']});
  add('curl-nordico', [{k: [100, 174], f: [63, 172], ft: 170, hip: [100, 135], t: 0, nk: 0, er: [8, 23], hr: [23, 14]}, {hip: [135.3, 157.5], t: 66, nk: -24, er: [12, 23], hr: [22, 37]}],
    {props: [['mat', 50, 179, 160], ['post', 63, 164, 63, 180], ['pad', 'ankle', 0, -9, 22, 8]], labels: ['Baja lo más lento posible · toma aire', 'Vuelve ayudándote con las manos · suelta el aire']});

  /* glúteos */
  const bridge = ['Sube apretando glúteos · suelta el aire', 'Baja controlando · toma aire'];
  add('hip-thrust', [{hip: [100, 156], t: -48, nk: 18, f: [146, 175], h: 'hips'}, {hip: [112, 124], t: -90, nk: 32}],
    {props: [['box', 28, 130, 40, 10], ['post', 36, 140, 36, 180], ['post', 60, 140, 60, 180], ['bar', 'hips', 15]], labels: bridge});
  add('hip-thrust-maq', [{hip: [100, 156], t: -48, nk: 18, f: [146, 175], h: 'hips'}, {hip: [112, 124], t: -90, nk: 32}],
    {props: [['box', 28, 130, 40, 10], ['post', 36, 140, 36, 180], ['post', 60, 140, 60, 180], ['post', 178, 120, 178, 180], ['lever', [178, 124], 'hips'], ['pad', 'hips', 0, -3, 20, 11]], labels: bridge});
  add('peso-muerto-sumo', [{shY: 106, hipY: 130, headY: 93, k: [141, 142], f: [144, 175], e: [115, 133], h: [111, 160]},
    {shY: 53, hipY: 101, headY: 38, k: [124, 138], f: [142, 175], e: [115, 79], h: [111, 104]}],
    {view: 'front', props: [['barF', 36]], labels: ['Empuja el suelo abriendo rodillas · suelta el aire', 'Baja con la espalda recta · toma aire']});
  add('puente-gluteos', [{hip: [112, 170], t: -90, nk: 0, f: [142, 175], h: [106, 177]}, {hip: [106, 147.5], t: -118, nk: 28}],
    {props: [['mat', 40, 179, 130]], labels: bridge});
  add('patada-gluteo', [{hip: [94, 101], t: 30, nk: -16, lg: [14, -12], ft: 12, f2: [100, 175], ft2: 12, h: [146, 72]}, {lg: [-44, -46], ft: 50}],
    {props: [['post', 150, 40, 150, 180], ['cable', [148, 170], 'ankle'], ['roller', 'ankle', 0]], labels: ['Lleva la pierna atrás · suelta el aire', 'Vuelve lento · toma aire']});
  add('abduccion', [{shY: 84, hipY: 132, headY: 69, k: [111, 142], f: [112, 175], e: [128, 108], h: [127, 130]}, {k: [142, 142], f: [148, 175]}],
    {view: 'front', props: [['box', 86, 72, 28, 60], ['box', 80, 136, 40, 9], ['post', 100, 145, 100, 180], ['pad', 'knee', 8, 4, 7, 22], ['pad', 'knee2', -8, 4, 7, 22]],
      labels: ['Abre las rodillas · suelta el aire', 'Cierra despacio · toma aire']});
  add('aduccion', [{shY: 84, hipY: 132, headY: 69, k: [141, 142], f: [146, 175], e: [128, 108], h: [127, 130]}, {k: [115, 142], f: [116, 175]}],
    {view: 'front', props: [['box', 86, 72, 28, 60], ['box', 80, 136, 40, 9], ['post', 100, 145, 100, 180], ['pad', 'knee', -8, 4, 7, 22], ['pad', 'knee2', 8, 4, 7, 22]],
      labels: ['Junta las rodillas · suelta el aire', 'Abre despacio · toma aire']});
  add('kb-swing', [{hip: [74, 112], t: 60, nk: -25, f: [100, 175], ar: [-40, -42]}, {hip: [90, 103], t: 24, nk: -10, ar: [46, 46]}, {hip: [100, 99], t: -5, nk: 0, ar: [92, 94]}],
    {props: [['kb']], dur: 750, hold: 180, labels: ['Empuja con la cadera · suelta el aire', 'Deja que baje entre las piernas · toma aire']});

  /* gemelos */
  const calf = ['Sube sobre las puntas · suelta el aire', 'Baja el talón a fondo · toma aire'];
  add('gemelo-pie', [{hip: [104, 98], t: 0, f: [104, 174], ft: -18, hr: [8, 2], er: [5, 25]}, {hip: [108, 86], f: [108, 162], ft: 40}],
    {props: [['post', 56, 40, 56, 180], ['box', 111, 171, 32, 9], ['lever', [56, 40], 'sh'], ['pad', 'sh', 0, -10, 20, 7]], labels: calf});
  add('gemelo-sentado', [{hip: [72, 134], t: 2, k: [111, 134], f: [112, 171], ft: -18, h: [106, 124]}, {k: [109, 125], f: [112, 161], ft: 42}],
    {props: [['box', 54, 140, 36, 8], ['post', 70, 148, 70, 180], ['box', 118, 170, 28, 10], ['pad', 'knee', -1, -10, 20, 8]], labels: calf});
  add('gemelo-prensa', [{hip: [78, 150], t: -50, nk: 10, f: [130.5, 97.5], ft: -168, h: [78, 152]}, {ft: -104}],
    {props: [...sled, ['plat', 'toe', 36]], labels: ['Deja que la punta vuelva · toma aire', 'Empuja con las puntas · suelta el aire']});
  add('gemelo-corporal', [{hip: [104, 98], t: 0, f: [104, 174], ft: -18, h: [147, 66]}, {hip: [108, 86], f: [108, 162], ft: 40, h: [149, 58]}],
    {props: [['post', 153, 20, 153, 180], ['box', 111, 171, 32, 9]], labels: calf});
})();

const hasAnim = id => Object.prototype.hasOwnProperty.call(ANIMS, id);

/* ---------- dibujo ---------- */
const r1 = v => Math.round(v * 10) / 10;
const pt = p => r1(p[0]) + ' ' + r1(p[1]);
const stroke = (points, width, color, extra = '') => `<path d="M${points.map(pt).join('L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const dot = (p, r, fill, extra = '') => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${r}" fill="${fill}"${extra}/>`;
const block = (x, y, w, h, fill, rx = 3) => `<rect x="${r1(x)}" y="${r1(y)}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
/* franja de músculo a lo largo de un hueso; off>0 = cara delantera */
const along = (a, b, from, to, off, width, color) => {
  const u = vUnit(vSub(b, a)), n = [u[1], -u[0]];
  return stroke([vAdd(vLerp(a, b, from), n, off), vAdd(vLerp(a, b, to), n, off)], width, color);
};

function armSVG(sh, elbow, hand, color, tone) {
  let c, out = stroke([sh, elbow], 10, color) + stroke([elbow, hand], 8, color) + dot(hand, 4.3, color);
  if ((c = tone('biceps'))) out += along(sh, elbow, .2, .85, 2.3, 5.4, c);
  if ((c = tone('triceps'))) out += along(sh, elbow, .2, .85, -2.3, 5.4, c);
  if ((c = tone('antebrazos'))) out += along(elbow, hand, .06, .74, 0, 5, c);
  if ((c = tone('hombros'))) out += dot(sh, 6.4, c);
  return out;
}
function legSVG(hip, knee, ankle, toe, color, tone) {
  let c, out = stroke([hip, knee], 13.5, color) + stroke([knee, ankle], 10, color) + (toe ? stroke([ankle, toe], 6.5, color) : '');
  if ((c = tone('cuadriceps'))) out += along(hip, knee, .14, .88, 3.3, 6.4, c);
  if ((c = tone('femorales'))) out += along(hip, knee, .2, .88, -3.3, 6.4, c);
  if ((c = tone('gemelos'))) out += along(knee, ankle, .06, .56, -2.4, 6, c);
  return out;
}
function sideBody(s, mus, wrist) {
  const tone = m => mus[m] === 1 ? INK.m1 : mus[m] === 2 ? INK.m2 : null;
  const dim = m => mus[m] === 1 ? INK.far1 : mus[m] === 2 ? INK.far2 : null;
  const o = p => vAdd(p, [4, -2]);
  let c, out = armSVG(o(s.sh), o(s.elbow2), o(s.hand2), INK.far, dim) + legSVG(o(s.hip), o(s.knee2), o(s.ankle2), o(s.toe2), INK.far, dim);
  out += stroke([s.hip, s.mid, s.sh], 18, INK.torso);
  const band = (a, b, off, color) => stroke([s.spine(a, off), s.spine((a + b) / 2, off), s.spine(b, off)], 7.5, color);
  if ((c = tone('pecho'))) out += band(.58, .93, 4.8, c);
  if ((c = tone('abdomen'))) out += band(.1, .55, 4.8, c);
  if ((c = tone('espalda'))) out += band(.42, .84, -4.8, c);
  if ((c = tone('lumbar'))) out += band(.1, .42, -4.8, c);
  if ((c = tone('trapecio'))) out += band(.84, 1, -4, c);
  out += stroke([s.sh, vLerp(s.sh, s.head, .5)], 7, INK.near) + dot(s.head, BODY.head, INK.near);
  out += legSVG(s.hip, s.knee, s.ankle, s.toe, INK.near, tone);
  if ((c = tone('gluteos'))) out += dot(s.spine(.03, -4.5), 7.6, c);
  out += armSVG(s.sh, s.elbow, s.hand, INK.near, tone);
  if (wrist) out += stroke([s.hand, s.tip], 7, INK.near);
  return out;
}
function frontBody(s, mus, def) {
  const tone = m => mus[m] === 1 ? INK.m1 : mus[m] === 2 ? INK.m2 : null;
  const {cx, shY, hipY} = s, h = hipY - shY;
  const poly = (points, fill) => `<path d="M${points.map(pt).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="2.5" stroke-linejoin="round"/>`;
  const both = make => make(1) + make(-1);
  const legs = legSVG(s.hip, s.knee, s.ankle, null, INK.near, tone) + legSVG(s.hip2, s.knee2, s.ankle2, null, INK.near, tone) +
    stroke([s.ankle, vAdd(s.ankle, [6, 3])], 6.5, INK.near) + stroke([s.ankle2, vAdd(s.ankle2, [-6, 3])], 6.5, INK.near);
  let c, out = def.legsFront ? '' : legs;
  if (def.headBack) out += dot(s.head, BODY.head, INK.near);
  if (def.lying) out += stroke([[cx - 18, shY], [cx + 18, shY]], 23, INK.torso);
  else out += `<path d="M${cx - 17} ${r1(shY)}L${cx + 17} ${r1(shY)}L${cx + 11} ${r1(hipY)}L${cx - 11} ${r1(hipY)}Z" fill="${INK.torso}" stroke="${INK.torso}" stroke-width="10" stroke-linejoin="round"/>`;
  if (def.back && h > 24) out += stroke([[cx, shY + 2], [cx, hipY - 3]], 1.4, '#9a9488');
  if ((c = tone('pecho'))) out += both(k => `<ellipse cx="${cx + k * 8.5}" cy="${r1(shY + (def.lying ? 2 : 9))}" rx="8" ry="6.5" fill="${c}"/>`);
  if ((c = tone('espalda'))) out += both(k => poly([[cx + k * 16, shY + 5], [cx + k * 3, shY + h * .34], [cx + k * 4, shY + h * .72], [cx + k * 11, shY + h * .55]], c));
  if ((c = tone('abdomen'))) out += block(cx - 6, shY + h * .38, 12, r1(Math.max(6, h * .55)), c);
  if ((c = tone('lumbar'))) out += block(cx - 7, hipY - h * .3, 14, r1(Math.max(5, h * .24)), c);
  if ((c = tone('trapecio'))) out += both(k => poly([[cx + k * 3, shY - 7], [cx + k * 16, shY - 2], [cx + k * 3, shY + 8]], c));
  if ((c = tone('gluteos'))) out += both(k => dot([cx + k * 9, hipY - 1], 6.4, c));
  if (def.legsFront) out += legs;
  if (!def.headBack) {
    if (!def.lying) out += stroke([[cx, shY], [cx, s.head[1] + 6]], 7, INK.near);
    out += dot(s.head, BODY.head, INK.near, def.lying ? ' stroke="#151517" stroke-width="1.5"' : '');
  }
  out += armSVG(s.sh, s.elbow, s.hand, INK.near, tone) + armSVG(s.sh2, s.elbow2, s.hand2, INK.near, tone);
  return out;
}

/* Equipo: devuelve [detrás del cuerpo, delante del cuerpo]. */
function propSVG(prop, s, def) {
  const [kind, a, b, c, d, e] = prop;
  const at = q => typeof q === 'string' ? s[q] : q;
  const plate = (p, r) => dot(p, r, INK.plate, ` fill-opacity=".72" stroke="${INK.metal}" stroke-width="2.2"`) + dot(p, 2.8, '#f5f1e8');
  const side = def.view !== 'front';
  const bell = (p, dir) => {
    const p1 = vAdd(p, dir, -8), p2 = vAdd(p, dir, 8), n = [-dir[1], dir[0]];
    return stroke([p1, p2], 3, INK.metal) + [p1, p2].map(q => stroke([vAdd(q, n, -5), vAdd(q, n, 5)], 5, '#8a847a')).join('');
  };
  switch (kind) {
    case 'bench': return [stroke([[a, b], [c, d]], 9, INK.pad), ''];
    case 'post': return [stroke([[a, b], [c, d]], 4.5, INK.frame), ''];
    case 'rail': return [stroke([[a, b], [c, d]], 3.5, '#77716a'), ''];
    case 'box': return [block(a, b, c, d, INK.pad, 4), ''];
    case 'mat': return [block(a, b - 1, c, 4, '#3b3832', 2), ''];
    case 'padF': return ['', block(a, b, c, d, INK.pad, 4)];
    case 'pull': return [stroke([[36, a], [36, 180]], 4.5, INK.frame) + stroke([[164, a], [164, 180]], 4.5, INK.frame), stroke([[34, a], [166, a]], 4, INK.metal)];
    case 'peg': return ['', dot([a, b], 4.2, INK.metal)];
    case 'bar': return ['', plate(at(a), b)];
    case 'barF': {
      const y = s.hands[1], x1 = Math.min(s.hand2[0], s.hand[0]) - a, x2 = Math.max(s.hand2[0], s.hand[0]) + a;
      return ['', stroke([[x1, y], [x2, y]], 3.5, INK.metal) + [x1, x2].map(x => block(x - 3.5, y - 14, 7, 28, '#8a847a')).join('')];
    }
    case 'barW': return ['', stroke([[s.hand2[0] - a, s.hand2[1]], [s.hand[0] + a, s.hand[1]]], 3.5, INK.metal)];
    case 'db': {
      const hands = b === 'near' ? [s.hand] : [s.hand, s.hand2];
      const one = (p, elbow) => {
        if (a === 'grip') return dot(p, 3.6, INK.metal);
        if (a === 'end') return plate(p, side ? 7.5 : 6.5);
        if (a === 'flat') return bell(p, [1, 0]);
        if (a === 'up') return bell(p, [0, 1]);
        const u = vUnit(vSub(p, elbow));
        return bell(p, [-u[1], u[0]]);
      };
      if (!side) return ['', hands.map((p, i) => one(p, i ? s.elbow2 : s.elbow)).join('')];
      return [hands[1] ? one(vAdd(s.hand2, [4, -2]), vAdd(s.elbow2, [4, -2])) : '', one(s.hand, s.elbow)];
    }
    case 'cable': {
      const to = at(b), pulley = dot(a, 4.5, '#77716a') + dot(a, 1.6, '#151517');
      if (c !== 'rope') return [pulley + stroke([a, to], 1.5, INK.metal), ''];
      const u = vUnit(vSub(a, to)), knot = vAdd(to, u, 10), n = [-u[1], u[0]];
      return [pulley + stroke([a, knot], 1.5, INK.metal), stroke([vAdd(to, n, -4), knot, vAdd(to, n, 4)], 3, '#c9a36a')];
    }
    case 'lever': return [stroke([a, at(b)], 4, '#77716a') + dot(a, 3.5, INK.metal), ''];
    case 'landmine': {
      const u = vUnit(vSub(s.hand, a)), end = vAdd(s.hand, u, 13);
      return [dot(a, 4, INK.frame), stroke([a, end], 4, INK.metal) + plate(end, 12)];
    }
    case 'roller': {
      const u = vUnit(vSub(s.ankle, s.knee)), p = vAdd(s.ankle, [u[1], -u[0]], b);
      return ['', dot(p, 6, INK.plate, ` stroke="${INK.metal}" stroke-width="1.6"`)];
    }
    case 'pad': { const p = at(a); return ['', block(p[0] + b - d / 2, p[1] + c - e / 2, d, e, INK.pad, 3.5)]; }
    case 'backpad': {
      const n = s.normal(.5);
      return [stroke([vAdd(s.hip, n, -12), vAdd(s.sh, n, -12)], 8, INK.pad), ''];
    }
    case 'plat': {
      const push = [Math.SQRT1_2, -Math.SQRT1_2], along45 = [Math.SQRT1_2, Math.SQRT1_2], mid = vAdd(at(a), push, 7);
      return [stroke([vAdd(mid, along45, -b / 2), vAdd(mid, along45, b / 2)], 7, INK.pad) + plate(vAdd(mid, push, 14), 9), ''];
    }
    case 'forepad': return ['', stroke([s.elbow, s.hand], 11, INK.pad, ' opacity=".8"') + stroke([s.elbow2, s.hand2], 11, INK.pad, ' opacity=".8"')];
    case 'kb': {
      const u = vUnit(vSub(s.hand, s.elbow)), body = vAdd(s.hand, u, 11);
      return ['', stroke([s.hand, body], 5, INK.metal) + dot(body, 9, INK.plate, ` stroke="${INK.metal}" stroke-width="2"`)];
    }
    case 'wheel': return ['', dot(s.hand, 11, 'none', ` stroke="${INK.metal}" stroke-width="4"`) + dot(s.hand, 2.8, '#f5f1e8')];
    case 'disc': return ['', plate(vAdd(s.hands, [0, 3]), 11)];
    case 'diamond': {
      /* recuadro: las dos manos vistas desde arriba, formando un rombo */
      const hand = k => [[-2, -12], [-8, -15], [-14, -13], [-18, -8], [-2, 11]].map(tip => stroke([[k * -11, 3], [k * tip[0], tip[1]]], 3.6, INK.near)).join('') + dot([k * -11, 3], 5.5, INK.near);
      return ['<g transform="translate(150 66)"><circle r="24" fill="#101011" stroke="#38352f" stroke-width="2"/>' + hand(1) + hand(-1) + '</g>', ''];
    }
  }
  return ['', ''];
}

function mixPose(a, b, t) {
  const out = {};
  for (const k of Object.keys({...a, ...b})) {
    const x = a[k], y = b[k] ?? x;
    if (x === undefined) out[k] = y;
    else if (Array.isArray(x)) out[k] = x.map((v, i) => v + (y[i] - v) * t);
    else if (typeof x === 'number') out[k] = x + (y - x) * t;
    else out[k] = x;
  }
  return out;
}
/* q = 0 (posición inicial) … 1 (posición final) */
function skeletonAt(id, q) {
  const def = ANIMS[id], n = def.frames.length - 1;
  const i = Math.min(n - 1, Math.floor(q * n)), pose = mixPose(def.frames[i], def.frames[i + 1], q * n - i);
  return {pose, s: def.view === 'front' ? frontSkeleton(pose) : sideSkeleton(pose, def)};
}
const musclesOf = id => {
  const ex = getEx(id), out = {[ex.m]: 1};
  for (const m of ex.sec || []) out[m] ||= 2;
  return out;
};
function figureSVG(id, q) {
  const def = ANIMS[id], {pose, s} = skeletonAt(id, q), mus = musclesOf(id);
  const props = (def.props || []).map(p => propSVG(p, s, def));
  const body = def.view === 'front' ? frontBody(s, mus, def) : sideBody(s, mus, pose.wr !== undefined);
  const scene = `<path d="M-200 182H400" stroke="#2b2a27" stroke-width="2" fill="none"/>${props.map(p => p[0]).join('')}${body}${props.map(p => p[1]).join('')}`;
  return def.zoom ? scene + zoomSVG(def.zoom, scene) : scene;
}
/* detalle ampliado para movimientos pequeños */
function zoomSVG({at: [x, y], half, place: [px, py, size]}, scene) {
  return `<path d="M${x + half * .7} ${y - half * .7}L${px + 8} ${py + size - 8}" stroke="${INK.metal}" stroke-width="1" stroke-dasharray="3 3" fill="none"/>
    <circle cx="${x}" cy="${y}" r="${half}" fill="none" stroke="${INK.metal}" stroke-width="1" stroke-dasharray="3 3"/>
    <rect x="${px}" y="${py}" width="${size}" height="${size}" rx="10" fill="#101011"/>
    <svg x="${px}" y="${py}" width="${size}" height="${size}" viewBox="${x - half} ${y - half} ${half * 2} ${half * 2}">${scene}</svg>
    <rect x="${px}" y="${py}" width="${size}" height="${size}" rx="10" fill="none" stroke="${INK.metal}" stroke-width="1.4"/>`;
}

/* encuadre que contiene todo el movimiento */
const boxes = new Map();
function viewBoxFor(id, ratio) {
  const def = ANIMS[id];
  if (!boxes.has(id)) {
    {
      let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = 184;
      const put = (p, r = 6) => { x1 = Math.min(x1, p[0] - r); x2 = Math.max(x2, p[0] + r); y1 = Math.min(y1, p[1] - r); y2 = Math.max(y2, p[1] + r); };
      if (def.zoom) { const [px, py, size] = def.zoom.place; put([px, py]); put([px + size, py + size]); }
      for (const q of [0, .25, .5, .75, 1]) {
        const {s} = skeletonAt(id, q);
        put(s.head, 11);
        for (const k of ['hand', 'hand2', 'elbow', 'elbow2', 'knee', 'knee2', 'ankle', 'ankle2', 'sh', 'hip']) put(s[k], 9);
        for (const [kind, a, b, c, d] of def.props || []) {
          const at = v => typeof v === 'string' ? s[v] : v;
          if (kind === 'bar') put(at(a), b + 2);
          if (kind === 'post' || kind === 'rail' || kind === 'bench') { put([a, b]); put([c, d]); }
          if (kind === 'box') { put([a, b]); put([a + c, b + d]); }
          if (kind === 'cable') put(a);
          if (kind === 'barF') { put([Math.min(s.hand[0], s.hand2[0]) - a, s.hands[1]], 16); put([Math.max(s.hand[0], s.hand2[0]) + a, s.hands[1]], 16); }
          if (kind === 'db' || kind === 'wheel' || kind === 'kb' || kind === 'disc') { put(s.hand, 20); put(s.hand2, 14); }
          if (kind === 'plat') put(at(a), 36);
          if (kind === 'landmine') { put(a); put(s.hand, 28); }
          if (kind === 'pull') { put([32, a]); put([168, 180]); }
          if (kind === 'diamond') put([150, 66], 26);
        }
      }
      boxes.set(id, [x1, y1, x2 - x1, y2 - y1]);
    }
  }
  let [x, y, w, h] = boxes.get(id);
  if (w / h < ratio) { x -= (h * ratio - w) / 2; w = h * ratio; }
  else { y -= (w / ratio - h) * .5; h = w / ratio; }
  const air = ratio === 1 ? .08 : .03; // la esquina redonda no debe cortar cabezas ni pies
  x -= w * air; y -= h * air; w *= 1 + 2 * air; h *= 1 + 2 * air;
  return [x, y, w, h].map(r1).join(' ');
}

/* ---------- reproductor ---------- */
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PLAYER = {on: false, t: 0, last: 0, drawn: 0, speed: 1, paused: !!calm};
const ease = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
/* devuelve [posición 0..1, tramo 0 = ida / 1 = vuelta] */
function phaseAt(def, ms) {
  const move = def.dur || 1200, hold = def.hold ?? 400, t = ms % (2 * (move + hold));
  if (t < move) return [ease(t / move), 0];
  if (t < move + hold) return [1, 0];
  if (t < 2 * move + hold) return [1 - ease((t - move - hold) / move), 1];
  return [0, 1];
}
function animTick(now) {
  const live = document.querySelectorAll('svg[data-anim]');
  if (!live.length) { PLAYER.on = false; PLAYER.last = 0; return; }
  const dt = PLAYER.last ? Math.min(100, now - PLAYER.last) : 0;
  PLAYER.last = now;
  if (!PLAYER.paused) PLAYER.t += dt * PLAYER.speed;
  if (now - PLAYER.drawn >= 33) {
    PLAYER.drawn = now;
    for (const el of live) {
      const id = el.dataset.anim, big = !el.closest('.thumb');
      if (!hasAnim(id) || el.closest('[hidden]') || (!big && (calm || sheets.length))) continue;
      if (!big && now - (el.drawnAt || 0) < 80 && !el.closest('.s-hero')) continue; // la miniatura no necesita tanta fluidez
      el.drawnAt = now;
      const [q, leg] = phaseAt(ANIMS[id], big ? PLAYER.t : now);
      const key = Math.round(q * 200);
      if (el.dataset.q === String(key)) continue;
      el.dataset.q = key;
      el.innerHTML = figureSVG(id, q);
      const cap = big && el.parentNode.querySelector('[data-cap]');
      if (cap && cap.textContent !== ANIMS[id].labels[leg]) cap.textContent = ANIMS[id].labels[leg];
    }
  }
  requestAnimationFrame(animTick);
}
const startAnims = () => {
  if (PLAYER.on || !document.querySelector('svg[data-anim]')) return;
  PLAYER.on = true;
  requestAnimationFrame(animTick);
};
new MutationObserver(startAnims).observe(document.body, {childList: true, subtree: true});

/* grande, con controles */
function playerHTML(id) {
  PLAYER.t = 0; PLAYER.speed = 1; PLAYER.paused = !!calm;
  const def = ANIMS[id];
  return `<figure class="demo-anim"><svg data-anim="${esc(id)}" viewBox="${viewBoxFor(id, 4 / 3)}" role="img" aria-label="Animación: cómo hacer ${esc(getEx(id).name)}">${figureSVG(id, 0)}</svg>
    <figcaption><span data-cap>${def.labels[0]}</span><span class="demo-tools">
      <button type="button" data-act="anim-slow" aria-pressed="false">Lento</button>
      <button type="button" data-act="anim-toggle" aria-label="${calm ? 'Reproducir' : 'Pausar'}">${icon(calm ? 'play' : 'pause', 16)}</button></span></figcaption></figure>`;
}
ACT['anim-toggle'] = el => {
  PLAYER.paused = !PLAYER.paused;
  el.innerHTML = icon(PLAYER.paused ? 'play' : 'pause', 16);
  el.setAttribute('aria-label', PLAYER.paused ? 'Reproducir' : 'Pausar');
};
ACT['anim-slow'] = el => {
  PLAYER.speed = PLAYER.speed === 1 ? .4 : 1;
  el.setAttribute('aria-pressed', PLAYER.speed !== 1);
};

/* miniatura; con live=true también se mueve */
const thumbs = new Map();
function thumbHTML(id, live = false) {
  if (!hasAnim(id)) return `<span class="thumb none">${icon('dumbbell', 20)}</span>`;
  if (!thumbs.has(id)) thumbs.set(id, [viewBoxFor(id, 1), figureSVG(id, ANIMS[id].thumb ?? 1)]);
  const [box, svg] = thumbs.get(id);
  return `<span class="thumb"><svg viewBox="${box}" aria-hidden="true"${live ? ` data-anim="${esc(id)}"` : ''}>${svg}</svg></span>`;
}
/* miniatura que abre la ficha del ejercicio */
const demoButton = (id, live = false) => `<button type="button" class="ex-demo" data-act="exercise" data-id="${esc(id)}" aria-label="Ver cómo se hace ${esc(getEx(id).name)}">${thumbHTML(id, live)}${hasAnim(id) ? `<i>${icon('play', 9)}</i>` : ''}</button>`;
