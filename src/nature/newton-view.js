/** Dove portano le tangenti: il metodo di Newton sulla retta e poi nel piano. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { Painting } from '../ui/painting.js';
import { solve, orbit, regular, step } from './newton.js';

const SHEET = {
  title: 'Le tangenti che si perdono',
  challenge: 'Vuoi trovare dove una curva tocca lo zero. Trucco: parti da un punto, segui la tangente fino all’asse, e ripeti. Parti vicino a una soluzione e ci arrivi subito. Ma se parti a metà strada fra due, quale raggiungi?',
  idea: 'Ogni punto di partenza viene colorato con la soluzione in cui finisce. Ci si aspetterebbe tre zone ordinate, ciascuna attorno alla sua soluzione. Invece i confini sono <b>frattali</b>: ogni punto del confine tocca <b>tutti e tre i colori</b> insieme, a qualunque ingrandimento.',
  hood: [
    '<em>La regola</em> (Newton, Raphson, Simpson): <i>z</i> ↦ <i>z</i> − <i>p</i>(<i>z</i>)/<i>p</i>′(<i>z</i>). Vicino a una radice semplice la convergenza è quadratica: le cifre giuste circa raddoppiano a ogni passo.',
    '<em>Il confine.</em> La mappa è razionale sulla sfera di Riemann. Il bordo del bacino di ciascuna radice è lo stesso insieme, l’insieme di Julia: per questo un punto del confine fra due colori tocca anche il terzo.',
    '<em>Non sempre funziona.</em> Per certi polinomi esistono intere zone da cui il metodo non arriva mai a una radice, perché cade su un ciclo attrattivo: <i>z</i><sup>3</sup> − 2<i>z</i> + 2, partendo da 0, salta per sempre fra 0 e 1.',
    '<em>Una risposta.</em> Hubbard, Schleicher e Sutherland hanno costruito un insieme finito di punti di partenza, dipendente solo dal grado (per radici nel disco unitario), da cui si trovano di sicuro <b>tutte</b> le radici.',
  ],
  refs: [
    'A. Cayley, <i>The Newton–Fourier imaginary problem</i>, Amer. J. Math. 2 (1879), 97.',
    'J. Hubbard, D. Schleicher, S. Sutherland, Invent. Math. 146 (2001), 1.',
    'J. Milnor, <i>Dynamics in One Complex Variable</i>, Princeton University Press.',
  ],
};

export const COLOURS = [[226, 184, 102], [79, 134, 198], [190, 96, 104], [95, 163, 138], [139, 120, 196]];
const NAMES = ['oro', 'blu', 'rossa', 'verde', 'viola'];
const rgb = (k) => `rgb(${COLOURS[k]})`;

/* la curva della prima figura: tre soluzioni reali, non equispaziate */
const LINE_ROOTS = [[-1.5, 0], [-0.1, 0], [1.6, 0]];
const f = (x) => LINE_ROOTS.reduce((v, [r]) => v * (x - r), 1);
const SPAN = 2.6;

export class NewtonLab extends Lab {
  constructor() {
    super({ id: 'newton', title: 'Dove portano le tangenti', formula: '<i>z</i> ↦ <i>z</i> − <i>p</i>(<i>z</i>)/<i>p</i>′(<i>z</i>)', sheet: SHEET, parent: '#/frattali' });
    this.root.classList.add('wrap-rows', 'stack');
    this.line = this.panel('panel--section', 'La curva sulla retta: trascina per scegliere da dove partire');
    this.plane = this.panel('panel--section panel--wide', 'Il piano colorato secondo la soluzione raggiunta: trascina le soluzioni o tocca un punto');
    this.painting = new Painting(
      (x, y, max) => {
        const { root, steps } = solve([x, y], this.roots, max);
        return root < 0 ? -1 : root + 8 * steps;
      },
      (data, i, v) => {
        const steps = Math.floor(v / 8);
        const shade = v < 0 ? 0 : Math.max(0.22, 1 - steps / 24);
        const c = COLOURS[v < 0 ? 0 : v % 8];
        for (let j = 0; j < 3; j++) data[i + j] = 10 + (c[j] - 10) * shade;
      },
    );
    this.counts = this.row('Soluzioni', [3, 4, 5].map((n) => [`${n} soluzioni`, () => this.setRoots(n)]));
    const [zoom] = this.row('Azioni', [
      ['Ingrandisci', () => this.setZooming(!this.zooming)],
      ['Torna intero', () => this.home()],
    ]);
    this.zoomButton = zoom;
    this.readout = this.readoutBox();
    this.start = 0.62;
    this.age = 0;
    onDrag(this.line.canvas, ([x]) => {
      this.start = ((x / this.line.canvas.width) * 2 - 1) * SPAN;
      this.age = 0;
    });
    onDrag(this.plane.canvas, (p, phase) => this.touch(p, phase));
    this.setRoots(3);
  }

