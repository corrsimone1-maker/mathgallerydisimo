/** Carta da parati: un segno disegnato col dito, ripetuto secondo i 17 gruppi di simmetria del piano. */
import { Lab } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { GROUPS, act, toPlane, toLattice } from './wallpaper.js';

const SHEET = {
  title: 'Quante carte da parati?',
  challenge: 'Disegna un segno, anche storto. Poi scorri il cursore: lo stesso segno viene ripetuto in modi diversi, con specchi, giri e scivolate. Quanti modi diversi credi che esistano?',
  idea: 'Esattamente <b>17</b>, né uno di più: è un teorema. E in nessuno compare una rotazione di ordine 5: con i pentagoni una carta da parati periodica non si può fare.',
  hood: [
    '<em>I gruppi cristallografici del piano</em> sono i gruppi discreti di isometrie che contengono due traslazioni indipendenti. A meno di equivalenza affine sono 17 (Fedorov 1891, Pólya 1924).',
    '<em>Perché solo ordini 2, 3, 4, 6.</em> Una rotazione di angolo θ che conserva il reticolo ha, in una base del reticolo, matrice a coefficienti interi; la sua traccia 2 cos θ è quindi un intero.',
    '<em>La notazione di Conway</em> (orbifold) elenca i punti di rotazione e gli specchi: <span class="math">*632</span>, <span class="math">4*2</span>, <span class="math">22×</span>… e il conto dei loro «costi», che deve fare 2, dà di nuovo 17 casi.',
    '<em>Colori.</em> Le copie dorate sono spostate o ruotate; quelle color corallo sono riflesse.',
  ],
  refs: [
    'G. Pólya, <i>Über die Analogie der Kristallsymmetrie in der Ebene</i>, Zeitschrift für Kristallographie 60 (1924), 278–282.',
    'D. Schattschneider, <i>The plane symmetry groups: their recognition and notation</i>, American Mathematical Monthly 85 (1978), 439–450.',
    'J. H. Conway, H. Burgiel, C. Goodman-Strauss, <i>The Symmetries of Things</i>, A K Peters, 2008.',
  ],
};

const ABOUT = {
  p1: 'solo traslazioni',
  p2: 'mezzi giri',
  pm: 'specchi paralleli',
  pg: 'scivolate riflesse, nessuno specchio',
  cm: 'specchi e scivolate riflesse alternati',
  pmm: 'specchi in due direzioni perpendicolari',
  pmg: 'specchi in una direzione e mezzi giri',
  pgg: 'scivolate riflesse in due direzioni e mezzi giri',
  cmm: 'specchi perpendicolari, con mezzi giri anche fuori dagli specchi',
  p4: 'quarti di giro',
  p4m: 'quarti di giro e specchi in quattro direzioni',
  p4g: 'quarti di giro con i centri fuori dagli specchi',
  p3: 'rotazioni di 120°',
  p3m1: 'rotazioni di 120°, tutti i centri sugli specchi',
  p31m: 'rotazioni di 120°, con centri anche fuori dagli specchi',
  p6: 'rotazioni di 60°',
  p6m: 'rotazioni di 60° e specchi: il più ricco',
};

/* un ricciolo asimmetrico per cominciare */
const seed = () => [Array.from({ length: 40 }, (_, i) => {
  const t = i / 39;
  const r = 0.04 + 0.16 * t;
  return [0.22 + r * Math.cos(5 * t), 0.14 + 0.7 * r * Math.sin(5 * t)];
})];

export class WallpaperLab extends Lab {
  constructor() {
    super({ id: 'parati', title: 'Carta da parati', formula: '17 gruppi', sheet: SHEET, parent: '#/frattali' });
    this.root.classList.add('wrap-rows');
    this.view = this.panel('panel--section', 'Disegna col dito');
    this.control = this.slider('<i>G</i>', { min: 1, max: 17, step: 1, value: 11, label: 'Gruppo di simmetria' }, (i) => this.choose(i - 1));
    this.gridButton = this.row('Segno', [
      ['Celle', () => this.toggleGrid()],
      ['Annulla', () => this.undo()],
      ['Cancella', () => this.clear()],
    ])[0];
    this.readout = this.readoutBox();
    onDrag(this.view.canvas, (p, phase) => this.sketch(p, phase));
    this.strokes = seed();
    this.grid = false;
    this.choose(10);
  }

