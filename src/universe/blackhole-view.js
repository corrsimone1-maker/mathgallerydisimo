/** Il buco nero davanti al cielo: si accende la gravità, e si trascina col dito. */
import { Lab, it } from '../dynamics/lab.js';
import { createRaster, onDrag } from '../ui/raster.js';
import { DISK, STEP, table, impact, redshift } from './blackhole.js';
import { skyTexture, SKY } from './sky.js';

const SHEET = {
  title: 'La luce che gira attorno',
  challenge: 'Un buco nero non emette luce. Allora come si fa a vederlo?',
  idea: 'Con la luce degli altri. Vicino a una grande massa i raggi si piegano: le stelle che stanno dietro si spostano, si sdoppiano, si allungano in cerchi. E un anello di gas attorno al buco sembra sollevarsi sopra di lui: è la sua parte posteriore, che si vede perché la luce è passata di lì sopra e poi è curvata verso di noi.',
  hood: [
    '<em>Il raggio.</em> Nello spazio-tempo di Schwarzschild (buco nero che non ruota, <i>G</i> = <i>c</i> = 1), con <i>u</i> = 1/<i>r</i>, ogni raggio di luce obbedisce a <i>u″</i> + <i>u</i> = 3<i>Mu</i><sup>2</sup>, dove si deriva rispetto all’angolo. Senza il termine a destra la soluzione è una retta.',
    '<em>L’ombra.</em> I raggi con parametro d’impatto <i>b</i> &lt; 3√3 <i>M</i> finiscono nel buco: per questo il disco nero è più grande dell’orizzonte. Vicino al bordo la luce può girare più volte.',
    '<em>Lontano.</em> La deflessione vale circa 4<i>M</i>/<i>b</i>, il doppio di quanto darebbe la fisica di Newton trattando la luce come un proiettile. La misura di Dyson, Eddington e Davidson durante l’eclisse del 1919 diede ragione a Einstein.',
    '<em>Il disco.</em> Va da <i>r</i> = 6<i>M</i> (l’ultima orbita circolare stabile) a 13<i>M</i>. Il lato che viene verso di noi è più brillante per effetto Doppler; la luce che risale dalla buca gravitazionale perde energia. La luminosità è pesata con la quarta potenza del rapporto fra le frequenze.',
    '<em>Che cosa è semplificato.</em> Il buco non ruota, il disco è sottile, stelle e colori sono inventati. Le traiettorie della luce invece sono calcolate dall’equazione qui sopra.',
    '<em>Che cosa si è visto e che cosa no.</em> Nel 2019 l’Event Horizon Telescope ha pubblicato l’immagine dell’ombra del buco nero al centro della galassia M87. <b>Aperto:</b> che cosa succede al centro, dove la relatività generale prevede una singolarità e probabilmente smette di valere.',
  ],
  refs: [
    'J.-P. Luminet, <i>Image of a spherical black hole with thin accretion disk</i>, Astronomy and Astrophysics 75 (1979), 228–235.',
    'F. W. Dyson, A. S. Eddington, C. Davidson, <i>A determination of the deflection of light by the Sun’s gravitational field</i>, Phil. Trans. R. Soc. A 220 (1920), 291–333.',
    'Event Horizon Telescope Collaboration, <i>First M87 Event Horizon Telescope results. I</i>, Astrophysical Journal Letters 875 (2019), L1.',
  ],
};

const smooth = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const n = Math.hypot(...a);
  return [a[0] / n, a[1] / n, a[2] / n];
};
/* mezzo lato minore del campo visivo: tangente dell'angolo */
const HALF = 0.46;
/* asse del disco: visto quasi di taglio, un po' inclinato */
const AXIS = unit([0.13, 0.977, -0.17]);
const RIGHT = unit([AXIS[1], -AXIS[0], 0]);
const DEEP = [
  AXIS[1] * RIGHT[2] - AXIS[2] * RIGHT[1],
  AXIS[2] * RIGHT[0] - AXIS[0] * RIGHT[2],
  AXIS[0] * RIGHT[1] - AXIS[1] * RIGHT[0],
];

