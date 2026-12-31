/** La ragnatela cosmica: materia quasi uniforme che, andando dritta, si ammucchia in filamenti. */
import { Lab } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { universe, deposit, line } from './web.js';

const SHEET = {
  title: 'Le pieghe che fanno le galassie',
  challenge: 'Le galassie non sono sparse a caso: formano una rete di filamenti con grandi vuoti in mezzo. All’inizio, invece, la materia era quasi perfettamente uniforme. Come si passa da una cosa all’altra?',
  idea: 'Quasi uniforme non vuol dire uniforme. Ogni granello di materia parte con una piccola spinta, un po’ diversa da zona a zona, e va dritto. Per un po’ non si nota niente; poi, dove le strade si incontrano, i granelli si ammucchiano in fogli, filamenti e nodi.',
  hood: [
    '<em>L’approssimazione di Zel’dovich</em> (1970): <i>x</i>(<i>q</i>, <i>D</i>) = <i>q</i> + <i>D</i> <i>ψ</i>(<i>q</i>), con <i>ψ</i> = −∇<i>φ</i>. Il punto <i>q</i> è dove il granello parte, <i>D</i> è il tempo misurato dalla crescita delle perturbazioni, <i>φ</i> è un campo casuale.',
    '<em>La densità.</em> Vale <i>ρ</i> = <i>ρ</i><sub>0</sub> / |det(<i>I</i> + <i>D</i> ∂<i>ψ</i>/∂<i>q</i>)| (finché le strade non si accavallano). Diventa infinita dove il determinante si annulla: lì la mappa <i>q</i> ↦ <i>x</i> fa una piega.',
    '<em>Singolarità.</em> Le forme di queste pieghe non sono arbitrarie: sono le singolarità delle mappe lagrangiane, classificate dalla scuola di Arnold. Nel riquadro accanto si vede il caso più semplice, in una dimensione.',
    '<em>Il limite.</em> Dopo che le strade si sono incrociate la gravità vera trattiene la materia nei filamenti; qui invece i granelli passano oltre e la rete si sfoca. Per andare avanti servono simulazioni a molti corpi.',
    '<em>Che cosa è inventato.</em> Il disegno è in due dimensioni e il campo iniziale è estratto a caso: non sono dati. La rete vera è stata vista contando le galassie (de Lapparent, Geller e Huchra, 1986).',
    '<em>Aperto.</em> La maggior parte della materia di questa rete è <b>oscura</b>, e non si sa di che cosa sia fatta. Anche l’origine delle piccole spinte iniziali, con l’inflazione come ipotesi più accreditata, non è dimostrata.',
  ],
  refs: [
    'Ya. B. Zel’dovich, <i>Gravitational instability: an approximate theory for large density perturbations</i>, Astronomy and Astrophysics 5 (1970), 84–89.',
    'V. I. Arnold, S. F. Shandarin, Ya. B. Zel’dovich, <i>The large scale structure of the universe I</i>, Geophysical and Astrophysical Fluid Dynamics 20 (1982), 111–130.',
    'V. de Lapparent, M. J. Geller, J. P. Huchra, <i>A slice of the universe</i>, Astrophysical Journal Letters 302 (1986), L1–L5.',
  ],
};

const SIZE = 420;
const BRASS = '#e2b866';
const smooth = (u) => u * u * (3 - 2 * u);

/* dal vuoto (blu notte) al filamento (ottone) al nodo (avorio) */
const RAMP = (() => {
  const stops = [[0, 6, 8, 17], [0.2, 22, 25, 52], [0.4, 62, 50, 104], [0.62, 156, 108, 92], [0.8, 228, 184, 102], [1, 255, 249, 234]];
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    const k = stops.findIndex((s) => s[0] >= v) || 1;
    const [a, b] = [stops[k - 1], stops[k]];
    const u = (v - a[0]) / (b[0] - a[0]);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = a[c + 1] + u * (b[c + 1] - a[c + 1]);
  }
  return out;
})();

