/** Il tiro a canestro e il principio di minima azione, raccontato come una gara. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { CONTESTANTS, HOOP, START, N, sample, action, excess, relax, pull, natural } from './action.js';

const SHEET = {
  title: 'La strada che la natura sceglie',
  challenge: 'Un pallone lascia la mano e dopo 1,1 secondi entra nel canestro. Potrebbe andare dritto, fare una serpentina, perfino un giro su sé stesso. Perché disegna sempre una parabola? Scegli «Prova tu», deforma la traiettoria e cerca di fare meglio della natura.',
  idea: 'A ogni traiettoria si dà un punteggio, l’<b>azione</b>: istante dopo istante si somma quanto il pallone si muove (energia cinetica, che alza il punteggio) meno quanto sta in alto (energia potenziale, che lo abbassa). Conviene salire, ma salire troppo costa velocità. La traiettoria vera è il compromesso migliore.',
  hood: [
    '<em>Il principio.</em> <i>S</i>[<i>q</i>] = ∫<sub>0</sub><sup><i>T</i></sup> (<i>m</i>|<i>q̇</i>|<sup>2</sup>/2 − <i>mgy</i>) d<i>t</i>, con <i>q</i>(0) e <i>q</i>(<i>T</i>) fissati. I moti veri rendono <i>S</i> stazionaria: le equazioni di Eulero–Lagrange sono <i>mq̈</i> = (0, −<i>mg</i>), cioè la parabola.',
    '<em>Perché qui è un minimo.</em> Per ogni deviazione η nulla agli estremi, <i>S</i>[<i>q</i> + η] = <i>S</i>[<i>q</i>] + ∫ <i>m</i>|η̇|<sup>2</sup>/2 d<i>t</i>: il termine lineare si cancella grazie alle equazioni del moto. Il «di più» del punteggio è l’energia cinetica della deviazione.',
    '<em>Attenzione.</em> In generale l’azione è solo stazionaria: per un oscillatore armonico è un minimo per tempi inferiori a mezzo periodo; oltre, è un punto di sella.',
    '<em>Come fa il pallone a saperlo?</em> In meccanica quantistica contribuiscono tutte le traiettorie, ciascuna con fase e<sup><i>iS</i>/ħ</sup>; lontano da quelle stazionarie le fasi si cancellano fra loro (Feynman).',
    'Il conto usa un pallone di 0,62 kg e trascura l’aria.',
  ],
  refs: [
    'R. P. Feynman, R. B. Leighton, M. Sands, <i>The Feynman Lectures on Physics</i>, vol. II, cap. 19.',
    'L. D. Landau, E. M. Lifšic, <i>Meccanica</i>, § 2.',
    'V. I. Arnold, <i>Metodi matematici della meccanica classica</i>, §§ 12–13.',
    'R. P. Feynman, A. R. Hibbs, <i>Quantum Mechanics and Path Integrals</i>, 1965.',
  ],
};

/* durate della gara, in secondi: la domanda, il volo al rallentatore, il verdetto */
const ASK = 2.4;
const FLIGHT = 3.2;
const VERDICT = 6;
const BALL = 0.13;
/* la porzione di mondo inquadrata, in metri */
const VIEW = { left: -0.75, right: 5.25, bottom: -0.25, top: 6.45 };
const SCORES = CONTESTANTS.map(({ curve }) => excess(sample(curve)));
const WORST = Math.max(...SCORES);
const joules = (v) => (v < 0.05 ? '0' : `+${it(v, 1)}`);
const ease = (x) => Math.max(0, Math.min(1, x)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, x)));

export class ActionLab extends Lab {
  constructor() {
    super({ id: 'azione', title: 'La strada che la natura sceglie', formula: '<i>S</i> = ∫ (<i>T</i> − <i>V</i>) d<i>t</i>', sheet: SHEET, parent: '#/idee' });
    this.scene = this.panel('panel--section panel--plot panel--wide', 'Il tiro a canestro');
    this.board = this.panel('panel--section panel--plot', 'Il punteggio di ogni traiettoria');
    this.modes = this.row('Modo', [
      ['La gara', () => this.race()],
      ['Prova tu', () => this.hands()],
      ['Lascia fare alla natura', () => this.letNature()],
    ]);
    this.readout = this.readoutBox();
    this.paths = CONTESTANTS.map(({ curve }) => sample(curve));
    onDrag(this.scene.canvas, (p, phase) => this.drag(p, phase));
    this.race();
  }

