/**
 * Galleria orizzontale «per sbieco»: trascinamento con inerzia, rotella, tastiera,
 * aggancio sulla card centrale. Non conosce il contenuto delle card.
 */

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Coverflow {
  /**
   * @param {HTMLElement} root    contenitore con classe .flow
   * @param {object} options      { onOpen(index, element), onChange(index, element) }
   */
  constructor(root, { onOpen, onChange } = {}) {
    this.root = root;
    this.onOpen = onOpen;
    this.onChange = onChange;
    this.items = [];
    this.pos = 0;
    this.target = 0;
    this.index = -1;
    this.frame = 0;
    this.drag = null;
    this.suppressClick = false;
    this.wheelSum = 0;
    this.wheelTimer = 0;
    this.arrows = [-1, 1].map((step) => this.arrow(step));
    this.bind();
    new ResizeObserver(() => this.layout()).observe(root);
  }

  setItems(elements, start = 0) {
    this.root.replaceChildren(...elements, ...this.arrows);
    this.items = elements;
    this.pos = this.target = clamp(start, 0, Math.max(0, elements.length - 1));
    this.index = -1;
    this.layout();
    this.announce();
  }

  go(index, { instant = false } = {}) {
    this.target = clamp(Math.round(index), 0, this.items.length - 1);
    if (instant || reducedMotion()) {
      this.pos = this.target;
      this.layout();
    } else {
      this.animate();
    }
    this.announce();
  }

  next(step = 1) {
    this.go(this.target + step);
  }

  announce() {
    if (this.target === this.index || !this.items.length) return;
    this.index = this.target;
    this.items.forEach((el, i) => {
      el.tabIndex = i === this.index ? 0 : -1;
      el.classList.toggle('is-current', i === this.index);
      el.setAttribute('aria-current', i === this.index ? 'true' : 'false');
    });
    this.arrows[0].disabled = this.index === 0;
    this.arrows[1].disabled = this.index === this.items.length - 1;
    this.onChange?.(this.index, this.items[this.index]);
  }

  arrow(step) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `flow-arrow flow-arrow--${step < 0 ? 'prev' : 'next'}`;
    button.tabIndex = -1;
    button.setAttribute('aria-label', step < 0 ? 'Precedente' : 'Successiva');
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${step < 0 ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5'}"/></svg>`;
    button.addEventListener('click', () => this.next(step));
    return button;
  }

  animate() {
    if (this.frame) return;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.pos += (this.target - this.pos) * (1 - Math.exp(-dt * 10));
      if (Math.abs(this.target - this.pos) < 0.001) this.pos = this.target;
      this.layout();
      this.frame = this.pos === this.target ? 0 : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  get cardWidth() {
    return this.items[0]?.offsetWidth || 260;
  }

  layout() {
    const w = this.cardWidth;
    for (let i = 0; i < this.items.length; i++) {
      const el = this.items[i];
      const d = i - this.pos;
      const a = Math.abs(d);
      const near = Math.min(a, 1);
      const far = Math.max(a - 1, 0);
      const x = Math.sign(d) * (near * w * 0.8 + far * w * 0.44);
      const z = -near * w * 0.5 - far * w * 0.2;
      const turn = -clamp(d, -1, 1) * 46;
      el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${turn.toFixed(2)}deg)`;
      el.style.zIndex = String(1000 - Math.round(a * 10));
      el.style.setProperty('--off', near.toFixed(3));
      el.style.setProperty('--fade', clamp(3.6 - a, 0, 1).toFixed(3));
      el.style.visibility = a > 3.6 ? 'hidden' : 'visible';
    }
  }

  bind() {
    const root = this.root;

    root.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.stop();
      this.suppressClick = false;
      this.drag = { id: e.pointerId, x0: e.clientX, x: e.clientX, t: e.timeStamp, start: this.pos, v: 0, active: false };
    });

    root.addEventListener('pointermove', (e) => {
      const drag = this.drag;
      if (!drag || e.pointerId !== drag.id) return;
      const total = e.clientX - drag.x0;
      if (!drag.active) {
        if (Math.abs(total) < 7) return;
        drag.active = true;
        root.setPointerCapture(e.pointerId);
        root.classList.add('is-dragging');
      }
      const unit = this.cardWidth * 0.72;
      const dt = Math.max(1, e.timeStamp - drag.t);
      drag.v = 0.7 * (-(e.clientX - drag.x) / unit / dt) + 0.3 * drag.v;
      drag.x = e.clientX;
      drag.t = e.timeStamp;
      let pos = drag.start - total / unit;
      const max = this.items.length - 1;
      if (pos < 0) pos *= 0.3; // resistenza elastica ai bordi
      if (pos > max) pos = max + (pos - max) * 0.3;
      this.pos = pos;
      this.layout();
    });

    const release = (e) => {
      const drag = this.drag;
      if (!drag || e.pointerId !== drag.id) return;
      this.drag = null;
      root.classList.remove('is-dragging');
      if (!drag.active) {
        this.animate();
        return;
      }
      this.suppressClick = true;
      const velocity = e.timeStamp - drag.t > 90 ? 0 : drag.v;
      this.go(this.pos + clamp(velocity * 190, -3, 3));
    };
    root.addEventListener('pointerup', release);
    root.addEventListener('pointercancel', release);

    root.addEventListener('click', (e) => {
      if (this.suppressClick) {
        this.suppressClick = false;
        e.preventDefault();
        return;
      }
      const el = e.target.closest('.card');
      const i = this.items.indexOf(el);
      if (i < 0) return;
      if (i === this.target && Math.abs(this.pos - i) < 0.35) this.onOpen?.(i, el);
      else this.go(i);
    });

    root.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const unit = e.deltaMode === 1 ? 33 : 1;
        const delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
        this.stop();
        this.wheelSum += delta;
        this.pos = clamp(this.pos + delta / 320, -0.2, this.items.length - 0.8);
        this.layout();
        clearTimeout(this.wheelTimer);
        this.wheelTimer = setTimeout(() => {
          const bias = this.wheelSum > 0 ? Math.ceil(this.pos - 0.12) : Math.floor(this.pos + 0.12);
          this.wheelSum = 0;
          this.go(bias);
        }, 110);
      },
      { passive: false },
    );

    root.addEventListener('keydown', (e) => {
      const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -this.items.length, End: this.items.length };
      if (!(e.key in moves)) return;
      e.preventDefault();
      this.next(moves[e.key]);
      this.items[this.index]?.focus({ preventScroll: true });
    });
  }
}
