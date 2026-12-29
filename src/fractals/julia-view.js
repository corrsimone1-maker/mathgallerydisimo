/** Mandelbrot e Julia affiancati: si trascina c a sinistra e a destra cambia l’insieme. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { escape, mandel, criticalOrbit, cardioid } from './julia.js';

const SHEET = {
  title: 'Un atlante di frattali',
  challenge: 'Ogni punto <i>c</i> del disegno a sinistra è un intero frattale a destra. Trascina il dito: quando <i>c</i> esce dalla figura scura, l’insieme di Julia va in frantumi. Perché proprio lì?',
  idea: 'Basta seguire un solo punto, lo 0. Se la sua orbita resta limitata, l’insieme di Julia è tutto d’un pezzo; se scappa, si sbriciola in una polvere di Cantor. L’insieme di Mandelbrot è la mappa dei <i>c</i> del primo tipo.',
  hood: [
    '<em>Definizioni.</em> <i>f<sub>c</sub></i>(<i>z</i>) = <i>z</i><sup>2</sup> + <i>c</i>. L’insieme di Julia pieno <i>K<sub>c</sub></i> è formato dai punti con orbita limitata; l’insieme di Julia <i>J<sub>c</sub></i> è il suo bordo.',
    '<em>Dicotomia di Fatou e Julia.</em> Lo 0 è l’unico punto critico. <i>K<sub>c</sub></i> è connesso se l’orbita di 0 è limitata, altrimenti è un insieme di Cantor. Douady e Hubbard hanno dimostrato che anche l’insieme di Mandelbrot è connesso.',
    '<em>Componenti.</em> Il cardioide <i>c</i> = λ/2 − λ<sup>2</sup>/4, |λ| < 1, raccoglie i parametri con un punto fisso attrattivo; il disco |<i>c</i> + 1| < 1/4 quelli con un ciclo attrattivo di periodo 2. Che l’insieme di Mandelbrot sia localmente connesso è una congettura aperta (MLC).',
    '<em>Cosa calcola il computer.</em> Si fa un numero finito di iterazioni: un punto disegnato come «dentro» potrebbe scappare più tardi. I colori fuori misurano quanto presto l’orbita scappa.',
  ],
  refs: [
    'G. Julia, J. Math. Pures Appl. 8 (1918), 47–245.',
    'P. Fatou, Bull. Soc. Math. France 47–48 (1919–1920).',
    'A. Douady, J. H. Hubbard, C. R. Acad. Sci. Paris 294 (1982), 123–126.',
    'B. Mandelbrot, Ann. New York Acad. Sci. 357 (1980), 249–259.',
    'M. Shishikura, Ann. of Math. 147 (1998), 225–267.',
  ],
};

const PRESETS = [
  ['Coniglio', -0.122561, 0.744862],
  ['Basilica', -1, 0],
  ['Dendrite', 0, 1],
  ['Siegel', -0.390541, -0.586788],
  ['Polvere', 0.36, 0.55],
];

const STOPS = [[30, 56, 108], [96, 156, 205], [238, 221, 176], [190, 102, 74], [60, 40, 90], [30, 56, 108]];
const LUT = Array.from({ length: 512 }, (_, i) => {
  const t = (i / 512) * (STOPS.length - 1);
  const k = Math.floor(t);
  return STOPS[k].map((v, j) => Math.round(v + (t - k) * (STOPS[k + 1][j] - v)));
});
const INK = [7, 10, 19];
const INSIDE = [4, 5, 11];

function paint(data, at, mu) {
  let colour = INSIDE;
  if (mu >= 0) {
    const s = Math.sqrt(Math.max(0, mu)) / 2.4;
    colour = s < 1 ? INK.map((v, j) => v + s * (LUT[0][j] - v)) : LUT[Math.floor((s - 1) * 190) % 512];
  }
  data[at] = colour[0];
  data[at + 1] = colour[1];
  data[at + 2] = colour[2];
}

/* disegno progressivo: prima a blocchi di 4 pixel, poi di 2, poi pieno, senza bloccare la pagina */
class Painting {
  constructor(value) {
    this.value = value;
    this.queue = [];
    this.shown = null;
  }