  race() {
    this.mode = 'race';
    this.relaxing = false;
    this.clock = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? ASK + FLIGHT + 2 : 0;
    this.sync();
    this.draw();
  }

  hands() {
    this.mode = 'hands';
    this.relaxing = false;
    this.mine = sample(CONTESTANTS[3].curve);
    this.clock = 0;
    this.canvasCursor();
    this.sync();
    this.draw();
  }

  letNature() {
    if (this.mode !== 'hands') this.hands();
    this.relaxing = true;
    this.playing = true;
    this.sync();
  }

  canvasCursor() {
    this.scene.canvas.style.cursor = this.mode === 'hands' ? 'grab' : 'default';
  }

  onShow() {
    if (this.mode === 'race' && this.playing) this.clock = 0;
    this.sync();
  }

  sync() {
    const index = this.mode === 'race' ? 0 : this.relaxing ? 2 : 1;
    this.modes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    let text = 'Tutte partono dalla mano ed entrano nel canestro dopo 1,1 secondi. Il punteggio, l’azione, dice quale sceglie la natura.';
    if (this.mode === 'hands') {
      text = this.relaxing
        ? 'Ogni punto si sposta dove lo spinge la legge di Newton, e il punteggio può solo scendere.'
        : 'Trascina la traiettoria: riesci a fare un punteggio più basso della parabola?';
    }
    this.readout.textContent = text;
  }

  /* trasformazione mondo → pixel: il campo sta intero nel pannello, appoggiato in basso */
  court() {
    const { width, height } = this.scene.canvas;
    const k = Math.min(width / (VIEW.right - VIEW.left), height / (VIEW.top - VIEW.bottom));
    const ox = (width - k * (VIEW.right - VIEW.left)) / 2;
    const oy = (height + k * (VIEW.top - VIEW.bottom)) / 2;
    return {
      k,
      at: ([x, y]) => [ox + (x - VIEW.left) * k, oy - (y - VIEW.bottom) * k],
      from: ([px, py]) => [VIEW.left + (px - ox) / k, VIEW.bottom + (oy - py) / k],
    };
  }

  drag(point, phase) {
    if (this.mode !== 'hands') return;
    const world = this.court().from(point);
    if (phase === 'start') {
      this.relaxing = false;
      this.sync();
      /* si afferra il punto della traiettoria più vicino, lontano dagli estremi */
      let best = 12;
      for (let i = 12; i <= N - 12; i++) {
        if (Math.hypot(this.mine[i][0] - world[0], this.mine[i][1] - world[1]) < Math.hypot(this.mine[best][0] - world[0], this.mine[best][1] - world[1])) best = i;
      }
      this.grabbed = best;
      return;
    }
    if (phase === 'end' || this.grabbed === undefined) return;
    const x = Math.max(VIEW.left, Math.min(VIEW.right, world[0]));
    const y = Math.max(0.15, Math.min(VIEW.top - 0.2, world[1]));
    this.mine = pull(this.mine, this.grabbed, [x, y]);
    this.draw();
  }

  draw() {
    if (!this.open || !this.scene.canvas.width) return;
    this.drawScene();
    this.drawBoard();
  }

