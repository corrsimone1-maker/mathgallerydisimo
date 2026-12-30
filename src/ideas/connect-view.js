/** Collega A–A, B–B, C–C: si disegna col dito, oppure si stira il piano finché le linee sono dritte. */
import { Lab, it } from '../dynamics/lab.js';
import { fitRect, onDrag } from '../ui/raster.js';
import { BOX, LEVELS, forward, inverse, image, pairs, segments, cross, extend, distance } from './connect.js';

const SHEET = {
  title: 'Stirare il piano',
  challenge: 'Collega A con A, B con B e C con C con tre linee che non si toccano, senza uscire dal riquadro. Le strade dritte si incrociano. Come si fa?',
  idea: 'Invece di cercare le linee, cambia il disegno. Pensa il piano come un foglio di gomma e stiralo, senza strappare e senza incollare, finché le lettere uguali sono una sopra l’altra: lì bastano tre segmenti. Poi lascia tornare la gomma com’era. Le linee si piegano, ma due linee che non si toccavano continuano a non toccarsi.',
  hood: [
    '<em>Omeomorfismi.</em> La deformazione è una funzione <i>φ</i> del piano in sé, continua, invertibile e con inversa continua. Se i segmenti <i>σ<sub>i</sub></i> sono disgiunti, anche le curve <i>φ</i><sup>−1</sup>(<i>σ<sub>i</sub></i>) lo sono, perché <i>φ</i><sup>−1</sup> non manda mai due punti diversi nello stesso punto. E uniscono le lettere giuste, perché <i>φ</i> le porta agli estremi dei segmenti.',
    '<em>Le mosse.</em> Ognuna è una mezza torsione: in coordinate polari attorno a un centro, (<i>r</i>, <i>θ</i>) ↦ (<i>r</i>, <i>θ</i> + <i>α</i>(<i>r</i>)), con <i>α</i> = ±π vicino al centro e 0 lontano. Scambia due lettere e lascia fermo il bordo. Il determinante jacobiano vale 1: le aree si conservano, quindi dove la gomma si allunga in una direzione si stringe nell’altra.',
    '<em>Trecce.</em> Le mezze torsioni che scambiano punti vicini sono i generatori del gruppo delle trecce di Artin, visto come gruppo delle classi di mappe del disco con punti marcati. Componendone poche nascono già linee lunghissime.',
    '<em>Si può sempre.</em> In una superficie connessa si possono portare dei punti interni distinti in altrettanti punti scelti a piacere con un diffeomorfismo: qualunque sia la posizione delle sei lettere nel riquadro, il trucco funziona.',
    '<em>Quando non si può.</em> Se le lettere stanno sul bordo nell’ordine A, B, A, B, la linea fra le due A separa il riquadro e le due B restano da parti opposte (teorema della curva di Jordan). Una deformazione del riquadro in sé non cambia l’ordine dei punti sul bordo, se non invertendo il verso, quindi non aiuta.',
  ],
  refs: [
    'B. Farb, D. Margalit, <i>A Primer on Mapping Class Groups</i>, Princeton University Press, 2012 (cap. 9).',
    'E. Artin, <i>Theory of braids</i>, Annals of Mathematics 48 (1947), 101–126.',
    'J. Milnor, <i>Topology from the Differentiable Viewpoint</i>, 1965 (lemma di omogeneità, § 4).',
  ],
};

const NAMES = ['facile', 'medio', 'diabolico', 'impossibile'];
const LABELS = ['Facile', 'Medio', 'Diabolico', 'Impossibile'];
const COLOURS = { A: '#e2b866', B: '#7cc0dc', C: '#e08a8f' };
const smooth = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* durata delle fasi del trucco, in secondi; le prime e l'ultima crescono col numero di mosse */
const PHASES = (moves) => [1.4 * moves + 0.4, 0.9, 1.3, 1.6, 1.7 * moves + 0.6];

