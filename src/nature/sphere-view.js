/** Pettinare il mondo: venti sulla sfera (palla pelosa), la ciambella, e i gemelli agli antipodi. */
import { Lab, it } from '../dynamics/lab.js';
import { onDrag } from '../ui/raster.js';
import { wind, rotation, oneTuft, calm, weather, twins, fibonacciSphere, random } from './sphere.js';

const SHEET = {
  title: 'C’è sempre un posto senza vento',
  challenge: 'Immagina di pettinare una palla coperta di peli, senza creare righe né ciuffi. Oppure: può esistere un istante in cui il vento soffia <b>ovunque</b> sulla Terra? Cambia vento quante volte vuoi e cerca di far sparire tutti i punti di calma.',
  idea: 'Non si può. Su una sfera ogni vento liscio ha almeno un punto in cui è zero. Di più: se conti <b>+1</b> per ogni vortice (o sorgente, o pozzo) e <b>−1</b> per ogni sella, la somma fa sempre <b>2</b>. Una ciambella invece si pettina benissimo. E c’è un fatto gemello: in ogni istante esistono due punti agli antipodi con la stessa temperatura e la stessa pressione.',
  hood: [
    '<em>Palla pelosa</em> (Poincaré, Brouwer): ogni campo di vettori tangente continuo su S<sup>2</sup> si annulla in almeno un punto.',
    '<em>Poincaré–Hopf.</em> Se gli zeri sono isolati, la somma dei loro indici è la caratteristica di Eulero della superficie: χ = 2 per la sfera, χ = 0 per il toro.',
    '<em>Borsuk–Ulam.</em> Per ogni funzione continua <i>f</i>: S<sup>2</sup> → <b>R</b><sup>2</sup> esiste <i>x</i> con <i>f</i>(<i>x</i>) = <i>f</i>(−<i>x</i>). Qui <i>f</i> = (temperatura, pressione).',
    '<em>Cosa fa l’app.</em> Il vento e il meteo sono polinomi con coefficienti a caso, non dati veri. Gli zeri sono trovati col metodo di Newton da 400 punti di partenza. Sulla Terra reale il teorema riguarda il vento orizzontale.',
  ],
  refs: [
    'J. Milnor, <i>Topology from the Differentiable Viewpoint</i>, Princeton University Press.',
    'J. Matoušek, <i>Using the Borsuk–Ulam Theorem</i>, Springer, 2003.',
  ],
};

const MODES = ['Vento a caso', 'Tutti in giro', 'Un ciuffo solo', 'La ciambella', 'Gemelli agli antipodi'];
const DOTS = 900;
const TAIL = 18;
const GOLD = '#f3d27c';
const BLUE = '#7ec4e8';

