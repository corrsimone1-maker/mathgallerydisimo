/** Le due opere sui frattali: la costruzione un passo alla volta e il gioco del caos. */
import { Lab, it } from '../dynamics/lab.js';
import { HEIGHT, TRIANGLE, SIERPINSKI, CARPET, words, similarity, koch, cantor, GAMES, choose, apply } from './fractals.js';

const BRASS = '#d9bf84';
const COLORS = ['#ead7a6', '#8cc4ee', '#e7a18c', '#a9d3a0', '#c9b3ee'];

const REFS = [
  'J. E. Hutchinson, Indiana Univ. Math. J. 30 (1981), 713–747.',
  'M. F. Barnsley, S. Demko, Proc. R. Soc. Lond. A 399 (1985), 243–275.',
  'M. F. Barnsley, <i>Fractals Everywhere</i>, Academic Press, 1988.',
];

const STEPS_SHEET = {
  title: 'Togliere, aggiungere, ripetere',
  challenge: 'Ripeti la stessa mossa all’infinito. Il fiocco di neve ha un perimetro che cresce senza fine e racchiude un’area finita; il triangolo di Sierpiński perde area a ogni passo e alla fine non ne ha più, ma non è vuoto. Prova anche a partire da un disco: cosa resta?',
  idea: 'La figura limite è fatta di copie ridotte di sé stessa. È quell’autosomiglianza, non la forma di partenza, a determinarla: con Sierpiński e il tappeto puoi partire dal poligono, da un disco o da una croce e finisci nello stesso posto.',
  hood: [
    '<em>Hutchinson.</em> Date contrazioni <i>f</i><sub>1</sub>, …, <i>f<sub>N</sub></i> di ℝ<sup>2</sup>, l’operatore <i>F</i>(<i>A</i>) = <i>f</i><sub>1</sub>(<i>A</i>) ∪ … ∪ <i>f<sub>N</sub></i>(<i>A</i>) è una contrazione sui compatti non vuoti con la metrica di Hausdorff. Ha quindi un unico punto fisso <i>K</i> = <i>F</i>(<i>K</i>), e <i>F<sup>n</sup></i>(<i>A</i>) → <i>K</i> per ogni <i>A</i>.',
    '<em>Dimensione.</em> Se <i>K</i> è fatto di <i>N</i> copie in scala <i>r</i> che si sovrappongono poco (condizione dell’insieme aperto), la dimensione di Hausdorff è log <i>N</i> / log(1/<i>r</i>) (Moran, Hutchinson).',
    '<em>Koch.</em> A ogni passo il perimetro si moltiplica per 4/3. L’area è <i>A<sub>n</sub></i> = <i>A</i><sub>0</sub> [1 + (3/5)(1 − (4/9)<sup><i>n</i></sup>)] → (8/5) <i>A</i><sub>0</sub>. La dimensione riguarda il bordo: tre curve di Koch.',
  ],
  refs: [
    'G. Cantor, Math. Ann. 21 (1883), 545–591.',
    'H. von Koch, Ark. Mat. Astron. Fys. 1 (1904), 681–704.',
    'W. Sierpiński, C. R. Acad. Sci. Paris 160 (1915), 302; 162 (1916), 629.',
    'P. A. P. Moran, Proc. Cambridge Philos. Soc. 42 (1946), 15–23.',
    REFS[0],
  ],
};

const FIGURES = {
  sierpinski: { label: 'Sierpiński', max: 8, maps: SIERPINSKI, N: 3, r: 1 / 2, dim: 'log 3 / log 2' },
  koch: { label: 'Koch', max: 6, N: 4, r: 1 / 3, dim: 'log 4 / log 3' },
  cantor: { label: 'Cantor', max: 7, N: 2, r: 1 / 3, dim: 'log 2 / log 3' },
  carpet: { label: 'Tappeto', max: 5, maps: CARPET, N: 8, r: 1 / 3, dim: 'log 8 / log 3' },
};
const SEEDS = [['Poligono', 'polygon'], ['Disco', 'disc'], ['Croce', 'cross']];

const number = (n) => n.toLocaleString('it-IT');

