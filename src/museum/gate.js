/**
 * Il portone del museo: un portale a carena con il disco di Poincaré nella lunetta e la
 * citazione sul muro. «Entra» apre i due battenti, si attraversa una fuga di archi fino al
 * disco in fondo, e il buio si dissolve sulle sale.
 */
import { tiling, geodesic } from './tiling.js';
import { drawPassage, walked } from './passage.js';

const CX = 180;
const SPRING = 232; // imposta dell'arco, nelle coordinate del disegno (360 × 560)
const BASE = 502; // soglia
const DOOR = { left: 88, top: 258, half: 92, height: BASE - 258 };

const fix = (v) => Number(v.toFixed(2));

/* la carena: metà sinistra convessa in basso e concava in cima, poi lo specchio */
const ogee = (a, h) =>
  `C ${CX - a} ${fix(SPRING - 0.75 * h)} ${CX} ${fix(SPRING - 0.35 * h)} ${CX} ${SPRING - h}` +
  ` C ${CX} ${fix(SPRING - 0.35 * h)} ${CX + a} ${fix(SPRING - 0.75 * h)} ${CX + a} ${SPRING}`;
const arch = (a, h, foot = BASE) => `M ${CX - a} ${foot} L ${CX - a} ${SPRING} ${ogee(a, h)} L ${CX + a} ${foot}`;

/* punto della carena al parametro t, per i giunti fra i conci */
const onArch = (a, h, t, side) => {
  const s = 1 - t;
  return [CX + side * a * s * s * (1 + 2 * t), SPRING - h * (2.25 * s * s * t + 1.05 * s * t * t + t ** 3)];
};

/** Il disco di Poincaré tassellato {7,3}, centrato in (x, y) con raggio R. */
function disc(x, y, R) {
  const { edges } = tiling(7, 3, 0.95);
  const at = ([u, v]) => `${fix(x + R * u)} ${fix(y + R * v)}`;
  const paths = edges.map(([a, b]) => {
    const g = geodesic(a, b);
    const middle = Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const width = fix(Math.max(0.18, 1.1 * (1 - middle * middle)));
    let d = `M ${at(a)} L ${at(b)}`;
    if (g) {
      const turn = (a[0] - g.cx) * (b[1] - g.cy) - (a[1] - g.cy) * (b[0] - g.cx);
      d = `M ${at(a)} A ${fix(g.r * R)} ${fix(g.r * R)} 0 0 ${turn > 0 ? 1 : 0} ${at(b)}`;
    }
    return `<path d="${d}" stroke-width="${width}"/>`;
  });
  return `
    <circle cx="${x}" cy="${y}" r="${R}" fill="#090d1b"/>
    <g fill="none" stroke="#ead7a6" stroke-linecap="round">${paths.join('')}</g>
    <circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#c4a56b" stroke-width="2.2"/>
    <circle cx="${x}" cy="${y}" r="${R + 5}" fill="none" stroke="rgba(196,165,107,.45)" stroke-width=".8"/>`;
}

