/**
 * La sala della mappa standard: ritratto di fase che si disegna da solo, orbite lanciate col dito,
 * toro aureo approssimato da orbite periodiche, residui di Greene.
 */
import { TAU, GOLDEN, GREENE_K, GOLDEN_CONVERGENTS, wrap, step, classify, asResonance, periodicOrbit } from './standard-map.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const it = (v, digits) => v.toFixed(digits).replace('.', ',');

const COOL = ['207,214,242', '150,170,228', '233,228,212', '120,150,205', '176,198,236', '140,190,205'];
const CHAOS = '216,168,96';
const MINE = '255,221,140';

const PRESETS = [
  { value: 0, label: 'K = 0' },
  { value: 0.5, label: '0,5' },
  { value: GREENE_K, label: 'Soglia di Greene' },
  { value: 1.5, label: '1,5' },
  { value: 5, label: '5' },
];

/* il cursore è più fine attorno alla soglia: tre quarti della corsa coprono K ≤ 1,5 */
const fromSlider = (s) => (s <= 0.75 ? (s / 0.75) * 1.5 : 1.5 + ((s - 0.75) / 0.25) * 3.5);
const toSlider = (K) => (K <= 1.5 ? (K / 1.5) * 0.75 : 0.75 + ((K - 1.5) / 3.5) * 0.25);

export class StandardMapLab {
  constructor() {
    this.open = false;
    this.K = 0.9;
    this.showGolden = false;
    this.showChaos = true;
    this.mine = [];
    this.view = { q: 0, p: 0, size: TAU };
    this.orbits = [];
    this.pointers = new Map();
    this.frame = 0;
    this.side = 0;
    this.root = $('lab');
    this.portrait = $('portrait');
    this.layer = $('portrait-orbits');
    this.over = $('portrait-overlay');
    this.bindControls();
    this.bindGestures();
    new ResizeObserver(() => this.open && this.resize()).observe($('lab-stage'));
  }

  show() {
    this.open = true;
    this.root.hidden = false;
    this.setSheet(false);
    this.syncControls();
    this.resize(true);
  }

