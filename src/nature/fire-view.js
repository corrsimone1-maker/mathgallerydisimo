/** L’incendio nel bosco: percolazione. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { forest, burn, chance, THRESHOLD } from './fire.js';
import { random } from './sphere.js';

const SHEET = {
  title: 'La soglia',
  challenge: 'In ogni casella c’è un albero con una certa probabilità. Il fuoco parte dal bordo sinistro e passa solo fra alberi vicini di lato. Quanto fitto deve essere il bosco perché arrivi dall’altra parte? Scommetti, poi muovi il cursore.',
  idea: 'Non cresce un po’ alla volta. Sotto il <b>59%</b> circa il fuoco quasi sempre si spegne per strada; appena sopra quasi sempre attraversa. Una piccola differenza di densità cambia tutto: è una <b>transizione di fase</b>, come l’acqua che gela.',
  hood: [
    '<em>Percolazione di sito</em> sul reticolo quadrato: la soglia è <i>p<sub>c</sub></i> ≈ 0,592746, nota solo numericamente. Per la percolazione di <b>legame</b> sullo stesso reticolo vale esattamente ½ (Kesten 1980).',
    '<em>Il grafico</em> è calcolato dall’app: per ogni densità, la frazione di 120 boschi 40×40 in cui il fuoco attraversa. Più il bosco è grande, più il gradino è ripido; diventa un salto netto solo sul reticolo infinito.',
    '<em>Al punto critico</em> il bordo delle zone bruciate è frattale. Sul reticolo triangolare Smirnov ha dimostrato (2001) l’invarianza conforme; sul quadrato è ancora aperta.',
  ],
  refs: [
    'S. R. Broadbent, J. M. Hammersley, Proc. Cambridge Philos. Soc. 53 (1957), 629.',
    'H. Kesten, Comm. Math. Phys. 74 (1980), 41.',
    'S. Smirnov, C. R. Acad. Sci. Paris 333 (2001), 239.',
  ],
};

const SIDE = 90;

export class FireLab extends Lab {
  constructor() {
    super({ id: 'incendio', title: 'L’incendio nel bosco', formula: '<i>p<sub>c</sub></i> ≈ 0,5927', sheet: SHEET, parent: '#/statistica' });
    this.root.classList.add('wrap-rows', 'stack');
    this.wood = this.panel('panel--section panel--plot panel--wide', 'Il bosco: il fuoco parte da sinistra');
    this.plot = this.panel('panel--section panel--slim', 'Probabilità che il fuoco attraversi, per ogni densità: trascina per scegliere');
    this.density = 0.55;
    this.seed = 3;
    this.sliderBox = this.slider('<i>p</i>', { min: 0.3, max: 0.85, step: 0.005, value: this.density, label: 'Densità degli alberi' }, (v) => this.setDensity(v, false));
    this.row('Azioni', [
      ['Accendi', () => this.light()],
      ['Nuovo bosco', () => {
        this.seed++;
        this.plant();
        this.light();
      }],
      ['Sulla soglia', () => this.setDensity(THRESHOLD)],
    ]);
    this.readout = this.readoutBox();
    onDrag(this.plot.canvas, ([x]) => this.setDensity(0.3 + (0.55 * x) / this.plot.canvas.width));
  }

  onShow() {
    this.setDensity(this.density);
  }

  plant() {
    const next = random(this.seed);
    /* gli stessi numeri a caso per ogni densità: alzando il cursore gli alberi si aggiungono soltanto */
    this.forest = forest(SIDE, SIDE, this.density, () => (next() + 1) / 2);
    this.fire = burn(this.forest);
  }

  setDensity(p, move = true) {
    this.density = Math.min(0.85, Math.max(0.3, p));
    if (move) this.sliderBox.input.value = this.density;
    this.sliderBox.output.textContent = `${it(this.density * 100, 1)}%`;
    this.plant();
    this.light();
  }

  light() {
    this.turn = this.playing ? 0 : this.fire.turns;
    this.dirty = true;
  }

  tick(dt) {
    /* mentre si disegna il bosco si riempie il grafico, un punto per volta */
    this.values ??= [];
    if (this.values.length <= 55) {
      const next = random(1000 + this.values.length);
      this.values.push(chance(0.3 + this.values.length * 0.01, 40, 120, () => (next() + 1) / 2));
      this.dirty = true;
    }
    if (this.turn < this.fire.turns) {
      this.turn = Math.min(this.fire.turns, this.turn + dt * 70);
      this.dirty = true;
      this.readout.textContent = 'Il bosco brucia…';
    } else if (this.dirty) {
      this.readout.textContent = this.fire.crossed ? 'Il fuoco è arrivato dall’altra parte.' : 'Il fuoco si è spento prima di arrivare in fondo.';
    }
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    this.drawWood();
    this.drawPlot();
  }

  drawWood() {
    const { g, canvas } = this.wood;
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!this.forest) return;
    const cell = Math.min(canvas.width, canvas.height) / SIDE;
    const x0 = (canvas.width - cell * SIDE) / 2;
    const y0 = (canvas.height - cell * SIDE) / 2;
    const { trees } = this.forest;
    const { time } = this.fire;
    for (let i = 0; i < trees.length; i++) {
      if (!trees[i]) continue;
      const age = time[i] < 0 ? -1 : this.turn - time[i];
      g.fillStyle = age < 0 ? '#3f6e52' : age < 5 ? '#ffd873' : age < 14 ? '#e0662f' : '#7a2f24';
      g.fillRect(x0 + (i % SIDE) * cell, y0 + Math.floor(i / SIDE) * cell, cell * 0.92, cell * 0.92);
    }
  }

  drawPlot() {
    const { g, canvas } = this.plot;
    const { width, height } = canvas;
    const s = this.scale;
    const X = (p) => ((p - 0.3) / 0.55) * width;
    const Y = (v) => height - 6 * s - v * (height - 26 * s);
    g.clearRect(0, 0, width, height);
    g.strokeStyle = '#ead7a6';
    g.lineWidth = 2 * s;
    g.beginPath();
    (this.values ?? []).forEach((v, i) => g.lineTo(X(0.3 + i * 0.01), Y(v)));
    g.stroke();
    g.strokeStyle = 'rgba(224,102,47,0.8)';
    g.setLineDash([4 * s, 4 * s]);
    g.beginPath();
    g.moveTo(X(THRESHOLD), 0);
    g.lineTo(X(THRESHOLD), height);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = '#f1eadb';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(X(this.density), 0);
    g.lineTo(X(this.density), height);
    g.stroke();
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.fillText('probabilità di attraversare', 8 * s, 15 * s);
  }
}
