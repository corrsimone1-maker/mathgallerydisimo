/**
 * Catalogo delle superfici. Ogni voce è autosufficiente: l'equazione passa dallo stesso
 * parser del calcolatore, quindi non c'è shader scritto a mano.
 *
 * Schema:
 *   id, name, category, degree, equation, formula (HTML sintetico)
 *   view    : { boundRadius, camDistance, maxSteps, stepScale, yaw, pitch }
 *   param?  : { name, label, min, max, step, default, presets: [{ value, label }] }
 *             parametro unico c: le funzioni del catalogo ricevono il suo valore
 *   params? : come sopra, più parametri (a, b, c): le funzioni ricevono l'oggetto { a, b, c }
 *   lines?  : { label, on, get(c) }        rette sulla superficie (forma esatta)
 *   extras? : { label, on, get(c) }        componenti di dimensione 1 invisibili al cambio di segno
 *   points? : { label, on, get(c) | numeric: true }  punti singolari
 *   isolated? : (c) => [[x,y,z]]           punti reali isolati, parte della superficie
 *   info    : { homogeneous, singular, facts }  (singular e facts possono dipendere da c)
 */
import {
  cayleyClebschLines,
  tangentCubicLines,
  hyperboloidRulings,
  saddleRulings,
  coneRulings,
  whitneyHandle,
  steinerWhiskers,
  scaleLines,
} from './geometry.js';

/** Le sezioni della galleria, nell'ordine in cui compaiono; `cover` è la superficie in copertina. */
export const CATEGORIES = [
  { id: 'quadriche', label: 'Quadriche', note: 'grado 2', cover: 'iperboloide-una' },
  { id: 'cubiche', label: 'Cubiche', note: 'grado 3', cover: 'clebsch' },
  { id: 'quartiche', label: 'Quartiche', note: 'grado 4', cover: 'kummer' },
  { id: 'sestiche', label: 'Sestiche', note: 'grado 6', cover: 'barth' },
  { id: 'altre', label: 'Non algebriche', note: 'equazioni trascendenti', cover: 'giroide' },
];

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id) || null;

const near = (c, v) => Math.abs(c - v) < 1e-6;
const view = (boundRadius, camDistance, extra = {}) => ({
  boundRadius,
  camDistance,
  maxSteps: 220,
  stepScale: 0.6,
  yaw: -0.9,
  pitch: 0.38,
  ...extra,
});

const axis = (name, value, min, max) => ({ name, min, max, step: 0.01, default: value });
const show = (v) => String(Number(v.toFixed(2)));

export const paramList = (s) => s.params || (s.param ? [s.param] : []);
export const defaultValues = (s) => Object.fromEntries(paramList(s).map((p) => [p.name, p.default]));
/** Ciò che ricevono lines.get, points.get, info.facts: il numero c, oppure l'oggetto dei parametri. */
export const argumentFor = (s, values) => (s.params ? values : values.c ?? 0);

function ellipsoidFacts({ a, b, c }) {
  const axes = [['x', a], ['y', b], ['z', c]].sort((p, q) => p[1] - q[1]);
  const [small, middle, large] = axes;
  const shape = near(small[1], large[1])
    ? 'È una sfera: ogni punto è ombelicale.'
    : near(small[1], middle[1])
      ? `Di rivoluzione attorno all’asse <i>${large[0]}</i>: 2 soli punti ombelicali, ai poli.`
      : near(middle[1], large[1])
        ? `Di rivoluzione attorno all’asse <i>${small[0]}</i>: 2 soli punti ombelicali, ai poli.`
        : `Triassiale: esattamente 4 punti ombelicali, nel piano <i>${middle[0]}</i> = 0.`;
  return [
    `Semiassi <i>a</i> = ${show(a)}, <i>b</i> = ${show(b)}, <i>c</i> = ${show(c)}. Curvatura gaussiana ovunque positiva.`,
    shape,
    'Nessun punto reale all’infinito e nessuna retta reale.',
  ];
}

const HALF = Math.SQRT1_2;
function chmutovNodes(c) {
  const out = [];
  if (near(c, -1)) {
    for (let zero = 0; zero < 3; zero++) {
      for (const a of [HALF, -HALF]) {
        for (const b of [HALF, -HALF]) {
          const p = [0, 0, 0];
          p[(zero + 1) % 3] = a;
          p[(zero + 2) % 3] = b;
          out.push(p);
        }
      }
    }
  } else if (near(c, 1)) {
    for (let axis = 0; axis < 3; axis++) {
      for (const a of [HALF, -HALF]) {
        const p = [0, 0, 0];
        p[axis] = a;
        out.push(p);
      }
    }
  }
  return out;
}

