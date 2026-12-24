/**
 * Hénon–Heiles: a sinistra il moto nel piano (x, y), a destra la sezione di Poincaré x = 0.
 * Si lancia toccando un punto della sezione.
 */
import { Lab, it } from './lab.js';
import { ESCAPE, potential, step, sectionState, nextCrossing, sectionRange } from './henon.js';

const SHEET = {
  title: 'Stelle, triangoli e caos',
  challenge: 'Tocca la sezione per lanciare un’orbita, poi alza l’energia. Fino a quando i punti si dispongono su curve ordinate, e da quando una sola orbita riempie intere regioni?',
  idea: 'Ogni volta che il punto attraversa la retta <i>x</i> = 0 andando verso destra si segna (<i>y</i>, <i>p<sub>y</sub></i>). Se ci fosse un secondo integrale primo oltre all’energia, i punti di ogni orbita starebbero su una curva. Una nuvola di punti è il segno che quell’integrale non c’è. A bassa energia quasi tutto sembra ordinato; verso <i>E</i> = 1/6 domina il caos, e lì le curve di livello del potenziale si aprono sui tre punti di sella.',
  hood: [
    '<i>H</i> = (<i>p<sub>x</sub></i><sup>2</sup> + <i>p<sub>y</sub></i><sup>2</sup>)/2 + (<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)/2 + <i>x</i><sup>2</sup><i>y</i> − <i>y</i><sup>3</sup>/3. Il potenziale ha la simmetria del triangolo equilatero e vale 1/6 nelle tre selle: <i>V</i> − 1/6 = −(<i>y</i> + 1/2)((<i>y</i> − 1)<sup>2</sup> − 3<i>x</i><sup>2</sup>)/3.',
    'Hénon e Heiles lo introdussero nel 1964 per capire se il moto di una stella in una galassia a simmetria assiale ammetta un «terzo integrale». Ito dimostrò con il metodo di Ziglin che non esiste un integrale primo analitico indipendente dall’energia (in senso complesso).',
    'Vicino all’origine le due frequenze coincidono (risonanza 1:1): il teorema KAM non si applica direttamente agli oscillatori armonici, ma alla forma normale di Birkhoff–Gustavson.',
    'La sezione è calcolata con un integratore simplettico di ordine 4 (Yoshida) e il metodo di Hénon per cadere esattamente su <i>x</i> = 0. La mappa di ritorno conserva l’area d<i>y</i> ∧ d<i>p<sub>y</sub></i>. Il bordo tratteggiato è l’orbita <i>x</i> = 0.',
  ],
  refs: [
    'M. Hénon, C. Heiles, Astron. J. 69 (1964), 73.',
    'F. G. Gustavson, Astron. J. 71 (1966), 670.',
    'H. Ito, Kodai Math. J. 8 (1985), 120.',
    'M. Hénon, Physica D 5 (1982), 412.',
  ],
};

const COLORS = ['207,214,242', '150,170,228', '233,228,212', '120,150,205', '176,198,236', '140,190,205', '196,165,107'];
const MINE = '255,221,140';
const MAX_POINTS = 700;

