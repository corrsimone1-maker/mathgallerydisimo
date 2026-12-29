/** Gray–Scott: si tocca per seminare e i disegni crescono da soli. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { createField, seed, step } from './gray-scott.js';

const SHEET = {
  title: 'Due sostanze, infiniti disegni',
  challenge: 'Tocca lo schermo e semina. Con gli stessi due ingredienti e le stesse leggi compaiono coralli, cellule che si dividono, labirinti, fori: cambiano solo due numeri. Spostali mentre il disegno è vivo.',
  idea: 'La sostanza <i>v</i> si riproduce consumando <i>u</i>. <i>u</i> arriva da fuori e diffonde più in fretta di <i>v</i>: attorno a ogni macchia il nutrimento si esaurisce, e la macchia può crescere solo allontanandosi. Attivazione a corto raggio, inibizione a lungo raggio.',
  hood: [
    '<i>u<sub>t</sub></i> = <i>D<sub>u</sub></i>Δ<i>u</i> − <i>uv</i><sup>2</sup> + <i>F</i>(1 − <i>u</i>), &nbsp; <i>v<sub>t</sub></i> = <i>D<sub>v</sub></i>Δ<i>v</i> + <i>uv</i><sup>2</sup> − (<i>F</i> + <i>k</i>)<i>v</i>, con <i>D<sub>u</sub></i> ≈ 2<i>D<sub>v</sub></i> su un toro.',
    '<em>Turing</em> (1952) mostrò che la diffusione può rendere instabile uno stato uniforme stabile. Attenzione: qui lo stato <i>u</i> = 1, <i>v</i> = 0 è linearmente stabile per ogni scelta dei parametri, perciò serve un seme di ampiezza finita. Molti di questi disegni nascono lontano dall’equilibrio e non dall’instabilità lineare.',
    '<em>La mappa dei parametri</em> (<i>F</i>, <i>k</i>) di Pearson (1993) classifica i comportamenti: macchie, strisce, onde, caos.',
    'Qui: Eulero esplicito, passo di griglia e di tempo unitari, laplaciano a cinque punti.',
  ],
  refs: [
    'A. M. Turing, Phil. Trans. R. Soc. B 237 (1952), 37–72.',
    'P. Gray, S. K. Scott, Chem. Eng. Sci. 39 (1984), 1087–1097.',
    'J. E. Pearson, Science 261 (1993), 189–192.',
  ],
};

const PRESETS = [
  ['Coralli', 0.0545, 0.062],
  ['Mitosi', 0.0367, 0.0649],
  ['Labirinto', 0.029, 0.057],
  ['Macchie', 0.03, 0.0625],
  ['Fori', 0.039, 0.058],
  ['Caos', 0.018, 0.051],
];

/* dal fondo alla cresta: inchiostro, petrolio, ottone, avorio */
const STOPS = [[0, 9, 13, 27], [0.12, 28, 52, 92], [0.24, 46, 128, 134], [0.34, 214, 178, 106], [0.45, 250, 241, 214]];
const PALETTE = new Uint8Array(3 * 256);
for (let i = 0; i < 256; i++) {
  const t = (i / 255) * 0.45;
  let n = 1;
  while (n < STOPS.length - 1 && STOPS[n][0] < t) n++;
  const [a, b] = [STOPS[n - 1], STOPS[n]];
  const s = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  for (let c = 0; c < 3; c++) PALETTE[3 * i + c] = a[c + 1] + s * (b[c + 1] - a[c + 1]);
}

const CELLS = 40000;

export class GrayScottLab extends Lab {
  constructor() {
    super({ id: 'reazione', title: 'Reazione e diffusione', formula: '<i>U</i> + 2<i>V</i> → 3<i>V</i>', sheet: SHEET, parent: '#/statistica' });
    this.board = this.panel('panel--section panel--plot', 'La piastra: tocca per seminare');
    this.board.canvas.style.cursor = 'crosshair';
    this.presets = this.row('Disegni', PRESETS.map(([label, F, k], i) => [label, () => this.preset(i)]));
    this.F = this.slider('<i>F</i>', { min: 0.01, max: 0.09, step: 0.0005, value: 0.0545, label: 'Alimentazione F' }, () => this.sync(-1));
    this.k = this.slider('<i>k</i>', { min: 0.045, max: 0.07, step: 0.0001, value: 0.062, label: 'Rimozione k' }, () => this.sync(-1));
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(this.index); }],
      ['Semina a caso', () => this.scatter(8)],
      ['Svuota', () => { this.clear(); this.draw(); }],
    ]);
    onDrag(this.board.canvas, ([x, y]) => {
      const { field } = this;
      if (!field) return;
      seed(field, Math.floor((x / this.board.canvas.width) * field.width), Math.floor((y / this.board.canvas.height) * field.height), 4);
      this.draw();
    });
    this.index = 0;
  }

  onShow() { this.sync(this.index); }

  /* la piastra ha le proporzioni del riquadro, con circa lo stesso numero di celle ovunque */
  resize() {
    const { box } = this.board;
    if (box.clientWidth && box.clientHeight) {
      const ratio = box.clientWidth / box.clientHeight;
      const width = Math.round(Math.sqrt(CELLS * ratio));
      const height = Math.round(width / ratio);
      if (!this.field || Math.abs(this.field.width - width) > 3 || Math.abs(this.field.height - height) > 3) {
        this.field = createField(width, height);
        this.raster = createRaster(width, height);
        this.scatter(10);
        /* un inizio già cresciuto, per non mostrare una piastra quasi vuota */
        step(this.field, ...this.values(), 500);
      }
    }
    super.resize();
  }

  values() {
    return [+this.F.input.value, +this.k.input.value];
  }

  scatter(n) {
    const { field } = this;
    for (let i = 0; i < n; i++) seed(field, Math.floor(Math.random() * field.width), Math.floor(Math.random() * field.height), 4);
    this.draw();
  }

  clear() {
    this.field = createField(this.field.width, this.field.height);
  }

  preset(i) {
    const [, F, k] = PRESETS[i];
    this.F.input.value = F;
    this.k.input.value = k;
    this.sync(i);
    if (this.field) {
      this.clear();
      this.scatter(10);
    }
  }

  sync(index) {
    this.index = index;
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    const [F, k] = this.values();
    this.F.output.textContent = it(F, 4);
    this.k.output.textContent = it(k, 4);
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
  }

  draw() {
    const { g, canvas } = this.board;
    if (!this.open || !canvas.width || !this.field) return;
    const { data } = this.raster;
    const { v } = this.field;
    for (let i = 0; i < v.length; i++) {
      const c = 3 * Math.min(255, Math.floor((v[i] / 0.45) * 255));
      data[4 * i] = PALETTE[c];
      data[4 * i + 1] = PALETTE[c + 1];
      data[4 * i + 2] = PALETTE[c + 2];
    }
    this.raster.draw(g, 0, 0, canvas.width, canvas.height);
  }

  tick() {
    if (!this.playing || !this.field) return;
    /* quanti passi: quanti ne stanno in circa 9 ms */
    const start = performance.now();
    do step(this.field, ...this.values(), 4);
    while (performance.now() - start < 9);
    this.draw();
  }
}
