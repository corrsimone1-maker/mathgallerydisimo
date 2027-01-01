/** Perché il leopardo ha le macchie (e la punta della coda gli anelli). */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, fitRect } from '../ui/raster.js';
import { createPelt } from './leopard.js';

const SHEET = {
  title: 'Perché il leopardo ha le macchie?',
  challenge: 'La stessa ricetta chimica su una pelle larga e su una coda sottile: viene lo stesso disegno? Guarda crescere le tre forme.',
  idea: 'Bastano due sostanze che reagiscono e si diffondono a velocità diverse. Dove la pelle è larga nascono <b>macchie</b>. Dove è stretta, come in punta alla coda, il disegno può cambiare in una sola direzione, e le macchie diventano <b>anelli</b>. Secondo questo modello esistono animali a macchie con la coda a strisce, ma non animali a strisce con la coda a macchie.',
  hood: [
    '<em>Turing</em> (1952): un equilibrio stabile senza diffusione può diventare instabile con la diffusione, se una sostanza si diffonde molto più in fretta dell’altra.',
    '<em>Qui</em> (Schnakenberg): <i>u<sub>t</sub></i> = Δ<i>u</i> + γ(<i>a</i> − <i>u</i> + <i>u</i><sup>2</sup><i>v</i>), <i>v<sub>t</sub></i> = <i>d</i>Δ<i>v</i> + γ(<i>b</i> − <i>u</i><sup>2</sup><i>v</i>), con <i>a</i> = 0,1, <i>b</i> = 0,9, <i>d</i> = 20. Il colore scuro è dove <i>u</i> è alta.',
    '<em>Perché gli anelli.</em> Crescono solo i modi con numero d’onda in una banda limitata. Su una circonferenza <i>c</i> quelli che girano attorno hanno numero 2π<i>n</i>/<i>c</i>: se <i>c</i> è abbastanza piccola stanno tutti oltre la banda, e restano solo quelli lungo la coda.',
    '<em>È un modello.</em> Disegni di Turing che si muovono sono stati osservati sulla pelle di un pesce angelo (Kondo e Asai, 1995); nei mammiferi il meccanismo molecolare è ancora oggetto di studio.',
  ],
  refs: [
    'A. M. Turing, <i>The chemical basis of morphogenesis</i>, Philosophical Transactions of the Royal Society B 237 (1952), 37–72.',
    'J. D. Murray, <i>A pre-pattern formation mechanism for animal coat markings</i>, Journal of Theoretical Biology 88 (1981), 161–199.',
    'S. Kondo, R. Asai, <i>A reaction–diffusion wave on the skin of the marine angelfish Pomacanthus</i>, Nature 376 (1995), 765–768.',
  ],
};

const SHAPES = {
  'La coda': { N: 48, L: 160, circumference: (y) => 8 + 72 * (1 - y / 159) ** 2, tube: true },
  'Il dorso': { N: 64, L: 64, circumference: () => 64, tube: false },
  'Una coda sottile': { N: 24, L: 160, circumference: () => 8, tube: true },
};
/* la coda si disegna più larga del vero, per vederla */
const WIDEN = 2;
const END = 260;
const FUR = [222, 170, 90];
const SPOT = [50, 30, 15];

export class LeopardLab extends Lab {
  constructor() {
    super({ id: 'leopardo', title: 'Le macchie del leopardo', formula: '<i>u<sub>t</sub></i> = Δ<i>u</i> + γ<i>f</i>(<i>u</i>, <i>v</i>)', sheet: SHEET, parent: '#/idee' });
    this.root.classList.add('wrap-rows');
    this.view = this.panel('panel--section', 'La pelliccia che si forma');
    this.chips = this.row('Forma', Object.keys(SHAPES).map((name) => [name, () => this.choose(name)]));
    this.row('Animale', [['Un altro cucciolo', () => this.born()]]);
    this.control = this.slider('γ', { min: 0.5, max: 0.9, step: 0.1, value: 0.7, label: 'Grandezza delle macchie' }, (g) => {
      this.gamma = g;
      this.start();
    });
    this.readout = this.readoutBox();
    this.gamma = 0.7;
    this.seed = 12345;
    this.choose('La coda');
  }