export class HenonLab extends Lab {
  constructor() {
    super({ id: 'henon', title: 'Hénon–Heiles', formula: '<i>V</i> = (<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)/2 + <i>x</i><sup>2</sup><i>y</i> − <i>y</i><sup>3</sup>/3', sheet: SHEET });
    this.E = 1 / 8;
    this.space = this.panel('panel--space', 'Moto nel piano x, y');
    this.section = this.panel('panel--section', 'Sezione di Poincaré: tocca per lanciare un’orbita');
    this.energySlider = this.slider('<i>E</i>', { min: 0.005, max: ESCAPE, step: 'any', value: this.E, label: 'Energia' }, (v) => this.setEnergy(v));
    this.presets = this.row('Energie notevoli', [['1/12', 1 / 12], ['1/8', 1 / 8], ['Soglia 1/6', ESCAPE]].map(([label, E]) => [label, () => this.setEnergy(E)]));
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Togli le mie orbite', () => { this.orbits = this.orbits.filter((o) => !o.mine); this.follow(this.orbits[2]); this.drawSection(); }],
    ]);
    this.section.box.addEventListener('pointerup', (e) => this.tap(e));
    this.setEnergy(this.E);
  }

  onShow() { this.sync(); }

  setEnergy(E) {
    this.E = Math.min(ESCAPE, Math.max(0.005, E));
    this.range = sectionRange(this.E);
    this.pyMax = Math.sqrt(2 * this.E);
    this.energySlider.input.value = this.E;
    this.energySlider.output.textContent = it(this.E, 4);
    const [low, high] = this.range;
    /* semi sparsi: lungo py = 0 e lungo l'asse verticale della sezione */
    const seeds = [];
    for (let i = 1; i <= 9; i++) seeds.push([low + ((high - low) * i) / 10, 0]);
    for (let i = 1; i <= 3; i++) seeds.push([0, this.pyMax * 0.27 * i], [0, -this.pyMax * 0.27 * i]);
    this.orbits = seeds.map(([y, py], i) => this.orbit(y, py, COLORS[i % COLORS.length])).filter(Boolean);
    this.follow(this.orbits[2]);
    this.background = null;
    this.draw();
    this.sync();
  }

  orbit(y, py, color, mine = false) {
    const state = sectionState(y, py, this.E);
    return state && { state, color, mine, points: [y, py], done: false };
  }

  follow(orbit) {
    this.current = orbit;
    this.particle = sectionState(orbit.points[0], orbit.points[1], this.E);
    this.trail = [];
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(Math.abs(this.E - [1 / 12, 1 / 8, ESCAPE][i]) < 1e-6)));
    this.readout.innerHTML = 'Tocca la sezione (a destra o in basso) per lanciare un’orbita.';
  }

  /* ───────────── coordinate ───────────── */

  spaceView() {
    const { width: w, height: h } = this.space.canvas;
    const k = Math.min(w / 2, h / 1.66);
    return { k, X: (x) => w / 2 + x * k, Y: (y) => h / 2 - (y - 0.25) * k };
  }

  sectionView() {
    const { width: w, height: h } = this.section.canvas;
    const m = 14 * this.scale;
    const [low, high] = this.range;
    let kx = (w - 2 * m) / (high - low);
    let ky = (h - 2 * m) / (2 * this.pyMax);
    /* il riquadro può stirare la figura, ma non troppo */
    [kx, ky] = [Math.min(kx, 1.25 * ky), Math.min(ky, 1.25 * kx)];
    const left = (w - (high - low) * kx) / 2;
    return {
      X: (y) => left + (y - low) * kx,
      Y: (py) => h / 2 - py * ky,
      world: (px, qy) => [low + (px - left) / kx, (h / 2 - qy) / ky],
    };
  }

  tap(e) {
    const box = this.section.canvas.getBoundingClientRect();
    const [y, py] = this.sectionView().world((e.clientX - box.left) * this.scale, (e.clientY - box.top) * this.scale);
    const orbit = this.orbit(y, py, MINE, true);
    if (!orbit) return;
    this.orbits.push(orbit);
    this.follow(orbit);
    this.drawSection();
  }

  /* ───────────── disegno ───────────── */

  draw() {
    if (!this.open || !this.scale) return;
    this.background = null;
    this.drawSpace();
    this.drawSection();
  }

  /** La regione V ≤ E e il triangolo di livello 1/6, calcolati una volta per energia. */
  paintBackground() {
    const { width: w, height: h } = this.space.canvas;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    const view = this.spaceView();
    const small = document.createElement('canvas');
    const n = 220;
    small.width = small.height = n;
    const image = small.getContext('2d').createImageData(n, n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = -1 + (2 * (i + 0.5)) / n;
        const y = 1.15 - (1.8 * (j + 0.5)) / n;
        /* solo la componente limitata, dentro il triangolo */
        if (y > -0.5 && Math.abs(x) * Math.sqrt(3) < 1 - y && potential(x, y) <= this.E) {
          image.data.set([66, 79, 128, 90], 4 * (j * n + i));
        }
      }
    }
    small.getContext('2d').putImageData(image, 0, 0);
    g.drawImage(small, view.X(-1), view.Y(1.15), 2 * view.k, 1.8 * view.k);
    g.strokeStyle = 'rgba(196,165,107,0.55)';
    g.lineWidth = this.scale;
    g.setLineDash([5 * this.scale, 5 * this.scale]);
    g.beginPath();
    g.moveTo(view.X(0), view.Y(1));
    g.lineTo(view.X(Math.sqrt(3) / 2), view.Y(-0.5));
    g.lineTo(view.X(-Math.sqrt(3) / 2), view.Y(-0.5));
    g.closePath();
    g.stroke();
    this.background = canvas;
  }

  drawSpace() {
    const { g, canvas } = this.space;
    if (!canvas.width) return;
    if (!this.background) this.paintBackground();
    const view = this.spaceView();
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(this.background, 0, 0);
    g.lineWidth = 1.2 * this.scale;
    g.strokeStyle = '#ffdd8c';
    for (let i = 2; i < this.trail.length; i += 2) {
      g.globalAlpha = 0.05 + (0.85 * i) / this.trail.length;
      g.beginPath();
      g.moveTo(view.X(this.trail[i - 2]), view.Y(this.trail[i - 1]));
      g.lineTo(view.X(this.trail[i]), view.Y(this.trail[i + 1]));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#ffdd8c';
    g.beginPath();
    g.arc(view.X(this.particle.x), view.Y(this.particle.y), 4 * this.scale, 0, 2 * Math.PI);
    g.fill();
  }

  dot(view, y, py, orbit) {
    const { g } = this.section;
    const size = (orbit.mine ? 2.4 : 1.4) * this.scale;
    g.fillStyle = `rgba(${orbit.color},${orbit.mine ? 1 : 0.75})`;
    g.fillRect(view.X(y) - size / 2, view.Y(py) - size / 2, size, size);
  }

  drawSection() {
    const { g, canvas } = this.section;
    if (!canvas.width || !this.scale) return;
    const view = this.sectionView();
    const [low, high] = this.range;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = 'rgba(196,165,107,0.6)';
    g.lineWidth = this.scale;
    g.setLineDash([5 * this.scale, 5 * this.scale]);
    g.beginPath();
    for (const sign of [1, -1]) {
      for (let i = 0; i <= 160; i++) {
        /* punti più fitti agli estremi, dove la curva è verticale */
        const y = low + ((high - low) * (1 - Math.cos((Math.PI * i) / 160))) / 2;
        const py = sign * Math.sqrt(Math.max(0, 2 * this.E - y * y + (2 * y ** 3) / 3));
        g[i ? 'lineTo' : 'moveTo'](view.X(y), view.Y(py));
      }
    }
    g.stroke();
    g.setLineDash([]);
    g.font = `${13 * this.scale}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(160,164,184,0.9)';
    g.textAlign = 'right';
    g.fillText('y', canvas.width - 6 * this.scale, canvas.height / 2 - 6 * this.scale);
    g.textAlign = 'left';
    g.fillText('p', 6 * this.scale, 15 * this.scale);
    g.font = `${10 * this.scale}px STIX Two Text, serif`;
    g.fillText('y', 13 * this.scale, 18 * this.scale);
    for (const orbit of this.orbits) {
      for (let i = 0; i < orbit.points.length; i += 2) this.dot(view, orbit.points[i], orbit.points[i + 1], orbit);
    }
  }

  /* ───────────── ciclo ───────────── */

  /** Prolunga le orbite della sezione per pochi millisecondi a fotogramma. */
  grow(budget = 7) {
    const view = this.sectionView();
    const until = performance.now() + budget;
    let pending = this.orbits.filter((o) => !o.done);
    while (pending.length && performance.now() < until) {
      for (const orbit of pending) {
        const next = nextCrossing(orbit.state);
        if (!next) {
          orbit.done = true;
          continue;
        }
        orbit.state = next;
        orbit.points.push(next.y, next.py);
        this.dot(view, next.y, next.py, orbit);
        if (orbit.points.length >= 2 * MAX_POINTS * (orbit.mine ? 3 : 1)) orbit.done = true;
      }
      pending = pending.filter((o) => !o.done);
    }
  }

  tick(dt) {
    this.grow();
    if (!this.playing) return;
    const h = 0.04;
    for (let n = Math.round((dt * 5) / h); n > 0; n--) {
      this.particle = step(this.particle, h);
      this.trail.push(this.particle.x, this.particle.y);
    }
    if (this.trail.length > 1400) this.trail.splice(0, this.trail.length - 1400);
    this.drawSpace();
  }
}
