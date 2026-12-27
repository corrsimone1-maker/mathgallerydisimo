/** Effetto Doppler e cono di Mach: fronti d'onda circolari emessi da una sorgente che corre. */
import { Lab, it } from '../dynamics/lab.js';
import { emissionTimes, pitch, machAngle } from './doppler.js';

const SHEET = {
  title: 'La sirena e il boom',
  challenge: 'La sorgente emette un’onda circolare a intervalli regolari. Falla andare più veloce: cosa succede davanti e dietro? E quando supera la velocità del suono? Trascina la sorgente col dito, o sposta il microfono.',
  idea: 'Ogni cerchio resta centrato dove l’onda è stata emessa, mentre la sorgente va avanti. Davanti i fronti si stringono (suono più acuto), dietro si allargano (più grave). Oltre la velocità dell’onda la sorgente scappa dai propri fronti, che si accumulano su un cono.',
  hood: [
    '<em>Doppler.</em> Per un ascoltatore fermo, <i>f</i>′ = <i>f</i> / |1 − <i>v</i>·<i>n</i>/<i>c</i>|, dove <i>n</i> è il versore dalla sorgente all’ascoltatore <em>al momento dell’emissione</em>. Sulla linea del moto: <i>f</i>/(1 − <i>M</i>) davanti e <i>f</i>/(1 + <i>M</i>) dietro, con <i>M</i> = <i>v</i>/<i>c</i>.',
    '<em>Tempo ritardato.</em> Ciò che si sente all’istante <i>t</i> è partito a un istante τ con |<i>x</i><sub>oss</sub> − <i>x</i><sub>s</sub>(τ)| = <i>c</i>(<i>t</i> − τ). Per <i>M</i> &lt; 1 la soluzione è unica; per <i>M</i> &gt; 1 non ce n’è nessuna fuori dal cono e ce ne sono due dentro.',
    '<em>Mach.</em> L’inviluppo dei cerchi è un cono di semiapertura μ con sin μ = 1/<i>M</i> = <i>c</i>/<i>v</i>. Il «boom» è il passaggio di questo fronte, non un colpo isolato all’atto di superare il muro del suono.',
    '<em>La nota.</em> «Ascolta» suona 330 Hz moltiplicati per il rapporto misurato al microfono (limitato a 80–3000 Hz).',
  ],
  refs: [
    'C. Doppler, Abh. Königl. Böhm. Ges. Wiss. 2 (1842), 465.',
    'E. Mach, P. Salcher, Sitzungsber. Akad. Wiss. Wien 95 (1887), 764.',
    'G. B. Whitham, Linear and Nonlinear Waves (Wiley, 1974).',
  ],
};

const C = 2; // unità al secondo
const PERIOD = 0.3;
const WIDTH = 10; // unità visibili in orizzontale
const TONE = 330;