export class SphereLab extends Lab {
  constructor() {
    super({ id: 'pettine', title: 'Pettinare il mondo', formula: 'Σ indici = χ(S<sup>2</sup>) = 2', sheet: SHEET, parent: '#/frattali' });
    this.root.classList.add('wrap-rows', 'stack');
    this.globe = this.panel('panel--section panel--wide panel--cloud', 'Il globo: trascina per girarlo');
    this.chart = this.panel('panel--section panel--plot panel--chart', 'Il planisfero: tocca per portare quel punto davanti');
    this.modes = this.row('Che cosa guardare', MODES.map((name, i) => [name, () => this.setMode(i)]));
    this.readout = this.readoutBox();
    this.yaw = 0.4;
    this.pitch = 0.45;
    this.seed = 1;
    onDrag(this.globe.canvas, (p, phase) => {
      if (phase === 'move' && this.last) {
        this.yaw += (p[0] - this.last[0]) * 0.007;
        this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + (p[1] - this.last[1]) * 0.007));
        this.dirty = true;
      }
      this.last = phase === 'end' ? null : p;
    });
    onDrag(this.chart.canvas, ([x, y]) => {
      this.face(this.unproject(x, y));
    });
    this.mode = 0;
  }

  onShow() {
    this.setMode(this.mode);
  }

  setMode(i) {
    if (i === 0 && this.mode === 0 && this.field) this.seed++;
    this.mode = i;
    this.modes.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    this.zeros = [];
    this.pairs = [];
    this.field = [wind(this.seed), rotation, oneTuft, null, null][i];
    if (i === 4) {
      this.sky = weather(this.seed++);
      this.pairs = twins(this.sky);
      const x = this.pairs[0];
      const t = this.sky.temperature(x);
      const p = this.sky.pressure(x);
      this.readout.textContent = `I due punti cerchiati sono opposti e hanno entrambi ${it(t, 1)} °C e ${it(p, 0)} hPa. Premi di nuovo per un altro meteo.`;
      this.face(x);
    } else if (i === 3) {
      this.readout.textContent = 'La ciambella si pettina senza problemi: il vento gira ovunque e non si ferma mai.';
    } else {
      /* lo zero del ciuffo unico è degenere: Newton non lo tratta bene, ed è noto in forma esatta */
      this.zeros = i === 2 ? [{ x: [0, 0, -1], index: 2 }] : calm(this.field);
      const up = this.zeros.filter((z) => z.index > 0).length;
      const down = this.zeros.length - up;
      this.readout.textContent = i === 2
        ? 'Un solo punto di calma, al polo sud: ha indice 2 da solo. Meno di un punto non si può.'
        : `Punti di calma: ${up} in oro (+1)${down ? ` e ${down} selle in azzurro (−1)` : ''}. Somma: ${up - down}.${i === 0 ? ' Premi ancora: il conto torna sempre.' : ''}`;
      if (this.zeros.length) this.face(this.zeros[0].x);
    }
    this.chart.box.hidden = i === 3;
    this.spawn();
    if (this.open) this.resize();
    this.dirty = true;
  }

  face([x, y, z]) {
    /* porta il punto verso chi guarda, un po’ di lato */
    this.yaw = Math.atan2(x, y) + Math.PI + 0.25;
    this.pitch = Math.max(-1.2, Math.min(1.2, Math.asin(z))) ;
    this.dirty = true;
  }

  spawn() {
    const next = random(77);
    this.dots = fibonacciSphere(DOTS).map((x) => ({ x, trail: [x], age: (next() + 1) * 2 }));
    this.home = fibonacciSphere(DOTS);
    this.clock = 0;
    /* la prima immagine ha già le scie */
    for (let k = 0; k < TAIL; k++) this.advance(0.05);
  }

  advance(dt) {
    if (!this.field) return;
    this.dots.forEach((d, i) => {
      d.age += dt;
      if (d.age > 4) {
        d.age = 0;
        d.x = this.home[i];
        d.trail = [d.x];
      }
      const v = this.field(d.x);
      const speed = Math.hypot(...v);
      /* la velocità disegnata cresce piano con quella vera, perché si veda anche il vento debole */
      const k = speed > 0 ? (dt * 0.8 * Math.sqrt(speed)) / speed : 0;
      const p = d.x.map((c, j) => c + k * v[j]);
      const n = Math.hypot(...p);
      d.x = p.map((c) => c / n);
      d.trail.push(d.x);
      if (d.trail.length > TAIL) d.trail.shift();
    });
  }

  tick(dt) {
    if (this.playing) {
      this.clock += dt;
      this.advance(dt);
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  /* coordinate di vista: a destra, in alto, verso chi guarda */
  view([x, y, z]) {
    const a = x * Math.cos(this.yaw) - y * Math.sin(this.yaw);
    const b = x * Math.sin(this.yaw) + y * Math.cos(this.yaw);
    return [a, z * Math.cos(this.pitch) + b * Math.sin(this.pitch), z * Math.sin(this.pitch) - b * Math.cos(this.pitch)];
  }

  /* planisfero: longitudine e latitudine */
  flat([x, y, z]) {
    const { width, height } = this.chart.canvas;
    return [((Math.atan2(y, x) / (2 * Math.PI)) + 0.5) * width, (0.5 - Math.asin(Math.max(-1, Math.min(1, z))) / Math.PI) * height];
  }

  unproject(px, py) {
    const { width, height } = this.chart.canvas;
    const lon = (px / width - 0.5) * 2 * Math.PI;
    const lat = (0.5 - py / height) * Math.PI;
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  }

  ring(g, [x, y], colour, r) {
    g.strokeStyle = colour;
    g.lineWidth = 2.2 * this.scale;
    g.beginPath();
    g.arc(x, y, r * this.scale, 0, 2 * Math.PI);
    g.stroke();
  }

  draw() {
    this.dirty = false;
    if (this.mode === 3) return this.drawDoughnut();
    const { g, canvas } = this.globe;
    const { width, height } = canvas;
    const R = Math.min(width, height) * 0.43;
    const at = (p) => {
      const [a, b, c] = this.view(p);
      return [width / 2 + a * R, height / 2 - b * R, c];
    };
    g.clearRect(0, 0, width, height);
    const shade = g.createRadialGradient(width / 2 - R * 0.35, height / 2 - R * 0.4, R * 0.1, width / 2, height / 2, R);
    shade.addColorStop(0, '#1c2746');
    shade.addColorStop(1, '#0a0f20');
    g.fillStyle = shade;
    g.beginPath();
    g.arc(width / 2, height / 2, R, 0, 2 * Math.PI);
    g.fill();

    const chart = this.chart.canvas;
    const c = this.chart.g;
    c.clearRect(0, 0, chart.width, chart.height);

    if (this.mode === 4) this.drawWeather(g, at);
    else {
      g.lineCap = 'round';
      g.lineWidth = 1.3 * this.scale;
      for (let band = 0; band < 3; band++) {
        g.strokeStyle = `rgba(241,234,219,${0.18 + band * 0.3})`;
        g.beginPath();
        c.strokeStyle = g.strokeStyle;
        c.lineWidth = this.scale;
        c.beginPath();
        for (const { trail } of this.dots) {
          const start = Math.floor((band * (trail.length - 1)) / 3);
          const end = Math.floor(((band + 1) * (trail.length - 1)) / 3);
          for (let i = start; i < end; i++) {
            const [p, q] = [at(trail[i]), at(trail[i + 1])];
            if (p[2] > 0 && q[2] > 0) {
              g.moveTo(p[0], p[1]);
              g.lineTo(q[0], q[1]);
            }
            const [m, n] = [this.flat(trail[i]), this.flat(trail[i + 1])];
            if (Math.abs(m[0] - n[0]) < chart.width / 2) {
              c.moveTo(...m);
              c.lineTo(...n);
            }
          }
        }
        g.stroke();
        c.stroke();
      }
    }
    for (const { x, index } of this.zeros) {
      const p = at(x);
      if (p[2] > 0) this.ring(g, p, index > 0 ? GOLD : BLUE, 9);
      this.ring(c, this.flat(x), index > 0 ? GOLD : BLUE, 6);
    }
  }

  drawWeather(g, at) {
    const s = this.scale;
    const colour = (x) => {
      /* blu freddo, avorio mite, rosso caldo */
      const u = Math.max(-1, Math.min(1, (this.sky.temperature(x) - 14) / 15));
      const end = u < 0 ? [45, 92, 170] : [186, 70, 62];
      return `rgb(${[214, 204, 176].map((m, i) => Math.round(m + (end[i] - m) * Math.abs(u)))})`;
    };
    for (const x of (this.cloud ??= fibonacciSphere(4200))) {
      const p = at(x);
      if (p[2] <= 0) continue;
      g.fillStyle = colour(x);
      g.fillRect(p[0] - 6 * s, p[1] - 6 * s, 12 * s, 12 * s);
    }
    const c = this.chart.g;
    const { width, height } = this.chart.canvas;
    const cell = Math.ceil(width / 90);
    for (let i = 0; i < width; i += cell) {
      for (let j = 0; j < height; j += cell) {
        c.fillStyle = colour(this.unproject(i + cell / 2, j + cell / 2));
        c.fillRect(i, j, cell, cell);
      }
    }
    this.pairs.forEach((x, k) => {
      for (const y of [x, x.map((v) => -v)]) {
        const p = at(y);
        if (p[2] > 0) this.ring(g, p, k ? 'rgba(7,10,19,0.55)' : '#070a13', 9);
        this.ring(c, this.flat(y), k ? 'rgba(7,10,19,0.55)' : '#070a13', 6);
      }
    });
  }

  drawDoughnut() {
    const { g, canvas } = this.globe;
    const { width, height } = canvas;
    const size = Math.min(width, height) * 0.3;
    const at = (u, v) => {
      const r = 1 + 0.45 * Math.cos(v);
      const [a, b, c] = this.view([r * Math.cos(u), r * Math.sin(u), 0.45 * Math.sin(v)]);
      return [width / 2 + a * size, height / 2 - b * size, c];
    };
    g.clearRect(0, 0, width, height);
    g.lineCap = 'round';
    g.lineWidth = 1.5 * this.scale;
    const t = this.clock * 0.35;
    for (let j = 0; j < 22; j++) {
      const v = (2 * Math.PI * j) / 22;
      for (let k = 0; k < 14; k++) {
        const u = (2 * Math.PI * (k + j * 0.37)) / 14 + t;
        let previous = at(u, v + 0.3 * Math.sin(u));
        for (let i = 1; i <= 6; i++) {
          const w = u + i * 0.045;
          const p = at(w, v + 0.3 * Math.sin(w));
          const front = Math.max(0, Math.min(1, (p[2] + 0.6) / 1.4));
          g.strokeStyle = `rgba(241,234,219,${(0.08 + 0.75 * front) * (i / 6)})`;
          g.beginPath();
          g.moveTo(previous[0], previous[1]);
          g.lineTo(p[0], p[1]);
          g.stroke();
          previous = p;
        }
      }
    }
  }
}
