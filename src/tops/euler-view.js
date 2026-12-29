/** La trottola di Eulero: il corpo che si ribalta, la sfera del momento angolare e Poinsot. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { INERTIA, energy, omega, rotate, step, upright, polhode, separatrices } from './euler.js';

const SHEET = {
  title: 'La maniglia che si capovolge da sola',
  challenge: 'Nel 1985 il cosmonauta Džanibekov vide un dado ad alette, in assenza di peso, ruotare tranquillo e poi capovolgersi di colpo, ancora e ancora. Nessuno lo toccava. Fai girare la maniglia attorno ai tre assi: solo uno si comporta così.',
  idea: 'Il momento angolare ha lunghezza fissa e l’energia è fissa: visto dal corpo, il suo estremo si muove sull’intersezione fra una sfera e un ellissoide. Vicino agli assi estremi sono piccoli anelli; vicino all’asse intermedio sono lunghe curve che portano fino al punto opposto.',
  hood: [
    '<em>Eulero.</em> <i>I</i><sub>1</sub>ω̇<sub>1</sub> = (<i>I</i><sub>2</sub> − <i>I</i><sub>3</sub>)ω<sub>2</sub>ω<sub>3</sub> e cicliche, con <i>I</i><sub>1</sub> < <i>I</i><sub>2</sub> < <i>I</i><sub>3</sub>. Nel sistema solidale <i>Ṁ</i> = <i>M</i> × ω, con integrali <i>E</i> = Σ <i>M<sub>i</sub></i><sup>2</sup>/2<i>I<sub>i</sub></i> e |<i>M</i>|<sup>2</sup>, la funzione di Casimir su so(3)*.',
    '<em>Instabilità.</em> ±<i>e</i><sub>1</sub> e ±<i>e</i><sub>3</sub> sono centri, ±<i>e</i><sub>2</sub> selle con esponente Ω √((<i>I</i><sub>3</sub> − <i>I</i><sub>2</sub>)(<i>I</i><sub>2</sub> − <i>I</i><sub>1</sub>)/<i>I</i><sub>1</sub><i>I</i><sub>3</sub>). Le selle sono collegate da quattro orbite eterocline: i due cerchi massimi evidenziati.',
    '<em>Soluzione esatta.</em> Le ω<sub><i>i</i></sub> sono funzioni ellittiche di Jacobi (sn, cn, dn); sulle separatrici diventano iperboliche (tanh, sech).',
    '<em>Poinsot.</em> Il moto equivale a far rotolare senza strisciare l’ellissoide d’inerzia ω·<i>I</i>ω = 2<i>E</i> sul piano fisso ω·<i>M</i> = 2<i>E</i>. Il punto di contatto disegna la polodia sull’ellissoide e l’erpolodia sul piano.',
    'La maniglia disegnata è schematica; i momenti d’inerzia usati sono (1, 2, 3).',
  ],
  refs: [
    'L. Poinsot, <i>Théorie nouvelle de la rotation des corps</i>, 1834.',
    'M. S. Ashbaugh, C. C. Chicone, R. H. Cushman, J. Dynam. Differential Equations 3 (1991), 67–85.',
    'V. I. Arnold, <i>Metodi matematici della meccanica classica</i>, § 29.',
    'J. E. Marsden, T. S. Ratiu, <i>Introduction to Mechanics and Symmetry</i>, Springer.',
  ],
};

const AXES = [['Asse 1', 0], ['Asse 2', 1], ['Asse 3', 2]];
const COLORS = ['#8cc4ee', '#e7a18c', '#a9d3a0'];
const SPEED = 4.2;

/* camera ortografica: z in alto, rotazione yaw attorno a z, poi inclinazione. Dà [x, y schermo, profondità] */
const camera = (yaw, pitch) => {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return ([x, y, z]) => {
    const u = x * cy - y * sy;
    const d = x * sy + y * cy;
    return [u, -(d * sp + z * cp), d * cp - z * sp];
  };
};

/* le facce di un parallelepipedo di centro c e semilati h */
function box(c, h, color) {
  const corner = (s) => c.map((v, i) => v + s[i] * h[i]);
  return [0, 1, 2].flatMap((axis) => [-1, 1].map((side) => {
    const [a, b] = [(axis + 1) % 3, (axis + 2) % 3];
    const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => {
      const s = [0, 0, 0];
      s[axis] = side;
      s[a] = p;
      s[b] = q;
      return corner(s);
    });
    const normal = [0, 0, 0];
    normal[axis] = side;
    return { points, normal, color };
  }));
}

