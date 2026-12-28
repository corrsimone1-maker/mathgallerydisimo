/** Le quattro opere di matematica computazionale. */
import { Lab, it } from '../dynamics/lab.js';
import { scene, OPERATIONS, filter, SOBEL_X, SOBEL_Y, svd, lowRank, compress, psnr } from './image.js';

const number = (n) => n.toLocaleString('it-IT');
const luminance = (r, g, b) => Math.round(0.299 * r + 0.587 * g + 0.114 * b);

/** Base comune: immagini quadrate disegnate a pixel netti al centro di un riquadro. */
class ImageLab extends Lab {
  constructor(options) {
    super({ ...options, parent: '#/calcolo' });
    this.buffer = document.createElement('canvas');
  }

  /* quadrato centrale del riquadro, sotto la didascalia: [x, y, lato] */
  square({ canvas }) {
    const top = 22 * this.scale;
    const side = Math.max(0, Math.min(canvas.width - 12 * this.scale, canvas.height - top - 8 * this.scale));
    return [(canvas.width - side) / 2, top + (canvas.height - top - 6 * this.scale - side) / 2, side];
  }

  caption({ g, canvas }, value) {
    g.font = `${12.5 * this.scale}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(value, canvas.width / 2, 12 * this.scale);
  }

  picture(panel, data, n, label) {
    const { g, canvas } = panel;
    if (!this.open || !canvas.width) return null;
    g.clearRect(0, 0, canvas.width, canvas.height);
    this.buffer.width = this.buffer.height = n;
    const context = this.buffer.getContext('2d');
    const image = context.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      image.data[4 * i] = image.data[4 * i + 1] = image.data[4 * i + 2] = data[i];
      image.data[4 * i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    const [x, y, side] = this.square(panel);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.buffer, x, y, side, side);
    this.caption(panel, label);
    return [x, y, side];
  }

  /* cella [riga, colonna] di una griglia n × n toccata dal puntatore, o null */
  cellAt(panel, n, e) {
    const rect = panel.canvas.getBoundingClientRect();
    const [x, y, side] = this.square(panel);
    const j = Math.floor((((e.clientX - rect.left) * this.scale - x) / side) * n);
    const i = Math.floor((((e.clientY - rect.top) * this.scale - y) / side) * n);
    return i >= 0 && i < n && j >= 0 && j < n ? [i, j] : null;
  }

  press(buttons, index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  onShow() { this.sync(); }

  tick() {}
}

/* ───────────── un'immagine è una matrice ───────────── */

const PIXEL_SHEET = {
  title: 'Una foto è una tabella di numeri',
  challenge: 'Disegna col dito e guarda cambiare i numeri. Riesci a ruotare il disegno usando solo trasposta e specchio? Quali operazioni, ripetute due volte, riportano tutto com’era?',
  idea: 'Un’immagine in grigi è una matrice: un numero da 0 (nero) a 255 (bianco) per ogni pixel. A colori sono tre matrici, rosso, verde e blu. Ritoccare una foto vuol dire fare conti su queste tabelle.',
  hood: [
    'Con <i>J</i> la matrice con gli 1 sull’antidiagonale: <i>AJ</i> specchia le colonne, <i>JA</i> capovolge le righe, <i>A</i><sup>T</sup> riflette rispetto alla diagonale, e <i>A</i><sup>T</sup><i>J</i> ruota di 90° in senso orario.',
    'Trasposta e specchio generano il gruppo diedrale del quadrato, di ordine 8: tutte le rotazioni e le riflessioni.',
    'I grigi mostrati qui sono 0,299 <i>R</i> + 0,587 <i>G</i> + 0,114 <i>B</i> (la luminanza della raccomandazione ITU-R BT.601): una combinazione lineare delle tre matrici.',
  ],
  refs: ['R. C. Gonzalez, R. E. Woods, <i>Digital Image Processing</i>, Pearson.', 'ITU-R BT.601, parametri di codifica per la televisione digitale.'],
};

const SIZE = 12;
const INKS = [['Nero', [16, 18, 26]], ['Bianco', [245, 242, 232]], ['Rosso', [208, 70, 60]], ['Verde', [80, 160, 90]], ['Blu', [70, 110, 200]], ['Giallo', [235, 195, 70]]];
const PICTURE = [
  'wwwwwwwwwwww', 'wwwwwwwwwrrw', 'wwwwwwwwwrrw', 'wwwwwrwwwwww', 'wwwwrrrwwwww', 'wwwrrrrrwwww',
  'wwrrrrrrrwww', 'wwwyyyyywwww', 'wwwyykyywwww', 'wwwyykyywwww', 'gggggkgggggg', 'gggggggggggg',
];
const KEY = { k: 0, w: 1, r: 2, g: 3, b: 4, y: 5 };
const VIEWS = ['Grigi', 'Colore', 'R', 'G', 'B'];
const OPS = [
  ['Ruota', 'rotate', '<i>A</i><sup>T</sup><i>J</i>: rotazione di 90° in senso orario.'],
  ['Specchia', 'mirror', '<i>AJ</i>: le colonne in ordine inverso.'],
  ['Capovolgi', 'flip', '<i>JA</i>: le righe in ordine inverso.'],
  ['Trasposta', 'transpose', '<i>A</i><sup>T</sup>: righe e colonne si scambiano.'],
  ['Negativo', 'negative', '255 − <i>a<sub>ij</sub></i> in ogni casella.'],
];

export class PixelLab extends ImageLab {
  constructor() {
    super({ id: 'matrice', title: 'Un’immagine è una matrice', formula: '<i>A</i> = (<i>a<sub>ij</sub></i>), 0 ≤ <i>a<sub>ij</sub></i> ≤ 255', sheet: PIXEL_SHEET });
    this.board = this.panel('panel--section panel--plot', 'La griglia dei pixel: disegna col dito');
    this.board.canvas.style.cursor = 'crosshair';
    this.mode = 0;
    this.ink = 0;
    this.views = this.row('Vista', VIEWS.map((label, i) => [label, () => { this.mode = i; this.sync(); this.draw(); }]));
    this.inks = this.row('Colore del pennello', INKS.map(([label], i) => [label, () => { this.ink = i; this.sync(); }]));
    this.row('Operazioni', [
      ...OPS.map(([label, name, note]) => [label, () => {
        this.channels = this.channels.map((c) => OPERATIONS[name](c, SIZE));
        this.note = note;
        this.sync();
        this.draw();
      }]),
      ['Ripristina', () => this.reset()],
    ]);
    this.readout = this.readoutBox();
    const paint = (e) => {
      const cell = this.cellAt(this.board, SIZE, e);
      if (!cell) return;
      const k = cell[0] * SIZE + cell[1];
      INKS[this.ink][1].forEach((v, c) => { this.channels[c][k] = v; });
      this.note = `<i>a</i><sub>${cell[0] + 1},${cell[1] + 1}</sub> = (${INKS[this.ink][1].join(', ')}), grigio ${luminance(...INKS[this.ink][1])}.`;
      this.sync();
      this.draw();
    };
    let down = false;
    this.board.canvas.addEventListener('pointerdown', (e) => {
      down = true;
      this.board.canvas.setPointerCapture(e.pointerId);
      paint(e);
    });
    this.board.canvas.addEventListener('pointermove', (e) => down && paint(e));
    for (const type of ['pointerup', 'pointercancel']) this.board.canvas.addEventListener(type, () => (down = false));
    this.reset();
  }

  reset() {
    const cells = PICTURE.join('').split('').map((ch) => INKS[KEY[ch]][1]);
    this.channels = [0, 1, 2].map((c) => cells.map((rgb) => rgb[c]));
    this.note = 'Tocca o trascina per dipingere.';
    this.sync();
    this.draw();
  }

  sync() {
    this.press(this.views, this.mode);
    this.press(this.inks, this.ink);
    this.readout.innerHTML = `<span class="math">${this.note}</span>`;
  }

  draw() {
    const { g, canvas } = this.board;
    if (!this.open || !canvas.width) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const [x0, y0, side] = this.square(this.board);
    const cell = side / SIZE;
    const view = VIEWS[this.mode];
    const channel = { R: 0, G: 1, B: 2 }[view];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let k = 0; k < SIZE * SIZE; k++) {
      const rgb = this.channels.map((c) => c[k]);
      const value = channel === undefined ? luminance(...rgb) : rgb[channel];
      const fill = view === 'Colore' ? rgb : channel === undefined ? [value, value, value] : [0, 1, 2].map((c) => (c === channel ? value : 0));
      const [x, y] = [x0 + (k % SIZE) * cell, y0 + Math.floor(k / SIZE) * cell];
      g.fillStyle = `rgb(${fill})`;
      g.fillRect(x, y, cell + 0.5, cell + 0.5);
      if (view === 'Colore') continue;
      g.font = `${Math.min(cell * 0.36, 15 * this.scale)}px STIX Two Text, serif`;
      g.fillStyle = luminance(...fill) > 130 ? '#0a0e1c' : '#f1eadb';
      g.fillText(String(value), x + cell / 2, y + cell / 2);
    }
    this.caption(this.board, { Grigi: 'luminanza', Colore: 'le tre matrici insieme', R: 'matrice del rosso', G: 'matrice del verde', B: 'matrice del blu' }[view]);
  }
}

/* ───────────── filtri ───────────── */

const FILTER_SHEET = {
  title: 'Nove numeri che cambiano una foto',
  challenge: 'Con una griglia di nove pesi puoi sfocare, rendere nitido, trovare i contorni. Tocca i numeri e inventa il tuo filtro: cosa succede se la somma dei pesi è zero? E se è 2?',
  idea: 'Ogni pixel nuovo è una media pesata di sé e degli otto vicini, con gli stessi pesi dappertutto. Se i pesi sommano a 1 le zone uniformi restano uguali; se sommano a 0 diventano nere e sopravvivono solo i bordi.',
  hood: [
    '<i>b<sub>ij</sub></i> = Σ<sub><i>u,v</i></sub> <i>k<sub>uv</sub></i> <i>a</i><sub><i>i+u, j+v</i></sub>. A rigore è una <em>correlazione</em>: la convoluzione ribalta il nucleo di 180°. Per nuclei simmetrici coincidono; per quelli di Sobel cambia solo il segno.',
    'È un operatore lineare e invariante per traslazioni: in Fourier diventa una moltiplicazione. La media è un passa-basso, il laplaciano un passa-alto.',
    'Sobel approssima le due derivate parziali; il modulo √(<i>G<sub>x</sub></i><sup>2</sup> + <i>G<sub>y</sub></i><sup>2</sup>) non è lineare. Quando i pesi sommano a zero qui si mostra il valore assoluto, altrimenti si taglia fra 0 e 255.',
    'Le reti neurali convoluzionali imparano i pesi di molti nuclei come questi.',
  ],
  refs: ['R. C. Gonzalez, R. E. Woods, <i>Digital Image Processing</i>, Pearson.', 'Y. LeCun, L. Bottou, Y. Bengio, P. Haffner, Proc. IEEE 86 (1998), 2278–2324.'],
};

const KERNELS = [
  ['Identità', [0, 0, 0, 0, 1, 0, 0, 0, 0], 1],
  ['Sfoca', [1, 2, 1, 2, 4, 2, 1, 2, 1], 16],
  ['Nitidezza', [0, -1, 0, -1, 5, -1, 0, -1, 0], 1],
  ['Sobel x', SOBEL_X, 1],
  ['Sobel y', SOBEL_Y, 1],
  ['Laplaciano', [0, 1, 0, 1, -4, 1, 0, 1, 0], 1],
];
const WEIGHTS = [0, 1, 2, 3, 4, 5, -4, -3, -2, -1];

export class FilterLab extends ImageLab {
  constructor() {
    super({ id: 'filtri', title: 'Filtri', formula: '<i>b<sub>ij</sub></i> = Σ <i>k<sub>uv</sub> a</i><sub><i>i+u, j+v</i></sub>', sheet: FILTER_SHEET });
    this.before = this.panel('panel--section panel--plot', 'Immagine di partenza');
    this.after = this.panel('panel--section panel--plot', 'Immagine filtrata');
    this.n = 96;
    this.image = scene(this.n);
    this.presets = this.row('Filtri', [
      ...KERNELS.map(([label], i) => [label, () => this.preset(i)]),
      ['Contorni', () => this.preset(KERNELS.length)],
    ]);
    const grid = document.createElement('div');
    grid.className = 'kernel';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Nucleo 3 per 3: tocca un peso per cambiarlo');
    this.cells = Array.from({ length: 9 }, (_, k) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.addEventListener('click', () => {
        this.kernel[k] = WEIGHTS[(WEIGHTS.indexOf(this.kernel[k]) + 1) % WEIGHTS.length] ?? 0;
        this.index = -1;
        this.apply();
      });
      grid.append(button);
      return button;
    });
    this.dock.append(grid);
    this.readout = this.readoutBox();
    this.preset(1);
  }

  preset(i) {
    this.index = i;
    const [, kernel, divisor] = KERNELS[i] ?? ['Contorni', SOBEL_X, 1];
    this.kernel = [...kernel];
    this.divisor = divisor;
    this.apply();
  }

  apply() {
    const edges = this.index === KERNELS.length;
    const sum = this.kernel.reduce((s, v) => s + v, 0);
    /* un nucleo scritto a mano si normalizza da sé se la somma è positiva */
    if (this.index < 0) this.divisor = sum > 0 ? sum : 1;
    const k = this.kernel.map((v) => v / this.divisor);
    const out = filter(this.image, this.n, k);
    if (edges) {
      const gy = filter(this.image, this.n, SOBEL_Y);
      this.result = out.map((v, i) => Math.min(255, Math.hypot(v, gy[i])));
    } else {
      this.result = out.map((v) => Math.max(0, Math.min(255, sum === 0 ? Math.abs(v) : v)));
    }
    this.sum = sum;
    this.sync();
    this.draw();
  }

  sync() {
    const edges = this.index === KERNELS.length;
    this.press(this.presets, this.index);
    this.cells.forEach((cell, k) => {
      cell.textContent = String(this.kernel[k]).replace('-', '−');
      cell.parentElement.hidden = edges;
    });
    this.readout.innerHTML = `<span class="math">${edges ? '√(<i>G<sub>x</sub></i><sup>2</sup> + <i>G<sub>y</sub></i><sup>2</sup>), con i due nuclei di Sobel.' :
      `${this.divisor > 1 ? `Pesi divisi per ${this.divisor}. ` : ''}Somma dei pesi: ${it(this.sum / this.divisor, this.sum % this.divisor ? 2 : 0)}${this.sum === 0 ? ', si mostra il valore assoluto' : ''}.`}</span>`;
  }

  draw() {
    this.picture(this.before, this.image, this.n, 'prima');
    this.picture(this.after, this.result, this.n, 'dopo');
  }
}

/* ───────────── compressione con la SVD ───────────── */

const SVD_SHEET = {
  title: 'Quanto serve davvero di un’immagine',
  challenge: 'Muovi il cursore da 1 in su. Con quanti «strati» riconosci la casa? E lo steccato? Confronta i numeri da memorizzare con quelli dell’originale.',
  idea: 'La matrice si scrive come somma di strati semplici, ciascuno una colonna per una riga, ordinati per importanza. Tenendo i primi <i>k</i> si ottiene la migliore approssimazione possibile di rango <i>k</i>.',
  hood: [
    '<i>A</i> = Σ σ<sub><i>r</i></sub> <i>u<sub>r</sub> v<sub>r</sub></i><sup>T</sup>, con σ<sub>1</sub> ≥ σ<sub>2</sub> ≥ … ≥ 0 e <i>u<sub>r</sub></i>, <i>v<sub>r</sub></i> ortonormali.',
    '<em>Eckart–Young–Mirsky.</em> La somma troncata <i>A<sub>k</sub></i> minimizza ‖<i>A</i> − <i>B</i>‖ fra le matrici di rango ≤ <i>k</i>, in norma di Frobenius e in norma spettrale; in Frobenius l’errore è (Σ<sub><i>r</i>&gt;<i>k</i></sub> σ<sub><i>r</i></sub><sup>2</sup>)<sup>1/2</sup>.',
    'Si memorizzano <i>k</i>(<i>m</i> + <i>n</i> + 1) numeri invece di <i>mn</i>: conviene solo per <i>k</i> piccolo. Per le foto vere la DCT a blocchi del JPEG fa molto meglio: la SVD qui serve a far vedere l’idea di rango.',
  ],
  refs: ['C. Eckart, G. Young, Psychometrika 1 (1936), 211–218.', 'L. Mirsky, Quart. J. Math. Oxford 11 (1960), 50–59.', 'G. H. Golub, C. F. Van Loan, <i>Matrix Computations</i>.'],
};

export class SvdLab extends ImageLab {
  constructor() {
    super({ id: 'svd', title: 'Compressione con la SVD', formula: '<i>A<sub>k</sub></i> = Σ<sub><i>r</i>≤<i>k</i></sub> σ<sub><i>r</i></sub> <i>u<sub>r</sub> v<sub>r</sub></i><sup>T</sup>', sheet: SVD_SHEET });
    this.after = this.panel('panel--section panel--plot panel--wide', 'Immagine ricostruita');
    this.chart = this.panel('panel--section panel--plot', 'Valori singolari');
    this.n = 96;
    this.image = scene(this.n);
    this.rank = this.slider('<i>k</i>', { min: 1, max: 96, step: 1, value: 8, label: 'Rango' }, (k) => this.set(k));
    this.shortcuts = this.row('Ranghi', [1, 3, 8, 20, 96].map((k) => [`<i>k</i> = ${k}`, () => this.set(k)]));
    this.readout = this.readoutBox();
    this.k = 8;
  }

  onShow() {
    this.decomposition ??= svd(this.image, this.n, this.n);
    this.set(this.k);
  }

  set(k) {
    this.k = k;
    this.rank.input.value = k;
    this.rank.output.textContent = String(k);
    this.result = lowRank(this.decomposition, k).map((v) => Math.max(0, Math.min(255, v)));
    this.sync();
    this.draw();
  }

  sync() {
    if (!this.decomposition) return;
    const { sigma } = this.decomposition;
    const { n, k } = this;
    this.press(this.shortcuts, [1, 3, 8, 20, 96].indexOf(k));
    const total = sigma.reduce((s, v) => s + v * v, 0);
    const lost = sigma.slice(k).reduce((s, v) => s + v * v, 0);
    this.readout.innerHTML = `<span class="math">${number(k * (2 * n + 1))} numeri contro ${number(n * n)}: ${it((100 * k * (2 * n + 1)) / (n * n), 0)}%.<br>Errore relativo (Frobenius): ${it(100 * Math.sqrt(lost / total), 1)}%.</span>`;
  }

  draw() {
    if (!this.result) return;
    this.picture(this.after, this.result, this.n, `rango ${this.k}`);
    const { g, canvas } = this.chart;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const { sigma } = this.decomposition;
    g.clearRect(0, 0, w, h);
    /* scala logaritmica: σ₁ è centinaia di volte più grande degli ultimi */
    const top = Math.log10(sigma[0]);
    const floor = Math.max(top - 6, Math.log10(Math.max(sigma[sigma.length - 1], 1e-9)));
    const bar = (w - 16 * s) / sigma.length;
    const base = h - 8 * s;
    sigma.forEach((v, r) => {
      const height = (Math.max(0, Math.log10(Math.max(v, 1e-9)) - floor) / (top - floor)) * (base - 26 * s);
      g.fillStyle = r < this.k ? '#ead7a6' : 'rgba(160,164,184,0.35)';
      g.fillRect(8 * s + r * bar, base - height, Math.max(1, bar - s * 0.6), height);
    });
    this.caption(this.chart, 'valori singolari σ (scala logaritmica)');
  }
}

/* ───────────── JPEG, DCT e Haar ───────────── */

const JPEG_SHEET = {
  title: 'Dove vanno a finire i byte di una foto',
  challenge: 'Abbassa la qualità finché compaiono i quadratini. Poi tocca un blocco: quanti dei 64 numeri sono rimasti diversi da zero nel cielo, e quanti sullo steccato?',
  idea: 'L’immagine si taglia in blocchi 8 × 8 e ogni blocco si riscrive come somma di 64 motivi a onde. Nelle zone lisce bastano poche onde lente; le rapide si possono arrotondare a zero, perché l’occhio le nota poco.',
  hood: [
    '<i>C</i> = <i>BAB</i><sup>T</sup> con <i>B</i> la matrice ortogonale della DCT-II: <i>B<sub>kx</sub></i> = <i>c<sub>k</sub></i> cos((2<i>x</i> + 1)<i>kπ</i>/16). Prima si sottrae 128.',
    '<em>Quantizzazione.</em> Ogni coefficiente si divide per un passo <i>q<sub>uv</sub></i> e si arrotonda: è qui che si perde informazione. La tabella è quella della luminanza nell’allegato K dello standard, scalata con la convenzione di libjpeg.',
    'Il JPEG completo fa anche altro, che qui manca: riduce la risoluzione del colore, legge i coefficienti a zig-zag e li codifica senza perdita (Huffman).',
    '<em>DCT contro Haar.</em> Nelle altre due modalità si tengono i <i>K</i> coefficienti più grandi di ogni blocco, nelle due basi: la DCT va meglio sulle sfumature, Haar sui salti netti allineati ai suoi intervalli. JPEG 2000 usa wavelet, più regolari di quelle di Haar.',
  ],
  refs: ['N. Ahmed, T. Natarajan, K. R. Rao, IEEE Trans. Comput. C-23 (1974), 90–93.', 'ITU-T T.81 / ISO 10918-1 (JPEG).', 'G. K. Wallace, Commun. ACM 34 (1991), 30–44.', 'S. Mallat, <i>A Wavelet Tour of Signal Processing</i>, Academic Press.'],
};

const MODES = [['JPEG', 'jpeg'], ['DCT', 'dct'], ['Haar', 'haar']];

export class JpegLab extends ImageLab {
  constructor() {
    super({ id: 'jpeg', title: 'Come funziona il JPEG', formula: '<i>C</i> = <i>B A B</i><sup>T</sup>, blocchi 8 × 8', sheet: JPEG_SHEET });
    this.after = this.panel('panel--section panel--plot panel--wide', 'Immagine compressa: tocca un blocco');
    this.block = this.panel('panel--section panel--plot', 'I 64 coefficienti del blocco scelto');
    this.after.canvas.style.cursor = 'crosshair';
    this.n = 96;
    this.image = scene(this.n);
    this.mode = 'jpeg';
    this.levels = { jpeg: 30, dct: 6, haar: 6 };
    this.chosen = [6, 2];
    this.modes = this.row('Metodo', MODES.map(([label, id]) => [label, () => { this.mode = id; this.apply(); }]));
    this.level = this.slider('<i>q</i>', { min: 1, max: 95, step: 1, value: 30, label: 'Qualità o numero di coefficienti' }, (v) => {
      this.levels[this.mode] = v;
      this.apply();
    });
    this.original = false;
    [this.compare] = this.row('Confronto', [['Mostra l’originale', () => { this.original = !this.original; this.sync(); this.draw(); }]]);
    this.readout = this.readoutBox();
    this.after.canvas.addEventListener('pointerdown', (e) => {
      const cell = this.cellAt(this.after, this.n / 8, e);
      if (!cell) return;
      this.chosen = cell;
      this.sync();
      this.draw();
    });
  }

  onShow() { this.apply(); }

  apply() {
    const jpeg = this.mode === 'jpeg';
    Object.assign(this.level.input, { max: jpeg ? 95 : 64 });
    this.level.input.value = this.levels[this.mode];
    this.level.input.previousElementSibling.innerHTML = jpeg ? '<i>q</i>' : '<i>K</i>';
    this.level.output.textContent = String(this.levels[this.mode]);
    this.out = compress(this.image, this.n, this.mode, this.levels[this.mode]);
    this.sync();
    this.draw();
  }

  sync() {
    if (!this.out) return;
    this.press(this.modes, MODES.findIndex(([, id]) => id === this.mode));
    this.compare.setAttribute('aria-pressed', String(this.original));
    const total = this.n * this.n;
    const quality = psnr(this.image, this.out.image);
    this.readout.innerHTML = `<span class="math">Coefficienti non nulli: ${number(this.out.kept)} su ${number(total)} (${it((100 * this.out.kept) / total, 1)}%).<br>PSNR: ${Number.isFinite(quality) ? `${it(quality, 1)} dB` : '∞'}.</span>`;
  }

  draw() {
    if (!this.out) return;
    const [i, j] = this.chosen;
    const place = this.picture(this.after, this.original ? this.image : this.out.image, this.n, this.original ? 'originale' : 'compressa: tocca un blocco');
    if (!place) return;
    const [x, y, side] = place;
    const step = side / (this.n / 8);
    this.after.g.strokeStyle = '#ff9f7a';
    this.after.g.lineWidth = 2 * this.scale;
    this.after.g.strokeRect(x + j * step, y + i * step, step, step);

    const { g, canvas } = this.block;
    if (!canvas.width) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const c = this.out.blocks[i * (this.n / 8) + j];
    const [x0, y0, size] = this.square(this.block);
    const cell = size / 8;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    c.forEach((value, k) => {
      const [px, py] = [x0 + (k % 8) * cell, y0 + Math.floor(k / 8) * cell];
      const strength = Math.min(1, Math.sqrt(Math.abs(value) / 400));
      g.fillStyle = value > 0 ? `rgba(234,215,166,${strength})` : `rgba(140,196,238,${strength})`;
      g.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      g.strokeStyle = 'rgba(196,165,107,0.22)';
      g.lineWidth = this.scale;
      g.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      if (Math.abs(value) < 0.5) return;
      g.font = `${Math.min(cell * 0.34, 14 * this.scale)}px STIX Two Text, serif`;
      g.fillStyle = strength > 0.55 ? '#0a0e1c' : '#f1eadb';
      g.fillText(String(Math.round(value)).replace('-', '−'), px + cell / 2, py + cell / 2);
    });
    this.caption(this.block, `coefficienti del blocco (${i + 1}, ${j + 1})`);
  }
}
