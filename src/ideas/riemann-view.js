/** La scala dei primi ricostruita con le onde degli zeri di ζ, e che cosa farebbe uno zero fuori retta. */
import { Lab, it } from '../dynamics/lab.js';
import { ZEROS, steps, wave, approx, pairAt, shift } from './riemann.js';

const SHEET = {
  title: 'Gli zeri che contano i primi',
  challenge: 'I numeri primi 2, 3, 5, 7, 11, 13… sembrano comparire a caso. Disegna una scala che sale ogni volta che ne incontri uno. Si può ricostruire gradino per gradino, senza cercare i primi?',
  idea: 'Sì, con una somma di onde. Si parte da una retta; ogni <b>zero</b> di una funzione speciale, la zeta di Riemann, aggiunge un’onda. Con abbastanza onde la curva diventa la scala. L’<b>ipotesi di Riemann</b> dice che tutti quegli zeri stanno su una stessa retta, cioè che tutte le onde crescono allo stesso modo e nessuna prende il sopravvento. Se è vera, i primi sono distribuiti nel modo più regolare che si possa sperare.',
  hood: [
    '<em>La scala.</em> <i>ψ</i>(<i>x</i>) = Σ<sub><i>p<sup>k</sup></i> ≤ <i>x</i></sub> ln <i>p</i>: sale di ln <i>p</i> a ogni primo <i>p</i> e a ogni sua potenza.',
    '<em>La formula esplicita</em> (Riemann 1859, von Mangoldt 1895). Per <i>x</i> > 1 non potenza di un primo: <i>ψ</i>(<i>x</i>) = <i>x</i> − Σ<sub><i>ρ</i></sub> <i>x<sup>ρ</sup></i>/<i>ρ</i> − ln 2π − ½ ln(1 − <i>x</i><sup>−2</sup>), dove <i>ρ</i> percorre gli zeri non banali di <i>ζ</i>, sommati in ordine di |Im <i>ρ</i>|.',
    '<em>Un’onda per zero.</em> Se <i>ρ</i> = ½ + i<i>γ</i>, la coppia <i>ρ</i>, <i>ρ̄</i> contribuisce con 2√<i>x</i> cos(<i>γ</i> ln <i>x</i> − arg <i>ρ</i>)/|<i>ρ</i>|: frequenza <i>γ</i> in ln <i>x</i>, ampiezza 2√<i>x</i>/|<i>ρ</i>|.',
    '<em>Perché conta.</em> La parte reale <i>β</i> di uno zero fissa la crescita <i>x<sup>β</sup></i> della sua onda. L’ipotesi (<i>β</i> = ½ per tutti) equivale a π(<i>x</i>) = Li(<i>x</i>) + O(√<i>x</i> ln <i>x</i>) (von Koch 1901), cioè a <i>ψ</i>(<i>x</i>) = <i>x</i> + O(√<i>x</i> ln<sup>2</sup> <i>x</i>).',
    '<em>Che cosa si sa.</em> Tutti gli zeri con 0 < Im <i>ρ</i> ≤ 3·10<sup>12</sup> stanno sulla retta (Platt e Trudgian, 2021). Per <em>tutti</em> gli zeri: il 20 novembre 2026 Levent Alpöge, lavorando con un modello di IA (Claude), ha pubblicato una dimostrazione dell’ipotesi scritta in Lean, un linguaggio che un calcolatore può controllare; il 21 novembre il Lean FRO e la Mathlib Initiative ne hanno certificato enunciato e dimostrazione. A gennaio 2027 non risulta ancora un resoconto leggibile passato per la revisione tra pari, e il premio del Clay non è stato assegnato.',
    '<em>L’esperimento immaginario.</em> Lo zero fuori retta mostrato qui <b>non esiste</b> nella funzione <i>ζ</i>: i primi due zeri sono spostati a mano. Gli zeri fuori retta verrebbero a specchio, <i>β</i> e 1 − <i>β</i>, per questo due zeri prima si scontrano e poi escono insieme.',
  ],
  refs: [
    'B. Riemann, <i>Über die Anzahl der Primzahlen unter einer gegebenen Grösse</i>, 1859.',
    'H. von Koch, <i>Sur la distribution des nombres premiers</i>, Acta Mathematica 24 (1901), 159–182.',
    'D. Platt, T. Trudgian, <i>The Riemann hypothesis is true up to 3·10<sup>12</sup></i>, Bulletin of the London Mathematical Society 53 (2021), 792–797.',
    'H. M. Edwards, <i>Riemann’s Zeta Function</i>, Academic Press, 1974.',
    'Lean FRO e Mathlib Initiative, <i>dichiarazione congiunta sulla verifica dell’ipotesi di Riemann</i>, blog della comunità Lean, 21 novembre 2026.',
  ],
};

