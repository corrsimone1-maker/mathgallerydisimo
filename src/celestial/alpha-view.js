/** α Centauri: la coppia stretta, Proxima lontanissima, e un cursore per avvicinarla. */
import { Lab, it } from '../dynamics/lab.js';
import { step, escaper } from './nbody.js';
import { ALPHA, REAL_RATIO, INNER_PERIOD, outerPeriod, threshold, alphaSystem, stepFor } from './alpha.js';
import { COLORS } from './orbit-lab.js';

const SHEET = {
  title: 'Trisolaris non abita qui',
  challenge: 'La fantascienza del «Problema dei tre corpi» guarda ad α Centauri: tre soli in un caos senza legge. Il sistema vero è così? In basso c’è la coppia A–B, in alto Proxima. Avvicinala finché il sistema si rompe.',
  idea: 'Il sistema vero è «gerarchico»: due stelle strette e una terza centinaia di volte più lontana. Da laggiù A e B sembrano quasi un corpo solo, e i due moti si disturbano pochissimo. Il caos arriva solo se Proxima passa a poche volte la distanza della coppia.',
  hood: [
    'Dati: <i>m</i> ≈ 1,1 e 0,9 masse solari, <i>a</i><sub>in</sub> ≈ 23,4 UA, <i>e</i> ≈ 0,52, periodo 80 anni; Proxima ≈ 0,12, <i>a</i><sub>out</sub> ≈ 8700 UA, <i>e</i> ≈ 0,5, periodo circa 550 000 anni. Il modello è semplificato: masse puntiformi e orbite nello stesso piano.',
    'Criterio di Mardling e Aarseth: stabile se <i>r</i><sub>p,out</sub>/<i>a</i><sub>in</sub> &gt; 2,8 [(1 + <i>q</i>)(1 + <i>e</i><sub>out</sub>)/√(1 − <i>e</i><sub>out</sub>)]<sup>2/5</sup> (1 − 0,3 <i>i</i>/180°), con <i>q</i> = <i>m</i><sub>3</sub>/(<i>m</i><sub>1</sub> + <i>m</i><sub>2</sub>). Qui, con <i>i</i> = 0, vuol dire <i>a</i><sub>out</sub>/<i>a</i><sub>in</sub> ≳ 7,7. È un criterio empirico, non un teorema: nelle nostre prove a 6 Proxima se ne va dopo decine di giri, a 7 resta per 200.',
    'Nella realtà, a 8700 UA il termine di quadrupolo di A e B vale pochi milionesimi dell’attrazione principale, mentre la marea della Galassia vale qualche centomillesimo (stime d’ordine di grandezza nostre, con densità locale 0,1 masse solari per parsec cubo). Sui miliardi di anni contano quindi la marea e le stelle di passaggio.',
  ],
  refs: [
    'P. Kervella, F. Thévenin, C. Lovis, Astron. Astrophys. 598 (2017), L7.',
    'R. A. Mardling, S. J. Aarseth, Mon. Not. R. Astron. Soc. 321 (2001), 398.',
    'F. Feng, H. R. A. Jones, Mon. Not. R. Astron. Soc. 473 (2018), 3185.',
  ],
};

