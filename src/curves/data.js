/**
 * Curve piane della galleria. L’equazione passa dallo stesso parser delle superfici; dove esiste
 * una parametrizzazione esatta (`branches`) si disegna quella, altrimenti si traccia F = 0.
 *
 *   view     : { cx, cy, half }      finestra iniziale: centro e semiampiezza minima
 *   param?   : { min, max, step, default, label, presets }
 *   branches?: (c) => [[[x, y], …], …]
 *   points?  : (c) => [[x, y], …]    punti singolari reali (isolati compresi)
 *   extras?  : { label, on, lines?(c): [a, b, k] per a x + b y = k, segments?(c), dots?(c) }
 *   sheet    : { challenge, idea, hood: stringa o (c) => stringa, refs }
 */
import { TROTT_BITANGENTS } from './bitangents.js';

const TAU = 2 * Math.PI;
const near = (c, v) => Math.abs(c - v) < 1e-6;
const sample = (from, to, n, f) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n));
const polar = (r, t) => [r * Math.cos(t), r * Math.sin(t)];

export const CURVE_SECTION = { id: 'curve', label: 'Curve', note: 'curve piane' };

export const CURVES = [
  {
    id: 'coniche',
    name: 'Coniche',
    degree: 2,
    equation: 'x^2 + y^2 = (1 - c x)^2',
    formula: '<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> = (1 − <i>ex</i>)<sup>2</sup>',
    view: { cx: -0.4, cy: 0, half: 2.8 },
    param: {
      label: 'e', min: 0, max: 2.2, step: 0.01, default: 0.6,
      presets: [{ value: 0, label: 'Cerchio' }, { value: 0.6, label: 'Ellisse' }, { value: 1, label: 'Parabola' }, { value: 1.6, label: 'Iperbole' }],
    },
    extras: {
      label: 'Fuoco e direttrice', on: true,
      dots: () => [[0, 0]],
      lines: (c) => (c > 0.01 ? [[1, 0, 1 / c]] : []),
    },
    sheet: {
      challenge: 'Fai scorrere l’eccentricità da 0 a 2: in quale istante la curva chiusa si apre?',
      idea: 'Sono tutti i punti la cui distanza dal fuoco è <i>e</i> volte la distanza dalla direttrice <i>x</i> = 1/<i>e</i>. Per <i>e</i> < 1 la curva si chiude, per <i>e</i> = 1 un punto se ne va all’infinito, per <i>e</i> > 1 ritorna dall’altra parte: sono i due rami dell’iperbole.',
      hood: (c) => `In coordinate polari <i>r</i> = 1/(1 + <i>e</i> cos θ). La conica proiettiva ha matrice di determinante −1 per ogni <i>e</i>, quindi è sempre liscia: cambia solo come incontra la retta all’infinito. ${
        c < 1 && !near(c, 1) ? 'Ora non la incontra in punti reali.' : near(c, 1) ? 'Ora le è tangente.' : 'Ora la taglia in due punti reali, le direzioni degli asintoti.'}`,
      refs: ['E. Brieskorn, H. Knörrer, <i>Plane Algebraic Curves</i>, Birkhäuser (1986).'],
    },
  },
  {
    id: 'weierstrass',
    name: 'Cubica di Weierstrass',
    shortName: 'Weierstrass',
    degree: 3,
    equation: 'y^2 = x^3 - 3x + c',
    formula: '<i>y</i><sup>2</sup> = <i>x</i><sup>3</sup> − 3<i>x</i> + <i>c</i>',
    view: { cx: 0, cy: 0, half: 3.2 },
    param: {
      label: 'c', min: -3, max: 3, step: 0.01, default: 0,
      presets: [{ value: -2, label: 'Punto isolato' }, { value: 0, label: 'Due componenti' }, { value: 2, label: 'Nodo' }],
    },
    points: (c) => (near(c, 2) ? [[1, 0]] : near(c, -2) ? [[-1, 0]] : []),
    sheet: {
      challenge: 'Trova i due soli valori di <i>c</i> in cui la curva smette di essere liscia.',
      idea: 'La forma dipende dalle radici di <i>x</i><sup>3</sup> − 3<i>x</i> + <i>c</i>: tre radici reali danno un ovale e un ramo illimitato, una sola dà il ramo. Quando due radici si scontrano compare la singolarità.',
      hood: (c) => `Il discriminante si annulla per <i>c</i> = ±2. ${
        near(c, 2) ? '<i>y</i><sup>2</sup> = (<i>x</i> − 1)<sup>2</sup>(<i>x</i> + 2): nodo in (1, 0), l’ovale e il ramo si sono saldati.'
          : near(c, -2) ? '<i>y</i><sup>2</sup> = (<i>x</i> + 1)<sup>2</sup>(<i>x</i> − 2): (−1, 0) è un punto reale isolato, ciò che resta dell’ovale.'
          : 'Ora è liscia anche all’infinito: chiusa nel piano proiettivo complesso è un toro (genere 1), e scelto un punto è una curva ellittica.'}`,
      refs: ['J. H. Silverman, <i>The Arithmetic of Elliptic Curves</i>, Springer (2009).'],
    },
  },
  {
    id: 'folium',
    name: 'Folium di Cartesio',
    degree: 3,
    equation: 'x^3 + y^3 = 3 x y',
    formula: '<i>x</i><sup>3</sup> + <i>y</i><sup>3</sup> = 3<i>xy</i>',
    view: { cx: 0, cy: 0, half: 2.6 },
    branches: () => [sample(-Math.PI / 4 + 0.012, (3 * Math.PI) / 4 - 0.012, 1200, (t) => {
      const [u, v] = [Math.cos(t), Math.sin(t)];
      const d = u ** 3 + v ** 3;
      return [(3 * u * u * v) / d, (3 * u * v * v) / d];
    })],
    points: () => [[0, 0]],
    extras: { label: 'Asintoto', on: true, lines: () => [[1, 1, -1]] },
    sheet: {
      challenge: 'Segui la curva partendo da lontano: quante volte passi per l’origine?',
      idea: 'Una retta <i>y</i> = <i>tx</i> per il nodo incontra la cubica in un solo altro punto. Così ogni pendenza <i>t</i> dà un punto: la curva si percorre tutta con funzioni razionali.',
      hood: '<i>x</i> = 3<i>t</i>/(1 + <i>t</i><sup>3</sup>), <i>y</i> = 3<i>t</i><sup>2</sup>/(1 + <i>t</i><sup>3</sup>). Nodo nell’origine con tangenti gli assi, asintoto <i>x</i> + <i>y</i> + 1 = 0, genere 0. Il cappio ha area 3/2.',
      refs: ['E. Brieskorn, H. Knörrer, <i>Plane Algebraic Curves</i>, Birkhäuser (1986).'],
    },
  },
  {
    id: 'limacon',
    name: 'Chiocciola di Pascal',
    shortName: 'Chiocciola',
    degree: 4,
    equation: '(x^2 + y^2 - 2x)^2 = c^2 (x^2 + y^2)',
    formula: '<i>r</i> = <i>c</i> + 2 cos θ',
    view: { cx: 1.4, cy: 0, half: 3.8 },
    param: {
      label: 'c', min: 0.4, max: 4.4, step: 0.01, default: 2,
      presets: [{ value: 1, label: 'Cappio' }, { value: 2, label: 'Cardioide' }, { value: 3, label: 'Senza cappio' }],
    },
    branches: (c) => [sample(0, TAU, 900, (t) => polar(c + 2 * Math.cos(t), t))],
    points: () => [[0, 0]],
    sheet: {
      challenge: 'Restringi il cappio finché sparisce. Che cosa resta nell’origine quando <i>c</i> supera 2?',
      idea: 'Si aggiunge una lunghezza costante <i>c</i> al cerchio <i>r</i> = 2 cos θ. Se <i>c</i> < 2 il raggio cambia segno e nasce il cappio; per <i>c</i> = 2 il cappio si chiude in una cuspide: è la cardioide.',
      hood: (c) => `L’origine soddisfa sempre l’equazione ed è singolare: ${
        near(c, 2) ? 'ora è una cuspide. La cardioide è lunga 16 e racchiude area 6π; su ℂ ha tre cuspidi, due delle quali nei punti ciclici.'
          : c < 2 ? 'ora è un nodo.'
          : 'ora è un punto reale isolato, che non si vede dall’equazione polare.'} La curva è convessa se e solo se <i>c</i> ≥ 4.`,
      refs: ['J. D. Lawrence, <i>A Catalog of Special Plane Curves</i>, Dover (1972).'],
    },
  },
  {
    id: 'cassini',
    name: 'Ovali di Cassini',
    shortName: 'Cassini',
    degree: 4,
    equation: '(x^2 + y^2)^2 - 2 (x^2 - y^2) + 1 = c^2',
    formula: '<i>d</i><sub>1</sub> <i>d</i><sub>2</sub> = <i>c</i>',
    view: { cx: 0, cy: 0, half: 1.95 },
    param: {
      label: 'c', min: 0.2, max: 2.5, step: 0.01, default: 1,
      presets: [{ value: 0.7, label: 'Due ovali' }, { value: 1, label: 'Bernoulli' }, { value: 1.4, label: 'Un ovale' }, { value: 2, label: 'Convessa' }],
    },
    points: (c) => (near(c, 1) ? [[0, 0]] : []),
    extras: { label: 'Fuochi', on: true, dots: () => [[-1, 0], [1, 0]] },
    sheet: {
      challenge: 'L’ellisse tiene costante la somma delle distanze da due fuochi. E se si tiene costante il prodotto?',
      idea: 'I punti con <i>d</i><sub>1</sub><i>d</i><sub>2</sub> = <i>c</i>, con fuochi in (±1, 0). Per <i>c</i> < 1 nessun punto può stare a metà strada e la curva si spezza in due ovali; per <i>c</i> > 1 è un ovale solo.',
      hood: (c) => `${near(c, 1) ? 'È la lemniscata di Bernoulli, <i>r</i><sup>2</sup> = 2 cos 2θ: nodo nell’origine, genere 0, area totale 2.' : 'Nel piano affine è liscia; come curva proiettiva ha due punti singolari nei punti ciclici e genere 1.'} Diventa convessa per <i>c</i> ≥ 2.`,
      refs: ['J. D. Lawrence, <i>A Catalog of Special Plane Curves</i>, Dover (1972).'],
    },
  },
  {
    id: 'trott',
    name: 'Quartica di Trott',
    shortName: 'Trott',
    degree: 4,
    equation: '144 (x^4 + y^4) - 225 (x^2 + y^2) + 350 x^2 y^2 + 81 = 0',
    formula: '144(<i>x</i><sup>4</sup> + <i>y</i><sup>4</sup>) − 225(<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>) + 350<i>x</i><sup>2</sup><i>y</i><sup>2</sup> + 81 = 0',
    view: { cx: 0, cy: 0, half: 1.45 },
    extras: { label: '28 bitangenti', on: true, lines: () => TROTT_BITANGENTS },
    sheet: {
      challenge: 'Quante rette toccano questa curva in due punti? Prova a contarle prima di accenderle.',
      idea: 'Una quartica liscia ha sempre 28 bitangenti complesse. In questa sono tutte reali: basta avere quattro ovali, il massimo possibile.',
      hood: 'Genere 3, quindi per il teorema di Harnack al più 4 componenti reali. Le 28 bitangenti corrispondono alle 28 theta-caratteristiche dispari. Una bitangente reale può toccare la curva in due punti complessi coniugati, che non si vedono.',
      refs: ['D. Plaumann, B. Sturmfels, C. Vinzant, J. Symbolic Comput. 46 (2011), 712.', 'M. Trott, The Mathematica Journal 7 (1997), 15.'],
    },
  },
  {
    id: 'rosa',
    name: 'Quadrifoglio',
    degree: 6,
    equation: '(x^2 + y^2)^3 = 4 x^2 y^2',
    formula: '<i>r</i> = sin 2θ',
    view: { cx: 0, cy: 0, half: 1.05 },
    branches: () => [sample(0, TAU, 1200, (t) => polar(Math.sin(2 * t), t))],
    points: () => [[0, 0]],
    sheet: {
      challenge: 'Il coefficiente di θ è 2. Perché i petali sono quattro e non due?',
      idea: 'Quando il seno è negativo il raggio punta dalla parte opposta, e disegna due petali in più. In generale <i>r</i> = sin <i>k</i>θ ha 2<i>k</i> petali se <i>k</i> è pari e <i>k</i> se è dispari.',
      hood: 'Sestica di genere 0 con un punto quadruplo nell’origine: due rami tangenti a ciascun asse. L’area dei quattro petali è π/2.',
      refs: ['J. D. Lawrence, <i>A Catalog of Special Plane Curves</i>, Dover (1972).'],
    },
  },
  {
    id: 'astroide',
    name: 'Astroide',
    degree: 6,
    equation: '(x^2 + y^2 - 1)^3 + 27 x^2 y^2 = 0',
    formula: '<i>x</i><sup>2/3</sup> + <i>y</i><sup>2/3</sup> = 1',
    view: { cx: 0, cy: 0, half: 1.2 },
    branches: () => [sample(0, TAU, 1200, (t) => [Math.cos(t) ** 3, Math.sin(t) ** 3])],
    points: () => [[1, 0], [0, 1], [-1, 0], [0, -1]],
    extras: {
      label: 'La scala che scivola', on: true,
      segments: () => sample(0, TAU, 48, (t) => [[Math.cos(t), 0], [0, Math.sin(t)]]).slice(0, -1),
    },
    sheet: {
      challenge: 'Una scala di lunghezza 1 scivola lungo il muro. Che curva sfiora, in tutte le sue posizioni?',
      idea: 'L’inviluppo dei segmenti di lunghezza 1 con gli estremi sui due assi. Nessuno di quei segmenti è la curva, ma tutti le sono tangenti.',
      hood: 'Il segmento <i>x</i>/cos <i>t</i> + <i>y</i>/sin <i>t</i> = 1 tocca in (cos<sup>3</sup><i>t</i>, sin<sup>3</sup><i>t</i>). Sestica con quattro cuspidi reali, lunga 6, di area 3π/8, genere 0.',
      refs: ['J. D. Lawrence, <i>A Catalog of Special Plane Curves</i>, Dover (1972).'],
    },
  },
];

export const getCurve = (id) => CURVES.find((s) => s.id === id) || null;
