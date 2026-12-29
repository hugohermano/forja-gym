'use strict';
/* Forja: datos base (músculos, rangos, ejercicios). */

const MUSCLES = {
  pecho:      {name: 'Pecho',       group: 'upper', region: 'pecho'},
  hombros:    {name: 'Hombros',     group: 'upper', region: 'hombros'},
  biceps:     {name: 'Bíceps',      group: 'upper', region: 'brazos'},
  triceps:    {name: 'Tríceps',     group: 'upper', region: 'brazos'},
  antebrazos: {name: 'Antebrazos',  group: 'upper', region: 'brazos'},
  trapecio:   {name: 'Trapecio',    group: 'upper', region: 'espalda'},
  espalda:    {name: 'Dorsales',    group: 'upper', region: 'espalda'},
  lumbar:     {name: 'Lumbar',      group: 'core',  region: 'core'},
  abdomen:    {name: 'Abdomen',     group: 'core',  region: 'core'},
  gluteos:    {name: 'Glúteos',     group: 'lower', region: 'piernas'},
  cuadriceps: {name: 'Cuádriceps',  group: 'lower', region: 'piernas'},
  femorales:  {name: 'Femorales',   group: 'lower', region: 'piernas'},
  gemelos:    {name: 'Gemelos',     group: 'lower', region: 'piernas'}
};

const RANKS = [
  {name: 'Hierro',    color: '#98969c', dark: '#4a4950'},
  {name: 'Bronce',    color: '#c28761', dark: '#6e4329'},
  {name: 'Plata',     color: '#d5dae0', dark: '#6c7682'},
  {name: 'Oro',       color: '#e3bc62', dark: '#8a671c'},
  {name: 'Rubí',      color: '#d65a72', dark: '#76182f'},
  {name: 'Esmeralda', color: '#48b88a', dark: '#13583e'},
  {name: 'Diamante',  color: '#84c2e4', dark: '#235f86'},
  {name: 'Campeón',   color: '#a78ddd', dark: '#47307f'},
  {name: 'Titán',     color: '#f39a4c', dark: '#b8370f'}
];
/* Fracción del nivel máximo donde empieza cada rango (ejercicios con peso). */
const RANK_FRACTIONS = [0, .25, .35, .45, .55, .65, .75, .87, 1];
/* Porcentaje estimado de personas que quedan por debajo de cada rango. */

const EQUIPMENT = {barra: 'Barra', mancuernas: 'Mancuernas', maquina: 'Máquina', polea: 'Polea', cuerpo: 'Peso corporal', kettlebell: 'Kettlebell'};

/* [id, nombre, músculo principal, secundarios, equipo, tipo, estándar, técnica]
   tipo w: estándar = 1RM/peso corporal del rango Titán (hombre).
   tipo bw: repeticiones donde empieza cada rango. tipo t: segundos. */
