/**
 * Problema ristretto circolare nel piano, nel riferimento che ruota con i due corpi grandi.
 * Unità: distanza fra i due = 1, velocità angolare = 1. Massa 1 − μ in (−μ, 0), massa μ in (1 − μ, 0).
 */

/** Soglia di Routh: sotto questo valore di μ i punti L4 e L5 sono linearmente stabili. */
export const ROUTH = 0.5 * (1 - Math.sqrt(23 / 27));

/** Il potenziale efficace Ω. */
export function omega(mu, x, y) {
  return (x * x + y * y) / 2 + (1 - mu) / Math.hypot(x + mu, y) + mu / Math.hypot(x - 1 + mu, y);
}

/** La costante di Jacobi C = 2Ω − v². Il moto resta dove 2Ω ≥ C. */
export const jacobi = (mu, [x, y, u, v]) => 2 * omega(mu, x, y) - u * u - v * v;

function derivative(mu, [x, y, u, v]) {
  const a = x + mu;
  const b = x - 1 + mu;
  const r1 = a * a + y * y;
  const r2 = b * b + y * y;
  const k1 = (1 - mu) / (r1 * Math.sqrt(r1));
  const k2 = mu / (r2 * Math.sqrt(r2));
  return [u, v, 2 * v + x - k1 * a - k2 * b, -2 * u + y - k1 * y - k2 * y];
}

/** Distanze dai due corpi. */
export const distances = (mu, [x, y]) => [Math.hypot(x + mu, y), Math.hypot(x - 1 + mu, y)];

/** Un passo di Runge–Kutta 4, più corto vicino ai corpi. Restituisce il tempo percorso. */
export function advance(mu, state) {
  const [r1, r2] = distances(mu, state);
  const near = Math.min(r1 * r1 * r1 / (1 - mu), (r2 * r2 * r2) / mu);
  const h = Math.max(2e-5, Math.min(0.01, 0.02 * Math.sqrt(near)));
  const shift = (k, c) => state.map((s, i) => s + c * k[i]);
  const k1 = derivative(mu, state);
  const k2 = derivative(mu, shift(k1, h / 2));
  const k3 = derivative(mu, shift(k2, h / 2));
  const k4 = derivative(mu, shift(k3, h));
  for (let i = 0; i < 4; i++) state[i] += (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return h;
}

/** I cinque punti di equilibrio, nell'ordine L1 … L5. */
export function lagrangePoints(mu) {
  /* ∂Ω/∂x sull'asse è crescente tra una singolarità e l'altra: basta la bisezione */
  const slope = (x) => x - ((1 - mu) * (x + mu)) / Math.abs(x + mu) ** 3 - (mu * (x - 1 + mu)) / Math.abs(x - 1 + mu) ** 3;
  const root = (low, high) => {
    for (let i = 0; i < 80; i++) {
      const mid = (low + high) / 2;
      if (slope(mid) > 0) high = mid;
      else low = mid;
    }
    return (low + high) / 2;
  };
  const eps = 1e-9;
  return [
    [root(-mu + eps, 1 - mu - eps), 0],
    [root(1 - mu + eps, 3), 0],
    [root(-3, -mu - eps), 0],
    [0.5 - mu, Math.sqrt(3) / 2],
    [0.5 - mu, -Math.sqrt(3) / 2],
  ];
}