  choose(name) {
    this.name = name;
    this.chips.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
    this.start();
  }

  born() {
    this.seed += 977;
    this.start();
  }

  start() {
    this.control.output.textContent = it(this.gamma, 1);
    this.shape = SHAPES[this.name];
    this.pelt = null;
    this.map = null;
    this.playing = true;
    this.dirty = true;
  }

  onShow() {
    this.dirty = true;
  }

  tick() {
    this.pelt ??= createPelt({ ...this.shape, gamma: this.gamma, seed: this.seed });
    if (this.playing && this.pelt.time < END) {
      const until = performance.now() + 14;
      do this.pelt.step(8);
      while (performance.now() < until && this.pelt.time < END);
      this.dirty = true;
      const text = this.pelt.time < END ? 'Le due sostanze reagiscono e si diffondono…' : 'Fatto. Ogni cucciolo ha il suo disegno: prova «Un altro cucciolo».';
      if (this.readout.textContent !== text) this.readout.textContent = text;
    }
    if (this.dirty) this.draw();
  }

  /* per ogni pixel: quattro nodi vicini, i pesi e l'ombra del cilindro */
  prepare() {
    const { N, L, circumference, tube } = this.shape;
    const widest = tube ? (Math.max(circumference(0), circumference(L - 1)) / Math.PI) * WIDEN : N;
    const height = Math.min(640, Math.max(320, this.view.canvas.height));
    const width = Math.max(8, Math.round((height * widest) / L));
    const raster = createRaster(width, height);
    const index = new Int32Array(4 * width * height);
    const weight = new Float32Array(3 * width * height);
    for (let py = 0; py < height; py++) {
      const s = ((py + 0.5) / height) * L - 0.5;
      const y0 = Math.max(0, Math.min(L - 1, Math.floor(s)));
      const y1 = Math.min(L - 1, y0 + 1);
      const radius = tube ? ((circumference(Math.max(0, Math.min(L - 1, s))) / (2 * Math.PI)) * WIDEN * width) / widest : width / 2;
      for (let px = 0; px < width; px++) {
        const k = py * width + px;
        const t = (px + 0.5 - width / 2) / radius;
        if (Math.abs(t) >= 1) {
          weight[3 * k + 2] = -1;
          continue;
        }
        const angle = tube ? Math.asin(t) / (2 * Math.PI) + 0.5 : (t + 1) / 2;
        const c = angle * N - 0.5;
        const x0 = ((Math.floor(c) % N) + N) % N;
        const x1 = (x0 + 1) % N;
        index.set([y0 * N + x0, y0 * N + x1, y1 * N + x0, y1 * N + x1], 4 * k);
        weight.set([c - Math.floor(c), Math.max(0, Math.min(1, s - y0)), tube ? 0.4 + 0.6 * Math.sqrt(1 - t * t) : 1], 3 * k);
      }
    }
    this.map = { raster, index, weight, canvas: this.view.canvas.height };
  }

  draw() {
    const { g, canvas } = this.view;
    if (!canvas.width || !this.pelt) return;
    this.dirty = false;
    if (!this.map || this.map.canvas !== canvas.height) this.prepare();
    const { raster, index, weight } = this.map;
    const { u } = this.pelt;
    for (let k = 0; k < raster.width * raster.height; k++) {
      const shade = weight[3 * k + 2];
      if (shade < 0) {
        raster.data[4 * k + 3] = 0;
        continue;
      }
      const a = weight[3 * k];
      const b = weight[3 * k + 1];
      const value = (u[index[4 * k]] * (1 - a) + u[index[4 * k + 1]] * a) * (1 - b) + (u[index[4 * k + 2]] * (1 - a) + u[index[4 * k + 3]] * a) * b;
      const m = Math.max(0, Math.min(1, (value - 1.15) / 0.5));
      for (let i = 0; i < 3; i++) raster.data[4 * k + i] = (FUR[i] + (SPOT[i] - FUR[i]) * m) * shade;
      raster.data[4 * k + 3] = 255;
    }
    g.clearRect(0, 0, canvas.width, canvas.height);
    const [x, y, w, h] = fitRect(canvas, raster.width, raster.height, 10 * this.scale);
    raster.draw(g, x, y, w, h);
  }
}
