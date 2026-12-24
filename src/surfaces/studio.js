/**
 * Lo Studio: vista a schermo intero di una superficie (o del calcolatore libero).
 * Gestisce orbita, gesti, controlli, scheda matematica e il ciclo di disegno su richiesta.
 */
import { compileEquation } from './parser.js';
import { clipToBall, findSingularPoints } from './geometry.js';
import { paramList, defaultValues, argumentFor } from './dataset.js';
import { Keypad } from './keypad.js';

export const PRESETS = [
  { label: 'Cuore di Taubin', equation: '(x^2 + 9/4 y^2 + z^2 - 1)^3 = x^2 z^3 + 9/80 y^2 z^3', R: 1.8 },
  { label: 'Giroide', equation: 'sin(x)cos(y) + sin(y)cos(z) + sin(z)cos(x) = c', R: 5, c: 0 },
  { label: 'Con un polo', equation: 'z = (x + y)/(x y - 1)', R: 5 },
  { label: 'Tanglecube', equation: 'x^4 - 5x^2 + y^4 - 5y^2 + z^4 - 5z^2 + 11.8 = 0', R: 3.6 },
];

/* raggio della sfera di taglio per un'equazione libera */
const CALCULATOR_R = 3;

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const signed = (v) => Number(v).toFixed(2).replace('-', '−');

const toggle = (label, pressed, onChange) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'chip';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(pressed));
  button.addEventListener('click', () => {
    const next = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(next));
    onChange(next);
  });
  return button;
};

/**
 * Rette, raggi e punti (in forma esatta) da sovrapporre a una superficie del catalogo.
 * `c` è ciò che restituisce argumentFor: il numero c oppure l'oggetto { a, b, c }.
 */
export function surfaceOverlays(surface, c, R, show) {
  const clip = (list) => list.map((l) => clipToBall(l, R)).filter(Boolean);
  const segments = [];
  const points = [];
  if (show.lines && surface.lines) segments.push(...clip(surface.lines.get(c)));
  if (show.extras && surface.extras) segments.push(...clip(surface.extras.get(c)));
  if (surface.isolated) points.push(...surface.isolated(c));
  if (show.points && surface.points?.get) points.push(...surface.points.get(c));
  return { segments, points };
}

export class Studio {
  constructor(renderer, { onOpenCalculator }) {
    this.renderer = renderer;
    this.onOpenCalculator = onOpenCalculator;
    this.root = $('studio');
    this.stage = $('stage');
    this.open = false;
    this.scene = null;
    this.frame = 0;
    this.idleTimer = 0;
    this.lowScale = 0.8;
    this.pointers = new Map();
    this.velocity = [0, 0];
    this.lastTap = 0;
    this.bindGestures();
    this.bindControls();
    this.keypad = new Keypad({
      input: $('equation'),
      panel: $('keypad'),
      toggle: $('keypad-toggle'),
      root: this.root,
      onSubmit: () => $('equation-form').requestSubmit(),
    });
    new ResizeObserver(() => this.invalidate()).observe(this.stage);
    renderer.onRestore = () => this.invalidate();
  }

  /* ───────────── apertura e chiusura ───────────── */

  show() {
    cancelAnimationFrame(this.glideFrame);
    clearTimeout(this.nodesTimer);
    this.open = true;
    this.root.hidden = false;
    this.keypad.close();
    if (this.renderer.available) this.stage.prepend(this.renderer.canvas);
    $('no-webgl').hidden = this.renderer.available;
  }

