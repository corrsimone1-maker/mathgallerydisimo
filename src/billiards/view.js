/**
 * La sala dei biliardi: il tavolo e, sincronizzata, la mappa di Birkhoff (s, cos φ).
 * Si lancia trascinando sul tavolo oppure toccando un punto della mappa.
 */
import { TABLES, nextCollision, fromBirkhoff, caustic, unfoldStep } from './tables.js';
import { SHEETS } from './sheets.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const it = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const TAU = 2 * Math.PI;
const PHI = (1 + Math.sqrt(5)) / 2;

const shot = (x, y, angle) => ({ x, y, vx: Math.cos(angle), vy: Math.sin(angle) });
const towards = (x, y, X, Y) => shot(x, y, Math.atan2(Y - y, X - x));

const SETUP = {
  ellisse: {
    start: shot(0.55, 0.1, 1.9),
    presets: [['Caustica ellittica', shot(0.85, 0, 1.75)], ['Caustica iperbolica', shot(0.2, 0, 1.3)], ['Per un fuoco', shot(TABLES.ellisse.foci, 0, 2.2)]],
  },
  stadio: { start: shot(0.1, 0.05, 0.62), presets: [['Quasi verticale', shot(0.1, 0, Math.PI / 2 + 0.01)], ['Obliqua', shot(0.1, 0.05, 0.62)]] },
  fungo: { start: towards(0.1, 0.5, 0.35, -0.7), presets: [['Nel cappello (regolare)', shot(0, 0.6, Math.PI)], ['Verso il gambo (caotica)', towards(0.1, 0.5, 0.2, -0.6)]] },
  elle: { start: shot(0.3, 0.25, Math.atan(1 / PHI)), presets: [['Pendenza 2/3', shot(0.3, 0.25, Math.atan(2 / 3))], ['Pendenza 1/φ', shot(0.3, 0.25, Math.atan(1 / PHI))]] },
  sinai: { start: shot(-0.4, -0.3, 0.55), presets: [['Orizzonte infinito', shot(-0.4, 0.38, 0)], ['Contro il disco', shot(-0.4, -0.3, 0.55)]] },
};

const COOL = ['207,214,242', '150,170,228', '233,228,212', '120,150,205', '176,198,236', '140,190,205'];
const MINE = '255,221,140';
const fanColor = (k) => `hsl(${38 + k * 6}, 72%, ${74 - k * 0.5}%)`;

export class BilliardLab {
  constructor() {
    this.open = false;
    this.id = 'ellisse';
    this.fan = false;
    this.playing = true;
    this.fast = false;
    this.showCaustic = true;
    this.unfold = false;
    this.particles = [];
    this.orbits = [];
    this.frame = 0;
    this.root = $('billiards');
    this.tableBox = $('bill-table');
    this.mapBox = $('bill-map');
    this.canvas = $('bill-canvas');
    this.map = $('bill-map-canvas');
    this.bindControls();
    this.bindGestures();
    const observer = new ResizeObserver(() => this.open && this.resize());
    observer.observe(this.tableBox);
    observer.observe(this.mapBox);
  }

  get table() { return TABLES[this.id]; }

  show() {
    this.open = true;
    this.root.hidden = false;
    this.playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.setSheet(false);
    this.select(this.id);
    this.resize();
    this.run();
  }

