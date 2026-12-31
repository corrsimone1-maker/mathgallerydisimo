/**
 * La luce attorno a un buco nero di Schwarzschild (G = c = 1). Nel piano di un raggio, con u = 1/r,
 * le geodetiche nulle obbediscono a u'' + u = 3M u². Si parte dall'osservatore, fermo in r = D,
 * e si segue il raggio a ritroso: se u torna a 0 il raggio viene dal cielo, se supera
 * l'orizzonte viene dal buco nero.
 */
export const D = 35;
export const DISK = { inner: 6, outer: 13 };
export const STEP = 0.02;
export const TURNS = 4 * Math.PI;

/** L'angolo, visto dall'osservatore, del bordo dell'ombra: parametro d'impatto b = 3√3 M. */
export const shadowAngle = (M, at = D) => Math.asin((3 * Math.sqrt(3) * M * Math.sqrt(1 - (2 * M) / at)) / at);

/** Il parametro d'impatto del raggio che esce con angolo θ dalla direzione del buco nero. */
export const impact = (theta, M, at = D) => (at * Math.sin(theta)) / Math.sqrt(1 - (2 * M) / at);

/**
 * Segue il raggio di angolo θ (0 < θ < π/2). Scrive u(kΔφ) in `out` e restituisce il numero di
 * campioni e l'azimut Φ a cui il raggio raggiunge l'infinito (null se finisce nel buco nero).
 */
export function trace(theta, M, out, at = D, step = STEP) {
  const b = impact(theta, M, at);
  let u = 1 / at;
  let v = Math.sqrt(Math.max(0, 1 / (b * b) - u * u + 2 * M * u * u * u));
  const horizon = M > 0 ? 1 / (2 * M) : Infinity;
  const accel = (x) => 3 * M * x * x - x;
  const total = Math.floor(TURNS / step);
  let k = 0;
  if (out) out[0] = u;
  while (k < total) {
    const k1 = accel(u);
    const k2 = accel(u + (step / 2) * v);
    const k3 = accel(u + (step / 2) * v + ((step * step) / 4) * k1);
    const k4 = accel(u + step * v + ((step * step) / 2) * k2);
    const next = u + step * v + ((step * step) / 6) * (k1 + k2 + k3);
    v += (step / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    k++;
    if (next <= 0) return { count: k, phi: (k - 1 + u / (u - next)) * step };
    u = next;
    if (out && k < out.length) out[k] = u;
    if (u >= horizon) return { count: k, phi: null };
  }
  return { count: k, phi: null };
}

/**
 * La tabella dei raggi, più fitta attorno al bordo dell'ombra (dove Φ diverge):
 * θ = θc + s·|s|² · ampiezza, con s in [−1, 1].
 */
export function table(M, size = 1024, widest = 1.45) {
  const edge = M > 0 ? shadowAngle(M) : 0.02;
  const length = Math.floor(TURNS / STEP) + 1;
  const half = size / 2;
  const u = new Float32Array(size * length);
  const counts = new Int32Array(size);
  /* β = π − Φ è la direzione, sul cielo, da cui arriva il raggio; NaN se arriva dal buco */
  const beta = new Float64Array(size);
  const angle = (i) => {
    const s = (i - half + 0.5) / half;
    return edge + s * s * s * (s < 0 ? edge : widest - edge);
  };
  for (let i = 0; i < size; i++) {
    const ray = trace(Math.max(1e-5, angle(i)), M, u.subarray(i * length, (i + 1) * length));
    counts[i] = ray.count;
    beta[i] = ray.phi === null ? NaN : Math.PI - ray.phi;
  }
  /** Indice (non intero) della tabella per un angolo θ. */
  const index = (theta) => {
    const d = theta - edge;
    const s = d < 0 ? -Math.cbrt(-d / edge) : Math.cbrt(d / (widest - edge));
    return Math.max(0, Math.min(size - 1, s * half + half - 0.5));
  };
  return { M, size, length, u, counts, beta, angle, index, edge };
}

/** Il rapporto fra la frequenza ricevuta e quella emessa da un punto del disco in orbita circolare. */
export function redshift(r, spin, M, at = D) {
  /* spin = momento angolare del fotone attorno all'asse del disco, per unità di energia */
  return Math.sqrt(1 - (3 * M) / r) / ((1 - Math.sqrt(M / (r * r * r)) * spin) * Math.sqrt(1 - (2 * M) / at));
}
