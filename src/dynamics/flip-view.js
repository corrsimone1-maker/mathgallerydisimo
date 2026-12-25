/**
 * Pendolo doppio: la mappa del tempo del primo giro su (θ1, θ2) e il pendolo che corrisponde
 * al punto toccato. La mappa è calcolata in un worker, dal grossolano al fine.
 */
import { Lab, it } from './lab.js';
import { DT, T_MAX, step, flipTime, forbidden, timeColor } from './flip.js';

const SHEET = {
  title: 'Quando fa il primo giro?',
  challenge: 'Ogni punto della mappa è un pendolo doppio lasciato da fermo con quegli angoli, e il colore dice dopo quanto uno dei due bracci si capovolge. Tocca un punto e guardalo. Poi scegline uno dove i colori si mescolano e accendi il «gemello».',
  idea: 'Al centro non succede mai niente: l’energia non basta. Fuori, zone di colore compatto (partenze vicine, destini simili) si alternano a filamenti dove due pixel adiacenti hanno tempi del tutto diversi. Il gemello parte spostato di un millesimo di radiante: nei filamenti i due pendoli prima sembrano uno solo, poi si separano.',
  hood: [
    'Masse e lunghezze uguali, <i>m</i> = ℓ = <i>g</i> = 1: <i>L</i> = ω<sub>1</sub><sup>2</sup> + ω<sub>2</sub><sup>2</sup>/2 + ω<sub>1</sub>ω<sub>2</sub> cos(θ<sub>1</sub> − θ<sub>2</sub>) + 2 cos θ<sub>1</sub> + cos θ<sub>2</sub>, con ω<sub>i</sub> = dθ<sub>i</sub>/d<i>t</i>. Il tempo è in unità √(ℓ/<i>g</i>): per ℓ = 1 m circa 0,32 s.',
    'Partendo da fermi l’energia è −2 cos θ<sub>1</sub> − cos θ<sub>2</sub>. Per capovolgere il braccio inferiore serve almeno −1, per quello superiore almeno +1. Quindi dove 2 cos θ<sub>1</sub> + cos θ<sub>2</sub> > 1 non succede mai: questo è dimostrato, non calcolato. Il bordo è tratteggiato.',
    'La mappa è simmetrica per (θ<sub>1</sub>, θ<sub>2</sub>) ↦ (−θ<sub>1</sub>, −θ<sub>2</sub>). Dullin ha dimostrato con il metodo di Melnikov che il pendolo doppio è caotico, in un regime perturbativo vicino ai casi integrabili.',
    'Numerica: Runge–Kutta di ordine 4, passo 0,025, fino a <i>t</i> = 60. Il nero fuori dal bordo vuol dire «non entro 60», non «mai». Con un passo cinque volte più piccolo, su un campione di circa mille punti, più di 99 su 100 danno lo stesso tempo entro il 10%: è un controllo, non una dimostrazione.',
  ],
  refs: [
    'T. Shinbrot, C. Grebogi, J. Wisdom, J. A. Yorke, Am. J. Phys. 60 (1992), 491.',
    'H. R. Dullin, Z. Phys. B 93 (1994), 521.',
    'T. Stachowiak, T. Okada, Chaos Solitons Fractals 29 (2006), 417.',
  ],
};

const N = 320;
const TWIN = 1e-3;
const RATE = 3; // unità di tempo al secondo: circa il tempo reale per bracci di un metro
const degrees = (a) => `${it((a * 180) / Math.PI, 0)}°`;

