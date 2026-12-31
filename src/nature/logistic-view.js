/** I conigli che impazziscono: la mappa logistica e il suo diagramma di biforcazione. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { series, period, attractor, THRESHOLDS } from './logistic.js';

const SHEET = {
  title: 'Una regola semplice, un futuro imprevedibile',
  challenge: 'Ogni anno i conigli si moltiplicano, ma se sono troppi manca il cibo. Con <i>x</i> la popolazione (1 = il massimo possibile), l’anno dopo è <i>r x</i> (1 − <i>x</i>). Alza la fertilità <i>r</i>: che cosa ti aspetti che succeda?',
  idea: 'Fino a <i>r</i> = 3 la popolazione si assesta su un numero. Poi comincia ad alternare fra <b>due</b> valori, poi quattro, poi otto, sempre più in fretta, finché da circa 3,57 non si ripete più: è il <b>caos</b>. E dentro il caos riappaiono isole di ordine, ciascuna con una copia in piccolo di tutto il disegno.',
  hood: [
    '<em>Le soglie.</em> Periodo 2 da <i>r</i> = 3, periodo 4 da 1 + √6 ≈ 3,449, accumulo dei raddoppi a <i>r</i><sub>∞</sub> ≈ 3,5699, nascita del periodo 3 a 1 + √8 ≈ 3,828.',
    '<em>Feigenbaum.</em> Le distanze fra un raddoppio e il successivo si riducono ogni volta di un fattore che tende a δ ≈ 4,669. Lo stesso numero compare in tutta una classe di mappe con un solo massimo quadratico: è <b>universale</b>.',
    '<em>Periodo tre implica caos</em> (Li e Yorke 1975): per una mappa continua di un intervallo, se c’è un’orbita di periodo 3 ce ne sono di ogni periodo. È un caso del teorema di Sharkovskii.',
    '<em>Mandelbrot.</em> Con il cambio di variabile <i>z</i> = <i>r</i>(½ − <i>x</i>) la mappa diventa <i>z</i><sup>2</sup> + <i>c</i>, con <i>c</i> = (<i>r</i>/2)(1 − <i>r</i>/2): questo diagramma racconta che cosa succede lungo l’asse reale dell’insieme di Mandelbrot.',
  ],
  refs: [
    'R. M. May, Nature 261 (1976), 459.',
    'M. J. Feigenbaum, J. Stat. Phys. 19 (1978), 25.',
    'T.-Y. Li, J. A. Yorke, Amer. Math. Monthly 82 (1975), 985.',
  ],
};

const VIEWS = {
  Tutto: { r: [2.5, 4], x: [0, 1] },
  'I raddoppi': { r: [3.4, 3.6], x: [0.3, 0.92] },
  'Dentro il caos': { r: [3.8275, 3.8575], x: [0.43, 0.57] },
};
const PRESETS = [['Si assesta', 2.8], ['Due valori', 3.2], ['Quattro', 3.5], ['Caos', 3.9], ['Periodo 3', 3.832]];
const YEARS = 60;

export class LogisticLab extends Lab {
  constructor() {
    super({ id: 'conigli', title: 'I conigli che impazziscono', formula: '<i>x</i>′ = <i>r x</i> (1 − <i>x</i>)', sheet: SHEET });
    this.root.classList.add('wrap-rows', 'stack');
    this.years = this.panel('panel--section panel--plot', 'La popolazione anno per anno');
    this.map = this.panel('panel--section panel--wide', 'Diagramma di biforcazione: trascina per scegliere la fertilità');
    this.r = 2.8;
    this.twin = false;
    this.sliderBox = this.slider('<i>r</i>', { min: 2.5, max: 4, step: 0.001, value: 2.8, label: 'Fertilità r' }, (v) => this.setR(v, false));
    this.presets = this.row('Casi notevoli', PRESETS.map(([label, r]) => [label, () => this.setR(r)]));
    this.views = this.row('Inquadratura', Object.keys(VIEWS).map((name) => [name, () => this.setView(name)]));
    const [twin] = this.row('Azioni', [
      ['Due partenze quasi uguali', () => this.setTwin(!this.twin)],
      ['Ridisegna', () => this.setView(this.name)],
    ]);
    this.twinButton = twin;
    this.twinButton.setAttribute('aria-pressed', 'false');
    this.readout = this.readoutBox();
    onDrag(this.map.canvas, ([x]) => {
      const [a, b] = VIEWS[this.name].r;
      this.setR(a + (b - a) * Math.min(1, Math.max(0, x / this.map.canvas.width)));
    });
    this.name = 'Tutto';
  }

  onShow() {
    this.setView(this.name);
    this.setR(this.r);
  }

  setTwin(on) {
    this.twin = on;
    this.twinButton.setAttribute('aria-pressed', String(on));
    this.setR(this.r);
  }

  setView(name) {
    this.name = name;
    this.views.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(VIEWS)[i] === name)));
    this.column = 0;
    this.sheetCanvas = null;
    const [a, b] = VIEWS[name].r;
    if (this.r < a || this.r > b) this.setR((a + b) / 2);
    this.dirty = true;
  }

  setR(r, move = true) {
    this.r = Math.min(4, Math.max(2.5, r));
    if (move) this.sliderBox.input.value = this.r;
    this.sliderBox.output.textContent = it(this.r, 3);
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(Math.abs(PRESETS[i][1] - this.r) < 5e-4)));
    this.age = 0;
    const p = period(this.r);
    const what = p === 1 ? 'la popolazione si assesta su un solo valore' : p ? `alla lunga si ripete ogni ${p} anni` : this.r > THRESHOLDS.chaos ? 'non si vede più nessuna ripetizione: caos' : 'si ripete con un periodo lunghissimo';
    this.readout.textContent = `Con r = ${it(this.r, 3)} ${what}.${this.twin ? ' In azzurro una partenza diversa di un decimillesimo.' : ''}`;
    this.dirty = true;
  }

  tick(dt) {
    this.age += dt;
    if (this.column < this.map.canvas.width) this.develop(14);
    else if (!this.dirty && (!this.playing || this.age * 22 > YEARS + 2)) return;
    this.draw();
  }

  resize() {
    this.column = 0;
    this.sheetCanvas = null;
    super.resize();
  }

  /* il diagramma si calcola colonna per colonna, da sinistra a destra */
  develop(ms) {
    const { width, height } = this.map.canvas;
    if (!width) return;
    if (!this.sheetCanvas) {
      this.sheetCanvas = document.createElement('canvas');
      this.sheetCanvas.width = width;
      this.sheetCanvas.height = height;
      this.column = 0;
    }
    const g = this.sheetCanvas.getContext('2d');
    const { r: [a, b], x: [lo, hi] } = VIEWS[this.name];
    const s = this.scale;
    const end = performance.now() + ms;
    g.fillStyle = 'rgba(234,215,166,0.34)';
    let done = 0;
    while (this.column < width && done < width / 90 && performance.now() < end) {
      const r = a + ((b - a) * (this.column + 0.5)) / width;
      for (const x of attractor(r, 420, 700)) {
        if (x >= lo && x <= hi) g.fillRect(this.column, height - ((x - lo) / (hi - lo)) * height, 1, s * 0.8);
      }
      this.column++;
      done++;
    }
  }

  draw() {
    this.dirty = false;
    this.drawYears();
    this.drawMap();
  }

  drawYears() {
    const { g, canvas } = this.years;
    const { width, height } = canvas;
    const s = this.scale;
    const X = (n) => 12 * s + (n / (YEARS - 1)) * (width - 24 * s);
    const Y = (x) => height - 10 * s - x * (height - 34 * s);
    g.clearRect(0, 0, width, height);
    const shown = this.playing ? Math.min(YEARS, 1 + this.age * 22) : YEARS;
    const draw = (x0, colour) => {
      const values = series(this.r, x0, Math.floor(shown));
      g.strokeStyle = colour;
      g.globalAlpha = 0.5;
      g.lineWidth = 1.2 * s;
      g.beginPath();
      values.forEach((x, n) => g.lineTo(X(n), Y(x)));
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = colour;
      values.forEach((x, n) => {
        g.beginPath();
        g.arc(X(n), Y(x), 2.6 * s, 0, 2 * Math.PI);
        g.fill();
      });
    };
    if (this.twin) draw(0.2001, '#7ec4e8');
    draw(0.2, '#ead7a6');
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.fillText(`popolazione in ${YEARS} anni`, 8 * s, 15 * s);
  }

  drawMap() {
    const { g, canvas } = this.map;
    const { width, height } = canvas;
    const s = this.scale;
    g.clearRect(0, 0, width, height);
    if (this.sheetCanvas) g.drawImage(this.sheetCanvas, 0, 0);
    const { r: [a, b] } = VIEWS[this.name];
    const x = ((this.r - a) / (b - a)) * width;
    g.strokeStyle = '#7ec4e8';
    g.lineWidth = 1.4 * s;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke();
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.textAlign = 'left';
    g.fillText(`r = ${it(a, a % 1 > 0.51 ? 3 : 2)}`, 8 * s, 15 * s);
    g.textAlign = 'right';
    g.fillText(it(b, b % 1 > 0.51 ? 3 : 2), width - 8 * s, 15 * s);
  }
}
