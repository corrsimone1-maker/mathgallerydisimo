/** Mappa del tempo di espulsione: ogni punto è un triangolo lasciato cadere. */
import { Lab, it } from '../dynamics/lab.js';
import { escaper } from './nbody.js';
import { T_MAX, X_MAX, Y_MAX, inRegion, freeFall, advance, ejectionTime, timeColor } from './ejection.js';
import { COLORS } from './orbit-lab.js';

const SHEET = {
  title: 'Quanto dura un trio?',
  challenge: 'Tre stelle uguali, ferme. Due stanno sempre negli stessi posti; la terza è il punto che tocchi. Il colore dice quanto tempo passa prima che una venga cacciata: chiaro subito, blu dopo molto. Cerca due punti vicinissimi con destini opposti.',
  idea: 'La mappa mescola zone lisce, dove cambiando poco il triangolo cambia poco il finale, e regioni sminuzzate, dove ogni ingrandimento scopre altri dettagli. È il caos dei tre corpi visto tutto insieme: isole prevedibili dentro un mare sensibile ai dati iniziali.',
  hood: [
    'Masse 1, <i>G</i> = 1, velocità nulle; corpi in (−½, 0), (½, 0) e (<i>x, y</i>) con (<i>x</i> + ½)<sup>2</sup> + <i>y</i><sup>2</sup> ≤ 1, <i>x, y</i> ≥ 0 (regione di Agekian–Anosova): a meno di simmetrie e riscalamenti ogni triangolo compare una volta.',
    '«Espulsione» qui vuol dire: un corpo si allontana, è oltre 8 volte l’ampiezza della coppia e ha energia positiva rispetto a essa. Il tempo riconosciuto è quindi un po’ successivo all’incontro che l’ha lanciato. Il nero è «non entro 40».',
    'Numerica: integratore logaritmico con composizione di Yoshida. Confrontando con un calcolo più fine, i tempi sotto 5 coincidono entro il 10% in circa 19 casi su 20; sopra 20 spesso no. Nel caos un tempo lungo non è calcolabile con precisione: si può credere che sia lungo, non a quanto valga.',
  ],
  refs: [
    'T. A. Agekian, Zh. P. Anosova, Astron. Zh. 44 (1967), 1261 (in russo).',
    'H. J. Lehto, S. Kotiranta, M. J. Valtonen, P. Heinämäki, S. Mikkola, A. D. Chernin, Mon. Not. R. Astron. Soc. 388 (2008), 965.',
    'M. J. Valtonen, H. Karttunen, The Three-Body Problem, Cambridge University Press, 2006.',
  ],
};

const W = 112;
const H = Math.round((W * Y_MAX) / X_MAX);
const RATE = 1.2; // unità di tempo al secondo

