/**
 * La vista comune delle opere con tre corpi nel piano: integra, disegna le scie, inquadra da sola.
 */
import { Lab, it } from '../dynamics/lab.js';
import { step, escaper } from './nbody.js';

export const COLORS = ['255,221,140', '140,190,230', '232,150,128'];
const TRAIL = 1400; // punti di scia per corpo

export class OrbitLab extends Lab {
  constructor({ id, title, formula, sheet, label }) {
    super({ id, title, formula, sheet, parent: '#/celeste' });
    this.view = this.panel('panel--orbit', label);
    this.readout = this.readoutBox();
    this.half = 0;
  }

  /** Comandi comuni; va chiamato quando la sottoclasse vuole la riga. */
  controls() {
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
  }

  /** `scene`: { system, h, rate (tempo al secondo), half (semiampiezza minima inquadrata) } */
  load(scene) {
    this.scene = scene;
    this.system = scene.system();
    this.trails = [[], [], []];
    this.half = scene.half;
    this.gone = -1;
    this.target = 0;
    this.record();
    this.describe();
    this.draw();
  }

  restart() { this.load(this.scene); }

  onShow() {
    if (!this.system) this.begin();
    this.sync();
  }

  sync() {
    if (this.pause) this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
  }

  record() {
    const { x } = this.system;
    const gap = this.scene.half / 220;
    this.trails.forEach((trail, i) => {
      const [a, b] = [x[2 * i], x[2 * i + 1]];
      const last = trail.length - 2;
      if (last >= 0 && Math.hypot(a - trail[last], b - trail[last + 1]) < gap) return;
      trail.push(a, b);
      if (trail.length > 2 * TRAIL) trail.splice(0, 2);
    });
  }

  tick(dt) {
    if (this.playing) {
      const s = this.system;
      this.target = Math.max(this.target, s.t) + dt * this.scene.rate;
      let budget = 30000; // un incontro strettissimo rallenta l'animazione invece di bloccarla
      while (s.t < this.target && budget-- > 0) {
        step(s, this.scene.h);
        this.record();
      }
      this.target = Math.min(this.target, s.t);
      if (this.gone < 0) this.gone = escaper(s);
      this.describe();
    }
    this.frameCamera();
    this.draw();
  }

  frameCamera() {
    const { x } = this.system;
    let need = this.scene.half;
    for (let i = 0; i < 3; i++) {
      if (i === this.gone) continue;
      need = Math.max(need, 1.12 * Math.abs(x[2 * i]), 1.12 * Math.abs(x[2 * i + 1]));
    }
    need = Math.min(need, (this.scene.limit || 3) * this.scene.half);
    this.half += (need - this.half) * 0.04;
  }

  draw() {
    const { g, canvas } = this.view;
    if (!this.open || !canvas.width || !this.system) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const [hx, hy] = [this.half, this.half * (this.scene.aspect || 1)];
    const k = Math.min(w / (2 * hx), h / (2 * hy));
    const X = (a) => w / 2 + k * a;
    const Y = (b) => h / 2 - k * b;
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    this.drawBackground?.(g, X, Y);
    g.lineWidth = 1.3 * s;
    this.trails.forEach((trail, n) => {
      const chunk = 2 * Math.ceil(trail.length / 40 + 1);
      for (let from = 0; from < trail.length - 2; from += chunk) {
        g.strokeStyle = `rgba(${COLORS[n]},${0.08 + (0.62 * (from + chunk)) / trail.length})`;
        g.beginPath();
        g.moveTo(X(trail[from]), Y(trail[from + 1]));
        for (let i = from + 2; i <= Math.min(from + chunk, trail.length - 2); i += 2) g.lineTo(X(trail[i]), Y(trail[i + 1]));
        g.stroke();
      }
    });
    const { x, m } = this.system;
    const heavy = Math.max(...m);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = `rgb(${COLORS[i]})`;
      g.beginPath();
      const radius = (3.5 + 4.5 * Math.cbrt(m[i] / heavy)) * s;
      g.arc(X(x[2 * i]), Y(x[2 * i + 1]), radius, 0, 2 * Math.PI);
      g.fill();
      if (this.scene.names) {
        g.font = `${13 * s}px STIX Two Text, serif`;
        g.textAlign = 'left';
        g.textBaseline = 'bottom';
        g.fillText(this.scene.names[i], X(x[2 * i]) + radius, Y(x[2 * i + 1]) - radius * 0.5);
      }
    }
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${13 * s}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(this.clock(), 2 * s, 2 * s);
  }

  clock() { return `t = ${it(this.system.t, 1)}`; }
}
