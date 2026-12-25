/** Il triangolo pitagorico di Burrau: tre masse ferme, incontri strettissimi, una fuga. */
import { it } from '../dynamics/lab.js';
import { OrbitLab } from './orbit-lab.js';
import { burrau } from './nbody.js';

const SHEET = {
  title: 'Chi resta fuori?',
  challenge: 'Tre masse, 3, 4 e 5, ferme ai vertici di un triangolo rettangolo di lati 3, 4 e 5. Si lasciano andare. Prima di guardare, scommetti: quale delle tre verrà cacciata?',
  idea: 'Per molto tempo i tre si rincorrono in incontri sempre diversi, alcuni strettissimi. Poi uno di questi passaggi ravvicinati regala abbastanza energia al corpo più leggero: la massa 3 se ne va per sempre e le altre due restano legate in una binaria. È il destino tipico di tre corpi: una coppia e un fuggitivo.',
  hood: [
    '<i>G</i> = 1. Ogni massa sta al vertice opposto al lato della stessa lunghezza. Il baricentro è fermo e l’energia è negativa, −769/60.',
    'Proposto da Burrau nel 1913; Szebehely e Peters l’hanno risolto numericamente nel 1967 usando una regolarizzazione degli incontri. Qui il passo nel tempo si accorcia da solo quando i corpi si avvicinano (trasformazione logaritmica).',
    'Il moto è molto sensibile ai dati iniziali: un errore di calcolo può cambiare la storia. Fino a <i>t</i> = 50 le nostre posizioni coincidono a tre cifre con quelle di un integratore indipendente di ordine 8. Il passaggio più stretto è a circa 0,0004, contro lati iniziali di lunghezza 3–5.',
  ],
  refs: [
    'C. Burrau, Astron. Nachr. 195 (1913), 113.',
    'V. Szebehely, C. F. Peters, Astron. J. 72 (1967), 876.',
    'S. Mikkola, K. Tanikawa, Mon. Not. R. Astron. Soc. 310 (1999), 745.',
  ],
};

export class BurrauLab extends OrbitLab {
  constructor() {
    super({ id: 'burrau', title: 'Triangolo di Burrau', formula: '<i>m</i> = 3, 4, 5 · lati 3, 4, 5', sheet: SHEET, label: 'Le tre masse di Burrau in moto' });
    this.controls();
  }

  begin() {
    this.load({ system: burrau, h: 0.01, rate: 2.5, half: 3.6, aspect: 1.15, limit: 3, names: ['3', '4', '5'] });
  }

  drawBackground(g, X, Y) {
    g.strokeStyle = 'rgba(196,165,107,0.35)';
    g.lineWidth = this.scale;
    g.setLineDash([4 * this.scale, 5 * this.scale]);
    g.beginPath();
    g.moveTo(X(1), Y(3));
    g.lineTo(X(-2), Y(-1));
    g.lineTo(X(1), Y(-1));
    g.closePath();
    g.stroke();
    g.setLineDash([]);
  }

  describe() {
    const { t, m } = this.system;
    if (this.gone >= 0) {
      const pair = m.filter((_, i) => i !== this.gone);
      this.readout.innerHTML = `La massa <span class="math">${m[this.gone]}</span> scappa; le masse <span class="math">${pair[0]}</span> e <span class="math">${pair[1]}</span> restano in coppia.`;
    } else if (t === 0) this.readout.textContent = 'Tutti fermi. Chi verrà cacciato?';
    else if (t < 60) this.readout.textContent = 'Incontri, scambi, rimbalzi gravitazionali: ancora nessun vincitore.';
    else this.readout.textContent = 'Qualcosa si è rotto: guarda chi si allontana.';
  }

  clock() { return `t = ${it(this.system.t, 1)}`; }
}
