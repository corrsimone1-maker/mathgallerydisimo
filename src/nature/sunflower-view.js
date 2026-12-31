/** Il girasole: di quanto deve girare la pianta prima del seme successivo? */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { GOLDEN, seed, spirals, spacing } from './sunflower.js';

const SHEET = {
  title: 'Il numero del girasole',
  challenge: 'Una pianta mette un seme, si gira di un angolo fisso, ne mette un altro un po’ più in fuori, e così via. Quale angolo riempie il fiore senza lasciare buchi? Prova 90°, poi cercane uno migliore.',
  idea: 'Se l’angolo è una frazione di giro (un quarto, due quinti…), i semi tornano sempre sugli stessi raggi e in mezzo resta il vuoto. Serve un numero <b>lontano da tutte le frazioni semplici</b>: il più lontano è il rapporto aureo, e l’angolo che ne viene è circa 137,5°. Le spirali che vedi allora sono in <b>numeri di Fibonacci</b>: 8, 13, 21, 34, 55, 89.',
  hood: [
    '<em>Il modello</em> (Vogel 1979): il seme <i>n</i> ha angolo <i>n</i>α e raggio <i>c</i>√<i>n</i>, così ogni seme occupa in media la stessa area. α = 360°(1 − 1/φ) ≈ 137,508°.',
    '<em>Le spirali.</em> I vicini più prossimi del seme <i>n</i> sono <i>n</i> ± <i>d</i> quando <i>d</i>α è quasi un numero intero di giri, cioè quando <i>d</i> è il denominatore di una buona approssimazione razionale di α/360°. Per l’angolo aureo sono i numeri di Fibonacci, e cambiano con la distanza dal centro.',
    '<em>Perché φ.</em> La sua frazione continua è fatta di soli 1: per questo è il numero peggio approssimabile dai razionali (teorema di Hurwitz). È la stessa proprietà che rende robusto il toro aureo nella mappa standard.',
    '<em>Il grafico</em> mostra, per ogni angolo, la distanza più piccola fra due dei primi 300 semi: più è alta, meglio sono impacchettati. È un conto numerico fatto dall’app, non un teorema; il massimo cade a circa 137,5°.',
    '<em>Nelle piante</em> l’angolo aureo è molto comune ma non universale. Douady e Couder hanno ottenuto le stesse spirali in laboratorio, con gocce magnetiche che si respingono: basta che ogni nuovo elemento nasca dove c’è più spazio.',
  ],
  refs: [
    'H. Vogel, Math. Biosci. 44 (1979), 179.',
    'S. Douady, Y. Couder, Phys. Rev. Lett. 68 (1992), 2098.',
    'G. H. Hardy, E. M. Wright, An Introduction to the Theory of Numbers, cap. XI.',
  ],
};

const COUNT = 600;
const PRESETS = [
  ['90°', 90],
  ['2/5 di giro', 144],
  ['π', (360 * (Math.PI - 3))],
  ['137°', 137],
  ['Aureo', GOLDEN],
  ['138°', 138],
];

export class SunflowerLab extends Lab {
  constructor() {
    super({ id: 'girasole', title: 'Il girasole', formula: 'seme <i>n</i>: angolo <i>n</i>α, raggio √<i>n</i>', sheet: SHEET, parent: '#/idee' });
    this.root.classList.add('wrap-rows', 'stack');
    this.flower = this.panel('panel--section panel--plot panel--wide', 'I semi del fiore: tocca per contare le spirali in quel punto');
    this.plot = this.panel('panel--section panel--slim', 'Quanto sono larghi i semi per ogni angolo: trascina per scegliere l’angolo');
    this.angle = GOLDEN;
    this.probe = 420;
    this.lines = 0;
    this.shown = 0;
    this.sliderBox = this.slider('α', { min: 0, max: 180, step: 0.01, value: GOLDEN, label: 'Angolo fra un seme e il successivo, in gradi' }, (v) => this.setAngle(v, false));
    this.presets = this.row('Angoli', PRESETS.map(([label, a]) => [label, () => this.setAngle(a)]));
    const [, spiralButton] = this.row('Azioni', [
      ['Fai crescere', () => this.grow()],
      ['Conta le spirali', () => this.toggle()],
      ['−0,01°', () => this.setAngle(this.angle - 0.01)],
      ['+0,01°', () => this.setAngle(this.angle + 0.01)],
    ]);
    this.spiralButton = spiralButton;
    this.spiralButton.setAttribute('aria-pressed', 'false');
    this.readout = this.readoutBox();
    onDrag(this.flower.canvas, (p) => this.pick(p));
    onDrag(this.plot.canvas, ([x]) => this.setAngle((180 * x) / this.plot.canvas.width));
  }

  onShow() {
    this.setAngle(this.angle);
    this.grow();
  }