  restart(width, height, view) {
    this.size = [width, height];
    this.view = view;
    this.queue = [4, 2, 1];
    this.job = null;
  }

  /* passa ms millisecondi a calcolare; dà vero se c’è un’immagine nuova */
  work(ms) {
    const end = performance.now() + ms;
    let fresh = false;
    while (this.queue.length) {
      const block = this.queue[0];
      const [width, height] = this.size;
      this.job ??= { raster: createRaster(Math.ceil(width / block), Math.ceil(height / block)), row: 0 };
      const { raster } = this.job;
      const { x, y, unit, iterations } = this.view;
      while (this.job.row < raster.height) {
        const j = this.job.row++;
        const im = y - ((j + 0.5) * block - height / 2) * unit;
        for (let i = 0; i < raster.width; i++) {
          const re = x + ((i + 0.5) * block - width / 2) * unit;
          paint(raster.data, 4 * (j * raster.width + i), this.value(re, im, iterations));
        }
        /* il primo passaggio si fa tutto in una volta: segue il dito senza strappi */
        if (block < 4 && performance.now() > end) return fresh;
      }
      this.shown = { raster, block };
      this.job = null;
      this.queue.shift();
      fresh = true;
      if (performance.now() > end) break;
    }
    return fresh;
  }

  draw(g) {
    if (!this.shown) return;
    const { raster, block } = this.shown;
    raster.draw(g, 0, 0, raster.width * block, raster.height * block, block > 1);
  }
}

const HOME = { x: -0.65, y: 0, span: 2.7 };

export class JuliaLab extends Lab {
  constructor() {
    super({ id: 'julia', title: 'Mandelbrot e Julia', formula: '<i>z</i> ↦ <i>z</i><sup>2</sup> + <i>c</i>', sheet: SHEET, parent: '#/frattali' });
    this.map = this.panel('panel--section panel--plot', 'Insieme di Mandelbrot: trascina per scegliere c');
    this.set = this.panel('panel--section panel--plot', 'Insieme di Julia del c scelto');
    this.map.canvas.style.cursor = 'crosshair';
    this.presets = this.row('Esempi', PRESETS.map(([label, x, y]) => [label, () => {
      this.turning = false;
      this.zoom = { ...HOME };
      this.choose(x, y);
      this.repaintMap();
    }]));
    const [turn, orbit] = this.row('Animazione', [
      ['Giro del cardioide', () => { this.turning = !this.turning; this.sync(); }],
      ['Orbita di 0', () => { this.orbit = !this.orbit; this.sync(); this.draw(); }],
    ]);
    [this.turnButton, this.orbitButton] = [turn, orbit];
    this.row('Mappa', [
      ['Ingrandisci su c', () => { this.zoom = { x: this.c[0], y: this.c[1], span: this.zoom.span / 4 }; this.repaintMap(); }],
      ['Tutta', () => { this.zoom = { ...HOME }; this.repaintMap(); }],
    ]);
    this.readout = this.readoutBox();
    this.zoom = { ...HOME };
    this.theta = 2.2;
    this.orbit = false;
    this.turning = false;
    this.mandelbrot = new Painting((re, im, n) => mandel(re, im, n));
    this.julia = new Painting((re, im, n) => escape(re, im, this.c[0], this.c[1], n));
    onDrag(this.map.canvas, ([px, py]) => {
      this.turning = false;
      const { x, y, unit } = this.mapView();
      const { width, height } = this.map.canvas;
      this.choose(x + (px - width / 2) * unit, y - (py - height / 2) * unit);
    });
    this.choose(PRESETS[0][1], PRESETS[0][2]);
  }

  onShow() { this.sync(); }

  onHide() { this.turning = false; }

  mapView() {
    const { width, height } = this.map.canvas;
    const { x, y, span } = this.zoom;
    const unit = Math.max(span / width, (0.87 * span) / height);
    const iterations = Math.min(1500, Math.round(160 + 70 * Math.log2(HOME.span / span)));
    return { x, y, unit, iterations };
  }