function stonework() {
  const joints = [];
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 8; k++) {
      const [x1, y1] = onArch(128, 192, k / 9, side);
      const [x2, y2] = onArch(142, 204, k / 9, side);
      joints.push(`M ${fix(x1)} ${fix(y1)} L ${fix(x2)} ${fix(y2)}`);
    }
    for (let y = SPRING + 34; y < BASE; y += 34) joints.push(`M ${CX + side * 128} ${y} h ${side * 14}`);
  }
  const column = (x) => `
    <rect x="${x + 4}" y="268" width="10" height="220" fill="url(#gate-shaft)"/>
    <path d="M ${x} 258 h 18 l -4 12 h -10 Z M ${x + 4} 488 h 10 l 4 14 h -18 Z" fill="#8c7446"/>`;
  const lamp = (x) => `
    <circle cx="${x}" cy="318" r="38" fill="url(#gate-lamp)"/>
    <path d="M ${x - 5} 310 h 10 l -2.5 18 h -5 Z" fill="#ead7a6"/>
    <path d="M ${x - 7} 309 h 14 M ${x} 300 v 9 M ${x - 4} 331 h 8" stroke="#c4a56b" stroke-width="1.4" fill="none"/>`;
  return `
  <svg class="gate-stone" viewBox="0 0 360 560" aria-hidden="true">
    <defs>
      <linearGradient id="gate-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#222b4a"/><stop offset="1" stop-color="#10162b"/></linearGradient>
      <linearGradient id="gate-shaft" x1="0" x2="1"><stop offset="0" stop-color="#4b4032"/><stop offset=".45" stop-color="#b99c62"/><stop offset="1" stop-color="#3a3228"/></linearGradient>
      <radialGradient id="gate-lamp"><stop offset="0" stop-color="#d8c89c" stop-opacity=".14"/><stop offset="1" stop-color="#d8c89c" stop-opacity="0"/></radialGradient>
    </defs>
    ${lamp(18)}${lamp(342)}
    <path d="${arch(142, 204)} Z" fill="url(#gate-wall)" stroke="#c4a56b" stroke-width="1.4"/>
    <path d="${joints.join(' ')}" stroke="rgba(196,165,107,.28)" stroke-width=".8" fill="none"/>
    <path d="${arch(128, 192)}" fill="none" stroke="rgba(196,165,107,.55)" stroke-width="1"/>
    <path d="${arch(114, 180)} Z" fill="#0b1020" stroke="#c4a56b" stroke-width="2"/>
    <path d="${arch(108, 172, SPRING)}" fill="none" stroke="rgba(196,165,107,.35)" stroke-width=".8"/>
    ${disc(CX, 172, 50)}
    <rect x="66" y="${SPRING}" width="228" height="26" fill="#151c33" stroke="#c4a56b" stroke-width="1.2"/>
    <text x="${CX}" y="250" text-anchor="middle" class="gate-name">MATHGALLERY DI SIMO</text>
    ${column(68)}${column(274)}
    <path d="M ${CX} 28 v -14" stroke="#c4a56b" stroke-width="1.6"/>
    <path d="M ${CX} 2 l 6 9 l -6 9 l -6 -9 Z" fill="#ead7a6"/>
    <g fill="#141a30" stroke="rgba(196,165,107,.5)" stroke-width="1">
      <rect x="46" y="${BASE}" width="268" height="15"/>
      <rect x="30" y="${BASE + 15}" width="300" height="17"/>
      <rect x="14" y="${BASE + 32}" width="332" height="20"/>
    </g>
  </svg>`;
}

/* sui battenti, una sola spirale di fillotassi (angolo aureo): aprendoli si divide in due */
function leaf(side) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dots = [];
  for (let n = 1; n <= 210; n++) {
    const r = 4.7 * Math.sqrt(n);
    dots.push(`<circle cx="${fix(CX + r * Math.cos(n * golden))}" cy="${fix(352 + r * Math.sin(n * golden))}" r="${fix(0.7 + n / 260)}"/>`);
  }
  const x = side === 'left' ? DOOR.left : CX;
  const knob = side === 'left' ? CX - 12 : CX + 12;
  return `
  <div class="gate-leaf gate-leaf--${side}">
    <svg viewBox="${x} ${DOOR.top} ${DOOR.half} ${DOOR.height}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="${x + 7}" y="${DOOR.top + 8}" width="${DOOR.half - 14}" height="${DOOR.height - 16}" fill="none" stroke="rgba(196,165,107,.55)" stroke-width="1"/>
      <rect x="${x + 11}" y="${DOOR.top + 12}" width="${DOOR.half - 22}" height="${DOOR.height - 24}" fill="none" stroke="rgba(196,165,107,.22)" stroke-width=".8"/>
      <g fill="#d9bf84">${dots.join('')}</g>
      <circle cx="${knob}" cy="446" r="3.4" fill="#ead7a6"/>
      <circle cx="${knob}" cy="454" r="7" fill="none" stroke="#c4a56b" stroke-width="2"/>
    </svg>
  </div>`;
}

const EASE_DOOR = 'cubic-bezier(0.45, 0, 0.2, 1)';
const WALK = { from: 300, length: 3300 }; // il cammino sotto gli archi, in millisecondi

