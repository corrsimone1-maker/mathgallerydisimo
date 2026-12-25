/** La figura a otto: tre masse uguali sulla stessa curva. Il cursore la mette alla prova. */
import { it } from '../dynamics/lab.js';
import { OrbitLab } from './orbit-lab.js';
import { figureEight } from './nbody.js';

const SHEET = {
  title: 'Tre pianeti, una sola pista',
  challenge: 'Tre masse uguali si rincorrono sulla stessa curva a forma di otto, senza urtarsi mai. Ora disturbale: con il cursore cambia di poco la velocità di una sola. Quanto poco basta per rompere la coreografia?',
  idea: 'Nel problema dei tre corpi il disordine è la regola, ma esistono orbite periodiche, e alcune sono «coreografie»: i corpi percorrono la stessa curva, sfasati di un terzo di periodo. L’otto è anche stabile: attorno a lui c’è un’isola piccola ma vera di moti che gli restano vicini.',
  hood: [
    'Masse 1, <i>G</i> = 1, momento angolare nullo, periodo <i>T</i> ≈ 6,3259. Trovata numericamente da Moore; Chenciner e Montgomery ne hanno dimostrato l’esistenza minimizzando l’azione tra le curve con le giuste simmetrie.',
    'La stabilità in senso KAM, nel piano, è stata dimostrata da Kapela e Simó con calcoli rigorosi al computer. È fragile: basta cambiare pochissimo le masse per perderla (Galán e coautori).',
    'Qui la «spinta» moltiplica la velocità del terzo corpo, poi si torna nel sistema del baricentro. Nelle nostre prove con 100 periodi, a ±0,5% l’otto resta riconoscibile e a ±2% si disfa: è un’osservazione numerica su una sola direzione di disturbo, non il bordo dell’isola.',
  ],
  refs: [
    'C. Moore, Phys. Rev. Lett. 70 (1993), 3675.',
    'A. Chenciner, R. Montgomery, Ann. of Math. 152 (2000), 881.',
    'J. Galán et al., Phys. Rev. Lett. 88 (2002), 241101.',
    'T. Kapela, C. Simó, Nonlinearity 30 (2017), 965.',
  ],
};

export class EightLab extends OrbitLab {
  constructor() {
    super({ id: 'otto', title: 'Figura a otto', formula: '<i>x</i><sub>k</sub>(<i>t</i>) = <i>x</i>(<i>t</i> + <i>kT</i>/3)', sheet: SHEET, label: 'Tre masse uguali in orbita' });
    this.push = 0;
    const { input, output } = this.slider('spinta', { min: -10, max: 20, step: 0.5, value: 0, label: 'Spinta sulla velocità di un corpo, in percentuale' }, (v) => {
      this.push = v / 100;
      this.output.textContent = this.label();
      this.begin();
    });
    Object.assign(this, { input, output });
    output.textContent = this.label();
    this.controls();
  }

  label() { return `${this.push > 0 ? '+' : ''}${it(100 * this.push, 1)}%`; }

  begin() {
    this.load({ system: () => figureEight(this.push), h: 0.02, rate: 1.6, half: 1.3, aspect: 0.55, limit: 2.5 });
  }

  describe() {
    if (this.gone >= 0) this.readout.textContent = 'Coreografia rotta: un corpo è stato espulso e gli altri due restano legati.';
    else if (this.push === 0) this.readout.textContent = 'La soluzione esatta: tre corpi, una curva, un terzo di periodo di distanza l’uno dall’altro.';
    else this.readout.textContent = `Disturbata al ${this.label()}: guarda se le scie restano strette attorno all’otto.`;
  }
}