  hide() {
    this.open = false;
    this.root.hidden = true;
    this.pointers.clear();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  setSheet(visible) {
    $('lab-sheet').hidden = !visible;
    $('lab-info').setAttribute('aria-expanded', String(visible));
  }

  /* ───────────── geometria dello schermo ───────────── */

  resize(force = false) {
    const stage = $('lab-stage');
    const side = Math.floor(Math.min(stage.clientWidth, stage.clientHeight) - 12);
    if (side < 40 || (!force && side === this.side)) return;
    this.side = side;
    this.portrait.style.width = this.portrait.style.height = `${side}px`;
    this.scale = Math.min(window.devicePixelRatio || 1, 2.5);
    for (const canvas of [this.layer, this.over]) canvas.width = canvas.height = Math.round(side * this.scale);
    this.restart();
  }

  toScreen(q, p) {
    const W = this.layer.width;
    return [((q - this.view.q) / this.view.size) * W, W - ((p - this.view.p) / this.view.size) * W];
  }

  fromPointer(e) {
    const box = this.portrait.getBoundingClientRect();
    return [
      this.view.q + ((e.clientX - box.left) / box.width) * this.view.size,
      this.view.p + ((box.bottom - e.clientY) / box.height) * this.view.size,
    ];
  }

  zoomAt(q, p, factor) {
    const size = clamp(this.view.size * factor, TAU / 200, TAU);
    const k = size / this.view.size;
    this.view = {
      size,
      q: clamp(q - (q - this.view.q) * k, 0, TAU - size),
      p: clamp(p - (p - this.view.p) * k, 0, TAU - size),
    };
    this.restart(true);
  }

  resetView() {
    this.view = { q: 0, p: 0, size: TAU };
    this.restart(true);
  }

  /* ───────────── orbite ───────────── */

  makeOrbit(q0, p0, index, mine = false) {
    const info = classify(q0, p0, this.K);
    return { q0, p0, index, mine, ...info, state: [q0, p0], count: 0 };
  }

  /** Ricomincia il disegno. Con sameK le orbite (e la loro classificazione) restano valide. */
  restart(sameK = false) {
    if (!this.open || !this.side) return;
    if (!sameK || !this.orbits.length) {
      // condizioni iniziali sulla linea q = π, con impulsi in successione aurea (ben distribuiti)
      const seeds = Array.from({ length: 52 }, (_, i) => this.makeOrbit(Math.PI, TAU * (((i + 1) * GOLDEN) % 1), i));
      this.orbits = [...seeds, ...this.mine.map((m, i) => this.makeOrbit(m[0], m[1], i, true))];
    } else {
      for (const orbit of this.orbits) Object.assign(orbit, { state: [orbit.q0, orbit.p0], count: 0 });
    }
    this.layer.getContext('2d').clearRect(0, 0, this.layer.width, this.layer.height);
    const digits = this.view.size < TAU / 4 ? 3 : 2;
    // gli estremi si scrivono solo quando si è ingrandito
    const range = (name, a) => (this.view.size === TAU ? name : `${name}  ${it(a, digits)} … ${it(a + this.view.size, digits)}`);
    $('label-q').textContent = range('q', this.view.q);
    $('label-p').textContent = range('p', this.view.p);
    this.drawOverlay();
    this.run();
  }

  run() {
    if (this.frame) return;
    const tick = () => {
      this.frame = 0;
      if (!this.open) return;
      if (this.paint()) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** Aggiunge un po' di punti a ogni orbita. Restituisce true se resta da disegnare. */
  paint() {
    const g = this.layer.getContext('2d');
    const zoom = TAU / this.view.size;
    const target = Math.min(1500 * zoom ** 1.5, 30000);
    const batch = Math.round(Math.min(40 * zoom, 400));
    const W = this.layer.width;
    const unit = this.scale;
    let pending = false;
    for (const orbit of this.orbits) {
      const limit = orbit.mine ? target * 4 : target;
      if (orbit.count >= limit) continue;
      const size = unit * (orbit.mine ? 1.9 : 0.95);
      g.fillStyle = orbit.mine
        ? `rgba(${MINE},0.95)`
        : orbit.chaotic && this.showChaos
          ? `rgba(${CHAOS},0.62)`
          : `rgba(${COOL[orbit.index % COOL.length]},0.78)`;
      const n = Math.min(orbit.mine ? batch * 2 : batch, limit - orbit.count);
      for (let i = 0; i < n; i++) {
        const [x, y] = this.toScreen(orbit.state[0], orbit.state[1]);
        if (x >= 0 && x < W && y >= 0 && y < W) g.fillRect(x - size / 2, y - size / 2, size, size);
        step(orbit.state, this.K);
      }
      orbit.count += n;
      if (orbit.count < limit) pending = true;
    }
    return pending;
  }

  /* ───────────── toro aureo ───────────── */

  /** La migliore orbita periodica disponibile con numero di rotazione vicino a 1/φ. */
  goldenOrbit() {
    if (this.K > 1.5) return null;
    for (const [m, n] of [...GOLDEN_CONVERGENTS].reverse()) {
      const orbit = periodicOrbit(m, n, this.K);
      if (orbit && Math.abs(orbit.closure) < 1e-5) return orbit;
    }
    return null;
  }

  drawOverlay() {
    const g = this.over.getContext('2d');
    g.clearRect(0, 0, this.over.width, this.over.height);
    const unit = this.scale;
    if (this.showGolden) {
      const orbit = this.goldenOrbit();
      if (orbit) {
        const points = [...orbit.points].sort((a, b) => a[0] - b[0]);
        g.fillStyle = g.strokeStyle = '#ff9d7a';
        // sotto la soglia i punti stanno su una curva (un grafico su q); sopra non si uniscono
        if (this.K <= GREENE_K) {
          g.lineWidth = 1.6 * unit;
          g.beginPath();
          points.forEach(([q, p], i) => g[i ? 'lineTo' : 'moveTo'](...this.toScreen(q, p)));
          g.stroke();
        } else {
          for (const [q, p] of points) {
            const [x, y] = this.toScreen(q, p);
            g.beginPath();
            g.arc(x, y, 2.1 * unit, 0, TAU);
            g.fill();
          }
        }
      }
    }
    g.strokeStyle = `rgb(${MINE})`;
    g.lineWidth = unit;
    for (const [q, p] of this.mine) {
      const [x, y] = this.toScreen(q, p);
      g.beginPath();
      g.arc(x, y, 5 * unit, 0, TAU);
      g.stroke();
    }
  }

  /* ───────────── testi ───────────── */

  describeRegime() {
    const { K } = this;
    if (this.showGolden) {
      if (K > 1.5) return 'Residui di Greene: a questo <i>K</i> esplodono. La curva aurea non c’è più da un pezzo.';
      return 'Residui <i>R</i> delle orbite periodiche con ν = <i>m/n</i> → 1/φ: se vanno a 0 la curva esiste, se esplodono no, se stanno attorno a 0,25 si è alla soglia.';
    }
    if (K === 0) return 'Integrabile: ogni retta <span class="math"><i>p</i> = cost.</span> è un toro invariante. Tocca il quadrato.';
    if (Math.abs(K - GREENE_K) < 1e-9) return 'La soglia di Greene, <span class="math"><i>K</i> ≈ 0,971635</span>: la curva aurea è al limite della rottura.';
    if (K < GREENE_K) return 'Restano curve che attraversano il quadrato: <span class="math"><i>p</i></span> non può crescere senza limite. Tocca per lanciare un’orbita.';
    if (K < 63 / 64) return 'Secondo le stime numeriche anche l’ultima curva invariante rotazionale si è rotta.';
    return 'Non resta nessuna curva invariante rotazionale (dimostrato per <i>K</i> ≥ 63/64): la porta è aperta.';
  }

  describeOrbit(q, p) {
    const { chaotic, rotation } = classify(q, p, this.K);
    const from = `Orbita da <span class="math">(${it(q, 3)}; ${it(p, 3)})</span>: `;
    if (chaotic) return `${from}<em>caotica</em>.`;
    const resonance = asResonance(rotation);
    if (resonance) {
      const [m, n] = resonance;
      return `${from}regolare e risonante, <span class="math">ν = ${m === 0 ? '0' : `${m}/${n}`}</span>.`;
    }
    return `${from}quasi periodica, <span class="math">ν ≈ ${it(rotation, 6)}</span>.`;
  }

  updateText(message) {
    $('lab-readout').innerHTML = message || this.describeRegime();
    const box = $('residues');
    box.hidden = !this.showGolden || this.K > 1.5;
    if (box.hidden) return;
    box.innerHTML = GOLDEN_CONVERGENTS.map(([m, n]) => {
      const orbit = periodicOrbit(m, n, this.K);
      let value = '—';
      if (orbit && Math.abs(orbit.closure) < 1e-5) {
        const R = orbit.residue;
        value = Math.abs(R) < 5e-4 ? '0,000' : R > 999 ? '> 999' : it(R, R > 9 ? 1 : 3);
      }
      return `<div><span class="math">${m}/${n}</span><span>${value}</span></div>`;
    }).join('');
  }

  /* ───────────── controlli ───────────── */

  syncControls() {
    $('kick').value = toSlider(this.K) * 5;
    $('kick-value').textContent = Math.abs(this.K - GREENE_K) < 1e-9 ? '0,971635' : it(this.K, 3);
    for (const button of $('kick-presets').children) {
      button.setAttribute('aria-pressed', String(Math.abs(Number(button.dataset.value) - this.K) < 1e-9));
    }
    $('golden').setAttribute('aria-pressed', String(this.showGolden));
    $('chaos').setAttribute('aria-pressed', String(this.showChaos));
    this.updateText();
  }

  setK(K) {
    this.K = K;
    this.syncControls();
    this.restart();
  }

  bindControls() {
    $('kick-presets').replaceChildren(
      ...PRESETS.map(({ value, label }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = label;
        button.dataset.value = value;
        button.addEventListener('click', () => this.setK(value));
        return button;
      }),
    );
    $('kick').addEventListener('input', (e) => this.setK(Math.round(fromSlider(Number(e.target.value) / 5) * 1000) / 1000));
    $('golden').addEventListener('click', () => {
      this.showGolden = !this.showGolden;
      this.syncControls();
      this.drawOverlay();
    });
    $('chaos').addEventListener('click', () => {
      this.showChaos = !this.showChaos;
      this.syncControls();
      this.restart(true);
    });
    $('lab-clear').addEventListener('click', () => {
      this.mine = [];
      this.orbits = this.orbits.filter((orbit) => !orbit.mine);
      this.updateText();
      this.restart(true);
    });
    $('lab-reset').addEventListener('click', () => this.resetView());
    $('lab-info').addEventListener('click', () => this.setSheet($('lab-sheet').hidden));
    $('lab-sheet-close').addEventListener('click', () => this.setSheet(false));
  }

  launch(q, p) {
    this.mine.push([wrap(q), wrap(p)]);
    if (this.mine.length > 12) this.mine.shift();
    const seeds = this.orbits.filter((orbit) => !orbit.mine);
    this.orbits = [...seeds, ...this.mine.map((m, i) => this.makeOrbit(m[0], m[1], i, true))];
    this.updateText(this.describeOrbit(wrap(q), wrap(p)));
    this.restart(true);
  }

  bindGestures() {
    const area = this.portrait;
    const pair = () => {
      const [a, b] = [...this.pointers.values()];
      return { distance: Math.hypot(a.x - b.x, a.y - b.y), clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 };
    };

    area.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      area.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false });
      if (this.pointers.size === 2) {
        this.pinch = pair().distance;
        for (const pointer of this.pointers.values()) pointer.moved = true;
      }
    });

