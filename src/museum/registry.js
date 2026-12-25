/**
 * Il registro del museo: ogni sala è una voce. Per aprire un nuovo padiglione basta
 * passare open a true, dargli una route e un modulo di vista (vedi CLAUDE.md).
 */
import { drawStandardMap, drawChambers, drawStadium, drawCatMap, drawKapitza, drawHenon, drawLorenz, drawEight, drawBurrau, drawLagrange, drawAlpha, drawKozai } from './covers.js';

export const HALLS = [
  {
    id: 'dinamica',
    room: 'Sala I',
    title: 'Sistemi dinamici',
    blurb: 'La mappa standard, le curve di Moser e la soglia oltre la quale si rompe l’ultimo toro.',
    open: true,
    route: '#/dinamica',
    cover: { draw: drawStandardMap, live: 'map' },
  },
  {
    id: 'superfici',
    room: 'Sala II',
    title: 'Curve e superfici',
    blurb: 'Coniche, cubiche, quadriche, singolarità: equazioni da esplorare, ruotare e deformare.',
    open: true,
    route: '#/superfici',
    cover: { surface: 'clebsch', live: 'surface' },
  },
  {
    id: 'celeste',
    room: 'Sala III',
    title: 'Meccanica celeste',
    blurb: 'Il problema dei tre corpi: coreografie, caos ed espulsioni.',
    open: true,
    route: '#/celeste',
    cover: { draw: drawEight, live: 'orbit' },
  },
  {
    id: 'termodinamica',
    room: 'Sala IV',
    title: 'Meccanica statistica',
    blurb: 'Il diavoletto di Maxwell: entropia, informazione e una porta che sceglie.',
    open: false,
    cover: { draw: drawChambers, live: 'chambers' },
  },
];

/** Le opere della sala dei sistemi dinamici: card rettangolari, come nella galleria delle superfici. */
export const DYNAMICS = [
  {
    id: 'standard',
    title: 'Mappa standard',
    formula: '<i>p</i>′ = <i>p</i> + <i>K</i> sin <i>q</i>',
    blurb: 'Curve di Moser, isole di risonanza e il criterio di Greene.',
    open: true,
    draw: drawStandardMap,
  },
  {
    id: 'gatto',
    title: 'Gatto di Arnold',
    formula: '(<i>x, y</i>) ↦ (2<i>x</i> + <i>y</i>, <i>x</i> + <i>y</i>)',
    blurb: 'Un’immagine che si distrugge e poi ritorna.',
    open: true,
    draw: drawCatMap,
  },
  {
    id: 'biliardi',
    title: 'Biliardi',
    formula: '(<i>s</i>, cos φ) ↦ (<i>s</i>′, cos φ′)',
    blurb: 'Ellisse, stadio, fungo, L, Sinai: la forma del tavolo decide il destino.',
    open: true,
    draw: drawStadium,
  },
  {
    id: 'henon',
    title: 'Hénon–Heiles',
    formula: '<i>V</i> = (<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)/2 + <i>x</i><sup>2</sup><i>y</i> − <i>y</i><sup>3</sup>/3',
    blurb: 'Dalle stelle di una galassia al caos, fino alla soglia di fuga.',
    open: true,
    draw: drawHenon,
  },
  {
    id: 'doppio',
    title: 'Pendolo doppio',
    formula: '(θ<sub>1</sub>, θ<sub>2</sub>) ↦ <i>t</i> del primo giro',
    blurb: 'Una mappa frattale: ogni punto è un pendolo, il colore il suo destino.',
    open: true,
    draw: () => 'assets/covers/pendolo-doppio.png',
  },
  {
    id: 'kapitza',
    title: 'Pendolo di Kapitza',
    formula: 'ℓ θ″ = (<i>g</i> − <i>aω</i><sup>2</sup> cos <i>ωt</i>) sin θ',
    blurb: 'Vibrare in fretta per restare in piedi.',
    open: true,
    draw: drawKapitza,
  },
  {
    id: 'attrattori',
    title: 'Attrattori strani',
    formula: 'Lorenz · Thomas · Aizawa',
    blurb: '150 punti vicinissimi, stirati e ripiegati per sempre.',
    open: true,
    draw: drawLorenz,
  },
];

/** Le opere della sala di meccanica celeste. */
export const CELESTIAL = [
  {
    id: 'otto',
    title: 'Figura a otto',
    formula: 'tre masse, una sola curva',
    blurb: 'La coreografia di Moore, Chenciner e Montgomery.',
    open: true,
    draw: drawEight,
  },
  {
    id: 'burrau',
    title: 'Triangolo di Burrau',
    formula: 'masse 3, 4, 5',
    blurb: 'Partono ferme: una di loro non resterà.',
    open: true,
    draw: drawBurrau,
  },
  {
    id: 'lagrange',
    title: 'Punti di Lagrange',
    formula: 'L<sub>1</sub> … L<sub>5</sub>',
    blurb: 'Cinque parcheggi nello spazio, e solo due possono essere stabili.',
    open: true,
    draw: drawLagrange,
  },
  {
    id: 'alfa',
    title: 'α Centauri',
    formula: '<i>a</i><sub>out</sub> ≫ <i>a</i><sub>in</sub>',
    blurb: 'Tre soli veri: perché non sono caotici, e quando lo diventerebbero.',
    open: true,
    draw: drawAlpha,
  },
  {
    id: 'kozai',
    title: 'Kozai–Lidov',
    formula: '<i>e</i> ⇄ <i>i</i>',
    blurb: 'Oltre i 39°, un cerchio diventa un ago e torna cerchio.',
    open: true,
    draw: drawKozai,
  },
  {
    id: 'espulsione',
    title: 'Tempo di espulsione',
    formula: '(<i>x, y</i>) ↦ <i>t</i>',
    blurb: 'Tutti i triangoli in un colpo: quanto dura ciascuno.',
    open: true,
    draw: () => 'assets/covers/espulsione.png',
  },
];
