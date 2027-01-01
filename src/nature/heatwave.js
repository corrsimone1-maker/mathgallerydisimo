/**
 * Calore e onde su [0, 1] con estremi fissi, risolti in serie di seni.
 * I dati sono i valori nei nodi i/(N+1), i = 1…N.
 */

export function coefficients(values) {
  const N = values.length;
  return Array.from({ length: N }, (_, k) => {
    let s = 0;
    for (let i = 0; i < N; i++) s += values[i] * Math.sin((Math.PI * (k + 1) * (i + 1)) / (N + 1));
    return (2 * s) / (N + 1);
  });
}

export function synthesize(b, N = b.length) {
  return Array.from({ length: N }, (_, i) => {
    let s = 0;
    for (let k = 0; k < b.length; k++) s += b[k] * Math.sin((Math.PI * (k + 1) * (i + 1)) / (N + 1));
    return s;
  });
}

/** Calore: ogni modo si spegne come exp(−(nπ)² τ). Con τ < 0 si va indietro. */
export const heat = (b, tau) => b.map((v, k) => v * Math.exp(-((Math.PI * (k + 1)) ** 2) * tau));

/** Onde: posizione e velocità dopo un tempo t (anche negativo), partendo da (a, w). */
export function wave(a, w, t) {
  const position = [];
  const velocity = [];
  for (let k = 0; k < a.length; k++) {
    const o = Math.PI * (k + 1);
    position.push(a[k] * Math.cos(o * t) + (w[k] / o) * Math.sin(o * t));
    velocity.push(-a[k] * o * Math.sin(o * t) + w[k] * Math.cos(o * t));
  }
  return [position, velocity];
}

/** Una misura con tre cifre decimali. */
export const measure = (values) => values.map((v) => Math.round(v * 1000) / 1000);