export class StepsLab extends Lab {
  constructor() {
    super({ id: 'passi', title: 'Un passo alla volta', formula: '<i>K</i> = <i>f</i><sub>1</sub>(<i>K</i>) ∪ … ∪ <i>f<sub>N</sub></i>(<i>K</i>)', sheet: STEPS_SHEET, parent: '#/frattali' });
    this.view = this.panel('panel--section panel--plot', 'La figura al passo scelto');
    this.figure = 'sierpinski';
    this.seed = 'polygon';
    this.n = 0;
    this.running = false;
    this.figures = this.row('Figura', Object.entries(FIGURES).map(([id, f]) => [f.label, () => this.pick(id)]));
    this.step = this.slider('<i>n</i>', { min: 0, max: 8, step: 1, value: 0, label: 'Passo' }, (v) => {
      this.running = false;
      this.go(v);
    });
    const buttons = this.row('Passi', [
      ['Un passo in più', () => { this.running = false; this.go(this.n >= FIGURES[this.figure].max ? 0 : this.n + 1); }],
      ['Anima', () => { this.running = !this.running; this.wait = 0; this.sync(); }],
    ]);
    this.animate = buttons[1];
    this.seeds = this.row('Parti da', SEEDS.map(([label, id]) => [label, () => { this.seed = id; this.sync(); this.draw(); }]));
    this.readout = this.readoutBox();
    this.pick('sierpinski');
  }

  onShow() { this.sync(); }

  onHide() { this.running = false; }

  pick(id) {
    this.figure = id;
    this.step.input.max = FIGURES[id].max;
    this.go(Math.min(this.n, FIGURES[id].max));
  }

  go(n) {
    this.n = n;
    this.step.input.value = n;
    this.sync();
    this.draw();
  }

  sync() {
    const figure = FIGURES[this.figure];
    const { n } = this;
    this.step.output.textContent = String(n);
    Object.keys(FIGURES).forEach((id, i) => this.figures[i].setAttribute('aria-pressed', String(id === this.figure)));
    SEEDS.forEach(([, id], i) => this.seeds[i].setAttribute('aria-pressed', String(id === this.seed)));
    this.seeds[0].parentElement.hidden = !figure.maps;
    this.animate.textContent = this.running ? 'Ferma' : 'Anima';
    const pieces = figure.N ** n;
    const measure = {
      sierpinski: `area (3/4)<sup><i>n</i></sup> = ${it((3 / 4) ** n, 3)} di quella iniziale`,
      koch: `perimetro ×${it((4 / 3) ** n)}, area ×${it(1 + 0.6 * (1 - (4 / 9) ** n), 3)}`,
      cantor: `lunghezza (2/3)<sup><i>n</i></sup> = ${it((2 / 3) ** n, 3)}`,
      carpet: `area (8/9)<sup><i>n</i></sup> = ${it((8 / 9) ** n, 3)}`,
    }[this.figure];
    const what = this.figure === 'koch' ? `${number(3 * pieces)} lati` : `${number(pieces)} ${pieces === 1 ? 'pezzo' : 'pezzi'}`;
    this.readout.innerHTML = `<span class="math">${what}; ${measure}.<br>Dimensione del limite: ${figure.dim} ≈ ${it(similarity(figure.N, figure.r), 3)}.</span>`;
  }

  draw() {
    const { g, canvas } = this.view;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = BRASS;
    /* riquadro matematico [x0, x1] × [y0, y1] al centro del pannello */
    const fit = (x0, x1, y0, y1) => {
      const k = Math.min((w - 24 * s) / (x1 - x0), (h - 24 * s) / (y1 - y0));
      return [k, w / 2 - (k * (x0 + x1)) / 2, h / 2 + (k * (y0 + y1)) / 2];
    };
    if (this.figure === 'koch') {
      const [k, ox, oy] = fit(0, 1, -HEIGHT / 3, HEIGHT);
      g.beginPath();
      koch(this.n).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](ox + k * x, oy - k * y));
      g.closePath();
      g.fillStyle = 'rgba(196,165,107,0.2)';
      g.fill();
      g.strokeStyle = '#ead7a6';
      g.lineWidth = s;
      g.stroke();
      return;
    }
    if (this.figure === 'cantor') {
      /* una riga per passo, dalla più alta: si vede tutta la storia */
      const rows = FIGURES.cantor.max + 1;
      const gap = Math.min((h - 24 * s) / rows, 46 * s);
      const top = h / 2 - (gap * rows) / 2;
      const width = w - 28 * s;
      for (let k = 0; k <= this.n; k++) {
        for (const [a, b] of cantor(k)) g.fillRect(14 * s + a * width, top + k * gap + gap * 0.3, (b - a) * width, gap * 0.4);
      }
      return;
    }
    const carpet = this.figure === 'carpet';
    const [k, ox, oy] = fit(0, 1, 0, carpet ? 1 : HEIGHT);
    const corners = carpet ? [[0, 0], [1, 0], [1, 1], [0, 1]] : TRIANGLE;
    const [cx, cy] = carpet ? [0.5, 0.5] : [0.5, HEIGHT / 3];
    const radius = carpet ? 0.45 : HEIGHT / 3;
    for (const [a, b, c, d, e, f] of words(FIGURES[this.figure].maps, this.n)) {
      g.setTransform(k * a, -k * c, k * b, -k * d, ox + k * e, oy - k * f);
      g.beginPath();
      if (this.seed === 'disc') g.arc(cx, cy, radius, 0, 2 * Math.PI);
      else if (this.seed === 'cross') {
        const [u, v] = [radius * 0.95, radius * 0.28];
        g.rect(cx - u, cy - v, 2 * u, 2 * v);
        g.rect(cx - v, cy - u, 2 * v, 2 * u);
      } else {
        corners.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
        g.closePath();
      }
      g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  tick(dt) {
    if (!this.running) return;
    this.wait = (this.wait ?? 0) - dt;
    if (this.wait > 0) return;
    this.wait = this.n >= FIGURES[this.figure].max ? 1.8 : 0.9;
    this.go(this.n >= FIGURES[this.figure].max ? 0 : this.n + 1);
  }
}