export class EjectionLab extends Lab {
  constructor() {
    super({ id: 'espulsione', title: 'Tempo di espulsione', formula: '(<i>x, y</i>) ↦ <i>t</i> della fuga', sheet: SHEET, parent: '#/celeste' });
    this.done = new Uint8Array(W * H);
    this.computed = 0;
    this.finished = false;
    this.workers = [];
    this.image = Object.assign(document.createElement('canvas'), { width: W, height: H });
    this.imageG = this.image.getContext('2d');
    this.orbit = this.panel('panel--orbit', 'Il moto del triangolo scelto');
    this.map = this.panel('panel--map', 'Mappa del tempo di espulsione: tocca per scegliere il terzo corpo');
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.launch(...this.start)],
    ]);
    this.bindMap();
    this.launch(0.2, 0.45);
  }

  onShow() {
    this.sync();
    if (this.finished) return;
    const parts = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    let running = parts;
    this.workers = Array.from({ length: parts }, (_, part) => {
      const worker = new Worker(new URL('./ejection-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        if (data.finished) {
          worker.terminate();
          if (--running === 0) this.finished = true;
        } else this.receive(data);
        this.drawMap();
      };
      worker.postMessage({ width: W, height: H, part, parts, done: this.done });
      return worker;
    });
  }

  onHide() {
    for (const worker of this.workers) worker.terminate();
    this.workers = [];
  }

  receive({ size, batch }) {
    const g = this.imageG;
    for (let k = 0; k < batch.length; k += 3) {
      const [i, j, t] = [batch[k], batch[k + 1], batch[k + 2]];
      if (!this.done[j * W + i]) this.computed++;
      this.done[j * W + i] = 1;
      if (t < 0) g.clearRect(i, H - j - size, size, size);
      else {
        g.fillStyle = `rgb(${timeColor(t)})`;
        g.fillRect(i, H - j - size, size, size);
      }
    }
  }

  launch(x, y) {
    this.start = [x, y];
    this.system = freeFall(x, y);
    this.ends = ejectionTime(x, y);
    this.trails = [[], [], []];
    this.steps = 0;
    this.target = 0;
    this.gone = -1;
    this.record();
    this.describe();
    this.draw();
  }

  describe() {
    const [x, y] = this.start;
    const when = Number.isFinite(this.ends) ? `Fuga riconosciuta a <span class="math"><i>t</i> = ${it(this.ends, 1)}</span>.` : `Nessuna fuga entro <span class="math">${T_MAX}</span>.`;
    this.readout.innerHTML = `Terzo corpo in <span class="math">(${it(x, 3)}; ${it(y, 3)})</span>. ${when}`;
  }

  sync() { this.pause.textContent = this.playing ? 'Pausa' : 'Avvia'; }

  record() {
    const { x } = this.system;
    this.trails.forEach((trail, i) => {
      const [a, b] = [x[2 * i], x[2 * i + 1]];
      const last = trail.length - 2;
      if (last >= 0 && Math.hypot(a - trail[last], b - trail[last + 1]) < 0.01) return;
      trail.push(a, b);
      if (trail.length > 1600) trail.splice(0, 2);
    });
  }

  tick(dt) {
    if (this.playing) {
      const s = this.system;
      this.target = Math.max(this.target, s.t) + dt * RATE;
      let budget = 20000;
      while (s.t < this.target && budget-- > 0) {
        advance(s);
        this.record();
        /* stesso controllo, con la stessa cadenza, usato per la mappa */
        if (++this.steps % 20 === 0 && this.gone < 0) this.gone = escaper(s);
      }
      this.target = Math.min(this.target, s.t);
      /* poco dopo la fuga (o allo scadere del tempo) il film ricomincia, prima di uscire di scena */
      if (s.t > (Number.isFinite(this.ends) ? this.ends + 2.5 : T_MAX)) this.launch(...this.start);
    }
    this.drawOrbit();
  }

  draw() {
    this.drawOrbit();
    this.drawMap();
  }

  drawOrbit() {
    const { g, canvas } = this.orbit;
    if (!this.open || !canvas.width || !this.scale) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const k = Math.min(w, h) / 2.4;
    const X = (a) => w / 2 + k * a;
    const Y = (b) => h / 2 - k * b;
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.2 * s;
    this.trails.forEach((trail, n) => {
      g.strokeStyle = `rgba(${COLORS[n]},0.45)`;
      g.beginPath();
      for (let i = 0; i < trail.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(trail[i]), Y(trail[i + 1]));
      g.stroke();
    });
    const { x, t } = this.system;
    for (let i = 0; i < 3; i++) {
      g.fillStyle = `rgb(${COLORS[i]})`;
      g.beginPath();
      g.arc(X(x[2 * i]), Y(x[2 * i + 1]), 5.5 * s, 0, 2 * Math.PI);
      g.fill();
    }
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${13 * s}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(`t = ${it(t, 1)}`, 2 * s, 2 * s);
  }

  /** Il rettangolo [0, ½] × [0, √3/2] dentro il riquadro della mappa. */
  frameMap() {
    const { width: w, height: h } = this.map.canvas;
    const margin = 16 * this.scale;
    const k = Math.max(1, Math.min((w - 2 * margin) / X_MAX, (h - 2 * margin) / Y_MAX));
    return { k, x: (w - k * X_MAX) / 2, y: (h - k * Y_MAX) / 2 };
  }

  drawMap() {
    const { g, canvas } = this.map;
    if (!this.open || !canvas.width || !this.scale) return;
    const s = this.scale;
    const { k, x, y } = this.frameMap();
    const [width, height] = [k * X_MAX, k * Y_MAX];
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.image, x, y, width, height);
    g.strokeStyle = 'rgba(196,165,107,0.6)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + height);
    g.lineTo(x + width, y + height);
    g.arc(x - 0.5 * k, y + height, k, 0, -Math.PI / 3, true);
    g.stroke();
    g.strokeStyle = '#fff';
    g.lineWidth = 1.6 * s;
    g.beginPath();
    g.arc(x + k * this.start[0], y + height - k * this.start[1], 6 * s, 0, 2 * Math.PI);
    g.stroke();
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${12 * s}px STIX Two Text, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('0', x, y + height + 9 * s);
    g.fillText('x = ½', x + width, y + height + 9 * s);
    g.fillText('y', x - 9 * s, y + 6 * s);
    if (!this.finished) {
      g.textAlign = 'right';
      g.fillText(`calcolo ${Math.floor((100 * this.computed) / (W * H))}%`, canvas.width - 6 * s, 10 * s);
    }
  }

  bindMap() {
    const pick = (e) => {
      const rect = this.map.canvas.getBoundingClientRect();
      const { k, x, y } = this.frameMap();
      const u = ((e.clientX - rect.left) * this.scale - x) / k;
      const v = (y + k * Y_MAX - (e.clientY - rect.top) * this.scale) / k;
      if (inRegion(u, v) && Math.hypot(u - 0.5, v) > 0.01) this.launch(u, v);
    };
    this.map.box.addEventListener('pointerdown', pick);
  }
}
