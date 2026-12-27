/** Solitoni di KdV: in alto il profilo, sotto il diagramma spazio-tempo. */
import { Lab, it } from '../dynamics/lab.js';
import { soliton, twoSoliton, shifts, logA, freeCentre, zabuskyKruskal, BREAKING } from './kdv.js';

const SHEET = {
  title: 'Onde che si attraversano',
  challenge: 'Un’onda alta e veloce raggiunge un’onda bassa e lenta. Scommetti: si fondono, si distruggono o passano? Segui le linee tratteggiate, che dicono dove sarebbe ciascuna se fosse stata sola.',
  idea: 'Ne escono identiche, con la stessa forma e la stessa velocità. L’unica traccia dell’urto è uno sfasamento: la veloce si ritrova avanti, la lenta indietro. Succede perché KdV è un sistema hamiltoniano integrabile con infinite quantità conservate. Nel 1834 John Scott Russell inseguì a cavallo, lungo un canale, un’onda solitaria che non voleva disfarsi: l’equazione che la spiega arrivò sessant’anni dopo.',
  hood: [
    'Due solitoni di <i>u<sub>t</sub></i> + 6<i>uu<sub>x</sub></i> + <i>u<sub>xxx</sub></i> = 0 (formula di Hirota, esatta): <i>u</i> = 2 ∂<sup>2</sup><sub><i>x</i></sub> ln(1 + e<sup>η₁</sup> + e<sup>η₂</sup> + <i>A</i> e<sup>η₁+η₂</sup>), η<sub><i>i</i></sub> = <i>k<sub>i</sub>x</i> − <i>k<sub>i</sub></i><sup>3</sup><i>t</i> + δ<sub><i>i</i></sub>, <i>A</i> = ((<i>k</i><sub>1</sub> − <i>k</i><sub>2</sub>)/(<i>k</i><sub>1</sub> + <i>k</i><sub>2</sub>))<sup>2</sup>. Il solitone <i>i</i> ha altezza <i>k<sub>i</sub></i><sup>2</sup>/2 e velocità <i>k<sub>i</sub></i><sup>2</sup>.',
    '<em>Sfasamento.</em> Per <i>k</i><sub>1</sub> &gt; <i>k</i><sub>2</sub> il veloce avanza di |ln <i>A</i>|/<i>k</i><sub>1</sub>, il lento arretra di |ln <i>A</i>|/<i>k</i><sub>2</sub>.',
    '<em>Due modi di urtarsi</em> (Lax). Con <i>c</i> = <i>k</i><sup>2</sup>: se <i>c</i><sub>1</sub>/<i>c</i><sub>2</sub> &gt; 3, al centro dell’urto c’è un solo massimo; se è sotto (3 + √5)/2 i massimi restano sempre due, e le onde si «passano il testimone».',
    '<em>Zabusky–Kruskal.</em> <i>u<sub>t</sub></i> + <i>uu<sub>x</sub></i> + δ<sup>2</sup><i>u<sub>xxx</sub></i> = 0, δ = 0,022, <i>u</i>(<i>x</i>, 0) = cos π<i>x</i>, periodica su [0, 2). Vicino a <i>t<sub>B</sub></i> = 1/π senza dispersione si formerebbe un urto; la dispersione lo scioglie in un treno di solitoni. Intorno a 30 <i>t<sub>B</sub></i> il profilo torna vicino, spostato e imperfetto, a quello iniziale. Qui è risolta con un metodo pseudo-spettrale (256 punti, Runge–Kutta a fattore integrante).',
    '<em>E dopo.</em> La persistenza di soluzioni quasi periodiche sotto perturbazioni è la teoria KAM per PDE: Kuksin, Kappeler e Pöschel per perturbazioni semilineari di KdV; Baldi, Berti e Montalto per quelle quasi lineari.',
  ],
  refs: [
    'J. Scott Russell, Report on waves, British Association (1844).',
    'D. J. Korteweg, G. de Vries, Philos. Mag. 39 (1895), 422.',
    'N. J. Zabusky, M. D. Kruskal, Phys. Rev. Lett. 15 (1965), 240.',
    'C. S. Gardner, J. M. Greene, M. D. Kruskal, R. M. Miura, Phys. Rev. Lett. 19 (1967), 1095.',
    'P. D. Lax, Comm. Pure Appl. Math. 21 (1968), 467.',
    'R. Hirota, Phys. Rev. Lett. 27 (1971), 1192.',
    'T. Kappeler, J. Pöschel, KdV &amp; KAM (Springer, 2003).',
    'P. Baldi, M. Berti, R. Montalto, Ann. Inst. H. Poincaré Anal. Non Linéaire 33 (2016), 1589.',
  ],
};

