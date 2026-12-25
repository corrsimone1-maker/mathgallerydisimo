/** Kozai–Lidov: un corpo lontano e inclinato fa scambiare eccentricità e inclinazione. */
import { Lab, it } from '../dynamics/lab.js';
import { CRITICAL, maxEccentricity, solve, eccentricity, inclination } from './kozai.js';

const SHEET = {
  title: 'L’orbita che si allunga da sola',
  challenge: 'Un piccolo corpo gira su un cerchio; molto più lontano, su un piano inclinato rispetto al suo, gira un perturbatore. Alza l’inclinazione un grado alla volta: fino a un certo punto non succede niente, poi il cerchio diventa un ago.',
  idea: 'L’effetto del corpo lontano, mediato su tanti giri, è piccolo ma si accumula. L’energia dell’orbita interna non cambia, quindi nemmeno la sua grandezza; cambia la forma. Una quantità conservata costringe lo scambio: quando l’inclinazione scende, l’eccentricità sale.',
  hood: [
    'Modello: media su entrambe le orbite, sviluppo al quadrupolo, corpo interno di massa trascurabile, orbita esterna fissa (le equazioni vettoriali sono quelle in Liu, Muñoz e Lai). Il disegno non è in scala.',
    'Si conserva √(1 − <i>e</i><sup>2</sup>) cos <i>i</i>. Partendo da un’orbita quasi circolare, l’eccentricità cresce solo se cos<sup>2</sup><i>i</i><sub>0</sub> &lt; 3/5, cioè <i>i</i><sub>0</sub> &gt; 39,23° (e, per simmetria, <i>i</i><sub>0</sub> &lt; 140,77°), e arriva a <i>e</i><sub>max</sub> = √(1 − (5/3) cos<sup>2</sup><i>i</i><sub>0</sub>).',
    'Il tempo è in unità di <i>t</i><sub>K</sub> = (<i>M</i>/<i>m</i><sub>p</sub>)(<i>a</i><sub>p</sub>√(1 − <i>e</i><sub>p</sub><sup>2</sup>)/<i>a</i>)<sup>3</sup>/<i>n</i>, con <i>n</i> il moto medio interno. Lidov lo trovò studiando i satelliti: se l’orbita della Luna fosse perpendicolare al piano dell’orbita terrestre, in pochi anni finirebbe sulla Terra.',
  ],
  refs: [
    'M. L. Lidov, Planet. Space Sci. 9 (1962), 719.',
    'Y. Kozai, Astron. J. 67 (1962), 591.',
    'B. Liu, D. J. Muñoz, D. Lai, Mon. Not. R. Astron. Soc. 447 (2015), 747.',
    'S. Naoz, Annu. Rev. Astron. Astrophys. 54 (2016), 441.',
  ],
};

const T = 30;
const RATE = 1.5; // t_K al secondo
const A = 0.55; // semiasse interno sullo schermo, con l'orbita esterna di raggio 1

