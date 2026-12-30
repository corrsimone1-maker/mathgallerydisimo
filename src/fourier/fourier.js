/** Curve chiuse nel piano complesso: campionamento, coefficienti di Fourier, somme parziali. */

/** n punti a passo costante in lunghezza d’arco sulla spezzata chiusa data. */
export function resample(points, n) {
  const sides = points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = sides.reduce((a, b) => a + b, 0);
  let i = 0;
  let before = 0;
  return Array.from({ length: n }, (_, j) => {
    const s = (j * total) / n;
    while (i < sides.length - 1 && before + sides[i] < s) before += sides[i++];
    const f = sides[i] ? (s - before) / sides[i] : 0;
    const p = points[i];
    const q = points[(i + 1) % points.length];
    return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
  });
}

/** cₖ = (1/N) Σ zⱼ e^{−2πikj/N}, per −N/2 ≤ k < N/2. */
export function dft(samples) {
  const n = samples.length;
  return Array.from({ length: n }, (_, m) => {
    const k = m - (n >> 1);
    let re = 0;
    let im = 0;
    samples.forEach(([x, y], j) => {
      const a = (-2 * Math.PI * ((k * j) % n)) / n;
      re += x * Math.cos(a) - y * Math.sin(a);
      im += x * Math.sin(a) + y * Math.cos(a);
    });
    return { k, re: re / n, im: im / n, r: Math.hypot(re, im) / n };
  });
}

/** Il centro c₀ e gli altri termini, per ampiezza decrescente oppure per frequenza (1, −1, 2, −2, …). */
export function order(coefficients, bySize = true) {
  const centre = coefficients.find((c) => c.k === 0);
  const rest = coefficients.filter((c) => c.k !== 0);
  rest.sort(bySize ? (a, b) => b.r - a.r : (a, b) => Math.abs(a.k) - Math.abs(b.k) || b.k - a.k);
  return { centre, terms: rest };
}

/** I centri successivi della catena al tempo t ∈ [0, 1); l’ultimo è la punta. */
export function chain({ centre, terms }, count, t) {
  let x = centre.re;
  let y = centre.im;
  const out = [[x, y]];
  for (let i = 0; i < count; i++) {
    const { k, re, im } = terms[i];
    const a = 2 * Math.PI * k * t;
    const c = Math.cos(a);
    const s = Math.sin(a);
    x += re * c - im * s;
    y += re * s + im * c;
    out.push([x, y]);
  }
  return out;
}

/** Errore quadratico medio relativo della somma con i primi count termini (Parseval). */
export function relativeError({ terms }, count) {
  let all = 0;
  let left = 0;
  terms.forEach(({ r }, i) => {
    all += r * r;
    if (i >= count) left += r * r;
  });
  return all ? Math.sqrt(left / all) : 0;
}

const polar = (n, f) => Array.from({ length: n }, (_, i) => f((2 * Math.PI * i) / n));

/** Figure di partenza, in coordinate matematiche dentro [−1, 1]². */
export const SHAPES = {
  cuore: polar(200, (t) => [
    (16 * Math.sin(t) ** 3) / 17,
    (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 17,
  ]),
  stella: polar(10, (t) => {
    const r = Math.round((t * 10) / (2 * Math.PI)) % 2 ? 0.42 : 1;
    return [-r * Math.sin(t), r * Math.cos(t)];
  }),
  quadrato: [[0.75, 0.75], [-0.75, 0.75], [-0.75, -0.75], [0.75, -0.75]],
  pi: [
    [-0.95, 0.35], [-0.78, 0.66], [-0.5, 0.8], [0.95, 0.8], [0.95, 0.48], [0.52, 0.48], [0.48, -0.3],
    [0.56, -0.52], [0.72, -0.56], [0.92, -0.42], [0.86, -0.7], [0.62, -0.84], [0.36, -0.82], [0.18, -0.62],
    [0.16, -0.2], [0.2, 0.48], [-0.22, 0.48], [-0.3, -0.25], [-0.46, -0.8], [-0.82, -0.82], [-0.66, -0.55],
    [-0.52, -0.1], [-0.46, 0.48], [-0.66, 0.46], [-0.8, 0.32],
  ],
};
