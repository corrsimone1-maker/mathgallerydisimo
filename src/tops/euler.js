/**
 * La trottola libera di Eulero: I₁ < I₂ < I₃, momento angolare M nel sistema solidale,
 * M' = M × ω con ω_i = M_i / I_i, e assetto dato da un quaternione (corpo → spazio).
 */
export const INERTIA = [1, 2, 3];

export const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
export const omega = (M, I = INERTIA) => M.map((m, i) => m / I[i]);
export const energy = (M, I = INERTIA) => M.reduce((s, m, i) => s + (m * m) / (2 * I[i]), 0);

/** v ruotato dal quaternione unitario q = [w, x, y, z]. */
export function rotate([w, x, y, z], v) {
  const t = cross([x, y, z], v).map((c) => 2 * c);
  const u = cross([x, y, z], t);
  return v.map((c, i) => c + w * t[i] + u[i]);
}

function derivative(s, I) {
  const M = [s[0], s[1], s[2]];
  const [w, x, y, z] = [s[3], s[4], s[5], s[6]];
  const [a, b, c] = omega(M, I);
  return [
    ...cross(M, [a, b, c]),
    /* q' = ½ q ⊗ (0, ω) */
    (-x * a - y * b - z * c) / 2,
    (w * a + y * c - z * b) / 2,
    (w * b + z * a - x * c) / 2,
    (w * c + x * b - y * a) / 2,
  ];
}

export function step({ M, q }, dt, I = INERTIA) {
  const s = [...M, ...q];
  const shift = (k, h) => s.map((v, i) => v + h * k[i]);
  const k1 = derivative(s, I);
  const k2 = derivative(shift(k1, dt / 2), I);
  const k3 = derivative(shift(k2, dt / 2), I);
  const k4 = derivative(shift(k3, dt), I);
  const out = s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  const n = Math.hypot(out[3], out[4], out[5], out[6]);
  return { M: out.slice(0, 3), q: out.slice(3).map((v) => v / n) };
}

/** Lo stato con momento M (corpo) orientato in modo che nello spazio M punti in alto (asse z). */
export function upright(M) {
  const n = Math.hypot(...M);
  const [a, b, c] = M.map((v) => v / n);
  /* rotazione minima che porta (a, b, c) in (0, 0, 1) */
  if (c < -0.999999) return { M, q: [0, 1, 0, 0] };
  const q = [1 + c, b, -a, 0];
  const len = Math.hypot(...q);
  return { M, q: q.map((v) => v / len) };
}

/** Tasso di crescita di una perturbazione attorno all'asse intermedio percorso a velocità w. */
export const growthRate = (w, [a, b, c] = INERTIA) => w * Math.sqrt(((c - b) * (b - a)) / (a * c));

/**
 * La polhodia sulla sfera unitaria di livello h = 2E/|M|²: Σ m_i²/I_i = h, |m| = 1.
 * Restituisce le due curve chiuse (una per segno) attorno all'asse 1 o all'asse 3.
 */
export function polhode(h, I = INERTIA, samples = 96) {
  const [a, b, c] = I.map((v) => 1 / v);
  const first = h > b;
  const A = first ? Math.sqrt((a - h) / (a - b)) : Math.sqrt((h - c) / (a - c));
  const B = first ? Math.sqrt((a - h) / (a - c)) : Math.sqrt((h - c) / (b - c));
  return [1, -1].map((sign) => Array.from({ length: samples + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / samples;
    const u = A * Math.cos(t);
    const v = B * Math.sin(t);
    const rest = sign * Math.sqrt(Math.max(0, 1 - u * u - v * v));
    return first ? [rest, u, v] : [u, v, rest];
  }));
}

/** Le separatrici: i due cerchi massimi di livello h = 1/I₂, che passano per ±e₂. */
export function separatrices(I = INERTIA, samples = 128) {
  const [a, b, c] = I.map((v) => 1 / v);
  const slope = Math.sqrt((a - b) / (b - c));
  return [1, -1].map((sign) => Array.from({ length: samples + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / samples;
    const n = Math.hypot(1, slope);
    return [Math.cos(t) / n, Math.sin(t), (sign * slope * Math.cos(t)) / n];
  }));
}
