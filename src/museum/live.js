/**
 * La sala al centro dell'ingresso prende vita: la superficie ruota, il ritratto di fase si disegna,
 * le particelle si muovono. Un solo ciclo alla volta; niente animazione se il sistema la sconsiglia.
 */
import { TAU, GOLDEN, GREENE_K, step } from '../dynamics/standard-map.js';
import { getSurface } from '../surfaces/dataset.js';
import { compileEquation } from '../surfaces/parser.js';
import { surfaceOverlays } from '../surfaces/studio.js';
import { figureEight, step as orbitStep, EIGHT_PERIOD } from '../celestial/nbody.js';

export class LiveCover {
  constructor(renderer) {
    this.renderer = renderer;
    this.card = null;
    this.frame = 0;
  }

  start(card, kind) {
    if (card === this.card) return;
    this.stop();
    if (!kind || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (kind === 'surface' && !this.renderer.available) return;
    this.card = card;
    const art = card.querySelector('.card-art');
    const size = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      return [Math.round(art.clientWidth * scale), Math.round(art.clientHeight * scale), scale];
    };
    this.draw = { surface: () => this.surface(art, size), map: () => this.map(art, size), chambers: () => this.chambers(art, size), orbit: () => this.orbit(art, size) }[kind]();
    let last = 0;
    const tick = (now) => {
      this.frame = requestAnimationFrame(tick);
      if (now - last < 32) return; // trenta fotogrammi al secondo bastano
      const dt = Math.min(0.1, (now - last) / 1000 || 0.033);
      last = now;
      this.draw(dt);
      card.classList.add('is-live');
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (!this.card) return;
    this.card.classList.remove('is-live');
    this.card.querySelector('.card-art canvas')?.remove();
    this.card = null;
    this.draw = null;
  }

  /** Dopo che una miniatura ha usato lo stesso canvas, ridisegna subito la scena in corso. */
  redraw() {
    if (this.card?.classList.contains('is-live')) this.draw?.(0);
  }

  surface(art, size) {
    const surface = getSurface('clebsch');
    const equation = compileEquation(surface.equation);
    const c = surface.param.default;
    const R = surface.view.boundRadius;
    const { segments, points } = surfaceOverlays(surface, c, R, { lines: true });
    let angle = 0;
    return (dt) => {
      if (this.renderer.lost) return;
      if (this.renderer.canvas.parentElement !== art) art.append(this.renderer.canvas);
      angle += dt * 0.22;
      const [w, h] = size();
      this.renderer.draw(
        {
          equation, R, c, segments, points,
          yaw: surface.view.yaw + angle,
          pitch: surface.view.pitch,
          dist: surface.view.camDistance * 0.98,
          maxSteps: surface.view.maxSteps,
          stepScale: surface.view.stepScale,
        },
        w,
        h,
      );
    };
  }

  canvas(art, size) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = size();
    art.append(canvas);
    return canvas;
  }

  map(art, size) {
    const canvas = this.canvas(art, size);
    const g = canvas.getContext('2d');
    const [, , scale] = size();
    const side = Math.max(canvas.width, canvas.height); // riempie la nicchia: i lati si ritagliano
    const x0 = (canvas.width - side) / 2;
    const y0 = (canvas.height - side) / 2;
    const orbits = Array.from({ length: 44 }, (_, i) => ({ state: [Math.PI, TAU * (((i + 1) * GOLDEN) % 1)], i }));
    let drawn = 0;
    return (dt) => {
      if (!dt || drawn > 900) return;
      drawn += 9;
      for (const { state, i } of orbits) {
        g.fillStyle = i % 7 === 3 ? 'rgba(234,215,166,0.9)' : `rgba(${130 + i * 2},${145 + i * 2},${195 + i},0.7)`;
        for (let k = 0; k < 9; k++) {
          g.fillRect(x0 + (state[0] / TAU) * side, y0 + side - (state[1] / TAU) * side, scale, scale);
          step(state, GREENE_K);
        }
      }
    };
  }

  orbit(art, size) {
    const canvas = this.canvas(art, size);
    const g = canvas.getContext('2d');
    const [, , scale] = size();
    const system = figureEight();
    const points = [];
    while (system.t < EIGHT_PERIOD) {
      orbitStep(system, 0.02);
      points.push([system.x[0], system.x[1]]);
    }
    const k = canvas.width / 2.55;
    const at = ([x, y]) => [canvas.width / 2 + k * x, canvas.height / 2 - k * y];
    let phase = 0.08;
    return (dt) => {
      phase = (phase + dt / 7) % 1;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.strokeStyle = 'rgba(170,184,225,0.55)';
      g.lineWidth = scale;
      g.beginPath();
      points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
      g.closePath();
      g.stroke();
      ['255,221,140', '140,190,230', '232,150,128'].forEach((color, i) => {
        g.fillStyle = `rgb(${color})`;
        g.beginPath();
        g.arc(...at(points[Math.floor(((phase + i / 3) % 1) * points.length)]), 4.5 * scale, 0, TAU);
        g.fill();
      });
    };
  }

  chambers(art, size) {
    const canvas = this.canvas(art, size);
    const g = canvas.getContext('2d');
    const [, , scale] = size();
    const W = canvas.width;
    const H = canvas.height;
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const balls = Array.from({ length: 70 }, (_, i) => {
      const warm = i % 2 === 0;
      const speed = (warm ? 55 : 18) * scale * (0.6 + random() * 0.7);
      const angle = random() * TAU;
      return { warm, x: (warm ? 0.08 : 0.58) * W + random() * 0.34 * W, y: (0.1 + random() * 0.8) * H, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) };
    });
    return (dt) => {
      g.clearRect(0, 0, W, H);
      for (const b of balls) {
        const [low, high] = b.warm ? [0.05 * W, 0.47 * W] : [0.53 * W, 0.95 * W];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < low || b.x > high) b.vx = -b.vx;
        if (b.y < 0.04 * H || b.y > 0.96 * H) b.vy = -b.vy;
        b.x = Math.min(high, Math.max(low, b.x));
        g.fillStyle = b.warm ? 'rgba(241,234,219,0.8)' : 'rgba(196,165,107,0.8)';
        g.beginPath();
        g.arc(b.x, b.y, 2 * scale, 0, TAU);
        g.fill();
      }
      g.strokeStyle = 'rgba(234,215,166,0.55)';
      g.lineWidth = scale;
      g.beginPath();
      g.moveTo(W / 2, 0.04 * H);
      g.lineTo(W / 2, 0.42 * H);
      g.moveTo(W / 2, 0.58 * H);
      g.lineTo(W / 2, 0.96 * H);
      g.stroke();
    };
  }
}