export class DopplerLab extends Lab {
  constructor() {
    super({ id: 'doppler', title: 'Doppler e cono di Mach', formula: 'sin μ = <i>c</i>/<i>v</i>', sheet: SHEET, parent: '#/fluidi' });
    this.sea = this.panel('panel--section panel--plot', 'Onde emesse da una sorgente in moto: trascina la sorgente o il microfono');
    this.speed = this.slider('<i>v</i>/<i>c</i>', { min: 0, max: 2.5, step: 0.05, value: 0.6, label: 'Numero di Mach' }, () => this.restart());
    this.presets = this.row('Casi notevoli', [['Ferma', 0], ['Subsonica', 0.6], ['Muro del suono', 1], ['Mach 2', 2]].map(([label, M]) => [label, () => {
      this.speed.input.value = M;
      this.restart();
    }]));
    this.readout = this.readoutBox();
    [this.pause, , this.sound] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); if (!this.playing) this.tune([]); }],
      ['Ricomincia', () => this.restart()],
      ['Ascolta', () => this.toggleSound()],
    ]);
    this.mic = [WIDTH * 0.25, 1.4];
    this.bindDrag();
    this.restart();
  }

  onShow() { this.sync(); }

  onHide() { this.silence(); }

  restart() {
    this.M = +this.speed.input.value;
    this.speed.output.textContent = it(this.M);
    this.t = 0;
    this.last = -PERIOD;
    this.crests = [];
    this.v = [this.M * C, 0];
    /* una sorgente ferma sta al centro, quelle in moto entrano da sinistra */
    this.p0 = [this.M ? -WIDTH / 2 : 0, 0];
    this.since = 0;
    this.source = [...this.p0];
    /* si parte con i fronti già in volo */
    for (let t = 0; t < 1.6; t += 1 / 60) this.advance(1 / 60);
    this.sync();
    this.draw();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(this.M === [0, 0.6, 1, 2][i])));
    this.sound.setAttribute('aria-pressed', String(Boolean(this.audio)));
    this.describe();
  }

  /** Che cosa arriva adesso al microfono. */
  heard() {
    if (this.held === 'source') return null;
    return emissionTimes(this.mic, this.p0, this.v, C, this.t, this.since).map((tau) => pitch(this.mic, this.p0, this.v, C, tau));
  }

  describe() {
    const tones = this.heard();
    const cone = machAngle(this.M);
    const angle = cone ? ` Cono: <span class="math">μ = ${Math.round((cone * 180) / Math.PI)}°</span>.` : '';
    const ratio = (v) => (v > 20 ? '&gt; 20' : it(v));
    let message;
    if (!tones) message = 'Stai guidando tu la sorgente.';
    else if (!tones.length) message = 'Al microfono: silenzio, il fronte non è ancora arrivato.';
    else message = `Al microfono: <span class="math"><i>f</i>′/<i>f</i> = ${tones.map(ratio).join(' e ')}</span>.`;
    this.readout.innerHTML = message + angle;
  }

  /* ───────────── suono ───────────── */

  toggleSound() {
    if (this.audio) this.silence();
    else {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const context = new Audio();
      this.audio = {
        context,
        voices: [0, 1].map(() => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          gain.gain.value = 0;
          oscillator.connect(gain).connect(context.destination);
          oscillator.start();
          return { oscillator, gain };
        }),
      };
      context.resume();
    }
    this.sync();
  }

  tune(tones) {
    if (!this.audio) return;
    const { context, voices } = this.audio;
    voices.forEach(({ oscillator, gain }, i) => {
      const ratio = tones[i];
      if (ratio) oscillator.frequency.setTargetAtTime(Math.min(3000, Math.max(80, TONE * ratio)), context.currentTime, 0.02);
      gain.gain.setTargetAtTime(ratio ? 0.07 : 0, context.currentTime, 0.03);
    });
  }

  silence() {
    this.audio?.context.close();
    this.audio = null;
    this.sound?.setAttribute('aria-pressed', 'false');
  }

  /* ───────────── moto ───────────── */

  advance(dt) {
    this.t += dt;
    if (this.held !== 'source') {
      this.source = [this.p0[0] + this.v[0] * this.t, this.p0[1] + this.v[1] * this.t];
      /* uscita dal bordo: nuovo passaggio */
      if (this.source[0] > WIDTH / 2 + 6) {
        this.p0 = [-WIDTH / 2 - this.v[0] * this.t, this.p0[1]];
        this.since = this.t;
        this.source = [-WIDTH / 2, this.p0[1]];
        this.crests = [];
      }
    }
    while (this.t - this.last >= PERIOD) {
      this.last += PERIOD;
      /* la posizione all'istante di emissione, fra il fotogramma precedente e questo */
      const back = this.held === 'source' ? 0 : this.t - this.last;
      this.crests.push({ x: this.source[0] - this.v[0] * back, y: this.source[1] - this.v[1] * back, t: this.last });
    }
    this.crests = this.crests.filter((c) => (this.t - c.t) * C < WIDTH * 1.6);
  }

  view() {
    const { width: w, height: h } = this.sea.canvas;
    const k = w / WIDTH;
    return { k, X: (x) => w / 2 + x * k, Y: (y) => h / 2 - y * k };
  }

  bindDrag() {
    const box = this.sea.box;
    let pointer = null;
    let previous = null;
    const at = (e) => {
      const rect = this.sea.canvas.getBoundingClientRect();
      const { k } = this.view();
      return [((e.clientX - rect.left) * this.scale - this.sea.canvas.width / 2) / k, (this.sea.canvas.height / 2 - (e.clientY - rect.top) * this.scale) / k];
    };
    box.addEventListener('pointerdown', (e) => {
      const p = at(e);
      const near = (q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      pointer = e.pointerId;
      box.setPointerCapture(e.pointerId);
      this.held = near(this.mic) < near(this.source) ? 'mic' : 'source';
      previous = { p, time: performance.now() };
      this[this.held] = p;
      this.v = this.held === 'source' ? [0, 0] : this.v;
      this.draw();
    });
    box.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointer) return;
      const p = at(e);
      const time = performance.now();
      if (this.held === 'source') {
        const dt = Math.max(0.008, (time - previous.time) / 1000);
        this.v = [0.6 * this.v[0] + (0.4 * (p[0] - previous.p[0])) / dt, 0.6 * this.v[1] + (0.4 * (p[1] - previous.p[1])) / dt];
      }
      this[this.held] = p;
      previous = { p, time };
      this.draw();
    });
    const release = () => {
      if (this.held === 'source') {
        /* riparte da dove l'hai lasciata, alla velocità del cursore */
        this.v = [this.M * C, 0];
        this.p0 = [this.source[0] - this.v[0] * this.t, this.source[1]];
        this.since = this.t;
      }
      this.held = null;
      pointer = null;
    };
    for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, release);
  }

  draw() {
    const { g, canvas } = this.sea;
    if (!this.open || !canvas.width || !this.source) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const { k, X, Y } = this.view();
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.3 * s;
    for (const c of this.crests) {
      const r = (this.t - c.t) * C;
      g.strokeStyle = `rgba(170,184,225,${Math.max(0.08, 0.75 - r / (WIDTH * 1.2))})`;
      g.beginPath();
      g.arc(X(c.x), Y(c.y), r * k, 0, 2 * Math.PI);
      g.stroke();
    }
    const cone = machAngle(this.M);
    if (cone && this.held !== 'source') {
      const length = Math.min((this.t - this.since) * this.M * C, WIDTH * 2);
      g.strokeStyle = 'rgba(255,221,140,0.85)';
      g.beginPath();
      for (const side of [1, -1]) {
        g.moveTo(X(this.source[0]), Y(this.source[1]));
        g.lineTo(X(this.source[0] - length * Math.cos(cone) ** 2), Y(this.source[1] + side * length * Math.cos(cone) * Math.sin(cone)));
      }
      g.stroke();
    }
    const dot = (p, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(X(p[0]), Y(p[1]), r * s, 0, 2 * Math.PI);
      g.fill();
    };
    dot(this.source, 7, '#ffdd8c');
    dot(this.mic, 6, '#e89680');
    g.font = `${12 * s}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(232,150,128,0.95)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('microfono', X(this.mic[0]), Y(this.mic[1]) - 15 * s);
  }

  tick(dt) {
    if (!this.playing) return;
    this.advance(dt);
    this.draw();
    this.describe();
    this.tune(this.heard() || []);
  }
}
