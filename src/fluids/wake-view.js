/** Scia di von Kármán: fumo o vorticità. Sul telefono in verticale la corrente scende. */
import { Lab, it } from '../dynamics/lab.js';
import { createFlow, setReynolds, step, vorticity, createProbe } from './lbm.js';

const SHEET = {
  title: 'La strada di vortici',
  challenge: 'Un fluido scorre contro un cilindro, simmetrico. La scia resterà simmetrica? Parti da Re = 20, poi alza il numero di Reynolds e guarda cosa succede. Trascina il dito per soffiare fumo dove vuoi.',
  idea: 'Il numero di Reynolds misura quanto l’inerzia batte la viscosità. Sotto circa 47 dietro il cilindro restano due vortici fermi e simmetrici. Sopra, lo stato simmetrico esiste ancora ma è instabile: la scia comincia a oscillare e stacca vortici alternati. È una biforcazione di Hopf.',
  hood: [
    '<em>Le equazioni.</em> Navier–Stokes incomprimibile: ∂<sub><i>t</i></sub><i>u</i> + (<i>u</i>·∇)<i>u</i> = −∇<i>p</i> + Re<sup>−1</sup>Δ<i>u</i>, ∇·<i>u</i> = 0, con Re = <i>UD</i>/ν.',
    '<em>Come si calcola.</em> Metodo di Boltzmann su reticolo D2Q9 con collisione BGK, 360×144 nodi, cilindro di diametro 18 con rimbalzo a metà passo. Riproduce Navier–Stokes nel limite di piccolo numero di Mach (qui la velocità in ingresso è 0,1, il suono 1/√3).',
    '<em>Strouhal.</em> St = <i>fD</i>/<i>U</i> misura la frequenza di distacco. Il valore mostrato è ricavato dalla velocità trasversale tre diametri dietro il cilindro. Per il cilindro isolato a Re = 100 le misure danno circa 0,165; qui esce circa 0,18, probabilmente perché il dominio è finito.',
    '<em>Limiti.</em> La simulazione è bidimensionale. Da Re ≈ 190 la scia vera diventa tridimensionale (Barkley e Henderson), quindi sopra quel valore quello che si vede non è la turbolenza reale.',
  ],
  refs: [
    'T. von Kármán, Nachr. Ges. Wiss. Göttingen (1911), 509.',
    'M. Provansal, C. Mathis, L. Boyer, J. Fluid Mech. 182 (1987), 1.',
    'C. H. K. Williamson, Annu. Rev. Fluid Mech. 28 (1996), 477.',
    'D. Barkley, R. D. Henderson, J. Fluid Mech. 322 (1996), 215.',
    'S. Chen, G. D. Doolen, Annu. Rev. Fluid Mech. 30 (1998), 329.',
  ],
};

const MAX_SMOKE = 9000;
/* altezze (in diametri, rispetto all'asse) da cui escono i fili di fumo */
const SOURCES = [-2.4, -1.6, -1, -0.62, -0.38, -0.16, 0.16, 0.38, 0.62, 1, 1.6, 2.4];

export class WakeLab extends Lab {
  constructor() {
    super({ id: 'scia', title: 'Scia di von Kármán', formula: 'Re = <i>UD</i>/ν', sheet: SHEET, parent: '#/fluidi' });
    this.stageBox = this.panel('panel--section panel--plot', 'Corrente attorno a un cilindro: trascina per aggiungere fumo');
    this.view = 'smoke';
    this.reynolds = this.slider('Re', { min: 20, max: 250, step: 5, value: 120, label: 'Numero di Reynolds' }, () => this.change());
    this.presets = this.row('Casi notevoli', [['Scia ferma', 30], ['Vortici alternati', 120], ['Re = 220', 220]].map(([label, Re]) => [label, () => {
      this.reynolds.input.value = Re;
      this.change();
    }]));
    this.views = this.row('Vista', [['Fumo', () => this.setView('smoke')], ['Vorticità', () => this.setView('vorticity')]]);
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
    this.bindDrag();
    this.restart();
  }