const CHAOS_SHEET = {
  title: 'Il caso che disegna sempre la stessa figura',
  challenge: 'Scegli un vertice a caso, salta a metà strada verso di lui, segna il punto. Poi ancora. Dopo diecimila salti, che cosa vedi: una macchia uniforme? E con quattro vertici invece di tre?',
  idea: 'Ogni salto è una delle contrazioni che definiscono la figura. Il punto le si avvicina in modo esponenziale, da qualunque partenza, e poi il caso lo porta a visitarne tutte le parti. Il colore dice quale mossa è stata fatta per ultima: ogni colore è una copia ridotta dell’intero.',
  hood: [
    '<em>Il gioco.</em> <i>x</i><sub><i>n</i>+1</sub> = <i>f<sub>i<sub>n</sub></sub></i>(<i>x<sub>n</sub></i>), con indici <i>i<sub>n</sub></i> indipendenti. Poiché <i>f<sub>i</sub></i>(<i>K</i>) ⊂ <i>K</i>, dist(<i>x<sub>n</sub></i>, <i>K</i>) ≤ <i>r<sup>n</sup></i> dist(<i>x</i><sub>0</sub>, <i>K</i>), dove <i>r</i> < 1 è il massimo fattore di contrazione.',
    '<em>Perché riempie.</em> Con probabilità 1 la successione degli indici contiene ogni parola finita, quindi l’orbita è densa in <i>K</i> (a meno dei primi punti). Le frequenze convergono alla misura invariante μ = Σ <i>p<sub>i</sub></i> <i>f<sub>i</sub></i><sub>*</sub>μ (teorema ergodico di Elton).',
    '<em>Quadrato.</em> Le quattro copie di lato metà pavimentano il quadrato: l’attrattore è tutto il quadrato, di dimensione 2. <em>Pentagono.</em> Con rapporto 1/(1+φ) ≈ 0,382 le cinque copie si toccano appena: dimensione log 5 / log(1+φ) ≈ 1,672.',
    '<em>Felce.</em> Quattro mappe affini, scelte con probabilità 1%, 85%, 7%, 7%: la prima è il gambo, la seconda rimpicciolisce la felce verso la punta, le altre due sono le foglie basse. Non sono similitudini, e la formula della dimensione non si applica.',
  ],
  refs: [...REFS, 'J. H. Elton, Ergodic Theory Dynam. Systems 7 (1987), 481–488.'],
};

const LIMIT = 60000;
const SLOW = 14; // i primi salti si guardano uno per uno

export class ChaosLab extends Lab {
  constructor() {
    super({ id: 'caos', title: 'Gioco del caos', formula: '<i>x</i><sub><i>n</i>+1</sub> = <i>f<sub>i</sub></i>(<i>x<sub>n</sub></i>), <i>i</i> a caso', sheet: CHAOS_SHEET, parent: '#/frattali' });
    this.view = this.panel('panel--section panel--plot', 'I punti del gioco del caos. Tocca per scegliere il punto di partenza.');
    this.view.canvas.style.cursor = 'crosshair';
    this.name = 'triangle';
    this.games = this.row('Figura', Object.entries(GAMES).map(([id, game]) => [game.label, () => {
      this.name = id;
      this.restart();
    }]));
    [this.one, this.pause] = this.row('Comandi', [
      ['Un salto', () => { this.playing = false; this.advance(1); this.sync(); }],
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
    this.readout = this.readoutBox();
    this.view.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.view.canvas.getBoundingClientRect();
      const [k, ox, oy] = this.frameOf();
      this.restart([((e.clientX - rect.left) * this.scale - ox) / k, (oy - (e.clientY - rect.top) * this.scale) / k]);
    });
    this.restart();
  }

