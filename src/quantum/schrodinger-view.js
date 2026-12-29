/** Il pacchetto d'onda: luminosità |ψ|, colore la fase, barriere disegnate col dito. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, fitRect, onDrag } from '../ui/raster.js';
import { createWave, launch, step, probability } from './schrodinger.js';

const SHEET = {
  title: 'Un’onda che passa dove non potrebbe',
  challenge: 'Una sola particella. Mandala contro due fenditure e guarda che cosa si accumula sullo schermo. Poi mettile davanti un muro più alto della sua energia: ne passa un po’ lo stesso? Disegna tu gli ostacoli.',
  idea: 'La particella è descritta da un numero complesso in ogni punto. La luminosità dice quanto è probabile trovarla lì, il colore è la fase. Dove due strade arrivano con la stessa fase si sommano, con fase opposta si cancellano: da qui le frange.',
  hood: [
    '<i>i ∂<sub>t</sub>ψ</i> = −½Δ<i>ψ</i> + <i>Vψ</i>, con ħ = <i>m</i> = 1. L’energia del pacchetto è circa <i>E</i> = <i>k</i><sub>0</sub><sup>2</sup>/2.',
    '<em>Split-step di Strang.</em> e<sup>−<i>iH</i>d<i>t</i></sup> ≈ e<sup>−<i>iV</i>d<i>t</i>/2</sup> e<sup><i>i</i>Δd<i>t</i>/2</sup> e<sup>−<i>iV</i>d<i>t</i>/2</sup>, con il passo cinetico fatto in Fourier. Ogni fattore è unitario: ∫|<i>ψ</i>|<sup>2</sup> resta 1 esattamente, a meno degli arrotondamenti.',
    '<em>Tunnel.</em> Il pacchetto contiene un piccolo intervallo di energie, e una parte di ciò che passa con <i>V/E</i> appena sopra 1 le ha sopra il muro. Alza <i>V/E</i>: la frazione trasmessa cala in fretta, ma non si annulla.',
    '<em>I bordi.</em> Il dominio è un toro 128 × 128. Con «bordi assorbenti» l’onda che esce viene smorzata, e la probabilità rimasta cala di proposito; senza, rientra dal lato opposto.',
    '<em>Lo schermo</em> accumula nel tempo |<i>ψ</i>|<sup>2</sup> lungo la linea tratteggiata. La formula delle frange λ<i>L</i>/<i>d</i> vale lontano dalle fenditure; qui lo schermo è vicino e la descrive solo in modo approssimato.',
  ],
  refs: [
    'M. D. Feit, J. A. Fleck, A. Steiger, J. Comput. Phys. 47 (1982), 412–433.',
    'G. Strang, SIAM J. Numer. Anal. 5 (1968), 506–517.',
    'C. Jönsson, Z. Phys. 161 (1961), 454–474.',
    'A. Tonomura et al., Am. J. Phys. 57 (1989), 117–120.',
  ],
};

const N = 128;
const SCREEN = 100;
const WALL = 58;
const SCENES = [['Due fenditure', 'slits'], ['Tunnel', 'tunnel'], ['Stadio', 'stadium'], ['Libero', 'free']];

export class SchrodingerLab extends Lab {
  constructor() {
    super({ id: 'schrodinger', title: 'Pacchetto d’onda', formula: '<i>i ∂<sub>t</sub>ψ</i> = −½Δ<i>ψ</i> + <i>Vψ</i>', sheet: SHEET, parent: '#/quantistica' });
    this.board = this.panel('panel--section panel--plot panel--wide', 'L’onda: trascina per disegnare un muro');
    this.board.canvas.style.cursor = 'crosshair';
    this.screen = this.panel('panel--section panel--plot', 'Lo schermo: probabilità accumulata');
    this.raster = createRaster(N, N);
    this.wave = createWave(N, 0.5);
    this.scene = 'slits';
    this.tool = 1;
    this.absorbing = true;
    this.scenes = this.row('Scena', SCENES.map(([label, id]) => [label, () => this.setScene(id)]));
    this.energy = this.slider('<i>k</i><sub>0</sub>', { min: 0.6, max: 1.6, step: 0.05, value: 1, label: 'Numero d’onda' }, () => this.setScene(this.scene));
    this.height = this.slider('<i>V/E</i>', { min: 0.25, max: 4, step: 0.05, value: 4, label: 'Altezza dei muri rispetto all’energia' }, () => this.walls());
    this.tools = this.row('Strumenti', [
      ['Disegna', () => { this.tool = 1; this.sync(); }],
      ['Gomma', () => { this.tool = 0; this.sync(); }],
      ['Bordi assorbenti', () => { this.absorbing = !this.absorbing; this.sync(); }],
    ]);
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Rilancia', () => this.restart()],
    ]);
    this.readout = this.readoutBox();
    let last = null;
    onDrag(this.board.canvas, ([px, py], phase) => {
      const [x, y, side] = fitRect(this.board.canvas, 1, 1);
      const point = [((px - x) / side) * N, ((py - y) / side) * N];
      if (phase === 'start') last = point;
      const [ax, ay] = last;
      const steps = Math.max(1, Math.ceil(Math.hypot(point[0] - ax, point[1] - ay)));
      for (let s = 0; s <= steps; s++) this.dab(ax + ((point[0] - ax) * s) / steps, ay + ((point[1] - ay) * s) / steps);
      last = point;
      this.walls();
    });
    this.mask = new Uint8Array(N * N);
    this.setScene('slits');
  }

  onShow() { this.sync(); }

  dab(cx, cy) {
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const [x, y] = [Math.round(cx) + i, Math.round(cy) + j];
        if (i * i + j * j <= 4 && x >= 0 && x < N && y >= 0 && y < N) this.mask[y * N + x] = this.tool;
      }
    }
  }

  setScene(id) {
    this.scene = id;
    this.mask.fill(0);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let wall = false;
        if (id === 'slits') wall = x >= WALL && x < WALL + 3 && !(Math.abs(Math.abs(y - N / 2) - 11) <= 3);
        if (id === 'tunnel') wall = x >= 64 && x < 67;
        if (id === 'stadium') {
          /* stadio di Bunimovich: due lati dritti e due semicerchi */
          const d = Math.hypot(Math.max(0, Math.abs(x - N / 2) - 22), y - N / 2);
          wall = d > 36 && d < 40;
        }
        if (wall) this.mask[y * N + x] = 1;
      }
    }
    this.height.input.value = id === 'tunnel' ? 1.25 : 4;
    this.absorbing = id !== 'stadium';
    this.walls();
    this.restart();
  }

  walls() {
    const ratio = +this.height.input.value;
    const E = (+this.energy.input.value) ** 2 / 2;
    for (let i = 0; i < N * N; i++) this.wave.V[i] = this.mask[i] * ratio * E;
    this.sync();
    this.draw();
  }

  restart() {
    const k0 = +this.energy.input.value;
    const stadium = this.scene === 'stadium';
    this.passed = 0;
    launch(this.wave, stadium ? { x: 52, y: 60, sx: 5, sy: 5, kx: k0 * 0.82, ky: k0 * 0.57 } : { x: 30, y: N / 2, sx: 7, sy: this.scene === 'free' ? 7 : 16, kx: k0 });
    this.hits = new Float64Array(N);
    let max = 0;
    for (let i = 0; i < N * N; i++) max = Math.max(max, Math.hypot(this.wave.re[i], this.wave.im[i]));
    this.initialMax = max;
    this.peak = max;
    this.sync();
    this.draw();
  }

  sync() {
    SCENES.forEach(([, id], i) => this.scenes[i].setAttribute('aria-pressed', String(id === this.scene)));
    this.energy.output.textContent = it(+this.energy.input.value, 2);
    this.height.output.textContent = it(+this.height.input.value, 2);
    this.tools[0].setAttribute('aria-pressed', String(this.tool === 1));
    this.tools[1].setAttribute('aria-pressed', String(this.tool === 0));
    this.tools[2].setAttribute('aria-pressed', String(this.absorbing));
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.describe();
  }

  describe() {
    if (!this.hits) return;
    const total = probability(this.wave);
    /* il massimo raggiunto: poi il bordo assorbe anche ciò che è passato */
    if (this.scene === 'tunnel') this.passed = Math.max(this.passed, probability(this.wave, 67));
    const beyond = this.scene === 'tunnel' ? ` Passata oltre il muro: ${it(100 * this.passed, 1)}%.` : '';
    this.readout.innerHTML = `<span class="math">∫|<i>ψ</i>|<sup>2</sup> = ${it(total, 3)}.${beyond}</span>`;
  }

  draw() {
    this.drawWave();
    this.drawScreen();
  }

  drawWave() {
    const { g, canvas } = this.board;
    if (!this.open || !canvas.width) return;
    const { data } = this.raster;
    const { re, im } = this.wave;
    let max = 0;
    for (let i = 0; i < N * N; i++) max = Math.max(max, re[i] * re[i] + im[i] * im[i]);
    /* la scala segue l'onda ma non scende mai troppo: l'onda uscita non viene amplificata */
    this.peak += (Math.max(Math.sqrt(max), 0.3 * this.initialMax) - this.peak) * 0.15;
    for (let i = 0; i < N * N; i++) {
      const b = Math.min(1, Math.hypot(re[i], im[i]) / this.peak) ** 0.75;
      const hue = (Math.atan2(im[i], re[i]) / (2 * Math.PI) + 1) % 1;
      for (let c = 0; c < 3; c++) {
        /* ruota dei colori morbida: tre coseni sfasati di un terzo di giro */
        const tone = 150 + 105 * Math.cos(2 * Math.PI * (hue - c / 3));
        const back = [9, 13, 27][c];
        let value = back + b * (tone - back);
        if (this.mask[i]) value = 0.45 * value + 0.55 * [214, 200, 170][c] * Math.min(1, 0.35 + +this.height.input.value / 4);
        data[4 * i + c] = value;
      }
    }
    const [x, y, side] = fitRect(canvas, 1, 1);
    g.clearRect(0, 0, canvas.width, canvas.height);
    this.raster.draw(g, x, y, side, side);
    g.strokeStyle = 'rgba(234,215,166,0.6)';
    g.lineWidth = this.scale;
    g.setLineDash([4 * this.scale, 4 * this.scale]);
    g.beginPath();
    g.moveTo(x + (side * SCREEN) / N, y);
    g.lineTo(x + (side * SCREEN) / N, y + side);
    g.stroke();
    g.setLineDash([]);
  }

  drawScreen() {
    const { g, canvas } = this.screen;
    if (!this.open || !canvas.width || !this.hits) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    g.clearRect(0, 0, w, h);
    const max = Math.max(1e-12, ...this.hits);
    const base = h - 8 * s;
    g.beginPath();
    g.moveTo(8 * s, base);
    this.hits.forEach((v, i) => g.lineTo(8 * s + (i / (N - 1)) * (w - 16 * s), base - (v / max) * (base - 26 * s)));
    g.lineTo(w - 8 * s, base);
    g.fillStyle = 'rgba(234,215,166,0.22)';
    g.fill();
    g.strokeStyle = '#ead7a6';
    g.lineWidth = 1.6 * s;
    g.stroke();
    g.font = `${12.5 * s}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('sullo schermo (lungo y)', w / 2, 12 * s);
  }

  tick() {
    if (!this.playing) return;
    step(this.wave, this.absorbing);
    for (let y = 0; y < N; y++) this.hits[y] += this.wave.re[y * N + SCREEN] ** 2 + this.wave.im[y * N + SCREEN] ** 2;
    /* uscita quasi tutta: parte un'altra particella, e lo schermo continua ad accumulare */
    if (this.absorbing && this.wave.time > 60 && probability(this.wave) < 0.06) {
      const { hits } = this;
      this.restart();
      this.hits = hits;
    }
    this.draw();
    this.describe();
  }
}