/* punti con ∇F = 0 sul tanglecube: le coordinate valgono 0 o ±√(5/2), tante non nulle quante ne chiede c */
function tanglecubePoints(c) {
  const nonzero = [0, 6.25, 12.5, 18.75].findIndex((v) => near(c, v));
  if (nonzero < 1) return []; // c = 0 è il solo punto isolato nell'origine
  const r = Math.sqrt(2.5);
  const coordinates = [-r, 0, r];
  return coordinates.flatMap((x) => coordinates.flatMap((y) => coordinates.map((z) => [x, y, z])))
    .filter((p) => p.filter(Boolean).length === nonzero);
}

const CAYLEY_NODES = [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]];

export const SURFACES = [
  /* ───────────── Quadriche ───────────── */
  {
    id: 'ellissoide',
    name: 'Ellissoide',
    category: 'quadriche',
    degree: 2,
    equation: 'x^2/a^2 + y^2/b^2 + z^2/c^2 = 1',
    formula: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> + <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> = 1',
    params: [axis('a', 1.5, 0.4, 1.8), axis('b', 1, 0.4, 1.8), axis('c', 0.8, 0.4, 1.8)],
    view: view(1.9, 5.0),
    info: {
      homogeneous: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> + <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> − <i>w</i><sup>2</sup> = 0',
      singular: 'Nessuna: la quadrica proiettiva è liscia (rango 4).',
      facts: ellipsoidFacts,
    },
  },
  {
    id: 'iperboloide-una',
    name: 'Iperboloide a una falda',
    category: 'quadriche',
    degree: 2,
    equation: 'x^2/a^2 + y^2/b^2 - z^2/c^2 = 1',
    formula: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> = 1',
    params: [axis('a', 1, 0.5, 1.8), axis('b', 1, 0.5, 1.8), axis('c', 1, 0.5, 1.8)],
    view: view(2.7, 7.4),
    lines: { label: 'Rigature', on: true, get: ({ a, b, c }) => scaleLines(hyperboloidRulings(), [a, b, c]) },
    info: {
      homogeneous: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> − <i>w</i><sup>2</sup> = 0',
      singular: 'Nessuna: quadrica liscia di segnatura (2,2), isomorfa a ℙ<sup>1</sup> × ℙ<sup>1</sup>.',
      facts: [
        'Doppiamente rigata: per ogni punto passano due rette, una per schiera.',
        'Rette di una stessa schiera sono sghembe; rette di schiere opposte sono complanari.',
        'Curvatura gaussiana negativa; all’infinito la conica <i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> = <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup>.',
      ],
    },
  },
  {
    id: 'iperboloide-due',
    name: 'Iperboloide a due falde',
    category: 'quadriche',
    degree: 2,
    equation: 'x^2/a^2 + y^2/b^2 - z^2/c^2 = -1',
    formula: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> = −1',
    params: [axis('a', 1, 0.5, 1.8), axis('b', 1, 0.5, 1.8), axis('c', 1, 0.5, 1.8)],
    view: view(3.0, 8.4, { pitch: 0.3 }),
    info: {
      homogeneous: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> + <i>w</i><sup>2</sup> = 0',
      singular: 'Nessuna: quadrica liscia di segnatura (3,1), proiettivamente una sfera.',
      facts: [
        'Due falde <i>z</i> = ±<i>c</i>√(1 + <i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup>), ciascuna con curvatura gaussiana euclidea positiva.',
        'Per <i>a</i> = <i>b</i> = <i>c</i> = 1, con la metrica di Minkowski d<i>x</i><sup>2</sup> + d<i>y</i><sup>2</sup> − d<i>z</i><sup>2</sup>, una falda è il modello dell’iperboloide del piano iperbolico (curvatura −1).',
        'Non contiene rette reali.',
      ],
    },
  },
  {
    id: 'sella',
    name: 'Paraboloide iperbolico',
    category: 'quadriche',
    degree: 2,
    equation: 'z = x^2/a^2 - y^2/b^2',
    formula: '<i>z</i> = <i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> − <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup>',
    params: [axis('a', 1, 0.6, 1.8), axis('b', 1, 0.6, 1.8)],
    view: view(2.0, 5.6, { pitch: 0.5 }),
    lines: { label: 'Rigature', on: true, get: ({ a, b }) => scaleLines(saddleRulings(), [a, b, 1]) },
    info: {
      homogeneous: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> − <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>zw</i> = 0',
      singular: 'Nessuna, neanche all’infinito.',
      facts: [
        'Doppiamente rigato: <i>x</i>/<i>a</i> − <i>y</i>/<i>b</i> = <i>k</i>, <i>z</i> = <i>k</i>(<i>x</i>/<i>a</i> + <i>y</i>/<i>b</i>) e la schiera simmetrica.',
        'È tangente al piano all’infinito: lo interseca nelle due rette <i>x</i>/<i>a</i> = ±<i>y</i>/<i>b</i>.',
        '<i>K</i> = −4/[<i>a</i><sup>2</sup><i>b</i><sup>2</sup>(1 + 4<i>x</i><sup>2</sup>/<i>a</i><sup>4</sup> + 4<i>y</i><sup>2</sup>/<i>b</i><sup>4</sup>)<sup>2</sup>].',
      ],
    },
  },
  {
    id: 'cono',
    name: 'Cono doppio',
    category: 'quadriche',
    degree: 2,
    equation: 'x^2/a^2 + y^2/b^2 = z^2/c^2',
    formula: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> = <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup>',
    params: [axis('a', 1, 0.5, 1.8), axis('b', 1, 0.5, 1.8), axis('c', 1, 0.5, 1.8)],
    view: view(2.2, 6.1, { pitch: 0.28 }),
    lines: { label: 'Generatrici', on: false, get: ({ a, b, c }) => scaleLines(coneRulings(), [a, b, c]) },
    points: { label: 'Vertice', on: true, get: () => [[0, 0, 0]] },
    info: {
      homogeneous: '<i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> = 0 (rango 3)',
      singular: 'Un nodo A<sub>1</sub> nel vertice: cono quadratico reale.',
      facts: [
        'Cono proiettivo su una conica liscia: rigato, con curvatura gaussiana nulla nei punti lisci.',
        'È il limite comune degli iperboloidi <i>x</i><sup>2</sup>/<i>a</i><sup>2</sup> + <i>y</i><sup>2</sup>/<i>b</i><sup>2</sup> − <i>z</i><sup>2</sup>/<i>c</i><sup>2</sup> = ±<i>ε</i> per <i>ε</i> → 0.',
      ],
    },
  },

  /* ───────────── Cubiche ───────────── */
  {
    id: 'clebsch',
    name: 'Fascio di Cayley–Clebsch',
    shortName: 'Cayley–Clebsch',
    category: 'cubiche',
    degree: 3,
    equation: 'x^2 + y^2 + z^2 + 2xyz = c',
    formula: '<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> + 2<i>xyz</i> = <i>c</i>',
    view: view(4.3, 12.2, { maxSteps: 260, yaw: -1.25, pitch: 0.34 }),
    param: {
      name: 'c',
      min: -0.5,
      max: 6.5,
      step: 0.01,
      default: 5,
      presets: [
        { value: 0, label: 'Punto isolato' },
        { value: 1, label: 'Cayley' },
        { value: 5, label: 'Clebsch' },
      ],
    },
    lines: { label: 'Rette', on: true, get: (c) => cayleyClebschLines(c) },
    points: { label: 'Nodi', on: true, get: (c) => (near(c, 1) ? CAYLEY_NODES : []) },
    isolated: (c) => (near(c, 0) ? [[0, 0, 0]] : []),
    info: {
      homogeneous: '<i>w</i>(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup>) + 2<i>xyz</i> − <i>cw</i><sup>3</sup> = 0',
      singular: (c) => {
        if (near(c, 0)) return 'Un punto reale isolato nell’origine: nodo A<sub>1</sub> con cono tangente <i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> = 0, senza punti reali oltre il vertice.';
        if (near(c, 1)) return '<b>Cubica nodale di Cayley</b>: 4 nodi A<sub>1</sub> in (−1,−1,−1), (−1,1,1), (1,−1,1), (1,1,−1). È il massimo per una cubica.';
        return 'Liscia su ℂ, anche all’infinito. Le sole fibre singolari del fascio affine sono <i>c</i> = 0 e <i>c</i> = 1.';
      },
      facts: (c) => {
        const topology =
          c < 0 && !near(c, 0) ? 'Quattro falde non compatte, disgiunte.'
          : near(c, 0) ? 'Quattro falde non compatte più il punto isolato.'
          : near(c, 1) ? 'La componente centrale tocca le quattro falde nei nodi.'
          : c < 1 ? 'Un ovale compatto attorno all’origine (ciclo evanescente per <i>c</i> → 0<sup>+</sup>) e quattro falde.'
          : 'La parte reale affine è connessa.';
        const lines =
          near(c, 1) ? '9 rette: i 6 spigoli del tetraedro dei nodi e 3 nel piano all’infinito.'
          : c > 1 ? '27 rette reali: 24 affini, nei piani <i>x, y, z</i> = ±1 e ±√<i>c</i>, più le 3 all’infinito <i>xyz</i> = <i>w</i> = 0.'
          : 'Solo le 3 rette nel piano all’infinito sono reali: porta <i>c</i> oltre 1 per vedere nascere le altre 24.';
        const special = near(c, 5)
          ? ['<b>Superficie diagonale di Clebsch</b>: proiettivamente ∑<i>x<sub>i</sub></i> = ∑<i>x<sub>i</sub></i><sup>3</sup> = 0 in ℙ<sup>4</sup>, con simmetria S<sub>5</sub> (qui ne è visibile la parte tetraedrica S<sub>4</sub>) e 10 punti di Eckardt.']
          : [];
        return [...special, topology, lines];
      },
    },
  },
  {
    id: 'tangenti',
    name: 'Cubica delle tangenti',
    category: 'cubiche',
    degree: 3,
    equation: 'x + y + z = x y z',
    formula: '<i>x</i> + <i>y</i> + <i>z</i> = <i>xyz</i>',
    view: view(5.0, 13.6, { maxSteps: 280, yaw: -0.55, pitch: 0.42 }),
    lines: { label: 'Rette', on: true, get: () => tangentCubicLines() },
    info: {
      homogeneous: '(<i>x</i> + <i>y</i> + <i>z</i>)<i>w</i><sup>2</sup> − <i>xyz</i> = 0',
      singular: 'Liscia in tutto ℂ<sup>3</sup>. Tre nodi A<sub>1</sub> all’infinito: [1:0:0:0], [0:1:0:0], [0:0:1:0].',
      facts: [
        'Con <i>x</i> = tan α, <i>y</i> = tan β, <i>z</i> = tan γ l’equazione diventa α + β + γ ∈ πℤ: le tre falde reali corrispondono a −π, 0, π.',
        'Tre rette reali affini, concorrenti in O nel piano tangente <i>x</i> + <i>y</i> + <i>z</i> = 0: l’origine è un punto di Eckardt.',
        'In totale 12 rette, come per ogni cubica con tre nodi A<sub>1</sub>: 3 reali affini, 3 all’infinito, 6 complesse.',
        'È tutta e sola il grafico di <i>z</i> = (<i>x</i> + <i>y</i>)/(<i>xy</i> − 1): su <i>xy</i> = 1 non ha punti reali. Nel calcolatore è l’esempio «Con un polo».',
      ],
    },
  },
  {
    id: 'whitney',
    name: 'Ombrello di Whitney',
    category: 'cubiche',
    degree: 3,
    equation: 'x^2 - y^2 z = 0',
    formula: '<i>x</i><sup>2</sup> = <i>y</i><sup>2</sup><i>z</i>',
    view: view(2.1, 6.6, { stepScale: 0.5, maxSteps: 280, yaw: -0.5, pitch: 0.24 }),
    extras: { label: 'Manico', on: true, get: () => whitneyHandle() },
    points: { label: 'Pinch point', on: true, get: () => [[0, 0, 0]] },
    info: {
      homogeneous: '<i>x</i><sup>2</sup><i>w</i> − <i>y</i><sup>2</sup><i>z</i> = 0',
      singular: 'Il luogo singolare è l’intero asse <i>z</i> (non isolato): retta doppia per <i>z</i> > 0, manico per <i>z</i> < 0, pinch point in O.',
      facts: [
        'Immagine della mappa (<i>u, v</i>) ↦ (<i>uv, u, v</i><sup>2</sup>), il modello della singolarità stabile di mappe ℝ<sup>2</sup> → ℝ<sup>3</sup>.',
        'La parametrizzazione reale copre solo <i>z</i> ≥ 0: sul manico le due falde sono complesse coniugate e si incontrano in punti reali.',
        'Su quell’asse <i>F</i> non cambia segno (<i>F</i> ≥ 0 per <i>z</i> < 0), quindi il manico è disegnato come primitiva sovrapposta.',
      ],
    },
  },

  /* ───────────── Quartiche ───────────── */
  {
    id: 'steiner',
    name: 'Superficie romana di Steiner',
    shortName: 'Romana di Steiner',
    category: 'quartiche',
    degree: 4,
    equation: 'x^2 y^2 + y^2 z^2 + z^2 x^2 - x y z = 0',
    formula: '<i>x</i><sup>2</sup><i>y</i><sup>2</sup> + <i>y</i><sup>2</sup><i>z</i><sup>2</sup> + <i>z</i><sup>2</sup><i>x</i><sup>2</sup> = <i>xyz</i>',
    view: view(0.8, 2.15, { maxSteps: 280, stepScale: 0.55, yaw: 0.62, pitch: 0.5 }),
    extras: { label: 'Raggi', on: true, get: () => steinerWhiskers() },
    points: {
      label: 'Pinch e punto triplo',
      on: false,
      get: () => [[0, 0, 0], [0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0, 0.5], [0, 0, -0.5]],
    },
    info: {
      homogeneous: '<i>x</i><sup>2</sup><i>y</i><sup>2</sup> + <i>y</i><sup>2</sup><i>z</i><sup>2</sup> + <i>z</i><sup>2</sup><i>x</i><sup>2</sup> − <i>xyzw</i> = 0',
      singular: 'Tre rette doppie (gli assi) concorrenti in un punto triplo; 6 pinch point in (±½,0,0), (0,±½,0), (0,0,±½).',
      facts: [
        'La parte compatta è l’immagine di ℙ<sup>2</sup>(ℝ) tramite (<i>a,b,c</i>) ↦ (<i>bc, ca, ab</i>) con <i>a</i><sup>2</sup> + <i>b</i><sup>2</sup> + <i>c</i><sup>2</sup> = 1; vive in |<i>x</i>|, |<i>y</i>|, |<i>z</i>| ≤ ½.',
        'Oltre ±½ gli assi restano nella superficie come curve reali isolate («raggi»), senza cambio di segno di <i>F</i>.',
        'Ogni piano tangente generico la taglia in due coniche.',
      ],
    },
  },
  {
    id: 'kummer',
    name: 'Superficie di Kummer',
    shortName: 'Kummer',
    category: 'quartiche',
    degree: 4,
    equation: '(x^2 + y^2 + z^2 - c)^2 = (3c - 1)/(3 - c) * ((1 - z)^2 - 2x^2) * ((1 + z)^2 - 2y^2)',
    formula: '(<i>r</i><sup>2</sup> − <i>μ</i><sup>2</sup>)<sup>2</sup> = λ <i>pqst</i>',
    view: view(3.6, 11.4, { maxSteps: 320, stepScale: 0.55, yaw: -1.2, pitch: 0.3 }),
    param: {
      name: 'c',
      label: 'μ²',
      min: 1.15,
      max: 2.6,
      step: 0.01,
      default: 1.69,
      presets: [
        { value: 1.3, label: 'μ² = 1.3' },
        { value: 1.69, label: 'μ² = 1.69' },
        { value: 2.3, label: 'μ² = 2.3' },
      ],
    },
    points: { label: 'I 16 nodi', on: true, numeric: true },
    info: {
      homogeneous: '(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> − <i>μ</i><sup>2</sup><i>w</i><sup>2</sup>)<sup>2</sup> = λ <i>pqst</i>, con λ = (3<i>μ</i><sup>2</sup> − 1)/(3 − <i>μ</i><sup>2</sup>) e <i>p, q</i> = <i>w</i> − <i>z</i> ∓ √2<i>x</i>, <i>s, t</i> = <i>w</i> + <i>z</i> ± √2<i>y</i>',
      singular: '16 nodi A<sub>1</sub>, tutti reali per 1 < <i>μ</i><sup>2</sup> < 3: il massimo per una superficie quartica.',
      facts: [
        'I quattro piani <i>p, q, s, t</i> = 0 sono tropi: toccano la superficie lungo una conica, che passa per 6 nodi.',
        'In tutto 16 nodi e 16 tropi formano la configurazione 16<sub>6</sub>.',
        'È il quoziente Jac(<i>C</i>)/±1 di una jacobiana di genere 2: i nodi sono i 2<sup>4</sup> punti di 2-torsione.',
        'Per <i>μ</i><sup>2</sup> → 1 degenera in una superficie di Steiner.',
      ],
    },
  },
  {
    id: 'chmutov',
    name: 'Superficie di Chmutov',
    shortName: 'Chmutov',
    category: 'quartiche',
    degree: 4,
    equation: '(8x^4 - 8x^2 + 1) + (8y^4 - 8y^2 + 1) + (8z^4 - 8z^2 + 1) - c = 0',
    formula: 'T<sub>4</sub>(<i>x</i>) + T<sub>4</sub>(<i>y</i>) + T<sub>4</sub>(<i>z</i>) = <i>c</i>',
    view: view(1.8, 4.9, { maxSteps: 280, stepScale: 0.55, yaw: -0.85, pitch: 0.42 }),
    param: {
      name: 'c',
      min: -1.5,
      max: 1.5,
      step: 0.01,
      default: -1,
      presets: [
        { value: -1, label: '12 nodi' },
        { value: 0, label: 'Liscia' },
        { value: 1, label: '6 nodi' },
      ],
    },
    points: { label: 'Nodi', on: true, get: (c) => chmutovNodes(c) },
    info: {
      homogeneous: '8(<i>x</i><sup>4</sup> + <i>y</i><sup>4</sup> + <i>z</i><sup>4</sup>) − 8(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup>)<i>w</i><sup>2</sup> + (3 − <i>c</i>)<i>w</i><sup>4</sup> = 0',
      singular: (c) => {
        if (near(c, -1)) return '12 nodi A<sub>1</sub>: le permutazioni di (0, ±1/√2, ±1/√2).';
        if (near(c, 1)) return '6 nodi A<sub>1</sub>: le permutazioni di (±1/√2, 0, 0).';
        return 'Liscia. I valori critici di T<sub>4</sub>(<i>x</i>) + T<sub>4</sub>(<i>y</i>) + T<sub>4</sub>(<i>z</i>) sono −3, −1, 1, 3.';
      },
      facts: [
        'T<sub>4</sub>(<i>t</i>) = 8<i>t</i><sup>4</sup> − 8<i>t</i><sup>2</sup> + 1 è il polinomio di Čebyšëv, con soli valori critici ±1: per questo i punti critici si allineano su pochi livelli.',
        'Compatta: all’infinito resta la quartica di Fermat, priva di punti reali.',
      ],
    },
  },
  {
    id: 'toro',
    name: 'Toro',
    category: 'quartiche',
    degree: 4,
    equation: '(x^2 + y^2 + z^2 + a^2 - b^2)^2 = 4a^2(x^2 + y^2)',
    formula: '(<i>r</i><sup>2</sup> + R<sup>2</sup> − <i>ρ</i><sup>2</sup>)<sup>2</sup> = 4R<sup>2</sup>(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)',
    params: [{ ...axis('a', 1.2, 0.8, 1.25), label: 'R' }, { ...axis('b', 0.5, 0.15, 0.7), label: 'ρ' }],
    view: view(2.0, 5.4, { pitch: 0.62 }),
    info: {
      homogeneous: '(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> + (R<sup>2</sup> − <i>ρ</i><sup>2</sup>)<i>w</i><sup>2</sup>)<sup>2</sup> − 4R<sup>2</sup>(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)<i>w</i><sup>2</sup> = 0',
      singular: 'La parte reale è liscia (qui R > <i>ρ</i>). Su ℂ però ci sono la conica doppia all’infinito (l’assoluto) e due punti conici in (0, 0, ±i√(R<sup>2</sup> − <i>ρ</i><sup>2</sup>)).',
      facts: ({ a, b }) => [
        `R = ${show(a)} (raggio maggiore), <i>ρ</i> = ${show(b)} (raggio del tubo).`,
        'Ciclide di Dupin; i piani bitangenti la tagliano in due cerchi di Villarceau.',
        '<i>K</i> > 0 all’esterno e <i>K</i> < 0 all’interno, con ∫<i>K</i> d<i>A</i> = 0 (Gauss–Bonnet).',
      ],
    },
  },
  {
    id: 'tanglecube',
    name: 'Tanglecube',
    category: 'quartiche',
    degree: 4,
    equation: 'x^4 - 5x^2 + y^4 - 5y^2 + z^4 - 5z^2 + c = 0',
    formula: '∑ (<i>x</i><sup>4</sup> − 5<i>x</i><sup>2</sup>) + <i>c</i> = 0',
    view: view(4, 12.6, { maxSteps: 280, stepScale: 0.55, yaw: -0.75, pitch: 0.42 }),
    param: {
      name: 'c',
      min: 0,
      max: 18.75,
      step: 0.05,
      default: 11.8,
      presets: [
        { value: 6.25, label: '6 nodi' },
        { value: 11.8, label: 'Genere 5' },
        { value: 12.5, label: '12 nodi' },
      ],
    },
    points: { label: 'Punti singolari', on: true, get: (c) => tanglecubePoints(c) },
    isolated: (c) => (near(c, 0) ? [[0, 0, 0]] : near(c, 18.75) ? tanglecubePoints(c) : []),
    info: {
      homogeneous: '∑ (<i>x</i><sup>4</sup> − 5<i>x</i><sup>2</sup><i>w</i><sup>2</sup>) + <i>cw</i><sup>4</sup> = 0, somma su <i>x, y, z</i>',
      singular: (c) => {
        if (near(c, 0)) return 'Un punto reale isolato nell’origine (nodo A<sub>1</sub>).';
        if (near(c, 6.25)) return '6 nodi A<sub>1</sub>: le permutazioni di (±√(5/2), 0, 0).';
        if (near(c, 12.5)) return '12 nodi A<sub>1</sub>: le permutazioni di (±√(5/2), ±√(5/2), 0).';
        if (near(c, 18.75)) return '8 punti reali isolati (±√(5/2), ±√(5/2), ±√(5/2)), nodi A<sub>1</sub>.';
        return 'La parte reale affine è liscia. I soli valori singolari reali di <i>c</i> sono 0, 25/4, 25/2 e 75/4.';
      },
      facts: (c) => {
        const topology =
          near(c, 0) ? 'Una superficie chiusa più il punto isolato.'
          : c < 6.25 && !near(c, 6.25) ? 'Due sfere topologiche, una dentro l’altra.'
          : near(c, 6.25) ? 'Le due falde si toccano in 6 punti, al centro delle facce del cubo.'
          : near(c, 12.5) ? 'Gli otto lobi si toccano a due a due, a metà degli spigoli del cubo.'
          : near(c, 18.75) ? 'Restano solo gli 8 vertici del cubo.'
          : c < 12.5 ? 'Una superficie chiusa connessa di genere 5: otto lobi ai vertici di un cubo, uniti da dodici tubi lungo gli spigoli.'
          : 'Otto ovali disgiunti, uno per vertice del cubo.';
        return [
          topology,
          'Per la teoria di Morse la topologia cambia solo ai valori critici di <i>g</i>(<i>x</i>) + <i>g</i>(<i>y</i>) + <i>g</i>(<i>z</i>), con <i>g</i>(<i>t</i>) = <i>t</i><sup>4</sup> − 5<i>t</i><sup>2</sup>.',
          'Con <i>c</i> = 11,8 è l’esempio «Tanglecube» del calcolatore.',
        ];
      },
    },
  },

  /* ───────────── Sestiche ───────────── */
  {
    id: 'barth',
    name: 'Sestica di Barth',
    category: 'sestiche',
    degree: 6,
    equation: '4 (2.6180339887x^2 - y^2) (2.6180339887y^2 - z^2) (2.6180339887z^2 - x^2) = 4.2360679775 (x^2 + y^2 + z^2 - 1)^2',
    formula: '4(φ<sup>2</sup><i>x</i><sup>2</sup> − <i>y</i><sup>2</sup>)(φ<sup>2</sup><i>y</i><sup>2</sup> − <i>z</i><sup>2</sup>)(φ<sup>2</sup><i>z</i><sup>2</sup> − <i>x</i><sup>2</sup>) = (1 + 2φ)(<i>r</i><sup>2</sup> − 1)<sup>2</sup>',
    view: view(1.95, 5.8, { maxSteps: 360, stepScale: 0.5, yaw: -1.25, pitch: 0.3 }),
    points: { label: 'Nodi affini', on: true, numeric: true },
    info: {
      homogeneous: '4(φ<sup>2</sup><i>x</i><sup>2</sup> − <i>y</i><sup>2</sup>)(φ<sup>2</sup><i>y</i><sup>2</sup> − <i>z</i><sup>2</sup>)(φ<sup>2</sup><i>z</i><sup>2</sup> − <i>x</i><sup>2</sup>) − (1 + 2φ)(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> − <i>w</i><sup>2</sup>)<sup>2</sup><i>w</i><sup>2</sup> = 0, con φ il rapporto aureo',
      singular: '65 nodi A<sub>1</sub>: 50 affini e 15 nel piano all’infinito.',
      facts: [
        '65 è il massimo numero di nodi per una sestica (costruzione di Barth 1996, limite di Jaffe e Ruberman 1997).',
        'Ha la simmetria dell’icosaedro.',
      ],
    },
  },
  {
    id: 'cuore',
    name: 'Cuore di Taubin',
    category: 'sestiche',
    degree: 6,
    equation: '(x^2 + 9/4 y^2 + z^2 - 1)^3 = x^2 z^3 + 9/80 y^2 z^3',
    formula: '(<i>x</i><sup>2</sup> + <sup>9</sup>⁄<sub>4</sub><i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> − 1)<sup>3</sup> = (<i>x</i><sup>2</sup> + <sup>9</sup>⁄<sub>80</sub><i>y</i><sup>2</sup>) <i>z</i><sup>3</sup>',
    view: view(1.8, 4.6, { maxSteps: 320, stepScale: 0.5, yaw: -1.35, pitch: 0.2 }),
    points: { label: 'Cuspidi', on: false, get: () => [[0, 0, 1], [0, 0, -1]] },
    info: {
      homogeneous: '(<i>x</i><sup>2</sup> + <sup>9</sup>⁄<sub>4</sub><i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> − <i>w</i><sup>2</sup>)<sup>3</sup> − (<i>x</i><sup>2</sup> + <sup>9</sup>⁄<sub>80</sub><i>y</i><sup>2</sup>) <i>z</i><sup>3</sup><i>w</i> = 0',
      singular: 'I punti reali con ∇<i>F</i> = 0 sono (0, 0, ±1), di tipo A<sub>2</sub>, e tutta l’ellisse <i>x</i><sup>2</sup> + <sup>9</sup>⁄<sub>4</sub><i>y</i><sup>2</sup> = 1, <i>z</i> = 0.',
      facts: [
        'Sull’ellisse la superficie reale è liscia, anche se ∇<i>F</i> = 0: vicino ad essa <i>F</i> = <i>u</i><sup>3</sup> − <i>k</i><sup>3</sup><i>z</i><sup>3</sup> con <i>k</i> > 0, e l’unico ramo reale è <i>u</i> = <i>kz</i>. Gli altri due sono complessi coniugati.',
        'La fossetta in alto e la punta in basso sono le due singolarità vere anche per l’occhio.',
        'L’equazione è dovuta a G. Taubin, che studiava il disegno di curve e superfici implicite (1993–94).',
      ],
    },
  },

  /* ───────────── Non algebriche ───────────── */
  {
    id: 'giroide',
    name: 'Giroide',
    category: 'altre',
    degree: null,
    equation: 'sin(x)cos(y) + sin(y)cos(z) + sin(z)cos(x) = c',
    formula: 'sin <i>x</i> cos <i>y</i> + sin <i>y</i> cos <i>z</i> + sin <i>z</i> cos <i>x</i> = <i>c</i>',
    view: view(5, 15, { maxSteps: 320, stepScale: 0.55, yaw: -0.9, pitch: 0.4 }),
    param: {
      name: 'c',
      min: -1.4,
      max: 1.4,
      step: 0.01,
      default: 0,
      presets: [
        { value: -1, label: 'c = −1' },
        { value: 0, label: 'c = 0' },
        { value: 1, label: 'c = 1' },
      ],
    },
    info: {
      singular: 'Nessuna per |<i>c</i>| < √2. I valori critici della funzione sono ±√2 e ±3/2.',
      facts: [
        'Non è algebrica: l’equazione usa funzioni trigonometriche e la superficie è periodica nelle tre direzioni.',
        'È un’approssimazione nodale del giroide, la superficie minima scoperta da A. Schoen (1970): questa non ha curvatura media identicamente nulla.',
        'Per <i>c</i> = 0 divide lo spazio in due labirinti intrecciati, scambiati da (<i>x, y, z</i>) ↦ (−<i>x</i>, −<i>y</i>, −<i>z</i>).',
        'Oltre |<i>c</i>| = √2 si spezzerebbe in gocce separate, che svaniscono a |<i>c</i>| = 3/2.',
      ],
    },
  },
];

export const getSurface = (id) => SURFACES.find((s) => s.id === id) || null;
