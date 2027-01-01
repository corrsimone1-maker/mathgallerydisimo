/**
 * Macchie di Turing su una pelliccia arrotolata a cilindro.
 * Cinetica di Schnakenberg: u_t = Δu + γ(a − u + u²v), v_t = dΔv + γ(b − u²v).
 * Lungo la coda il passo è 1 e il calcolo è esplicito; attorno (periodico, N punti, circonferenza c(y))
 * la diffusione è implicita, così la punta sottile non obbliga a passi minuscoli.
 */

export const A = 0.1;
export const B = 0.9;
export const D = 20;

/** Numeri d’onda instabili [kmin, kmax] attorno all’equilibrio u = a + b, v = b/(a + b)². */
export function band(gamma) {
  const fu = -1 + (2 * B) / (A + B);
  const gv = -((A + B) ** 2);
  const det = (A + B) ** 2;
  const s = D * fu + gv;
  const root = Math.sqrt(s * s - 4 * D * det);
  return [s - root, s + root].map((k2) => Math.sqrt((gamma * k2) / (2 * D)));
}

/* (1 + 2λ)x_i − λ(x_{i−1} + x_{i+1}) = r_i, indici modulo n (Sherman–Morrison) */
export function solveCyclic(r, lambda, out, work = { c: [], z: [], x: [] }) {
  const n = r.length;
  const g = -(1 + 2 * lambda);
  const diag = 1 + 2 * lambda;
  const { c, z, x } = work;
  let beta = diag - g;
  x[0] = r[0] / beta;
  z[0] = g / beta;
  for (let i = 1; i < n; i++) {
    c[i] = -lambda / beta;
    const b = i === n - 1 ? diag - (lambda * lambda) / g : diag;
    beta = b + lambda * c[i];
    x[i] = (r[i] + lambda * x[i - 1]) / beta;
    z[i] = ((i === n - 1 ? -lambda : 0) + lambda * z[i - 1]) / beta;
  }
  for (let i = n - 2; i >= 0; i--) {
    x[i] -= c[i + 1] * x[i + 1];
    z[i] -= c[i + 1] * z[i + 1];
  }
  const f = (x[0] - (lambda * x[n - 1]) / g) / (1 + z[0] - (lambda * z[n - 1]) / g);
  for (let i = 0; i < n; i++) out[i] = x[i] - f * z[i];
}

export function createPelt({ N, L, circumference, gamma, seed = 1 }) {
  const u = new Float64Array(N * L).fill(A + B);
  const v = new Float64Array(N * L).fill(B / (A + B) ** 2);
  const ru = new Float64Array(N * L);
  const rv = new Float64Array(N * L);
  let state = (seed % 2147483646) + 1;
  for (let i = 0; i < u.length; i++) {
    state = (state * 16807) % 2147483647;
    u[i] += 0.1 * (state / 2147483647 - 0.5);
  }
  const dt = 0.4 / D;
  const work = { c: new Float64Array(N), z: new Float64Array(N), x: new Float64Array(N) };
  const lambda = Float64Array.from({ length: L }, (_, y) => dt / (circumference(y) / N) ** 2);
  const pelt = {
    N,
    L,
    u,
    time: 0,
    step(count = 1) {
      for (let t = 0; t < count; t++) {
        for (let y = 0; y < L; y++) {
          const row = y * N;
          const up = y > 0 ? -N : 0;
          const down = y < L - 1 ? N : 0;
          for (let i = row; i < row + N; i++) {
            const q = u[i] * u[i] * v[i];
            ru[i] = u[i] + dt * (u[i + up] + u[i + down] - 2 * u[i] + gamma * (A - u[i] + q));
            rv[i] = v[i] + dt * (D * (v[i + up] + v[i + down] - 2 * v[i]) + gamma * (B - q));
          }
        }
        for (let y = 0; y < L; y++) {
          const from = y * N;
          solveCyclic(ru.subarray(from, from + N), lambda[y], u.subarray(from, from + N), work);
          solveCyclic(rv.subarray(from, from + N), D * lambda[y], v.subarray(from, from + N), work);
        }
        pelt.time += dt;
      }
    },
  };
  return pelt;
}
