/** La rotta più breve sul globo, e perché sulla carta sembra storta. */
import { Lab, it } from '../dynamics/lab.js';
import { fitRect, pointer, onDrag } from '../ui/raster.js';
import { LAND } from './land.js';
import { vector, place, mercator, inverseMercator, greatCircle, greatDistance, rhumb, rhumbDistance, unwrap } from './geodesics.js';

const SHEET = {
  title: 'Perché l’aereo passa così a nord?',
  challenge: 'Roma e New York stanno quasi alla stessa latitudine: sulla carta la strada ovvia va dritta verso ovest. Perché gli aerei invece salgono verso nord? Tocca la carta per scegliere altre destinazioni e gira il globo.',
  idea: 'Perché la carta inganna. Sulla sfera la strada più breve è un arco di <b>cerchio massimo</b>, il taglio che passa per il centro della Terra: sul globo è «dritto», sulla carta di Mercatore appare incurvato. La linea dritta sulla carta è la rotta a <b>bussola costante</b>: comoda da seguire, ma più lunga.',
  hood: [
    '<em>Geodetiche.</em> Sono le curve che, a piccoli tratti, minimizzano la lunghezza. Sulla sfera, con <i>ds</i><sup>2</sup> = <i>R</i><sup>2</sup>(<i>dφ</i><sup>2</sup> + cos<sup>2</sup><i>φ</i> <i>dλ</i><sup>2</sup>), sono i cerchi massimi.',
    '<em>Clairaut.</em> Lungo una geodetica di una superficie di rotazione il prodotto (distanza dall’asse) × (seno dell’angolo col meridiano) è costante. Sulla sfera: cos <i>φ</i> · sin <i>rotta</i> = costante, quindi l’ago della bussola va corretto di continuo.',
    '<em>Mercatore</em> (1569): <i>y</i> = <i>R</i> ln tan(π/4 + <i>φ</i>/2). Conserva gli angoli, perciò una rotta a bussola costante (lossodromia) è una retta. Il prezzo: le lunghezze sono gonfiate di 1/cos <i>φ</i>, e la Groenlandia sembra grande come l’Africa, che è circa 14 volte più estesa.',
    '<em>Nella realtà</em> contano anche i venti (la corrente a getto) e i corridoi aerei: le rotte vere si scostano dal cerchio massimo. Le distanze qui sono calcolate su una sfera di raggio 6371 km.',
  ],
  refs: ['M. P. do Carmo, <i>Differential Geometry of Curves and Surfaces</i>, Prentice-Hall, 1976, cap. 4.', 'J. P. Snyder, <i>Map Projections: A Working Manual</i>, USGS Professional Paper 1395, 1987.', 'Coste: Natural Earth (pubblico dominio).'],
};

const CITIES = { Roma: [41.9, 12.5], 'New York': [40.71, -74.01], 'Los Angeles': [34.05, -118.24], Londra: [51.51, -0.13], Tokyo: [35.68, 139.69], Santiago: [-33.45, -70.67], Sydney: [-33.87, 151.21] };
const TRIPS = [['Roma', 'New York'], ['Roma', 'Los Angeles'], ['Londra', 'Tokyo'], ['Santiago', 'Sydney']];
const TOP = 82;
const BOTTOM = -72;
const SHORT = '#f0cf7a';
const LONG = '#ff7a59';
const coasts = LAND.map((ring) => Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i + 1] / 10, ring[2 * i] / 10]));
const coastVectors = coasts.map((ring) => ring.map(vector));
const coastFlat = coasts.map(unwrap);