    area.addEventListener('pointermove', (e) => {
      const pointer = this.pointers.get(e.pointerId);
      if (!pointer) return;
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (Math.hypot(e.clientX - pointer.x0, e.clientY - pointer.y0) > 8) pointer.moved = true;
      if (this.pointers.size === 2) {
        const now = pair();
        const [q, p] = this.fromPointer(now);
        if (now.distance > 0) this.zoomAt(q, p, this.pinch / now.distance);
        this.pinch = now.distance;
      } else if (pointer.moved && this.view.size < TAU) {
        const unit = this.view.size / area.clientWidth;
        this.view.q = clamp(this.view.q - dx * unit, 0, TAU - this.view.size);
        this.view.p = clamp(this.view.p + dy * unit, 0, TAU - this.view.size);
        this.restart(true);
      }
    });

    const release = (e) => {
      const pointer = this.pointers.get(e.pointerId);
      if (!pointer) return;
      this.pointers.delete(e.pointerId);
      if (e.type === 'pointerup' && !pointer.moved && !this.pointers.size) this.launch(...this.fromPointer(e));
    };
    area.addEventListener('pointerup', release);
    area.addEventListener('pointercancel', release);

    area.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.ctrlKey ? clamp(e.deltaY, -40, 40) * 0.01 : e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0015);
        this.zoomAt(...this.fromPointer(e), Math.exp(delta));
      },
      { passive: false },
    );

    // pizzico del trackpad in Safari
    let gestureScale = 1;
    area.addEventListener('gesturestart', (e) => {
      e.preventDefault();
      gestureScale = 1;
    });
    area.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      if (this.pointers.size) return;
      this.zoomAt(this.view.q + this.view.size / 2, this.view.p + this.view.size / 2, gestureScale / e.scale);
      gestureScale = e.scale;
    });

    area.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { q, p, size } = this.view;
      const centre = [q + size / 2, p + size / 2];
      const pan = (dq, dp) => {
        this.view.q = clamp(q + dq * size, 0, TAU - size);
        this.view.p = clamp(p + dp * size, 0, TAU - size);
        this.restart(true);
      };
      const keys = {
        '+': () => this.zoomAt(...centre, 0.8),
        '-': () => this.zoomAt(...centre, 1.25),
        0: () => this.resetView(),
        ArrowLeft: () => pan(-0.15, 0),
        ArrowRight: () => pan(0.15, 0),
        ArrowUp: () => pan(0, 0.15),
        ArrowDown: () => pan(0, -0.15),
        Enter: () => this.launch(...centre),
      };
      if (!keys[e.key]) return;
      e.preventDefault();
      keys[e.key]();
    });
  }
}
