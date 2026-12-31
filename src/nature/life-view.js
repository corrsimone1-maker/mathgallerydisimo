/** Il gioco della vita: tre regole, e dentro ci sta di tutto. */
import { Lab } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { world, evolve, parse, place, population, PATTERNS } from './life.js';

const SHEET = {
  title: 'Tre regole',
  challenge: 'Ogni casella è viva o morta. Una morta con <b>esattamente 3</b> vicine vive nasce; una viva con <b>2 o 3</b> vicine sopravvive; tutte le altre muoiono. Disegna qualche cellula col dito e prova a indovinare che cosa ne sarà.',
  idea: 'Quasi mai si indovina. Cinque cellule messe bene sul piano infinito continuano a cambiare per più di mille generazioni. Certe figure camminano (gli <b>alianti</b>), altre ne sparano senza fine (il <b>cannone</b>). Con alianti che si scontrano si costruiscono porte logiche, e quindi un calcolatore.',
  hood: [
    '<em>La domanda del premio.</em> Conway offrì 50 dollari a chi trovasse una figura che cresce senza limite: la vinse il gruppo di Gosper nel 1970 con il cannone di alianti.',
    '<em>Indecidibilità.</em> Il gioco della vita è Turing-completo, perciò non esiste un algoritmo che, data una figura qualunque, decida se prima o poi si estingue: è il problema della fermata in un altro vestito.',
    '<em>Qui</em> la griglia è finita: ciò che arriva al bordo non prosegue come sul piano infinito.',
  ],
  refs: [
    'M. Gardner, Scientific American 223 (ottobre 1970), 120.',
    'E. R. Berlekamp, J. H. Conway, R. K. Guy, <i>Winning Ways for Your Mathematical Plays</i>.',
  ],
};

const COLUMNS = 56;
const MARGIN = 6;

export class LifeLab extends Lab {
  constructor() {
    super({ id: 'vita', title: 'Il gioco della vita', formula: 'nasce con 3 · vive con 2 o 3', sheet: SHEET, parent: '#/calcolo' });
    this.root.classList.add('wrap-rows', 'stack');
    this.board = this.panel('panel--section', 'La griglia: tocca o trascina per accendere e spegnere le cellule');
    this.row('Figure', [...Object.keys(PATTERNS).map((name) => [name, () => this.load(name)]), ['A caso', () => this.scatter()]]);
    const [run] = this.row('Tempo', [
      ['Avvia', () => this.setRunning(!this.running)],
      ['Un passo', () => this.stepOnce()],
      ['Svuota', () => this.clear()],
    ]);
    this.runButton = run;
    this.readout = this.readoutBox();
    this.generation = 0;
    this.wait = 0;
    onDrag(this.board.canvas, (p, phase) => this.paint(p, phase));
  }

  onShow() {
    if (!this.world) requestAnimationFrame(() => this.load('Cannone di alianti'));
  }

  /* il numero di colonne è fisso, le righe riempiono il riquadro; la griglia vera ha un bordo nascosto */
  frameOf() {
    const { width, height } = this.board.canvas;
    const columns = Math.max(COLUMNS, Math.round(width / (13 * this.scale)));
    const cell = width / columns;
    return { columns, rows: Math.max(20, Math.floor(height / cell)), cell };
  }

  fresh() {
    const { columns, rows } = this.frameOf();
    this.columns = columns;
    this.rows = rows;
    this.world = world(columns + 2 * MARGIN, rows + 2 * MARGIN);
    this.generation = 0;
  }

  load(name) {
    this.fresh();
    const cells = parse(PATTERNS[name]);
    const w = Math.max(...cells.map((c) => c[0])) + 1;
    const h = Math.max(...cells.map((c) => c[1])) + 1;
    const gun = name === 'Cannone di alianti';
    const corner = gun || name === 'Aliante' || name === 'Astronave';
    place(this.world, cells, MARGIN + (corner ? 2 : Math.floor((this.columns - w) / 2)), MARGIN + (corner ? 3 : Math.floor((this.rows - h) / 2)));
    this.setRunning(this.playing);
    this.report();
  }

  scatter() {
    this.fresh();
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.columns; x++) if (Math.random() < 0.3) place(this.world, [[x + MARGIN, y + MARGIN]], 0, 0);
    this.setRunning(true);
    this.report();
  }

  clear() {
    this.fresh();
    this.setRunning(false);
    this.report();
    this.readout.textContent = 'Disegna col dito, poi premi «Avvia».';
  }

  setRunning(on) {
    this.running = on;
    this.runButton.textContent = on ? 'Ferma' : 'Avvia';
    this.runButton.setAttribute('aria-pressed', String(on));
    this.dirty = true;
  }

  stepOnce() {
    this.setRunning(false);
    this.advance();
  }

  advance() {
    evolve(this.world);
    this.generation++;
    this.report();
  }

  report() {
    this.readout.textContent = `Generazione ${this.generation}: ${population(this.world)} cellule vive.`;
    this.dirty = true;
  }

  paint([px, py], phase) {
    if (!this.world || phase === 'end') return;
    const { cell } = this.frameOf();
    const x = Math.floor(px / cell) + MARGIN;
    const y = Math.floor(py / cell) + MARGIN;
    if (x < 0 || y < 0 || x >= this.world.width || y >= this.world.height) return;
    const i = y * this.world.width + x;
    if (phase === 'start') this.ink = this.world.cells[i] ? 0 : 1;
    this.world.cells[i] = this.ink;
    this.report();
  }

  tick(dt) {
    if (this.running && this.world) {
      this.wait += dt;
      if (this.wait > 0.08) {
        this.wait = 0;
        this.advance();
      }
    }
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.board;
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!this.world) return;
    const { cell } = this.frameOf();
    g.strokeStyle = 'rgba(196,165,107,0.09)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x < canvas.width; x += cell) {
      g.moveTo(x, 0);
      g.lineTo(x, canvas.height);
    }
    for (let y = 0; y < canvas.height; y += cell) {
      g.moveTo(0, y);
      g.lineTo(canvas.width, y);
    }
    g.stroke();
    g.fillStyle = '#ead7a6';
    const { width, cells, spare } = this.world;
    for (let i = 0; i < cells.length; i++) {
      const x = (i % width) - MARGIN;
      const y = Math.floor(i / width) - MARGIN;
      if (cells[i]) g.fillRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
      else if (spare[i] && this.generation) {
        /* un’ombra di chi era vivo un istante fa */
        g.globalAlpha = 0.22;
        g.fillRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
        g.globalAlpha = 1;
      }
    }
  }
}