/* la storia: fino a quando dura ogni parte, in secondi */
const OFF = 3.5;
const ON = 11;
const HOLD = 15.5;
const WANDER = 24;

export class BlackHoleLab extends Lab {
  constructor() {
    super({ id: 'buconero', title: 'Il buco nero', formula: '<i>u″</i> + <i>u</i> = 3<i>Mu</i><sup>2</sup>', sheet: SHEET, parent: '#/universo' });
    this.view = this.panel('panel--section panel--plot panel--wide', 'Il cielo visto con un buco nero davanti: trascinalo col dito');
    this.view.canvas.style.touchAction = 'none';
    this.view.canvas.style.cursor = 'grab';
    const buttons = this.row('Scena', [
      ['Racconta', () => this.tell()],
      ['Anello di gas', () => this.toggle('disk')],
      ['Griglia sul cielo', () => this.toggle('grid')],
    ]);
    [, this.diskButton, this.gridButton] = buttons;
    this.gravity = this.slider('gravità', { min: 0, max: 100, step: 1, value: 100, label: 'Quanta gravità' }, (v) => {
      this.interrupt();
      this.setMass(v / 100);
      this.say(v === 0 ? 'Gravità spenta: la luce va dritta.' : 'La massa del buco nero piega la luce. Trascinalo per muoverlo.');
    });
    this.readout = this.readoutBox();
    this.disk = true;
    this.grid = false;
    this.hole = [0, 0, 1];
    this.clock = null;
    this.told = false;
    onDrag(this.view.canvas, (p, phase) => this.move(p, phase));
    this.press();
    this.setMass(1);
  }

  onShow() {
    if (this.told) return;
    this.told = true;
    if (this.playing) this.tell();
    else this.say('Trascina il buco nero col dito; con il cursore spegni la gravità.');
  }

  say(text) {
    if (this.readout.textContent !== text) this.readout.textContent = text;
  }

  press() {
    this.diskButton.setAttribute('aria-pressed', String(this.disk));
    this.gridButton.setAttribute('aria-pressed', String(this.grid));
  }

  /* chi tocca qualcosa interrompe il racconto: si riparte da buco intero e anello acceso */
  interrupt() {
    if (this.clock === null) return;
    this.clock = null;
    this.disk = true;
    this.press();
    this.setMass(1, true);
    this.say('Trascina il buco nero col dito; con il cursore spegni la gravità.');
  }

  toggle(what) {
    this.interrupt();
    this[what] = !this[what];
    this.press();
    this.dirty = true;
  }

  setMass(M, move = false, size = 1024) {
    if (!this.rays || this.rays.M !== M || this.rays.size < size) {
      this.rays = table(M, size);
      this.dirty = true;
    }
    if (move) this.gravity.input.value = Math.round(M * 100);
    this.gravity.output.textContent = `M = ${it(M)}`;
  }

  tell() {
    this.clock = 0;
    this.disk = true;
    this.grid = false;
    this.hole = [0, 0, 1];
    this.press();
    this.setMass(0, true);
    this.playing = true;
  }

  tick(dt) {
    const moving = this.moving;
    this.moving = this.dragging;
    if (this.clock !== null) {
      this.clock += dt;
      this.story();
    }
    /* appena la scena si ferma la si ridisegna nitida */
    if (moving && !this.moving) this.dirty = true;
    if (this.dirty) this.draw();
  }

