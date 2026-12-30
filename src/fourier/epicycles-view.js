/** Epicicli di Fourier: si disegna una curva chiusa e una catena di cerchi la ripercorre. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { resample, dft, order, chain, relativeError, SHAPES } from './fourier.js';

const SHEET = {
  title: 'Cerchi su cerchi',
  challenge: 'Disegna con il dito una figura chiusa, senza staccarlo. Una catena di cerchi, ognuno a velocità costante, la ridisegnerà da sola. Quanti cerchi servono perché la si riconosca? E perché gli angoli sono gli ultimi ad arrivare?',
  idea: 'Un moto periodico nel piano è una somma di rotazioni uniformi. Ogni cerchio ha un raggio, una fase iniziale e un numero intero di giri per periodo; il segno del numero dice il verso. Messi uno sulla punta dell’altro, l’ultimo tiene la penna.',
  hood: [
    '<em>La serie.</em> La curva è <i>z</i>(<i>t</i>) = Σ<sub><i>k</i></sub> <i>c<sub>k</sub></i> e<sup>2π<i>ikt</i></sup>, con <i>c<sub>k</sub></i> = ∫<sub>0</sub><sup>1</sup> <i>z</i>(<i>t</i>) e<sup>−2π<i>ikt</i></sup> d<i>t</i>. Il termine <i>c</i><sub>0</sub> è il baricentro; gli altri sono i cerchi, di raggio |<i>c<sub>k</sub></i>|.',
    '<em>Parseval.</em> L’errore quadratico medio di una somma parziale è la somma dei |<i>c<sub>k</sub></i>|<sup>2</sup> lasciati fuori. Perciò, a parità di numero di cerchi, tenere i più grandi dà la migliore approssimazione in <i>L</i><sup>2</sup>: confronta con l’ordine per frequenza.',
    '<em>Simmetrie.</em> Se <i>z</i>(<i>t</i> + 1/<i>n</i>) = e<sup>2π<i>i</i>/<i>n</i></sup> <i>z</i>(<i>t</i>), restano solo le frequenze <i>k</i> ≡ 1 (mod <i>n</i>): guarda lo spettro della stella (<i>n</i> = 5) e del quadrato (<i>n</i> = 4).',
    '<em>Regolarità e decadimento.</em> Più la curva è regolare, più i coefficienti decadono in fretta. Per una spezzata a velocità costante la derivata salta agli angoli e <i>c<sub>k</sub></i> = O(1/<i>k</i><sup>2</sup>): la serie converge uniformemente, ma adagio vicino agli spigoli.',
    '<em>Nel computer.</em> Il tratto è ricampionato in 256 punti equidistanti in lunghezza d’arco e trasformato con la DFT (la FFT di Cooley e Tukey fa lo stesso conto in <i>N</i> log <i>N</i> operazioni).',
    '<em>Un antenato.</em> Deferenti ed epicicli dell’astronomia tolemaica sono somme finite di rotazioni uniformi: con abbastanza termini si può imitare qualunque orbita periodica.',
  ],
  refs: [
    'J. Fourier, <i>Théorie analytique de la chaleur</i>, 1822.',
    'N. R. Hanson, Isis 51 (1960), 150–158.',
    'J. W. Cooley, J. W. Tukey, Math. Comp. 19 (1965), 297–301.',
    'E. M. Stein, R. Shakarchi, <i>Fourier Analysis</i>, Princeton University Press, 2003.',
  ],
};

const N = 256;
const PERIOD = 12;
const PRESETS = [['Cuore', 'cuore'], ['Stella', 'stella'], ['Quadrato', 'quadrato'], ['π', 'pi']];

export class EpicyclesLab extends Lab {
  constructor() {
    super({ id: 'epicicli', title: 'Epicicli di Fourier', formula: '<i>z</i>(<i>t</i>) = Σ <i>c<sub>k</sub></i> e<sup>2π<i>ikt</i></sup>', sheet: SHEET, parent: '#/fourier' });
    this.plane = this.panel('panel--section panel--plot panel--wide', 'Disegna una curva chiusa con il dito');
    this.bars = this.panel('panel--section panel--plot', 'Lo spettro: ampiezza dei coefficienti');
    this.plane.canvas.style.cursor = 'crosshair';
    this.shapes = this.row('Figure', PRESETS.map(([label, id]) => [label, () => this.load(id)]));
    this.count = this.slider('<i>K</i>', { min: 1, max: N - 1, step: 1, value: 40, label: 'Numero di cerchi' }, (v) => {
      this.growing = false;
      this.use(v);
    });
    this.orders = this.row('Ordine', [
      ['Per grandezza', () => this.sort(true)],
      ['Per frequenza', () => this.sort(false)],
    ]);
    [this.grow, this.follow, this.pause] = this.row('Comandi', [
      ['Uno alla volta', () => { this.growing = !this.growing; this.playing = true; if (this.growing) this.restart(1); this.sync(); }],
      ['Segui la punta', () => { this.close = !this.close; this.sync(); this.draw(); }],
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
    ]);
    this.readout = this.readoutBox();
    this.bySize = true;
    this.K = 40;
    this.t = 0;
    this.stroke = null;
    onDrag(this.plane.canvas, (p, phase) => this.sketch(p, phase));
    this.load('pi');
  }

  onShow() { this.sync(); }

  onHide() { this.stroke = null; }

  get unit() {
    const { width, height } = this.plane.canvas;
    return 0.43 * Math.min(width, height);
  }

  sketch([px, py], phase) {
    const { width, height } = this.plane.canvas;
    const point = [(px - width / 2) / this.unit, (height / 2 - py) / this.unit];
    if (phase === 'start') {
      /* mentre si disegna la vista torna intera, altrimenti il tratto non sta sotto il dito */
      this.close = false;
      this.stroke = [point];
      this.sync();
    } else if (this.stroke) {
      const last = this.stroke.at(-1);
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) > 0.012) this.stroke.push(point);
      if (phase === 'end') {
        const xs = this.stroke.map((p) => p[0]);
        const ys = this.stroke.map((p) => p[1]);
        const size = Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
        const stroke = this.stroke;
        this.stroke = null;
        /* un tocco o uno sgorbio minuscolo non sostituisce la figura */
        if (stroke.length > 8 && size > 0.2) {
          this.shape = null;
          this.set(stroke);
        }
      }
    }
    this.draw();
  }

  load(id) {
    this.shape = id;
    this.set(SHAPES[id]);
  }

  set(points) {
    this.original = resample(points, N);
    this.coefficients = dft(this.original);
    this.series = order(this.coefficients, this.bySize);
    this.restart(this.growing ? 1 : this.K);
  }

  sort(bySize) {
    this.bySize = bySize;
    this.series = order(this.coefficients, bySize);
    this.use(this.K);
  }

  restart(count) {
    this.t = 0;
    this.use(count);
  }

  use(count) {
    this.K = count;
    this.count.input.value = count;
    this.count.output.textContent = count;
    /* la curva intera con K cerchi */
    this.curve = Array.from({ length: 721 }, (_, i) => chain(this.series, count, i / 720).at(-1));
    this.sync();
    this.draw();
  }

  sync() {
    if (!this.series) return;
    this.shapes.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i][1] === this.shape)));
    this.orders.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === this.bySize)));
    this.grow.setAttribute('aria-pressed', String(Boolean(this.growing)));
    this.follow.setAttribute('aria-pressed', String(Boolean(this.close)));
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    const error = 100 * relativeError(this.series, this.K);
    this.readout.innerHTML = `<span class="math"><i>K</i> = ${this.K} cerchi su ${N - 1}. Errore quadratico medio relativo: ${it(error, error < 1 ? 2 : 1)}%.</span>`;
  }

  draw() {
    if (!this.open || !this.curve) return;
    this.drawPlane();
    this.drawBars();
  }

  drawPlane() {
    const { g, canvas } = this.plane;
    if (!canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const line = (points, color, width, at, closed = false) => {
      g.strokeStyle = color;
      g.lineWidth = width * s;
      g.beginPath();
      points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
      if (closed) g.closePath();
      g.stroke();
    };
    if (this.stroke) {
      const at = ([x, y]) => [w / 2 + x * this.unit, h / 2 - y * this.unit];
      line(this.stroke, '#ffdd8c', 2.5, at);
      g.setLineDash([4 * s, 5 * s]);
      line([this.stroke.at(-1), this.stroke[0]], 'rgba(255,221,140,0.5)', 1.5, at);
      g.setLineDash([]);
      return;
    }
    const centres = chain(this.series, this.K, this.t);
    const tip = centres.at(-1);
    const zoom = this.close ? 5 : 1;
    const [ox, oy] = this.close ? tip : [0, 0];
    const k = this.unit * zoom;
    const at = ([x, y]) => [w / 2 + (x - ox) * k, h / 2 - (y - oy) * k];
    line(this.original, 'rgba(160,175,215,0.35)', 1, at, true);
    line(this.curve, 'rgba(196,165,107,0.3)', 1.2, at);
    for (let i = 0; i < this.K; i++) {
      const radius = this.series.terms[i].r * k;
      if (radius < 0.7 * s) continue;
      const [x, y] = at(centres[i]);
      g.strokeStyle = 'rgba(140,196,238,0.32)';
      g.lineWidth = s;
      g.beginPath();
      g.arc(x, y, radius, 0, 2 * Math.PI);
      g.stroke();
    }
    line(centres, 'rgba(241,234,219,0.75)', 1, at);
    /* la scia: l’ultimo tratto percorso, sempre più tenue */
    const now = this.t * 720;
    const length = 560;
    for (let part = 7; part >= 0; part--) {
      const from = now - (length * (part + 1)) / 8;
      const to = now - (length * part) / 8;
      const points = [];
      for (let i = Math.ceil(from); i <= Math.floor(to); i++) points.push(this.curve[((i % 720) + 720) % 720]);
      if (part === 0) points.push(tip);
      else points.push(this.curve[((Math.floor(to) + 1) % 720 + 720) % 720]);
      line(points, `rgba(255,221,140,${1 - part * 0.115})`, 2.8, at);
    }
    const [x, y] = at(tip);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(x, y, 3.5 * s, 0, 2 * Math.PI);
    g.fill();
  }

  /* |cₖ| in scala logaritmica, per le frequenze da −40 a 40 */
  drawBars() {
    const { g, canvas } = this.bars;
    if (!canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const span = 40;
    g.clearRect(0, 0, w, h);
    const used = new Set(this.series.terms.slice(0, this.K).map((c) => c.k));
    const top = Math.log10(this.series.terms.reduce((m, c) => Math.max(m, c.r), 1e-12));
    /* nei pannelli alti il grafico resta di proporzioni leggibili, al centro */
    const high = Math.min(h - 44 * s, 1.1 * w);
    const [left, base] = [10 * s, (h + high) / 2];
    const step = (w - 2 * left) / (2 * span + 1);
    for (const { k, r } of this.coefficients) {
      if (Math.abs(k) > span || k === 0) continue;
      const size = Math.max(0, 1 + (Math.log10(r + 1e-12) - top) / 4);
      g.fillStyle = used.has(k) ? '#e6c882' : 'rgba(140,160,200,0.35)';
      g.fillRect(left + (k + span) * step, base - size * high, Math.max(1, step - s), size * high);
    }
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${11 * s}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.fillText('|cₖ| (scala logaritmica)', left, base - high - 8 * s);
    g.textAlign = 'center';
    for (const k of [-span, -20, 0, 20, span]) {
      g.fillText(k < 0 ? `−${-k}` : String(k), left + (k + span + 0.5) * step, base + 14 * s);
    }
  }

  tick(dt) {
    if (!this.playing || this.stroke) return;
    this.t += dt / PERIOD;
    /* uno alla volta: a ogni giro breve se ne aggiunge uno, poi sempre di più */
    if (this.growing) {
      this.wait = (this.wait ?? 0) + dt;
      if (this.wait > 0.5) {
        this.wait = 0;
        if (this.K >= N - 1) this.growing = false;
        else this.use(Math.min(N - 1, this.K + Math.max(1, Math.floor(this.K / 8))));
      }
    }
    this.t %= 1;
    this.drawPlane();
  }
}