  hide() {
    this.keypad.close();
    this.open = false;
    this.root.hidden = true;
    this.velocity = [0, 0];
    this.pointers.clear();
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.glideFrame);
    clearTimeout(this.idleTimer);
    clearTimeout(this.nodesTimer);
    this.frame = 0;
    this.renderer.canvas.remove();
  }

  showSurface(surface) {
    this.show();
    this.mode = 'surface';
    this.root.dataset.mode = 'surface';
    this.surface = surface;
    this.compiled = compileEquation(surface.equation);
    this.state = {
      params: defaultValues(surface),
      R: surface.view.boundRadius,
      defaultR: surface.view.boundRadius,
      dist: surface.view.camDistance,
      yaw: surface.view.yaw,
      pitch: surface.view.pitch,
      opacity: 1,
      zoom: 1,
      cutAxis: 'z',
      cut: 1,
      axes: false,
      levels: false,
      lines: surface.lines?.on ?? false,
      extras: surface.extras?.on ?? false,
      points: surface.points?.on ?? false,
    };
    $('studio-title').textContent = surface.name;
    $('studio-formula').innerHTML = surface.formula;
    this.buildParams(paramList(surface), surface.param?.presets);
    this.buildToggles();
    this.syncSliders();
    this.buildInfo();
    this.setSheet(false);
    this.safeCompile(this.compiled);
    this.refreshOverlays();
    this.invalidate();
  }

  showCalculator(equation) {
    this.show();
    this.mode = 'calculator';
    this.root.dataset.mode = 'calculator';
    this.surface = null;
    this.state = {
      params: { a: 1, b: 1, c: 1 }, R: CALCULATOR_R, defaultR: CALCULATOR_R, dist: CALCULATOR_R * 3, yaw: -0.9, pitch: 0.4, opacity: 1, zoom: 1,
      cutAxis: 'z', cut: 1, axes: true, levels: false, lines: false, extras: false, points: false,
    };
    this.compiled = null;
    this.example = null;
    this.singular = [];
    this.specs = {};
    this.buildParams([]);
    $('studio-title').textContent = 'Calcolatore libero';
    $('studio-formula').textContent = 'F(x, y, z) = 0';
    this.setSheet(false);
    this.buildToggles();
    this.syncSliders();
    this.refreshOverlays();
    const preset = PRESETS.find((p) => p.equation === equation);
    const source = equation || PRESETS[0].equation;
    if (preset || !equation) this.applyPreset(preset || PRESETS[0]);
    else {
      $('equation').value = source;
      this.submitEquation();
    }
  }

  /** Porta nel calcolatore la superficie aperta, con parametro e inquadratura correnti. */
  seedFromSurface() {
    this.seed = {
      params: { ...this.state.params },
      specs: Object.fromEntries(paramList(this.surface).map((spec) => [spec.name, spec])),
      R: this.state.R,
    };
    this.onOpenCalculator(this.surface.equation);
  }

  applyPreset(preset) {
    $('equation').value = preset.equation;
    this.state.R = this.state.defaultR = preset.R;
    this.state.dist = preset.R * 3;
    this.state.zoom = 1;
    this.specs = {};
    if (preset.c !== undefined) this.state.params.c = preset.c;
    this.example = preset.equation;
    this.submitEquation();
  }

  /** Un'equazione scritta a mano non eredita il raggio di taglio di un esempio: la nasconderebbe. */
  leaveExample() {
    if (!this.example || $('equation').value === this.example) return;
    this.example = null;
    this.state.R = this.state.defaultR = CALCULATOR_R;
    this.state.dist = CALCULATOR_R * 3;
    this.state.zoom = 1;
  }

  safeCompile(compiled) {
    if (!this.renderer.available) return true;
    try {
      this.renderer.program(compiled);
      return true;
    } catch (error) {
      this.setMessage(error.message, true);
      return false;
    }
  }

  submitEquation() {
    const source = $('equation').value;
    let compiled;
    try {
      compiled = compileEquation(source);
    } catch (error) {
      this.setMessage(error.message, true);
      return false;
    }
    if (!this.safeCompile(compiled)) return false; // la superficie visibile resta intatta
    if (this.seed) {
      Object.assign(this.state.params, this.seed.params);
      this.specs = this.seed.specs; // stessi intervalli che aveva nella galleria
      this.state.R = this.state.defaultR = this.seed.R;
      this.state.dist = this.seed.R * 3;
      this.seed = null;
    }
    this.compiled = compiled;
    this.singular = [];
    this.state.points = false;
    const degree = compiled.degree === null ? 'non polinomiale' : `grado ${compiled.degree}`;
    this.setMessage(`Letta come ${compiled.html} <span class="dim">(${degree})</span>`);
    $('studio-formula').innerHTML = compiled.html;
    this.buildParams(compiled.params.map((name) => this.specs[name] || { name, min: -7, max: 7, step: 0.01 }));
    this.syncSliders();
    this.refreshOverlays();
    this.invalidate();
    return true;
  }

  setMessage(html, isError = false) {
    const box = $('equation-message');
    box.classList.toggle('is-error', isError);
    if (isError) box.textContent = html;
    else box.innerHTML = html;
  }

  findSingular() {
    if (!this.compiled) return;
    const button = $('find-singular');
    button.disabled = true;
    button.textContent = 'Cerco…';
    setTimeout(() => {
      const { points, nonIsolated } = findSingularPoints(this.compiled, this.argument(), this.state.R);
      this.singular = nonIsolated && points.length > 24 ? [] : points;
      this.state.points = true;
      const radius = `nella sfera di raggio ${this.state.R.toFixed(2)}`;
      let message;
      if (nonIsolated) message = `Trovati punti singolari degeneri o non isolati ${radius}: probabilmente c’è una curva singolare${this.singular.length ? '' : ', non evidenziata'}.`;
      else if (points.length === 0) message = `Nessun punto singolare reale trovato ${radius}.`;
      else message = `${points.length} ${points.length === 1 ? 'punto singolare reale' : 'punti singolari reali'} ${radius}.`;
      this.setMessage(`${message} <span class="dim">Ricerca numerica, non è una dimostrazione.</span>`);
      button.disabled = false;
      button.textContent = 'Cerca punti singolari';
      this.invalidate();
    }, 30);
  }

  /* ───────────── controlli ───────────── */

  /** Il valore da passare a catalogo, ricerca numerica e scheda. */
  argument() {
    return this.surface ? argumentFor(this.surface, this.state.params) : this.state.params;
  }

  /** Un cursore per ciascun parametro; i valori notevoli solo per la famiglia a un parametro. */
  buildParams(specs, presets = []) {
    $('param-block').hidden = specs.length === 0;
    this.sliders = new Map();
    $('param-sliders').replaceChildren(
      ...specs.map((spec) => {
        const row = document.createElement('label');
        row.className = 'slider';
        row.innerHTML = '<span class="math"></span><input type="range"><output class="math"></output>';
        const [name, input, output] = row.children;
        name.textContent = spec.label || spec.name;
        Object.assign(input, { min: spec.min, max: spec.max, step: spec.step });
        const value = clamp(this.state.params[spec.name] ?? 1, spec.min, spec.max);
        this.state.params[spec.name] = value;
        input.value = value;
        output.textContent = signed(value);
        input.addEventListener('input', () => {
          cancelAnimationFrame(this.glideFrame);
          this.setParam(spec.name, Number(input.value));
          this.invalidate(true);
        });
        this.sliders.set(spec.name, { input, output });
        return row;
      }),
    );
    $('param-presets').hidden = !presets.length;
    $('param-presets').replaceChildren(
      ...presets.map(({ value, label }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = label;
        button.dataset.value = value;
        button.addEventListener('click', () => this.glide(value));
        return button;
      }),
    );
    this.markPresets();
  }

  markPresets() {
    for (const button of $('param-presets').children) {
      button.setAttribute('aria-pressed', String(Math.abs(Number(button.dataset.value) - this.state.params.c) < 1e-6));
    }
  }

  setParam(name, value) {
    this.state.params[name] = value;
    const slider = this.sliders.get(name);
    if (slider) {
      slider.input.value = value;
      slider.output.textContent = signed(value);
    }
    this.markPresets();
    this.refreshOverlays();
    if (this.mode === 'surface') this.buildInfo();
    if (this.mode === 'calculator') this.singular = [];
  }

  /** Transizione continua fino a un preset: la deformazione è parte del contenuto. */
  glide(target) {
    cancelAnimationFrame(this.glideFrame);
    const from = this.state.params.c;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.setParam('c', target);
      this.invalidate();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      if (!this.open) return;
      const s = clamp((now - start) / 900, 0, 1);
      const eased = s < 0.5 ? 4 * s ** 3 : 1 - (-2 * s + 2) ** 3 / 2;
      this.setParam('c', s === 1 ? target : from + (target - from) * eased);
      this.invalidate(s < 1); // in movimento a risoluzione ridotta, l'ultimo fotogramma pieno
      if (s < 1) this.glideFrame = requestAnimationFrame(step);
    };
    this.glideFrame = requestAnimationFrame(step);
  }

  buildToggles() {
    const s = this.surface;
    const set = (key) => (value) => {
      this.state[key] = value;
      this.refreshOverlays();
      this.invalidate();
    };
    const chips = [];
    if (s?.lines) chips.push(toggle(s.lines.label, this.state.lines, set('lines')));
    if (s?.points) chips.push(toggle(s.points.label, this.state.points, set('points')));
    if (s?.extras) chips.push(toggle(s.extras.label, this.state.extras, set('extras')));
    chips.push(toggle('Assi', this.state.axes, set('axes')));
    chips.push(toggle('Curve di livello', this.state.levels, set('levels')));
    $('toggles').replaceChildren(...chips);
  }

  syncSliders() {
    const R = $('radius');
    R.min = (this.state.defaultR * 0.4).toFixed(2);
    R.max = (this.state.defaultR * (this.mode === 'calculator' ? 4 : 2.2)).toFixed(2);
    R.value = this.state.R;
    $('radius-value').textContent = this.state.R.toFixed(2);
    $('transparency').value = 1 - this.state.opacity;
    $('transparency-value').textContent = `${Math.round((1 - this.state.opacity) * 100)}%`;
    $('cut').value = this.state.cut;
    $('cut-value').textContent = this.state.cut >= 1 ? 'intera' : `${this.state.cutAxis} ≤ ${signed(this.cutValue())}`;
    for (const button of $('cut-axis').children) button.setAttribute('aria-pressed', String(button.dataset.axis === this.state.cutAxis));
  }

  cutValue() {
    return this.state.cut * this.state.R;
  }

  bindControls() {
    const on = (id, event, handler) => $(id).addEventListener(event, handler);
    on('radius', 'input', (e) => {
      this.state.R = Number(e.target.value);
      this.refreshOverlays();
      this.syncSliders();
      this.invalidate(true);
    });
    on('transparency', 'input', (e) => {
      this.state.opacity = 1 - Number(e.target.value);
      this.syncSliders();
      this.invalidate(true);
    });
    on('cut', 'input', (e) => {
      this.state.cut = Number(e.target.value);
      this.syncSliders();
      this.invalidate(true);
    });
    for (const button of $('cut-axis').children) {
      button.addEventListener('click', () => {
        this.state.cutAxis = button.dataset.axis;
        if (this.state.cut >= 1) this.state.cut = 0;
        this.syncSliders();
        this.invalidate();
      });
    }
    on('reset-view', 'click', () => this.resetView());
    on('adjust-button', 'click', () => {
      const panel = $('adjust');
      panel.hidden = !panel.hidden;
      $('adjust-button').setAttribute('aria-expanded', String(!panel.hidden));
    });
    on('info-button', 'click', () => this.setSheet($('sheet').hidden));
    on('sheet-close', 'click', () => this.setSheet(false));
    on('open-calculator', 'click', () => this.seedFromSurface());
    on('equation-form', 'submit', (e) => {
      e.preventDefault();
      $('equation').blur();
      this.leaveExample();
      // con un errore il tastierino resta aperto, per correggere
      if (this.submitEquation()) this.keypad.close();
    });
    on('equation', 'keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        $('equation-form').requestSubmit();
      }
    });
    on('find-singular', 'click', () => this.findSingular());
    const examples = document.createElement('span');
    examples.className = 'row-label';
    examples.textContent = 'Esempi';
    $('calc-presets').replaceChildren(
      examples,
      ...PRESETS.map((preset) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = preset.label;
        button.addEventListener('click', () => this.applyPreset(preset));
        return button;
      }),
    );
  }

  setSheet(visible) {
    $('sheet').hidden = !visible;
    $('info-button').setAttribute('aria-expanded', String(visible));
    this.invalidate();
  }

  buildInfo() {
    const s = this.surface;
    if (!s) return;
    const value = (v) => (typeof v === 'function' ? v(this.argument()) : v);
    $('sheet-title').textContent = s.name;
    $('sheet-body').innerHTML = `
      <p class="math">${s.formula}</p>
      <dl>
        <dt>Grado</dt><dd>${s.degree ?? 'non polinomiale'}</dd>
        ${s.info.homogeneous ? `<dt>Chiusura proiettiva</dt><dd class="math">${s.info.homogeneous}</dd>` : ''}
        <dt>Singolarità</dt><dd>${value(s.info.singular)}</dd>
      </dl>
      <h3>Geometria</h3>
      ${value(s.info.facts).map((fact) => `<p>${fact}</p>`).join('')}`;
  }

  /* ───────────── sovrapposizioni ───────────── */

  refreshOverlays() {
    const { state, surface } = this;
    const { segments, points } = surface
      ? surfaceOverlays(surface, this.argument(), state.R, state)
      : { segments: [], points: [] };
    this.segments = segments;
    this.points = points;
    clearTimeout(this.nodesTimer);
    if (surface?.points?.numeric && state.points) {
      const key = `${surface.id}:${JSON.stringify(state.params)}`;
      if (this.numericKey === key) this.points.push(...this.numeric);
      else {
        // Newton costa decine di millisecondi: si calcola solo quando il parametro si ferma
        this.nodesTimer = setTimeout(() => {
          this.numeric = findSingularPoints(this.compiled, this.argument(), surface.view.boundRadius, { seeds: 13 }).points;
          this.numericKey = key;
          this.refreshOverlays();
          this.invalidate();
        }, 180);
      }
    }
    const L = state.R * 1.08;
    this.axisSegments = state.axes ? [[[-L, 0, 0], [L, 0, 0]], [[0, -L, 0], [0, L, 0]], [[0, 0, -L], [0, 0, L]]] : [];
  }

  /* ───────────── disegno ───────────── */

  sceneDescription() {
    const { state } = this;
    const view = this.surface?.view;
    const points = this.mode === 'calculator' ? (state.points ? this.singular : []) : this.points;
    // negli schermi orizzontali la scena arretra un poco, per lasciare aria attorno al titolo
    const framing = this.stage.clientWidth > this.stage.clientHeight * 1.2 ? 1.14 : 1;
    // pannello laterale aperto su desktop: l'oggetto resta centrato nello spazio libero
    // (e, sugli schermi non larghissimi, a destra del pannello dei comandi)
    const sheet = $('sheet');
    const wide = window.matchMedia('(min-width: 900px) and (min-height: 560px)').matches;
    const left = wide && this.stage.clientWidth < 1400 ? this.root.querySelector('.dock').offsetWidth * 0.7 : 0;
    const right = !sheet.hidden && window.matchMedia('(min-width: 900px)').matches ? sheet.offsetWidth : 0;
    const shift = (left - right) / 2 / this.stage.clientWidth;
    return {
      equation: this.compiled,
      R: state.R,
      params: state.params,
      yaw: state.yaw,
      pitch: state.pitch,
      dist: state.dist * (state.R / state.defaultR) ** 0.7 * state.zoom * framing,
      maxSteps: view?.maxSteps ?? 280,
      stepScale: view?.stepScale ?? 0.55,
      opacity: clamp(state.opacity, 0.15, 1),
      cut: state.cut < 1 ? { axis: state.cutAxis, value: this.cutValue() } : null,
      levels: state.levels,
      segments: this.segments,
      axisSegments: this.axisSegments,
      points,
      shift: [shift, 0],
    };
  }

  /** Ridisegna. Con interactive = true usa la risoluzione ridotta e rifinisce appena ci si ferma. */
  invalidate(interactive = false) {
    if (!this.open || !this.renderer.available) return;
    this.interactive = this.interactive || interactive;
    if (this.frame) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      this.draw(now);
    });
  }

  draw(now) {
    if (!this.open || !this.compiled || this.renderer.lost) return;
    if (!this.segments) this.refreshOverlays();
    const dpr = window.devicePixelRatio || 1;
    // da fermi: fino a 2× su computer (Retina), 2,5× sugli schermi 3× dei telefoni, con un tetto ai pixel
    const cap = window.matchMedia('(pointer: fine)').matches ? 2 : 2.5;
    const budget = Math.sqrt(4.5e6 / Math.max(1, this.stage.clientWidth * this.stage.clientHeight));
    const full = Math.max(1, Math.min(cap, Math.max(dpr, 1.5), budget));
    const low = this.interactive;
    if (low && this.lastDraw && now - this.lastDraw < 200) {
      // risoluzione adattiva in base al tempo tra fotogrammi
      const delta = now - this.lastDraw;
      this.lowScale = clamp(this.lowScale * (delta > 26 ? 0.9 : delta < 19 ? 1.04 : 1), 0.6, 1);
    }
    this.lastDraw = low ? now : 0;
    const scale = low ? this.lowScale : full;
    try {
      this.renderer.draw(this.sceneDescription(), this.stage.clientWidth * scale, this.stage.clientHeight * scale);
    } catch (error) {
      this.setMessage(error.message, true);
    }
    this.interactive = false;
    clearTimeout(this.idleTimer);
    if (low) this.idleTimer = setTimeout(() => this.invalidate(), 160);
    if (this.pointers.size === 0 && Math.hypot(...this.velocity) > 0.0004) {
      this.rotate(this.velocity[0], this.velocity[1]);
      this.velocity = this.velocity.map((v) => v * 0.93);
      this.invalidate(true);
    }
  }

  rotate(dyaw, dpitch) {
    this.state.yaw += dyaw;
    this.state.pitch = clamp(this.state.pitch + dpitch, -1.52, 1.52);
  }

  zoomBy(factor) {
    this.state.zoom = clamp(this.state.zoom * factor, 0.3, 2.6);
  }

  resetView() {
    const view = this.surface?.view || { yaw: -0.9, pitch: 0.4 };
    this.velocity = [0, 0];
    Object.assign(this.state, { yaw: view.yaw, pitch: view.pitch, zoom: 1 });
    this.invalidate();
  }

  bindGestures() {
    const stage = this.stage;
    const spread = () => {
      const [a, b] = [...this.pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      stage.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp });
      this.velocity = [0, 0];
      if (this.pointers.size === 2) this.pinch = spread();
    });

    stage.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.pointers.size === 1) {
        const k = 3.4 / Math.min(stage.clientWidth, stage.clientHeight);
        this.rotate(-dx * k, dy * k);
        this.velocity = [-dx * k, dy * k];
        this.moved = e.timeStamp;
      } else if (this.pointers.size === 2) {
        const d = spread();
        if (d > 0 && this.pinch > 0) this.zoomBy(this.pinch / d);
        this.pinch = d;
      }
      this.invalidate(true);
    });

    const release = (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      this.pointers.delete(e.pointerId);
      const tap = Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8 && e.timeStamp - p.t < 260;
      if (tap && this.pointers.size === 0) {
        if (e.timeStamp - this.lastTap < 320) {
          this.resetView();
          this.lastTap = 0;
        } else this.lastTap = e.timeStamp;
      }
      if (e.timeStamp - this.moved > 80 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.velocity = [0, 0];
      this.invalidate(Math.hypot(...this.velocity) > 0.0004);
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);

    stage.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        // ctrlKey: è il pizzico sul trackpad (Chrome, Firefox), con passi molto piccoli
        const delta = e.ctrlKey ? clamp(e.deltaY, -40, 40) * 0.01 : e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0012);
        this.zoomBy(Math.exp(delta));
        this.invalidate(true);
      },
      { passive: false },
    );

    // Safari sul Mac segnala il pizzico del trackpad con eventi propri; sul tocco bastano i pointer
    let gestureScale = 1;
    stage.addEventListener('gesturestart', (e) => {
      e.preventDefault();
      gestureScale = 1;
    });
    stage.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      if (this.pointers.size) return;
      this.zoomBy(gestureScale / e.scale);
      gestureScale = e.scale;
      this.invalidate(true);
    });

    // tastiera: vale in tutto lo studio, tranne mentre si scrive o si usa un cursore
    document.addEventListener('keydown', (e) => {
      if (!this.open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest?.('input, textarea, #sheet')) return;
      const keys = {
        ArrowLeft: () => this.rotate(0.12, 0),
        ArrowRight: () => this.rotate(-0.12, 0),
        ArrowUp: () => this.rotate(0, 0.1),
        ArrowDown: () => this.rotate(0, -0.1),
        '+': () => this.zoomBy(0.9),
        '-': () => this.zoomBy(1.1),
        0: () => this.resetView(),
      };
      if (!keys[e.key]) return;
      e.preventDefault();
      keys[e.key]();
      this.invalidate(true);
    });
  }
}
