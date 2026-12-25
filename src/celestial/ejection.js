/**
 * La «caduta libera» di Agekian–Anosova: tre masse uguali ferme, due in (±½, 0) e la terza
 * in (x, y) nella regione D (x, y ≥ 0, (x + ½)² + y² ≤ 1). Ogni forma di triangolo vi compare una volta.
 */
import { makeSystem, step, escaper, potential } from './nbody.js';

export const T_MAX = 40;
export const X_MAX = 0.5;
export const Y_MAX = Math.sqrt(3) / 2;
const ETA = 0.01;
const MAX_STEPS = 1.5e6;

export const inRegion = (x, y) => x >= 0 && y >= 0 && (x + 0.5) ** 2 + y * y <= 1;

export const freeFall = (x, y) => makeSystem([
  [1, -0.5, 0, 0, 0],
  [1, 0.5, 0, 0, 0],
  [1, x, y, 0, 0],
]);

/** Un passo, più corto quando il sistema è stretto (serve a risolvere le coppie molto chiuse). */
export const advance = (s) => step(s, ETA * Math.min(1, Math.sqrt(5 / potential(s))));

/** Tempo a cui la fuga viene riconosciuta; Infinity se non succede entro `limit`. */
export function ejectionTime(x, y, limit = T_MAX) {
  const s = freeFall(x, y);
  for (let n = 1; s.t < limit && n <= MAX_STEPS; n++) {
    advance(s);
    if (n % 20 === 0 && escaper(s) >= 0) return s.t;
  }
  return Infinity;
}

/* dal chiaro (fuga immediata) al blu notte (lunghissima); scala logaritmica */
const STOPS = [[255, 240, 196], [232, 150, 128], [146, 92, 160], [64, 86, 170], [30, 44, 92]];

export function timeColor(t) {
  if (!Number.isFinite(t)) return [8, 11, 22];
  const u = Math.min(0.999, Math.max(0, Math.log(t / 0.5) / Math.log(T_MAX / 0.5))) * (STOPS.length - 1);
  const i = Math.floor(u);
  return STOPS[i].map((c, k) => Math.round(c + (u - i) * (STOPS[i + 1][k] - c)));
}