export class GeodesicLab extends Lab {
  constructor() {
    super({ id: 'rotta', title: 'La rotta per New York', formula: '<i>ds</i><sup>2</sup> = <i>dφ</i><sup>2</sup> + cos<sup>2</sup><i>φ</i> <i>dλ</i><sup>2</sup>', sheet: SHEET, parent: '#/idee' });
    this.root.classList.add('wrap-rows', 'stack');
    this.globe = this.panel('panel--section', 'Il globo: trascina per girarlo');
    this.map = this.panel('panel--section', 'La carta di Mercatore: tocca per scegliere la destinazione');
    this.chips = this.row('Viaggi', TRIPS.map((trip, i) => [trip.join(' → '), () => this.choose(i)]));
    this.readout = this.readoutBox();
    onDrag(this.globe.canvas, ([x, y], phase) => {
      if (phase === 'move' && this.held) {
        const k = 80 / this.radius();
        this.eye = [Math.max(-85, Math.min(85, this.eye[0] + (y - this.held[1]) * k)), this.eye[1] - (x - this.held[0]) * k];
        this.dirty = true;
      }
      this.held = phase === 'end' ? null : [x, y];
    });
    this.map.canvas.addEventListener('pointerdown', (e) => this.pick(pointer(this.map.canvas, e)));
    this.choose(0);
  }

  choose(i) {
    const [a, b] = TRIPS[i];
    this.chips.forEach((chip, k) => chip.setAttribute('aria-pressed', String(k === i)));
    this.travel(CITIES[a], CITIES[b], [a, b]);
  }

  travel(from, to, names) {
    this.from = from;
    this.to = to;
    this.names = names;
    this.short = greatCircle(from, to, 160);
    this.long = rhumb(from, to, 160);
    this.lengths = [greatDistance(from, to), rhumbDistance(from, to)];
    const middle = this.short[Math.floor(this.short.length / 2)];
    this.eye = [Math.max(-60, Math.min(60, middle[0])), middle[1]];
    this.flown = 0;
    const [near, far] = this.lengths;
    const km = (v) => Math.round(v).toLocaleString('it-IT', { useGrouping: 'always' });
    this.readout.innerHTML = `<b style="color:${SHORT}">Cerchio massimo</b> ${km(near)} km · <b style="color:${LONG}">dritta sulla carta</b> ${km(far)} km, il ${it(100 * (far / near - 1), 0)}% in più.`;
    this.dirty = true;
  }

  pick([px, py]) {
    const [x, y, w, h] = this.frameOf(this.map.canvas);
    if (px < x || px > x + w || py < y || py > y + h) return;
    const lon = ((px - x) / w) * 360 - 180;
    const lat = inverseMercator(mercator(TOP) - ((py - y) / h) * (mercator(TOP) - mercator(BOTTOM)));
    this.chips.forEach((chip) => chip.setAttribute('aria-pressed', 'false'));
    this.travel(this.from, [lat, lon], [this.names[0], '']);
  }

  frameOf(canvas) {
    return fitRect(canvas, 2 * Math.PI, mercator(TOP) - mercator(BOTTOM), 4 * this.scale);
  }

  radius() {
    return Math.min(this.globe.canvas.width, this.globe.canvas.height) * 0.46;
  }

  onShow() {
    this.flown = 0;
    this.dirty = true;
  }

