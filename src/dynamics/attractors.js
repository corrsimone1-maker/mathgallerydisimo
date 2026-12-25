/**
 * Tre flussi dissipativi in ℝ³ con un attrattore strano. Ognuno dichiara il passo, la velocità
 * di animazione, un punto di partenza, il centro e il raggio per inquadrarlo.
 */
const LANGFORD = { a: 0.95, b: 0.7, c: 0.6, d: 3.5, e: 0.25, f: 0.1 };

export const ATTRACTORS = {
  lorenz: {
    name: 'Lorenz',
    f: (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z],
    h: 0.005, sample: 0.02, speed: 0.9, cloud: 0.1, start: [1, 1, 1], center: [0, 0, 25], radius: 29,
    lyapunov: 0.9, dimension: 2.06,
  },
  thomas: {
    name: 'Thomas',
    f: (x, y, z) => [Math.sin(y) - 0.18 * x, Math.sin(z) - 0.18 * y, Math.sin(x) - 0.18 * z],
    h: 0.05, sample: 0.3, speed: 8, cloud: 0.02, start: [1.1, 1.1, -0.01], center: [0.5, 0.5, 0.5], radius: 5,
    lyapunov: 0.035, dimension: 2.07,
  },
  aizawa: {
    name: 'Aizawa',
    f: (x, y, z) => {
      const { a, b, c, d, e, f } = LANGFORD;
      return [(z - b) * x - d * y, d * x + (z - b) * y, c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x];
    },
    h: 0.01, sample: 0.04, speed: 4, cloud: 0.01, start: [0.1, 0, 0], center: [0, 0, 0.6], radius: 1.7,
    lyapunov: 0.09, dimension: 2.3,
  },
};

/** Un passo di Runge–Kutta del quarto ordine; scrive il risultato in p. */
export function advance({ f, h }, p) {
  const [x, y, z] = p;
  const k1 = f(x, y, z);
  const k2 = f(x + (h / 2) * k1[0], y + (h / 2) * k1[1], z + (h / 2) * k1[2]);
  const k3 = f(x + (h / 2) * k2[0], y + (h / 2) * k2[1], z + (h / 2) * k2[2]);
  const k4 = f(x + h * k3[0], y + h * k3[1], z + h * k3[2]);
  for (let i = 0; i < 3; i++) p[i] += (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return p;
}

/** Punti lungo una sola lunga orbita, dopo il transitorio: disegnano la forma dell'attrattore. */
export function shape(system, count = 7000, every = Math.max(1, Math.round(system.sample / system.h))) {
  const p = [...system.start];
  for (let i = 0; i < 40 / system.h; i++) advance(system, p);
  return Array.from({ length: count }, () => {
    for (let i = 0; i < every; i++) advance(system, p);
    return [...p];
  });
}

/** Una nuvola di punti in una pallina attorno a `centre` (spirale di Fibonacci, senza caso). */
export function cloud(centre, radius, count = 150) {
  return Array.from({ length: count }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / count;
    const r = radius * Math.cbrt(((i * 0.6180339887) % 1) || 0.5);
    const s = Math.sqrt(1 - z * z);
    const a = i * 2.399963229728653;
    return [centre[0] + r * s * Math.cos(a), centre[1] + r * s * Math.sin(a), centre[2] + r * z];
  });
}

/** Distanza quadratica media dal baricentro: quanto è aperta la nuvola. */
export function spread(points) {
  const mean = [0, 1, 2].map((k) => points.reduce((s, p) => s + p[k], 0) / points.length);
  return Math.sqrt(points.reduce((s, p) => s + (p[0] - mean[0]) ** 2 + (p[1] - mean[1]) ** 2 + (p[2] - mean[2]) ** 2, 0) / points.length);
}
