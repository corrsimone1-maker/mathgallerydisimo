/**
 * La scala dei primi e la formula esplicita di Riemann–von Mangoldt:
 * ψ(x) = x − Σ_ρ x^ρ/ρ − ln 2π − ½ ln(1 − x⁻²), somma sugli zeri non banali di ζ.
 */
import { ZEROS } from './zeros.js';

export { ZEROS };

/** I gradini fino a `limit`: [n, ln p, primo?] per ogni potenza n = p^k. */
export function steps(limit) {
  const composite = new Uint8Array(limit + 1);
  const out = [];
  for (let p = 2; p <= limit; p++) {
    if (composite[p]) continue;
    for (let m = p * p; m <= limit; m += p) composite[m] = 1;
    const height = Math.log(p);
    for (let n = p; n <= limit; n *= p) out.push([n, height, n === p]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** Il contributo di ρ = β + iγ e del suo coniugato: 2 Re(x^ρ/ρ). */
export function wave(x, gamma, beta = 0.5) {
  const phase = gamma * Math.log(x);
  return (2 * x ** beta * (beta * Math.cos(phase) + gamma * Math.sin(phase))) / (beta * beta + gamma * gamma);
}

/** La formula esplicita con le prime `n` coppie di zeri (n anche non intero, per l’animazione). */
export function approx(x, n) {
  let sum = x - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / (x * x));
  const whole = Math.floor(n);
  for (let k = 0; k < whole; k++) sum -= wave(x, ZEROS[k]);
  if (n > whole && whole < ZEROS.length) sum -= (n - whole) * wave(x, ZEROS[whole]);
  return sum;
}

/**
 * Esperimento immaginario (non è la funzione ζ): per s da 0 a ½ i primi due zeri si avvicinano
 * fino a scontrarsi; per s da ½ a 1 escono dalla retta in coppia speculare, β e 1 − β.
 * Restituisce due [β, γ].
 */
export function pairAt(s) {
  const [a, b] = ZEROS;
  const mid = (a + b) / 2;
  if (s <= 0.5) return [[0.5, a + (mid - a) * 2 * s], [0.5, b + (mid - b) * 2 * s]];
  const out = (s - 0.5) * 0.8;
  return [[0.5 + out, mid], [0.5 - out, mid]];
}

/** Di quanto cambierebbe ψ(x) con la coppia spostata. */
export function shift(x, s) {
  const [a, b] = pairAt(s);
  return wave(x, ZEROS[0]) + wave(x, ZEROS[1]) - wave(x, a[1], a[0]) - wave(x, b[1], b[0]);
}
