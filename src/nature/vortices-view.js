/** Vortici puntiformi che danzano, e uno strato di vortici che si arrotola. */
import { Lab, it } from '../dynamics/lab.js';
import { pointer } from '../ui/raster.js';
import { advance, energy, sheet, advanceSheet } from './vortices.js';

const SHEET = {
  title: 'La danza dei vortici',
  challenge: 'Immagina dei gorghi piccolissimi in un’acqua senza attrito: ognuno non spinge se stesso, si lascia solo trascinare dagli altri. Che cosa fanno due gorghi uguali? E due opposti? Poi lancia il «salto della rana»: due coppie, una dentro l’altra.',
  idea: 'Due uguali si girano intorno; due opposti scappano insieme. Con quattro, le due coppie si <b>scavalcano a turno</b>: quella dietro si stringe, accelera, passa dentro quella davanti, e si ricomincia. L’inchiostro mostra che, anche quando i vortici danzano con regolarità, l’acqua intorno può mescolarsi in modo complicatissimo.',
  hood: [
    '<em>Un sistema hamiltoniano</em> (Kirchhoff): Γ<sub><i>k</i></sub><i>ẋ<sub>k</sub></i> = ∂<i>H</i>/∂<i>y<sub>k</sub></i>, Γ<sub><i>k</i></sub><i>ẏ<sub>k</sub></i> = −∂<i>H</i>/∂<i>x<sub>k</sub></i>, con <i>H</i> = −(1/4π) Σ<sub><i>j</i>&lt;<i>k</i></sub> Γ<sub><i>j</i></sub>Γ<sub><i>k</i></sub> ln <i>r<sub>jk</sub></i><sup>2</sup>. Le variabili coniugate sono le coordinate stesse: il piano è lo spazio delle fasi.',
    '<em>Quando è integrabile.</em> Oltre a <i>H</i> si conservano Σ Γ<sub><i>k</i></sub>(<i>x<sub>k</sub></i>, <i>y<sub>k</sub></i>) e Σ Γ<sub><i>k</i></sub>(<i>x<sub>k</sub></i><sup>2</sup> + <i>y<sub>k</sub></i><sup>2</sup>). Bastano per tre vortici; con quattro il moto è in generale caotico.',
    '<em>Salto della rana</em> (Love 1893): con due coppie simmetriche si ripete solo se il rapporto fra le larghezze supera 3 − 2√2 ≈ 0,17. Qui è 0,5.',
    '<em>Nuvole a onda.</em> Due strati d’aria che scorrono l’uno sull’altro sono una riga di vortici; una piccola ondulazione cresce e si arrotola (Kelvin–Helmholtz). Il modello esatto è mal posto: qui si smussa, come fa Krasny, con δ = 0,5.',
    '<em>Con la viscosità.</em> Le equazioni vere sono quelle di Navier–Stokes, e in tre dimensioni il Clay chiedeva se da dati lisci la soluzione resti liscia per sempre. Nel 2026 sono stati annunciati esempi di esplosione in tempo finito: con una forza esterna (OpenAI, 8 settembre) e senza (Buckmaster e Alpöge, 20 novembre), con verifiche in Lean. A gennaio 2027 non risultano pubblicati dopo revisione tra pari, e il Clay elenca ancora il problema come «attivo».',
    '<em>Il conto.</em> Runge–Kutta del quarto ordine; i centri sono appena smussati. Il valore di <i>H</i> mostrato deve restare fermo.',
  ],
  refs: [
    'H. Aref, <i>Point vortex dynamics: a classical mathematics playground</i>, Journal of Mathematical Physics 48 (2007), 065401.',
    'A. E. H. Love, Proceedings of the London Mathematical Society 25 (1893), 185–194.',
    'H. Aref, <i>Stirring by chaotic advection</i>, Journal of Fluid Mechanics 143 (1984), 1–21.',
    'R. Krasny, <i>Desingularization of periodic vortex sheet roll-up</i>, Journal of Computational Physics 65 (1986), 292–313.',
    'Clay Mathematics Institute, <i>Navier–Stokes Announcement</i>, 11 settembre 2026.',
  ],
};

const PRESETS = {
  'Due uguali': [[-0.35, 0, 1], [0.35, 0, 1]],
  'Due opposti': [[-0.6, 0.25, 1], [-0.6, -0.25, -1]],
  'Salto della rana': [[-0.4, 0.17, 1], [-0.4, -0.17, -1], [-0.4, 0.34, 1], [-0.4, -0.34, -1]],
  Tre: [[-0.45, -0.2, 1], [0.4, -0.15, 1], [0.05, 0.45, -0.6]],
};
const SHEET_NAME = 'Nuvole a onda';
const INK = 1400;
const PLUS = '#f0a27a';
const MINUS = '#8fc1ee';

export class VortexLab extends Lab {
  constructor() {
    super({ id: 'vortici', title: 'La danza dei vortici', formula: 'Γ<sub>k</sub> <i>ż<sub>k</sub></i> = <i>J</i> ∇<sub>k</sub><i>H</i>', sheet: SHEET, parent: '#/fluidi' });
    this.root.classList.add('wrap-rows');
    this.view = this.panel('panel--section', 'Vortici e inchiostro: tocca per aggiungere un vortice');
    this.chips = this.row('Scene', [...Object.keys(PRESETS), SHEET_NAME].map((name) => [name, () => this.choose(name)]));
    this.readout = this.readoutBox();
    this.view.canvas.addEventListener('pointerdown', (e) => this.add(pointer(this.view.canvas, e)));
    this.choose('Salto della rana');
  }

