/**
 * Pendolo di Kapitza: sopra il pendolo col perno che vibra, sotto il potenziale efficace
 * oppure il diagramma di stabilità dell'equazione di Mathieu.
 */
import { Lab, it } from './lab.js';
import { timeStep, step, release, slowAngle, effective, mathieuTrace, mathieuPoint, linearlyStable } from './kapitza.js';

const SHEET = {
  title: 'La matita che sta sulla punta',
  challenge: 'Un pendolo rovesciato cade. Fai vibrare in fretta il perno su e giù: resta in piedi. Trascinalo per spostarlo e vedi fin dove torna. Poi abbassa ω finché cade, e prova la risonanza che fa impazzire la posizione di riposo.',
  idea: 'La vibrazione è troppo veloce perché il pendolo la segua: trema appena, ma quel tremore, mediato su un periodo, spinge sempre verso la verticale. È come se nascesse una buca di potenziale in cima. La buca c’è solo se <i>a</i>ω supera √(2<i>g</i>ℓ).',
  hood: [
    'Con θ misurato dalla verticale verso l’alto e il perno in <i>a</i> cos ω<i>t</i>: d<sup>2</sup>θ/d<i>t</i><sup>2</sup> = (<i>g</i> − <i>a</i>ω<sup>2</sup> cos ω<i>t</i>) sin θ / ℓ.',
    '<em>Media.</em> Per <i>a</i>/ℓ piccolo e ω grande si scrive θ ≈ Θ + (<i>a</i>/ℓ) sin Θ cos ω<i>t</i>, e l’angolo lento Θ si muove nel potenziale <i>U</i>(Θ) = (<i>g</i>/ℓ) cos Θ + (<i>a</i>ω/2ℓ)<sup>2</sup> sin<sup>2</sup>Θ. La cima è un minimo se <i>a</i><sup>2</sup>ω<sup>2</sup> > 2<i>g</i>ℓ; il bordo della buca è in cos Θ = 2<i>g</i>ℓ/(<i>a</i><sup>2</sup>ω<sup>2</sup>).',
    '<em>Mathieu.</em> Con <i>z</i> = ω<i>t</i>/2 la linearizzazione diventa <i>y</i>″ + (α − 2<i>q</i> cos 2<i>z</i>) <i>y</i> = 0, con <i>q</i> = 2<i>a</i>/ℓ e α = −4<i>g</i>/(ℓω<sup>2</sup>) in alto, +4<i>g</i>/(ℓω<sup>2</sup>) in basso. È stabile se la traccia della monodromia ha modulo minore di 2. Per <i>q</i> piccolo la cima è stabile tra α<sub>0</sub> = −<i>q</i><sup>2</sup>/2 + 7<i>q</i><sup>4</sup>/128 − … e β<sub>1</sub> = 1 − <i>q</i> − <i>q</i><sup>2</sup>/8 + …: il primo bordo ridà la condizione della media, il secondo dice che vicino a <i>q</i> ≈ 0,908 e oltre la cima si perde di nuovo, cosa che la media non vede.',
    '<em>Risonanza parametrica.</em> In basso le lingue di instabilità nascono in α = <i>n</i><sup>2</sup>, cioè ω = 2ω<sub>0</sub>/<i>n</i>: la principale è ω = 2ω<sub>0</sub>.',
    '<em>Non lineare.</em> La stabilità lineare non basta. Bartuccelli, Gentile e Georgiou hanno dimostrato, con serie di Lindstedt e tori KAM, che per un insieme di misura piena della regione di stabilità lineare nello spazio dei parametri la posizione rovesciata è stabile anche per il sistema completo.',
  ],
  refs: [
    'A. Stephenson, Philos. Mag. 15 (1908), 233.',
    'P. L. Kapitza, Zh. Eksp. Teor. Fiz. 21 (1951), 588.',
    'NIST Digital Library of Mathematical Functions, §28 (funzioni di Mathieu).',
    'M. V. Bartuccelli, G. Gentile, K. V. Georgiou, Discrete Contin. Dyn. Syst. 9 (2003), 413.',
  ],
};