  story() {
    const t = this.clock;
    if (t < OFF) {
      this.say('Un anello di gas attorno a un punto, e le stelle dietro. La gravità è spenta: la luce va dritta.');
    } else if (t < ON) {
      this.say('Accendo la gravità: la luce si piega, e guarda che cosa succede all’anello.');
      this.moving = true;
      this.setMass(smooth((t - OFF) / (ON - OFF)), true, 384);
    } else if (t < HOLD) {
      this.setMass(1, true);
      this.say('La parte dietro dell’anello compare sopra il buco, e anche sotto: la sua luce gli ha girato attorno.');
    } else if (t < WANDER) {
      /* senza anello, con il buco che attraversa il cielo */
      const u = (t - HOLD) / (WANDER - HOLD);
      if (this.disk) {
        this.disk = false;
        this.press();
      }
      this.hole = unit([0.24 * Math.sin(2 * Math.PI * u), 0.09 * Math.sin(4 * Math.PI * u), 1]);
      this.moving = true;
      this.dirty = true;
      this.say('Senza anello: le stelle dietro scivolano, si sdoppiano e disegnano un cerchio attorno all’ombra.');
    } else {
      this.clock = null;
      this.disk = true;
      this.hole = [0, 0, 1];
      this.press();
      this.dirty = true;
      this.say('Adesso tocca a te: trascina il buco nero, o spegni la gravità.');
    }
  }

  /* il dito porta con sé il buco nero */
  move([px, py], phase) {
    this.dragging = phase !== 'end';
    if (phase === 'end') {
      this.dirty = true;
      return;
    }
    this.interrupt();
    const { width, height } = this.view.canvas;
    const k = Math.min(width, height) / (2 * HALF);
    this.hole = unit([clamp((px - width / 2) / k, -0.75, 0.75), clamp((height / 2 - py) / k, -0.75, 0.75), 1]);
    this.dirty = true;
  }

  draw() {
    const { canvas, g } = this.view;
    if (!canvas.width || !this.rays) return;
    this.dirty = false;
    /* si calcola a risoluzione ridotta e si ingrandisce: meno punti finché qualcosa si muove */
    const budget = this.moving || this.dragging ? 110000 : 340000;
    const shrink = Math.min(1, Math.sqrt(budget / (canvas.width * canvas.height)));
    const W = Math.round(canvas.width * shrink);
    const H = Math.round(canvas.height * shrink);
    if (this.raster?.width !== W || this.raster?.height !== H) this.raster = createRaster(W, H);
    this.render(this.raster);
    this.raster.draw(g, 0, 0, canvas.width, canvas.height);
  }