export class ConnectLab extends Lab {
  constructor() {
    super({ id: 'collega', title: 'Collega A–A, B–B, C–C', formula: '<i>γ<sub>i</sub></i> = <i>φ</i><sup>−1</sup>(<i>σ<sub>i</sub></i>)', sheet: SHEET, parent: '#/idee' });
    this.plane = this.panel('panel--section panel--plot panel--wide', 'Il piano: unisci le lettere uguali con un dito');
    this.other = this.panel('panel--section panel--plot', 'Lo stesso piano, stirato');
    this.plane.canvas.style.touchAction = this.other.canvas.style.touchAction = 'none';
    this.plane.canvas.style.cursor = 'crosshair';
    this.levels = this.row('Livello', LABELS.map((label, i) => [label, () => this.setLevel(NAMES[i])]));
    this.row('Azioni', [
      ['Il trucco', () => this.trick()],
      ['Cancella', () => this.clear()],
    ]);
    this.stretch = this.slider('stiro', { min: 0, max: 1000, step: 1, value: 0, label: 'Quanto è stirato il piano' }, (v) => {
      this.clock = null;
      this.current = null;
      this.probe = null;
      this.setT((v / 1000) * this.level.twists.length, false);
    });
    this.readout = this.readoutBox();
    onDrag(this.plane.canvas, (p, phase) => this.pen(p, phase));
    onDrag(this.other.canvas, (p, phase) => this.look(p, phase));
    this.setLevel('medio');
  }

  setLevel(name) {
    this.name = name;
    this.level = LEVELS[name];
    this.pairs = pairs(this.level);
    this.levels.forEach((b, i) => b.setAttribute('aria-pressed', String(NAMES[i] === name)));
    this.clear();
  }

  clear() {
    this.paths = this.pairs.map(() => null);
    this.current = null;
    this.probe = null;
    this.clock = null;
    this.flash = null;
    this.solved = false;
    this.reveal = 0;
    this.setT(0);
    const last = this.level.letters.includes('C') ? 'C con C' : null;
    this.say(last ? `Unisci col dito A con A, B con B e ${last}. Le linee non si possono toccare.` : 'Unisci col dito A con A e B con B, senza uscire dal riquadro.');
  }

  say(text) {
    this.readout.textContent = text;
  }

  setT(t, move = true) {
    this.t = t;
    const share = t / this.level.twists.length;
    if (move) this.stretch.input.value = Math.round(share * 1000);
    this.stretch.output.textContent = `${Math.round(share * 100)} %`;
    this.dirty = true;
  }

  trick() {
    this.paths = this.pairs.map(() => null);
    this.current = null;
    this.probe = null;
    this.flash = null;
    this.solved = false;
    this.reveal = 0;
    this.setT(0);
    this.clock = 0;
    this.playing = true;
  }

  tick(dt) {
    if (this.flash) {
      this.flash.left -= dt;
      if (this.flash.left <= 0) this.flash = null;
      this.dirty = true;
    }
    if (this.clock !== null) {
      this.clock += dt;
      this.act();
    }
    if (this.dirty) this.draw();
  }

  /* la sequenza: stiro, fermo, segmenti, fermo, rilascio */
  act() {
    const moves = this.level.twists.length;
    const impossible = this.name === 'impossibile';
    let left = this.clock;
    const spans = PHASES(moves);
    let phase = 0;
    while (phase < spans.length && left > spans[phase]) left -= spans[phase++];
    const u = phase < spans.length ? left / spans[phase] : 1;
    /* una mossa alla volta, ciascuna con partenza e arrivo dolci */
    const eased = (share) => {
      const x = share * moves;
      const i = Math.min(moves - 1, Math.floor(x));
      return i + smooth(clamp(x - i, 0, 1));
    };
    if (phase === 0) {
      this.say('1. Stiro il piano come se fosse di gomma.');
      this.setT(eased(u));
    } else if (phase === 1) {
      this.setT(moves);
    } else if (phase === 2 || phase === 3) {
      this.say(impossible ? '2. Provo coi segmenti dritti: si incrociano anche qui. Il bordo non si è mosso.' : '2. Adesso è facile: tre segmenti dritti.');
      this.reveal = phase === 2 ? smooth(u) : 1;
      this.setT(moves);
    } else if (phase === 4) {
      this.say(impossible ? '3. Rilascio: l’incrocio resta.' : '3. Rilascio la gomma: le linee si piegano, ma non si toccano mai.');
      this.reveal = 1;
      this.setT(eased(1 - u));
    } else {
      this.clock = null;
      this.reveal = 1;
      this.solved = true;
      this.setT(0);
      this.say(impossible ? 'Non si può: le lettere sono sul bordo nell’ordine A B A B (curva di Jordan).' : 'Fatto: tre linee che non si toccano, senza averle cercate.');
    }
  }