  setRoots(n) {
    this.roots = regular(n);
    this.counts.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 3 === n)));
    this.home();
    this.readout.textContent = 'Sulla curva: tocca per scegliere da dove partire. Nel piano: trascina i pallini, o tocca un punto qualunque.';
  }

  home() {
    this.view = { x: 0, y: 0, span: 3.2 };
    this.path = null;
    this.setZooming(false);
    this.repaint();
  }

  setZooming(on) {
    this.zooming = on;
    this.zoomButton?.setAttribute('aria-pressed', String(on));
    if (on) this.readout.textContent = 'Tocca un confine fra i colori: si ingrandisce quattro volte.';
  }

  onShow() {
    this.age = 0;
  }

  /* unità del piano per pixel */
  unit() {
    return this.view.span / Math.min(this.plane.canvas.width, this.plane.canvas.height);
  }

  repaint() {
    const { width, height } = this.plane.canvas;
    if (!width) return;
    this.painting.restart(width, height, { x: this.view.x, y: this.view.y, unit: this.unit(), iterations: 40 });
    this.dirty = true;
  }

  resize() {
    super.resize();
    const size = `${this.plane.canvas.width}x${this.plane.canvas.height}`;
    if (size !== this.sized) {
      this.sized = size;
      this.repaint();
    }
  }

  toScreen([x, y]) {
    const { width, height } = this.plane.canvas;
    const u = this.unit();
    return [width / 2 + (x - this.view.x) / u, height / 2 - (y - this.view.y) / u];
  }

  touch([px, py], phase) {
    const { width, height } = this.plane.canvas;
    const u = this.unit();
    const z = [this.view.x + (px - width / 2) * u, this.view.y - (py - height / 2) * u];
    if (phase === 'start') {
      this.held = -1;
      if (this.zooming) {
        if (this.view.span > 2e-3) this.view = { x: z[0], y: z[1], span: this.view.span / 4 };
        this.path = null;
        this.repaint();
        return;
      }
      this.held = this.roots.findIndex((r) => Math.hypot(...this.toScreen(r).map((v, i) => v - [px, py][i])) < 24 * this.scale);
    }
    if (this.zooming) return;
    if (this.held >= 0) {
      if (phase !== 'end') {
        this.roots[this.held] = z;
        this.path = null;
        this.repaint();
      }
      return;
    }
    this.path = orbit(z, this.roots);
    const { root, steps } = solve(z, this.roots);
    this.readout.textContent = root < 0 ? 'Da qui il metodo non arriva a nessuna soluzione (entro 40 passi).' : `Partendo da qui si finisce nella soluzione ${NAMES[root]}, in ${steps} passi.`;
    this.dirty = true;
  }

  tick(dt) {
    this.age += dt;
    const fresh = this.painting.work(14);
    this.drawLine();
    if (fresh || this.dirty) this.drawPlane();
  }

  draw() {
    this.painting.work(30);
    this.drawLine();
    this.drawPlane();
  }

  drawPlane() {
    this.dirty = false;
    const { g, canvas } = this.plane;
    const s = this.scale;
    g.fillStyle = '#080b16';
    g.fillRect(0, 0, canvas.width, canvas.height);
    this.painting.draw(g);
    if (this.path) {
      g.strokeStyle = '#fff';
      g.lineWidth = 1.5 * s;
      g.beginPath();
      this.path.forEach((z) => g.lineTo(...this.toScreen(z)));
      g.stroke();
      g.fillStyle = '#fff';
      for (const z of this.path) {
        g.beginPath();
        g.arc(...this.toScreen(z), 2.6 * s, 0, 2 * Math.PI);
        g.fill();
      }
    }
    this.roots.forEach((r, k) => {
      g.fillStyle = rgb(k);
      g.strokeStyle = '#fff';
      g.lineWidth = 2 * s;
      g.beginPath();
      g.arc(...this.toScreen(r), 8 * s, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
    });
  }

  drawLine() {
    const { g, canvas } = this.line;
    const { width, height } = canvas;
    const s = this.scale;
    const X = (x) => ((x / SPAN + 1) / 2) * width;
    const zero = height * 0.52;
    const Y = (v) => zero - (v / 6) * height * 0.5;
    g.clearRect(0, 0, width, height);

    /* in basso: per ogni partenza, il colore della soluzione raggiunta */
    if (this.stripWidth !== width) {
      this.stripWidth = width;
      this.strip = Array.from({ length: Math.ceil(width / 2) }, (_, i) => solve([(((2 * i + 1) / width) * 2 - 1) * SPAN, 0], LINE_ROOTS, 60).root);
    }
    this.strip.forEach((root, i) => {
      g.fillStyle = root < 0 ? '#000' : rgb(root);
      g.fillRect(2 * i, height - 10 * s, 2, 10 * s);
    });

    g.strokeStyle = 'rgba(241,234,219,0.35)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(0, zero);
    g.lineTo(width, zero);
    g.stroke();
    g.strokeStyle = '#f1eadb';
    g.lineWidth = 2 * s;
    g.beginPath();
    for (let x = -SPAN; x <= SPAN; x += 0.02) g.lineTo(X(x), Y(f(x)));
    g.stroke();
    LINE_ROOTS.forEach(([r], k) => {
      g.fillStyle = rgb(k);
      g.beginPath();
      g.arc(X(r), zero, 6 * s, 0, 2 * Math.PI);
      g.fill();
    });

    /* le tangenti compaiono una dopo l’altra: su fino alla curva, poi lungo la tangente fino all’asse */
    const shown = this.playing ? this.age * 2.2 : 40;
    let x = this.start;
    let n = 0;
    g.lineWidth = 1.5 * s;
    for (; n < 12 && n < shown; n++) {
      const next = step([x, 0], LINE_ROOTS)?.[0];
      if (next === undefined) break;
      const u = Math.min(1, shown - n);
      const up = Math.min(1, u * 2);
      g.setLineDash([4 * s, 4 * s]);
      g.strokeStyle = 'rgba(241,234,219,0.6)';
      g.beginPath();
      g.moveTo(X(x), zero);
      g.lineTo(X(x), zero + (Y(f(x)) - zero) * up);
      g.stroke();
      g.setLineDash([]);
      if (u > 0.5) {
        const t = (u - 0.5) * 2;
        g.strokeStyle = '#ead7a6';
        g.beginPath();
        g.moveTo(X(x), Y(f(x)));
        g.lineTo(X(x + (next - x) * t), Y(f(x) * (1 - t)));
        g.stroke();
      }
      if (Math.abs(next - x) < 1e-3) break;
      x = next;
    }
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(X(this.start), zero, 4.5 * s, 0, 2 * Math.PI);
    g.fill();
    g.font = `italic ${12 * s}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    const { root } = solve([this.start, 0], LINE_ROOTS, 60);
    g.fillText(`parto da ${it(this.start)}${root < 0 ? '' : ` → soluzione ${NAMES[root]}`}`, 8 * s, 15 * s);
  }
}
