/** Fiori con una formula: le coordinate polari, le rose di Maurer e il fiore di Venere. */
import { Lab, it } from '../dynamics/lab.js';
import { rose, rosePoint, maurer, planets, VENUS } from './roses.js';

const SHEET = {
  title: 'Un fiore in una riga',
  challenge: 'Una lancetta gira, e intanto la sua punta va avanti e indietro: la distanza dal centro è cos(<i>k</i>θ). Che figura lascia? Con <i>k</i> = 3 quanti petali ti aspetti? E con <i>k</i> = 2?',
  idea: 'Con <i>k</i> = 3 i petali sono 3, con <i>k</i> = 2 sono <b>4</b>: dipende dal fatto che <i>k</i> sia pari o dispari. Con <i>k</i> frazionario i petali si intrecciano. E un fiore a cinque petali lo disegna il cielo: basta seguire per otto anni dove si trova Venere vista dalla Terra.',
  hood: [
    '<em>Coordinate polari.</em> Un punto è dato da distanza <i>r</i> e angolo θ invece che da <i>x</i> e <i>y</i>.',
    '<em>Rose di Grandi</em> (circa 1723): <i>r</i> = cos(<i>kθ</i>) con <i>k</i> = <i>n/d</i> ridotta ai minimi termini ha <i>n</i> petali se <i>n</i> e <i>d</i> sono entrambi dispari, altrimenti 2<i>n</i>.',
    '<em>Rose di Maurer</em> (1987): si prendono sulla rosa i punti agli angoli 0, δ, 2δ, …, 360δ gradi e si uniscono con segmenti.',
    '<em>Venere.</em> Otto anni terrestri sono quasi tredici anni di Venere (8/0,615197 ≈ 13,004), e 13 − 8 = 5: cinque congiunzioni, cinque petali. Il «quasi» fa ruotare lentamente il fiore. Le orbite qui sono cerchi, un’approssimazione.',
  ],
  refs: ['P. M. Maurer, <i>A rose is a rose…</i>, Amer. Math. Monthly 94 (1987), 631.', 'E. H. Lockwood, <i>A Book of Curves</i>, Cambridge University Press, 1961.'],
};

const MODES = ['Rosa', 'Rosa di Maurer', 'Il filo di Venere', 'Venere vista da noi'];

export class RosesLab extends Lab {
  constructor() {
    super({ id: 'rose', title: 'Fiori con una formula', formula: '<i>r</i> = cos(<i>kθ</i>)', sheet: SHEET, parent: '#/idee' });
    this.root.classList.add('wrap-rows', 'stack');
    this.board = this.panel('panel--section panel--plot', 'Il disegno della curva');
    this.modes = this.row('Che fiore', MODES.map((name, i) => [name, () => this.setMode(i)]));
    this.n = this.slider('<i>n</i>', { min: 1, max: 9, step: 1, value: 3, label: 'Numeratore di k' }, () => this.restart());
    this.d = this.slider('<i>d</i>', { min: 1, max: 9, step: 1, value: 1, label: 'Denominatore di k' }, () => this.restart());
    this.delta = this.slider('δ', { min: 1, max: 179, step: 1, value: 71, label: 'Passo in gradi della rosa di Maurer' }, () => this.restart());
    this.row('Azioni', [['Ridisegna', () => this.restart()]]);
    this.readout = this.readoutBox();
    this.mode = 0;
  }

  onShow() {
    this.setMode(this.mode);
  }

  setMode(i) {
    this.mode = i;
    this.modes.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    this.n.input.parentElement.hidden = i > 1;
    this.d.input.parentElement.hidden = i !== 0;
    this.delta.input.parentElement.hidden = i !== 1;
    this.restart();
    if (this.open) this.resize();
  }

  restart() {
    this.clock = 0;
    this.playing = true;
    const n = +this.n.input.value;
    const d = +this.d.input.value;
    const delta = +this.delta.input.value;
    this.n.output.textContent = n;
    this.d.output.textContent = d;
    this.delta.output.textContent = `${delta}°`;
    if (this.mode === 0) {
      const { petals } = rose(n, d);
      this.readout.textContent = `k = ${n}${d > 1 ? `/${d}` : ''}: ${petals} ${petals === 1 ? 'petalo' : 'petali'}.`;
    } else if (this.mode === 1) this.readout.textContent = `Punti della rosa sin(${n}θ), uno ogni ${delta}°, uniti in ordine.`;
    this.dirty = true;
  }

