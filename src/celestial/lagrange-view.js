/**
 * Problema ristretto: tocca il piano per lasciare un corpo minuscolo, fermo nel riferimento rotante.
 * La zona ombreggiata è quella che la sua energia gli vieta.
 */
import { Lab, it } from '../dynamics/lab.js';
import { ROUTH, omega, jacobi, distances, advance, lagrangePoints } from './restricted.js';

const SHEET = {
  title: 'Dove si parcheggia nello spazio',
  challenge: 'Due corpi grandi girano uno attorno all’altro, e noi giriamo con loro. Tocca un punto: lì lasci un sassolino. Riesci a trovare un posto dove resta? Prova vicino a L4, poi alza μ e riprova.',
  idea: 'Ci sono cinque punti dove gravità e forza centrifuga si compensano. L1, L2 e L3 sono selle: basta un soffio per andarsene. L4 e L5, ai vertici dei triangoli equilateri, sono massimi del potenziale efficace, eppure possono essere stabili: li salva la forza di Coriolis, ma solo se il corpo più piccolo è abbastanza piccolo. Vicino a L4 e L5 di Giove stanno davvero migliaia di asteroidi, i Troiani.',
  hood: [
    'Nel riferimento rotante: <i>x</i>″ − 2<i>y</i>′ = ∂Ω/∂<i>x</i>, <i>y</i>″ + 2<i>x</i>′ = ∂Ω/∂<i>y</i>, con Ω = (<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)/2 + (1 − μ)/<i>r</i><sub>1</sub> + μ/<i>r</i><sub>2</sub>. L’integrale di Jacobi <i>C</i> = 2Ω − <i>v</i><sup>2</sup> si conserva: poiché <i>v</i><sup>2</sup> ≥ 0, il moto non può entrare dove 2Ω &lt; <i>C</i>. Il bordo è la curva di velocità zero di Hill.',
    'Routh: L4 e L5 sono linearmente stabili se e solo se (salvo il caso limite) μ &lt; μ<sub>R</sub> = ½(1 − √(23/27)) ≈ 0,03852. Terra e Luna: μ ≈ 0,0122; Sole e Giove: μ ≈ 0,00095.',
    'La stabilità lineare non basta. Nel problema piano la teoria KAM dà la stabilità di L4 per μ &lt; μ<sub>R</sub>, tranne che nelle risonanze μ ≈ 0,0243 e μ ≈ 0,0135, dove L4 è instabile (Markeev). Nel valore μ ≈ 0,0109, dove il teorema di Arnold non si applica direttamente (Deprit e Deprit-Bartholomé), la stabilità è stata provata da Meyer e Schmidt.',
  ],
  refs: [
    'V. Szebehely, Theory of Orbits, Academic Press, 1967.',
    'A. Deprit, A. Deprit-Bartholomé, Astron. J. 72 (1967), 173.',
    'K. R. Meyer, D. S. Schmidt, J. Differential Equations 62 (1986), 222.',
    'A. P. Markeev, Libration Points in Celestial Mechanics and Space Dynamics, Nauka, 1978 (in russo).',
  ],
};

const VIEW = 1.55; // semiampiezza inquadrata
const RATE = 4; // unità di tempo al secondo: un giro dei due corpi ogni secondo e mezzo
const MIN = 0.001;
const MAX = 0.5;

/* il cursore è quadratico, per avere risoluzione sui μ piccoli */
const muOf = (u) => MIN + (MAX - MIN) * u * u;
const uOf = (mu) => Math.sqrt((mu - MIN) / (MAX - MIN));

export class LagrangeLab extends Lab {
  constructor() {
    super({ id: 'lagrange', title: 'Punti di Lagrange', formula: '<i>C</i> = 2Ω(<i>x, y</i>) − <i>v</i><sup>2</sup>', sheet: SHEET, parent: '#/celeste' });
    this.mu = 0.0122;
    this.view = this.panel('panel--section panel--orbit', 'Riferimento rotante: tocca per lasciare un corpo');
    this.readout = this.readoutBox();
    const { input, output } = this.slider('μ', { min: 0, max: 1, step: 0.001, value: uOf(this.mu), label: 'Rapporto di massa mu' }, (u) => this.setMu(muOf(u)));
    Object.assign(this, { input, output });
    this.presets = this.row('Sistema', [
      ['Sole–Giove', () => this.setMu(0.000954, true)],
      ['Terra–Luna', () => this.setMu(0.0122, true)],
      ['μ = 0,05', () => this.setMu(0.05, true)],
    ]);
    [this.pause] = this.row('Comandi', [
      ['Pausa', () => { this.playing = !this.playing; this.sync(); }],
      ['Presso L4', () => this.near(3)],
      ['Presso L1', () => this.near(0)],
    ]);
    this.shade = document.createElement('canvas');
    this.bind();
    this.points = lagrangePoints(this.mu);
    this.near(3);
  }

  onShow() { this.sync(); }

  sync() {
    this.pause.textContent = this.playing ? 'Pausa' : 'Avvia';
    this.output.textContent = it(this.mu, this.mu < 0.01 ? 4 : 3);
    [0.000954, 0.0122, 0.05].forEach((mu, i) => this.presets[i].setAttribute('aria-pressed', String(Math.abs(mu - this.mu) < 1e-9)));
  }

