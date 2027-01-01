/** Perché i tasti del pianoforte sono dodici: la spirale delle quinte, che non si chiude mai. */
import { Lab, it } from '../dynamics/lab.js';
import { FIFTH, gap, frequency, noteName } from './fifths.js';

const SHEET = {
  title: 'Perché dodici?',
  challenge: 'Si parte da un La e si sale di <b>quinta</b> in quinta (frequenza × 3/2), riportando ogni nota nella stessa ottava. Si torna mai esattamente al La? Impila e ascolta.',
  idea: 'Mai. Ma dopo <b>12</b> quinte ci si arriva quasi: l’errore è piccolo, poco meno di un quarto di semitono, e si chiama <b>comma pitagorico</b>. Per questo i tasti sono dodici: l’errore si spalma su tutte le quinte e il cerchio si chiude per forza. Ogni quinta del pianoforte è leggermente stonata, di proposito.',
  hood: [
    '<em>Non si chiude mai</em> perché (3/2)<sup><i>n</i></sup> = 2<sup><i>m</i></sup> vorrebbe dire 3<sup><i>n</i></sup> = 2<sup><i>n</i>+<i>m</i></sup>: un dispari uguale a un pari. Quindi log<sub>2</sub>(3/2) è irrazionale: è la rotazione irrazionale del cerchio, e le note riempiono l’ottava densamente.',
    '<em>Frazione continua:</em> log<sub>2</sub>(3/2) = [0; 1, 1, 2, 2, 3, 1, 5, …], con ridotte 1/2, 3/5, 7/12, 24/41, 31/53. Le scale che approssimano bene la quinta hanno 5, 12, 41 o 53 note.',
    '<em>Temperamento equabile:</em> il semitono è 2<sup>1/12</sup> e la quinta 2<sup>7/12</sup> ≈ 1,4983 invece di 1,5, cioè circa 2 cent in meno (1 cent = 1/1200 di ottava).',
    '<em>I battimenti.</em> Il La (440 Hz) e il «La» dopo 12 quinte (circa 446 Hz) suonati insieme pulsano circa 6 volte al secondo: è il comma che si sente.',
  ],
  refs: ['D. J. Benson, <i>Music: A Mathematical Offering</i>, Cambridge University Press, 2007, capp. 5–6.', 'J. M. Barbour, <i>Tuning and Temperament: A Historical Survey</i>, Michigan State College Press, 1951.'],
};

const STEPS = [12, 41, 53];
const SILENT = 'Se non senti niente su iPhone, togli il silenzioso.';

export class FifthsLab extends Lab {
  constructor() {
    super({ id: 'dodici', title: 'Perché dodici tasti?', formula: '(3/2)<sup>12</sup> ≈ 2<sup>7</sup>', sheet: SHEET, parent: '#/idee' });
    this.root.classList.add('wrap-rows');
    this.view = this.panel('panel--section', 'La spirale delle quinte: un giro è un’ottava');
    this.row('Quinte', [['▶ Impila', () => this.climb()], ...STEPS.map((n) => [`${n}`, () => this.set(n)])]);
    this.row('Ascolta', [
      ['Il La', () => this.sound([0])],
      ['L’ultima nota', () => this.sound([this.n])],
      ['Insieme', () => this.sound([0, this.n], 2.4)],
    ]);
    this.control = this.slider('<i>n</i>', { min: 0, max: 53, step: 1, value: 0, label: 'Numero di quinte' }, (n) => this.set(n));
    this.readout = this.readoutBox();
    this.set(0);
  }

  set(n) {
    this.climbing = false;
    this.n = n;
    this.control.input.value = n;
    this.control.output.textContent = n;
    const cents = gap(n);
    this.readout.textContent = n === 0 ? `Si parte dal La. Premi «Impila». ${SILENT}` : `${n} ${n === 1 ? 'quinta' : 'quinte'}${n <= 12 ? `: si arriva a ${noteName(n)}` : ''}. Distanza dal La di partenza: ${it(Math.abs(cents), 1)} cent ${cents >= 0 ? 'sopra' : 'sotto'}.`;
    this.dirty = true;
  }

