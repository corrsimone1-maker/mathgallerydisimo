/** Moto browniano: il disco nel gas, e sotto lo scarto quadratico medio contro la teoria. */
import { Lab, it } from '../dynamics/lab.js';
import { createBath, advance, theory, expectedMSD, createMSD } from './brownian.js';

const SHEET = {
  title: 'Gli atomi visti di riflesso',
  challenge: 'Un granello pesante si agita senza che nessuno lo spinga. Nascondi il gas, come vedrebbe il microscopio. Quanto si allontana in media dal punto di partenza, al passare del tempo?',
  idea: 'Gli urti da tutte le parti quasi si compensano, ma non del tutto. Il risultato è un cammino casuale: la distanza al quadrato cresce in proporzione al tempo, non al suo quadrato. La pendenza, 4<i>D</i>, lega ciò che si vede al microscopio alla temperatura delle molecole che non si vedono.',
  hood: [
    'Disco di massa <i>M</i> e raggio <i>R</i> = 4 in un gas ideale di 900 punti di massa 1, su un toro di lato 100. Urti elastici; l’energia si conserva. Unità con <i>k</i><sub>B</sub> = 1.',
    '<em>Langevin.</em> <i>M</i> d<i>V</i> = −γ<i>V</i> d<i>t</i> + √(2γ<i>kT</i>) d<i>W</i>. Per un disco lento in un gas ideale in due dimensioni la teoria cinetica dà γ = 2<i>nR</i>√(2π<i>mkT</i>), con <i>n</i> la densità.',
    '<em>Ornstein–Uhlenbeck.</em> ⟨<i>r</i><sup>2</sup>(<i>t</i>)⟩ = 4<i>D</i> [<i>t</i> − τ(1 − e<sup>−<i>t</i>/τ</sup>)], con <i>D</i> = <i>kT</i>/γ (Einstein) e τ = <i>M</i>/γ. Per <i>t</i> ≪ τ il moto è balistico (∝ <i>t</i><sup>2</sup>), per <i>t</i> ≫ τ diffusivo (∝ <i>t</i>).',
    '<em>Niente parametri liberi.</em> La curva tratteggiata è calcolata prima di simulare. Tiene conto che il gas è finito: con <i>f</i> = <i>Nm</i>/(<i>M</i> + <i>Nm</i>), <i>D</i> va moltiplicato per <i>f</i><sup>2</sup> e τ per <i>f</i>.',
    '<em>La misura</em> è una media lungo una sola traiettoria: converge lentamente, soprattutto ai tempi lunghi. Per questo la curva gialla arriva solo fino a un quinto del tempo trascorso, e può stare sopra o sotto la teoria.',
    '<em>Il limite rigoroso.</em> Dürr, Goldstein e Lebowitz derivano il processo di Ornstein–Uhlenbeck da un modello meccanico di questo tipo, nel limite di particella pesante.',
  ],
  refs: [
    'A. Einstein, Ann. Phys. 17 (1905), 549.',
    'M. von Smoluchowski, Ann. Phys. 21 (1906), 756.',
    'J. Perrin, Ann. Chim. Phys. 18 (1909), 5.',
    'G. E. Uhlenbeck, L. S. Ornstein, Phys. Rev. 36 (1930), 823.',
    'D. Dürr, S. Goldstein, J. L. Lebowitz, Comm. Math. Phys. 78 (1981), 507.',
  ],
};

const SPEEDS = [['Calmo', 60], ['Veloce', 400]]; // unità di tempo al secondo