const HALF = 16; // semiampiezza della finestra nel riferimento in moto
const ZK_END = 32; // in unità t_B
const BLUE = '#8cc4ee';
const RED = '#e89680';

/* colore dell'altezza dell'onda, v in [0, 1] (negativo: azzurrino) */
const shade = (v) => (v >= 0
  ? [8 + 226 * v ** 0.8, 11 + 204 * v ** 0.8, 22 + 144 * v ** 0.8, 255]
  : [8 + 20 * -v, 11 + 45 * -v, 22 + 90 * -v, 255]);

export class SolitonLab extends Lab {
  constructor() {
    super({ id: 'solitoni', title: 'Solitoni di KdV', formula: '<i>u<sub>t</sub></i> + 6<i>uu<sub>x</sub></i> + <i>u<sub>xxx</sub></i> = 0', sheet: SHEET, parent: '#/statistica' });
    this.profile = this.panel('panel--section panel--plot', 'Profilo dell’onda');
    this.diagram = this.panel('panel--section panel--plot panel--wide', 'Diagramma spazio-tempo');
    this.mode = 'pair';
    this.modes = this.row('Esperimento', [['Urto di due solitoni', () => this.setMode('pair')], ['Zabusky–Kruskal', () => this.setMode('zk')]]);
    this.fast = this.slider('<i>k</i><sub>1</sub>', { min: 1.4, max: 2.2, step: 0.05, value: 1.9, label: 'Solitone veloce' }, () => this.change());
    this.slow = this.slider('<i>k</i><sub>2</sub>', { min: 0.6, max: 1.3, step: 0.05, value: 1, label: 'Solitone lento' }, () => this.change());
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
    this.change();
  }

  onShow() { this.sync(); }

  setMode(mode) {
    this.mode = mode;
    this.restart();
  }

  change() {
    this.k1 = +this.fast.input.value;
    this.k2 = +this.slow.input.value;
    this.fast.output.textContent = it(this.k1);
    this.slow.output.textContent = it(this.k2);
    this.map = null;
    this.restart();
  }

  restart() {
    const zk = this.mode === 'zk';
    this.fast.input.closest('label').hidden = zk;
    this.slow.input.closest('label').hidden = zk;
    /* nel riferimento che viaggia alla velocità media i due solitoni si vengono incontro */
    this.V = (this.k1 ** 2 + this.k2 ** 2) / 2;
    this.T = (0.8 * HALF) / ((this.k1 ** 2 - this.k2 ** 2) / 2);
    this.t = zk ? 0 : -this.T;
    if (zk) {
      this.zk = zabuskyKruskal();
      this.u = this.zk.values();
      this.history = document.createElement('canvas');
      this.history.width = this.zk.n;
      this.history.height = 320;
      this.rows = 0;
      this.addRows();
    }
    this.sync();
    this.draw();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.modes.forEach((b, i) => b.setAttribute('aria-pressed', String(this.mode === ['pair', 'zk'][i])));
    this.describe();
  }

  describe() {
    if (this.mode === 'zk') {
      this.readout.innerHTML = `<span class="math"><i>t</i> = ${it(this.t / BREAKING, 1)} <i>t<sub>B</sub></i></span>. ${this.t < BREAKING ? 'Il coseno si inclina: sta per formarsi un urto.' : this.t < 8 * BREAKING ? 'La dispersione rompe il fronte in un treno di solitoni.' : this.t < 28 * BREAKING ? 'I solitoni corrono a velocità diverse e si attraversano.' : 'Verso 30 t_B si riaffaccia il profilo iniziale.'.replace('t_B', '<i>t<sub>B</sub></i>')}`;
      return;
    }
    const [forward, back] = shifts(this.k1, this.k2);
    this.readout.innerHTML = `Velocità <span class="math">${it(this.k1 ** 2)}</span> e <span class="math">${it(this.k2 ** 2)}</span>. Sfasamento: veloce <b>+${it(forward)}</b>, lento <b>${it(back)}</b>.`;
  }

  text(g, value, x, y, align = 'left', color = 'rgba(160,164,184,0.95)') {
    g.font = `${12 * this.scale}px STIX Two Text, serif`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(value, x, y);
  }

  draw() {
    this.drawProfile();
    this.drawDiagram();
  }

