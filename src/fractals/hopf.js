/**
 * La fibrazione di Hopf S³ → S². Con z₁ = cos(θ/2) e^{i(t+φ)}, z₂ = sin(θ/2) e^{it},
 * la proiezione h = (2 z₁ z̄₂, |z₁|² − |z₂|²) è il punto (θ, φ) di S², qualunque sia t.
 */
export function fibre(theta, phi, t) {
  const a = Math.cos(theta / 2);
  const b = Math.sin(theta / 2);
  return [a * Math.cos(t + phi), a * Math.sin(t + phi), b * Math.cos(t), b * Math.sin(t)];
}

export const hopf = ([x1, x2, x3, x4]) => [
  2 * (x1 * x3 + x2 * x4),
  2 * (x2 * x3 - x1 * x4),
  x1 * x1 + x2 * x2 - x3 * x3 - x4 * x4,
];

/** Rotazione di R⁴ nel piano (x₂, x₄): sposta il polo di proiezione rispetto alle fibre. */
export function turn([x1, x2, x3, x4], angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x1, c * x2 - s * x4, x3, s * x2 + c * x4];
}

/** Proiezione stereografica da (0, 0, 0, 1). */
export const stereographic = ([x1, x2, x3, x4]) => {
  const k = 1 / Math.max(1e-6, 1 - x4);
  return [x1 * k, x2 * k, x3 * k];
};

/** La fibra proiettata come spezzata chiusa di R³. */
export const circle = (theta, phi, angle = 0, samples = 96) => Array.from(
  { length: samples + 1 },
  (_, i) => stereographic(turn(fibre(theta, phi, (2 * Math.PI * i) / samples), angle)),
);

/** Numero di allacciamento di due spezzate chiuse (integrale di Gauss, discretizzato). */
export function linking(a, b) {
  let sum = 0;
  for (let i = 0; i + 1 < a.length; i++) {
    for (let j = 0; j + 1 < b.length; j++) {
      const da = [0, 1, 2].map((k) => a[i + 1][k] - a[i][k]);
      const db = [0, 1, 2].map((k) => b[j + 1][k] - b[j][k]);
      const r = [0, 1, 2].map((k) => (a[i][k] + a[i + 1][k] - b[j][k] - b[j + 1][k]) / 2);
      const det = r[0] * (da[1] * db[2] - da[2] * db[1])
        + r[1] * (da[2] * db[0] - da[0] * db[2])
        + r[2] * (da[0] * db[1] - da[1] * db[0]);
      sum += det / Math.hypot(...r) ** 3;
    }
  }
  return sum / (4 * Math.PI);
}