export class FlipLab extends Lab {
  constructor() {
    super({ id: 'doppio', title: 'Pendolo doppio', formula: '(θ<sub>1</sub>, θ<sub>2</sub>) ↦ tempo del primo giro', sheet: SHEET });
    this.values = new Float32Array(N * N).fill(NaN);
    this.computed = 0;
    this.finished = false;
    this.image = document.createElement('canvas');
    this.image.width = this.image.height = N;
    this.imageG = this.image.getContext('2d');
    this.pendulum = this.panel('panel--pendulum', 'Il pendolo doppio scelto');
    this.map = this.panel('panel--map', 'Mappa del tempo del primo giro: tocca per scegliere gli angoli iniziali');
    this.readout = this.readoutBox();
    this.twin = false;
    [this.pause, , this.twinButton] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.launch(...this.start)],
      ['Gemello a 0,001 rad', () => { this.twin = !this.twin; this.launch(...this.start); this.sync(); }],
    ]);
    this.bindMap();
    this.launch(2.2, 1.1);
  }

  onShow() {
    this.sync();
    if (this.finished) return;
    this.worker = new Worker(new URL('./flip-worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }) => this.receive(data);
    this.worker.postMessage({ n: N, values: this.values });
  }

  onHide() {
    this.worker?.terminate();
    this.worker = null;
  }

  receive({ done, size, batch }) {
    if (done) {
      this.finished = true;
      this.onHide();
    } else {
      const g = this.imageG;
      for (let k = 0; k < batch.length; k += 3) {
        const [i, j, t] = [batch[k], batch[k + 1], batch[k + 2]];
        const index = j * N + i;
        if (Number.isNaN(this.values[index])) this.computed++;
        this.values[index] = t;
        g.fillStyle = `rgb(${timeColor(t)})`;
        g.fillRect(i, j, size, size);
        g.fillRect(N - i - size, N - j - size, size, size);
      }
    }
    this.drawMap();
  }

  launch(a, b) {
    this.start = [a, b];
    this.states = (this.twin ? [a, a + TWIN] : [a]).map((x) => ({ y: [x, b, 0, 0], trail: [], flip: flipTime(x, b) }));
    this.steps = 0;
    this.carry = 0;
    this.describe();
    this.drawPendulum();
    this.drawMap();
  }

  describe() {
    const [a, b] = this.start;
    const [first, second] = this.states;
    const when = (s) => (Number.isFinite(s.flip) ? `<span class="math"><i>t</i> = ${it(s.flip, 1)}</span>` : `oltre <span class="math">${T_MAX}</span>`);
    let message = `<span class="math">θ<sub>1</sub> = ${degrees(a)}, θ<sub>2</sub> = ${degrees(b)}</span>. `;
    if (forbidden(a, b)) message += 'L’energia non basta: non farà mai il giro.';
    else message += `Primo giro: ${when(first)}${second ? `; gemello: ${when(second)}` : ''}.`;
    this.readout.innerHTML = message;
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.twinButton.setAttribute('aria-pressed', String(this.twin));
  }

  /* ───────────── mappa ───────────── */

  square() {
    const { width: w, height: h } = this.map.canvas;
    const margin = 18 * this.scale;
    const side = Math.max(10, Math.min(w, h) - 2 * margin);
    return { side, x: (w - side) / 2, y: (h - side) / 2 };
  }

  drawMap() {
    const { g, canvas } = this.map;
    if (!this.open || !canvas.width || !this.scale) return;
    const { side, x, y } = this.square();
    const X = (a) => x + ((a + Math.PI) / (2 * Math.PI)) * side;
    const Y = (b) => y + ((Math.PI - b) / (2 * Math.PI)) * side;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#080b16';
    g.fillRect(x, y, side, side);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.image, x, y, side, side);
    g.lineWidth = this.scale;
    g.strokeStyle = 'rgba(196,165,107,0.55)';
    g.strokeRect(x, y, side, side);
    /* bordo della regione senza giri: cos θ1 = (1 − cos θ2) / 2 */
    g.setLineDash([4 * this.scale, 4 * this.scale]);
    g.beginPath();
    for (const sign of [1, -1]) {
      for (let k = 0; k <= 120; k++) {
        const b = -Math.PI + (2 * Math.PI * k) / 120;
        g[k ? 'lineTo' : 'moveTo'](X(sign * Math.acos((1 - Math.cos(b)) / 2)), Y(b));
      }
    }
    g.stroke();
    g.setLineDash([]);
    const [a, b] = this.start;
    g.strokeStyle = '#fff';
    g.lineWidth = 1.6 * this.scale;
    g.beginPath();
    g.arc(X(a), Y(b), 6 * this.scale, 0, 2 * Math.PI);
    g.stroke();
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${12 * this.scale}px STIX Two Text, serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText('θ₁', x + side / 2, y + side + 10 * this.scale);
    g.fillText('π', x + side, y + side + 10 * this.scale);
    g.fillText('−π', x, y + side + 10 * this.scale);
    g.fillText('θ₂', x - 10 * this.scale, y + side / 2);
    g.fillText('π', x - 10 * this.scale, y + 6 * this.scale);
    if (!this.finished) {
      g.textAlign = 'right';
      g.fillText(`calcolo ${Math.floor((200 * this.computed) / (N * N))}%`, x + side, y - 9 * this.scale);
    }
  }

  bindMap() {
    const pick = (e) => {
      const rect = this.map.canvas.getBoundingClientRect();
      const { side, x, y } = this.square();
      const u = ((e.clientX - rect.left) * this.scale - x) / side;
      const v = ((e.clientY - rect.top) * this.scale - y) / side;
      if (u < 0 || u > 1 || v < 0 || v > 1) return;
      this.launch((u * 2 - 1) * Math.PI * 0.999, (1 - v * 2) * Math.PI * 0.999);
    };
    let active = null;
    const box = this.map.box;
    box.addEventListener('pointerdown', (e) => {
      active = e.pointerId;
      box.setPointerCapture(e.pointerId);
      pick(e);
    });
    box.addEventListener('pointermove', (e) => e.pointerId === active && pick(e));
    for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, () => { active = null; });
  }

  /* ───────────── pendolo ───────────── */

  draw() {
    this.drawPendulum();
    this.drawMap();
  }

  drawPendulum() {
    const { g, canvas } = this.pendulum;
    if (!this.open || !canvas.width || !this.scale) return;
    const { width: w, height: h } = canvas;
    const arm = Math.min(w, h) * 0.235;
    const [cx, cy] = [w / 2, h / 2];
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    this.states.forEach((state, n) => {
      const [a, b] = state.y;
      const p1 = [cx + arm * Math.sin(a), cy + arm * Math.cos(a)];
      const p2 = [p1[0] + arm * Math.sin(b), p1[1] + arm * Math.cos(b)];
      const color = n ? '140,190,230' : '255,221,140';
      g.lineWidth = 1.2 * this.scale;
      g.strokeStyle = `rgb(${color})`;
      for (let i = 2; i < state.trail.length; i += 2) {
        g.globalAlpha = (0.6 * i) / state.trail.length;
        g.beginPath();
        g.moveTo(cx + arm * state.trail[i - 2], cy + arm * state.trail[i - 1]);
        g.lineTo(cx + arm * state.trail[i], cy + arm * state.trail[i + 1]);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.strokeStyle = n ? 'rgba(140,190,230,0.85)' : 'rgba(241,234,219,0.9)';
      g.lineWidth = 2 * this.scale;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(...p1);
      g.lineTo(...p2);
      g.stroke();
      g.fillStyle = `rgb(${color})`;
      for (const p of [p1, p2]) {
        g.beginPath();
        g.arc(...p, 5.5 * this.scale, 0, 2 * Math.PI);
        g.fill();
      }
    });
    g.fillStyle = '#c4a56b';
    g.beginPath();
    g.arc(cx, cy, 3 * this.scale, 0, 2 * Math.PI);
    g.fill();
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.font = `${13 * this.scale}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(`t = ${it(this.steps * DT, 1)}`, 2 * this.scale, 2 * this.scale);
  }

  tick(dt) {
    if (!this.playing) return;
    /* stesso integratore e stesso passo della mappa: il primo giro avviene al tempo indicato */
    this.carry += (dt * RATE) / DT;
    for (; this.carry >= 1; this.carry--) {
      this.steps++;
      for (const state of this.states) {
        state.y = step(state.y);
        const [a, b] = state.y;
        state.trail.push(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b));
        if (state.trail.length > 360) state.trail.splice(0, 2);
      }
    }
    this.drawPendulum();
  }
}