  setAngle(a, move = true) {
    this.angle = Math.min(180, Math.max(0, a));
    if (move) this.sliderBox.input.value = this.angle;
    this.sliderBox.output.textContent = `${it(this.angle)}°`;
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(Math.abs(PRESETS[i][1] - this.angle) < 0.004)));
    this.shown = COUNT;
    this.dirty = true;
    this.describe();
  }

  grow() {
    this.shown = this.playing ? 0 : COUNT;
    this.dirty = true;
  }

  /* spento → una famiglia di bracci → l’altra → spento */
  toggle() {
    this.setLines((this.lines + 1) % 3);
    this.shown = COUNT;
    this.dirty = true;
    this.describe();
  }

  setLines(value) {
    this.lines = value;
    this.spiralButton.setAttribute('aria-pressed', String(value > 0));
  }

  describe() {
    /* raggi: l’angolo è quasi p/q di giro, con q piccolo */
    const turn = this.angle / 360;
    let rays = 0;
    for (let q = 1; q <= 24 && !rays; q++) if (Math.abs(turn * q - Math.round(turn * q)) * q < 0.012) rays = q;
    if (this.lines) {
      const pair = spirals(this.probe, this.angle);
      const [here, other] = [pair[this.lines - 1], pair[2 - this.lines]];
      const way = here.turn > 0 ? 'antiorario' : 'orario';
      this.readout.textContent = `${here.d} bracci che escono in senso ${way}. Premi ancora per l’altra famiglia${this.lines === 1 ? ` (${other.d})` : ''}; tocca più dentro o più fuori per ricontare.`;
    } else if (rays) {
      this.readout.textContent = `Quasi una frazione di giro: i semi si mettono in fila su ${rays} raggi e in mezzo resta vuoto.`;
    } else if (Math.abs(this.angle - GOLDEN) < 0.006) {
      this.readout.textContent = 'Angolo aureo: nessun raggio, nessun buco. Premi «Conta le spirali».';
    } else {
      this.readout.textContent = 'Si vedono dei bracci: l’angolo è ancora troppo vicino a una frazione. Guarda il grafico.';
    }
  }

  frameOf() {
    const { width, height } = this.flower.canvas;
    const R = Math.min(width, height) / 2 - 8 * this.scale;
    return { cx: width / 2, cy: height / 2, k: R / Math.sqrt(COUNT) };
  }

  pick([x, y]) {
    const { cx, cy, k } = this.frameOf();
    this.probe = Math.round(Math.min(COUNT - 90, Math.max(20, (Math.hypot(x - cx, y - cy) / k) ** 2)));
    this.setLines(this.lines || 1);
    this.shown = COUNT;
    this.dirty = true;
    this.describe();
  }

  tick(dt) {
    if (this.shown < COUNT) {
      this.shown = Math.min(COUNT, this.shown + dt * (30 + this.shown * 0.9));
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    this.drawFlower();
    this.drawPlot();
  }

  drawFlower() {
    const { g, canvas } = this.flower;
    const s = this.scale;
    const { cx, cy, k } = this.frameOf();
    g.clearRect(0, 0, canvas.width, canvas.height);
    const count = Math.floor(this.shown);
    const at = (n) => {
      const [x, y] = seed(n, this.angle);
      return [cx + x * k, cy - y * k];
    };
    const arms = this.lines ? spirals(this.probe, this.angle)[this.lines - 1].d : 0;
    for (let n = 1; n <= count; n++) {
      const u = n / COUNT;
      g.fillStyle = `hsl(${34 + 16 * u}, ${62 + 16 * u}%, ${38 + 36 * u}%)`;
      g.globalAlpha = arms ? 0.28 : 1;
      g.beginPath();
      g.arc(...at(n), k * (0.62 + 0.16 * u), 0, 2 * Math.PI);
      g.fill();
    }
    g.globalAlpha = 1;
    if (arms) {
      /* un braccio è la successione n, n + d, n + 2d…: si alternano due colori fra vicini */
      const order = Array.from({ length: arms }, (_, r) => r).sort((i, j) => ((i * this.angle) % 360) - ((j * this.angle) % 360));
      g.lineWidth = 1.7 * s;
      order.forEach((r, i) => {
        g.strokeStyle = i % 2 ? '#7ec4e8' : '#f3d27c';
        g.beginPath();
        for (let n = r || arms; n <= count; n += arms) g.lineTo(...at(n));
        g.stroke();
      });
      g.strokeStyle = '#f1eadb';
      g.beginPath();
      g.arc(...at(this.probe), k * 1.7, 0, 2 * Math.PI);
      g.stroke();
    }
  }

  /* il grafico si calcola una volta, alla prima visita */
  curve() {
    this.values ??= Array.from({ length: 721 }, (_, i) => spacing(i / 4, 300));
    return this.values;
  }

  drawPlot() {
    const { g, canvas } = this.plot;
    const { width, height } = canvas;
    const s = this.scale;
    const values = this.curve();
    const top = Math.max(spacing(GOLDEN), ...values);
    const y = (v) => height - 6 * s - (v / top) * (height - 26 * s);
    g.clearRect(0, 0, width, height);
    g.beginPath();
    g.moveTo(0, height);
    values.forEach((v, i) => g.lineTo((i / 720) * width, y(v)));
    g.lineTo(width, height);
    g.fillStyle = 'rgba(196,165,107,0.22)';
    g.fill();
    g.strokeStyle = 'rgba(234,215,166,0.8)';
    g.lineWidth = s;
    g.stroke();
    const x = (this.angle / 180) * width;
    g.strokeStyle = '#f1eadb';
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke();
    g.fillStyle = '#f1eadb';
    g.beginPath();
    g.arc(x, y(spacing(this.angle)), 3.5 * s, 0, 2 * Math.PI);
    g.fill();
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.fillText('spazio fra i semi, per ogni angolo da 0° a 180°', 8 * s, 15 * s);
  }
}