export class KozaiLab extends Lab {
  constructor() {
    super({ id: 'kozai', title: 'Kozai–Lidov', formula: '√(1 − <i>e</i><sup>2</sup>) cos <i>i</i> = costante', sheet: SHEET, parent: '#/celeste' });
    this.space = this.panel('panel--wide', 'Le due orbite viste in prospettiva');
    this.plot = this.panel('panel--section panel--plot', 'Eccentricità e inclinazione nel tempo');
    this.readout = this.readoutBox();
    const { input, output } = this.slider('<i>i</i><sub>0</sub>', { min: 0, max: 89, step: 0.5, value: 65, label: 'Inclinazione iniziale in gradi' }, (v) => this.setInclination(v));
    Object.assign(this, { input, output });
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => { this.time = 0; }],
    ]);
    this.setInclination(65);
  }

  onShow() { this.sync(); }

  sync() { this.pause.textContent = this.playing ? 'Pausa' : 'Avvia'; }

  setInclination(i0) {
    this.i0 = i0;
    this.output.textContent = `${it(i0, 1)}°`;
    this.samples = solve(i0, T);
    this.time = 0;
    this.describe();
    this.draw();
  }

  get now() {
    return this.samples[Math.min(this.samples.length - 1, Math.round((this.time / T) * (this.samples.length - 1)))];
  }

  describe() {
    const s = this.now;
    const head = `<span class="math"><i>e</i> = ${it(eccentricity(s))}, <i>i</i> = ${it(inclination(s), 0)}°</span>. `;
    this.readout.innerHTML = head + (this.i0 > CRITICAL
      ? `Massimo previsto da un cerchio: <span class="math">${it(maxEccentricity(this.i0))}</span>.`
      : `Sotto i <span class="math">39,23°</span> l’orbita resta quasi circolare.`);
  }

  tick(dt) {
    if (this.playing) {
      this.time = (this.time + dt * RATE) % T;
      this.describe();
    }
    this.draw();
  }

  draw() {
    if (!this.open || !this.scale || !this.space.canvas.width) return;
    this.drawSpace();
    this.drawPlot();
  }

  drawSpace() {
    const { g, canvas } = this.space;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const k = Math.min(w / 2.2, h / 1.5);
    const yaw = -0.5 + 0.12 * Math.sin(this.time / 3);
    const tilt = 0.38;
    const P = ([x, y, z]) => {
      const across = Math.cos(yaw) * x - Math.sin(yaw) * y;
      const depth = Math.sin(yaw) * x + Math.cos(yaw) * y;
      return [w / 2 + k * across, h / 2 - k * (Math.cos(tilt) * z + Math.sin(tilt) * depth)];
    };
    const path = (points, color, width, close = true) => {
      g.strokeStyle = color;
      g.lineWidth = width * s;
      g.beginPath();
      points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p)));
      if (close) g.closePath();
      g.stroke();
    };
    const dot = (p, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(...P(p), r * s, 0, 2 * Math.PI);
      g.fill();
    };
    const circle = (r) => Array.from({ length: 90 }, (_, i) => [r * Math.cos(i / 14.324), r * Math.sin(i / 14.324), 0]);
    g.clearRect(0, 0, w, h);
    path(circle(1), 'rgba(232,150,128,0.55)', 1.2);
    path(circle(A), 'rgba(170,184,225,0.18)', 1);

    const state = this.now;
    const [jx, jy, jz, ex, ey, ez] = state;
    const e = eccentricity(state);
    const j = Math.hypot(jx, jy, jz);
    const n = [jx / j, jy / j, jz / j];
    const u = e > 1e-6 ? [ex / e, ey / e, ez / e] : [1, 0, 0];
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const at = (nu) => {
      const r = (A * (1 - e * e)) / (1 + e * Math.cos(nu));
      return [0, 1, 2].map((c) => r * (Math.cos(nu) * u[c] + Math.sin(nu) * v[c]));
    };
    path(Array.from({ length: 240 }, (_, i) => at((i / 240) * 2 * Math.PI)), '#eadaa6', 1.6);
    /* il moto sull'orbita è molto più veloce della sua deformazione: il punto è solo indicativo */
    const M = this.time * 9;
    let E = M;
    for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    dot([0, 1, 2].map((c) => A * ((Math.cos(E) - e) * u[c] + Math.sqrt(1 - e * e) * Math.sin(E) * v[c])), 4, '#8cbee6');
    dot([0, 0, 0], 8, '#ffdd8c');
    dot([Math.cos(this.time * 0.7), Math.sin(this.time * 0.7), 0], 6, '#e89680');
  }

  drawPlot() {
    const { g, canvas } = this.plot;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const [left, right, top, bottom] = [30 * s, w - 10 * s, 24 * s, h - 12 * s];
    const X = (t) => left + (t / T) * (right - left);
    const Y = (v) => bottom - v * (bottom - top);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,164,184,0.25)';
    g.lineWidth = s;
    for (const v of [0, 0.5, 1]) {
      g.beginPath();
      g.moveTo(left, Y(v));
      g.lineTo(right, Y(v));
      g.stroke();
    }
    const curve = (value, color) => {
      g.strokeStyle = color;
      g.lineWidth = 1.6 * s;
      g.beginPath();
      this.samples.forEach((state, i) => g[i ? 'lineTo' : 'moveTo'](X((i / (this.samples.length - 1)) * T), Y(value(state))));
      g.stroke();
    };
    curve(eccentricity, '#eadaa6');
    curve((state) => inclination(state) / 90, '#8cbee6');
    g.strokeStyle = 'rgba(241,234,219,0.7)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(X(this.time), top);
    g.lineTo(X(this.time), bottom);
    g.stroke();
    g.font = `${12 * s}px STIX Two Text, serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'right';
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.fillText('1', left - 6 * s, Y(1));
    g.fillText('0', left - 6 * s, Y(0));
    g.textAlign = 'left';
    g.fillStyle = '#eadaa6';
    g.fillText('e', left, 11 * s);
    g.fillStyle = '#8cbee6';
    g.fillText('i / 90°', left + 20 * s, 11 * s);
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.textAlign = 'right';
    g.fillText(`tempo, fino a ${T} t_K`.replace('t_K', 'tₖ'), right, 11 * s);
  }
}