  tick(dt) {
    const total = [6, 6, 14, 14][this.mode];
    if (this.playing && this.clock < total) {
      this.clock = Math.min(total, this.clock + dt);
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  draw() {
    this.dirty = false;
    const { g, canvas } = this.board;
    const { width, height } = canvas;
    const s = this.scale;
    const R = Math.min(width, height) * 0.45;
    const to = ([x, y], k = 1) => [width / 2 + x * R * k, height / 2 - y * R * k];
    g.clearRect(0, 0, width, height);
    const n = +this.n.input.value;
    const share = this.playing ? this.clock / [6, 6, 14, 14][this.mode] : 1;
    g.lineCap = 'round';
    if (this.mode === 0) {
      const d = +this.d.input.value;
      const { period } = rose(n, d);
      g.strokeStyle = 'rgba(196,165,107,0.2)';
      g.lineWidth = s;
      for (const r of [0.25, 0.5, 0.75, 1]) {
        g.beginPath();
        g.arc(width / 2, height / 2, r * R, 0, 2 * Math.PI);
        g.stroke();
      }
      g.strokeStyle = '#f0a9a0';
      g.lineWidth = 2.4 * s;
      g.beginPath();
      const steps = Math.ceil(1400 * share);
      for (let i = 0; i <= steps; i++) g.lineTo(...to(rosePoint(n, d, (period * share * i) / steps)));
      g.stroke();
      if (share < 1) {
        /* la lancetta: la direzione è θ, la punta sta a distanza cos(kθ), anche all’indietro */
        const t = period * share;
        g.strokeStyle = 'rgba(241,234,219,0.45)';
        g.lineWidth = s;
        g.beginPath();
        g.moveTo(width / 2, height / 2);
        g.lineTo(...to([Math.cos(t), Math.sin(t)]));
        g.stroke();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(...to(rosePoint(n, d, t)), 5 * s, 0, 2 * Math.PI);
        g.fill();
      }
    } else if (this.mode === 1) {
      const points = maurer(n, +this.delta.input.value);
      const count = Math.floor(360 * share);
      g.strokeStyle = 'rgba(234,215,166,0.6)';
      g.lineWidth = 0.9 * s;
      g.beginPath();
      for (let i = 0; i <= count; i++) g.lineTo(...to(points[i]));
      g.stroke();
    } else if (this.mode === 2) this.drawVenus(g, to, 8 * share, share);
    else this.drawSeen(g, to, 8 * share, share);
  }

  drawVenus(g, to, years, share) {
    const s = this.scale;
    g.lineWidth = 0.9 * s;
    g.strokeStyle = 'rgba(240,169,160,0.5)';
    g.beginPath();
    for (let t = 0; t <= years; t += 0.0218) {
      const { earth, venus } = planets(t);
      g.moveTo(...to(earth, 0.98));
      g.lineTo(...to(venus, 0.98));
    }
    g.stroke();
    const { earth, venus } = planets(years);
    for (const [p, colour, size] of [[[0, 0], '#ffd873', 8], [earth, '#7ec4e8', 5], [venus, '#f3e2bd', 4]]) {
      g.fillStyle = colour;
      g.beginPath();
      g.arc(...to(p, 0.98), size * s, 0, 2 * Math.PI);
      g.fill();
    }
    this.readout.textContent = share < 1 ? `Anni trascorsi: ${it(years, 1)}. Ogni filo unisce la Terra e Venere.` : 'Otto anni di fili, uno ogni otto giorni: il disegno ha una simmetria di ordine cinque, perché 8 anni terrestri sono quasi 13 di Venere.';
  }

  /* la Terra al centro: dove si trova Venere rispetto a noi */
  drawSeen(g, to, years, share) {
    const s = this.scale;
    const k = 1 / (1 + VENUS.radius);
    const relative = (t) => {
      const { earth, venus } = planets(t);
      return [(venus[0] - earth[0]) * k, (venus[1] - earth[1]) * k];
    };
    g.strokeStyle = '#f0a9a0';
    g.lineWidth = 1.8 * s;
    g.beginPath();
    for (let t = 0; t <= years; t += 0.004) g.lineTo(...to(relative(t)));
    g.stroke();
    for (const [p, colour, size] of [[[0, 0], '#7ec4e8', 6], [relative(years), '#f3e2bd', 4]]) {
      g.fillStyle = colour;
      g.beginPath();
      g.arc(...to(p), size * s, 0, 2 * Math.PI);
      g.fill();
    }
    this.readout.textContent = share < 1 ? `Anni trascorsi: ${it(years, 1)}. La Terra sta ferma al centro.` : 'Vista da noi, in otto anni Venere disegna cinque cappi: un fiore a cinque petali, che si richiude quasi.';
  }
}