const RATE = 2; // unità di tempo 1/ω₀ al secondo
const PRESETS = [
  ['Resta in piedi', 0.1, 20, 0.35],
  ['Troppo lento', 0.1, 10, 0.35],
  ['Risonanza ω = 2ω₀', 0.1, 2, Math.PI - 0.15],
  ['Vibrazione troppo ampia', 0.55, 20, 0.1],
];
const Q_MAX = 1.2;
const Y_MAX = 1.4; // l'asse α è in scala radice con segno: l'ordinata è segno(α)·√|α|
const root = (a) => Math.sign(a) * Math.sqrt(Math.abs(a));
const wrap = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI));

export class KapitzaLab extends Lab {
  constructor() {
    super({ id: 'kapitza', title: 'Pendolo di Kapitza', formula: 'ℓ θ″ = (<i>g</i> − <i>aω</i><sup>2</sup> cos <i>ωt</i>) sin θ', sheet: SHEET });
    this.pendulum = this.panel('panel--pendulum', 'Pendolo col perno che vibra: trascinalo');
    this.chart = this.panel('panel--section', 'Grafico di stabilità');
    this.view = 'potential';
    this.amplitude = this.slider('<i>a</i>/ℓ', { min: 0.01, max: 0.6, step: 0.005, value: 0.1, label: 'Ampiezza della vibrazione' }, () => this.change());
    this.frequency = this.slider('ω/ω<sub>0</sub>', { min: 1.5, max: 40, step: 0.1, value: 20, label: 'Frequenza della vibrazione' }, () => this.change());
    this.presets = this.row('Casi notevoli', PRESETS.map(([label, eps, Omega, start]) => [label, () => {
      this.amplitude.input.value = eps;
      this.frequency.input.value = Omega;
      this.start = start;
      this.change();
      this.restart();
    }]));
    this.charts = this.row('Grafico', [
      ['Potenziale efficace', () => this.showChart('potential')],
      ['Diagramma di Mathieu', () => this.showChart('mathieu')],
    ]);
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
    this.start = 0.35;
    this.bindDrag();
    this.change();
    this.restart();
  }

  onShow() { this.sync(); }

  change() {
    this.eps = +this.amplitude.input.value;
    this.Omega = +this.frequency.input.value;
    this.amplitude.output.textContent = it(this.eps, 3);
    this.frequency.output.textContent = it(this.Omega, 1);
    /* cambiando parametri il moto continua da dove si trova */
    if (this.state) this.state = { ...this.state, t: 0 };
    this.describe();
    this.draw();
  }

  restart() {
    this.state = release(this.start, this.eps);
    this.carry = 0;
    this.draw();
    this.sync();
  }