  climb() {
    this.set(0);
    this.climbing = true;
    this.clock = 0;
    this.playing = true;
    this.sound([0], 0.35);
  }

  tick(dt) {
    if (this.climbing) {
      this.clock += dt;
      if (this.clock >= 0.45) {
        this.clock = 0;
        const next = this.n + 1;
        this.set(next);
        this.sound([next], 0.35);
        this.climbing = next < 12;
      }
    }
    if (this.dirty) this.draw();
  }

  /* l'audio si può creare solo dopo un tocco */
  sound(steps, seconds = 0.9) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    this.audio ??= new Audio();
    const context = this.audio;
    context.resume();
    const now = context.currentTime;
    for (const k of steps) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency(k);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.setValueAtTime(0.14, now + seconds * 0.8);
      gain.gain.linearRampToValueAtTime(0, now + seconds);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + seconds);
    }
  }

  onHide() {
    this.climbing = false;
    this.audio?.close();
    this.audio = null;
  }

  onShow() {
    this.dirty = true;
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.view;
    const { width, height } = canvas;
    if (!width) return;
    const s = this.scale;
    const [cx, cy] = [width / 2, height / 2];
    const R = Math.min(width, height) * 0.42;
    const top = Math.max(this.n, 12);
    /* il raggio cresce con le quinte, per non sovrapporre i giri; l'angolo è la posizione nell'ottava */
    const at = (k) => {
      const a = 2 * Math.PI * k * FIFTH - Math.PI / 2;
      const r = R * (0.34 + 0.6 * (k / top));
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    g.clearRect(0, 0, width, height);
    /* i dodici tasti del temperamento equabile */
    g.strokeStyle = 'rgba(241,234,219,0.12)';
    g.lineWidth = s;
    for (let i = 0; i < 12; i++) {
      const a = (2 * Math.PI * i) / 12 - Math.PI / 2;
      g.beginPath();
      g.moveTo(cx + 0.24 * R * Math.cos(a), cy + 0.24 * R * Math.sin(a));
      g.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a));
      g.stroke();
    }
    g.strokeStyle = '#f0cf7a';
    g.lineWidth = 2 * s;
    g.beginPath();
    g.moveTo(cx, cy - 0.24 * R);
    g.lineTo(cx, cy - R * 1.04);
    g.stroke();
    g.strokeStyle = 'rgba(255,154,110,0.75)';
    g.lineWidth = (this.n > 24 ? 1 : 2) * s;
    g.beginPath();
    for (let i = 0; i <= this.n * 24; i++) g[i ? 'lineTo' : 'moveTo'](...at(i / 24));
    g.stroke();
    g.font = `${13 * s}px 'EB Garamond', serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let k = 0; k <= this.n; k++) {
      const [x, y] = at(k);
      g.fillStyle = k === 0 || k === this.n ? '#f1eadb' : '#ff9a6e';
      g.beginPath();
      g.arc(x, y, (k === this.n ? 7 : this.n > 24 ? 2.5 : 4.5) * s, 0, 2 * Math.PI);
      g.fill();
      if (this.n <= 12) {
        const d = Math.hypot(x - cx, y - cy);
        g.fillStyle = '#f1eadb';
        g.fillText(noteName(k), x + ((x - cx) / d) * 20 * s, y + ((y - cy) / d) * 16 * s);
      }
    }
    if (this.n) {
      g.font = `italic ${18 * s}px 'EB Garamond', serif`;
      g.fillStyle = '#f0cf7a';
      g.fillText(`${gap(this.n) >= 0 ? '+' : '−'}${it(Math.abs(gap(this.n)), 1)} cent`, cx, cy);
    }
    g.textBaseline = 'alphabetic';
  }
}
