/**
 * La sala di una curva piana: piano cartesiano su Canvas 2D, trascinamento e zoom,
 * parametro, elementi sovrapposti e scheda.
 */
import { compileEquation } from '../surfaces/parser.js';
import { traceImplicit } from './trace.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const it = (v) => v.toFixed(2).replace('.', ',').replace('-', '−');

/**
 * Disegna la curva su un canvas. `view` = { cx, cy, scale } con scale in pixel per unità;
 * usata sia dalla sala sia dalle copertine.
 */
export function paintCurve(g, width, height, curve, compiled, c, view, { show = true, grid = true, unit = 1 } = {}) {
  const { cx, cy, scale } = view;
  const X = (x) => width / 2 + (x - cx) * scale;
  const Y = (y) => height / 2 - (y - cy) * scale;
  const box = [cx - width / 2 / scale, cy - height / 2 / scale, cx + width / 2 / scale, cy + height / 2 / scale];
  g.clearRect(0, 0, width, height);
  g.lineCap = g.lineJoin = 'round';
  const stroke = (color, w) => { g.strokeStyle = color; g.lineWidth = w * unit; g.stroke(); };
  const line = (x1, y1, x2, y2) => { g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); };

  if (grid) {
    const step = [0.25, 0.5, 1, 2, 5, 10].find((s) => s * scale > 44 * unit) || 20;
    g.beginPath();
    for (let x = Math.ceil(box[0] / step) * step; x <= box[2]; x += step) line(x, box[1], x, box[3]);
    for (let y = Math.ceil(box[1] / step) * step; y <= box[3]; y += step) line(box[0], y, box[2], y);
    stroke('rgba(163,165,180,0.1)', 1);
    g.beginPath();
    line(box[0], 0, box[2], 0);
    line(0, box[1], 0, box[3]);
    stroke('rgba(163,165,180,0.42)', 1);
  }

  const extras = show && curve.extras;
  if (extras) {
    g.beginPath();
    for (const [a, b, k] of curve.extras.lines?.(c) || []) {
      // il punto della retta più vicino al centro della finestra, poi avanti e indietro lungo la direzione
      const n2 = a * a + b * b;
      const off = (a * cx + b * cy - k) / n2;
      const [px, py] = [cx - a * off, cy - b * off];
      const far = (width + height) / scale / Math.sqrt(n2);
      line(px + b * far, py - a * far, px - b * far, py + a * far);
    }
    for (const [[x1, y1], [x2, y2]] of curve.extras.segments?.(c) || []) line(x1, y1, x2, y2);
    stroke('rgba(196,165,107,0.55)', 1);
  }

  g.beginPath();
  if (curve.branches) {
    for (const branch of curve.branches(c)) branch.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y)));
  } else {
    const cell = 2.5 * unit;
    const F = (x, y) => compiled.f(x, y, 0, c);
    // lo scarto evita che i vertici della griglia cadano esattamente sui nodi
    const e = 0.137 / scale;
    for (const [x1, y1, x2, y2] of traceImplicit(F, box.map((v) => v + e), Math.ceil(width / cell), Math.ceil(height / cell))) line(x1, y1, x2, y2);
  }
  stroke('#f1eadb', 2.2);

  const dot = ([x, y], color, r) => {
    g.beginPath();
    g.arc(X(x), Y(y), r * unit, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
  };
  if (extras) for (const p of curve.extras.dots?.(c) || []) dot(p, '#c4a56b', 4);
  if (show) for (const p of curve.points?.(c) || []) dot(p, '#ff9d7a', 4);
}

export class CurveLab {
  constructor() {
    this.open = false;
    this.pointers = new Map();
    this.frame = 0;
    this.root = $('curve');
    this.stage = $('curve-stage');
    this.canvas = $('curve-canvas');
    this.bindControls();
    this.bindGestures();
    new ResizeObserver(() => this.draw()).observe(this.stage);
  }

  show(curve) {
    this.open = true;
    this.root.hidden = false;
    this.curve = curve;
    this.compiled = compileEquation(curve.equation);
    this.c = curve.param?.default ?? 0;
    this.showExtras = curve.extras?.on ?? false;
    this.pointers.clear();
    this.view = null;
    $('curve-title').textContent = curve.name;
    $('curve-formula').innerHTML = curve.formula;
    this.setSheet(false);
    this.buildControls();
    this.draw();
  }

  hide() {
    this.open = false;
    this.root.hidden = true;
    this.pointers.clear();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  setSheet(visible) {
    $('curve-sheet').hidden = !visible;
    $('curve-info').setAttribute('aria-expanded', String(visible));
  }

  /** La finestra iniziale: la semiampiezza richiesta sta nel lato più corto. */
  home() {
    const { cx, cy, half } = this.curve.view;
    return { cx, cy, zoom: 1, half };
  }

  scale() {
    return (Math.min(this.stage.clientWidth, this.stage.clientHeight) / 2 / this.view.half) * this.view.zoom;
  }

  draw() {
    if (!this.open || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const { clientWidth: w, clientHeight: h } = this.stage;
      if (!this.open || !w || !h) return;
      this.view ||= this.home();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      paintCurve(this.canvas.getContext('2d'), this.canvas.width, this.canvas.height, this.curve, this.compiled, this.c,
        { cx: this.view.cx, cy: this.view.cy, scale: this.scale() * dpr }, { show: this.showExtras, unit: dpr });
    });
  }