export class Gate {
  constructor(root, { onEnter, onReveal } = {}) {
    this.root = root;
    this.onEnter = onEnter;
    this.onReveal = onReveal;
    this.animations = [];
    this.timers = [];
    this.entering = false;
    this.portal = root.querySelector('.gate-portal');
    this.button = root.querySelector('.gate-button');
    this.passage = root.querySelector('.gate-passage');
    addEventListener('resize', () => {
      if (this.open && !this.entering) this.paintDoorway(0);
    });
    this.button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.enter();
    });
    /* si entra anche toccando il portone; un secondo tocco salta il cammino */
    root.addEventListener('click', (e) => {
      if (this.entering) this.finish();
      else if (this.portal.contains(e.target)) this.enter();
    });
    document.addEventListener('keydown', (e) => {
      if (!this.open || e.repeat || !['Enter', ' ', 'Escape'].includes(e.key)) return;
      if (e.target === this.button && e.key !== 'Escape') return; // ci pensa il click
      e.preventDefault();
      if (this.entering) this.finish();
      else this.enter();
    });
  }

  get open() {
    return !this.root.hidden;
  }

  build() {
    if (this.portal.firstElementChild) return;
    this.portal.innerHTML = `${stonework()}
      <div class="gate-doors"><canvas class="gate-beyond" aria-hidden="true"></canvas>${leaf('left')}${leaf('right')}</div>`;
  }

  show() {
    this.build();
    this.reset();
    this.root.hidden = false;
    this.paintDoorway(0);
  }

  /* la galleria vista attraverso il vano, alla risoluzione del portone fermo */
  paintDoorway(z, sharp = 1) {
    const canvas = this.portal.querySelector('.gate-beyond');
    /* quando ci si avvicina il vano viene ingrandito: serve un disegno più fitto */
    const ratio = Math.min(Math.min(devicePixelRatio || 1, 2) * sharp, 1100 / (canvas.offsetWidth || 1));
    const width = Math.round(canvas.offsetWidth * ratio);
    const height = Math.round(canvas.offsetHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    drawPassage(canvas.getContext('2d'), width, height, width / 2, z, ratio);
  }

  /* il cammino: nel vano all'inizio, poi a tutto schermo con la stessa prospettiva */
  walkThrough(unit) {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const canvas = this.passage;
    canvas.width = Math.round(this.root.clientWidth * ratio);
    canvas.height = Math.round(this.root.clientHeight * ratio);
    const context = canvas.getContext('2d');
    const start = performance.now();
    const frame = (now) => {
      if (!this.entering) return;
      const elapsed = now - start;
      const z = walked((elapsed - WALK.from) / WALK.length);
      if (elapsed < 2800) this.paintDoorway(z, elapsed > 800 ? 3 : 1);
      if (elapsed > 2100) drawPassage(context, canvas.width, canvas.height, unit * ratio, z, ratio);
      if (elapsed < WALK.from + WALK.length + 1000) this.frame = requestAnimationFrame(frame);
    };
    this.frame = requestAnimationFrame(frame);
  }

  reset() {
    this.timers.splice(0).forEach(clearTimeout);
    this.animations.splice(0).forEach((a) => a.cancel());
    cancelAnimationFrame(this.frame);
    this.entering = false;
    this.revealed = false;
  }

  /* via subito, senza avvisare nessuno: collegamenti diretti e tasto indietro */
  close() {
    this.reset();
    this.root.hidden = true;
  }

  play(element, keyframes, options) {
    this.animations.push(element.animate(keyframes, { fill: 'forwards', ...options }));
  }

  after(ms, task) {
    this.timers.push(setTimeout(task, ms));
  }

  reveal() {
    if (this.revealed) return;
    this.revealed = true;
    this.onReveal?.();
  }

  finish() {
    this.reveal();
    this.close();
  }

  enter() {
    if (this.entering || !this.open) return;
    this.entering = true;
    this.onEnter?.();
    const $ = (selector) => this.root.querySelector(selector);

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.reveal();
      this.play(this.root, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
      this.after(260, () => this.close());
      return;
    }

    for (const element of [$('.gate-quote'), this.button]) {
      this.play(element, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 });
    }
    for (const [side, angle] of [['left', 84], ['right', -84]]) {
      this.play($(`.gate-leaf--${side}`), [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${angle}deg)` }], {
        duration: 1400,
        delay: 150,
        easing: EASE_DOOR,
      });
    }
    /* ci si avvicina al vano finché riempie lo schermo, senza scosse */
    const box = this.portal.getBoundingClientRect();
    const dx = innerWidth / 2 - (box.left + box.width / 2);
    const dy = innerHeight / 2 - (box.top + (box.height * (DOOR.top + DOOR.height / 2)) / 560);
    const scale = 1.15 * Math.max(innerWidth / ((box.width * 2 * DOOR.half) / 360), innerHeight / ((box.height * DOOR.height) / 560));
    const approach = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      const e = t * t * (3 - 2 * t);
      return { transform: `translate(${fix(dx * e)}px, ${fix(dy * e)}px) scale(${fix(scale ** e)})` };
    });
    this.play(this.portal, approach, { duration: 1500, delay: 700 });

    this.play(this.passage, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 2200, easing: 'ease-in-out' });
    this.walkThrough((scale * box.width * DOOR.half) / 360);
    this.after(3500, () => {
      this.reveal();
      this.play(this.root, [{ opacity: 1 }, { opacity: 0 }], { duration: 1000, easing: 'ease-in-out' });
    });
    this.after(4520, () => this.close());
  }
}