  /* due aerei alla stessa velocità */
  tick(dt) {
    if (this.playing) {
      const far = this.lengths[1];
      this.flown = (this.flown + (dt * far) / 7) % (far * 1.15);
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  planes() {
    return [this.short, this.long].map((path, i) => path[Math.round(Math.min(1, this.flown / this.lengths[i]) * (path.length - 1))]);
  }

  draw() {
    this.dirty = false;
    if (!this.globe.canvas.width) return;
    this.drawGlobe();
    this.drawMap();
  }

  drawGlobe() {
    const { g, canvas } = this.globe;
    const s = this.scale;
    const R = this.radius();
    const [cx, cy] = [canvas.width / 2, canvas.height / 2];
    const [lat, lon] = this.eye.map((d) => (d * Math.PI) / 180);
    /* base dello schermo: destra, alto, verso chi guarda */
    const right = [-Math.sin(lon), Math.cos(lon), 0];
    const up = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)];
    const front = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const project = (p) => [cx + R * dot(p, right), cy - R * dot(p, up), dot(p, front)];
    const line = (points) => {
      let down = false;
      g.beginPath();
      for (const p of points) {
        const [x, y, z] = project(p);
        if (z < 0) down = false;
        else if (down) g.lineTo(x, y);
        else {
          g.moveTo(x, y);
          down = true;
        }
      }
      g.stroke();
    };
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#10203c';
    g.beginPath();
    g.arc(cx, cy, R, 0, 2 * Math.PI);
    g.fill();
    g.strokeStyle = 'rgba(241,234,219,0.12)';
    g.lineWidth = s;
    for (let m = -180; m < 180; m += 30) line(Array.from({ length: 61 }, (_, i) => vector([-90 + 3 * i, m])));
    for (let p = -60; p <= 60; p += 30) line(Array.from({ length: 121 }, (_, i) => vector([p, 3 * i])));
    g.strokeStyle = 'rgba(150,205,170,0.85)';
    g.lineWidth = 1.2 * s;
    for (const ring of coastVectors) line(ring);
    for (const [path, colour] of [[this.long, LONG], [this.short, SHORT]]) {
      g.strokeStyle = colour;
      g.lineWidth = 2.4 * s;
      line(path.map(vector));
    }
    this.planes().forEach((p, i) => {
      const [x, y, z] = project(vector(p));
      if (z > 0) this.dot(g, x, y, i ? LONG : SHORT);
    });
    for (const [p, name] of [[this.from, this.names[0]], [this.to, this.names[1]]]) {
      const [x, y, z] = project(vector(p));
      if (z > 0) this.label(g, x, y, name);
    }
  }

  drawMap() {
    const { g, canvas } = this.map;
    const s = this.scale;
    const [x0, y0, w, h] = this.frameOf(canvas);
    const span = mercator(TOP) - mercator(BOTTOM);
    const at = ([lat, lon]) => [x0 + ((lon + 180) / 360) * w, y0 + ((mercator(TOP) - mercator(Math.max(-84, Math.min(84, lat)))) / span) * h];
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    g.fillStyle = '#10203c';
    g.fillRect(x0, y0, w, h);
    g.fillStyle = 'rgba(150,205,170,0.38)';
    g.beginPath();
    for (const ring of coastFlat) {
      /* i contorni a cavallo del cambio di data compaiono da entrambi i lati */
      for (const turn of [-360, 0, 360]) {
        ring.forEach(([lat, lon], i) => g[i ? 'lineTo' : 'moveTo'](...at([lat, lon + turn])));
        g.closePath();
      }
    }
    g.fill();
    for (const [path, colour] of [[this.long, LONG], [this.short, SHORT]]) {
      g.strokeStyle = colour;
      g.lineWidth = 2.2 * s;
      g.beginPath();
      path.forEach((p, i) => {
        /* al cambio di data la linea riparte dall'altro bordo */
        if (i && Math.abs(p[1] - path[i - 1][1]) < 180) g.lineTo(...at(p));
        else g.moveTo(...at(p));
      });
      g.stroke();
    }
    this.planes().forEach((p, i) => this.dot(g, ...at(p), i ? LONG : SHORT));
    this.label(g, ...at(this.from), this.names[0]);
    this.label(g, ...at(this.to), this.names[1]);
    g.restore();
  }

  dot(g, x, y, colour) {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x, y, 4.5 * this.scale, 0, 2 * Math.PI);
    g.fill();
  }

  label(g, x, y, name) {
    const s = this.scale;
    this.dot(g, x, y, '#f1eadb');
    if (!name) return;
    g.font = `${13 * s}px 'EB Garamond', serif`;
    g.textAlign = x > g.canvas.width * 0.7 ? 'right' : 'left';
    const dx = g.textAlign === 'right' ? -8 * s : 8 * s;
    g.lineWidth = 3 * s;
    g.strokeStyle = '#080b16';
    g.strokeText(name, x + dx, y + 4 * s);
    g.fillStyle = '#f1eadb';
    g.fillText(name, x + dx, y + 4 * s);
  }
}