  onShow() { this.sync(); }

  restart(start = GAMES[this.name].start) {
    this.count = 0;
    this.points = new Float32Array(2 * (LIMIT + 1));
    this.which = new Uint8Array(LIMIT + 1);
    this.points.set(start);
    this.wait = 0.4;
    this.sync();
    this.draw();
  }

  sync() {
    Object.keys(GAMES).forEach((id, i) => this.games[i].setAttribute('aria-pressed', String(id === this.name)));
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.describe();
  }

  describe() {
    const what = this.name === 'fern' ? 'mappa' : 'vertice';
    const last = this.count && this.count <= SLOW ? ` Ultimo salto: ${what} ${this.which[this.count] + 1}.` : '';
    this.readout.innerHTML = `<span class="math">${number(this.count)} ${this.count === 1 ? 'salto' : 'salti'}.</span>${last}`;
  }

  /* dalle coordinate matematiche ai pixel del canvas */
  frameOf() {
    const { canvas } = this.view;
    const [x0, x1, y0, y1] = GAMES[this.name].box;
    const margin = 22 * (this.scale || 1);
    const k = Math.min((canvas.width - 2 * margin) / (x1 - x0), (canvas.height - 2 * margin) / (y1 - y0));
    return [k, canvas.width / 2 - (k * (x0 + x1)) / 2, canvas.height / 2 + (k * (y0 + y1)) / 2];
  }

  advance(steps) {
    const game = GAMES[this.name];
    const from = this.count;
    let p = [this.points[2 * from], this.points[2 * from + 1]];
    for (let n = 0; n < steps && this.count < LIMIT; n++) {
      const i = choose(game, Math.random());
      p = apply(game.maps[i], p);
      this.count += 1;
      this.points.set(p, 2 * this.count);
      this.which[this.count] = i;
    }
    /* finché si guardano i singoli salti si ridisegna tutto, poi si aggiungono solo i punti nuovi */
    if (this.count <= SLOW + 1 || from <= SLOW) this.draw();
    else this.paint(from + 1);
    this.describe();
  }

  paint(first) {
    const { g } = this.view;
    const [k, ox, oy] = this.frameOf();
    const size = 1.15 * this.scale;
    for (let n = first; n <= this.count; n++) {
      g.fillStyle = COLORS[this.which[n]];
      g.fillRect(ox + k * this.points[2 * n], oy - k * this.points[2 * n + 1], size, size);
    }
  }

  draw() {
    const { g, canvas } = this.view;
    if (!this.open || !canvas.width) return;
    const s = this.scale;
    const game = GAMES[this.name];
    const [k, ox, oy] = this.frameOf();
    const at = (x, y) => [ox + k * x, oy - k * y];
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.font = `${13 * s}px STIX Two Text, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const dot = (x, y, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(...at(x, y), r * s, 0, 2 * Math.PI);
      g.fill();
    };
    game.vertices.forEach(([x, y], i) => {
      dot(x, y, 4, COLORS[i]);
      const [px, py] = at(x, y);
      g.fillText(String(i + 1), px + (x < (game.box[0] + game.box[1]) / 2 ? -11 : 11) * s, py);
    });
    if (this.count <= SLOW) {
      const P = (n) => [this.points[2 * n], this.points[2 * n + 1]];
      for (let n = 1; n <= this.count; n++) {
        g.strokeStyle = n === this.count ? 'rgba(241,234,219,0.8)' : 'rgba(160,164,184,0.25)';
        g.lineWidth = s;
        g.setLineDash(n === this.count && game.vertices.length ? [3 * s, 3 * s] : []);
        g.beginPath();
        g.moveTo(...at(...P(n - 1)));
        /* l'ultimo salto mostra anche il vertice verso cui si va */
        g.lineTo(...at(...(n === this.count && game.vertices.length ? game.vertices[this.which[n]] : P(n))));
        g.stroke();
        g.setLineDash([]);
        dot(...P(n), 2.6, COLORS[this.which[n]]);
      }
      dot(...P(0), 3.2, '#f1eadb');
    } else this.paint(1);
  }

  tick(dt) {
    if (!this.playing || this.count >= LIMIT) return;
    if (this.count < SLOW) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.wait = 0.45;
      this.advance(1);
    } else this.advance(Math.ceil(Math.min(500, this.count * 0.035)));
  }
}