  choose(name) {
    this.mode = name;
    this.chips.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
    this.time = 0;
    this.camera = null;
    this.playing = true;
    if (name === SHEET_NAME) {
      this.points = sheet(420);
      this.readout.textContent = 'Due correnti opposte: la linea di confine si arrotola. Tocca per ricominciare.';
    } else {
      this.vortices = PRESETS[name].map((v) => v.slice());
      this.spill();
    }
    this.dirty = true;
  }

  /* un disco di inchiostro a due colori, distribuito come i semi di un girasole */
  spill() {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const centre = this.centre();
    this.ink = Array.from({ length: INK }, (_, i) => {
      const r = 0.75 * Math.sqrt((i + 0.5) / INK);
      return [centre[0] + r * Math.cos(i * golden), centre[1] + r * Math.sin(i * golden)];
    });
    this.colours = this.ink.map(([x]) => (x < centre[0] ? 0 : 1));
  }

  centre() {
    const n = this.vortices.length;
    return [this.vortices.reduce((s, v) => s + v[0], 0) / n, this.vortices.reduce((s, v) => s + v[1], 0) / n];
  }

  /* pixel per unità: il quadrato [−1, 1]² (o un periodo dello strato) sta nel riquadro */
  unit() {
    const { width, height } = this.view.canvas;
    return this.mode === SHEET_NAME ? Math.min(width / 1.6, height / 0.9) : Math.min(width, height) / 2.1;
  }

  add([px, py]) {
    if (this.mode === SHEET_NAME) return this.choose(SHEET_NAME);
    const { width, height } = this.view.canvas;
    const [cx, cy] = this.camera ?? this.centre();
    const x = cx + (px - width / 2) / this.unit();
    const y = cy - (py - height / 2) / this.unit();
    if (this.vortices.length >= 8 || this.vortices.some(([a, b]) => Math.hypot(a - x, b - y) < 0.15)) return;
    this.vortices.push([x, y, this.vortices.length % 2 ? -1 : 1]);
    this.mode = '';
    this.chips.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    this.dirty = true;
  }

  onShow() {
    this.dirty = true;
  }

  tick(dt) {
    if (this.playing) {
      if (this.mode === SHEET_NAME) {
        if (this.time < 4.5) {
          this.points = advanceSheet(this.points, 0.025);
          this.time += 0.025;
          this.dirty = true;
        }
      } else {
        /* passi corti: 2,5 unità di tempo al secondo */
        const span = 2.5 * dt;
        const steps = Math.max(1, Math.ceil(span / 0.012));
        for (let i = 0; i < steps; i++) this.vortices = advance(this.vortices, this.ink, span / steps);
        this.time += span;
        this.dirty = true;
      }
    }
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.view;
    const { width, height } = canvas;
    if (!width) return;
    const s = this.scale;
    const u = this.unit();
    g.clearRect(0, 0, width, height);
    if (this.mode === SHEET_NAME) return this.drawSheet(g, width, height, u, s);
    this.camera = this.centre();
    const [cx, cy] = this.camera;
    const X = (x) => width / 2 + (x - cx) * u;
    const Y = (y) => height / 2 - (y - cy) * u;
    for (const colour of [0, 1]) {
      g.fillStyle = colour ? 'rgba(234,215,166,0.8)' : 'rgba(120,205,180,0.8)';
      const dot = Math.max(2.4 * s, 2.5);
      this.ink.forEach(([x, y], i) => this.colours[i] === colour && g.fillRect(X(x) - dot / 2, Y(y) - dot / 2, dot, dot));
    }
    g.font = `${13 * s}px 'EB Garamond', serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [x, y, gamma] of this.vortices) {
      g.fillStyle = gamma > 0 ? PLUS : MINUS;
      g.beginPath();
      g.arc(X(x), Y(y), 9 * s, 0, 2 * Math.PI);
      g.fill();
      g.fillStyle = '#080b16';
      g.fillText(gamma > 0 ? '↺' : '↻', X(x), Y(y));
    }
    g.textBaseline = 'alphabetic';
    const text = `${this.vortices.length} vortici · H = ${it(energy(this.vortices), 3)} (si conserva). Tocca per aggiungerne uno.`;
    if (this.readout.textContent !== text) this.readout.textContent = text;
  }

  drawSheet(g, width, height, u, s) {
    const X = (x) => width / 2 + (x - 0.5) * u;
    const Y = (y) => height / 2 - y * u;
    g.strokeStyle = '#ead7a6';
    g.lineWidth = 1.6 * s;
    g.lineJoin = 'round';
    g.beginPath();
    /* la linea è periodica: se ne disegnano più copie */
    const copies = Math.ceil(width / u / 2) + 1;
    const line = [];
    for (let k = -copies; k <= copies; k++) for (const [x, y] of this.points) line.push([X(x + k), Y(y)]);
    g.moveTo(...line[0]);
    /* curva liscia per i punti medi */
    for (let i = 1; i < line.length - 1; i++) g.quadraticCurveTo(line[i][0], line[i][1], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2);
    g.stroke();
    g.fillStyle = 'rgba(241,234,219,0.6)';
    g.font = `italic ${13 * s}px 'EB Garamond', serif`;
    g.textAlign = 'center';
    g.fillText('aria che va verso sinistra ←', width / 2, 20 * s);
    g.fillText('→ aria che va verso destra', width / 2, height - 12 * s);
  }
}