const IVORY = '#f1eadb';
const BRASS = '#e2b866';
const RED = '#ff6b6b';
const DIM = 'rgba(241,234,219,0.55)';
const RANGES = [30, 60, 120];
const LIMIT = 1e6;
const SAMPLES = 1400;
const smooth = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* (ψ(x) − x)/√x in punti equispaziati in ln x, fino a un milione: si calcola una volta sola */
let measured = null;
function error() {
  if (measured) return measured;
  const list = steps(LIMIT);
  let sum = 0;
  let i = 0;
  measured = Array.from({ length: SAMPLES }, (_, k) => {
    const x = 10 * (LIMIT / 10) ** (k / (SAMPLES - 1));
    while (i < list.length && list[i][0] <= x) sum += list[i++][1];
    return [x, (sum - x) / Math.sqrt(x)];
  });
  return measured;
}

/* la storia della scala: durate in secondi */
const DRAW = 3;
const LINE = 2.5;
const SLOW = 6;
const FAST = 9;

export class RiemannLab extends Lab {
  constructor() {
    super({ id: 'riemann', title: 'La musica dei primi', formula: '<i>ψ</i>(<i>x</i>) = <i>x</i> − Σ<sub><i>ρ</i></sub> <i>x<sup>ρ</sup></i>/<i>ρ</i> − …', sheet: SHEET, parent: '#/idee' });
    this.plane = this.panel('panel--section panel--plot panel--wide', 'La scala dei numeri primi e la somma di onde che la ricostruisce');
    this.side = this.panel('panel--section panel--plot', 'L’ultima onda aggiunta, oppure la posizione degli zeri');
    this.modes = this.row('Vista', [
      ['La scala', () => this.setMode('scala')],
      ['E se uno zero uscisse?', () => this.setMode('fuori')],
    ]);
    const tell = this.row('Racconto', [['Racconta', () => this.tell()], ...RANGES.map((X) => [`Fino a ${X}`, () => this.setRange(X)])]);
    this.ranges = tell.slice(1);
    this.count = this.slider('zeri', { min: 0, max: 100, step: 0.5, value: 0, label: 'Quanti zeri' }, (v) => {
      this.clock = null;
      this.setZeros(Math.round(200 * (v / 100) ** 2));
      this.say(this.n ? `${this.n} ${this.n === 1 ? 'onda' : 'onde'}: l’ultima viene dallo zero ½ + ${it(ZEROS[this.n - 1])} i.` : 'Nessuna onda: resta la retta.');
    });
    this.out = this.slider('spingi', { min: 0, max: 100, step: 0.5, value: 0, label: 'Quanto escono i due zeri' }, (v) => {
      this.clock = null;
      this.setOut(v / 100);
    });
    this.readout = this.readoutBox();
    this.X = RANGES[0];
    this.n = 0;
    this.s = 0;
    this.shown = 1;
    this.lineShown = 0;
    this.clock = null;
    this.told = false;
    this.setMode('scala');
  }

