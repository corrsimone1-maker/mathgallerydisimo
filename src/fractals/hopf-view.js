/** La fibrazione di Hopf: si scelgono punti sulla sfera e compaiono cerchi concatenati. */
import { Lab } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { circle } from './hopf.js';

const SHEET = {
  title: 'Una sfera fatta di cerchi',
  challenge: 'La sfera tridimensionale S<sup>3</sup> vive in quattro dimensioni: come guardarla? Si può riempirla tutta di cerchi, senza buchi e senza incroci. Scegli due punti sulla sfera piccola: i due cerchi corrispondenti risultano sempre agganciati come anelli di una catena.',
  idea: 'Ogni cerchio è un punto di una sfera ordinaria S<sup>2</sup>. Un parallelo di S<sup>2</sup> diventa un toro intero, intrecciato di cerchi; paralleli diversi danno tori annidati che insieme riempiono lo spazio.',
  hood: [
    '<em>La mappa.</em> Con S<sup>3</sup> = {(<i>z</i><sub>1</sub>, <i>z</i><sub>2</sub>) ∈ ℂ<sup>2</sup> : |<i>z</i><sub>1</sub>|<sup>2</sup> + |<i>z</i><sub>2</sub>|<sup>2</sup> = 1}, <i>h</i>(<i>z</i><sub>1</sub>, <i>z</i><sub>2</sub>) = (2<i>z</i><sub>1</sub><i>z̄</i><sub>2</sub>, |<i>z</i><sub>1</sub>|<sup>2</sup> − |<i>z</i><sub>2</sub>|<sup>2</sup>) ∈ S<sup>2</sup>. Le fibre sono le orbite di (<i>z</i><sub>1</sub>, <i>z</i><sub>2</sub>) ↦ (<i>e<sup>it</sup>z</i><sub>1</sub>, <i>e<sup>it</sup>z</i><sub>2</sub>).',
    '<em>Il disegno.</em> La proiezione stereografica porta S<sup>3</sup> meno un punto in ℝ<sup>3</sup> mandando cerchi in cerchi o rette. La sola fibra che passa per il polo diventa una retta.',
    '<em>Topologia.</em> Due fibre distinte hanno numero di allacciamento ±1. Ne segue che <i>h</i> non è deformabile in una costante: genera π<sub>3</sub>(S<sup>2</sup>) ≅ ℤ (Hopf, 1931), il primo esempio di sfera avvolta in modo non banale su una di dimensione più bassa.',
    '<em>In meccanica.</em> Due oscillatori armonici uguali: la sfera d’energia è S<sup>3</sup>, le orbite sono le fibre di Hopf e S<sup>2</sup> è lo spazio delle orbite, la sfera di Poincaré della polarizzazione.',
  ],
  refs: [
    'H. Hopf, Math. Ann. 104 (1931), 637–665.',
    'D. W. Lyons, Mathematics Magazine 76 (2003), 87–98.',
  ],
};

const colour = (theta, phi, alpha = 1) => `hsla(${((phi * 180) / Math.PI + 360) % 360}, 68%, ${78 - (theta / Math.PI) * 30}%, ${alpha})`;

const around = (theta, count, shift = 0) => Array.from({ length: count }, (_, i) => [theta, shift + (2 * Math.PI * i) / count]);

const PRESETS = [
  ['Due anelli', () => [[1.2, 0.3], [2, 3.4]]],
  ['Un toro', () => around(Math.PI / 2, 28)],
  ['Tre tori', () => [...around(0.6, 16), ...around(1.2, 20, 0.1), ...around(1.8, 24, 0.2)]],
  ['Un meridiano', () => Array.from({ length: 22 }, (_, i) => [0.25 + (1.95 * i) / 21, 0.6])],
  ['Pulisci', () => []],
];

/* camera: rotazione attorno all'asse verticale, poi inclinazione; dà [x, y schermo, profondità] */
const camera = (yaw, pitch) => {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return ([x, y, z]) => {
    const u = x * cy - y * sy;
    const d = x * sy + y * cy;
    return [u, -(d * sp + z * cp), d * cp - z * sp];
  };
};