  drawProfile() {
    const { g, canvas } = this.profile;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const zk = this.mode === 'zk';
    const [low, high] = zk ? [-1.2, 3] : [-0.15, (this.k1 ** 2 / 2) * 1.2];
    const Y = (u) => h - 8 * s - ((u - low) / (high - low)) * (h - 30 * s);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(196,165,107,0.3)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(0, Y(0));
    g.lineTo(w, Y(0));
    g.stroke();
    const trace = (f, color, width, dash = []) => {
      g.strokeStyle = color;
      g.lineWidth = width * s;
      g.setLineDash(dash.map((d) => d * s));
      g.beginPath();
      for (let i = 0; i <= w; i += 2) g[i ? 'lineTo' : 'moveTo'](i, Y(f(i / w)));
      g.stroke();
      g.setLineDash([]);
    };
    if (zk) {
      const { n } = this.zk;
      trace((a) => {
        const x = a * n;
        const j = Math.floor(x);
        return this.u[j % n] + (x - j) * (this.u[(j + 1) % n] - this.u[j % n]);
      }, '#ffdd8c', 1.8);
      this.text(g, 'u(x, t), periodica: x ∈ [0, 2)', 8 * s, 12 * s);
      return;
    }
    const { k1, k2, t, V } = this;
    const x = (a) => HALF * (2 * a - 1) + V * t;
    [[k1, BLUE], [k2, RED]].forEach(([k, color]) => trace((a) => soliton(k, x(a), t, freeCentre(k, k1, k2, 0)), color, 1, [4, 4]));
    trace((a) => twoSoliton(k1, k2, x(a), t), '#ffdd8c', 2);
    this.text(g, 'tratteggio: da soli', 8 * s, 12 * s);
    this.text(g, 'riferimento alla velocità media', w - 8 * s, 12 * s, 'right');
  }

  /** Il piano (x, t) dell'urto, calcolato una volta per coppia di solitoni. */
  pairMap() {
    if (this.map) return this.map;
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 240;
    const g = canvas.getContext('2d');
    const image = g.createImageData(200, 240);
    const top = this.k1 ** 2 / 2;
    for (let j = 0; j < 240; j++) {
      const t = this.T * (1 - (2 * (j + 0.5)) / 240);
      for (let i = 0; i < 200; i++) {
        const x = HALF * ((2 * (i + 0.5)) / 200 - 1) + this.V * t;
        image.data.set(shade(Math.min(1, twoSoliton(this.k1, this.k2, x, t) / top)), 4 * (j * 200 + i));
      }
    }
    g.putImageData(image, 0, 0);
    this.map = canvas;
    return canvas;
  }

  /** Aggiunge al diagramma di Zabusky–Kruskal le righe fino all'istante corrente. */
  addRows() {
    const { n } = this.zk;
    const height = this.history.height;
    const reached = Math.min(height, Math.floor((this.t / (ZK_END * BREAKING)) * height) + 1);
    if (reached <= this.rows) return;
    const g = this.history.getContext('2d');
    const image = g.createImageData(n, 1);
    for (let j = 0; j < n; j++) image.data.set(shade(Math.max(-1, Math.min(1, this.u[j] / 2.4))), 4 * j);
    for (; this.rows < reached; this.rows++) g.putImageData(image, 0, height - 1 - this.rows);
  }

  drawDiagram() {
    const { g, canvas } = this.diagram;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    g.clearRect(0, 0, w, h);
    const zk = this.mode === 'zk';
    g.drawImage(zk ? this.history : this.pairMap(), 0, 0, w, h);
    const Y = zk ? (t) => h - (t / (ZK_END * BREAKING)) * h : (t) => h / 2 - (t / this.T) * (h / 2);
    if (!zk) {
      const X = (x, t) => ((x - this.V * t + HALF) / (2 * HALF)) * w;
      g.lineWidth = s;
      g.setLineDash([4 * s, 4 * s]);
      [[this.k1, BLUE], [this.k2, RED]].forEach(([k, color]) => {
        g.strokeStyle = color;
        g.beginPath();
        for (const t of [-this.T, this.T]) g[t < 0 ? 'moveTo' : 'lineTo'](X(freeCentre(k, this.k1, this.k2, t), t), Y(t));
        g.stroke();
      });
      g.setLineDash([]);
    }
    g.strokeStyle = 'rgba(241,234,219,0.6)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(0, Y(this.t));
    g.lineTo(w, Y(this.t));
    g.stroke();
    this.text(g, '↑ t', 8 * s, 12 * s);
    this.text(g, 'x →', w - 8 * s, h - 10 * s, 'right');
  }

  tick(dt) {
    if (!this.playing) return;
    if (this.mode === 'zk') {
      /* circa 2 t_B al secondo */
      const steps = Math.round((dt * 2 * BREAKING) / 0.001);
      for (let i = 0; i < steps && this.t < ZK_END * BREAKING; i++) {
        this.zk.step();
        this.t = this.zk.t;
      }
      this.u = this.zk.values();
      this.addRows();
    } else {
      this.t += (dt * 2 * this.T) / 11;
      if (this.t > this.T) this.t = -this.T;
    }
    this.draw();
    this.describe();
  }
}
