/** Calore e onde: lo stesso disegno, due destini. Avanti si va sempre; indietro no. */
import { Lab } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { coefficients, synthesize, heat, wave, measure } from './heatwave.js';

const SHEET = {
  title: 'Si può tornare indietro?',
  challenge: 'Disegna col dito un profilo. Sopra è la <b>temperatura</b> di una sbarra, sotto la forma di una <b>corda</b>. Lasciali evolvere. Poi prova a ricostruire il tuo disegno partendo da come sono alla fine, misurato con tre cifre decimali.',
  idea: 'La corda torna esattamente al tuo disegno. La sbarra no: dopo un attimo la ricostruzione <b>esplode</b>. Il calore cancella i dettagli fini così in fretta che finiscono sotto la precisione della misura; andando indietro non si recuperano, si amplifica solo l’errore. È la ragione per cui una foto molto sfocata non si rimette a fuoco a piacere.',
  hood: [
    '<em>Calore:</em> <i>u<sub>t</sub></i> = κ<i>u<sub>xx</sub></i>. Il modo sin(<i>nπx</i>) è moltiplicato per e<sup>−<i>n</i>²π²κ<i>t</i></sup>: indietro nel tempo per e<sup>+<i>n</i>²π²κ<i>t</i></sup>, senza limite in <i>n</i>.',
    '<em>Onde:</em> <i>u<sub>tt</sub></i> = <i>c</i>²<i>u<sub>xx</sub></i>. Ogni modo oscilla soltanto; l’energia ½∫(<i>u<sub>t</sub></i>² + <i>c</i>²<i>u<sub>x</sub></i>²) si conserva e il problema è reversibile.',
    '<em>Problema mal posto</em> (Hadamard): per il calore all’indietro la soluzione non dipende con continuità dai dati. Dati vicinissimi danno passati lontanissimi.',
    '<em>Il conto</em> usa 63 modi e una serie di seni, con estremi fissi. Per la corda si misurano anche le velocità.',
  ],
  refs: ['L. C. Evans, <i>Partial Differential Equations</i>, AMS, capp. 2 e 7.', 'J. Hadamard, <i>Lectures on Cauchy’s Problem in Linear Partial Differential Equations</i>, 1923.'],
};

const N = 63;
const HEAT_TIME = 0.012;
const WAVE_TIME = 3.35;
const SECONDS = 6;

const SHAPES = {
  'Una punta': (x) => Math.max(0, 1 - Math.abs(x - 0.3) / 0.12) * 0.85,
  'Un gradino': (x) => (x > 0.55 && x < 0.8 ? 0.7 : 0),
  'Due gobbe': (x) => 0.7 * Math.exp(-(((x - 0.28) / 0.08) ** 2)) - 0.55 * Math.exp(-(((x - 0.7) / 0.1) ** 2)),
};

export class HeatWaveLab extends Lab {
  constructor() {
    super({ id: 'destini', title: 'Calore e onde', formula: '<i>u<sub>t</sub></i> = <i>u<sub>xx</sub></i> · <i>u<sub>tt</sub></i> = <i>u<sub>xx</sub></i>', sheet: SHEET, parent: '#/fluidi' });
    this.root.classList.add('wrap-rows', 'stack');
    this.bar = this.panel('panel--section panel--plot', 'La temperatura di una sbarra: disegna col dito');
    this.string = this.panel('panel--section panel--plot', 'La forma di una corda: disegna col dito');
    this.row('Disegni', Object.keys(SHAPES).map((name) => [name, () => this.shape(name)]));
    [this.goButton, this.rewindButton] = this.row('Tempo', [
      ['Avanti', () => this.run('forward')],
      ['Torna indietro', () => this.run('back')],
    ]);
    this.readout = this.readoutBox();
    for (const view of [this.bar, this.string]) onDrag(view.canvas, (p, phase) => this.sketch(view.canvas, p, phase));
    this.start = Array.from({ length: N }, (_, i) => SHAPES['Un gradino']((i + 1) / (N + 1)));
    this.reset();
  }

  reset() {
    this.phase = 'still';
    this.share = 0;
    this.hot = this.start;
    this.cord = this.start;
    this.goButton.setAttribute('aria-pressed', 'false');
    this.rewindButton.setAttribute('aria-pressed', 'false');
    this.readout.textContent = 'Stesso disegno per tutte e due. Premi «Avanti».';
    this.dirty = true;
  }

  shape(name) {
    this.start = Array.from({ length: N }, (_, i) => SHAPES[name]((i + 1) / (N + 1)));
    this.reset();
  }