  drawCourt(g, at, k) {
    const s = this.scale;
    const line = (points, color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
      g.stroke();
    };
    line([[VIEW.left, 0], [VIEW.right, 0]], 'rgba(196,165,107,0.55)', 1.5 * s);
    /* chi tira: una figura essenziale */
    const body = 'rgba(241,234,219,0.55)';
    line([[-0.45, 0], [-0.3, 0.8], [-0.15, 0]], body, 3 * s);
    line([[-0.3, 0.8], [-0.27, 1.45]], body, 3 * s);
    line([[-0.27, 1.45], [-0.12, 1.65], [START[0], START[1] - BALL]], body, 3 * s);
    g.strokeStyle = body;
    g.beginPath();
    g.arc(...at([-0.28, 1.68]), 0.16 * k, 0, 2 * Math.PI);
    g.stroke();
    /* canestro: sostegno, tabellone, ferro e rete */
    line([[5.1, 0], [5.1, 3.2], [4.95, 3.3]], 'rgba(160,164,184,0.5)', 3 * s);
    line([[4.95, 2.9], [4.95, 3.95]], 'rgba(241,234,219,0.85)', 4 * s);
    const [rim, y] = [0.23, HOOP[1]];
    for (let i = 0; i <= 4; i++) {
      const u = -1 + i / 2;
      line([[HOOP[0] + u * rim, y], [HOOP[0] + u * rim * 0.55, y - 0.4]], 'rgba(241,234,219,0.3)', s);
      line([[HOOP[0] + u * rim, y], [HOOP[0] - u * rim * 0.55, y - 0.4]], 'rgba(241,234,219,0.18)', s);
    }
    line([[HOOP[0] - rim, y], [4.95, y]], '#e2795a', 3.5 * s);
  }

  drawPath(g, at, path, upTo, color, width, alpha = 1) {
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = width * this.scale;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    const last = upTo * (path.length - 1);
    for (let i = 0; i <= Math.floor(last); i++) g[i ? 'lineTo' : 'moveTo'](...at(path[i]));
    g.lineTo(...at(this.along(path, upTo)));
    g.stroke();
    g.globalAlpha = 1;
  }

