/** La famiglia z ↦ z² + c: tempi di fuga, orbita del punto critico, insieme di Mandelbrot. */

const BAILOUT = 1 << 16;

/** Passi (lisciati) prima che l’orbita di x + iy scappi; −1 se resta limitata per max passi. */
export function escape(x, y, cx, cy, max) {
  for (let n = 0; n < max; n++) {
    const xx = x * x;
    const yy = y * y;
    if (xx + yy > BAILOUT) return n + 1 - Math.log2(Math.log2(xx + yy) / 2);
    y = 2 * x * y + cy;
    x = xx - yy + cx;
  }
  return -1;
}

/** Vero sul cardioide principale e sul disco di periodo 2, dove non serve iterare. */
export function inMainBulbs(x, y) {
  const q = (x - 0.25) ** 2 + y * y;
  return q * (q + x - 0.25) <= 0.25 * y * y || (x + 1) ** 2 + y * y <= 0.0625;
}

/** Il punto di Mandelbrot: come escape da 0, con la scorciatoia per le componenti principali. */
export const mandel = (cx, cy, max) => (inMainBulbs(cx, cy) ? -1 : escape(0, 0, cx, cy, max));

/**
 * Che cosa fa l’orbita di 0: scappa dopo n passi, oppure si chiude su un ciclo attrattivo
 * di periodo p (verificato col moltiplicatore), oppure resta limitata senza che si riconosca un ciclo.
 */
export function criticalOrbit(cx, cy, max = 3000, longest = 64) {
  let x = 0;
  let y = 0;
  const radius = Math.max(4, cx * cx + cy * cy);
  for (let n = 1; n <= max; n++) {
    [x, y] = [x * x - y * y + cx, 2 * x * y + cy];
    if (x * x + y * y > radius) return { escapes: n };
  }
  let [u, v] = [x, y];
  let [mx, my] = [1, 0];
  for (let p = 1; p <= longest; p++) {
    /* moltiplicatore: prodotto di 2z lungo il ciclo */
    [mx, my] = [2 * (mx * u - my * v), 2 * (mx * v + my * u)];
    [u, v] = [u * u - v * v + cx, 2 * u * v + cy];
    if (Math.hypot(u - x, v - y) < 1e-9) {
      return Math.hypot(mx, my) < 0.999 ? { period: p } : { bounded: true };
    }
  }
  return { bounded: true };
}

/** Il punto del bordo del cardioide con moltiplicatore r·e^{iθ}: c = λ/2 − λ²/4. */
export function cardioid(theta, r = 1) {
  return [
    (r * Math.cos(theta)) / 2 - (r * r * Math.cos(2 * theta)) / 4,
    (r * Math.sin(theta)) / 2 - (r * r * Math.sin(2 * theta)) / 4,
  ];
}
