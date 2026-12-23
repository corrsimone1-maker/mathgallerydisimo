/**
 * Il registro del museo: ogni sala è una voce. Per aprire un nuovo padiglione basta
 * passare open a true, dargli una route e un modulo di vista (vedi CLAUDE.md).
 */
import { drawStandardMap, drawChambers, drawStadium, drawCatMap, drawKapitza } from './covers.js';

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
    title: 'Superfici algebriche',
    blurb: 'Quadriche, cubiche, singolarità: tredici equazioni da ruotare, sezionare e deformare.',
    open: true,
    route: '#/superfici',
    cover: { surface: 'clebsch', live: 'surface' },
  },
  {
    id: 'termodinamica',
    room: 'Sala III',
    title: 'Meccanica statistica',
    blurb: 'Il diavoletto di Maxwell: entropia, informazione e una porta che sceglie.',
    open: false,
    cover: { draw: drawChambers, live: 'chambers' },
  },
];

/** Le opere della sala dei sistemi dinamici. */
export const DYNAMICS = [
  {
    id: 'standard',
    title: 'Mappa standard',
    blurb: 'Curve di Moser, isole di risonanza e il criterio di Greene.',
    open: true,
    draw: drawStandardMap,
  },
  { id: 'biliardi', title: 'Biliardi', blurb: 'Ellisse, stadio, fungo: la forma del tavolo decide il destino.', open: false, draw: drawStadium },
  { id: 'gatto', title: 'Gatto di Arnold', blurb: 'Un’immagine che si distrugge e poi ritorna.', open: false, draw: drawCatMap },
  { id: 'kapitza', title: 'Pendolo di Kapitza', blurb: 'Vibrare in fretta per restare in piedi.', open: false, draw: drawKapitza },
];