export class BrownianLab extends Lab {
  constructor() {
    super({ id: 'browniano', title: 'Moto browniano', formula: '⟨<i>r</i><sup>2</sup>(<i>t</i>)⟩ → 4<i>Dt</i>', sheet: SHEET, parent: '#/statistica' });
    this.box = this.panel('panel--section panel--plot panel--wide', 'Il disco pesante nel gas');
    this.chart = this.panel('panel--section panel--plot', 'Scarto quadratico medio');
    this.gas = true;
    this.rate = 60;
    this.temperature = this.slider('<i>kT</i>', { min: 0.3, max: 3, step: 0.1, value: 1, label: 'Temperatura' }, () => this.restart());
    this.mass = this.slider('<i>M</i>/<i>m</i>', { min: 10, max: 150, step: 5, value: 40, label: 'Massa del disco' }, () => this.restart());
    this.views = this.row('Vista', [
      ['Mostra il gas', () => { this.gas = !this.gas; this.sync(); this.drawBox(); }],
      ...SPEEDS.map(([label, rate]) => [label, () => { this.rate = rate; this.sync(); }]),
    ]);
    this.readout = this.readoutBox();
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Ricomincia', () => this.restart()],
    ]);
    this.seed = 1;
    this.restart();
  }

  onShow() { this.sync(); }

  restart() {
    const kT = +this.temperature.input.value;
    const M = +this.mass.input.value;
    this.temperature.output.textContent = it(kT, 1);
    this.mass.output.textContent = String(M);
    this.bath = createBath({ kT, M, seed: (this.seed += 7919) });
    this.h = 0.25 / Math.sqrt(Math.max(1, kT));
    this.theory = theory(this.bath);
    this.msd = createMSD(100, 2);
    this.msd.add(this.bath.big.x, this.bath.big.y);
    this.trail = [[this.bath.big.x, this.bath.big.y]];
    this.carry = 0;
    this.sync();
    this.draw();
  }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.views[0].setAttribute('aria-pressed', String(this.gas));
    SPEEDS.forEach(([, rate], i) => this.views[i + 1].setAttribute('aria-pressed', String(this.rate === rate)));
    this.describe();
  }

  describe() {
    const { D, tau } = this.theory;
    this.readout.innerHTML = `<span class="math"><i>t</i> = ${Math.round(this.bath.t)}</span>. Teoria: <span class="math"><i>D</i> = ${it(D)}, τ = ${it(tau, 1)}</span>.`;
  }

  text(g, value, x, y, align = 'left', color = 'rgba(160,164,184,0.95)') {
    g.font = `${12 * this.scale}px STIX Two Text, serif`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(value, x, y);
  }

  draw() {
    this.drawBox();
    this.drawChart();
  }

  drawBox() {
    const { g, canvas } = this.box;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const { L, R, n, x, y, big } = this.bath;
    const side = Math.min(w, h) - 8 * s;
    const [x0, y0, k] = [(w - side) / 2, (h - side) / 2, side / L];
    const wrap = (v) => v - L * Math.floor(v / L);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(196,165,107,0.35)';
    g.lineWidth = s;
    g.strokeRect(x0, y0, side, side);
    if (this.gas) {
      g.fillStyle = 'rgba(140,196,238,0.65)';
      for (let i = 0; i < n; i++) g.fillRect(x0 + x[i] * k, y0 + y[i] * k, 1.6 * s, 1.6 * s);
    }
    g.save();
    g.beginPath();
    g.rect(x0, y0, side, side);
    g.clip();
    /* la scia: si spezza quando attraversa il bordo del toro */
    g.strokeStyle = 'rgba(255,221,140,0.75)';
    g.beginPath();
    let last = null;
    for (const [px, py] of this.trail) {
      const p = [wrap(px), wrap(py)];
      const jump = !last || Math.abs(p[0] - last[0]) > L / 2 || Math.abs(p[1] - last[1]) > L / 2;
      g[jump ? 'moveTo' : 'lineTo'](x0 + p[0] * k, y0 + p[1] * k);
      last = p;
    }
    g.stroke();
    const [cx, cy] = [wrap(big.x), wrap(big.y)];
    g.fillStyle = '#c4a56b';
    for (const dx of [-L, 0, L]) for (const dy of [-L, 0, L]) {
      g.beginPath();
      g.arc(x0 + (cx + dx) * k, y0 + (cy + dy) * k, R * k, 0, 2 * Math.PI);
      g.fill();
    }
    g.restore();
  }

  drawChart() {
    const { g, canvas } = this.chart;
    if (!this.open || !canvas.width) return;
    const { width: w, height: h } = canvas;
    const s = this.scale;
    const { msd, theory: th } = this;
    const span = msd.lags * msd.every;
    const top = 4 * th.D * span * 1.3;
    const [left, up, bottom] = [10 * s, 22 * s, h - 18 * s];
    const X = (t) => left + (t / span) * (w - left - 10 * s);
    const Y = (v) => bottom - (v / top) * (bottom - up);
    g.clearRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(0, up - 4 * s, w, bottom - up + 4 * s);
    g.clip();
    const curve = (f, color, dash, width) => {
      g.strokeStyle = color;
      g.lineWidth = width * s;
      g.setLineDash(dash.map((d) => d * s));
      g.beginPath();
      for (let l = 0; l <= msd.lags; l++) g[l ? 'lineTo' : 'moveTo'](X(l * msd.every), Y(f(l)));
      g.stroke();
      g.setLineDash([]);
    };
    curve((l) => 4 * th.D * l * msd.every, 'rgba(160,164,184,0.55)', [2, 4], 1);
    curve((l) => expectedMSD(l * msd.every, th), '#8cc4ee', [5, 4], 1.6);
    g.strokeStyle = '#ffdd8c';
    g.lineWidth = 2 * s;
    g.beginPath();
    g.moveTo(X(0), Y(0));
    /* si disegna solo fino a un quinto della durata osservata: oltre, la media è quasi tutta rumore */
    for (let l = 1; l <= msd.lags && msd.count(l) >= 4 * l; l++) g.lineTo(X(l * msd.every), Y(msd.value(l)));
    g.stroke();
    g.restore();
    this.text(g, '⟨r²⟩ misurato', left, 11 * s, 'left', '#ffdd8c');
    this.text(g, 'teoria', w / 2, 11 * s, 'center', '#8cc4ee');
    this.text(g, '4Dt', w - 10 * s, 11 * s, 'right');
    this.text(g, '0', left, h - 8 * s);
    this.text(g, `t = ${span}`, w - 10 * s, h - 8 * s, 'right');
  }

  tick(dt) {
    if (!this.playing) return;
    this.carry += dt * this.rate;
    const { every } = this.msd;
    let moved = false;
    for (let guard = 0; this.carry >= every && guard < 12; guard++) {
      this.carry -= every;
      const steps = Math.ceil(every / this.h);
      advance(this.bath, steps, every / steps);
      this.msd.add(this.bath.big.x, this.bath.big.y);
      this.trail.push([this.bath.big.x, this.bath.big.y]);
      if (this.trail.length > 600) this.trail.shift();
      moved = true;
    }
    if (!moved) return;
    this.draw();
    this.describe();
  }
}