  buildControls() {
    const { curve } = this;
    const spec = curve.param;
    $('curve-param').hidden = !spec;
    $('curve-presets').hidden = !spec;
    if (spec) {
      $('curve-param-name').textContent = spec.label;
      Object.assign($('curve-slider'), { min: spec.min, max: spec.max, step: spec.step });
      $('curve-slider').setAttribute('aria-label', `Parametro ${spec.label}`);
      $('curve-presets').replaceChildren(...spec.presets.map(({ value, label }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = label;
        button.dataset.value = value;
        button.addEventListener('click', () => this.setParam(value));
        return button;
      }));
    }
    $('curve-extras').hidden = !curve.extras;
    $('curve-extras').textContent = curve.extras?.label || '';
    this.sync();
  }

  setParam(value) {
    this.c = value;
    this.sync();
    this.draw();
  }

  sync() {
    $('curve-extras').setAttribute('aria-pressed', String(this.showExtras));
    if (this.curve.param) {
      $('curve-slider').value = this.c;
      $('curve-value').textContent = it(this.c);
      for (const button of $('curve-presets').children) button.setAttribute('aria-pressed', String(Math.abs(Number(button.dataset.value) - this.c) < 1e-6));
    }
    const { sheet, name } = this.curve;
    const value = (v) => (typeof v === 'function' ? v(this.c) : v);
    $('curve-sheet-title').textContent = name;
    $('curve-sheet-body').innerHTML = `
      <p class="math">${this.curve.formula}</p>
      <h3>La sfida</h3><p>${sheet.challenge}</p>
      <h3>L’idea chiave</h3><p>${sheet.idea}</p>
      <h3>Sotto il cofano</h3><p>${value(sheet.hood)}</p>
      <h3>Per approfondire</h3><ul class="refs">${sheet.refs.map((r) => `<li>${r}</li>`).join('')}</ul>`;
  }

  bindControls() {
    $('curve-slider').addEventListener('input', (e) => this.setParam(Number(e.target.value)));
    $('curve-extras').addEventListener('click', () => {
      this.showExtras = !this.showExtras;
      this.sync();
      this.draw();
    });
    $('curve-reset').addEventListener('click', () => {
      this.view = this.home();
      this.draw();
    });
    $('curve-info').addEventListener('click', () => this.setSheet($('curve-sheet').hidden));
    $('curve-sheet-close').addEventListener('click', () => this.setSheet(false));
  }

  /** Ingrandisce tenendo fermo il punto dello schermo (clientX, clientY). */
  zoomAt(clientX, clientY, factor) {
    if (!this.view) return;
    const box = this.stage.getBoundingClientRect();
    const dx = clientX - box.left - box.width / 2;
    const dy = clientY - box.top - box.height / 2;
    const before = this.scale();
    this.view.zoom = clamp(this.view.zoom * factor, 0.3, 30);
    const k = 1 / before - 1 / this.scale();
    this.view.cx += dx * k;
    this.view.cy -= dy * k;
    this.draw();
  }

  bindGestures() {
    const stage = this.stage;
    const pair = () => {
      const [a, b] = [...this.pointers.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    stage.addEventListener('pointerdown', (e) => {
      stage.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) this.pinch = pair().d;
    });
    stage.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p || !this.view) return;
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      Object.assign(p, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.view.cx -= dx / this.scale();
        this.view.cy += dy / this.scale();
        this.draw();
      } else if (this.pointers.size === 2) {
        const now = pair();
        if (now.d > 0 && this.pinch > 0) this.zoomAt(now.x, now.y, now.d / this.pinch);
        this.pinch = now.d;
      }
    });
    const release = (e) => this.pointers.delete(e.pointerId);
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.ctrlKey ? clamp(e.deltaY, -40, 40) * 0.01 : e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0015);
      this.zoomAt(e.clientX, e.clientY, Math.exp(-delta));
    }, { passive: false });
    let gestureScale = 1;
    stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gestureScale = 1; });
    stage.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      if (this.pointers.size) return;
      this.zoomAt(e.clientX, e.clientY, e.scale / gestureScale);
      gestureScale = e.scale;
    });
    stage.addEventListener('keydown', (e) => {
      if (!this.view || e.metaKey || e.ctrlKey || e.altKey) return;
      const step = 40 / this.scale();
      const box = stage.getBoundingClientRect();
      const zoom = (f) => this.zoomAt(box.left + box.width / 2, box.top + box.height / 2, f);
      const keys = {
        ArrowLeft: () => { this.view.cx -= step; }, ArrowRight: () => { this.view.cx += step; },
        ArrowUp: () => { this.view.cy += step; }, ArrowDown: () => { this.view.cy -= step; },
        '+': () => zoom(1.25), '-': () => zoom(0.8), 0: () => { this.view = this.home(); },
      };
      if (!keys[e.key]) return;
      e.preventDefault();
      keys[e.key]();
      this.draw();
    });
  }
}

/** Immagine statica per la copertina di una curva. */
export function curveCover(curve, width = 440, height = 500) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const { cx, cy, half } = curve.view;
  // in copertina la curva riempie la card: finestra un po' più stretta della sala
  const scale = width / 2 / (half * (curve.extras?.lines ? 1 : 0.92));
  paintCurve(canvas.getContext('2d'), width, height, curve, compileEquation(curve.equation), curve.param?.default ?? 0,
    { cx, cy, scale }, { show: true, grid: false, unit: 1.6 });
  return canvas.toDataURL('image/png');
}
