/**
 * Oltre il portone: una fuga di archi a carena nel blu scuro, con il disco di Poincaré
 * sul muro in fondo. Si disegna in prospettiva su canvas; z è la strada percorsa.
 */
import { tiling, geodesic } from './tiling.js';

const ARCHES = 7;
const SPACING = 1.1;
export const END = 1 + ARCHES * SPACING; // il muro in fondo
export const REST = END - 1.05; // dove ci si ferma
const HALF = 0.86; // semiluce dell'arco
const SPRING = -0.45;
const APEX = -1.36;
const FLOOR = 1.33;

/** Posizione del camminatore al tempo t ∈ [0, 1] del cammino: parte e arriva fermo. */
export const walked = (t) => {
  const x = Math.max(0, Math.min(1, t));
  return REST * x * x * x * (x * (6 * x - 15) + 10);
};

let medallion;
function edges() {
  medallion ??= tiling(7, 3, 0.95).edges.map(([a, b]) => ({ a, b, g: geodesic(a, b) }));
  return medallion;
}

function disc(g, cx, cy, R, line) {
  g.lineCap = 'round';
  g.strokeStyle = '#d9c391';
  for (const { a, b, g: circle } of edges()) {
    const middle = Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    g.lineWidth = Math.max(0.35, 1.5 * (1 - middle * middle)) * line;
    g.beginPath();
    if (circle) {
      const from = Math.atan2(a[1] - circle.cy, a[0] - circle.cx);
      const to = Math.atan2(b[1] - circle.cy, b[0] - circle.cx);
      const turn = (a[0] - circle.cx) * (b[1] - circle.cy) - (a[1] - circle.cy) * (b[0] - circle.cx);
      g.arc(cx + R * circle.cx, cy + R * circle.cy, R * circle.r, from, to, turn < 0);
    } else {
      g.moveTo(cx + R * a[0], cy + R * a[1]);
      g.lineTo(cx + R * b[0], cy + R * b[1]);
    }
    g.stroke();
  }
  for (const [grow, alpha, width] of [[1, 0.95, 2], [1.07, 0.4, 0.8]]) {
    g.strokeStyle = `rgba(196,165,107,${alpha})`;
    g.lineWidth = width * line;
    g.beginPath();
    g.arc(cx, cy, R * grow, 0, 2 * Math.PI);
    g.stroke();
  }
}

/* la carena in coordinate schermo: centro cx, scala s, fuoco dell'occhio in cy */
function opening(g, cx, cy, s, grow = 0) {
  const a = (HALF + grow) * s;
  const spring = cy + SPRING * s;
  const h = (SPRING - APEX + grow) * s;
  const foot = cy + FLOOR * s;
  g.moveTo(cx - a, foot);
  g.lineTo(cx - a, spring);
  g.bezierCurveTo(cx - a, spring - 0.75 * h, cx, spring - 0.35 * h, cx, spring - h);
  g.bezierCurveTo(cx, spring - 0.35 * h, cx + a, spring - 0.75 * h, cx + a, spring);
  g.lineTo(cx + a, foot);
}

/**
 * Disegna la galleria vista da z. `unit` è la scala a distanza 1 in pixel: la semiluce
 * del vano del portone, così il disegno nel vano e quello a tutto schermo coincidono.
 */
export function drawPassage(g, width, height, unit, z, ratio = 1) {
  const cx = width / 2;
  const cy = height / 2;
  g.fillStyle = '#070a13';
  g.fillRect(0, 0, width, height);

  /* il muro in fondo: un chiarore freddo e il medaglione */
  const far = unit / (END - z);
  const halo = g.createRadialGradient(cx, cy, 0, cx, cy, far * 2.6);
  halo.addColorStop(0, 'rgba(118,140,196,0.30)');
  halo.addColorStop(1, 'rgba(118,140,196,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, width, height);
  disc(g, cx, cy, far * 0.72, ratio * Math.min(1.6, 0.5 + far / unit));

  for (let i = ARCHES - 1; i >= 0; i--) {
    const at = 1 + i * SPACING;
    const d = at - z;
    /* il pavimento del tratto oltre questo arco, fino al successivo */
    const behind = Math.max(0.12, at + SPACING - z);
    if (behind > 0.12) {
      const near = Math.max(0.12, d);
      g.strokeStyle = `rgba(196,165,107,${0.34 * Math.exp(-near / 5)})`;
      g.lineWidth = ratio;
      g.beginPath();
      for (const x of [-HALF, -HALF / 2, 0, HALF / 2, HALF]) {
        g.moveTo(cx + (x * unit) / near, cy + (FLOOR * unit) / near);
        g.lineTo(cx + (x * unit) / behind, cy + (FLOOR * unit) / behind);
      }
      g.moveTo(cx - (HALF * unit) / behind, cy + (FLOOR * unit) / behind);
      g.lineTo(cx + (HALF * unit) / behind, cy + (FLOOR * unit) / behind);
      g.stroke();
    }
    if (d < 0.12) continue;
    const s = unit / d;
    const solid = Math.min(1, (d - 0.12) / 0.55); // l'arco che si attraversa svanisce
    const air = Math.min(1, d / (END - 1)); // più lontano, più velato di luce fredda
    const wall = [9 + 14 * air, 13 + 19 * air, 27 + 35 * air].map(Math.round);
    g.fillStyle = `rgba(${wall},${solid})`;
    g.beginPath();
    g.rect(0, 0, width, height);
    opening(g, cx, cy, s);
    g.closePath();
    g.fill('evenodd');

    const glint = solid * (0.2 + 0.65 * Math.exp(-d / 4));
    g.strokeStyle = `rgba(214,190,134,${glint})`;
    g.lineWidth = ratio * Math.min(2.2, 0.6 + 0.8 / d);
    g.beginPath();
    opening(g, cx, cy, s);
    g.stroke();
    g.strokeStyle = `rgba(214,190,134,${glint * 0.4})`;
    g.lineWidth = ratio;
    g.beginPath();
    opening(g, cx, cy, s, 0.09);
    /* i capitelli all'imposta */
    for (const side of [-1, 1]) {
      g.moveTo(cx + side * (HALF - 0.04) * s, cy + SPRING * s);
      g.lineTo(cx + side * (HALF + 0.2) * s, cy + SPRING * s);
    }
    g.stroke();
  }
}