  hide() {
    this.open = false;
    this.root.hidden = true;
    this.aim = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  setSheet(visible) {
    $('bill-sheet').hidden = !visible;
    $('bill-info').setAttribute('aria-expanded', String(visible));
  }

  /* ───────────── lanci e mappa ───────────── */

  select(id) {
    this.id = id;
    this.unfold = false;
    this.fillMap();
    this.launch(SETUP[id].start, false);
    this.buildPresets();
    this.buildSheet();
    this.sync();
  }

  /** Ritratto iniziale della mappa: qualche orbita con condizioni ben sparse. */
  fillMap() {
    this.orbits = Array.from({ length: 18 }, (_, i) => {
      const orbit = { color: COOL[i % COOL.length], points: [], size: 1 };
      let state = fromBirkhoff(this.table, ((i + 1) * PHI) % 1, -0.94 + (1.88 * (i + 0.5)) / 18);
      for (let n = 0; n < 420; n++) {
        state = nextCollision(this.table, state);
        if (state.miss) break;
        orbit.points.push(state.s, state.p);
      }
      return orbit;
    });
    this.drawMap();
  }

  launch(start, redraw = true) {
    this.start = start;
    const angle = Math.atan2(start.vy, start.vx);
    const count = this.fan && !this.unfold ? 30 : 1;
    this.particles = Array.from({ length: count }, (_, k) => {
      const state = shot(start.x, start.y, angle + k * 1e-4);
      return { state, hit: nextCollision(this.table, state), piece: 0, along: 0, trail: [], copy: [1, 0, 1, 0], copies: [[1, 0, 1, 0]], color: count > 1 ? fanColor(k) : `rgb(${MINE})` };
    });
    this.mine = { color: MINE, points: [], size: 2.2 };
    this.orbits = this.orbits.filter((o) => o.size === 1 || o.points.length).slice(-24);
    this.orbits.push(this.mine);
    this.camera = null;
    this.clock = 0;
    if (redraw) this.drawMap();
    this.drawTable();
    this.describe();
  }

  /** Avanza una particella di `distance`, registrando gli urti. */
  advance(particle, distance, index) {
    for (let guard = 0; distance > 0 && guard < 80; guard++) {
      const piece = particle.hit.path[particle.piece];
      if (!piece) return;
      const length = Math.hypot(piece[2] - piece[0], piece[3] - piece[1]);
      if (particle.along + distance < length) {
        particle.along += distance;
        return;
      }
      distance -= length - particle.along;
      particle.trail.push({ piece, copy: particle.copy });
      if (particle.trail.length > 46) particle.trail.shift();
      particle.piece++;
      particle.along = 0;
      if (particle.piece < particle.hit.path.length) continue;
      const hit = particle.hit;
      if (!hit.miss) {
        if (index === 0) this.plot(hit);
        if (this.id === 'elle') {
          particle.copy = unfoldStep(this.table, particle.copy, hit.wall);
          particle.copies.push(particle.copy);
          if (particle.copies.length > 16) particle.copies.shift();
        }
      }
      particle.state = hit;
      particle.hit = nextCollision(this.table, hit);
      particle.piece = 0;
    }
  }

  position(particle) {
    const piece = particle.hit.path[particle.piece];
    const k = particle.along / (Math.hypot(piece[2] - piece[0], piece[3] - piece[1]) || 1);
    return [piece[0] + k * (piece[2] - piece[0]), piece[1] + k * (piece[3] - piece[1])];
  }

  plot(hit) {
    if (this.mine.points.length > 12000) this.mine.points.splice(0, 2);
    this.mine.points.push(hit.s, hit.p);
    const g = this.map.getContext('2d');
    this.mapDot(g, hit.s, hit.p, MINE, this.mine.size);
  }

  mapDot(g, s, p, color, size) {
    const k = this.scale * size;
    g.fillStyle = `rgba(${color},${size > 1 ? 0.98 : 0.6})`;
    g.fillRect(s * this.map.width - k / 2, ((1 - p) / 2) * this.map.height - k / 2, k, k);
  }

  drawMap() {
    if (!this.open || !this.map.width) return;
    const g = this.map.getContext('2d');
    const { width: w, height: h } = this.map;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(196,165,107,0.22)';
    g.lineWidth = this.scale;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    for (const wall of this.table.walls.slice(1)) {
      const x = (wall.offset / this.table.perimeter) * w;
      g.moveTo(x, 0);
      g.lineTo(x, h);
    }
    g.stroke();
    if (this.id === 'fungo') {
      const cap = this.table.walls[3];
      const [a, b] = [cap.offset, cap.offset + cap.length].map((l) => (l / this.table.perimeter) * w);
      g.strokeStyle = 'rgba(255,157,122,0.85)';
      g.setLineDash([5 * this.scale, 4 * this.scale]);
      g.beginPath();
      for (const p of [this.table.stem, -this.table.stem]) {
        g.moveTo(a, ((1 - p) / 2) * h);
        g.lineTo(b, ((1 - p) / 2) * h);
      }
      g.stroke();
      g.setLineDash([]);
    }
    for (const orbit of this.orbits) {
      for (let i = 0; i < orbit.points.length; i += 2) this.mapDot(g, orbit.points[i], orbit.points[i + 1], orbit.color, orbit.size);
    }
  }

  /* ───────────── disegno del tavolo ───────────── */

  resize() {
    this.scale = Math.min(window.devicePixelRatio || 1, 2);
    for (const [canvas, box] of [[this.canvas, this.tableBox], [this.map, this.mapBox]]) {
      const [w, h] = [Math.round(box.clientWidth * this.scale), Math.round(box.clientHeight * this.scale)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    this.drawMap();
    this.drawTable();
  }

  /** Trasformazione mondo → pixel del canvas del tavolo. */
  frameOfView() {
    const { width: w, height: h } = this.canvas;
    let [x0, y0, x1, y1] = this.table.box;
    let k;
    let cx = (x0 + x1) / 2;
    let cy = (y0 + y1) / 2;
    if (this.unfold && this.camera) {
      [cx, cy] = this.camera;
      k = Math.min(w, h) / 7;
    } else {
      k = Math.min((w - 20 * this.scale) / (x1 - x0), (h - 20 * this.scale) / (y1 - y0));
    }
    return {
      k,
      X: (x) => w / 2 + (x - cx) * k,
      Y: (y) => h / 2 - (y - cy) * k,
      world: (px, py) => [cx + (px - w / 2) / k, cy - (py - h / 2) / k],
    };
  }

  outline(g, view, copy = [1, 0, 1, 0]) {
    const { table } = this;
    const X = (x) => view.X(copy[0] * x + copy[1]);
    const Y = (y) => view.Y(copy[2] * y + copy[3]);
    g.beginPath();
    if (table.torus) {
      g.rect(view.X(-0.5), view.Y(0.5), view.k, view.k);
      return;
    }
    table.walls.forEach((wall, i) => {
      if (wall.type === 'seg') {
        if (!i) g.moveTo(X(wall.p[0]), Y(wall.p[1]));
        g.lineTo(X(wall.q[0]), Y(wall.q[1]));
      } else if (wall.type === 'arc') g.arc(X(wall.c[0]), Y(wall.c[1]), wall.r * view.k, -wall.from, -wall.to, true);
      else g.ellipse(X(0), Y(0), wall.a * view.k, wall.b * view.k, 0, 0, TAU);
    });
    g.closePath();
  }

  drawTable() {
    if (!this.open || !this.canvas.width || !this.particles.length) return;
    const g = this.canvas.getContext('2d');
    const { width: w, height: h } = this.canvas;
    const unit = this.scale;
    const lead = this.particles[0];
    if (this.unfold) {
      const [x, y] = this.position(lead);
      const at = [lead.copy[0] * x + lead.copy[1], lead.copy[2] * y + lead.copy[3]];
      this.camera = this.camera ? this.camera.map((c, i) => c + (at[i] - c) * 0.08) : at;
    }
    const view = this.frameOfView();
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    const paint = (copy, alpha) => {
      this.outline(g, view, copy);
      g.fillStyle = `rgba(66,79,128,${0.16 * alpha})`;
      g.fill();
      g.strokeStyle = `rgba(196,165,107,${alpha})`;
      g.lineWidth = 1.4 * unit;
      if (this.table.torus) g.setLineDash([6 * unit, 6 * unit]); // lati identificati
      g.stroke();
      g.setLineDash([]);
    };
    if (this.unfold) lead.copies.forEach((copy, i) => paint(copy, 0.25 + (0.75 * (i + 1)) / lead.copies.length));
    else paint(undefined, 0.95);

    if (this.table.torus) {
      g.beginPath();
      g.arc(view.X(0), view.Y(0), this.table.radius * view.k, 0, TAU);
      g.fillStyle = 'rgba(196,165,107,0.2)';
      g.fill();
      g.strokeStyle = '#c4a56b';
      g.lineWidth = 1.4 * unit;
      g.stroke();
    }
    if (this.id === 'ellisse') this.drawFoci(g, view, lead);

    const map = (copy, x, y) => (this.unfold ? [view.X(copy[0] * x + copy[1]), view.Y(copy[2] * y + copy[3])] : [view.X(x), view.Y(y)]);
    const many = this.particles.length > 1;
    for (const particle of this.particles) {
      const [x, y] = this.position(particle);
      const now = particle.hit.path[particle.piece];
      const pieces = [{ piece: [now[0], now[1], x, y], copy: particle.copy }, ...[...particle.trail].reverse()];
      // scia: nel ventaglio corta, da soli lunga e via via più tenue
      let budget = many ? 0.3 : Infinity;
      g.strokeStyle = particle.color;
      g.lineWidth = (many ? 1.1 : 1.3) * unit;
      for (let i = 0; i < pieces.length && budget > 0; i++) {
        let [x1, y1, x2, y2] = pieces[i].piece;
        const length = Math.hypot(x2 - x1, y2 - y1);
        if (length > budget) [x1, y1] = [x2 + ((x1 - x2) * budget) / length, y2 + ((y1 - y2) * budget) / length];
        budget -= length;
        g.globalAlpha = many ? 0.6 : Math.max(0.07, 0.95 - i * 0.022);
        g.beginPath();
        g.moveTo(...map(pieces[i].copy, x1, y1));
        g.lineTo(...map(pieces[i].copy, x2, y2));
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = particle.color;
      g.beginPath();
      g.arc(...map(particle.copy, x, y), (many ? 2.6 : 4) * unit, 0, TAU);
      g.fill();
    }
    if (this.aim) {
      const { from, to } = this.aim;
      g.strokeStyle = '#ff9d7a';
      g.lineWidth = 1.6 * unit;
      g.beginPath();
      g.moveTo(view.X(from[0]), view.Y(from[1]));
      g.lineTo(view.X(to[0]), view.Y(to[1]));
      g.stroke();
      g.beginPath();
      g.arc(view.X(from[0]), view.Y(from[1]), 4 * unit, 0, TAU);
      g.stroke();
    }
  }

  drawFoci(g, view, lead) {
    const f = this.table.foci;
    g.fillStyle = '#c4a56b';
    for (const x of [-f, f]) {
      g.beginPath();
      g.arc(view.X(x), view.Y(0), 3 * this.scale, 0, TAU);
      g.fill();
    }
    if (!this.showCaustic || this.fan) return;
    const conic = caustic(this.table, lead.state);
    if (conic.type === 'fuochi') return;
    g.save();
    this.outline(g, view);
    g.clip();
    g.strokeStyle = 'rgba(255,157,122,0.85)';
    g.lineWidth = 1.2 * this.scale;
    if (conic.type === 'ellisse') {
      g.beginPath();
      g.ellipse(view.X(0), view.Y(0), conic.a * view.k, conic.b * view.k, 0, 0, TAU);
      g.stroke();
    } else {
      for (const side of [1, -1]) {
        g.beginPath();
        for (let t = -3; t <= 3; t += 0.05) g[t === -3 ? 'moveTo' : 'lineTo'](view.X(side * conic.a * Math.cosh(t)), view.Y(conic.b * Math.sinh(t)));
        g.stroke();
      }
    }
    g.restore();
  }

  /* ───────────── ciclo ───────────── */

  run() {
    cancelAnimationFrame(this.frame);
    let last = 0;
    const tick = (now) => {
      if (!this.open) return;
      this.frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      if (!this.playing || this.aim) return;
      const distance = dt * (this.fast ? 4.5 : 1.1);
      this.particles.forEach((particle, i) => this.advance(particle, distance, i));
      this.drawTable();
      this.clock += dt;
      if (this.clock > 0.25) {
        this.clock = 0;
        this.describe();
      }
    };
    this.frame = requestAnimationFrame(tick);
  }

  /* ───────────── testi e controlli ───────────── */

  /** La massima distanza delle particelle del ventaglio dalla prima (sul toro, la più breve). */
  spread() {
    const [x0, y0] = this.position(this.particles[0]);
    const short = (d) => (this.table.torus ? d - Math.round(d) : d);
    return Math.max(...this.particles.map((p) => {
      const [x, y] = this.position(p);
      return Math.hypot(short(x - x0), short(y - y0));
    }));
  }

  describe() {
    const { state, hit } = this.particles[0];
    let message = '';
    if (this.particles.length > 1) {
      const d = this.spread();
      message = `Trenta palline, angoli sfalsati di 10<sup>−4</sup>. Distanza massima ora: <span class="math">${it(d, d < 0.01 ? 4 : 2)}</span>.`;
    } else if (this.id === 'ellisse') {
      const conic = caustic(this.table, state);
      message = conic.type === 'fuochi'
        ? '<span class="math"><i>M</i><sub>1</sub><i>M</i><sub>2</sub> = 0</span>: passa per i fuochi, è sulla separatrice.'
        : `<span class="math"><i>M</i><sub>1</sub><i>M</i><sub>2</sub> = ${it(conic.P, 3)}</span>: le corde sono tangenti a ${conic.type === 'ellisse' ? 'un’ellisse' : 'un’iperbole'} confocale.`;
    } else if (this.id === 'fungo') {
      const M = Math.abs(state.x * state.vy - state.y * state.vx);
      message = state.y >= -1e-9 && M > this.table.stem
        ? `<span class="math">|<i>M</i>| = ${it(M)} > <i>w</i> = ${it(this.table.stem)}</span>: resta nel cappello per sempre.`
        : `Può imboccare il gambo: è nel mare caotico (<span class="math"><i>w</i> = ${it(this.table.stem)}</span>).`;
    } else if (this.id === 'elle') {
      message = this.unfold
        ? 'Il tavolo si riflette, la traiettoria no: è una retta.'
        : `Quattro sole direzioni, di pendenza <span class="math">±${it(Math.abs(state.vy / state.vx), 3)}</span>.`;
    } else if (this.id === 'sinai') {
      message = hit.miss ? 'In questa direzione non incontra mai il disco: orizzonte infinito.' : 'I lati opposti sono incollati. A ogni urto col disco i raggi vicini si aprono.';
    } else {
      message = 'Trascina sul tavolo per lanciare, o tocca un punto della mappa.';
    }
    const box = $('bill-readout');
    if (box.innerHTML !== message) box.innerHTML = message;
  }

  sync() {
    for (const button of $('bill-tables').children) button.setAttribute('aria-pressed', String(button.dataset.table === this.id));
    $('bill-fan').setAttribute('aria-pressed', String(this.fan));
    $('bill-fast').setAttribute('aria-pressed', String(this.fast));
    $('bill-play').textContent = this.playing ? 'Pausa' : 'Avvia';
    const special = $('bill-special');
    special.hidden = this.id !== 'ellisse' && this.id !== 'elle';
    special.textContent = this.id === 'elle' ? 'Srotola' : 'Caustica';
    special.setAttribute('aria-pressed', String(this.id === 'elle' ? this.unfold : this.showCaustic));
  }

  buildPresets() {
    $('bill-presets').replaceChildren(...SETUP[this.id].presets.map(([label, state]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.textContent = label;
      button.addEventListener('click', () => this.launch(state));
      return button;
    }));
  }

  buildSheet() {
    const sheet = SHEETS[this.id];
    $('bill-sheet-title').textContent = sheet.title;
    $('bill-sheet-body').innerHTML = `
      <h3>La sfida</h3><p>${sheet.challenge}</p>
      <h3>L’idea chiave</h3><p>${sheet.idea}</p>
      <h3>Sotto il cofano</h3><p>${sheet.hood}</p>
      <p>La mappa di Birkhoff registra a ogni urto il punto <i>s</i> del bordo e cos φ dell’angolo con la tangente: in queste coordinate l’area d<i>s</i> d(cos φ) si conserva.</p>
      <h3>Per approfondire</h3><ul class="refs">${sheet.refs.map((r) => `<li>${r}</li>`).join('')}</ul>`;
    $('bill-sheet-body').scrollTop = 0;
  }

  bindControls() {
    $('bill-tables').replaceChildren(...Object.values(TABLES).map((table) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.textContent = table.name;
      button.dataset.table = table.id;
      button.addEventListener('click', () => this.id !== table.id && this.select(table.id));
      return button;
    }));
    const toggle = (id, action) => $(id).addEventListener('click', () => { action(); this.sync(); });
    toggle('bill-fan', () => {
      this.fan = !this.fan;
      this.unfold = false;
      this.launch(this.start);
    });
    toggle('bill-play', () => { this.playing = !this.playing; });
    toggle('bill-fast', () => { this.fast = !this.fast; });
    toggle('bill-special', () => {
      if (this.id === 'elle') {
        this.unfold = !this.unfold;
        if (this.unfold) this.fan = false;
        this.launch(this.start);
      } else {
        this.showCaustic = !this.showCaustic;
        this.drawTable();
      }
    });
    $('bill-clear').addEventListener('click', () => {
      this.orbits = [];
      this.mine = { color: MINE, points: [], size: 2.2 };
      this.orbits.push(this.mine);
      this.drawMap();
    });
    $('bill-refill').addEventListener('click', () => {
      this.fillMap();
      this.launch(this.start);
    });
    $('bill-info').addEventListener('click', () => this.setSheet($('bill-sheet').hidden));
    $('bill-sheet-close').addEventListener('click', () => this.setSheet(false));
  }

  bindGestures() {
    const at = (e) => {
      const box = this.canvas.getBoundingClientRect();
      return this.frameOfView().world((e.clientX - box.left) * this.scale, (e.clientY - box.top) * this.scale);
    };
    this.tableBox.addEventListener('pointerdown', (e) => {
      if (this.unfold || e.button !== 0) return;
      const from = at(e);
      if (!this.table.inside(...from)) return;
      this.tableBox.setPointerCapture(e.pointerId);
      this.aim = { id: e.pointerId, from, to: from, x: e.clientX, y: e.clientY, dragged: false };
      this.drawTable();
    });
    this.tableBox.addEventListener('pointermove', (e) => {
      if (this.aim?.id !== e.pointerId) return;
      this.aim.to = at(e);
      this.aim.dragged ||= Math.hypot(e.clientX - this.aim.x, e.clientY - this.aim.y) > 12;
      this.drawTable();
    });
    const release = (e) => {
      if (this.aim?.id !== e.pointerId) return;
      const { from, to, dragged } = this.aim;
      this.aim = null;
      if (e.type !== 'pointerup') return this.drawTable();
      // un tocco sposta la partenza e tiene la direzione; un trascinamento la sceglie
      this.launch(dragged ? towards(...from, ...to) : { x: from[0], y: from[1], vx: this.start.vx, vy: this.start.vy });
    };
    this.tableBox.addEventListener('pointerup', release);
    this.tableBox.addEventListener('pointercancel', release);
    this.mapBox.addEventListener('click', (e) => {
      const box = this.map.getBoundingClientRect();
      const s = clamp((e.clientX - box.left) / box.width, 0, 0.9999);
      const p = clamp(1 - (2 * (e.clientY - box.top)) / box.height, -0.995, 0.995);
      this.launch(fromBirkhoff(this.table, s, p));
    });
  }
}
