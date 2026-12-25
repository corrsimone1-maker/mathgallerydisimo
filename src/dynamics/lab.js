/**
 * L'ossatura comune delle opere dinamiche: intestazione, palco, comandi, scheda a scomparsa
 * e un ciclo di animazione che si ferma quando la sala è nascosta.
 */
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

export const it = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');

export function el(tag, className = '', content = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.innerHTML = content;
  return node;
}

export class Lab {
  constructor({ id, title, formula, sheet, parent = '#/dinamica' }) {
    this.parent = parent;
    this.id = id;
    this.title = title;
    this.open = false;
    this.playing = true;
    this.frame = 0;
    this.root = el('section', 'studio lab', `
      <header class="studio-bar">
        <button type="button" class="icon-button" data-role="back" aria-label="Torna alla sala">${BACK}</button>
        <div class="studio-heading"><h1>${title}</h1><p class="math">${formula}</p></div>
        <button type="button" class="button button--quiet" data-role="info" aria-expanded="false">Scheda</button>
      </header>
      <div class="duo-stage"></div>
      <div class="dock"></div>
      <aside class="sheet" hidden>
        <header><h2>${sheet.title}</h2><button type="button" class="icon-button" data-role="close" aria-label="Chiudi la scheda">${CLOSE}</button></header>
        <div class="sheet-body">
          <h3>La sfida</h3><p>${sheet.challenge}</p>
          <h3>L’idea chiave</h3><p>${sheet.idea}</p>
          <h3>Sotto il cofano</h3>${sheet.hood.map((p) => `<p>${p}</p>`).join('')}
          <h3>Per approfondire</h3><ul class="refs">${sheet.refs.map((r) => `<li>${r}</li>`).join('')}</ul>
        </div>
      </aside>`);
    this.root.id = `work-${id}`;
    this.root.setAttribute('aria-label', title);
    this.root.hidden = true;
    document.body.append(this.root);
    const role = (name) => this.root.querySelector(`[data-role="${name}"]`);
    this.backButton = role('back');
    this.infoButton = role('info');
    this.sheet = this.root.querySelector('.sheet');
    this.stage = this.root.querySelector('.duo-stage');
    this.dock = this.root.querySelector('.dock');
    this.infoButton.addEventListener('click', () => this.setSheet(this.sheet.hidden));
    role('close').addEventListener('click', () => this.setSheet(false));
    this.observer = new ResizeObserver(() => this.open && this.resize());
    this.panels = [];
  }

  /** Un riquadro del palco con il suo canvas. */
  panel(className, label) {
    const box = el('div', `panel ${className}`);
    const canvas = el('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
    box.append(canvas);
    this.stage.append(box);
    this.observer.observe(box);
    const panel = { box, canvas, g: canvas.getContext('2d') };
    this.panels.push(panel);
    return panel;
  }

  /** Una riga di pulsanti: [etichetta, azione]. */
  row(label, entries) {
    const row = el('div', 'row');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', label);
    const buttons = entries.map(([text, action]) => {
      const button = el('button', 'chip', text);
      button.type = 'button';
      button.addEventListener('click', () => action(button));
      return button;
    });
    row.append(...buttons);
    this.dock.append(row);
    return buttons;
  }

  slider(symbol, { min, max, step, value, label }, onInput) {
    const box = el('label', 'slider', `<span class="math">${symbol}</span><input type="range"><output class="math"></output>`);
    const input = box.querySelector('input');
    Object.assign(input, { min, max, step, value });
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => onInput(+input.value));
    this.dock.append(box);
    return { input, output: box.querySelector('output') };
  }

  readoutBox() {
    const box = el('p', 'readout');
    box.setAttribute('aria-live', 'polite');
    this.dock.append(box);
    return box;
  }

  setSheet(visible) {
    this.sheet.hidden = !visible;
    this.infoButton.setAttribute('aria-expanded', String(visible));
  }

  /** Adatta i canvas ai riquadri; restituisce la densità di pixel usata. */
  resize() {
    this.scale = Math.min(window.devicePixelRatio || 1, 2);
    for (const { box, canvas } of this.panels) {
      const [w, h] = [Math.round(box.clientWidth * this.scale), Math.round(box.clientHeight * this.scale)];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    this.draw();
  }

  show() {
    this.open = true;
    this.root.hidden = false;
    this.setSheet(false);
    this.playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onShow?.();
    this.resize();
    let last = 0;
    cancelAnimationFrame(this.frame);
    const tick = (now) => {
      if (!this.open) return;
      this.frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      this.tick(dt);
    };
    this.frame = requestAnimationFrame(tick);
  }

  hide() {
    this.open = false;
    this.root.hidden = true;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.onHide?.();
  }
}
