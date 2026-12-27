/** FPUT: sopra la catena che si muove, sotto l'energia dei modi normali. */
import { Lab, it } from '../dynamics/lab.js';
import { N, omega, createChain, advance, totalEnergy, modeEnergies, effectiveModes } from './fput.js';

const SHEET = {
  title: 'L’esperimento che doveva essere noioso',
  challenge: 'Trentuno masse unite da molle quasi perfette. Metti tutta l’energia nell’onda più lunga e aspetta che la piccola non linearità la sparpagli fra tutte le altre. Succede? Guarda cosa fa il modo 1 verso <i>t</i> = 150 periodi.',
  idea: 'Con molle lineari ogni modo normale conserva la sua energia per sempre. La non linearità li accoppia e ci si aspettava l’equipartizione: la stessa energia media a ogni modo. A bassa energia invece l’energia resta fra i primi modi e torna quasi tutta al primo. Alzando l’energia nel modello β la ricorrenza sparisce.',
  hood: [
    'Estremi fissi, <i>N</i> = 31. <i>H</i> = Σ <i>p<sub>j</sub></i><sup>2</sup>/2 + Σ <i>V</i>(<i>q</i><sub><i>j</i>+1</sub> − <i>q<sub>j</sub></i>), con <i>V</i>(<i>r</i>) = <i>r</i><sup>2</sup>/2 + α<i>r</i><sup>3</sup>/3 + β<i>r</i><sup>4</sup>/4. Qui α = ¼ (modello α) oppure β = ¼ (modello β). Si parte da fermi con <i>q<sub>j</sub></i> = <i>A</i> sin(π<i>j</i>/32).',
    '<em>Modi normali.</em> <i>Q<sub>k</sub></i> = √(2/(<i>N</i>+1)) Σ <i>q<sub>j</sub></i> sin(π<i>jk</i>/(<i>N</i>+1)), ω<sub><i>k</i></sub> = 2 sin(π<i>k</i>/2(<i>N</i>+1)), <i>E<sub>k</sub></i> = (<i>P<sub>k</sub></i><sup>2</sup> + ω<sub><i>k</i></sub><sup>2</sup><i>Q<sub>k</sub></i><sup>2</sup>)/2. Il tempo è in periodi <i>T</i><sub>1</sub> = 2π/ω<sub>1</sub>.',
    '<em>Quanti modi sono accesi.</em> Con <i>e<sub>k</sub></i> la frazione di energia media del modo <i>k</i>, il numero effettivo è exp(−Σ <i>e<sub>k</sub></i> ln <i>e<sub>k</sub></i>): vale 1 se è acceso un solo modo, <i>N</i> in equipartizione.',
    '<em>Il limite continuo.</em> Per onde lunghe e piccola ampiezza il modello α è descritto, in forma normale risonante, da due equazioni di KdV disaccoppiate: Bambusi e Ponno lo dimostrano per la catena periodica e ne deducono la metastabilità di un pacchetto di modi bassi sulle scale di tempo di validità dell’approssimazione. È il filo aperto da Zabusky e Kruskal con i solitoni.',
    '<em>KAM e soglie.</em> Il teorema KAM garantisce tori invarianti a energie abbastanza piccole (Rink per la catena β periodica), ma le stime note peggiorano al crescere di <i>N</i>. Izrailev e Chirikov proposero una soglia di sovrapposizione delle risonanze oltre la quale il moto diventa caotico.',
    '<em>q-breather.</em> Flach, Ivanchenko e Kanakov continuano il singolo modo lineare in orbite periodiche esatte della catena non lineare, localizzate esponenzialmente nello spazio dei modi. Il dato iniziale dell’esperimento sta vicino a una di queste, e questo spiega la lunga localizzazione.',
    '<em>Metastabilità non è integrabilità.</em> La ricorrenza non dice che l’equipartizione non arrivi mai: dice che può essere lentissima.',
    '<em>Numerica.</em> Velocity Verlet, simplettico, con passo 0,1: l’errore sull’energia oscilla senza accumularsi.',
  ],
  refs: [
    'E. Fermi, J. Pasta, S. Ulam, Studies of nonlinear problems, Los Alamos LA-1940 (1955). Il programma fu di Mary Tsingou.',
    'N. J. Zabusky, M. D. Kruskal, Phys. Rev. Lett. 15 (1965), 240.',
    'F. M. Izrailev, B. V. Chirikov, Dokl. Akad. Nauk SSSR 166 (1966), 57.',
    'R. Livi, M. Pettini, S. Ruffo, M. Sparpaglione, A. Vulpiani, Phys. Rev. A 31 (1985), 1039.',
    'B. Rink, Comm. Math. Phys. 218 (2001), 665.',
    'S. Flach, M. V. Ivanchenko, O. I. Kanakov, Phys. Rev. Lett. 95 (2005), 064102 (q-breather).',
    'D. Bambusi, A. Ponno, Comm. Math. Phys. 264 (2006), 539.',
  ],
};