const EXERCISE_ROWS = [
  ['press-banca','Press de banca','pecho','triceps hombros','barra','w',2,'Escápulas atrás y pies firmes. Baja la barra al centro del pecho.'],
  ['press-inclinado','Press inclinado con barra','pecho','hombros triceps','barra','w',1.75,'Banco a 30°. Lleva la barra a la parte alta del pecho.'],
  ['press-inc-multipower','Press inclinado en multipower','pecho','hombros triceps','maquina','w',1.8,'Banco a 30° y la barra a la parte alta del pecho.'],
  ['press-declinado','Press declinado','pecho','triceps','barra','w',2.1,'Sujeta bien las piernas y controla la bajada.'],
  ['press-banca-manc','Press de banca con mancuernas','pecho','triceps hombros','mancuernas','w',.85,'Baja hasta sentir estirar el pecho, sin rebotar.'],
  ['press-inc-manc','Press inclinado con mancuernas','pecho','hombros triceps','mancuernas','w',.75,'Junta las mancuernas arriba sin chocarlas.'],
  ['press-dec-manc','Press declinado con mancuernas','pecho','triceps','mancuernas','w',.85,'Sujeta bien las piernas y baja a los lados del pecho.'],
  ['aperturas-manc','Aperturas con mancuernas','pecho','hombros','mancuernas','w',.45,'Codos un poco flexionados, como abrazando un árbol.'],
  ['cruces-polea','Cruces en polea','pecho','hombros','polea','w',.6,'Aprieta el pecho un segundo al juntar las manos.'],
  ['cruces-polea-baja','Cruces en polea baja','pecho','hombros','polea','w',.5,'Sube las manos hasta el pecho y junta sin encoger los hombros.'],
  ['pec-deck','Contractora (pec deck)','pecho','','maquina','w',1.4,'Espalda apoyada y movimiento lento.'],
  ['press-maquina','Press de pecho en máquina','pecho','triceps hombros','maquina','w',2,'Ajusta el asiento para empujar a la altura del pecho.'],
  ['flexiones','Flexiones','pecho','triceps hombros','cuerpo','bw',[0,8,15,22,30,40,50,65,80],'Cuerpo recto como tabla y codos a 45°.'],
  ['flexiones-declinadas','Flexiones declinadas','pecho','hombros triceps','cuerpo','bw',[0,5,10,16,23,31,40,52,65],'Pies elevados y abdomen firme.'],
  ['fondos','Fondos en paralelas','pecho','triceps hombros','cuerpo','bw',[0,3,7,12,17,23,30,38,48],'Inclínate un poco al frente para cargar el pecho.'],

  ['dominadas','Dominadas','espalda','biceps antebrazos','cuerpo','bw',[0,2,5,8,11,14,18,23,30],'Empieza con brazos estirados y lleva el pecho a la barra.'],
  ['dominadas-supinas','Dominadas supinas','espalda','biceps','cuerpo','bw',[0,2,5,8,12,15,19,25,32],'Agarre hacia ti, a la anchura de los hombros.'],
  ['remo-invertido','Remo invertido','espalda','biceps trapecio','cuerpo','bw',[0,5,10,15,20,25,30,38,45],'Lleva el pecho a la barra con el cuerpo recto.'],
  ['jalon','Jalón al pecho','espalda','biceps','polea','w',1.5,'Baja los codos hacia las costillas, sin balancearte.'],
  ['jalon-cerrado','Jalón con agarre cerrado','espalda','biceps','polea','w',1.5,'Pecho alto y codos pegados.'],
  ['jalon-neutro','Jalón con agarre neutro','espalda','biceps','polea','w',1.5,'Palmas enfrentadas; baja los codos pegados al cuerpo.'],
  ['jalon-mano','Jalón a una mano','espalda','biceps','polea','w',.8,'Lleva el codo hacia la cadera sin girar el torso.'],
  ['pullover-polea','Pullover en polea','espalda','triceps','polea','w',.9,'Brazos casi rectos; tira con la espalda.'],
  ['remo-barra','Remo con barra','espalda','biceps trapecio lumbar','barra','w',1.75,'Torso inclinado y espalda neutra. Barra al ombligo.'],
  ['remo-t','Remo en T','espalda','biceps trapecio','barra','w',1.6,'No redondees la zona baja de la espalda.'],
  ['remo-manc','Remo con mancuerna','espalda','biceps','mancuernas','w',.85,'Apoya una mano y lleva el codo hacia la cadera.'],
  ['remo-inclinado-manc','Remo con mancuernas en banco inclinado','espalda','biceps trapecio','mancuernas','w',.7,'Pecho apoyado en el banco y tira con los codos.'],
  ['remo-polea','Remo sentado en polea','espalda','biceps trapecio','polea','w',1.6,'Junta las escápulas al final del tirón.'],
  ['remo-polea-mano','Remo en polea a una mano','espalda','biceps','polea','w',.85,'Estira bien delante y lleva el codo atrás sin girarte.'],
  ['remo-maquina','Remo en máquina','espalda','biceps','maquina','w',1.9,'Pecho apoyado y tira con los codos.'],

  ['peso-muerto','Peso muerto','lumbar','gluteos femorales espalda trapecio','barra','w',3,'Barra pegada al cuerpo y espalda neutra.'],
  ['hiperextensiones','Hiperextensiones','lumbar','gluteos femorales','cuerpo','bw',[0,8,14,20,26,33,40,50,65],'Sube hasta alinear el cuerpo, sin arquear de más.'],
  ['buenos-dias','Buenos días','lumbar','femorales gluteos','barra','w',1.5,'Lleva la cadera atrás con las rodillas suaves.'],

  ['press-militar','Press militar','hombros','triceps trapecio','barra','w',1.35,'Aprieta glúteos y sube la barra en línea recta.'],
  ['press-militar-multipower','Press militar en multipower','hombros','triceps','maquina','w',1.4,'Espalda apoyada; baja la barra hasta la barbilla.'],
  ['press-hombro-manc','Press de hombros con mancuernas','hombros','triceps','mancuernas','w',.55,'Codos ligeramente al frente.'],
  ['press-arnold','Press Arnold','hombros','triceps','mancuernas','w',.5,'Gira las muñecas mientras subes.'],
  ['press-hombro-maq','Press de hombros en máquina','hombros','triceps','maquina','w',1.6,'No bloquees los codos con violencia.'],
  ['elevaciones-lat','Elevaciones laterales','hombros','','mancuernas','w',.35,'Sube hasta la altura de los hombros, sin impulso.'],
  ['elev-lat-polea','Elevación lateral en polea','hombros','','polea','w',.35,'Cable por detrás y codo suave.'],
  ['elev-lat-maquina','Elevación lateral en máquina','hombros','','maquina','w',.9,'Empuja con los codos, no con las manos.'],
  ['elev-lat-inclinado','Elevaciones laterales en banco inclinado','hombros','trapecio','mancuernas','w',.3,'Pecho apoyado en el banco para no balancearte.'],
  ['elevaciones-front','Elevaciones frontales','hombros','','mancuernas','w',.35,'Alterna brazos sin balancear el torso.'],
  ['pajaro','Pájaros (deltoide posterior)','hombros','trapecio espalda','mancuernas','w',.35,'Torso inclinado y abre con los codos.'],
  ['pec-deck-inverso','Contractora inversa','hombros','trapecio espalda','maquina','w',1.1,'Pecho apoyado; abre los brazos sin encoger los hombros.'],
  ['face-pull','Face pull','hombros','trapecio','polea','w',.8,'Lleva la cuerda a la frente abriendo los codos.'],
  ['pike-pushup','Flexiones en pica','hombros','triceps','cuerpo','bw',[0,3,7,11,15,20,26,33,42],'Cadera alta y cabeza hacia el suelo.'],

  ['encog-barra','Encogimientos con barra','trapecio','antebrazos','barra','w',2.5,'Sube los hombros hacia las orejas, sin rotarlos.'],
  ['encog-manc','Encogimientos con mancuernas','trapecio','antebrazos','mancuernas','w',1,'Pausa un segundo arriba.'],
  ['remo-menton','Remo al mentón','trapecio','hombros','barra','w',1.2,'Codos más altos que las manos.'],
  ['cargada','Cargada de potencia','trapecio','cuadriceps gluteos femorales','barra','w',1.7,'Explota con la cadera y recibe en los hombros.'],

  ['curl-barra','Curl con barra','biceps','antebrazos','barra','w',.95,'Codos quietos junto al cuerpo.'],
  ['curl-manc','Curl con mancuernas','biceps','antebrazos','mancuernas','w',.45,'Gira la palma hacia arriba al subir.'],
  ['curl-martillo','Curl martillo','biceps','antebrazos','mancuernas','w',.5,'Palmas enfrentadas todo el recorrido.'],
  ['curl-inclinado','Curl inclinado','biceps','','mancuernas','w',.4,'Deja los brazos colgando atrás del torso.'],
  ['curl-predicador','Curl predicador','biceps','','barra','w',.8,'No despegues los brazos del apoyo.'],
  ['curl-predicador-maq','Curl predicador en máquina','biceps','','maquina','w',.9,'Brazos pegados al apoyo y baja hasta casi estirar.'],
  ['curl-polea','Curl en polea','biceps','antebrazos','polea','w',.9,'Tensión constante, sin soltar abajo.'],
  ['curl-bayesiano','Curl bayesiano en polea','biceps','','polea','w',.4,'De espaldas a la polea, con el codo por detrás del cuerpo.'],
  ['curl-arana','Curl araña','biceps','','mancuernas','w',.35,'Pecho apoyado en el banco y brazos colgando.'],
  ['curl-concentrado','Curl concentrado','biceps','','mancuernas','w',.4,'Codo apoyado en el muslo.'],

  ['press-cerrado','Press de banca agarre cerrado','triceps','pecho hombros','barra','w',1.7,'Manos a la anchura de hombros y codos pegados.'],
  ['press-frances','Press francés','triceps','','barra','w',.9,'Solo se mueven los antebrazos.'],
  ['press-frances-manc','Press francés con mancuernas','triceps','','mancuernas','w',.4,'Codos quietos; baja las mancuernas junto a la cabeza.'],
  ['extension-polea','Extensión de tríceps en polea','triceps','','polea','w',1.1,'Codos fijos y extiende por completo.'],
  ['extension-cuerda','Extensión con cuerda','triceps','','polea','w',.9,'Separa la cuerda al final.'],
  ['extension-polea-mano','Extensión de tríceps a una mano','triceps','','polea','w',.5,'Codo pegado al costado y estira del todo.'],
  ['extension-overhead-polea','Extensión sobre la cabeza en polea','triceps','','polea','w',.8,'De espaldas a la polea; mueve solo los antebrazos.'],
  ['extension-overhead','Extensión sobre la cabeza','triceps','','mancuernas','w',.6,'Codos apuntando al techo.'],
  ['patada-triceps','Patada de tríceps','triceps','','mancuernas','w',.3,'Brazo paralelo al suelo.'],
  ['fondos-banco','Fondos en banco','triceps','pecho hombros','cuerpo','bw',[0,6,12,18,25,33,42,52,65],'Espalda cerca del banco.'],
  ['fondos-maquina','Fondos en máquina','triceps','pecho hombros','maquina','w',2.2,'Espalda apoyada y empuja hacia abajo hasta estirar.'],
  ['flexiones-diamante','Flexiones diamante','triceps','pecho','cuerpo','bw',[0,3,8,13,19,26,34,44,56],'Manos juntas bajo el pecho.'],

  ['curl-muneca','Curl de muñeca','antebrazos','','barra','w',.9,'Apoya los antebrazos y mueve solo la muñeca.'],
  ['curl-inverso','Curl inverso','antebrazos','biceps','barra','w',.6,'Palmas hacia abajo y muñecas rectas.'],
  ['colgado','Colgado en barra','antebrazos','espalda','cuerpo','t',[0,15,30,45,60,80,105,135,180],'Agarre completo y hombros activos.'],

  ['plancha','Plancha','abdomen','lumbar','cuerpo','t',[0,20,40,60,90,120,180,240,330],'Glúteos apretados; no dejes caer la cadera.'],
  ['plancha-lateral','Plancha lateral','abdomen','','cuerpo','t',[0,15,30,45,60,80,100,130,180],'Cuerpo en línea, sobre el antebrazo.'],
  ['crunch','Crunch','abdomen','','cuerpo','bw',[0,10,20,30,40,55,70,90,120],'Sube con el abdomen, no tires del cuello.'],
  ['crunch-polea','Crunch en polea','abdomen','','polea','w',1.2,'Acerca las costillas a la cadera.'],
  ['elev-piernas','Elevación de piernas colgado','abdomen','antebrazos','cuerpo','bw',[0,3,6,10,14,18,23,30,40],'Sin balanceo; sube con control.'],
  ['elev-piernas-tumbado','Elevación de piernas tumbado','abdomen','','cuerpo','bw',[0,6,12,18,25,33,42,55,70],'Zona lumbar pegada al suelo todo el tiempo.'],
  ['rueda','Rueda abdominal','abdomen','lumbar','cuerpo','bw',[0,2,5,8,12,17,22,30,40],'Avanza solo hasta donde no arquees la espalda.'],
  ['russian-twist','Giro ruso','abdomen','','cuerpo','bw',[0,10,20,30,40,55,70,90,120],'Gira el torso completo, no solo los brazos.'],
  ['escaladores','Escaladores','abdomen','hombros','cuerpo','bw',[0,15,30,45,60,80,100,130,170],'Cadera baja y ritmo constante.'],
  ['abdominal-maq','Abdominales en máquina','abdomen','','maquina','w',1.5,'Redondea la espalda al bajar.'],

  ['sentadilla','Sentadilla con barra','cuadriceps','gluteos lumbar femorales','barra','w',2.75,'Rodillas siguen a los pies; baja al menos a paralelo.'],
  ['sentadilla-frontal','Sentadilla frontal','cuadriceps','gluteos abdomen','barra','w',2.2,'Codos altos y torso erguido.'],
  ['multipower','Sentadilla en multipower','cuadriceps','gluteos','maquina','w',2.6,'Pies un poco adelantados.'],
  ['hack','Sentadilla hack','cuadriceps','gluteos','maquina','w',3.2,'Espalda pegada al respaldo.'],
  ['prensa','Prensa de piernas','cuadriceps','gluteos femorales','maquina','w',4.5,'No despegues la cadera del asiento.'],
  ['extension-cuad','Extensión de cuádriceps','cuadriceps','','maquina','w',1.8,'Extiende y aprieta un segundo arriba.'],
  ['aduccion','Aducción en máquina','cuadriceps','','maquina','w',2.2,'Cierra las piernas con control y pausa un segundo.'],
  ['goblet','Sentadilla goblet','cuadriceps','gluteos','mancuernas','w',1.1,'Mancuerna pegada al pecho.'],
  ['bulgara','Sentadilla búlgara','cuadriceps','gluteos femorales','mancuernas','w',.7,'Pie trasero en banco; baja en vertical.'],
  ['zancadas','Zancadas','cuadriceps','gluteos femorales','mancuernas','w',.8,'Paso largo y rodilla trasera cerca del suelo.'],
  ['zancada-inversa','Zancada inversa','cuadriceps','gluteos femorales','mancuernas','w',.8,'Paso atrás y el peso en la pierna de delante.'],
  ['subida-cajon','Subidas al cajón','cuadriceps','gluteos','mancuernas','w',.7,'Empuja con la pierna de arriba.'],
  ['sentadilla-corporal','Sentadillas sin peso','cuadriceps','gluteos','cuerpo','bw',[0,15,25,35,50,65,80,100,130],'Talones en el suelo y pecho arriba.'],
  ['pistol','Sentadilla a una pierna','cuadriceps','gluteos','cuerpo','bw',[0,1,3,5,8,11,15,20,28],'Usa un apoyo si lo necesitas al empezar.'],
  ['thruster','Thruster','cuadriceps','hombros gluteos triceps','barra','w',1.3,'Une la sentadilla con el press en un solo impulso.'],

  ['rdl','Peso muerto rumano','femorales','gluteos lumbar','barra','w',2.5,'Cadera atrás hasta sentir estirar la parte posterior.'],
  ['rdl-manc','Peso muerto rumano con mancuernas','femorales','gluteos lumbar','mancuernas','w',.9,'Mancuernas rozando las piernas.'],
  ['rdl-una-pierna','Peso muerto a una pierna','femorales','gluteos lumbar','mancuernas','w',.5,'Cadera recta y la pierna libre alineada con el torso.'],
  ['curl-femoral','Curl femoral tumbado','femorales','gemelos','maquina','w',1.1,'Cadera pegada al banco.'],
  ['curl-femoral-sentado','Curl femoral sentado','femorales','gemelos','maquina','w',1.2,'Controla el regreso.'],
  ['curl-femoral-pie','Curl femoral de pie','femorales','gemelos','maquina','w',.55,'Una pierna cada vez, sin adelantar la rodilla.'],
  ['curl-nordico','Curl nórdico','femorales','gluteos','cuerpo','bw',[0,1,2,4,6,8,11,15,20],'Baja lo más lento que puedas.'],

  ['hip-thrust','Hip thrust','gluteos','femorales','barra','w',3,'Barbilla al pecho y aprieta arriba.'],
  ['hip-thrust-maq','Hip thrust en máquina','gluteos','femorales','maquina','w',3.2,'Aprieta un segundo arriba sin arquear la espalda.'],
  ['peso-muerto-sumo','Peso muerto sumo','gluteos','cuadriceps lumbar femorales','barra','w',3,'Pies abiertos y rodillas hacia fuera.'],
  ['puente-gluteos','Puente de glúteos','gluteos','femorales','cuerpo','bw',[0,10,20,28,36,45,55,70,90],'Empuja con los talones.'],
  ['patada-gluteo','Patada de glúteo en polea','gluteos','femorales','polea','w',.8,'Sin arquear la espalda.'],
  ['abduccion','Abducción en máquina','gluteos','','maquina','w',1.8,'Abre con control y pausa.'],
  ['kb-swing','Swing con kettlebell','gluteos','femorales lumbar hombros','kettlebell','w',1,'El impulso sale de la cadera, no de los brazos.'],

  ['gemelo-pie','Elevación de talones de pie','gemelos','','maquina','w',2.5,'Recorrido completo y pausa arriba.'],
  ['gemelo-sentado','Elevación de talones sentado','gemelos','','maquina','w',1.8,'Estira bien abajo.'],
  ['gemelo-prensa','Gemelos en prensa','gemelos','','maquina','w',4,'No bloquees las rodillas.'],
  ['gemelo-corporal','Elevación de talones sin peso','gemelos','','cuerpo','bw',[0,15,25,35,50,65,80,100,140],'Sube al máximo sobre la punta.']
];