export class WebLab extends Lab {
  constructor() {
    super({ id: 'ragnatela', title: 'La ragnatela cosmica', formula: '<i>x</i> = <i>q</i> + <i>D</i> <i>ψ</i>(<i>q</i>)', sheet: SHEET, parent: '#/universo' });
    this.web = this.panel('panel--section panel--plot panel--wide', 'La materia vista dall’alto: tocca per seguire i granelli');
    this.cut = this.panel('panel--section panel--plot', 'Lo stesso fenomeno in una dimensione: partenza e arrivo');
    this.web.canvas.style.touchAction = 'none';
    this.web.canvas.style.cursor = 'crosshair';
    this.row('Scena', [
      ['Racconta', () => this.tell()],
      ['Nuovo universo', () => this.renew()],
    ]);
    this.time = this.slider('tempo', { min: 0, max: 150, step: 1, value: 100, label: 'Il tempo che passa' }, (v) => {
      this.clock = null;
      this.setTime(v / 100);
      if (v > 115) this.say('Oltre qui l’approssimazione sbaglia: i granelli si attraversano e la rete si sfoca. La gravità vera li tratterrebbe.');
      else if (v < 5) this.say('All’inizio la materia è quasi uniforme.');
      else this.say(this.marked ? 'In azzurro i granelli che hai toccato: guarda da quanto lontano arrivano.' : 'Tocca un nodo, poi torna indietro nel tempo.');
    });
    this.readout = this.readoutBox();
    this.seed = 12;
    this.density = new Float32Array(SIZE * SIZE);
    this.ghost = new Float32Array(SIZE * SIZE);
    this.raster = createRaster(SIZE, SIZE);
    this.D = 1;
    this.marked = null;
    this.clock = null;
    this.told = false;
    onDrag(this.web.canvas, (p, phase) => this.touch(p, phase));
  }

  build() {
    this.matter = universe(this.seed);
    this.shift = line(this.seed);
    this.marked = null;
    this.dirty = true;
  }

  onShow() {
    if (!this.matter) this.build();
    if (this.told) return;
    this.told = true;
    if (this.playing) this.tell();
    else this.say('Muovi il cursore del tempo, e tocca un nodo per vedere da dove arriva.');
  }

  say(text) {
    if (this.readout.textContent !== text) this.readout.textContent = text;
  }

  setTime(D, move = false) {
    this.D = D;
    if (move) this.time.input.value = Math.round(D * 100);
    this.time.output.textContent = `${Math.round(D * 100)} %`;
    this.dirty = true;
  }

  tell() {
    this.marked = null;
    this.setTime(0, true);
    this.clock = 0;
    this.playing = true;
  }

  renew() {
    this.seed += 7;
    this.build();
    this.tell();
  }

  tick(dt) {
    if (this.clock !== null) {
      this.clock += dt;
      this.story();
    }
    if (this.dirty) this.draw();
  }

  story() {
    const t = this.clock;
    if (t < 2) {
      this.say('All’inizio la materia è quasi uniforme: ogni puntino è un po’ di materia.');
      return;
    }
    const u = Math.min(1, (t - 2) / 10);
    this.setTime(smooth(u), true);
    if (u < 0.5) this.say('Ognuno ha una piccola spinta, e va dritto.');
    else if (u < 1) this.say('Dove le strade si incontrano, la materia si ammucchia: fogli, filamenti, nodi.');
    else {
      this.clock = null;
      this.say('Ecco la ragnatela cosmica. Tocca un nodo, poi torna indietro nel tempo.');
    }
  }

  /* il quadrato periodico copre tutto il riquadro */
  square() {
    const { width, height } = this.web.canvas;
    const side = Math.max(width, height);
    return { side, x: (width - side) / 2, y: (height - side) / 2 };
  }

  /* segna i granelli che in questo momento stanno sotto il dito */
  touch([px, py], phase) {
    if (phase === 'end' || !this.matter) return;
    this.clock = null;
    const { side, x, y } = this.square();
    const [cx, cy] = [(px - x) / side, (py - y) / side];
    const { count, qx, qy, sx, sy } = this.matter;
    const marked = [];
    for (let k = 0; k < count; k++) {
      let dx = qx[k] + this.D * sx[k] - cx;
      let dy = qy[k] + this.D * sy[k] - cy;
      dx -= Math.round(dx);
      dy -= Math.round(dy);
      if (dx * dx + dy * dy < 0.028 ** 2) marked.push(k);
    }
    this.marked = marked;
    this.say('In azzurro i granelli sotto il dito. Muovi il tempo: guarda da dove arrivano.');
    this.dirty = true;
  }