/* traversa lungo l'asse 1, gambo lungo l'asse 2, spessore lungo l'asse 3 */
const HANDLE = [
  ...box([0, -0.3, 0], [0.13, 0.62, 0.13], [224, 214, 190]),
  ...box([-0.66, 0.47, 0], [0.52, 0.15, 0.15], [196, 165, 107]),
  ...box([0, 0.47, 0], [0.14, 0.15, 0.15], [196, 165, 107]),
  ...box([0.66, 0.47, 0], [0.52, 0.15, 0.15], [214, 104, 80]),
];

export class EulerLab extends Lab {
  constructor() {
    super({ id: 'trottola', title: 'Effetto Džanibekov', formula: '<i>Ṁ</i> = <i>M</i> × ω, <i>M</i> = <i>I</i>ω', sheet: SHEET, parent: '#/dinamica' });
    this.body = this.panel('panel--section panel--plot panel--wide', 'La maniglia vista dal laboratorio');
    this.sphere = this.panel('panel--section panel--plot', 'La sfera del momento angolare: tocca per scegliere la partenza');
    this.body.canvas.style.cursor = 'grab';
    this.sphere.canvas.style.cursor = 'crosshair';
    this.views = this.row('Vista', [
      ['Maniglia', () => { this.poinsot = false; this.sync(); this.draw(); }],
      ['Poinsot', () => { this.poinsot = true; this.sync(); this.draw(); }],
    ]);
    this.axes = this.row('Gira attorno a', AXES.map(([label, i]) => [label, () => this.spin(i)]));
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart(this.start)],
    ]);
    this.readout = this.readoutBox();
    this.view = { yaw: 0.5, pitch: 0.32 };
    this.globe = { yaw: -2.2, pitch: 0.45 };
    this.turn(this.body.canvas, this.view);
    this.turn(this.sphere.canvas, this.globe, (p) => this.pick(p));
    this.levels = this.buildLevels();
    this.spin(1);
  }

  onShow() { this.sync(); }

  /* trascinando si gira la vista; un tocco senza spostamento sceglie */
  turn(canvas, view, tap) {
    let last = null;
    let moved = 0;
    onDrag(canvas, ([x, y], phase) => {
      if (phase === 'start') {
        last = [x, y];
        moved = 0;
        return;
      }
      const [dx, dy] = [x - last[0], y - last[1]];
      moved += Math.hypot(dx, dy);
      view.yaw += dx / (150 * this.scale);
      view.pitch = Math.max(-1.4, Math.min(1.4, view.pitch + dy / (150 * this.scale)));
      last = [x, y];
      if (phase === 'end' && moved < 8 * this.scale) tap?.([x, y]);
      this.draw();
    });
  }

  buildLevels() {
    const [a, b, c] = INERTIA.map((v) => 1 / v);
    const curves = [];
    for (const f of [0.12, 0.35, 0.62, 0.86]) {
      curves.push(...polhode(b + f * (a - b)), ...polhode(b - f * (b - c)));
    }
    return curves;
  }

  spin(axis) {
    const M = [0.012, 0.012, 0.012];
    M[axis] = 1;
    this.axis = axis;
    this.restart(M);
  }

  /* dal punto toccato sulla sfera al punto della semisfera visibile */
  pick([px, py]) {
    const { canvas } = this.sphere;
    const R = this.radius(canvas);
    const [u, v] = [(px - canvas.width / 2) / R, (canvas.height / 2 - py) / R];
    if (u * u + v * v > 1) return;
    const { yaw, pitch } = this.globe;
    const depth = -Math.sqrt(1 - u * u - v * v);
    /* inversa della camera */
    const d = depth * Math.cos(pitch) + v * Math.sin(pitch);
    const z = v * Math.cos(pitch) - depth * Math.sin(pitch);
    this.axis = -1;
    this.restart([u * Math.cos(yaw) + d * Math.sin(yaw), -u * Math.sin(yaw) + d * Math.cos(yaw), z]);
  }

  restart(direction) {
    this.start = direction;
    const n = Math.hypot(...direction);
    /* |M| fissato in modo che attorno all'asse intermedio la velocità sia SPEED */
    const M = direction.map((v) => (v / n) * INERTIA[1] * SPEED);
    this.state = upright(M);
    this.trail = [];
    this.herpolhode = [];
    this.history = [];
    this.sync();
    this.draw();
  }

  sync() {
    this.views.forEach((b, i) => b.setAttribute('aria-pressed', String(Boolean(i) === Boolean(this.poinsot))));
    this.axes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === this.axis)));
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    const what = ['Asse 1: stabile.', 'Asse intermedio: instabile.', 'Asse 3: stabile.'][this.axis] ?? 'Partenza scelta sulla sfera.';
    const { M } = this.state ?? { M: [0, 0, 0] };
    this.readout.innerHTML = `<span class="math">${what} 2<i>E</i> = ${it(2 * energy(M))}, |<i>M</i>| = ${it(Math.hypot(...M))}.</span>`;
  }

  radius(canvas) {
    return 0.42 * Math.min(canvas.width, canvas.height);
  }

  draw() {
    this.drawBody();
    this.drawSphere();
  }

  drawBody() {
    const { g, canvas } = this.body;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const see = camera(this.view.yaw, this.view.pitch);
    const { M, q } = this.state;
    const k = Math.min(w, h * 0.86) / (this.poinsot ? 4.2 : 3.4);
    const centre = h * 0.45;
    const at = (p) => {
      const [x, y] = see(p);
      return [w / 2 + k * x, centre + k * y];
    };
    const line = (points, color, width = 1, dash = []) => {
      g.strokeStyle = color;
      g.lineWidth = width * s;
      g.setLineDash(dash.map((d) => d * s));
      g.beginPath();
      points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
      g.stroke();
      g.setLineDash([]);
    };
    g.clearRect(0, 0, w, h);
    if (this.poinsot) this.drawPoinsot(line, at, see);
    else {
      line([[0, 0, -1.45], [0, 0, 1.55]], 'rgba(234,215,166,0.55)', 1, [4, 4]);
      const faces = HANDLE.map((face) => {
        const points = face.points.map((p) => see(rotate(q, p)));
        const normal = see(rotate(q, face.normal));
        return { points, normal, color: face.color, depth: points.reduce((a, p) => a + p[2], 0) / 4 };
      }).filter((f) => f.normal[2] < 0).sort((a, b) => b.depth - a.depth);
      for (const { points, normal, color } of faces) {
        const light = 0.45 + 0.55 * Math.max(0, -0.4 * normal[0] - 0.5 * normal[1] - 0.77 * normal[2]);
        g.fillStyle = `rgb(${color.map((c) => Math.round(c * light))})`;
        g.beginPath();
        points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](w / 2 + k * x, centre + k * y));
        g.closePath();
        g.fill();
      }
      const [tx, ty] = at([0, 0, 1.55]);
      g.fillStyle = '#ead7a6';
      g.font = `italic ${14 * s}px STIX Two Text, serif`;
      g.fillText('M', tx + 6 * s, ty + 4 * s);
    }
    /* in basso la storia di ω₂: ogni cambio di segno è un ribaltamento */
    const base = h - 30 * s;
    const amp = 22 * s;
    g.strokeStyle = 'rgba(160,164,184,0.35)';
    g.lineWidth = s;
    g.beginPath();
    g.moveTo(10 * s, base);
    g.lineTo(w - 10 * s, base);
    g.stroke();
    g.strokeStyle = COLORS[1];
    g.lineWidth = 1.6 * s;
    g.beginPath();
    const max = Math.hypot(...M) / INERTIA[1];
    this.history.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](10 * s + (i / 600) * (w - 20 * s), base - (v / max) * amp));
    g.stroke();
    g.font = `${12 * s}px STIX Two Text, serif`;
    g.fillStyle = 'rgba(160,164,184,0.95)';
    g.textAlign = 'left';
    g.fillText('ω₂ nel tempo', 10 * s, base - amp - 6 * s);
  }

  drawPoinsot(line, at, see) {
    const { M, q } = this.state;
    const E = energy(M);
    /* scala: l'ellissoide ha semiassi √(2E/I_i); si disegna col maggiore lungo 1,35 */
    const semi = INERTIA.map((i) => Math.sqrt((2 * E) / i));
    const k = 1.35 / semi[0];
    const height = ((2 * E) / Math.hypot(...M)) * k;
    const plane = [-1.7, -0.85, 0, 0.85, 1.7];
    for (const v of plane) {
      line([[v, -1.7, height], [v, 1.7, height]], 'rgba(140,196,238,0.25)');
      line([[-1.7, v, height], [1.7, v, height]], 'rgba(140,196,238,0.25)');
    }
    const onBody = (p) => rotate(q, p.map((c, i) => c * semi[i] * k));
    const ring = (f) => Array.from({ length: 49 }, (_, i) => onBody(f((2 * Math.PI * i) / 48)));
    const rings = [-0.66, -0.33, 0, 0.33, 0.66].map((c) => ring((t) => [Math.sqrt(1 - c * c) * Math.cos(t), Math.sqrt(1 - c * c) * Math.sin(t), c]));
    for (let j = 0; j < 6; j++) {
      const a = (Math.PI * j) / 6;
      rings.push(ring((t) => [Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)]));
    }
    /* le parti lontane più tenui */
    for (const points of rings) {
      for (let i = 1; i < points.length; i++) {
        const far = see(points[i])[2] > 0;
        line([points[i - 1], points[i]], far ? 'rgba(196,165,107,0.16)' : 'rgba(196,165,107,0.6)');
      }
    }
    line([[0, 0, 0], [0, 0, height + 0.45]], 'rgba(234,215,166,0.7)', 1, [4, 4]);
    if (this.herpolhode.length > 1) line(this.herpolhode.map(([x, y, z]) => [x * k, y * k, z * k]), '#ffdd8c', 1.8);
    /* la polodia: i punti di contatto già percorsi, fissi sul corpo */
    const n = Math.hypot(...M);
    if (this.trail.length > 1) line(this.trail.map((m) => rotate(q, omega(m.map((v) => v * n))).map((c) => c * k)), COLORS[1], 2);
    const contact = rotate(q, omega(M)).map((c) => c * k);
    line([[0, 0, 0], contact], COLORS[1], 1.6);
    const [cx, cy] = at(contact);
    const { g } = this.body;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(cx, cy, 4 * this.scale, 0, 2 * Math.PI);
    g.fill();
    g.font = `${12 * this.scale}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.fillStyle = '#ffdd8c';
    g.fillText('erpolodia', 10 * this.scale, 18 * this.scale);
    g.fillStyle = COLORS[1];
    g.fillText('polodia', 10 * this.scale, 34 * this.scale);
  }

  drawSphere() {
    const { g, canvas } = this.sphere;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const see = camera(this.globe.yaw, this.globe.pitch);
    const R = this.radius(canvas);
    const at = ([x, y]) => [w / 2 + R * x, h / 2 + R * y];
    g.clearRect(0, 0, w, h);
    const shade = g.createRadialGradient(w / 2 - R * 0.35, h / 2 - R * 0.35, R * 0.1, w / 2, h / 2, R);
    shade.addColorStop(0, 'rgba(90,110,170,0.35)');
    shade.addColorStop(1, 'rgba(20,28,55,0.55)');
    g.fillStyle = shade;
    g.beginPath();
    g.arc(w / 2, h / 2, R, 0, 2 * Math.PI);
    g.fill();
    const curve = (points, color, width, faint = 0.18) => {
      const seen = points.map(see);
      for (const front of [false, true]) {
        g.globalAlpha = front ? 1 : faint;
        g.strokeStyle = color;
        g.lineWidth = width * s;
        g.beginPath();
        for (let i = 1; i < seen.length; i++) {
          if ((seen[i][2] < 0) !== front) continue;
          g.moveTo(...at(seen[i - 1]));
          g.lineTo(...at(seen[i]));
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    for (const c of this.levels) curve(c, 'rgba(160,175,215,0.6)', 1);
    for (const c of separatrices()) curve(c, '#e7a18c', 2);
    const n = Math.hypot(...this.state.M);
    if (this.trail.length > 1) curve(this.trail, '#ffdd8c', 2.6, 0.3);
    [0, 1, 2].forEach((axis) => {
      for (const sign of [1, -1]) {
        const p = [0, 0, 0];
        p[axis] = sign;
        const v = see(p);
        if (v[2] > 0) continue;
        g.fillStyle = COLORS[axis];
        g.beginPath();
        g.arc(...at(v), 3.5 * s, 0, 2 * Math.PI);
        g.fill();
        g.font = `${12 * s}px STIX Two Text, serif`;
        g.textAlign = 'left';
        g.fillText(`${sign < 0 ? '−' : ''}e${'₁₂₃'[axis]}`, at(v)[0] + 6 * s, at(v)[1] - 5 * s);
      }
    });
    const now = see(this.state.M.map((v) => v / n));
    g.globalAlpha = now[2] < 0 ? 1 : 0.35;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(...at(now), 5 * s, 0, 2 * Math.PI);
    g.fill();
    g.globalAlpha = 1;
  }

  tick(dt) {
    if (!this.playing) return;
    const steps = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < steps; i++) this.state = step(this.state, dt / steps);
    const { M, q } = this.state;
    const n = Math.hypot(...M);
    this.trail.push(M.map((v) => v / n));
    if (this.trail.length > 420) this.trail.shift();
    /* erpolodia: il punto di contatto nello spazio */
    this.herpolhode.push(rotate(q, omega(M)));
    if (this.herpolhode.length > 700) this.herpolhode.shift();
    this.history.push(M[1] / INERTIA[1]);
    if (this.history.length > 600) this.history.shift();
    this.draw();
  }
}