  setMu(mu, moveSlider = false) {
    this.mu = mu;
    if (moveSlider) this.input.value = uOf(mu);
    this.points = lagrangePoints(mu);
    this.sync();
    this.near(3);
  }

  /** Lascia il corpo appena accanto a un punto di equilibrio. */
  near(index) {
    const [x, y] = this.points[index];
    this.launch(x + 0.01, y);
  }

  launch(x, y) {
    this.state = [x, y, 0, 0];
    this.level = jacobi(this.mu, this.state);
    this.trail = [x, y];
    this.time = 0;
    this.carry = 0;
    this.end = '';
    this.paintShade();
    this.describe();
    this.draw();
  }

  /** La zona vietata, su tutto il riquadro visibile. */
  paintShade() {
    if (this.level === undefined) return;
    const { width, height } = this.view.canvas;
    const short = Math.min(width, height) || 1;
    const [hx, hy] = width && height ? [(VIEW * width) / short, (VIEW * height) / short] : [VIEW, VIEW];
    Object.assign(this.shade, { width: Math.round((240 * hx) / VIEW), height: Math.round((240 * hy) / VIEW) });
    const { width: n, height: m } = this.shade;
    const g = this.shade.getContext('2d');
    const image = g.createImageData(n, m);
    for (let j = 0; j < m; j++) {
      const y = hy * (1 - (2 * (j + 0.5)) / m);
      for (let i = 0; i < n; i++) {
        const x = hx * ((2 * (i + 0.5)) / n - 1);
        if (2 * omega(this.mu, x, y) < this.level) image.data.set([196, 165, 107, 58], 4 * (j * n + i));
      }
    }
    g.putImageData(image, 0, 0);
  }

  resize() {
    super.resize();
    this.paintShade();
    this.draw();
  }

  describe() {
    let message;
    if (this.end) message = this.end;
    else {
      message = `<span class="math">μ ${this.mu < ROUTH ? '&lt;' : '&gt;'} μ<sub>R</sub></span>: L4 e L5 ${this.mu < ROUTH ? 'linearmente stabili' : 'instabili'}. <span class="math"><i>C</i> = ${it(this.level, 4)}</span>, <span class="math"><i>t</i> = ${it(this.time, 0)}</span>.`;
    }
    this.readout.innerHTML = message;
  }

  tick(dt) {
    if (this.playing && !this.end) {
      this.carry += dt * RATE;
      let budget = 4000;
      while (this.carry > 0 && budget-- > 0 && !this.end) {
        const h = advance(this.mu, this.state);
        this.carry -= h;
        this.time += h;
        const [x, y] = this.state;
        const last = this.trail.length - 2;
        if (Math.hypot(x - this.trail[last], y - this.trail[last + 1]) > 0.008) {
          this.trail.push(x, y);
          if (this.trail.length > 6000) this.trail.splice(0, 2);
        }
        const [r1, r2] = distances(this.mu, this.state);
        if (r1 < 0.03 || r2 < 0.012) this.end = 'Caduto su uno dei due corpi.';
        else if (Math.hypot(x, y) > 4) this.end = 'Lanciato lontano: ha lasciato il sistema.';
      }
      this.carry = Math.min(this.carry, 0);
      this.describe();
    }
    this.draw();
  }

  geometry() {
    const { width: w, height: h } = this.view.canvas;
    const k = Math.min(w, h) / (2 * VIEW);
    return { w, h, k, X: (a) => w / 2 + k * a, Y: (b) => h / 2 - k * b };
  }

  draw() {
    const { g, canvas } = this.view;
    if (!this.open || !canvas.width || !this.scale) return;
    const { w, h, X, Y } = this.geometry();
    const s = this.scale;
    g.clearRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.shade, 0, 0, w, h);

    g.strokeStyle = 'rgba(140,190,230,0.8)';
    g.lineWidth = 1.2 * s;
    g.beginPath();
    for (let i = 0; i < this.trail.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(this.trail[i]), Y(this.trail[i + 1]));
    g.stroke();

    const dot = (x, y, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(X(x), Y(y), r * s, 0, 2 * Math.PI);
      g.fill();
    };
    dot(-this.mu, 0, 10, '#ffdd8c');
    dot(1 - this.mu, 0, 4 + 5 * Math.cbrt(this.mu / (1 - this.mu)), '#e89680');
    g.font = `${12 * s}px STIX Two Text, serif`;
    g.textAlign = 'left';
    g.textBaseline = 'bottom';
    this.points.forEach(([x, y], i) => {
      dot(x, y, 2.5, '#f1eadb');
      g.fillText(`L${i + 1}`, X(x) + 3 * s, Y(y) - (i === 1 ? 14 : 2) * s);
    });
    dot(this.state[0], this.state[1], 4.5, '#8cbee6');
  }

  bind() {
    this.view.box.addEventListener('pointerdown', (e) => {
      const rect = this.view.canvas.getBoundingClientRect();
      const { w, h, k } = this.geometry();
      const x = ((e.clientX - rect.left) * this.scale - w / 2) / k;
      const y = (h / 2 - (e.clientY - rect.top) * this.scale) / k;
      const [r1, r2] = distances(this.mu, [x, y]);
      if (r1 > 0.08 && r2 > 0.04) this.launch(x, y);
    });
  }
}
