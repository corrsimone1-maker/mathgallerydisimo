/**
 * Attrattori strani: 150 punti vicinissimi lasciati andare insieme. Si ruota trascinando,
 * si ingrandisce col pizzico o la rotella.
 */
import { Lab, it } from './lab.js';
import { ATTRACTORS, advance, shape, cloud, spread } from './attractors.js';

const SHEET = {
  title: 'Stirare, piegare, ricominciare',
  challenge: 'Centocinquanta punti partono in una pallina quasi invisibile. Seguili: per quanto restano insieme? Dove vanno a finire quando si sono sparpagliati?',
  idea: 'Due cose succedono insieme. La nuvola viene stirata, e punti vicini si allontanano in fretta; ma non può scappare, quindi viene ripiegata su sé stessa. Intanto i volumi si contraggono. Alla fine i punti non riempiono un solido: si stendono su un insieme sottile e stratificato, l’attrattore, che ha la stessa forma da qualunque punto del suo bacino si parta.',
  hood: [
    '<em>Lorenz</em> (σ = 10, ρ = 28, β = 8/3): d<i>x</i>/d<i>t</i> = σ(<i>y</i> − <i>x</i>), d<i>y</i>/d<i>t</i> = <i>x</i>(ρ − <i>z</i>) − <i>y</i>, d<i>z</i>/d<i>t</i> = <i>xy</i> − β<i>z</i>. La divergenza è −41/3: i volumi si contraggono esponenzialmente. λ<sub>1</sub> ≈ 0,9 e dimensione ≈ 2,06. Tucker ha dimostrato, con calcoli rigorosi al computer, che l’attrattore strano esiste.',
    '<em>Thomas</em> (<i>b</i> = 0,18): d<i>x</i>/d<i>t</i> = sin <i>y</i> − <i>bx</i> e le due permutazioni cicliche. La divergenza è −3<i>b</i>. λ<sub>1</sub> ≈ 0,035, dimensione ≈ 2,07. Il caos è debole: la nuvola si apre lentamente, e l’app fa scorrere il tempo più in fretta.',
    '<em>Aizawa</em> (<i>a</i> = 0,95, <i>b</i> = 0,7, <i>c</i> = 0,6, <i>d</i> = 3,5, <i>e</i> = 0,25, <i>f</i> = 0,1): d<i>x</i>/d<i>t</i> = (<i>z</i> − <i>b</i>)<i>x</i> − <i>dy</i>, d<i>y</i>/d<i>t</i> = <i>dx</i> + (<i>z</i> − <i>b</i>)<i>y</i>, d<i>z</i>/d<i>t</i> = <i>c</i> + <i>az</i> − <i>z</i><sup>3</sup>/3 − (<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)(1 + <i>ez</i>) + <i>fzx</i><sup>3</sup>. λ<sub>1</sub> ≈ 0,09, dimensione ≈ 2,3. È il sistema studiato da Langford nel 1984: il nome «Aizawa» è diffuso ma discusso.',
    'Gli esponenti λ<sub>1</sub> sono stime numeriche; le dimensioni di Thomas e Aizawa sono quelle di Kaplan–Yorke calcolate dagli esponenti, legate alla dimensione frattale da una congettura.',
  ],
  refs: [
    'E. N. Lorenz, J. Atmos. Sci. 20 (1963), 130.',
    'W. Tucker, Found. Comput. Math. 2 (2002), 53.',
    'R. Thomas, Int. J. Bifurcation Chaos 9 (1999), 1889.',
    'W. F. Langford, ISNM 70 (1984), 285.',
    'E. Fleurantin, J. D. Mireles James, arXiv:1905.08828.',
  ],
};