  showChart(view) {
    this.view = view;
    this.sync();
    this.drawChart();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.charts.forEach((b, i) => b.setAttribute('aria-pressed', String(this.view === ['potential', 'mathieu'][i])));
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(this.eps === PRESETS[i][1] && this.Omega === PRESETS[i][2])));
  }

  describe() {
    const product = this.eps * this.Omega;
    const verdict = (top) => (linearlyStable(this.eps, this.Omega, top) ? 'stabile' : 'instabile');
    this.readout.innerHTML = `<span class="math"><i>aω</i>/√(<i>g</i>ℓ) = ${it(product, 2)} ${product > Math.SQRT2 ? '>' : '<'} √2</span>. Media: in cima ${product > Math.SQRT2 ? 'c’è una buca' : 'non c’è una buca'}. Mathieu: l’alto è <b>${verdict(true)}</b>, il basso è <b>${verdict(false)}</b>.`;
    if (this.pause) this.sync();
  }

  /* ───────────── pendolo ───────────── */

  frameOfPendulum() {
    const { width: w, height: h } = this.pendulum.canvas;
    const arm = Math.min(w, h) * 0.3;
    return { arm, cx: w / 2, cy: h / 2 };
  }

  draw() {
    this.drawPendulum();
    this.drawChart();
  }

  drawPendulum() {
    const { g, canvas } = this.pendulum;
    if (!this.open || !canvas.width || !this.state) return;
    const { arm, cx, cy } = this.frameOfPendulum();
    const s = this.scale;
    const { t, th } = this.state;
    const pivot = cy - this.eps * arm * Math.cos(this.Omega * t);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = 'rgba(196,165,107,0.45)';
    g.lineWidth = s;
    g.setLineDash([3 * s, 4 * s]);
    g.beginPath();
    g.moveTo(cx, cy - arm * 1.2);
    g.lineTo(cx, cy + arm * 1.2);
    g.stroke();
    g.setLineDash([]);
    /* la corsa del perno */
    g.lineWidth = 5 * s;
    g.beginPath();
    g.moveTo(cx, cy - this.eps * arm);
    g.lineTo(cx, cy + this.eps * arm);
    g.stroke();
    const bob = [cx + arm * Math.sin(th), pivot - arm * Math.cos(th)];
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(241,234,219,0.9)';
    g.lineWidth = 2.4 * s;
    g.beginPath();
    g.moveTo(cx, pivot);
    g.lineTo(...bob);
    g.stroke();
    g.fillStyle = '#ffdd8c';
    g.beginPath();
    g.arc(...bob, 9 * s, 0, 2 * Math.PI);
    g.fill();
    g.fillStyle = '#c4a56b';
    g.beginPath();
    g.arc(cx, pivot, 4 * s, 0, 2 * Math.PI);
    g.fill();
  }

  bindDrag() {
    const box = this.pendulum.box;
    let active = null;
    const grab = (e) => {
      const rect = this.pendulum.canvas.getBoundingClientRect();
      const { cx, cy } = this.frameOfPendulum();
      const dx = (e.clientX - rect.left) * this.scale - cx;
      const dy = (e.clientY - rect.top) * this.scale - cy;
      this.start = Math.atan2(dx, -dy);
      this.restart();
    };
    box.addEventListener('pointerdown', (e) => {
      active = e.pointerId;
      box.setPointerCapture(e.pointerId);
      grab(e);
    });
    box.addEventListener('pointermove', (e) => e.pointerId === active && grab(e));
    for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, () => { active = null; });
    this.dragging = () => active !== null;
  }

  /* ───────────── grafici ───────────── */

  drawChart() {
    const { canvas } = this.chart;
    if (!this.open || !canvas.width || !this.state) return;
    if (this.view === 'potential') this.drawPotential();
    else this.drawMathieu();
  }

  text(g, value, x, y, align = 'left') {
    g.font = `${12 * this.scale}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(value, x, y);
  }

  drawPotential() {
    const { g, canvas } = this.chart;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const { eps, Omega } = this;
    const K = (eps * Omega) ** 2 / 4;
    const high = K > 0.5 ? K + 1 / (4 * K) : 1;
    const X = (th) => 12 * s + ((th + Math.PI) / (2 * Math.PI)) * (w - 24 * s);
    const Y = (u) => h - 24 * s - ((u + 1) / (high + 1)) * (h - 52 * s);
    g.clearRect(0, 0, w, h);
    const curve = (f, color, dash) => {
      g.strokeStyle = color;
      g.setLineDash(dash);
      g.beginPath();
      for (let i = 0; i <= 240; i++) {
        const th = -Math.PI + (2 * Math.PI * i) / 240;
        g[i ? 'lineTo' : 'moveTo'](X(th), Y(f(th)));
      }
      g.stroke();
      g.setLineDash([]);
    };
    g.lineWidth = s;
    curve((th) => Math.cos(th), 'rgba(160,164,184,0.5)', [4 * s, 4 * s]);
    g.lineWidth = 1.8 * s;
    curve((th) => effective(th, eps, Omega), '#c4a56b', []);
    const slow = wrap(slowAngle(this.state, eps, Omega));
    g.fillStyle = '#ffdd8c';
    g.beginPath();
    g.arc(X(slow), Y(effective(slow, eps, Omega)), 5 * s, 0, 2 * Math.PI);
    g.fill();
    this.text(g, 'U(Θ) efficace', 8 * s, 13 * s);
    this.text(g, 'solo gravità: tratteggio', w - 8 * s, 13 * s, 'right');
    this.text(g, '−π', X(-Math.PI), h - 11 * s);
    this.text(g, 'cima', X(0), h - 11 * s, 'center');
    this.text(g, 'π', X(Math.PI), h - 11 * s, 'right');
  }

  /** Regioni stabili nel piano (q, α), calcolate una volta per dimensione. */
  stabilityChart(width, height) {
    if (this.cache?.key === `${width}x${height}`) return this.cache.canvas;
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 220;
    const g = canvas.getContext('2d');
    const image = g.createImageData(180, 220);
    for (let j = 0; j < 220; j++) {
      const y = Y_MAX - (2 * Y_MAX * (j + 0.5)) / 220;
      const a = y * Math.abs(y);
      for (let i = 0; i < 180; i++) {
        const stable = Math.abs(mathieuTrace(a, (Q_MAX * (i + 0.5)) / 180, 40)) < 2;
        image.data.set(stable ? [66, 79, 128, 255] : [8, 11, 22, 255], 4 * (j * 180 + i));
      }
    }
    g.putImageData(image, 0, 0);
    this.cache = { key: `${width}x${height}`, canvas };
    return canvas;
  }

  drawMathieu() {
    const { g, canvas } = this.chart;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const left = 30 * s;
    const bottom = 22 * s;
    const X = (q) => left + (q / Q_MAX) * (w - left - 10 * s);
    const Y = (a) => ((Y_MAX - root(a)) / (2 * Y_MAX)) * (h - bottom);
    g.clearRect(0, 0, w, h);
    g.drawImage(this.stabilityChart(w, h), left, 0, w - left - 10 * s, h - bottom);
    g.strokeStyle = 'rgba(196,165,107,0.35)';
    g.lineWidth = s;
    for (const a of [-1, 0, 1]) {
      g.beginPath();
      g.moveTo(left, Y(a));
      g.lineTo(X(Q_MAX), Y(a));
      g.stroke();
      this.text(g, a === -1 ? '−1' : String(a), left - 6 * s, Y(a), 'right');
    }
    /* la soglia prevista dalla media */
    g.strokeStyle = 'rgba(255,157,122,0.9)';
    g.setLineDash([4 * s, 4 * s]);
    g.beginPath();
    for (let i = 0; i <= 80; i++) {
      const q = (Q_MAX * i) / 80;
      g[i ? 'lineTo' : 'moveTo'](X(q), Y(-(q * q) / 2));
    }
    g.stroke();
    g.setLineDash([]);
    for (const [top, color, label] of [[true, '#ffdd8c', 'alto'], [false, '#8cc4ee', 'basso']]) {
      const { a, q } = mathieuPoint(this.eps, this.Omega, top);
      g.fillStyle = color;
      g.beginPath();
      g.arc(X(q), Y(a), 5 * s, 0, 2 * Math.PI);
      g.fill();
      g.strokeStyle = '#080b16';
      g.stroke();
      this.text(g, label, X(q) + (q > 1 ? -9 : 9) * s, Y(a) + (top ? 9 : -9) * s, q > 1 ? 'right' : 'left');
    }
    this.text(g, 'q = 2a/ℓ', X(Q_MAX), h - 10 * s, 'right');
    this.text(g, '0', left, h - 10 * s);
    this.text(g, 'α (scala √) · blu: stabile', left + 6 * s, 11 * s);
  }

  tick(dt) {
    if (!this.playing || this.dragging()) return;
    const h = timeStep(this.Omega);
    this.carry += (dt * RATE) / h;
    for (; this.carry >= 1; this.carry--) this.state = step(this.state, this.eps, this.Omega, h);
    this.drawPendulum();
    if (this.view === 'potential') this.drawPotential();
  }
}