  draw() {
    if (!this.matter || !this.web.canvas.width) return;
    this.dirty = false;
    this.paintWeb();
    this.paintLine();
  }

  paintWeb() {
    const { canvas, g } = this.web;
    const { data } = this.raster;
    const density = deposit(this.matter, this.D, SIZE, this.density);
    let ghost = null;
    if (this.marked?.length) {
      const { qx, qy, sx, sy } = this.matter;
      ghost = this.ghost.fill(0);
      for (const k of this.marked) {
        const i = Math.floor((((qx[k] + this.D * sx[k]) % 1) + 1) % 1 * SIZE);
        const j = Math.floor((((qy[k] + this.D * sy[k]) % 1) + 1) % 1 * SIZE);
        /* quattro punti per granello, così restano visibili anche quando si sparpagliano */
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ghost[((j + b) % SIZE) * SIZE + ((i + a) % SIZE)] += 0.4;
      }
    }
    const scale = 255 / Math.log(26);
    for (let p = 0, o = 0; p < density.length; p++, o += 4) {
      const v = Math.min(255, (Math.log(1 + density[p]) * scale) | 0) * 3;
      let r = RAMP[v];
      let green = RAMP[v + 1];
      let b = RAMP[v + 2];
      if (ghost && ghost[p]) {
        const a = Math.min(1, 0.6 + ghost[p] * 0.2);
        r += a * (110 - r);
        green += a * (228 - green);
        b += a * (235 - b);
      }
      data[o] = r;
      data[o + 1] = green;
      data[o + 2] = b;
    }
    const { side, x, y } = this.square();
    g.fillStyle = '#070a13';
    g.fillRect(0, 0, canvas.width, canvas.height);
    this.raster.draw(g, x, y, side, side);
  }

  /* in orizzontale la partenza q, in verticale l'arrivo x; a destra quanta materia arriva dove */
  paintLine() {
    const { canvas, g } = this.cut;
    const s = this.scale ?? 1;
    g.fillStyle = '#070a13';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = 'rgba(241,234,219,0.62)';
    g.font = `${12 * s}px system-ui, sans-serif`;
    g.textBaseline = 'top';
    g.textAlign = 'left';
    const wide = 'in una dimensione: dove parte → dove arriva';
    g.fillText(g.measureText(wide).width < canvas.width - 20 * s ? wide : 'in una dimensione', 10 * s, 7 * s);
    const top = 27 * s;
    const h = canvas.height - top - 9 * s;
    const w = (canvas.width - 30 * s) * 0.7;
    const left = 10 * s;
    const side = left + w + 10 * s;
    const bars = canvas.width - side - 10 * s;
    const Y = (v) => top + h - ((v + 0.12) / 1.24) * h;
    g.strokeStyle = 'rgba(241,234,219,0.22)';
    g.lineWidth = s;
    g.strokeRect(left, top, w, h);

    const arrive = (q) => q + this.D * this.shift(q);
    g.lineWidth = 2 * s;
    g.lineCap = 'round';
    let previous = arrive(0);
    for (let i = 1; i <= 400; i++) {
      const next = arrive(i / 400);
      /* dove la curva torna indietro, i granelli si sono scavalcati */
      g.strokeStyle = next < previous ? BRASS : '#f1eadb';
      g.beginPath();
      g.moveTo(left + ((i - 1) / 400) * w, Y(previous));
      g.lineTo(left + (i / 400) * w, Y(next));
      g.stroke();
      previous = next;
    }

    const bins = new Float32Array(90);
    const samples = 9000;
    for (let i = 0; i < samples; i++) {
      const bin = Math.floor(((arrive((i + 0.5) / samples) + 0.12) / 1.24) * bins.length);
      if (bin >= 0 && bin < bins.length) bins[bin] += bins.length / samples / 1.24;
    }
    bins.forEach((amount, i) => {
      const v = Math.min(255, Math.round((Math.log(1 + amount) / Math.log(6)) * 255));
      g.fillStyle = `rgb(${RAMP[v * 3]},${RAMP[v * 3 + 1]},${RAMP[v * 3 + 2]})`;
      const length = Math.min(1, amount / 4) * bars;
      g.fillRect(side, Y(-0.12 + ((i + 1) / bins.length) * 1.24), Math.max(s, length), (h / bins.length) * 1.05);
    });
  }
}