export class AttractorLab extends Lab {
  constructor() {
    super({ id: 'attrattori', title: 'Attrattori strani', formula: 'd<i>x</i>/d<i>t</i> = <i>F</i>(<i>x</i>), <i>x</i> ∈ ℝ<sup>3</sup>', sheet: SHEET });
    this.id = 'lorenz';
    this.yaw = -0.8; // le due ali di Lorenz di fronte
    this.pitch = 0.25;
    this.zoom = 1;
    this.shapes = {};
    this.view = this.panel('panel--cloud', 'Attrattore e nuvola di punti: trascina per ruotare');
    this.systems = this.row('Sistema', Object.entries(ATTRACTORS).map(([id, s]) => [s.name, () => this.select(id)]));
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Nuova nuvola', () => this.release()],
    ]);
    this.bindGestures();
  }

  get system() { return ATTRACTORS[this.id]; }

  onShow() {
    if (!this.points) this.select(this.id);
    this.sync();
  }

  select(id) {
    this.id = id;
    this.shapes[id] ||= shape(this.system);
    this.next = 0;
    this.release();
    this.sync();
  }

  /** Una nuova pallina attorno a un punto dell'attrattore, ogni volta diverso. */
  release() {
    const orbit = this.shapes[this.id];
    this.next = (this.next + 1) % 7;
    this.points = cloud(orbit[this.next * 700], this.system.cloud);
    this.previous = this.points.map((p) => [...p]);
    this.initial = spread(this.points);
    this.time = 0;
    this.carry = 0;
    this.describe();
    this.draw();
  }

  describe() {
    this.readout.innerHTML = `<span class="math"><i>t</i> = ${it(this.time, 1)}</span>. Apertura della nuvola: <span class="math">${it(spread(this.points), 2)}</span> (partiva da <span class="math">${it(this.initial, 2)}</span>).`;
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.systems.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(ATTRACTORS)[i] === this.id)));
  }

  projector() {
    const { width: w, height: h } = this.view.canvas;
    const { center, radius } = this.system;
    const k = (Math.min(w, h) / (2 * radius)) * 0.98 * this.zoom;
    const [cy, sy, cp, sp] = [Math.cos(this.yaw), Math.sin(this.yaw), Math.cos(this.pitch), Math.sin(this.pitch)];
    return (p) => {
      const [x, y, z] = [p[0] - center[0], p[1] - center[1], p[2] - center[2]];
      const across = cy * x - sy * y;
      const depth = sy * x + cy * y;
      return [w / 2 + k * across, h / 2 - k * (cp * z + sp * depth)];
    };
  }

  draw() {
    const { g, canvas } = this.view;
    if (!this.open || !canvas.width || !this.points) return;
    const s = this.scale;
    const P = this.projector();
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.lineWidth = 0.7 * s;
    g.strokeStyle = 'rgba(150,170,228,0.2)';
    g.beginPath();
    this.shapes[this.id].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p)));
    g.stroke();
    g.strokeStyle = 'rgba(255,221,140,0.55)';
    g.lineWidth = 1.2 * s;
    g.beginPath();
    this.points.forEach((p, i) => {
      g.moveTo(...P(this.previous[i]));
      g.lineTo(...P(p));
    });
    g.stroke();
    g.fillStyle = '#ffdd8c';
    for (const p of this.points) {
      const [x, y] = P(p);
      g.fillRect(x - 1.5 * s, y - 1.5 * s, 3 * s, 3 * s);
    }
  }

  tick(dt) {
    if (this.playing) {
      const { h, speed } = this.system;
      this.carry += (dt * speed) / h;
      const steps = Math.floor(this.carry);
      this.carry -= steps;
      if (steps) {
        this.points.forEach((p, i) => {
          for (let k = 0; k < 3; k++) this.previous[i][k] = p[k];
          for (let n = 0; n < steps; n++) advance(this.system, p);
        });
        this.time += steps * h;
        this.describe();
      }
      if (!this.pointers.size) this.yaw += dt * 0.07;
    }
    this.draw();
  }

  bindGestures() {
    const box = this.view.box;
    this.pointers = new Map();
    let pinch = 0;
    const distance = () => {
      const [a, b] = [...this.pointers.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const zoomBy = (factor) => { this.zoom = Math.min(4, Math.max(0.5, this.zoom * factor)); };
    box.addEventListener('pointerdown', (e) => {
      box.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pointers.size === 2) pinch = distance();
    });
    box.addEventListener('pointermove', (e) => {
      const last = this.pointers.get(e.pointerId);
      if (!last) return;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pointers.size === 2) {
        const d = distance();
        if (pinch > 0 && d > 0) zoomBy(d / pinch);
        pinch = d;
      } else {
        this.yaw += (e.clientX - last[0]) * 0.008;
        this.pitch = Math.min(1.5, Math.max(-1.5, this.pitch + (e.clientY - last[1]) * 0.008));
      }
      this.draw();
    });
    for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, (e) => this.pointers.delete(e.pointerId));
    box.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0015));
      this.draw();
    }, { passive: false });
  }
}
