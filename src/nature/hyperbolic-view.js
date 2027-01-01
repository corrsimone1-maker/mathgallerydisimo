/** Il disco di Poincaré: piastrelle, triangoli e cerchi dove c’è più spazio. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { IDENTITY, apply, compose, translation, geodesic, angle, tiling, recentre, paint } from './hyperbolic.js';

const SHEET = {
  title: 'Un mondo con più spazio',
  challenge: 'Attorno a un vertice, nel piano, stanno tre esagoni e basta. E tre piastrelle a <b>sette</b> lati? Trascina il disco e cammina: quante ne incontri?',
  idea: 'Serve un piano con <b>più spazio</b>: quello iperbolico. Le piastrelle sono tutte uguali e grandi uguali: rimpiccioliscono verso il bordo solo perché il disco è una carta, come quella di Mercatore gonfia la Groenlandia. Il bordo è infinitamente lontano, e i triangoli hanno angoli che sommano <b>meno di 180°</b>.',
  hood: [
    '<em>Il disco di Poincaré:</em> <i>ds</i> = 2|<i>dz</i>|/(1 − |<i>z</i>|<sup>2</sup>), curvatura −1. Le geodetiche sono i diametri e gli archi di cerchio perpendicolari al bordo; le isometrie che conservano l’orientazione sono <i>z</i> ↦ (<i>az</i> + <i>b</i>)/(<i>b̄z</i> + <i>ā</i>).',
    '<em>Gauss–Bonnet:</em> un triangolo di angoli α, β, γ ha area π − (α + β + γ). Perciò nessun triangolo ha area maggiore di π, per quanto lunghi siano i lati.',
    '<em>I cerchi:</em> raggio ρ, circonferenza 2π sinh ρ, che cresce esponenzialmente.',
    '<em>Le piastrelle {<i>p</i>, <i>q</i>}</em> (<i>p</i> lati, <i>q</i> per vertice) stanno sulla sfera se 1/<i>p</i> + 1/<i>q</i> &gt; ½, nel piano se vale ½, nel disco se è minore: lì ce ne sono infinite.',
    '<em>Perché una carta.</em> Hilbert (1901): nessuna superficie liscia e completa nello spazio ordinario realizza tutto il piano iperbolico.',
  ],
  refs: [
    'J. W. Cannon, W. J. Floyd, R. Kenyon, W. R. Parry, <i>Hyperbolic Geometry</i>, in <i>Flavors of Geometry</i>, MSRI Publications 31, 1997.',
    'H. S. M. Coxeter, <i>The non-Euclidean symmetry of Escher’s picture «Circle Limit III»</i>, Leonardo 12 (1979), 19–25.',
    'D. Hilbert, <i>Über Flächen von constanter Gaussscher Krümmung</i>, Transactions of the AMS 2 (1901), 87–99.',
  ],
};

const TILINGS = [[7, 3], [5, 4], [4, 6], [3, 7]];
const MODES = ['Piastrelle', 'Triangolo', 'Cerchi'];
const COARSE = 300;
const FINE = 760;

export class HyperbolicLab extends Lab {
  constructor() {
    super({ id: 'iperbolico', title: 'Più spazio', formula: '<i>ds</i> = 2|<i>dz</i>| / (1 − |<i>z</i>|<sup>2</sup>)', sheet: SHEET, parent: '#/frattali' });
    this.root.classList.add('wrap-rows');
    this.disc = this.panel('panel--section', 'Il disco: trascina');
    this.modes = this.row('Vista', MODES.map((name) => [name, () => this.setMode(name)]));
    this.shapes = this.row('Piastrelle {p, q}', TILINGS.map(([p, q]) => [`{${p}, ${q}}`, () => this.choose(p, q)]));
    this.readout = this.readoutBox();
    onDrag(this.disc.canvas, (p, phase) => this.drag(p, phase));
    this.vertices = [[0.62, 0.05], [-0.4, 0.55], [-0.25, -0.6]];
    this.mode = MODES[0];
    this.choose(7, 3);
    this.setMode(MODES[0]);
  }

  choose(p, q) {
    this.tiling = tiling(p, q);
    this.view = IDENTITY;
    this.shapes.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === `{${p}, ${q}}`)));
    this.invalidate();
    this.describe();
  }

  setMode(mode) {
    this.mode = mode;
    this.modes.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === mode)));
    this.invalidate();
    this.describe();
  }

  invalidate() {
    this.fine = null;
    this.coarse = null;
    this.dirty = true;
  }

  describe() {
    const { p, q } = this.tiling;
    if (this.mode === 'Triangolo') {
      const [a, b, c] = this.vertices;
      const sum = angle(a, b, c) + angle(b, c, a) + angle(c, a, b);
      this.readout.textContent = `Trascina i vertici. Somma degli angoli: ${it((sum * 180) / Math.PI, 0)}°, non 180°. Area = π − somma = ${it(Math.PI - sum, 2)}.`;
    } else if (this.mode === 'Cerchi') {
      this.readout.textContent = `Cerchi di raggio 1, 2, 3, 4, 5. L’ultimo è lungo ${it(2 * Math.PI * Math.sinh(5), 0)}: nel piano sarebbe ${it(10 * Math.PI, 0)}.`;
    } else this.readout.textContent = `Poligoni regolari di ${p} lati, ${q} attorno a ogni vertice, tutti della stessa grandezza. Trascina e cammina.`;
  }

  /* centro e raggio del disco in pixel */
  circle() {
    const { width, height } = this.disc.canvas;
    return [width / 2, height / 2, Math.min(width, height) * 0.48];
  }

  point([px, py]) {
    const [cx, cy, R] = this.circle();
    const z = [(px - cx) / R, (cy - py) / R];
    const k = Math.min(1, 0.92 / (Math.hypot(...z) || 1));
    return [z[0] * k, z[1] * k];
  }

  drag(position, phase) {
    if (phase === 'end') {
      this.held = null;
      this.grabbed = -1;
      this.dirty = true;
      return;
    }
    const z = this.point(position);
    if (phase === 'start') {
      this.held = z;
      this.grabbed = -1;
      if (this.mode === 'Triangolo') {
        const near = this.vertices.map((v) => Math.hypot(v[0] - z[0], v[1] - z[1]));
        const i = near.indexOf(Math.min(...near));
        if (near[i] < 0.18) this.grabbed = i;
      }
      return;
    }
    if (!this.held) return;
    if (this.mode === 'Triangolo') {
      if (this.grabbed >= 0) {
        this.vertices[this.grabbed] = z;
        this.describe();
        this.dirty = true;
      }
      return;
    }
    /* il punto del mondo sotto il dito resta sotto il dito */
    const move = compose(translation(this.held), translation([-z[0], -z[1]]));
    this.view = recentre(this.tiling, compose(this.view, move));
    this.held = z;
    this.invalidate();
  }

  onShow() {
    this.dirty = true;
  }

  tick() {
    if (this.dirty) this.draw();
    /* a dito fermo si ridipinge in alta definizione */
    else if (!this.held && !this.fine && this.disc.canvas.width) this.draw();
  }

  picture() {
    const R = this.circle()[2];
    const moving = this.held && this.mode !== 'Triangolo';
    const key = moving ? 'coarse' : 'fine';
    const size = Math.max(64, Math.round(Math.min(moving ? COARSE : FINE, 2 * R)));
    if (this[key]?.width !== size) {
      this[key] = createRaster(size, size);
      paint(this[key].data, size, this.tiling, this.view, this.mode === 'Piastrelle' ? 1 : 0.4);
    }
    return this[key];
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.disc;
    if (!canvas.width) return;
    const s = this.scale;
    const [cx, cy, R] = this.circle();
    g.clearRect(0, 0, canvas.width, canvas.height);
    this.picture().draw(g, cx - R, cy - R, 2 * R, 2 * R);
    g.strokeStyle = '#ead7a6';
    g.lineWidth = 1.5 * s;
    g.beginPath();
    g.arc(cx, cy, R, 0, 2 * Math.PI);
    g.stroke();
    const at = ([x, y]) => [cx + x * R, cy - y * R];
    if (this.mode === 'Cerchi') {
      g.font = `${13 * s}px 'EB Garamond', serif`;
      g.textAlign = 'center';
      for (let rho = 1; rho <= 5; rho++) {
        const r = Math.tanh(rho / 2) * R;
        g.strokeStyle = '#ff9a6e';
        g.lineWidth = 1.8 * s;
        g.beginPath();
        g.arc(cx, cy, r, 0, 2 * Math.PI);
        g.stroke();
        if (rho < 4) {
          g.fillStyle = '#f1eadb';
          g.fillText(String(rho), cx, cy - r - 4 * s);
        }
      }
    }
    if (this.mode === 'Triangolo') {
      const [a, b, c] = this.vertices;
      g.beginPath();
      [...geodesic(a, b), ...geodesic(b, c), ...geodesic(c, a)].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
      g.closePath();
      g.fillStyle = 'rgba(255,122,89,0.3)';
      g.fill();
      g.strokeStyle = '#ff9a6e';
      g.lineWidth = 2.4 * s;
      g.stroke();
      for (const v of this.vertices) {
        g.fillStyle = '#f1eadb';
        g.beginPath();
        g.arc(...at(v), 7 * s, 0, 2 * Math.PI);
        g.fill();
      }
    }
  }
}