  /* ---- coordinate ---- */

  frameOf(canvas) {
    const s = this.scale ?? 1;
    const head = 20 * s;
    const [x, y, w, h] = fitRect({ width: canvas.width, height: canvas.height - head }, 2 * BOX.x, 2 * BOX.y, 9 * s);
    const k = w / (2 * BOX.x);
    return {
      x, y: y + head, w, h, k, s,
      to: ([px, py]) => [x + (px + BOX.x) * k, y + head + (BOX.y - py) * k],
      from: ([px, py]) => [(px - x) / k - BOX.x, BOX.y - (py - y - head) / k],
    };
  }

  /* dentro il riquadro, con un filo di margine */
  inside(p) {
    const m = this.name === 'impossibile' ? 0 : 0.03;
    return [clamp(p[0], -BOX.x + m, BOX.x - m), clamp(p[1], -BOX.y + m, BOX.y - m)];
  }

  /* ---- disegno col dito ---- */

  pen(screen, phase) {
    const frame = this.frameOf(this.plane.canvas);
    const p = this.inside(frame.from(screen));
    if (phase === 'end') {
      this.probe = null;
      if (this.current) this.say(`Continua da dove ti sei fermato, fino all’altra ${this.current.letter}.`);
      this.dirty = true;
      return;
    }
    if (phase === 'start') {
      if (this.clock !== null) return;
      if (this.solved || this.t > 0) {
        this.solved = false;
        this.reveal = 0;
        this.paths = this.pairs.map(() => null);
        this.setT(0);
      }
      this.begin(p);
    } else if (this.current) this.follow(p);
    if (this.clock === null) this.probe = p;
    this.dirty = true;
  }

