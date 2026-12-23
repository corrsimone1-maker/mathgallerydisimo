/**
 * La sala del gatto di Arnold: un'immagine sul reticolo N×N che si mescola e poi ritorna,
 * con il passo «stira e ritaglia» animato.
 */
import { period, realPower, transport } from './cat-map.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (s) => (s < 0.5 ? 4 * s ** 3 : 1 - (-2 * s + 2) ** 3 / 2);
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SIZES = [101, 124, 150, 250];

/* un gatto disegnato a mano libera, volutamente un po' asimmetrico per riconoscere i ribaltamenti */
function paintCat(g, N) {
  g.save();
  g.scale(N / 100, N / 100);
  g.fillStyle = '#18213d';
  g.fillRect(0, 0, 100, 100);
  g.fillStyle = '#d9b978';
  g.beginPath();
  g.moveTo(20, 52);
  g.lineTo(17, 12);
  g.lineTo(40, 29);
  g.quadraticCurveTo(50, 26, 60, 29);
  g.lineTo(83, 12);
  g.lineTo(80, 52);
  g.bezierCurveTo(88, 76, 70, 90, 50, 90);
  g.bezierCurveTo(30, 90, 12, 76, 20, 52);
  g.fill();
  g.fillStyle = '#f1eadb';
  g.beginPath();
  g.ellipse(50, 70, 17, 12, 0, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = '#10505f';
  for (const x of [36, 64]) {
    g.beginPath();
    g.ellipse(x, 51, 8, 6.5, 0, 0, 2 * Math.PI);
    g.fill();
  }
  g.fillStyle = '#070a13';
  for (const x of [36, 64]) g.fillRect(x - 1.5, 45.5, 3, 11);
  g.beginPath();
  g.moveTo(45, 64);
  g.lineTo(55, 64);
  g.lineTo(50, 69);
  g.fill();
  g.strokeStyle = '#070a13';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(50, 69);
  g.lineTo(50, 73);
  g.quadraticCurveTo(46, 78, 42, 74);
  g.moveTo(50, 73);
  g.quadraticCurveTo(54, 78, 58, 74);
  g.stroke();
  g.strokeStyle = '#f1eadb';
  g.lineWidth = 0.9;
  g.beginPath();
  for (const s of [-1, 1]) {
    for (const dy of [-5, 1, 7]) {
      g.moveTo(50 + s * 15, 70 + dy * 0.35);
      g.lineTo(50 + s * 42, 68 + dy);
    }
  }
  g.stroke();
  g.restore();
}

function paintLetter(g, N) {
  g.fillStyle = '#18213d';
  g.fillRect(0, 0, N, N);
  g.strokeStyle = '#d9b978';
  g.lineWidth = N * 0.012;
  g.strokeRect(N * 0.06, N * 0.06, N * 0.88, N * 0.88);
  g.fillStyle = '#f1eadb';
  g.font = `${N * 0.66}px Marcellus, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('M', N / 2, N * 0.53);
}

export class CatLab {
  constructor() {
    this.open = false;
    this.N = 101;
    this.n = 0;
    this.T = period(101);
    this.pattern = 'cat';
    this.photo = null;
    this.side = 0;
    this.frame = 0;
    this.timer = 0;
    this.playing = false;
    this.root = $('cat');
    this.portrait = $('cat-portrait');
    this.canvas = $('cat-canvas');
    this.image = document.createElement('canvas');
    this.bindControls();
    new ResizeObserver(() => this.open && this.resize()).observe($('cat-stage'));
    document.fonts?.ready.then(() => this.pattern === 'letter' && this.load());
  }

  show() {
    this.open = true;
    this.root.hidden = false;
    this.setSheet(false);
    this.load();
    this.resize(true);
  }

  hide() {
    this.stop();
    this.cancel();
    this.open = false;
    this.root.hidden = true;
  }

  setSheet(visible) {
    $('cat-sheet').hidden = !visible;
    $('cat-info').setAttribute('aria-expanded', String(visible));
  }

  resize(force = false) {
    const stage = $('cat-stage');
    const side = Math.floor(Math.min(stage.clientWidth, stage.clientHeight) - 12);
    if (side < 40 || (!force && side === this.side)) return;
    this.side = side;
    this.portrait.style.width = this.portrait.style.height = `${side}px`;
    this.canvas.width = this.canvas.height = Math.round(side * Math.min(window.devicePixelRatio || 1, 2.5));
    this.draw();
  }

  /* ───────────── immagine ───────────── */

  /** Ricampiona il motivo scelto sul reticolo N×N e riparte da zero. */
  load() {
    this.stop();
    this.cancel();
    const { N } = this;
    this.image.width = this.image.height = N;
    const g = this.image.getContext('2d', { willReadFrequently: true });
    if (this.pattern === 'photo' && this.photo) {
      const side = Math.min(this.photo.width, this.photo.height);
      g.drawImage(this.photo, (this.photo.width - side) / 2, (this.photo.height - side) / 2, side, side, 0, 0, N, N);
    } else if (this.pattern === 'letter') paintLetter(g, N);
    else paintCat(g, N);
    this.source = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer.slice(0));
    this.buffer = g.createImageData(N, N);
    this.T = period(N);
    this.n = 0;
    $('cat-step').max = this.T;
    this.render();
  }

  /** Aggiorna il reticolo al passo n e lo mostra. */
  render() {
    transport(this.source, new Uint32Array(this.buffer.data.buffer), this.N, this.n);
    this.image.getContext('2d').putImageData(this.buffer, 0, 0);
    this.draw();
    this.describe();
  }

  draw() {
    if (!this.side || !this.source) return;
    const g = this.canvas.getContext('2d');
    const W = this.canvas.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, W);
    g.drawImage(this.image, 0, 0, W, W);
  }

  describe() {
    const { n, T, N } = this;
    $('cat-step').value = n;
    $('cat-step-value').textContent = `${n} / ${T}`;
    let message = `Griglia ${N}×${N}: l’immagine torna identica dopo ${T} passi.`;
    if (n === T) message = `Passo ${T}: è tornata identica, pixel per pixel.`;
    else if (n > 0) message = `Passo ${n} di ${T}. Sono sempre gli stessi ${N * N} pixel, solo spostati.`;
    $('cat-readout').textContent = message;
    $('cat-back').disabled = n === 0;
    for (const button of $('cat-sizes').children) button.setAttribute('aria-pressed', String(Number(button.dataset.value) === N));
    for (const button of $('cat-patterns').children) button.setAttribute('aria-pressed', String(button.dataset.pattern === this.pattern));
  }

  go(n) {
    this.cancel();
    // oltre il periodo si ricomincia il giro
    this.n = n > this.T ? n - this.T : clamp(n, 0, this.T);
    this.render();
  }

  /* ───────────── un passo animato: stira, poi ritaglia e rimetti a posto ───────────── */

  cancel() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  animateStep() {
    this.stop();
    if (this.frame) {
      this.go(this.n + 1);
      return;
    }
    if (this.n >= this.T) this.go(0);
    if (calm()) {
      this.go(this.n + 1);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const s = clamp((now - start) / 2600, 0, 1);
      if (s >= 1) {
        this.frame = 0;
        this.go(this.n + 1);
        return;
      }
      this.drawFold(ease(clamp(s / 0.45, 0, 1)), ease(clamp((s - 0.55) / 0.42, 0, 1)));
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** stretch: 0 → 1 applica A^t; fold: 0 → 1 riporta ogni pezzo nel quadrato con una traslazione intera. */
  drawFold(stretch, fold) {
    const g = this.canvas.getContext('2d');
    const W = this.canvas.width;
    const zoom = stretch * (1 - fold);
    // finestra: da [0,1]² a [−0.1, 3.1] × [−0.6, 2.6]
    const size = 1 + 2.2 * zoom;
    const left = -0.1 * zoom;
    const bottom = -0.6 * zoom;
    const k = W / size;
    const X = (x) => (x - left) * k;
    const Y = (y) => W - (y - bottom) * k;
    const [a, b, c, d] = realPower(stretch);
    const N = this.N;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, W);
    g.imageSmoothingEnabled = false;
    // pixel (u, v) → punto (u/N, 1 − v/N) → A^t → schermo, traslato di −fold·(m, n)
    const place = (m, n) =>
      g.setTransform((k * a) / N, (-k * c) / N, (-k * b) / N, (k * d) / N, X(b - fold * m), Y(d - fold * n));
    if (fold === 0) {
      place(0, 0);
      g.drawImage(this.image, 0, 0);
    } else {
      for (let m = 0; m < 3; m++) {
        for (let n = 0; n < 2; n++) {
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.beginPath();
          g.rect(X((1 - fold) * m), Y((1 - fold) * n + 1), k, k);
          g.clip();
          place(m, n);
          g.drawImage(this.image, 0, 0);
          g.restore();
        }
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (zoom > 0.02) {
      // la griglia dei quadrati interi: i lati lungo cui si ritaglia
      g.strokeStyle = `rgba(234,215,166,${0.35 * zoom})`;
      g.lineWidth = Math.max(1, W / 700);
      for (let m = 0; m < 3; m++) for (let n = 0; n < 2; n++) g.strokeRect(X(m), Y(n + 1), k, k);
      g.strokeStyle = `rgba(255,221,140,${0.9 * zoom})`;
      g.lineWidth *= 2;
      g.strokeRect(X(0), Y(1), k, k);
    }
  }

  /* ───────────── avanzamento automatico ───────────── */

  stop() {
    clearTimeout(this.timer);
    this.playing = false;
    $('cat-play').textContent = 'Avvia';
    $('cat-play').setAttribute('aria-pressed', 'false');
  }

  play() {
    if (this.playing) {
      this.stop();
      return;
    }
    if (this.n >= this.T) this.go(0);
    this.playing = true;
    $('cat-play').textContent = 'Pausa';
    $('cat-play').setAttribute('aria-pressed', 'true');
    // i periodi lunghi scorrono più in fretta; i primi passi restano lenti per vederli
    const tick = () => {
      this.go(this.n + 1);
      if (this.n >= this.T) {
        this.stop();
        return;
      }
      const delay = this.n < 4 ? 700 : clamp(9000 / this.T, 40, 260);
      this.timer = setTimeout(tick, delay);
    };
    this.timer = setTimeout(tick, 150);
  }

  bindControls() {
    $('cat-sizes').replaceChildren(
      ...SIZES.map((N) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = `N = ${N}`;
        button.dataset.value = N;
        button.addEventListener('click', () => {
          this.N = N;
          this.load();
        });
        return button;
      }),
    );
    for (const button of $('cat-patterns').children) {
      button.addEventListener('click', () => {
        if (button.dataset.pattern === 'photo') {
          $('cat-file').click();
          return;
        }
        this.pattern = button.dataset.pattern;
        this.load();
      });
    }
    $('cat-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
        this.photo = image;
        this.pattern = 'photo';
        if (this.open) this.load();
      } catch {
        $('cat-readout').textContent = 'Questo file non si riesce a leggere come immagine.';
      } finally {
        URL.revokeObjectURL(url);
      }
    });
    $('cat-step').addEventListener('input', (e) => {
      this.stop();
      this.go(Number(e.target.value));
    });
    $('cat-fold').addEventListener('click', () => this.animateStep());
    $('cat-play').addEventListener('click', () => this.play());
    $('cat-back').addEventListener('click', () => {
      this.stop();
      this.go(this.n - 1);
    });
    $('cat-reset').addEventListener('click', () => {
      this.stop();
      this.go(0);
    });
    $('cat-info').addEventListener('click', () => this.setSheet($('cat-sheet').hidden));
    $('cat-sheet-close').addEventListener('click', () => this.setSheet(false));
  }
}
