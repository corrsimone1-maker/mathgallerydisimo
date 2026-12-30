/** Il frattale delle radici: la nuvola che cresce col grado, la lente e il drago. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { Painting } from '../ui/painting.js';
import { Cloud, depth, dragon } from './littlewood.js';

const SHEET = {
  title: 'Più e meno uno',
  challenge: 'Scrivi un’equazione mettendo davanti a ogni potenza di <i>x</i> un + o un −, come 1 − <i>x</i> + <i>x</i><sup>2</sup> + <i>x</i><sup>3</sup> = 0. Segna sul piano tutte le soluzioni di tutte le equazioni così. Che disegno viene? Nessuno si aspetta dei merletti. Poi tocca un punto per ingrandirlo.',
  idea: 'Accanto alla lente c’è il <b>drago</b> del punto <i>q</i> che stai guardando: tutte le somme ±1 ± <i>q</i> ± <i>q</i><sup>2</sup> ± … È un frattale fatto di due copie ridotte di sé stesso. Il punto <i>q</i> è una soluzione proprio quando il suo drago passa per lo zero, segnato dalla crocetta.',
  hood: [
    '<em>Polinomi di Littlewood.</em> <i>p</i>(<i>x</i>) = Σ<sub><i>k</i>=0</sub><sup><i>N</i></sup> ε<sub><i>k</i></sub> <i>x<sup>k</sup></i> con ε<sub><i>k</i></sub> = ±1. L’insieme delle radici è simmetrico per <i>z</i> ↦ −<i>z</i>, <i>z̄</i>, 1/<i>z</i>.',
    '<em>Dove stanno.</em> Tutte nell’anello 1/2 < |<i>z</i>| < 2: se |<i>z</i>| < 1 e <i>p</i>(<i>z</i>) = 0, allora 1 ≤ |<i>z</i>| + |<i>z</i>|<sup>2</sup> + … + |<i>z</i>|<sup><i>N</i></sup> < |<i>z</i>|/(1 − |<i>z</i>|).',
    '<em>Il drago.</em> Per |<i>q</i>| < 1 l’insieme <i>D<sub>q</sub></i> = {Σ<sub><i>k</i>≥0</sub> ε<sub><i>k</i></sub><i>q<sup>k</sup></i>} è il punto fisso delle due mappe <i>w</i> ↦ ±1 + <i>qw</i>. Dunque <i>q</i> annulla una serie di Littlewood se e solo se 0 ∈ <i>D<sub>q</sub></i>. Per molti <i>q</i>, le radici vicine a <i>q</i> sembrano una copia ruotata e rimpicciolita di <i>D<sub>q</sub></i> (Baez, Christensen, Derbyshire).',
    '<em>Buchi e merletti.</em> I buchi attorno a 1 e a <i>i</i> sono un effetto del grado finito: la chiusura delle radici di tutti i gradi contiene l’anello 2<sup>−1/4</sup> ≤ |<i>z</i>| ≤ 2<sup>1/4</sup> (Bousch, 1988), quindi al crescere di <i>N</i> si riempiono. Ed è un insieme connesso (Bousch, 1993).',
    '<em>Che cosa calcola.</em> La nuvola: le radici di grado esattamente <i>N</i>, con il metodo di Aberth. La lente, dove |<i>q</i>| < 0,72, mostra invece il limite <i>N</i> → ∞: per ogni pixel cerca una scelta dei segni fino a una profondità finita.',
  ],
  refs: [
    'J. C. Baez, J. D. Christensen, S. Derbyshire, <i>The Beauty of Roots</i>, Notices AMS 70 (2023), 1495.',
    'A. M. Odlyzko, B. Poonen, L’Enseignement Math. 39 (1993), 317–348.',
    'T. Bousch, preprint del 1988 e del 1993 (citati da Baez e coautori).',
  ],
};

const MAX_DEGREE = 17;
const HOME_HALF = 1.7;
const PLACES = [
  ['Tutto', null],
  ['Il buco in 1', [1, 0, 0.32]],
  ['Il buco in i', [0, 1, 0.3]],
  ['Il drago', [0.375453, 0.544825, 0.085]],
  ['Merletti', [0.72, 0.36, 0.16]],
];
const STOPS = [[7, 10, 19], [34, 44, 96], [142, 74, 70], [214, 160, 92], [255, 236, 190], [255, 252, 244]];
const colour = (t) => {
  const u = Math.max(0, Math.min(0.999, t)) * (STOPS.length - 1);
  const i = Math.floor(u);
  return STOPS[i].map((v, j) => v + (u - i) * (STOPS[i + 1][j] - v));
};
const LUT = Array.from({ length: 256 }, (_, i) => colour(i / 255).map(Math.round));
const put = (data, at, t) => {
  const c = LUT[Math.max(0, Math.min(255, Math.round(t * 255)))];
  data[at] = c[0];
  data[at + 1] = c[1];
  data[at + 2] = c[2];
};
const number = (n) => n.toLocaleString('it-IT');

export class RootsLab extends Lab {
  constructor() {
    super({ id: 'radici', title: 'Il frattale delle radici', formula: '±1 ± <i>x</i> ± <i>x</i><sup>2</sup> ± … ± <i>x<sup>N</sup></i> = 0', sheet: SHEET, parent: '#/idee' });
    this.plane = this.panel('panel--section panel--plot panel--wide', 'Le soluzioni nel piano complesso: tocca per ingrandire');
    this.side = this.panel('panel--section panel--plot', 'Il drago del punto al centro');
    this.plane.canvas.style.cursor = 'zoom-in';
    this.degree = this.slider('<i>N</i>', { min: 1, max: MAX_DEGREE, step: 1, value: 1, label: 'Grado' }, (v) => {
      this.growing = false;
      this.home();
      this.setDegree(v);
    });
    [this.grow] = this.row('Crescita', [
      ['Fai crescere', () => { this.home(); this.growing = true; this.playing = true; this.setDegree(1); }],
    ]);
    this.places = this.row('Luoghi', PLACES.map(([label, place]) => [label, () => (place ? this.look(...place) : this.home())]));
    this.readout = this.readoutBox();
    this.lens = null;
    this.painting = new Painting((x, y, max) => depth(x, y, max) / max, (data, at, t) => put(data, at, 0.84 * t ** 3.2));
    onDrag(this.plane.canvas, (p, phase) => this.tap(p, phase));
    this.growing = true;
    this.setDegree(1);
  }

  onShow() {
    this.sync();
  }

  /* la finestra mostrata: centro e semiampiezza del lato più corto */
  window() {
    return this.lens ?? { x: 0, y: 0, half: HOME_HALF };
  }

  unit() {
    const { width, height } = this.plane.canvas;
    return (2 * this.window().half) / Math.min(width, height);
  }

  tap([px, py], phase) {
    if (phase === 'start') {
      this.pressed = [px, py];
      return;
    }
    if (phase !== 'end' || !this.pressed || Math.hypot(px - this.pressed[0], py - this.pressed[1]) > 12 * this.scale) return;
    const { x, y, half } = this.window();
    const unit = this.unit();
    const { width, height } = this.plane.canvas;
    this.look(x + (px - width / 2) * unit, y - (py - height / 2) * unit, this.lens ? Math.max(half / 3, 0.004) : 0.22);
  }

  look(x, y, half) {
    this.growing = false;
    this.lens = { x, y, half };
    this.q = dragon(...this.inside(x, y));
    /* dove le radici sono rade si disegna il limite per N → ∞, altrove la nuvola di grado alto */
    this.deep = this.modulus(x, y) < 0.72;
    if (!this.deep && this.n < MAX_DEGREE) this.setDegree(MAX_DEGREE);
    this.repaint();
    this.sync();
    this.draw();
  }

  home() {
    this.lens = null;
    this.q = null;
    this.sync();
    this.draw();
  }

  /* la distanza dall’origine del punto o del suo inverso: la più piccola delle due */
  modulus(x, y) {
    const m = Math.hypot(x, y);
    return Math.min(m, 1 / m);
  }

  /* il drago esiste dentro il disco: fuori si usa 1/z */
  inside(x, y) {
    const m2 = x * x + y * y;
    const [u, v] = m2 > 1 ? [x / m2, -y / m2] : [x, y];
    const k = Math.min(1, 0.93 / Math.hypot(u, v));
    return [u * k, v * k];
  }

  repaint() {
    const { width, height } = this.plane.canvas;
    if (!width || !this.lens || !this.deep) return;
    const { x, y, half } = this.lens;
    const iterations = Math.min(40, Math.round(20 + 2.5 * Math.log2(1 / half)));
    this.painting.restart(width, height, { x, y, unit: this.unit(), iterations });
  }

  setDegree(n) {
    this.n = n;
    this.wait = 0;
    this.cloud = new Cloud(n);
    this.degree.input.value = n;
    this.degree.output.textContent = n;
    this.counts = null;
    this.binned = 0;
    this.cloud.work(8);
    this.sync();
    this.draw();
  }

  sync() {
    if (!this.cloud) return;
    this.grow.setAttribute('aria-pressed', String(Boolean(this.growing)));
    const at = PLACES.findIndex(([, p]) => (p === null ? !this.lens : this.lens && p[0] === this.lens.x && p[1] === this.lens.y && p[2] === this.lens.half));
    this.places.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    if (this.lens) {
      const { x, y } = this.lens;
      let verdict = 'vicino al cerchio |<i>q</i>| = 1 il drago si gonfia e le soluzioni si affollano.';
      if (this.modulus(x, y) < 0.85) {
        verdict = depth(x, y, 30, 20000) >= 30 ? 'il drago arriva sulla crocetta, qui ci sono soluzioni.' : 'il drago manca la crocetta, qui non ce ne sono.';
      }
      this.readout.innerHTML = `<span class="math"><i>q</i> = ${it(x, 3)} ${y < 0 ? '−' : '+'} ${it(Math.abs(y), 3)}<i>i</i>: ${verdict}</span>`;
      return;
    }
    const equations = 2 ** (this.n + 1);
    this.readout.innerHTML = `<span class="math">Grado <i>N</i> = ${this.n}: ${number(equations)} equazioni${this.cloud.complete ? '' : `, calcolate al ${Math.floor((100 * this.cloud.done) / this.cloud.total)}%`}.</span>`;
  }

  draw() {
    if (!this.open || !this.plane.canvas.width) return;
    this.drawPlane();
    this.drawDragon();
  }

  /* aggiunge al conteggio per pixel le radici calcolate dall’ultima volta */
  accumulate() {
    const { width, height } = this.plane.canvas;
    const { x: cx, y: cy } = this.window();
    const k = 1 / this.unit();
    const key = [width, height, cx, cy, k].join();
    if (this.counts === null || this.key !== key) {
      this.key = key;
      this.counts = new Uint16Array(width * height);
      this.raster = createRaster(width, height);
      this.binned = 0;
    }
    const { points, length } = this.cloud;
    const left = width / 2 - cx * k;
    const top = height / 2 + cy * k;
    for (let i = this.binned; i < length; i++) {
      const dx = points[2 * i] * k;
      const dy = points[2 * i + 1] * k;
      for (const x of [left + dx, left - dx]) {
        if (x < 0 || x >= width) continue;
        for (const y of [top + dy, top - dy]) {
          if (y < 0 || y >= height) continue;
          const at = (y | 0) * width + (x | 0);
          if (this.counts[at] < 65535) this.counts[at]++;
        }
      }
    }
    this.binned = length;
  }

  drawCloud() {
    const { g, canvas } = this.plane;
    const { width, height } = canvas;
    this.accumulate();
    /* scala logaritmica, tarata sulla densità media dei pixel accesi */
    let sum = 0;
    let lit = 0;
    for (const c of this.counts) {
      if (c) {
        sum += c;
        lit++;
      }
    }
    const top = Math.log(1 + (9 * sum) / Math.max(1, lit));
    for (let i = 0; i < this.counts.length; i++) {
      const c = this.counts[i];
      put(this.raster.data, 4 * i, c ? 0.24 + (0.76 * Math.log(1 + c)) / top : 0);
    }
    this.raster.draw(g, 0, 0, width, height, false);
  }

  drawPlane() {
    const { g, canvas } = this.plane;
    const { width, height } = canvas;
    const s = this.scale;
    g.fillStyle = '#070a13';
    g.fillRect(0, 0, width, height);
    if (this.lens) {
      if (this.deep) {
        if (String(this.painting.size) !== String([width, height])) this.repaint();
        this.painting.work(0);
        this.painting.draw(g);
      } else this.drawCloud();
      return;
    }
    const k = 1 / this.unit();
    g.strokeStyle = 'rgba(196,165,107,0.22)';
    g.lineWidth = s;
    g.beginPath();
    g.arc(width / 2, height / 2, k, 0, 2 * Math.PI);
    g.stroke();
    if (this.n <= 10) {
      /* pochi punti: si disegnano uno per uno */
      const radius = Math.max(0.8, 5.2 - 0.46 * this.n) * s;
      const { points, length } = this.cloud;
      g.fillStyle = '#f4ddaa';
      g.beginPath();
      for (let i = 0; i < length; i++) {
        for (const sx of [1, -1]) {
          for (const sy of [1, -1]) {
            const x = width / 2 + sx * points[2 * i] * k;
            const y = height / 2 + sy * points[2 * i + 1] * k;
            g.moveTo(x + radius, y);
            g.arc(x, y, radius, 0, 2 * Math.PI);
          }
        }
      }
      g.fill();
    } else this.drawCloud();
    g.fillStyle = 'rgba(241,234,219,0.85)';
    g.font = `${20 * s}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.fillText(`N = ${this.n}`, 12 * s, 28 * s);
  }

  drawDragon() {
    const { g, canvas } = this.side;
    if (!canvas.width) return;
    const { width, height } = canvas;
    const s = this.scale;
    g.clearRect(0, 0, width, height);
    g.textAlign = 'center';
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${12.5 * s}px STIX Two Text, serif`;
    if (!this.q) {
      g.fillText('Tocca il disegno: qui compare', width / 2, height / 2 - 8 * s);
      g.fillText('il drago di quel punto.', width / 2, height / 2 + 10 * s);
      return;
    }
    let reach = 0;
    const room = height - 22 * s; // in alto c’è la scritta
    const middle = height - room / 2;
    for (let i = 0; i < this.q.length; i += 2) reach = Math.max(reach, Math.abs(this.q[i]), Math.abs(this.q[i + 1]) * (width / room));
    const k = (0.46 * width) / reach;
    g.fillStyle = 'rgba(232,196,128,0.55)';
    for (let i = 0; i < this.q.length; i += 2) g.fillRect(width / 2 + this.q[i] * k, middle - this.q[i + 1] * k, s, s);
    /* la crocetta dello zero */
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.moveTo(width / 2 - 9 * s, middle);
    g.lineTo(width / 2 + 9 * s, middle);
    g.moveTo(width / 2, middle - 9 * s);
    g.lineTo(width / 2, middle + 9 * s);
    g.stroke();
    g.fillText('il drago di q', width / 2, 15 * s);
  }

  tick(dt) {
    if (this.lens && this.deep) {
      if (this.painting.work(12)) this.drawPlane();
      return;
    }
    let changed = false;
    if (!this.cloud.complete) {
      this.cloud.work(14);
      this.sinceDraw = (this.sinceDraw ?? 0) + dt;
      if (this.cloud.complete || this.sinceDraw > 0.12) {
        this.sinceDraw = 0;
        changed = true;
      }
    } else if (this.growing && this.playing && !this.lens) {
      this.wait += dt;
      if (this.wait > (this.n < 11 ? 0.75 : 0.5)) {
        if (this.n >= MAX_DEGREE) this.growing = false;
        else this.setDegree(this.n + 1);
        changed = true;
      }
    }
    if (changed) {
      this.sync();
      this.drawPlane();
    }
  }
}
