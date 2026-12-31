/** La quarta dimensione: costruirla, ruotarla e vederla passare a fette, come in Flatlandia. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { cube, rotate, section } from './hypercube.js';

const SHEET = {
  title: 'Come si vede ciò che non si può vedere',
  challenge: 'Un punto trascinato fa un segmento, un segmento fa un quadrato, un quadrato fa un cubo. E se trascini il cubo in una direzione perpendicolare a tutte e tre? Non puoi indicarla col dito, ma puoi contare quello che viene fuori.',
  idea: 'Il trucco è chiedersi che cosa vedrebbe un essere piatto se un cubo attraversasse il suo mondo: solo una <b>fetta</b>, che cambia forma. Noi siamo quell’essere davanti a un <b>ipercubo</b>: vediamo solidi che compaiono, si deformano e svaniscono. Un’ipersfera sarebbe una palla che nasce da un punto, cresce e rimpicciolisce.',
  hood: [
    '<em>Contare.</em> Il cubo di dimensione <i>n</i> ha 2<sup><i>n</i></sup> vertici, <i>n</i> 2<sup><i>n</i>−1</sup> spigoli e <b>C</b>(<i>n</i>, <i>k</i>) 2<sup><i>n</i>−<i>k</i></sup> facce di dimensione <i>k</i>. Per <i>n</i> = 4: 16 vertici, 32 spigoli, 24 quadrati, 8 cubi.',
    '<em>Ruotare.</em> In dimensione 4 si ruota in un <b>piano</b>, non attorno a un asse: ci sono 6 piani coordinati. Le rotazioni che mescolano la quarta coordinata <i>w</i> sembrano rivoltare il cubo interno in quello esterno, ma è un moto rigido.',
    '<em>Il disegno</em> è una proiezione prospettica da <b>R</b><sup>4</sup> a <b>R</b><sup>3</sup>, poi sullo schermo. I punti più vicini lungo <i>w</i> (in oro) sembrano più grandi di quelli lontani (in azzurro).',
    '<em>Sfere.</em> La sezione di <i>x</i><sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> + <i>w</i><sup>2</sup> = 1 con <i>w</i> = <i>h</i> è una sfera di raggio √(1 − <i>h</i><sup>2</sup>).',
    '<em>I politopi regolari</em> in dimensione 4 sono sei (Schläfli), contro i cinque solidi platonici; da 5 in su ne restano solo tre.',
  ],
  refs: [
    'E. A. Abbott, <i>Flatland: A Romance of Many Dimensions</i>, 1884.',
    'H. S. M. Coxeter, <i>Regular Polytopes</i>, Dover, 1973.',
  ],
};

const MODES = {
  build: { label: 'Si costruisce', symbol: 'dim', min: 0, max: 4, value: 4 },
  turn: { label: 'Ruota', symbol: 'giro', min: 0, max: 2 * Math.PI, value: 0.6 },
  cross: { label: 'Un cubo ci attraversa', symbol: '<i>h</i>', min: -1.9, max: 1.9, value: 0 },
  ball: { label: 'Una sfera ci attraversa', symbol: '<i>h</i>', min: -1.2, max: 1.2, value: 0 },
};
const NAMES = Object.keys(MODES);
const BUILD = [
  'Un punto: nessuna dimensione.',
  'Un segmento: 2 vertici, 1 spigolo.',
  'Un quadrato: 4 vertici, 4 spigoli.',
  'Un cubo: 8 vertici, 12 spigoli, 6 quadrati.',
  'Un ipercubo: 16 vertici, 32 spigoli, 24 quadrati, 8 cubi.',
];
const TESSERACT = cube(4);
const CUBE = cube(3);
const mix = (w) => {
  const u = Math.max(0, Math.min(1, (w + 1) / 2));
  return `rgb(${Math.round(110 + 130 * u)},${Math.round(180 + 30 * u)},${Math.round(235 - 115 * u)})`;
};

export class HypercubeLab extends Lab {
  constructor() {
    super({ id: 'ipercubo', title: 'La quarta dimensione', formula: '[−1, 1]<sup>4</sup>', sheet: SHEET, parent: '#/frattali' });
    this.root.classList.add('wrap-rows', 'stack');
    this.flat = this.panel('panel--section panel--plot', 'Che cosa vede un abitante del piano');
    this.space = this.panel('panel--section panel--wide panel--cloud', 'Che cosa vediamo noi: trascina per girare la figura');
    this.modes = this.row('Che cosa guardare', NAMES.map((name) => [MODES[name].label, () => this.setMode(name)]));
    this.sliderBox = this.slider('', { min: 0, max: 1, step: 0.001, value: 0, label: 'Posizione' }, (v) => {
      this.auto = false;
      this.setValue(v);
    });
    this.label = this.sliderBox.input.previousElementSibling;
    this.row('Azioni', [['Muovi da solo', () => this.restart()]]);
    this.readout = this.readoutBox();
    this.yaw = 0.55;
    this.pitch = 0.32;
    onDrag(this.space.canvas, (p, phase) => {
      if (phase === 'move' && this.last) {
        this.yaw += (p[0] - this.last[0]) * 0.008;
        this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch + (p[1] - this.last[1]) * 0.008));
        this.dirty = true;
      }
      this.last = phase === 'end' ? null : p;
    });
    this.setMode('build');
  }

  setMode(name) {
    this.mode = name;
    this.modes.forEach((b, i) => b.setAttribute('aria-pressed', String(NAMES[i] === name)));
    const { symbol, min, max, value } = MODES[name];
    this.label.innerHTML = symbol;
    Object.assign(this.sliderBox.input, { min, max });
    this.flat.box.hidden = name === 'build' || name === 'turn';
    this.setValue(value);
    this.restart();
    if (this.open) this.resize();
  }

  restart() {
    this.auto = true;
    this.clock = 0;
    this.playing = true;
  }

  setValue(v) {
    this.value = v;
    this.sliderBox.input.value = v;
    const out = this.sliderBox.output;
    if (this.mode === 'build') {
      out.textContent = it(v, 1);
      this.readout.textContent = BUILD[Math.round(v)];
    } else if (this.mode === 'turn') {
      out.textContent = `${Math.round((v * 180) / Math.PI)}°`;
      this.readout.textContent = 'La figura non si deforma: ruota in un piano che contiene la quarta direzione. Trascina per girarla anche nello spazio.';
    } else {
      out.textContent = it(v);
      this.readout.textContent = this.mode === 'cross'
        ? 'Sopra: il piatto vede un poligono che cambia. Sotto: noi vediamo un solido che cambia. È la stessa storia, una dimensione più su.'
        : 'Sopra: il piatto vede un cerchio che nasce e muore. Sotto: noi vediamo una palla che nasce, cresce e svanisce.';
    }
    this.dirty = true;
  }

  onShow() {
    this.setMode(this.mode);
  }

  tick(dt) {
    if (this.auto && this.playing) {
      this.clock += dt;
      const t = this.clock;
      if (this.mode === 'build') this.setValue(Math.min(4, Math.floor(t / 1.8) + smooth(Math.min(1, (t % 1.8) / 1.1))));
      else if (this.mode === 'turn') this.setValue((0.6 + t * 0.45) % (2 * Math.PI));
      else this.setValue(MODES[this.mode].max * Math.sin(t * 0.55));
      if (this.mode === 'build' && t > 8) this.auto = false;
    }
    if (this.dirty) this.draw();
  }

  /* da tre coordinate allo schermo, con un filo di prospettiva */
  project([x, y, z], canvas, size) {
    let v = rotate([x, y, z], 0, 2, this.yaw);
    v = rotate(v, 1, 2, this.pitch);
    const k = (size * 6) / (6 - v[2]);
    return [canvas.width / 2 + v[0] * k, canvas.height / 2 - v[1] * k];
  }

  line(g, a, b, colour, width) {
    g.strokeStyle = colour;
    g.lineWidth = width * this.scale;
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.space;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const room = Math.min(canvas.width, canvas.height);
    g.lineCap = 'round';
    if (this.mode === 'build' || this.mode === 'turn') this.drawTesseract(g, canvas, room * 0.17);
    else if (this.mode === 'cross') {
      const vertices = TESSERACT.vertices.map((v) => rotate(rotate(v, 0, 3, 0.62), 1, 2, 0.45)).map((v) => rotate(v, 2, 3, 0.5));
      for (const [a, b] of section(vertices, TESSERACT.faces, this.value)) this.line(g, this.project(a, canvas, room * 0.23), this.project(b, canvas, room * 0.23), '#ead7a6', 2);
    } else this.drawBall(g, canvas, room * 0.33);
    if (!this.flat.box.hidden) this.drawFlat();
    this.caption(g, this.mode === 'build' || this.mode === 'turn' ? 'oro: vicino lungo la quarta direzione; azzurro: lontano' : 'quello che vediamo noi');
  }

  caption(g, text) {
    g.font = `italic ${12 * this.scale}px 'EB Garamond', serif`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(241,234,219,0.65)';
    g.fillText(text, 8 * this.scale, 15 * this.scale);
  }

  drawTesseract(g, canvas, size) {
    const t = this.mode === 'build' ? this.value : 4;
    const angle = this.mode === 'turn' ? this.value : 0;
    const points = TESSERACT.vertices.map((v) => {
      /* la coordinata i si accende quando la dimensione passa da i a i + 1 */
      let p = v.map((c, i) => c * Math.max(0, Math.min(1, t - i)));
      p = rotate(rotate(p, 0, 3, angle), 2, 3, angle * 0.5);
      const k = 3.2 / (3.2 - p[3]);
      return { at: this.project([p[0] * k, p[1] * k, p[2] * k], canvas, size), w: p[3] };
    });
    for (const [a, b] of TESSERACT.edges) this.line(g, points[a].at, points[b].at, mix((points[a].w + points[b].w) / 2), 1.8);
    for (const { at, w } of points) {
      g.fillStyle = mix(w);
      g.beginPath();
      g.arc(...at, 3.6 * this.scale, 0, 2 * Math.PI);
      g.fill();
    }
  }

  drawBall(g, canvas, size) {
    const r = Math.sqrt(Math.max(0, 1 - this.value ** 2));
    if (r === 0) return;
    const circle = (point) => {
      g.beginPath();
      for (let k = 0; k <= 64; k++) g.lineTo(...this.project(point((2 * Math.PI * k) / 64), canvas, size));
      g.stroke();
    };
    g.strokeStyle = 'rgba(234,215,166,0.75)';
    g.lineWidth = 1.3 * this.scale;
    for (let i = -3; i <= 3; i++) {
      const lat = (i * Math.PI) / 8;
      circle((a) => [r * Math.cos(lat) * Math.cos(a), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(a)]);
    }
    for (let j = 0; j < 8; j++) {
      const lon = (j * Math.PI) / 8;
      circle((a) => [r * Math.cos(a) * Math.cos(lon), r * Math.sin(a), r * Math.cos(a) * Math.sin(lon)]);
    }
  }

  /* la storia una dimensione più in giù: a sinistra di lato, a destra quello che vede il piano */
  drawFlat() {
    const { g, canvas } = this.flat;
    const { width, height } = canvas;
    const s = this.scale;
    const size = Math.min(width / 2, height) * 0.19;
    g.clearRect(0, 0, width, height);
    const left = [width * 0.27, height * 0.53];
    const right = [width * 0.75, height * 0.53];
    const side = ([x, y, z]) => [left[0] + (x + y * 0.45) * size, left[1] - (z + y * 0.25) * size];
    const top = ([x, y]) => [right[0] + x * size * 1.2, right[1] - y * size * 1.2];
    const h = this.value;
    /* il piano, visto di lato: la figura sta ferma e il piano la attraversa */
    g.fillStyle = 'rgba(126,196,232,0.2)';
    g.beginPath();
    for (const corner of [[-1.8, -1.2, h], [1.8, -1.2, h], [1.8, 1.2, h], [-1.8, 1.2, h]]) g.lineTo(...side(corner));
    g.fill();
    if (this.mode === 'cross') {
      const vertices = CUBE.vertices.map((v) => rotate(rotate(v, 0, 2, 0.62), 1, 2, 0.6));
      for (const [a, b] of CUBE.edges) this.line(g, side(vertices[a]), side(vertices[b]), 'rgba(241,234,219,0.6)', 1.2);
      for (const [a, b] of section(vertices, CUBE.faces, h)) this.line(g, top(a), top(b), '#ead7a6', 2.4);
    } else {
      g.strokeStyle = 'rgba(241,234,219,0.6)';
      g.lineWidth = 1.2 * s;
      g.beginPath();
      g.arc(...left, size, 0, 2 * Math.PI);
      g.stroke();
      const r = Math.sqrt(Math.max(0, 1 - h * h));
      if (r > 0) {
        g.strokeStyle = '#ead7a6';
        g.lineWidth = 2.4 * s;
        g.beginPath();
        g.arc(...right, r * size * 1.2, 0, 2 * Math.PI);
        g.stroke();
      }
    }
    this.caption(g, 'in Flatlandia: il mondo visto da fuori, e quello che vede chi ci abita');
  }
}

const smooth = (u) => u * u * (3 - 2 * u);