  choose(i) {
    this.group = GROUPS[i];
    this.control.output.textContent = this.group.name;
    const n = this.group.ops.length;
    this.readout.textContent = `${i + 1} di 17 · ${this.group.name} (${this.group.orbifold}): ${ABOUT[this.group.name]}. ${n === 1 ? 'Una copia' : `${n} copie`} per cella.`;
    this.dirty = true;
  }

  toggleGrid() {
    this.grid = !this.grid;
    this.gridButton.setAttribute('aria-pressed', String(this.grid));
    this.dirty = true;
  }

  undo() {
    this.strokes.pop();
    this.dirty = true;
  }

  clear() {
    this.strokes = [];
    this.dirty = true;
  }

  /* pixel per unità */
  unit() {
    return Math.min(this.view.canvas.width, this.view.canvas.height) / 2.4;
  }

  sketch([px, py], phase) {
    if (phase === 'end') {
      this.stroke = null;
      return;
    }
    const { width, height } = this.view.canvas;
    const p = [(px - width / 2) / this.unit(), (py - height / 2) / this.unit()];
    if (phase === 'start') {
      this.stroke = [p];
      this.strokes.push(this.stroke);
      if (this.strokes.length > 60) this.strokes.shift();
      this.paint([[p, p]]);
      return;
    }
    if (!this.stroke) return;
    const last = this.stroke[this.stroke.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.012 || this.stroke.length > 400) return;
    this.stroke.push(p);
    this.paint([this.stroke.slice(-2)]);
  }

  /* traslazioni intere che possono cadere nel riquadro */
  cells() {
    const { width, height } = this.view.canvas;
    const u = width / 2 / this.unit();
    const v = height / 2 / this.unit();
    const corners = [[-u, -v], [u, -v], [-u, v], [u, v]].map((c) => toLattice(this.group.basis, c));
    const range = (i) => [Math.floor(Math.min(...corners.map((c) => c[i]))) - 1, Math.ceil(Math.max(...corners.map((c) => c[i]))) + 1];
    return [range(0), range(1)];
  }

  /* disegna tutte le copie di alcune spezzate, senza cancellare */
  paint(lines) {
    const { g, canvas } = this.view;
    if (!canvas.width) return;
    const { basis, ops } = this.group;
    const unit = this.unit();
    const [[m0, m1], [n0, n1]] = this.cells();
    const paths = [new Path2D(), new Path2D()];
    for (const line of lines) {
      if (!line.length) continue;
      const base = line.map((p) => toLattice(basis, p));
      for (const op of ops) {
        const image = base.map((p) => act(op, p));
        /* la copia si riporta nella cella fondamentale */
        const shift = [0, 1].map((k) => Math.floor(image[0][k]));
        const path = paths[op[0] * op[4] - op[1] * op[3] > 0 ? 0 : 1];
        for (let m = m0; m <= m1; m++) {
          for (let n = n0; n <= n1; n++) {
            image.forEach((p, i) => {
              const [x, y] = toPlane(basis, [p[0] - shift[0] + m, p[1] - shift[1] + n]);
              path[i ? 'lineTo' : 'moveTo'](canvas.width / 2 + x * unit, canvas.height / 2 + y * unit);
            });
          }
        }
      }
    }
    g.lineWidth = 2.2 * this.scale;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    ['#f0cf7a', '#ff8f66'].forEach((colour, i) => {
      g.strokeStyle = colour;
      g.stroke(paths[i]);
    });
  }

  onShow() {
    this.dirty = true;
  }

  tick() {
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.view;
    if (!canvas.width) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (this.grid) this.drawGrid();
    this.paint(this.strokes);
  }

  drawGrid() {
    const { g, canvas } = this.view;
    const { basis } = this.group;
    const unit = this.unit();
    const [[m0, m1], [n0, n1]] = this.cells();
    const at = (p) => {
      const [x, y] = toPlane(basis, p);
      return [canvas.width / 2 + x * unit, canvas.height / 2 + y * unit];
    };
    g.strokeStyle = 'rgba(241,234,219,0.22)';
    g.lineWidth = this.scale;
    g.beginPath();
    for (let m = m0; m <= m1 + 1; m++) {
      g.moveTo(...at([m, n0]));
      g.lineTo(...at([m, n1 + 1]));
    }
    for (let n = n0; n <= n1 + 1; n++) {
      g.moveTo(...at([m0, n]));
      g.lineTo(...at([m1 + 1, n]));
    }
    g.stroke();
  }
}
