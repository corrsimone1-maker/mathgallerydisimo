/**
 * Sistemi di funzioni iterate (IFS) del piano. Una mappa affine è [a, b, c, d, e, f]:
 * (x, y) ↦ (a x + b y + e, c x + d y + f). Coordinate matematiche, con y verso l'alto.
 */
export const HEIGHT = Math.sqrt(3) / 2;

/* omotetia di rapporto r centrata in (x, y) */
const toward = (r, [x, y]) => [r, 0, 0, r, (1 - r) * x, (1 - r) * y];

export const TRIANGLE = [[0, 0], [1, 0], [0.5, HEIGHT]];
export const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const PENTAGON = Array.from({ length: 5 }, (_, i) => {
  const t = Math.PI / 2 + (2 * Math.PI * i) / 5;
  return [Math.cos(t), Math.sin(t)];
});
/* rapporto per cui le cinque copie del pentagono si toccano senza sovrapporsi: 1/(1+φ) */
export const PENTA_RATIO = 1 / (1 + (1 + Math.sqrt(5)) / 2);

export const SIERPINSKI = TRIANGLE.map((v) => toward(1 / 2, v));
export const CARPET = [0, 1, 2].flatMap((i) => [0, 1, 2].filter((j) => i !== 1 || j !== 1).map((j) => [1 / 3, 0, 0, 1 / 3, i / 3, j / 3]));
/* Barnsley, «Fractals Everywhere» (1988) */
export const FERN = [
  [0, 0, 0, 0.16, 0, 0],
  [0.85, 0.04, -0.04, 0.85, 0, 1.6],
  [0.2, -0.26, 0.23, 0.22, 0, 1.6],
  [-0.15, 0.28, 0.26, 0.24, 0, 0.44],
];

export const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + b * y + e, c * x + d * y + f];

/** g ∘ h */
export const compose = ([a, b, c, d, e, f], [p, q, r, s, t, u]) => [
  a * p + b * r, a * q + b * s, c * p + d * r, c * q + d * s, a * t + b * u + e, c * t + d * u + f,
];

/** Tutte le composizioni di n mappe: le immagini di un seme dopo n passi di Hutchinson. */
export function words(maps, n) {
  let out = [[1, 0, 0, 1, 0, 0]];
  for (let k = 0; k < n; k++) out = maps.flatMap((f) => out.map((w) => compose(f, w)));
  return out;
}

/** Dimensione di autosomiglianza: N copie in scala r. */
export const similarity = (N, r) => Math.log(N) / Math.log(1 / r);

/** Il fiocco di neve dopo n passi: un poligono chiuso di 3·4ⁿ lati. */
export function koch(n) {
  /* triangolo percorso in senso orario: le punte nuove (rotazione di +60°) guardano fuori */
  let points = [TRIANGLE[0], TRIANGLE[2], TRIANGLE[1]];
  const cos = 0.5;
  const sin = HEIGHT;
  for (let k = 0; k < n; k++) {
    points = points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length];
      const dx = (b[0] - a[0]) / 3;
      const dy = (b[1] - a[1]) / 3;
      const p = [a[0] + dx, a[1] + dy];
      const q = [a[0] + 2 * dx, a[1] + 2 * dy];
      const tip = [p[0] + cos * dx - sin * dy, p[1] + sin * dx + cos * dy];
      return [a, p, tip, q];
    });
  }
  return points;
}

/** Gli intervalli dell'insieme di Cantor al passo n. */
export function cantor(n) {
  let intervals = [[0, 1]];
  for (let k = 0; k < n; k++) {
    intervals = intervals.flatMap(([a, b]) => {
      const third = (b - a) / 3;
      return [[a, a + third], [b - third, b]];
    });
  }
  return intervals;
}

/* ───────────── gioco del caos ───────────── */

export const GAMES = {
  triangle: { label: 'Triangolo', vertices: TRIANGLE, maps: SIERPINSKI, start: [0.93, 0.8], box: [0, 1, 0, HEIGHT] },
  square: { label: 'Quadrato', vertices: SQUARE, maps: SQUARE.map((v) => toward(1 / 2, v)), start: [0.63, 0.29], box: [0, 1, 0, 1] },
  pentagon: { label: 'Pentagono', vertices: PENTAGON, maps: PENTAGON.map((v) => toward(PENTA_RATIO, v)), start: [0.05, 0.02], box: [-0.952, 0.952, -0.81, 1] },
  fern: { label: 'Felce', vertices: [], maps: FERN, weights: [0.01, 0.85, 0.07, 0.07], start: [2, 1], box: [-2.19, 2.66, 0, 10] },
};

/** Sceglie una mappa secondo i pesi (uniformi se mancano); u è uniforme in [0, 1). */
export function choose(game, u) {
  const n = game.maps.length;
  if (!game.weights) return Math.min(n - 1, Math.floor(u * n));
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += game.weights[i];
    if (u < sum) return i;
  }
  return n - 1;
}