const LOW = 4;
const ratioOf = (u) => LOW * (REAL_RATIO / LOW) ** u;
const uOf = (ratio) => Math.log(ratio / LOW) / Math.log(REAL_RATIO / LOW);
const SECONDS = 10; // durata a schermo di un giro di Proxima
const INNER_HALF = 1.15 * ALPHA.a * (1 + ALPHA.e);
const spaced = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export class AlphaLab extends Lab {
  constructor() {
    super({ id: 'alfa', title: 'α Centauri', formula: '<i>a</i><sub>out</sub> ≫ <i>a</i><sub>in</sub>', sheet: SHEET, parent: '#/celeste' });
    this.ratio = REAL_RATIO;
    this.fast = false;
    this.outer = this.panel('panel--orbit panel--wide', 'Proxima attorno alla coppia A e B');
    this.inner = this.panel('panel--section panel--orbit', 'Ingrandimento della coppia A e B');
    this.readout = this.readoutBox();
    const { input, output } = this.slider('<i>a</i><sub>out</sub>/<i>a</i><sub>in</sub>', { min: 0, max: 1, step: 0.002, value: 1, label: 'Distanza di Proxima in unità della coppia' }, (u) => this.setRatio(ratioOf(u)));
    Object.assign(this, { input, output });
    this.presets = this.row('Distanza', [
      ['Vera', () => this.setRatio(REAL_RATIO, true)],
      ['A 9', () => this.setRatio(9, true)],
      ['A 4', () => this.setRatio(4, true)],
    ]);
    [this.pause, , this.speed] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.launch()],
      ['Veloce ×10', () => { this.fast = !this.fast; this.sync(); }],
    ]);
  }

  onShow() {
    if (!this.system) this.launch();
    this.sync();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.speed.setAttribute('aria-pressed', String(this.fast));
    this.output.textContent = it(this.ratio, this.ratio < 20 ? 1 : 0);
    [REAL_RATIO, 9, 4].forEach((r, i) => this.presets[i].setAttribute('aria-pressed', String(Math.abs(r - this.ratio) < 1e-6)));
  }

  setRatio(ratio, moveSlider = false) {
    this.ratio = ratio;
    if (moveSlider) this.input.value = uOf(ratio);
    this.launch();
    this.sync();
  }

  launch() {
    this.system = alphaSystem(this.ratio);
    this.h = stepFor(this.system);
    this.period = outerPeriod(this.ratio);
    this.trail = [];
    this.pair = [[], []];
    this.gone = -1;
    this.goneAt = 0;
    this.target = 0;
    this.record();
    this.describe();
    this.draw();
  }

  /** Posizioni rispetto al baricentro della coppia: [A, B, Proxima]. */
  relative() {
    const { x, m } = this.system;
    const M = m[0] + m[1];
    const cx = (m[0] * x[0] + m[1] * x[2]) / M;
    const cy = (m[0] * x[1] + m[1] * x[3]) / M;
    return [0, 1, 2].map((i) => [x[2 * i] - cx, x[2 * i + 1] - cy]);
  }

  record() {
    const [A, B, C] = this.relative();
    const push = (trail, [x, y], gap, cap) => {
      const last = trail.length - 2;
      if (last >= 0 && Math.hypot(x - trail[last], y - trail[last + 1]) < gap) return;
      trail.push(x, y);
      if (trail.length > cap) trail.splice(0, 2);
    };
    push(this.pair[0], A, ALPHA.a / 25, 500);
    push(this.pair[1], B, ALPHA.a / 25, 500);
    push(this.trail, C, (this.ratio * ALPHA.a) / 150, 2400);
  }

  tick(dt) {
    if (this.playing) {
      const s = this.system;
      this.target += (dt * this.period * (this.fast ? 10 : 1)) / SECONDS;
      let budget = 30000;
      while (s.t < this.target && budget-- > 0) {
        step(s, this.h);
        this.record();
      }
      this.target = Math.min(this.target, s.t);
      if (this.gone < 0) {
        this.gone = escaper(s);
        if (this.gone >= 0) this.goneAt = s.t / this.period;
      }
      this.describe();
    }
    this.draw();
  }

  describe() {
    const limit = threshold();
    if (this.gone >= 0) {
      const who = ['La stella A', 'La stella B', 'Proxima'][this.gone];
      this.readout.innerHTML = `${who} è stata espulsa dopo <span class="math">${it(this.goneAt, 1)}</span> giri.`;
      return;
    }
    const verdict = this.ratio > limit ? 'stabile' : 'instabile';
    this.readout.innerHTML = `Mardling–Aarseth: <span class="math">${verdict}</span> (soglia ≈ ${it(limit, 1)}). Sono passati <span class="math">${spaced(this.system.t)}</span> anni.`;
  }

  draw() {
    if (!this.open || !this.system || !this.scale || !this.outer.canvas.width) return;
    const [A, B, C] = this.relative();
    const s = this.scale;
    const half = 1.1 * this.ratio * ALPHA.a * (1 + ALPHA.eOut);
    const stars = [A, B, C];

    const frame = ({ g, canvas }, extent) => {
      const { width: w, height: h } = canvas;
      const k = Math.min(w, h) / (2 * extent);
      g.clearRect(0, 0, w, h);
      const X = (a) => w / 2 + k * a;
      const Y = (b) => h / 2 - k * b;
      const line = (trail, color) => {
        g.strokeStyle = color;
        g.lineWidth = 1.2 * s;
        g.beginPath();
        for (let i = 0; i < trail.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(trail[i]), Y(trail[i + 1]));
        g.stroke();
      };
      const dot = (i, r, name) => {
        const [px, py] = [X(stars[i][0]), Y(stars[i][1])];
        g.fillStyle = `rgb(${COLORS[i]})`;
        g.beginPath();
        g.arc(px, py, r * s, 0, 2 * Math.PI);
        g.fill();
        g.font = `${12 * s}px STIX Two Text, serif`;
        const flip = px > w - 60 * s; // vicino al bordo destro il nome va a sinistra
        g.textAlign = flip ? 'right' : 'left';
        g.textBaseline = 'bottom';
        g.fillText(name, px + (flip ? -r : r) * s, py - 2 * s);
      };
      return { g, w, h, line, dot };
    };

    const out = frame(this.outer, half);
    out.line(this.trail, `rgba(${COLORS[2]},0.55)`);
    out.g.fillStyle = '#ffdd8c';
    out.g.beginPath();
    out.g.arc(out.w / 2, out.h / 2, 4 * s, 0, 2 * Math.PI);
    out.g.fill();
    out.g.font = `${12 * s}px STIX Two Text, serif`;
    out.g.textAlign = 'center';
    out.g.textBaseline = 'top';
    out.g.fillText('A + B', out.w / 2, out.h / 2 + 7 * s);
    out.dot(2, 5, 'Proxima');

    const zoom = frame(this.inner, INNER_HALF);
    zoom.line(this.pair[0], `rgba(${COLORS[0]},0.4)`);
    zoom.line(this.pair[1], `rgba(${COLORS[1]},0.4)`);
    /* giri della coppia per secondo di animazione: oltre un paio, i due punti non dicono nulla */
    const turns = (this.period * (this.fast ? 10 : 1)) / SECONDS / INNER_PERIOD;
    if (turns < 3 || !this.playing) {
      zoom.dot(0, 7, 'A');
      zoom.dot(1, 6, 'B');
    }
    zoom.g.fillStyle = 'rgba(160,164,184,0.95)';
    zoom.g.font = `${12 * s}px STIX Two Text, serif`;
    zoom.g.textAlign = 'left';
    zoom.g.textBaseline = 'top';
    zoom.g.fillText(`A e B, ingranditi ${spaced(half / INNER_HALF)} volte`, 8 * s, 8 * s);
    if (turns >= 3 && this.playing) zoom.g.fillText(`${spaced(turns)} giri al secondo`, 8 * s, 24 * s);
  }
}