export class HopfLab extends Lab {
  constructor() {
    super({ id: 'hopf', title: 'Fibrazione di Hopf', formula: 'S<sup>1</sup> → S<sup>3</sup> → S<sup>2</sup>', sheet: SHEET, parent: '#/frattali' });
    this.space = this.panel('panel--section panel--plot panel--wide', 'Le fibre in ℝ³: trascina per ruotare');
    this.base = this.panel('panel--section panel--plot', 'La sfera S²: tocca per aggiungere un punto e la sua fibra');
    this.space.canvas.style.cursor = 'grab';
    this.base.canvas.style.cursor = 'crosshair';
    this.presets = this.row('Punti', PRESETS.map(([label, points], i) => [label, () => this.load(i)]));
    this.fourth = this.slider('<i>α</i>', { min: 0, max: 6.28, step: 0.01, value: 0, label: 'Rotazione in S³' }, (v) => {
      this.angle = v;
      this.rotating = false;
      this.build();
      this.sync();
    });
    [this.rotate, this.spin] = this.row('Movimento', [
      ['Ruota in S³', () => { this.rotating = !this.rotating; this.sync(); }],
      ['Gira la vista', () => { this.spinning = !this.spinning; this.sync(); }],
    ]);
    this.readout = this.readoutBox();
    this.view = { yaw: 0.6, pitch: 0.5 };
    this.globe = { yaw: -0.4, pitch: 0.42 };
    this.angle = 0;
    this.rotating = false;
    this.spinning = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.turnable(this.space.canvas, this.view);
    this.turnable(this.base.canvas, this.globe, (p) => this.add(p));
    this.load(2);
  }

  onShow() { this.sync(); }

