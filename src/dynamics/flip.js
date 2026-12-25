/**
 * Pendolo doppio con masse e lunghezze uguali, unità m = ℓ = g = 1 (tempo in √(ℓ/g)).
 * Angoli dalla verticale verso il basso; stato [θ1, θ2, ω1, ω2].
 */
export const T_MAX = 60;
export const DT = 0.025;

export function derivative([a, b, u, v]) {
  const d = a - b;
  const c = Math.cos(d);
  const s = Math.sin(d);
  const den = 3 - Math.cos(2 * d);
  return [
    u,
    v,
    (-3 * Math.sin(a) - Math.sin(a - 2 * b) - 2 * s * (v * v + u * u * c)) / den,
    (2 * s * (2 * u * u + 2 * Math.cos(a) + v * v * c)) / den,
  ];
}

/** Un passo di Runge–Kutta del quarto ordine. */
export function step(y, h = DT) {
  const k1 = derivative(y);
  const k2 = derivative([y[0] + (h / 2) * k1[0], y[1] + (h / 2) * k1[1], y[2] + (h / 2) * k1[2], y[3] + (h / 2) * k1[3]]);
  const k3 = derivative([y[0] + (h / 2) * k2[0], y[1] + (h / 2) * k2[1], y[2] + (h / 2) * k2[2], y[3] + (h / 2) * k2[3]]);
  const k4 = derivative([y[0] + h * k3[0], y[1] + h * k3[1], y[2] + h * k3[2], y[3] + h * k3[3]]);
  return [
    y[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    y[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    y[2] + (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    y[3] + (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]),
  ];
}

export const energy = ([a, b, u, v]) => u * u + (v * v) / 2 + u * v * Math.cos(a - b) - 2 * Math.cos(a) - Math.cos(b);

/** Con 2 cos θ1 + cos θ2 > 1 (partendo da fermi) l'energia non basta a capovolgere nessun braccio. */
export const forbidden = (a, b) => 2 * Math.cos(a) + Math.cos(b) > 1;

export const flipped = ([a, b]) => Math.abs(a) > Math.PI || Math.abs(b) > Math.PI;

/** Tempo del primo giro partendo da fermi; Infinity se non avviene entro `limit`. */
export function flipTime(a, b, limit = T_MAX, h = DT) {
  if (forbidden(a, b)) return Infinity;
  let y = [a, b, 0, 0];
  for (let n = 1; n * h <= limit; n++) {
    y = step(y, h);
    if (flipped(y)) return n * h;
  }
  return Infinity;
}

/** Angoli al centro del pixel (i, j) di una mappa n × n: θ1 verso destra, θ2 verso l'alto. */
export const anglesAt = (i, j, n) => [-Math.PI + (2 * Math.PI * (i + 0.5)) / n, Math.PI - (2 * Math.PI * (j + 0.5)) / n];

/* dal giro immediato (avorio) a quello tardivo (indaco); nero se non avviene entro T_MAX */
const STOPS = [[1.5, 255, 243, 196], [4, 224, 180, 90], [9, 170, 98, 110], [20, 74, 91, 176], [T_MAX, 33, 42, 92]];

export function timeColor(t) {
  if (!Number.isFinite(t)) return [8, 11, 22];
  const k = STOPS.findIndex((s) => t <= s[0]);
  if (k <= 0) return STOPS[k ? STOPS.length - 1 : 0].slice(1);
  const [a, b] = [STOPS[k - 1], STOPS[k]];
  const u = Math.log(t / a[0]) / Math.log(b[0] / a[0]);
  return [1, 2, 3].map((c) => Math.round(a[c] + u * (b[c] - a[c])));
}