const T1 = (2 * Math.PI) / omega(1);
const H = 0.1;
const SPEEDS = [['Lento', 3], ['Normale', 12], ['Veloce', 48]]; // periodi T₁ al secondo
const PRESETS = [
  ['Esperimento del 1955', 'alpha', 1],
  ['β, poca energia', 'beta', 1],
  ['β, oltre la soglia', 'beta', 12],
];
const COLORS = ['#ffdd8c', '#8cc4ee', '#e89680', '#b7d39a', '#c9a8e6'];
const AMAX = { alpha: 5, beta: 16 };

export class FputLab extends Lab {
  constructor() {
    super({ id: 'fput', title: 'Fermi–Pasta–Ulam–Tsingou', formula: '<i>V</i>(<i>r</i>) = <i>r</i><sup>2</sup>/2 + α<i>r</i><sup>3</sup>/3 + β<i>r</i><sup>4</sup>/4', sheet: SHEET, parent: '#/statistica' });
    this.chain = this.panel('panel--section panel--plot', 'La catena di masse');
    this.chart = this.panel('panel--section panel--plot panel--wide', 'Energia dei modi normali');
    this.model = 'alpha';
    this.view = 'time';
    this.rate = 12;
    this.presets = this.row('Casi notevoli', PRESETS.map(([label, model, A]) => [label, () => this.choose(model, A)]));
    this.models = this.row('Modello', [['Modello α', () => this.choose('alpha', Math.min(this.A, AMAX.alpha))], ['Modello β', () => this.choose('beta', this.A)]]);
    this.amplitude = this.slider('<i>A</i>', { min: 0.2, max: AMAX.alpha, step: 0.1, value: 1, label: 'Ampiezza iniziale del modo 1' }, (A) => this.choose(this.model, A));
    this.views = this.row('Grafico', [['Modi 1–5 nel tempo', () => this.show_('time')], ['Tutti i modi', () => this.show_('spectrum')]]);
    this.speeds = this.row('Velocità', SPEEDS.map(([label, rate]) => [label, () => { this.rate = rate; this.sync(); }]));
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
    this.choose('alpha', 1);
  }

  onShow() { this.sync(); }

  choose(model, A) {
    this.model = model;
    this.A = A;
    this.amplitude.input.max = AMAX[model];
    this.amplitude.input.value = A;
    this.restart();
  }

  restart() {
    this.state = createChain({ [this.model]: 0.25, amplitude: this.A });
    this.H0 = totalEnergy(this.state);
    this.energies = modeEnergies(this.state);
    this.sum = new Float64Array(N);
    this.samples = 0;
    this.history = [];
    this.interval = 0.5; // periodi fra due campioni del grafico
    this.next = 0;
    this.carry = 0;
    this.record();
    this.amplitude.output.textContent = `${it(this.A, 1)}`;
    this.sync();
    this.draw();
  }