  render({ width: W, height: H, data }) {
    const sky = (this.sky ??= skyTexture());
    const { u, counts, beta, length, size, index, M } = this.rays;
    const [hx, hy, hz] = this.hole;
    const f = Math.min(W, H) / (2 * HALF);
    const A = -dot(AXIS, this.hole);
    const lines = this.grid;
    const disk = this.disk;
    const b0 = impact(1, M) / Math.sin(1);
    let o = 0;
    for (let row = 0; row < H; row++) {
      const y = (H / 2 - row - 0.5) / f;
      for (let col = 0; col < W; col++, o += 4) {
        const x = (col + 0.5 - W / 2) / f;
        const n = 1 / Math.sqrt(x * x + y * y + 1);
        const dx = x * n;
        const dy = y * n;
        const dz = n;
        const cos = Math.min(1, dx * hx + dy * hy + dz * hz);
        const theta = Math.acos(cos);
        const sin = Math.sqrt(1 - cos * cos) || 1e-9;
        /* e2: nel piano del raggio, perpendicolare alla direzione del buco, verso il pixel */
        const ex = (dx - cos * hx) / sin;
        const ey = (dy - cos * hy) / sin;
        const ez = (dz - cos * hz) / sin;

        const at = index(theta);
        const i = Math.min(size - 2, Math.floor(at));
        const w = at - i;
        const near = w < 0.5 ? i : i + 1;
        const far = theta > 1.4;

        let r0 = 0;
        let g0 = 0;
        let b1 = 0;
        /* quanto del cielo resta visibile dietro il gas */
        let through = 1;

        if (disk && !far) {
          const B = AXIS[0] * ex + AXIS[1] * ey + AXIS[2] * ez;
          let phi = Math.atan2(-A, B);
          if (phi <= 0) phi += Math.PI;
          for (let turn = 0; turn < 3; turn++, phi += Math.PI) {
            const p = phi / STEP;
            const k = Math.floor(p);
            if (k + 1 >= counts[near]) break;
            /* se entrambi i raggi vicini arrivano fin qui si interpola, altrimenti vale il più vicino */
            let value;
            if (k + 1 < counts[i] && k + 1 < counts[i + 1]) {
              const a = i * length + k;
              const c = a + length;
              const low = u[a] + (p - k) * (u[a + 1] - u[a]);
              const high = u[c] + (p - k) * (u[c + 1] - u[c]);
              value = low + w * (high - low);
            } else {
              const a = near * length + k;
              value = u[a] + (p - k) * (u[a + 1] - u[a]);
            }
            const r = 1 / value;
            if (!(r >= DISK.inner && r <= DISK.outer)) continue;
            /* momento angolare del fotone (che viaggia verso di noi) attorno all'asse del disco */
            const kx = hz * ey - hy * ez;
            const ky = hx * ez - hz * ex;
            const kz = hy * ex - hx * ey;
            const spin = -b0 * Math.sin(theta) * (AXIS[0] * kx + AXIS[1] * ky + AXIS[2] * kz);
            const shift = M > 0 ? redshift(r, spin, M) : 1;
            const edge = Math.min(1, (r - DISK.inner) / 0.5) * Math.min(1, (DISK.outer - r) / 2.5);
            const rings = 1 + 0.2 * Math.sin(r * 5.3) + 0.13 * Math.sin(r * 2.1 + 1) + 0.1 * Math.sin(r * 11.7);
            const light = 1 - Math.exp(-1.7 * (6 / r) ** 2 * shift ** 4 * rings);
            const alpha = through * edge * 0.95;
            const hot = Math.max(0, light - 0.45) / 0.55;
            r0 += alpha * 255 * Math.min(1, light * 1.45);
            g0 += alpha * 255 * Math.min(1, light * light * 0.75 + light * 0.28 + hot * 0.1);
            b1 += alpha * 255 * Math.min(1, light * light * light * 0.6 + hot * 0.25 + 0.02);
            through *= 1 - edge * 0.95;
            if (through < 0.05) break;
          }
        }

        /* il resto della luce viene dal cielo, se il raggio non finisce nel buco */
        let angle = theta;
        if (!far) {
          const low = beta[i];
          const high = beta[i + 1];
          angle = low === low && high === high ? low + w * (high - low) : beta[near];
        }
        if (angle === angle && through > 0) {
          const c = Math.cos(angle);
          const s = Math.sin(angle);
          const sx = c * hx + s * ex;
          const sy = c * hy + s * ey;
          const sz = c * hz + s * ez;
          const lon = Math.atan2(sx, sz);
          const lat = Math.asin(sy < -1 ? -1 : sy > 1 ? 1 : sy);
          const tx = Math.min(SKY.width - 1, ((lon / (2 * Math.PI) + 0.5) * SKY.width) | 0);
          const ty = Math.min(SKY.height - 1, ((0.5 - lat / Math.PI) * SKY.height) | 0);
          const t = (ty * SKY.width + tx) * 3;
          let glow = 0;
          if (lines) {
            /* meridiani e paralleli ogni 15° */
            const u1 = lon / (Math.PI / 12);
            const v1 = lat / (Math.PI / 12);
            const d = Math.min(Math.abs(u1 - Math.round(u1)) * Math.cos(lat), Math.abs(v1 - Math.round(v1)));
            if (d < 0.022) glow = 1 - d / 0.022;
          }
          r0 += through * (sky[t] + glow * 110);
          g0 += through * (sky[t + 1] + glow * 88);
          b1 += through * (sky[t + 2] + glow * 52);
        }
        data[o] = r0;
        data[o + 1] = g0;
        data[o + 2] = b1;
      }
    }
  }
}