  onShow() { this.sync(); }

  change() {
    const Re = +this.reynolds.input.value;
    this.reynolds.output.textContent = String(Re);
    setReynolds(this.flow, Re);
    this.probe = createProbe(this.flow);
    this.sync();
  }

  restart() {
    const Re = +this.reynolds.input.value;
    this.reynolds.output.textContent = String(Re);
    this.flow = createFlow({ Re });
    this.probe = createProbe(this.flow);
    this.smoke = [];
    this.emitted = 0;
    this.image = null;
    this.sync();
    this.draw();
  }

  setView(view) {
    this.view = view;
    this.sync();
    this.draw();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.views.forEach((b, i) => b.setAttribute('aria-pressed', String(this.view === ['smoke', 'vorticity'][i])));
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(this.flow.Re === [30, 120, 220][i])));
    this.describe();
  }

  describe() {
    const St = this.probe.strouhal();
    let message;
    if (St) message = `La scia oscilla: <span class="math">St = ${it(St)}</span>.`;
    else if (this.flow.Re < 47) message = 'Sotto Re ≈ 47 la scia resta ferma e simmetrica.';
    else message = 'La scia si sta formando: serve qualche secondo.';
    this.readout.innerHTML = message;
  }

  /* ───────────── geometria: la corrente va a destra, oppure in giù ───────────── */

  layout() {
    const { width: w, height: h } = this.stageBox.canvas;
    const { nx, ny } = this.flow;
    const vertical = h > w;
    const k = vertical ? Math.max(w / ny, h / nx) : Math.max(w / nx, h / ny);
    /* se il riquadro taglia il dominio, si taglia la coda della scia e i bordi lontani */
    const across = vertical ? (w - ny * k) / 2 : (h - ny * k) / 2;
    /* se il dominio è più lungo del riquadro, si parte poco prima del cilindro per vedere la scia */
    const length = vertical ? h : w;
    const skip = Math.max(0, Math.min((this.flow.cx - 2.5 * this.flow.D) * k, nx * k - length));
    return { vertical, k, across, skip };
  }

  toScreen(x, y, { vertical, k, across, skip }) {
    return vertical ? [across + y * k, x * k - skip] : [x * k - skip, across + y * k];
  }

  toGrid(sx, sy, { vertical, k, across, skip }) {
    return vertical ? [(sy + skip) / k, (sx - across) / k] : [(sx + skip) / k, (sy - across) / k];
  }

  bindDrag() {
    const box = this.stageBox.box;
    let active = null;
    const puff = (e) => {
      const rect = this.stageBox.canvas.getBoundingClientRect();
      const [x, y] = this.toGrid((e.clientX - rect.left) * this.scale, (e.clientY - rect.top) * this.scale, this.layout());
      for (let i = 0; i < 40; i++) {
        const r = 4 * Math.sqrt(Math.random());
        const a = 2 * Math.PI * Math.random();
        this.smoke.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a), hand: true });
      }
      if (this.smoke.length > MAX_SMOKE) this.smoke.splice(0, this.smoke.length - MAX_SMOKE);
      if (!this.playing) this.draw();
    };
    box.addEventListener('pointerdown', (e) => {
      active = e.pointerId;
      box.setPointerCapture(e.pointerId);
      puff(e);
    });
    box.addEventListener('pointermove', (e) => e.pointerId === active && puff(e));
    for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, () => { active = null; });
  }

  /** Fa avanzare il fumo con la velocità interpolata, per `steps` passi del fluido. */
  drift(steps) {
    const { nx, ny, ux, uy, solid, D, cy } = this.flow;
    const sub = Math.max(1, Math.ceil(steps / 4));
    const h = steps / sub;
    const alive = [];
    for (const p of this.smoke) {
      for (let s = 0; s < sub; s++) {
        const i = Math.floor(p.x);
        const j = Math.floor(p.y);
        if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) break;
        const a = p.x - i;
        const b = p.y - j;
        const at = j * nx + i;
        const mix = (v) => (v[at] * (1 - a) + v[at + 1] * a) * (1 - b) + (v[at + nx] * (1 - a) + v[at + nx + 1] * a) * b;
        p.x += h * mix(ux);
        p.y += h * mix(uy);
      }
      if (p.x >= 0 && p.x < nx - 1 && p.y >= 0 && p.y < ny - 1 && !solid[Math.round(p.y) * nx + Math.round(p.x)]) alive.push(p);
    }
    this.smoke = alive;
    this.emitted += steps;
    while (this.emitted >= 6) {
      this.emitted -= 6;
      for (const d of SOURCES) this.smoke.push({ x: this.flow.cx - 2.5 * D, y: cy + d * D * 0.8 });
    }
    if (this.smoke.length > MAX_SMOKE) this.smoke.splice(0, this.smoke.length - MAX_SMOKE);
  }

  draw() {
    const { g, canvas } = this.stageBox;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const place = this.layout();
    const { nx, ny, cx, cy, D, solid } = this.flow;
    g.clearRect(0, 0, w, h);
    if (this.view === 'vorticity') {
      if (!this.image) {
        this.image = document.createElement('canvas');
        this.image.width = nx;
        this.image.height = ny;
        this.pixels = this.image.getContext('2d').createImageData(nx, ny);
      }
      const { data } = this.pixels;
      const raw = (this.curl ||= new Float32Array(nx * ny));
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const at = y * nx + x;
          raw[at] = solid[at] ? 0 : vorticity(this.flow, at) * (D / this.flow.U) * 0.3;
        }
      }
      /* media 3×3 e una piccola soglia: tolgono il rumore di reticolo dal disegno, non dal calcolo */
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const at = y * nx + x;
          const smooth = (4 * raw[at] + 2 * (raw[at - 1] + raw[at + 1] + raw[at - nx] + raw[at + nx])
            + raw[at - nx - 1] + raw[at - nx + 1] + raw[at + nx - 1] + raw[at + nx + 1]) / 16;
          const v = solid[at] ? 0 : Math.max(-1, Math.min(1, smooth));
          const t = Math.max(0, Math.sqrt(Math.abs(v)) - 0.14) / 0.86;
          const [r, gr, b] = v > 0 ? [255, 214, 130] : [110, 175, 240];
          data.set([8 + (r - 8) * t, 11 + (gr - 11) * t, 22 + (b - 22) * t, 255], 4 * at);
        }
      }
      this.image.getContext('2d').putImageData(this.pixels, 0, 0);
      g.save();
      if (place.vertical) g.setTransform(0, place.k, place.k, 0, place.across, -place.skip);
      else g.setTransform(place.k, 0, 0, place.k, -place.skip, place.across);
      g.drawImage(this.image, 0, 0);
      g.restore();
    }
    const dot = 1.7 * s;
    for (const p of this.smoke) {
      if (this.view === 'vorticity' && !p.hand) continue;
      const [sx, sy] = this.toScreen(p.x, p.y, place);
      g.fillStyle = p.hand ? 'rgba(255,221,140,0.85)' : 'rgba(214,222,244,0.65)';
      g.fillRect(sx - dot / 2, sy - dot / 2, dot, dot);
    }
    const [ox, oy] = this.toScreen(cx, cy, place);
    g.fillStyle = '#c4a56b';
    g.beginPath();
    g.arc(ox, oy, (D / 2) * place.k, 0, 2 * Math.PI);
    g.fill();
    g.font = `${12 * s}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(place.vertical ? 'corrente ↓' : 'corrente →', 8 * s, 13 * s);
  }

  tick() {
    if (!this.playing) return;
    const start = performance.now();
    let steps = 0;
    while (steps < 24 && (steps < 2 || performance.now() - start < 9)) {
      step(this.flow);
      this.probe.sample();
      steps++;
    }
    this.drift(steps);
    this.draw();
    this.describe();
  }
}