  show_(view) {
    this.view = view;
    this.sync();
    this.drawChart();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.models.forEach((b, i) => b.setAttribute('aria-pressed', String(this.model === ['alpha', 'beta'][i])));
    this.views.forEach((b, i) => b.setAttribute('aria-pressed', String(this.view === ['time', 'spectrum'][i])));
    this.speeds.forEach((b, i) => b.setAttribute('aria-pressed', String(this.rate === SPEEDS[i][1])));
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(this.model === PRESETS[i][1] && this.A === PRESETS[i][2])));
    this.describe();
  }

  record() {
    modeEnergies(this.state, this.energies);
    const total = this.energies.reduce((a, b) => a + b, 0);
    for (let k = 0; k < N; k++) this.sum[k] += this.energies[k] / total;
    this.samples++;
    this.history.push([this.state.t / T1, ...Array.from(this.energies.subarray(0, 5), (E) => E / total)]);
    /* quando i punti diventano troppi se ne tiene uno su due */
    if (this.history.length > 1400) {
      this.history = this.history.filter((_, i) => i % 2 === 0);
      this.interval *= 2;
    }
  }

  describe() {
    const average = Array.from(this.sum, (v) => v / this.samples);
    const share = this.energies[0] / this.energies.reduce((a, b) => a + b, 0);
    this.readout.innerHTML = `<span class="math"><i>t</i> = ${Math.round(this.state.t / T1)} <i>T</i><sub>1</sub>, <i>E</i> = ${it(this.H0, this.H0 < 1 ? 3 : 1)}</span>. Modo 1: <b>${Math.round(100 * share)}%</b>. Modi effettivi (media): <b>${it(effectiveModes(average), 1)}</b> su ${N}.`;
  }

  draw() {
    this.drawChain();
    this.drawChart();
  }

  text(g, value, x, y, align = 'left', color = 'rgba(160,164,184,0.95)') {
    g.font = `${12 * this.scale}px STIX Two Text, serif`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(value, x, y);
  }

  drawChain() {
    const { g, canvas } = this.chain;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const { q } = this.state;
    const X = (j) => 14 * s + (j / (N + 1)) * (w - 28 * s);
    const unit = (h / 2 - 18 * s) / Math.max(this.A, 0.2) / 1.25;
    const Y = (j) => h / 2 - Math.max(-h / 2 + 8 * s, Math.min(h / 2 - 8 * s, q[j] * unit));
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(196,165,107,0.3)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(X(0), h / 2);
    g.lineTo(X(N + 1), h / 2);
    g.stroke();
    g.strokeStyle = 'rgba(170,184,225,0.7)';
    g.beginPath();
    for (let j = 0; j <= N + 1; j++) g[j ? 'lineTo' : 'moveTo'](X(j), Y(j));
    g.stroke();
    for (let j = 0; j <= N + 1; j++) {
      g.fillStyle = j === 0 || j === N + 1 ? '#c4a56b' : '#ffdd8c';
      g.beginPath();
      g.arc(X(j), Y(j), 2.8 * s, 0, 2 * Math.PI);
      g.fill();
    }
    this.text(g, 'spostamenti qⱼ (disegnati in verticale)', 8 * s, 12 * s);
  }

  drawChart() {
    const { g, canvas } = this.chart;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const left = 34 * s;
    const top = 24 * s;
    const bottom = h - 20 * s;
    const Y = (v) => bottom - v * (bottom - top);
    g.clearRect(0, 0, w, h);
    g.lineWidth = s;
    for (const v of [0, 0.5, 1]) {
      g.strokeStyle = 'rgba(196,165,107,0.22)';
      g.beginPath();
      g.moveTo(left, Y(v));
      g.lineTo(w - 8 * s, Y(v));
      g.stroke();
      if (this.view === 'time') this.text(g, `${100 * v}%`, left - 5 * s, Y(v), 'right');
    }
    if (this.view === 'time') {
      const end = Math.max(200, this.state.t / T1);
      const X = (t) => left + (t / end) * (w - left - 8 * s);
      for (let k = 4; k >= 0; k--) {
        g.strokeStyle = COLORS[k];
        g.lineWidth = (k ? 1.1 : 1.9) * s;
        g.beginPath();
        this.history.forEach((row, i) => g[i ? 'lineTo' : 'moveTo'](X(row[0]), Y(row[k + 1])));
        g.stroke();
      }
      COLORS.forEach((color, k) => this.text(g, `modo ${k + 1}`, left + k * ((w - left) / 5), 11 * s, 'left', color));
      this.text(g, '0', left, h - 9 * s);
      this.text(g, `t / T₁ = ${Math.round(end)}`, w - 8 * s, h - 9 * s, 'right');
      return;
    }
    /* spettro: barre istantanee e media temporale, scala logaritmica */
    const total = this.energies.reduce((a, b) => a + b, 0);
    const level = (e) => Math.max(0, 1 + Math.log10(e || 1e-30) / 6); // da 10⁻⁶ a 1
    const step = (w - left - 8 * s) / N;
    g.fillStyle = 'rgba(140,196,238,0.55)';
    for (let k = 0; k < N; k++) {
      const y = Y(level(this.energies[k] / total));
      g.fillRect(left + k * step + step * 0.15, y, step * 0.7, bottom - y);
    }
    g.strokeStyle = '#ffdd8c';
    g.lineWidth = 1.8 * s;
    g.beginPath();
    for (let k = 0; k < N; k++) g[k ? 'lineTo' : 'moveTo'](left + (k + 0.5) * step, Y(level(this.sum[k] / this.samples)));
    g.stroke();
    for (const [v, label] of [[0, '10⁻⁶'], [0.5, '10⁻³'], [1, '1']]) this.text(g, label, left - 5 * s, Y(v), 'right');
    this.text(g, 'frazione di energia: barre ora, linea in media', left, 11 * s);
    this.text(g, 'k = 1', left, h - 9 * s);
    this.text(g, `k = ${N}`, w - 8 * s, h - 9 * s, 'right');
  }

  tick(dt) {
    if (!this.playing) return;
    this.carry += dt * this.rate;
    let moved = false;
    while (this.carry >= this.interval) {
      this.carry -= this.interval;
      advance(this.state, Math.round((this.interval * T1) / H), H);
      this.record();
      moved = true;
    }
    if (!moved) return;
    this.draw();
    this.describe();
  }
}