  repaintMap() {
    const { width, height } = this.map.canvas;
    if (width) this.mandelbrot.restart(width, height, this.mapView());
  }

  repaintSet() {
    const { width, height } = this.set.canvas;
    if (width) this.julia.restart(width, height, { x: 0, y: 0, unit: Math.max(3.4 / width, 2.7 / height), iterations: 220 });
  }

  choose(x, y) {
    this.c = [x, y];
    this.fate = criticalOrbit(x, y);
    this.repaintSet();
    this.sync();
  }

  sync() {
    if (!this.c) return;
    const [x, y] = this.c;
    this.turnButton?.setAttribute('aria-pressed', String(this.turning));
    this.orbitButton?.setAttribute('aria-pressed', String(this.orbit));
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i][1] === x && PRESETS[i][2] === y)));
    const c = `<i>c</i> = ${it(x, 3)} ${y < 0 ? '−' : '+'} ${it(Math.abs(y), 3)}<i>i</i>`;
    const { escapes, period } = this.fate;
    let verdict;
    if (escapes) verdict = `lo 0 scappa (passo ${escapes}): Julia è una polvere di Cantor.`;
    else if (period) verdict = `lo 0 va verso un ciclo attrattivo di periodo ${period}: Julia è connesso.`;
    else verdict = 'dopo 3000 passi lo 0 è ancora limitato: Julia risulta connesso (verifica numerica).';
    this.readout.innerHTML = `<span class="math">${c}: ${verdict}</span>`;
  }

  draw() {
    if (!this.open) return;
    const { canvas } = this.map;
    if (canvas.width && String(this.mandelbrot.size) !== String([canvas.width, canvas.height])) this.repaintMap();
    const other = this.set.canvas;
    if (other.width && String(this.julia.size) !== String([other.width, other.height])) this.repaintSet();
    this.mandelbrot.work(0);
    this.julia.work(0);
    this.drawMap();
    this.drawSet();
  }

  drawMap() {
    const { g, canvas } = this.map;
    if (!canvas.width) return;
    this.mandelbrot.draw(g);
    const { x, y, unit } = this.mapView();
    const s = this.scale;
    const px = canvas.width / 2 + (this.c[0] - x) / unit;
    const py = canvas.height / 2 - (this.c[1] - y) / unit;
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.arc(px, py, 7 * s, 0, 2 * Math.PI);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      g.moveTo(px + 7 * s * dx, py + 7 * s * dy);
      g.lineTo(px + 13 * s * dx, py + 13 * s * dy);
    }
    g.stroke();
  }

  drawSet() {
    const { g, canvas } = this.set;
    if (!canvas.width) return;
    this.julia.draw(g);
    if (!this.orbit || !this.julia.view) return;
    const { unit } = this.julia.view;
    const at = (x, y) => [canvas.width / 2 + x / unit, canvas.height / 2 - y / unit];
    let [x, y] = [0, 0];
    const points = [at(0, 0)];
    for (let n = 0; n < 60 && x * x + y * y < 16; n++) {
      [x, y] = [x * x - y * y + this.c[0], 2 * x * y + this.c[1]];
      points.push(at(x, y));
    }
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = this.scale;
    g.beginPath();
    points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p));
    g.stroke();
    points.forEach(([px, py], i) => {
      g.fillStyle = i ? '#ffdd8c' : '#ff8f70';
      g.beginPath();
      g.arc(px, py, (i ? 2.6 : 4.5) * this.scale, 0, 2 * Math.PI);
      g.fill();
    });
  }

  tick(dt) {
    if (this.turning) {
      this.theta += 0.35 * dt;
      this.choose(...cardioid(this.theta, 1.015));
      this.julia.work(0);
      this.drawMap();
      this.drawSet();
      return;
    }
    const map = this.mandelbrot.work(8);
    const set = this.julia.work(map ? 2 : 10);
    if (map) this.drawMap();
    if (set || map) this.drawSet();
    /* senza nuovi calcoli resta da ridisegnare il mirino */
    const key = this.c.join();
    if (key !== this.marked) {
      this.marked = key;
      this.drawMap();
      this.drawSet();
    }
  }
}
