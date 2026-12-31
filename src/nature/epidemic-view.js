/** Il contagio in una stanza: un modello a puntini. */
import { Lab } from '../dynamics/lab.js';
import { town, advance, counts, SICK, HEALTHY, RECOVERED, IMMUNE } from './epidemic.js';

const SHEET = {
  title: 'La curva da appiattire',
  challenge: 'Tre malati in una stanza piena di gente. Quanto in fretta si ammalano tutti? Poi prova a fermare metà delle persone, o a vaccinarne una parte: quante ne servono perché il contagio si spenga da solo?',
  idea: 'Conta quante persone contagia, in media, un malato: è <b><i>R</i></b>. Se è sopra 1 i malati crescono, se è sotto 1 calano. Per spegnere un’epidemia non serve vaccinare tutti: basta che gli immuni siano così tanti che ogni malato ne contagi meno di uno. È l’<b>immunità di gruppo</b>.',
  hood: [
    '<em>Il modello SIR</em> (Kermack e McKendrick 1927): <i>S</i>′ = −β<i>SI</i>/<i>N</i>, <i>I</i>′ = β<i>SI</i>/<i>N</i> − γ<i>I</i>, <i>R</i>′ = γ<i>I</i>. Il numero di base è <i>R</i><sub>0</sub> = β/γ.',
    '<em>Soglia.</em> All’inizio i malati crescono solo se <i>R</i><sub>0</sub><i>S</i>/<i>N</i> > 1: con una frazione immune maggiore di 1 − 1/<i>R</i><sub>0</sub> l’epidemia non parte.',
    '<em>Qui</em> non si risolvono le equazioni: ci sono puntini che si urtano, e il caso conta. Due prove con gli stessi parametri danno curve diverse. Non è un modello di una malattia vera.',
  ],
  refs: ['W. O. Kermack, A. G. McKendrick, Proc. R. Soc. London A 115 (1927), 700.', 'H. W. Hethcote, <i>The mathematics of infectious diseases</i>, SIAM Review 42 (2000), 599.'],
};

const COLOURS = { [HEALTHY]: '#7ea6d8', [SICK]: '#ff7a59', [RECOVERED]: '#77798a', [IMMUNE]: '#7fc8a0' };
const CASES = [
  ['Tutti liberi', {}],
  ['Metà ferma', { still: 0.5 }],
  ['Quasi tutti fermi', { still: 0.85 }],
  ['Vaccinati 30%', { vaccinated: 0.3 }],
  ['Vaccinati 70%', { vaccinated: 0.7 }],
];
const COUNT = 320;

export class EpidemicLab extends Lab {
  constructor() {
    super({ id: 'contagio', title: 'Il contagio', formula: 'sani → malati → guariti', sheet: SHEET, parent: '#/statistica' });
    this.root.classList.add('wrap-rows', 'stack');
    this.room = this.panel('panel--section panel--plot panel--wide', 'La stanza');
    this.plot = this.panel('panel--section panel--plot panel--chart', 'Quanti sono i malati col passare del tempo');
    this.cases = this.row('Scenario', CASES.map(([name], i) => [name, () => this.start(i)]));
    this.row('Azioni', [['Ricomincia', () => this.start(this.index)]]);
    this.readout = this.readoutBox();
    this.index = 0;
    this.ghost = null;
  }

  onShow() {
    requestAnimationFrame(() => this.open && this.start(this.index));
  }

  start(index) {
    if (this.history?.length > 20) this.ghost = this.history;
    this.index = index;
    this.cases.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    const { width, height } = this.room.canvas;
    this.town = town({ count: COUNT, height: width ? height / width : 1, ...CASES[index][1] });
    this.history = [];
    this.clock = 0;
    this.playing = true;
    this.dirty = true;
  }

  tick(dt) {
    if (!this.town) return;
    const sick = counts(this.town)[SICK];
    if (this.playing && sick) {
      advance(this.town, Math.min(dt, 0.033));
      this.clock += dt;
      if (this.clock > 0.15) {
        this.clock = 0;
        this.history.push(counts(this.town)[SICK] / COUNT);
        this.report();
      }
      this.dirty = true;
    }
    if (this.dirty) this.draw();
  }

  report() {
    const [healthy, sick, recovered, immune] = counts(this.town);
    const caught = COUNT - healthy - immune;
    const done = this.town.people.filter((p) => p.state === RECOVERED);
    const mean = done.length ? done.reduce((s, p) => s + p.caused, 0) / done.length : null;
    const r = mean === null ? '' : ` Ogni guarito ne ha contagiati in media ${mean.toFixed(1).replace('.', ',')}.`;
    this.readout.textContent = sick
      ? `Malati ${sick}, guariti ${recovered}.${r}`
      : `Finita: si sono ammalati in ${caught} su ${COUNT - immune} che potevano.${r}`;
  }

  draw() {
    this.dirty = false;
    if (!this.town) return;
    const s = this.scale;
    const { g, canvas } = this.room;
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of this.town.people) {
      g.fillStyle = COLOURS[p.state];
      g.beginPath();
      g.arc(p.x * canvas.width, p.y * canvas.width, (p.state === SICK ? 4 : 3) * s, 0, 2 * Math.PI);
      g.fill();
    }
    const { g: c, canvas: plot } = this.plot;
    const { width, height } = plot;
    c.clearRect(0, 0, width, height);
    const length = Math.max(220, this.history.length, this.ghost?.length ?? 0);
    const curve = (values) => {
      c.beginPath();
      c.moveTo(0, height);
      values.forEach((v, i) => c.lineTo((i / length) * width, height - v * (height - 24 * s)));
    };
    if (this.ghost) {
      curve(this.ghost);
      c.strokeStyle = 'rgba(241,234,219,0.4)';
      c.lineWidth = 1.2 * s;
      c.stroke();
    }
    curve(this.history);
    c.lineTo((Math.max(0, this.history.length - 1) / length) * width, height);
    c.fillStyle = 'rgba(255,122,89,0.35)';
    c.fill();
    c.strokeStyle = '#ff7a59';
    c.lineWidth = 2 * s;
    curve(this.history);
    c.stroke();
    c.font = `italic ${12 * s}px 'EB Garamond', serif`;
    c.textAlign = 'left';
    c.fillStyle = 'rgba(241,234,219,0.65)';
    c.fillText(this.ghost ? 'malati nel tempo (in grigio la prova precedente)' : 'malati nel tempo, in frazione di tutti', 8 * s, 15 * s);
  }
}