  begin(p) {
    const tip = this.current?.points.at(-1);
    if (tip && Math.hypot(p[0] - tip[0], p[1] - tip[1]) < 0.16) return;
    this.current = null;
    let best = null;
    this.level.points.forEach((q, i) => {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < 0.19 && (!best || d < best.d)) best = { i, d };
    });
    if (!best) return;
    const k = this.pairs.findIndex((pair) => pair.includes(best.i));
    this.paths[k] = null;
    this.current = {
      k,
      letter: this.level.letters[best.i],
      from: best.i,
      goal: this.pairs[k].find((i) => i !== best.i),
      points: [this.level.points[best.i]],
    };
    this.say(`Porta questa ${this.current.letter} fino all’altra.`);
  }

  follow(p) {
    const { points, goal, from, k } = this.current;
    const last = points.at(-1);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.018) return;
    const arrived = distance(this.level.points[goal], last, p) < 0.09;
    const end = arrived ? this.level.points[goal] : p;
    const hit = this.paths.findIndex((path, i) => i !== k && path && cross([last, end], path));
    if (hit >= 0) return this.fail(`Toccheresti la linea ${this.level.letters[this.pairs[hit][0]]}: gira al largo.`);
    if (this.level.points.some((q, i) => i !== from && i !== goal && distance(q, last, end) < 0.08)) return this.fail('Sei passato sopra un’altra lettera.');
    this.current.points = extend(points, end);
    if (!arrived) return;
    this.paths[k] = this.current.points;
    this.current = null;
    const missing = this.pairs.filter((_, i) => !this.paths[i]).map(([i]) => this.level.letters[i]);
    this.say(missing.length ? `Collegata. Manca ${missing.join(' e ')}.` : 'Ci sei riuscito. Guarda nell’altro riquadro le tue linee nel piano stirato.');
  }

  fail(reason) {
    this.flash = { points: this.current.points, left: 0.6 };
    this.current = null;
    const stuck = this.name === 'impossibile' && this.paths.some(Boolean);
    this.say(stuck ? 'Non c’è strada: la prima linea divide il riquadro, e le altre due lettere stanno da parti opposte.' : reason);
    this.dirty = true;
  }

  /* toccare il riquadro stirato mostra il punto corrispondente nel piano di partenza */
  look(screen, phase) {
    if (this.clock !== null) return;
    if (phase === 'end') this.probe = null;
    else this.probe = inverse(this.inside(this.frameOf(this.other.canvas).from(screen)), this.level);
    this.dirty = true;
  }

  /* ---- disegno ---- */

  draw() {
    if (!this.plane.canvas.width || !this.level) return;
    this.dirty = false;
    const moves = this.level.twists.length;
    const flat = this.t === 0;
    this.paint(this.plane, this.t, flat ? 'il piano' : 'il piano, stirato al ' + it((this.t / moves) * 100, 0) + ' %', true);
    this.paint(this.other, moves, 'lo stesso piano, stirato', false);
  }

  paint({ canvas, g }, t, title, main) {
    const frame = this.frameOf(canvas);
    const { to, s, k } = frame;
    const lv = this.level;
    const map = (p) => forward(p, lv, t);
    g.fillStyle = '#070a13';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = 'rgba(241,234,219,0.62)';
    g.font = `${12 * s}px system-ui, sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'top';
    /* nei riquadri stretti resta solo l’ultima parola */
    g.fillText(g.measureText(title).width < canvas.width - 16 * s ? title : title.split(' ').at(-1), 10 * s, 7 * s);

    const stroke = (points, colour, width) => {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.lineJoin = g.lineCap = 'round';
      g.beginPath();
      points.forEach((p, i) => (i ? g.lineTo(...to(p)) : g.moveTo(...to(p))));
      g.stroke();
    };
    /* la griglia è ciò che rende visibile la mappa */
    for (let i = 1; i < 20; i++) {
      const x = -BOX.x + (i / 20) * 2 * BOX.x;
      const y = -BOX.y + (i / 20) * 2 * BOX.y;
      stroke(image(map, [x, -BOX.y], [x, BOX.y], 0.03), 'rgba(196,165,107,0.27)', s);
      stroke(image(map, [-BOX.x, y], [BOX.x, y], 0.03), 'rgba(128,158,205,0.27)', s);
    }
    g.strokeStyle = 'rgba(241,234,219,0.4)';
    g.lineWidth = 1.2 * s;
    g.strokeRect(frame.x, frame.y, frame.w, frame.h);

    const width = Math.max(2.4 * s, 0.022 * k);
    const colour = (i) => COLOURS[lv.letters[i]];
    /* le linee disegnate a mano seguono la gomma */
    const carried = (points) => points.length < 2 ? points.map(map) : points.slice(1).flatMap((q, i) => image(map, points[i], q, 0.02, 1));
    if (this.clock === null) {
      this.paths.forEach((path, i) => path && stroke(carried(path), colour(this.pairs[i][0]), width));
      if (this.current) stroke(carried(this.current.points), colour(this.current.from), width);
      if (this.flash) stroke(carried(this.flash.points), `rgba(255,92,92,${Math.min(1, this.flash.left * 2)})`, width);
    }
    /* la soluzione: segmenti dritti nel piano stirato, riportati al tempo t */
    if (this.reveal > 0) {
      segments(lv).forEach(([a, b], i) => {
        const [top, low] = a[1] >= b[1] ? [a, b] : [b, a];
        const share = main ? this.reveal : 1;
        const end = [top[0] + share * (low[0] - top[0]), top[1] + share * (low[1] - top[1])];
        const back = (p) => forward(inverse(p, lv), lv, t);
        stroke(image(back, top, end, 0.018), colour(this.pairs[i][0]), width);
      });
    }

    const radius = Math.max(8.5 * s, 0.078 * k);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `600 ${radius * 1.25}px system-ui, sans-serif`;
    lv.points.forEach((q, i) => {
      const [x, y] = to(map(q));
      g.fillStyle = colour(i);
      g.beginPath();
      g.arc(x, y, radius, 0, 2 * Math.PI);
      g.fill();
      g.fillStyle = '#10131f';
      g.fillText(lv.letters[i], x, y + radius * 0.07);
    });
    /* nel livello impossibile l’incrocio è nel centro, che tutte le torsioni lasciano fermo */
    if (this.name === 'impossibile' && this.reveal >= 1) {
      g.strokeStyle = '#ff5c5c';
      g.lineWidth = 2.5 * s;
      g.beginPath();
      g.arc(...to([0, 0]), 11 * s, 0, 2 * Math.PI);
      g.stroke();
    }
    if (this.probe) {
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2 * s;
      g.beginPath();
      g.arc(...to(map(this.probe)), 7 * s, 0, 2 * Math.PI);
      g.stroke();
    }
  }
}
