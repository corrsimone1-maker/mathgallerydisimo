/**
 * Catena di Fermi–Pasta–Ulam–Tsingou a estremi fissi (q₀ = q_{N+1} = 0), masse e molle unitarie:
 * forza di una molla allungata di r:  V'(r) = r + α r² + β r³.
 */
export const N = 31; // masse mobili: 32 molle, il caso classico

export const omega = (k, n = N) => 2 * Math.sin((Math.PI * k) / (2 * (n + 1)));

/** Partenza da fermo nel modo normale k con ampiezza A. */
export function createChain({ alpha = 0, beta = 0, amplitude = 1, mode = 1, n = N } = {}) {
  const q = new Float64Array(n + 2);
  for (let j = 1; j <= n; j++) q[j] = amplitude * Math.sin((Math.PI * mode * j) / (n + 1));
  const chain = { n, alpha, beta, t: 0, q, p: new Float64Array(n + 2), f: new Float64Array(n + 2), basis: sineBasis(n) };
  forces(chain);
  return chain;
}

/** Matrice ortogonale S_{kj} = √(2/(N+1)) sin(πkj/(N+1)). */
function sineBasis(n) {
  const c = Math.sqrt(2 / (n + 1));
  return Array.from({ length: n }, (_, k) => Float64Array.from({ length: n }, (_, j) => c * Math.sin((Math.PI * (k + 1) * (j + 1)) / (n + 1))));
}

function forces({ n, alpha, beta, q, f }) {
  let previous = 0;
  for (let j = 0; j <= n; j++) {
    const r = q[j + 1] - q[j];
    const tension = r * (1 + r * (alpha + beta * r));
    if (j > 0) f[j] = tension - previous;
    previous = tension;
  }
}

/** Velocity Verlet: simplettico e reversibile, l'energia oscilla ma non deriva. */
export function advance(chain, steps, h = 0.1) {
  const { n, q, p, f } = chain;
  for (let s = 0; s < steps; s++) {
    for (let j = 1; j <= n; j++) {
      p[j] += (h / 2) * f[j];
      q[j] += h * p[j];
    }
    forces(chain);
    for (let j = 1; j <= n; j++) p[j] += (h / 2) * f[j];
  }
  chain.t += steps * h;
  return chain;
}

export function totalEnergy({ n, alpha, beta, q, p }) {
  let H = 0;
  for (let j = 1; j <= n; j++) H += (p[j] * p[j]) / 2;
  for (let j = 0; j <= n; j++) {
    const r = q[j + 1] - q[j];
    H += r * r * (1 / 2 + r * (alpha / 3 + (beta * r) / 4));
  }
  return H;
}

/** Energie armoniche E_k = (P_k² + ω_k² Q_k²)/2, k = 1…N. */
export function modeEnergies({ n, q, p, basis }, out = new Float64Array(n)) {
  for (let k = 0; k < n; k++) {
    const row = basis[k];
    let Q = 0;
    let P = 0;
    for (let j = 0; j < n; j++) {
      Q += row[j] * q[j + 1];
      P += row[j] * p[j + 1];
    }
    const w = omega(k + 1, n);
    out[k] = (P * P + w * w * Q * Q) / 2;
  }
  return out;
}

/** Numero effettivo di modi eccitati, exp dell'entropia spettrale (Livi et al. 1985): tra 1 e N. */
export function effectiveModes(energies) {
  const total = energies.reduce((a, b) => a + b, 0);
  let S = 0;
  for (const E of energies) if (E > 0) S -= (E / total) * Math.log(E / total);
  return Math.exp(S);
}