  turnable(canvas, view, tap) {
    let last = null;
    let moved = 0;
    onDrag(canvas, ([x, y], phase) => {
      if (phase === 'start') {
        last = [x, y];
        moved = 0;
        if (view === this.view) this.spinning = false;
        this.sync();
        return;
      }
      const [dx, dy] = [x - last[0], y - last[1]];
      moved += Math.hypot(dx, dy);
      view.yaw += dx / (150 * this.scale);
      view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + dy / (150 * this.scale)));
      last = [x, y];
      if (phase === 'end' && moved < 8 * this.scale) tap?.([x, y]);
      this.draw();
    });
  }

  load(i) {
    this.points = PRESETS[i][1]();
    this.preset = i;
    this.build();
    this.sync();
    this.draw();
  }

  add([px, py]) {
    const { canvas } = this.base;
    const R = this.radius();
    const [u, v] = [(px - canvas.width / 2) / R, (canvas.height / 2 - py) / R];
    if (u * u + v * v > 1) return;
    const { yaw, pitch } = this.globe;
    const depth = -Math.sqrt(1 - u * u - v * v);
    const d = depth * Math.cos(pitch) + v * Math.sin(pitch);
    const z = v * Math.cos(pitch) - depth * Math.sin(pitch);
    const x = u * Math.cos(yaw) + d * Math.sin(yaw);
    const y = -u * Math.sin(yaw) + d * Math.cos(yaw);
    this.points.push([Math.acos(Math.max(-1, Math.min(1, z))), Math.atan2(y, x)]);
    if (this.points.length > 80) this.points.shift();
    this.preset = -1;
    this.build();
    this.sync();
  }

  build() {
    this.curves = this.points.map(([theta, phi]) => ({ theta, phi, path: circle(theta, phi, this.angle, 80) }));
  }

  sync() {
    if (!this.points) return;
    this.presets.forEach((b, i) => b.setAttribute('aria-pressed', String(i === this.preset)));
    this.rotate.setAttribute('aria-pressed', String(Boolean(this.rotating)));
    this.spin.setAttribute('aria-pressed', String(Boolean(this.spinning)));
    this.fourth.input.value = this.angle;
    const n = this.points.length;
    let text = 'Tocca la sfera piccola per accendere un cerchio.';
    if (n === 1) text = 'Un punto, un cerchio. Aggiungine un altro.';
    if (n > 1) text = `${n} fibre: a due a due sono concatenate esattamente una volta.`;
    this.readout.textContent = text;
  }

  radius() {
    const { canvas } = this.base;
    return 0.42 * Math.min(canvas.width, canvas.height);
  }

  draw() {
    if (!this.open || !this.curves) return;
    this.drawSpace();
    this.drawBase();
  }

  drawSpace() {
    const { g, canvas } = this.space;
    if (!canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const see = camera(this.view.yaw, this.view.pitch);
    /* prospettiva: l'osservatore sta a distanza D; le parti oltre il suo piano non si disegnano */
    const D = 11;
    const k = 0.17 * Math.min(w, h);
    /* ogni fibra è spezzata in archi brevi, ordinati dal più lontano al più vicino */
    const arcs = [];
    for (const { theta, phi, path } of this.curves) {
      let arc = [];
      const close = () => {
        if (arc.length > 1) {
          const middle = arc[arc.length >> 1];
          const inside = arc.some(([x, y]) => x > -20 && x < w + 20 && y > -20 && y < h + 20);
          if (inside) arcs.push({ points: arc, depth: middle[2], size: middle[3], theta, phi });
        }
      };
      for (const p of path) {
        const [x, y, d] = see(p);
        const f = D / (D + d);
        const now = Math.hypot(...p) < 9 && D + d > 2 ? [w / 2 + k * x * f, h / 2 + k * y * f, d, f] : null;
        if (now) arc.push(now);
        if (!now || arc.length === 5) {
          close();
          arc = now ? [now] : [];
        }
      }
      close();
    }
    arcs.sort((a, b) => b.depth - a.depth);
    g.clearRect(0, 0, w, h);
    g.lineJoin = 'round';
    for (const { points, depth, size, theta, phi } of arcs) {
      const near = Math.max(0.25, Math.min(1, 0.68 - depth * 0.13));
      const width = Math.max(0.6, 2.4 * size) * s;
      g.beginPath();
      points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      /* un bordo scuro sotto ogni tratto fa vedere chi passa davanti */
      g.strokeStyle = 'rgba(7,10,19,0.85)';
      g.lineWidth = width + 2.2 * s;
      g.lineCap = 'butt';
      g.stroke();
      g.strokeStyle = colour(theta, phi, near);
      g.lineWidth = width;
      g.lineCap = 'round';
      g.stroke();
    }
  }

  drawBase() {
    const { g, canvas } = this.base;
    if (!canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const see = camera(this.globe.yaw, this.globe.pitch);
    const R = this.radius();
    const at = ([x, y]) => [w / 2 + R * x, h / 2 + R * y];
    g.clearRect(0, 0, w, h);
    const shade = g.createRadialGradient(w / 2 - R * 0.35, h / 2 - R * 0.35, R * 0.1, w / 2, h / 2, R);
    shade.addColorStop(0, 'rgba(90,110,170,0.35)');
    shade.addColorStop(1, 'rgba(20,28,55,0.55)');
    g.fillStyle = shade;
    g.beginPath();
    g.arc(w / 2, h / 2, R, 0, 2 * Math.PI);
    g.fill();
    const sphere = (theta, phi) => [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
    g.strokeStyle = 'rgba(160,175,215,0.3)';
    g.lineWidth = s;
    g.beginPath();
    for (const theta of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
      let before = see(sphere(theta, 0));
      for (let i = 1; i <= 64; i++) {
        const now = see(sphere(theta, (2 * Math.PI * i) / 64));
        if (now[2] < 0) {
          g.moveTo(...at(before));
          g.lineTo(...at(now));
        }
        before = now;
      }
    }
    g.stroke();
    for (const [theta, phi] of this.points) {
      const p = see(sphere(theta, phi));
      g.fillStyle = colour(theta, phi, p[2] < 0 ? 1 : 0.25);
      g.beginPath();
      g.arc(...at(p), (p[2] < 0 ? 4.5 : 3) * s, 0, 2 * Math.PI);
      g.fill();
    }
  }

  tick(dt) {
    if (this.rotating) {
      this.angle = (this.angle + 0.35 * dt) % (2 * Math.PI);
      this.fourth.input.value = this.angle;
      this.build();
    }
    if (this.spinning) this.view.yaw += 0.18 * dt;
    if (this.rotating || this.spinning) this.drawSpace();
  }
}
