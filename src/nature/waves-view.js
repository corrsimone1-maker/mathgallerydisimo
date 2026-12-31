/** Due sassi nello stagno: interferenza. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { phasor } from './waves.js';

const SHEET = {
  title: 'Onda più onda fa silenzio',
  challenge: 'Due sassi cadono nello stagno allo stesso ritmo. Dove le onde si incontrano, l’acqua si agita il doppio? Trascina le sorgenti e cerca i punti che <b>non si muovono mai</b>.',
  idea: 'Le onde si sommano con il loro segno. Dove arrivano insieme cresta con cresta si rinforzano; dove una cresta incontra un ventre si cancellano, e l’acqua resta ferma. Quei punti stanno su curve ben precise. È il principio delle cuffie antirumore, ed è l’esperimento con cui Young mostrò che la luce è un’onda.',
  hood: [
    '<em>Dove si cancellano.</em> Con due sorgenti in fase, le linee nodali sono quelle in cui la differenza delle distanze è un numero dispari di mezze lunghezze d’onda: <b>rami di iperbole</b> con i fuochi nelle sorgenti.',
    '<em>La linearità.</em> L’equazione delle onde <i>u<sub>tt</sub></i> = <i>c</i><sup>2</sup>Δ<i>u</i> è lineare, per questo le soluzioni si sommano. Per onde grandi nell’acqua vera non è più così.',
    '<em>Qui</em> ogni sorgente è un’onda monocromatica con ampiezza che cala con la distanza: un modello, non la soluzione esatta nel piano (che usa funzioni di Hankel).',
    '<em>A destra</em> (o sotto) c’è l’intensità media che colpirebbe uno schermo sul bordo destro: le frange di Young.',
  ],
  refs: ['T. Young, Phil. Trans. R. Soc. London 94 (1804), 1.', 'R. P. Feynman, <i>The Feynman Lectures on Physics</i>, vol. I, capp. 29–30.'],
};

const W = 200;

export class WavesLab extends Lab {
  constructor() {
    super({ id: 'stagno', title: 'Due sassi nello stagno', formula: '<i>u</i> = <i>u</i><sub>1</sub> + <i>u</i><sub>2</sub>', sheet: SHEET, parent: '#/fluidi' });
    this.root.classList.add('wrap-rows', 'stack');
    this.pond = this.panel('panel--section panel--wide', 'Lo stagno: trascina le due sorgenti');
    this.screen = this.panel('panel--section panel--plot panel--slim', 'Intensità media sullo schermo a destra');
    this.wavelength = 16;
    const lambda = this.slider('λ', { min: 8, max: 40, step: 0.5, value: 16, label: 'Lunghezza d’onda' }, (v) => {
      this.wavelength = v;
      this.lambdaOut.textContent = it(v / 10, 1);
      this.compute();
    });
    this.lambdaOut = lambda.output;
    this.lambdaOut.textContent = it(1.6, 1);
    this.modes = this.row('Che cosa vedere', [
      ['Onde', () => this.setAverage(false)],
      ['Dove si agita', () => this.setAverage(true)],
    ]);
    const [anti] = this.row('Azioni', [['In opposizione', () => this.flip()]]);
    this.antiButton = anti;
    this.antiButton.setAttribute('aria-pressed', 'false');
    this.readout = this.readoutBox();
    this.sources = [
      { x: 50, y: 0.35, phase: 0 },
      { x: 50, y: 0.65, phase: 0 },
    ];
    this.time = 0;
    onDrag(this.pond.canvas, ([px, py], phase) => {
      if (!this.raster) return;
      const x = (px / this.pond.canvas.width) * W;
      const y = (py / this.pond.canvas.height) * this.raster.height;
      if (phase === 'start') {
        const d = this.sources.map((s) => Math.hypot(s.x - x, s.y - y));
        this.held = d[0] < d[1] ? 0 : 1;
      }
      Object.assign(this.sources[this.held], { x, y });
      this.compute();
    });
    this.setAverage(false);
  }

  setAverage(on) {
    this.average = on;
    this.modes.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === on)));
    this.readout.textContent = on ? 'Chiaro: l’acqua si muove molto. Scuro: resta ferma. Trascina le sorgenti e guarda le linee di quiete.' : 'Trascina le due sorgenti. Le strisce calme in mezzo alle onde sono i punti in cui si cancellano.';
    this.dirty = true;
  }

  flip() {
    const on = !this.sources[1].phase;
    this.sources[1].phase = on ? Math.PI : 0;
    this.antiButton.setAttribute('aria-pressed', String(on));
    this.compute();
  }

  resize() {
    super.resize();
    const { width, height } = this.pond.canvas;
    if (!width) return;
    const rows = Math.max(40, Math.round((W * height) / width));
    if (this.raster?.height !== rows) {
      /* le sorgenti tengono la stessa altezza relativa */
      for (const s of this.sources) s.y = this.raster ? (s.y / this.raster.height) * rows : s.y * rows;
      this.raster = createRaster(W, rows);
      this.compute();
    }
    this.draw();
  }

  compute() {
    if (!this.raster) return;
    const { width, height } = this.raster;
    this.field = new Float32Array(2 * width * height);
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const [re, im] = phasor(i + 0.5, j + 0.5, this.sources, this.wavelength);
        this.field[2 * (j * width + i)] = re;
        this.field[2 * (j * width + i) + 1] = im;
      }
    }
    this.dirty = true;
  }

  tick(dt) {
    if (this.playing && !this.average) {
      this.time += dt;
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    if (!this.field) return;
    const { data } = this.raster;
    const c = Math.cos(this.time * 6);
    const s = Math.sin(this.time * 6);
    for (let k = 0; k < this.field.length / 2; k++) {
      const re = this.field[2 * k];
      const im = this.field[2 * k + 1];
      let rgb;
      if (this.average) {
        const u = Math.min(1, Math.hypot(re, im) / 1.5);
        rgb = [10 + 224 * u * u, 14 + 196 * u * u, 30 + 130 * u * u];
      } else {
        const u = Math.max(-1, Math.min(1, (re * c + im * s) / 1.3));
        const end = u > 0 ? [240, 220, 165] : [52, 120, 190];
        const a = Math.abs(u);
        rgb = [12 + (end[0] - 12) * a, 20 + (end[1] - 20) * a, 40 + (end[2] - 40) * a];
      }
      data[4 * k] = rgb[0];
      data[4 * k + 1] = rgb[1];
      data[4 * k + 2] = rgb[2];
    }
    const { g, canvas } = this.pond;
    this.raster.draw(g, 0, 0, canvas.width, canvas.height);
    for (const src of this.sources) {
      g.fillStyle = '#fff';
      g.strokeStyle = '#070a13';
      g.lineWidth = 2 * this.scale;
      g.beginPath();
      g.arc((src.x / W) * canvas.width, (src.y / this.raster.height) * canvas.height, 6 * this.scale, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
    }
    this.drawScreen();
  }

  drawScreen() {
    const { g, canvas } = this.screen;
    const { width, height } = canvas;
    const rows = this.raster.height;
    const s = this.scale;
    g.clearRect(0, 0, width, height);
    g.fillStyle = 'rgba(234,215,166,0.25)';
    g.strokeStyle = '#ead7a6';
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.moveTo(0, height);
    for (let j = 0; j < rows; j++) {
      const k = j * W + W - 1;
      const power = this.field[2 * k] ** 2 + this.field[2 * k + 1] ** 2;
      g.lineTo((j / (rows - 1)) * width, height - Math.min(1, power / 1.6) * (height - 24 * s));
    }
    g.lineTo(width, height);
    g.fill();
    g.stroke();
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.fillText('quanto si agita il bordo destro, dall’alto in basso', 8 * s, 15 * s);
  }
}