const EXERCISES = new Map(EXERCISE_ROWS.map(([id, name, m, sec, eq, type, std, tip]) =>
  [id, {id, name, m, sec: sec ? sec.split(' ') : [], eq, type, std, tip}]));

/* Rutinas de los datos de ejemplo: [id, series, reps mín, reps máx, descanso en s] */
const DEMO_ROUTINES = [
  ['Empuje', [['press-banca',4,6,10,150],['press-inc-manc',3,8,12,120],['press-militar',3,6,10,120],['elevaciones-lat',3,12,15,60],['extension-polea',3,10,15,75]]],
  ['Tirón', [['dominadas',3,6,10,150],['remo-barra',4,8,10,120],['jalon',3,10,12,90],['face-pull',3,12,15,60],['curl-barra',3,8,12,90],['curl-martillo',3,10,12,60]]],
  ['Pierna', [['sentadilla',4,6,10,180],['rdl',3,8,10,150],['prensa',3,10,12,120],['curl-femoral',3,10,12,90],['gemelo-pie',4,12,15,60],['crunch-polea',3,12,15,60]]]
];

/* Nombres de Strong y Hevy (en inglés) para importar historial. */
const IMPORT_ALIASES = {
  'incline bench press smith machine':'press-inc-multipower','low cable fly crossovers':'cruces-polea-baja','single arm lat pulldown':'jalon-mano',
  'chest supported incline row dumbbell':'remo-inclinado-manc','single arm cable row':'remo-polea-mano','overhead press smith machine':'press-militar-multipower',
  'lateral raise machine':'elev-lat-maquina','behind the back curl cable':'curl-bayesiano','spider curl dumbbell':'curl-arana',
  'single arm triceps pushdown cable':'extension-polea-mano','overhead triceps extension cable':'extension-overhead-polea','triceps extension cable':'extension-overhead-polea',
  'lying leg raise':'elev-piernas-tumbado','reverse lunge dumbbell':'zancada-inversa','single leg romanian deadlift dumbbell':'rdl-una-pierna',
  'standing leg curls':'curl-femoral-pie','hip thrust machine':'hip-thrust-maq',
  'bench press barbell':'press-banca','incline bench press barbell':'press-inclinado','decline bench press barbell':'press-declinado',
  'bench press dumbbell':'press-banca-manc','incline bench press dumbbell':'press-inc-manc','chest fly dumbbell':'aperturas-manc','chest fly':'aperturas-manc',
  'cable crossover':'cruces-polea','cable fly crossovers':'cruces-polea','pec deck machine':'pec-deck','butterfly pec deck':'pec-deck','chest fly machine':'pec-deck',
  'chest press machine':'press-maquina','push up':'flexiones','chest dip':'fondos','triceps dip':'fondos','dip':'fondos',
  'pull up':'dominadas','chin up':'dominadas-supinas','inverted row':'remo-invertido','lat pulldown cable':'jalon','lat pulldown':'jalon',
  'bent over row barbell':'remo-barra','pendlay row barbell':'remo-barra','t bar row':'remo-t','dumbbell row':'remo-manc','bent over one arm row dumbbell':'remo-manc',
  'seated row cable':'remo-polea','seated cable row':'remo-polea','seated row machine':'remo-maquina',
  'deadlift barbell':'peso-muerto','deadlift':'peso-muerto','sumo deadlift barbell':'peso-muerto-sumo','sumo deadlift':'peso-muerto-sumo',
  'back extension':'hiperextensiones','hyperextension':'hiperextensiones','good morning barbell':'buenos-dias',
  'overhead press barbell':'press-militar','strict military press barbell':'press-militar','shoulder press dumbbell':'press-hombro-manc','overhead press dumbbell':'press-hombro-manc',
  'arnold press dumbbell':'press-arnold','shoulder press machine':'press-hombro-maq','lateral raise dumbbell':'elevaciones-lat','lateral raise cable':'elev-lat-polea',
  'front raise dumbbell':'elevaciones-front','reverse fly dumbbell':'pajaro','rear delt reverse fly dumbbell':'pajaro','face pull cable':'face-pull','face pull':'face-pull',
  'shrug barbell':'encog-barra','shrug dumbbell':'encog-manc','upright row barbell':'remo-menton','power clean':'cargada',
  'bicep curl barbell':'curl-barra','bicep curl dumbbell':'curl-manc','hammer curl dumbbell':'curl-martillo','incline curl dumbbell':'curl-inclinado',
  'preacher curl barbell':'curl-predicador','bicep curl cable':'curl-polea','cable curl':'curl-polea','concentration curl dumbbell':'curl-concentrado',
  'bench press close grip barbell':'press-cerrado','close grip bench press':'press-cerrado','skullcrusher barbell':'press-frances',
  'triceps pushdown cable straight bar':'extension-polea','triceps pushdown':'extension-polea','triceps rope pushdown':'extension-cuerda',
  'triceps extension dumbbell':'extension-overhead','triceps kickback dumbbell':'patada-triceps','bench dip':'fondos-banco',
  'plank':'plancha','side plank':'plancha-lateral','crunch':'crunch','cable crunch':'crunch-polea','hanging leg raise':'elev-piernas','ab wheel':'rueda','russian twist':'russian-twist',
  'squat barbell':'sentadilla','front squat barbell':'sentadilla-frontal','squat smith machine':'multipower','hack squat':'hack','hack squat machine':'hack',
  'leg press':'prensa','leg press machine':'prensa','leg extension machine':'extension-cuad','goblet squat':'goblet','bulgarian split squat':'bulgara',
  'lunge dumbbell':'zancadas','walking lunge dumbbell':'zancadas','step up':'subida-cajon','thruster barbell':'thruster',
  'romanian deadlift barbell':'rdl','romanian deadlift dumbbell':'rdl-manc','lying leg curl machine':'curl-femoral','seated leg curl machine':'curl-femoral-sentado',
  'hip thrust barbell':'hip-thrust','glute bridge':'puente-gluteos','hip abductor machine':'abduccion','kettlebell swing':'kb-swing',
  'standing calf raise machine':'gemelo-pie','seated calf raise machine':'gemelo-sentado','calf press on leg press':'gemelo-prensa'
};