  sketch(canvas, [px, py], phase) {
    if (phase === 'end') {
      this.previous = null;
      return;
    }
    const i = Math.max(0, Math.min(N - 1, Math.round((px / canvas.width) * (N + 1)) - 1));
    const v = Math.max(-1, Math.min(1, (canvas.height / 2 - py) / (canvas.height * 0.42)));
    const from = phase === 'start' || !this.previous ? [i, v] : this.previous;
    const values = phase === 'start' && this.phase !== 'still' ? new Array(N).fill(0) : this.start.slice();
    /* il dito salta dei nodi: si riempiono in linea retta */
    for (let k = Math.min(from[0], i); k <= Math.max(from[0], i); k++) values[k] = from[0] === i ? v : from[1] + ((v - from[1]) * (k - from[0])) / (i - from[0]);
    this.previous = [i, v];
    this.start = values;
    this.reset();
  }

  run(direction) {
    const b = coefficients(this.start);
    if (direction === 'back' && this.phase !== 'arrived') {
      /* non si è ancora andati avanti: ci si porta subito alla fine */
      this.finish(b);
    }
    this.phase = direction;
    this.share = 0;
    this.playing = true;
    this.goButton.setAttribute('aria-pressed', String(direction === 'forward'));
    this.rewindButton.setAttribute('aria-pressed', String(direction === 'back'));
    this.b = b;
    this.dirty = true;
  }

  /* lo stato finale e la sua misura a tre decimali */
  finish(b) {
    this.b = b;
    this.hotSeen = coefficients(measure(synthesize(heat(b, HEAT_TIME))));
    const [u, v] = wave(b, b.map(() => 0), WAVE_TIME);
    this.cordSeen = [coefficients(measure(synthesize(u))), coefficients(measure(synthesize(v)))];
  }

  onShow() {
    this.dirty = true;
  }

  tick(dt) {
    if (this.playing && (this.phase === 'forward' || this.phase === 'back')) {
      this.share = Math.min(1, this.share + dt / SECONDS);
      this.evolve();
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  evolve() {
    const s = this.share;
    if (this.phase === 'forward') {
      this.hot = synthesize(heat(this.b, HEAT_TIME * s));
      this.cord = synthesize(wave(this.b, this.b.map(() => 0), WAVE_TIME * s)[0]);
      this.readout.textContent = s < 1 ? 'Avanti: il calore si spiana, la corda rimbalza.' : 'Fine. La sbarra ha dimenticato gli spigoli. Ora premi «Torna indietro».';
      if (s === 1) {
        this.finish(this.b);
        this.phase = 'arrived';
      }
    } else {
      this.hot = synthesize(heat(this.hotSeen, -HEAT_TIME * s));
      this.cord = synthesize(wave(...this.cordSeen, -WAVE_TIME * s)[0]);
      this.readout.textContent = s < 1 ? 'Indietro, partendo dalla misura con tre decimali…' : 'La corda è tornata al tuo disegno. La sbarra è finita chissà dove: l’errore di misura è esploso.';
      if (s === 1) this.phase = 'done';
    }
  }

  draw() {
    this.dirty = false;
    this.curve(this.bar, this.hot, 'temperatura', true);
    this.curve(this.string, this.cord, 'corda', false);
  }

  curve({ g, canvas }, values, name, coloured) {
    const { width, height } = canvas;
    const s = this.scale;
    const X = (i) => ((i + 1) / (N + 1)) * width;
    const Y = (v) => height / 2 - Math.max(-1.3, Math.min(1.3, v)) * height * 0.42;
    g.clearRect(0, 0, width, height);
    if (coloured) {
      values.forEach((v, i) => {
        const u = Math.max(-1, Math.min(1, v));
        g.fillStyle = u > 0 ? `rgba(230,110,60,${0.85 * u})` : `rgba(70,130,210,${-0.85 * u})`;
        g.fillRect(X(i) - width / (2 * N + 2), height - 12 * s, width / (N + 1) + 1, 12 * s);
      });
    }
    g.strokeStyle = 'rgba(241,234,219,0.22)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(0, height / 2);
    g.lineTo(width, height / 2);
    g.stroke();
    /* in filigrana il disegno di partenza */
    const line = (list) => {
      g.beginPath();
      g.moveTo(0, height / 2);
      list.forEach((v, i) => g.lineTo(X(i), Y(v)));
      g.lineTo(width, height / 2);
      g.stroke();
    };
    g.setLineDash([4 * s, 4 * s]);
    line(this.start);
    g.setLineDash([]);
    g.strokeStyle = coloured ? '#f0a27a' : '#ead7a6';
    g.lineWidth = 2.4 * s;
    line(values);
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.fillText(`${name} (tratteggio: il tuo disegno)`, 8 * s, 15 * s);
  }
}