  along(path, s) {
    const u = Math.max(0, Math.min(1, s)) * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(u));
    return path[i].map((v, j) => v + (u - i) * (path[i + 1][j] - v));
  }

  drawBall(g, at, k, p, color, alpha = 1) {
    const [x, y] = at(p);
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, BALL * k, 0, 2 * Math.PI);
    g.fill();
    g.strokeStyle = 'rgba(7,10,19,0.7)';
    g.lineWidth = this.scale;
    g.beginPath();
    g.moveTo(x - BALL * k, y);
    g.lineTo(x + BALL * k, y);
    g.moveTo(x, y - BALL * k);
    g.lineTo(x, y + BALL * k);
    g.stroke();
    g.globalAlpha = 1;
  }

  /* la frase grande in cima, a capo da sola */
  caption(g, text, color = '#f1eadb') {
    const { width } = this.scene.canvas;
    const s = this.scale;
    g.font = `${17 * s}px STIX Two Text, serif`;
    g.textAlign = 'center';
    g.fillStyle = color;
    const lines = [''];
    for (const word of text.split(' ')) {
      const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (g.measureText(next).width > width - 28 * s && lines.at(-1)) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    lines.forEach((l, i) => g.fillText(l, width / 2, (28 + 22 * i) * s));
  }

  drawScene() {
    const { g, canvas } = this.scene;
    const { at, k } = this.court();
    g.clearRect(0, 0, canvas.width, canvas.height);
    this.drawCourt(g, at, k);
    if (this.mode === 'hands') {
      const gain = excess(this.mine);
      if (this.relaxing) this.drawPath(g, at, sample(natural), 1, '#ffdd8c', 1.5, 0.25);
      this.drawPath(g, at, this.mine, 1, gain < 0.05 ? '#ffdd8c' : '#c9b3ee', 3.5);
      this.drawBall(g, at, k, this.along(this.mine, this.flight()), '#e8914f');
      if (gain < 0.05) this.caption(g, 'Eccola: la parabola. Più in basso di così non si va.', '#ffdd8c');
      else this.caption(g, `Azione in più rispetto alla natura: ${joules(gain)} J·s`);
      return;
    }
    const s = this.flight();
    const verdict = ease((this.clock - ASK - FLIGHT) / 1.2);
    CONTESTANTS.forEach(({ color }, i) => {
      const dim = i === 0 ? 1 : 1 - 0.78 * verdict;
      if (s > 0) this.drawPath(g, at, this.paths[i], s, color, i === 0 ? 2.5 + 2 * verdict : 2.2, 0.85 * dim);
    });
    for (let i = CONTESTANTS.length - 1; i >= 0; i--) {
      if (s > 0) this.drawBall(g, at, k, this.along(this.paths[i], s), CONTESTANTS[i].color, i === 0 ? 1 : 1 - 0.8 * verdict);
    }
    if (s <= 0) this.drawBall(g, at, k, START, '#e8914f');
    if (this.clock < ASK) this.caption(g, 'Dalla mano al canestro in 1,1 secondi. Che strada farà il pallone?');
    else if (verdict === 0) this.caption(g, 'Immaginiamone sei, tutte puntuali.');
    else this.caption(g, 'La natura sceglie quella con il punteggio più basso: la parabola.', '#ffdd8c');
  }

  /* quanto del volo è stato percorso */
  flight() {
    if (this.mode === 'race') return Math.max(0, Math.min(1, (this.clock - ASK) / FLIGHT));
    return Math.min(1, (this.clock % (FLIGHT + 0.8)) / FLIGHT);
  }

  drawBoard() {
    const { g, canvas } = this.board;
    if (!canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    g.clearRect(0, 0, w, h);
    const left = 14 * s;
    const room = w - 2 * left - 52 * s;
    const bar = (y, fraction, color, thick) => {
      g.fillStyle = 'rgba(160,175,215,0.12)';
      g.fillRect(left, y, room, thick);
      g.fillStyle = color;
      g.fillRect(left, y, Math.max(2 * s, room * Math.min(1, fraction)), thick);
    };
    const text = (t, x, y, color, size = 12, align = 'left') => {
      g.font = `${size * s}px STIX Two Text, serif`;
      g.fillStyle = color;
      g.textAlign = align;
      g.fillText(t, x, y);
    };
    if (this.mode === 'race') {
      const shown = ease((this.clock - ASK - FLIGHT) / 1.6);
      const row = Math.min((h - 12 * s) / CONTESTANTS.length, 40 * s);
      const top = (h - row * CONTESTANTS.length) / 2;
      CONTESTANTS.forEach(({ name, color }, i) => {
        const y = top + i * row;
        text(name, left, y + 12 * s, color, 11.5);
        bar(y + 15 * s, (shown * SCORES[i]) / WORST, color, Math.min(6 * s, row - 17 * s));
        const value = shown ? joules(shown * SCORES[i]) : '?';
        text(value, w - left, y + 20 * s, i === 0 && shown ? '#ffdd8c' : '#c9c3b2', 12.5, 'right');
      });
      return;
    }
    const { kinetic, potential } = action(this.mine);
    const best = action(sample(natural));
    const scale = 1.15 * Math.max(kinetic, potential, best.potential * 1.6);
    const rows = [
      ['Si muove (alza il punteggio)', kinetic, '#e7a18c'],
      ['Sta in alto (abbassa il punteggio)', potential, '#a9d3a0'],
    ];
    const gap = Math.min(h / 3.4, 46 * s);
    const top = (h - 3 * gap) / 2;
    rows.forEach(([label, value, color], i) => {
      const y = top + i * gap;
      text(label, left, y + 12 * s, color, 11.5);
      bar(y + 17 * s, value / scale, color, 8 * s);
      text(it(value, 1), w - left, y + 25 * s, '#c9c3b2', 12.5, 'right');
    });
    const gain = excess(this.mine);
    text('Azione = movimento − altezza', left, top + 2 * gap + 16 * s, '#f1eadb', 12.5);
    text(`${it(kinetic - potential, 1)} J·s (minimo possibile ${it(best.total, 1)})`, left, top + 2 * gap + 33 * s, gain < 0.05 ? '#ffdd8c' : '#c9c3b2', 12);
  }

  tick(dt) {
    if (!this.playing) return;
    this.clock += dt;
    if (this.mode === 'race' && this.clock > ASK + FLIGHT + VERDICT) this.clock = 0;
    if (this.relaxing) {
      relax(this.mine, 90);
      if (excess(this.mine) < 1e-4) {
        this.mine = sample(natural);
        this.relaxing = false;
        this.sync();
      }
    }
    this.draw();
  }
}
