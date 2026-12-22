/**
 * Il registro del museo: ogni sala è una voce. Per aprire un nuovo padiglione basta
 * passare open a true, dargli una route e un modulo di vista (vedi ROADMAP.md).
 */
import { drawStandardMap, drawChambers } from './covers.js';

export const HALLS = [
  {
    id: 'superfici',
    title: 'Superfici algebriche',
    blurb: 'Quadriche, cubiche, singolarità: tredici equazioni da ruotare, sezionare e deformare.',
    open: true,
    route: '#/superfici',
    cover: { surface: 'clebsch' },
  },
  {
    id: 'dinamica',
    title: 'Sistemi dinamici',
    blurb: 'Curve invarianti di Moser, la mappa standard, il gatto di Arnold.',
    open: false,
    cover: { draw: drawStandardMap },
  },
  {
    id: 'termodinamica',
    title: 'Meccanica statistica e termodinamica',
    blurb: 'Il diavoletto di Maxwell: entropia, informazione e una porta che sceglie.',
    open: false,
    cover: { draw: drawChambers },
  },
];