  onShow() {
    if (this.told) return;
    this.told = true;
    if (this.playing) this.tell();
    else this.finish();
  }

  say(text) {
    this.readout.textContent = text;
  }

  setMode(mode) {
    this.mode = mode;
    this.modes.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (mode === 'scala'))));
    this.count.input.parentElement.hidden = mode !== 'scala';
    this.out.input.parentElement.hidden = mode === 'scala';
    for (const button of this.ranges) button.hidden = mode !== 'scala';
    this.clock = null;
    if (mode === 'scala') {
      this.setRange(this.X);
      this.finish();
    } else {
      this.setOut(0);
    }
  }

  setRange(X) {
    this.X = X;
    this.ranges.forEach((b, i) => b.setAttribute('aria-pressed', String(RANGES[i] === X)));
    this.list = steps(X);
    this.dirty = true;
  }

  setZeros(n, move = false) {
    this.n = n;
    this.shown = 1;
    this.lineShown = 1;
    if (move) this.count.input.value = 100 * Math.sqrt(n / 200);
    this.count.output.textContent = String(Math.ceil(n));
    this.dirty = true;
  }

  setOut(s, move = false) {
    this.s = s;
    if (move) this.out.input.value = 100 * s;
    const [[beta], [other]] = pairAt(s);
    this.out.output.textContent = `β = ${it(beta)}`;
    if (s === 0) this.say('Questo è l’errore vero, contando i primi fino a un milione: resta piccolo. Premi «Racconta».');
    else if (s < 0.5) this.say('Esperimento immaginario: due zeri si avvicinano. Finché restano sulla retta, l’errore resta piccolo.');
    else if (s <= 0.52) this.say('Si scontrano…');
    else this.say(`…ed escono dalla retta, a β = ${it(beta)} e ${it(other)}. La loro onda cresce più in fretta di tutte e prende il sopravvento.`);
    this.dirty = true;
  }

  finish() {
    this.setZeros(200, true);
    this.say('Con 200 onde la curva è quasi la scala. Sposta il cursore per toglierle.');
  }

  tell() {
    if (this.mode === 'fuori') this.setOut(0, true);
    else this.setZeros(0, true);
    this.clock = 0;
    this.playing = true;
  }

  tick(dt) {
    if (this.clock !== null) {
      this.clock += dt;
      if (this.mode === 'scala') this.story();
      else this.collide();
    }
    if (this.dirty) this.draw();
  }

  story() {
    let t = this.clock;
    if (t < DRAW) {
      this.setZeros(0, true);
      this.shown = t / DRAW;
      this.lineShown = 0;
      this.say('La scala dei primi: a ogni numero primo, e alle sue potenze, si sale di un gradino.');
      return;
    }
    t -= DRAW;
    if (t < LINE) {
      this.setZeros(0, true);
      this.lineShown = smooth(clamp(t / (LINE - 0.8), 0, 1));
      this.say('Prima idea: una retta. Segue la salita, ma dei gradini non sa niente.');
      return;
    }
    t -= LINE;
    if (t < SLOW) {
      /* le prime quattro onde, una alla volta */
      const each = SLOW / 4;
      const i = Math.min(3, Math.floor(t / each));
      this.setZeros(i + smooth(clamp((t - i * each) / (each * 0.6), 0, 1)), true);
      this.say(`Aggiungo un’onda, dallo zero n. ${i + 1} di ζ: ½ + ${it(ZEROS[i])} i.`);
      return;
    }
    t -= SLOW;
    if (t < FAST) {
      this.setZeros(Math.round(4 * 50 ** smooth(t / FAST)), true);
      this.say(`${this.n} onde…`);
      return;
    }
    this.clock = null;
    this.setZeros(200, true);
    this.say('Ecco la scala, gradino per gradino. I primi sono una musica, e gli zeri sono le sue note.');
  }

  collide() {
    const u = clamp(this.clock / 9, 0, 1);
    this.setOut(u, true);
    if (u === 1) this.clock = null;
  }

  /* ---- disegno ---- */

  draw() {
    if (!this.plane.canvas.width || !this.list) return;
    this.dirty = false;
    if (this.mode === 'scala') {
      this.stairs();
      this.lastWave();
    } else {
      this.noise();
      this.strip();
    }
  }

  /* sfondo, titolo e rettangolo del grafico con le sue coordinate */
  axes({ canvas, g }, title, [x0, x1], [y0, y1], left = 30, bottom = 20, short = title) {
    const s = this.scale ?? 1;
    g.fillStyle = '#070a13';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = DIM;
    g.font = `${12 * s}px system-ui, sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(g.measureText(title).width < canvas.width - 20 * s ? title : short, 10 * s, 7 * s, canvas.width - 20 * s);
    const box = { x: left * s, y: 27 * s, w: canvas.width - (left + 12) * s, h: canvas.height - (27 + bottom) * s, s };
    box.X = (v) => box.x + ((v - x0) / (x1 - x0)) * box.w;
    box.Y = (v) => box.y + box.h - ((v - y0) / (y1 - y0)) * box.h;
    g.font = `${10 * s}px system-ui, sans-serif`;
    return box;
  }

  path(g, box, points, colour, width) {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(box.X(x), box.Y(y)) : g.moveTo(box.X(x), box.Y(y))));
    g.stroke();
  }

  grid(g, box, ticks, label = (v) => String(v)) {
    g.strokeStyle = 'rgba(241,234,219,0.09)';
    g.lineWidth = box.s;
    g.fillStyle = DIM;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    for (const v of ticks) {
      g.beginPath();
      g.moveTo(box.x, box.Y(v));
      g.lineTo(box.x + box.w, box.Y(v));
      g.stroke();
      g.fillText(label(v), box.x - 5 * box.s, box.Y(v));
    }
  }

  stairs() {
    const { X, list } = this;
    const { g } = this.plane;
    const top = list.reduce((sum, [, h]) => sum + h, 0) * 1.08 + 1;
    const box = this.axes(this.plane, 'la scala dei primi', [0, X], [-2, top]);
    const { s } = box;
    const step = X === 120 ? 20 : 10;
    this.grid(g, box, Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step));

    /* i numeri primi sull’asse, saltando le etichette che si toccherebbero */
    const reach = this.shown * X;
    let last = -1e9;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (const [n, , prime] of list) {
      if (!prime || n > reach) continue;
      const x = box.X(n);
      g.fillStyle = BRASS;
      g.fillRect(x - s * 0.75, box.y + box.h, s * 1.5, 4 * s);
      if (x - last < 15 * s) continue;
      g.fillText(String(n), x, box.y + box.h + 7 * s);
      last = x;
    }

    const stair = [[0, 0]];
    let y = 0;
    for (const [n, h] of list) {
      if (n > reach) break;
      stair.push([n, y]);
      y += h;
      stair.push([n, y]);
    }
    stair.push([reach, y]);
    this.path(g, box, stair, IVORY, 2 * s);

    if (this.lineShown > 0) {
      const from = 1.5;
      const to = from + (X - from) * this.lineShown;
      const count = Math.max(2, Math.round(box.w / (1.2 * s)));
      const curve = [];
      for (let i = 0; i <= count; i++) {
        const x = from + ((to - from) * i) / count;
        curve.push([x, approx(x, this.n)]);
      }
      this.path(g, box, curve, BRASS, 1.8 * s);
    }
  }

  lastWave() {
    const { g } = this.side;
    const k = Math.ceil(this.n);
    /* la scala verticale è quella della prima onda: le successive si vedono più piccole */
    const peak = (2 * Math.sqrt(this.X)) / Math.hypot(0.5, ZEROS[0]);
    const title = k ? `l’onda n. ${k}: zero ½ + ${it(ZEROS[k - 1])} i` : 'qui compariranno le onde';
    const box = this.axes(this.side, title, [0, this.X], [-peak, peak], 30, 8, k ? `onda n. ${k}` : 'le onde');
    this.grid(g, box, [0], () => '0');
    if (!k) return;
    const count = Math.round(box.w / box.s);
    const points = [];
    for (let i = 0; i <= count; i++) {
      const x = 1.5 + ((this.X - 1.5) * i) / count;
      points.push([x, wave(x, ZEROS[k - 1])]);
    }
    this.path(g, box, points, BRASS, 1.5 * box.s);
  }

  noise() {
    const { g } = this.plane;
    const data = error();
    const moved = this.s > 0 ? data.map(([x, e]) => [x, e + shift(x, this.s) / Math.sqrt(x)]) : null;
    const top = Math.max(3, ...(moved ?? data).map(([, e]) => Math.abs(e) * 1.08));
    const box = this.axes(this.plane, 'di quanto sbaglia la retta: (ψ(x) − x) / √x', [1, 6], [-top, top]);
    const { s } = box;
    const step = top > 12 ? 10 : top > 5 ? 3 : 1;
    const ticks = [];
    for (let v = -Math.floor(top / step) * step; v <= top; v += step) ticks.push(v);
    this.grid(g, box, ticks, (v) => String(v).replace('-', '−'));
    g.textAlign = 'center';
    g.textBaseline = 'top';
    ['10', '100', 'mille', '10 mila', box.w > 460 * s ? '100 mila' : '', 'un milione'].forEach((label, i) => {
      g.textAlign = i === 0 ? 'left' : i === 5 ? 'right' : 'center';
      g.fillText(label, box.X(i + 1), box.y + box.h + 6 * s);
    });
    const onLog = (list) => list.map(([x, e]) => [Math.log10(x), e]);
    if (moved) this.path(g, box, onLog(moved), this.s > 0.5 ? RED : BRASS, 1.4 * s);
    this.path(g, box, onLog(data), IVORY, 1.1 * s);
  }

  /* la striscia critica: in piedi se il riquadro è alto, coricata se è largo */
  strip() {
    const { canvas, g } = this.side;
    const tall = canvas.height > canvas.width;
    const along = [0, 52];
    const across = [0, 1];
    const title = tall ? 'gli zeri di ζ' : 'dove stanno gli zeri di ζ (Re s in verticale)';
    const box = this.axes(this.side, title, tall ? across : along, tall ? along : across, tall ? 14 : 30, tall ? 22 : 10, 'gli zeri di ζ');
    const { s } = box;
    const at = (beta, gamma) => (tall ? [box.X(beta), box.Y(gamma)] : [box.X(gamma), box.Y(beta)]);
    const rule = (beta, colour, width) => {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...at(beta, along[0]));
      g.lineTo(...at(beta, along[1]));
      g.stroke();
    };
    rule(0, 'rgba(241,234,219,0.14)', s);
    rule(1, 'rgba(241,234,219,0.14)', s);
    rule(0.5, 'rgba(226,184,102,0.75)', 1.4 * s);
    g.fillStyle = DIM;
    g.textAlign = tall ? 'center' : 'right';
    g.textBaseline = tall ? 'top' : 'middle';
    for (const [beta, label] of [[0, '0'], [0.5, '½'], [1, '1']]) {
      const [x, y] = at(beta, 0);
      g.fillText(label, tall ? x : x - 5 * s, tall ? y + 6 * s : y);
    }
    const dots = [...pairAt(this.s), ...ZEROS.slice(2).filter((v) => v < along[1]).map((v) => [0.5, v])];
    dots.forEach(([beta, gamma], i) => {
      g.fillStyle = i < 2 && this.s > 0.5 ? RED : i < 2 && this.s > 0 ? BRASS : IVORY;
      g.beginPath();
      g.arc(...at(beta, gamma), 4.2 * s, 0, 2 * Math.PI);
      g.fill();
    });
  }
}
