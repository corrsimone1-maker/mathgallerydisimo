/**
 * Il principio di minima azione per un tiro a canestro: gravità uniforme, niente aria.
 * Una traiettoria è un array di N + 1 punti [x, y] a istanti equispaziati in [0, TIME].
 */
export const G = 9.81;
export const MASS = 0.62; // un pallone da basket, in kg
export const START = [0, 2];
export const HOOP = [4.6, 3.05];
export const TIME = 1.1;
export const N = 120;

/** La traiettoria vera fra mano e canestro nel tempo dato, al tempo s·TIME. */
export function natural(s) {
  const t = s * TIME;
  const vx = (HOOP[0] - START[0]) / TIME;
  const vy = (HOOP[1] - START[1] + (G * TIME * TIME) / 2) / TIME;
  return [START[0] + vx * t, START[1] + vy * t - (G * t * t) / 2];
}

export const sample = (curve, n = N) => Array.from({ length: n + 1 }, (_, i) => curve(i / n));

const shifted = (dx, dy) => (s) => {
  const [x, y] = natural(s);
  return [x + dx(s), y + dy(s)];
};
const zero = () => 0;
const inside = (s) => Math.max(0, Math.min(1, (s - 0.3) / 0.4));

/** Traiettorie immaginate: stessa partenza, stesso arrivo, stesso tempo di volo. */
export const CONTESTANTS = [
  { id: 'parabola', name: 'Parabola', color: '#ffdd8c', curve: natural },
  {
    id: 'dritto',
    name: 'Tiro dritto',
    color: '#8cc4ee',
    curve: (s) => [START[0] + s * (HOOP[0] - START[0]), START[1] + s * (HOOP[1] - START[1])],
  },
  { id: 'campanile', name: 'Campanile', color: '#a9d3a0', curve: shifted(zero, (s) => 5.6 * s * (1 - s)) },
  { id: 'serpentina', name: 'Serpentina', color: '#c9b3ee', curve: shifted(zero, (s) => 0.6 * Math.sin(4 * Math.PI * s)) },
  {
    id: 'giro',
    name: 'Capriola',
    color: '#e7a18c',
    curve: shifted(
      (s) => -0.55 * Math.sin(2 * Math.PI * inside(s)),
      (s) => 0.55 * (1 - Math.cos(2 * Math.PI * inside(s))),
    ),
  },
  /* la stessa curva nello spazio, percorsa con un altro ritmo */
  { id: 'passo', name: 'Stessa strada, altro passo', color: '#7fd0c4', curve: (s) => natural(s - 0.14 * Math.sin(2 * Math.PI * s)) },
];

/** Azione discreta: ∫T dt, ∫V dt e la loro differenza, in J·s. */
export function action(path) {
  const dt = TIME / (path.length - 1);
  let kinetic = 0;
  let potential = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    kinetic += (MASS * ((bx - ax) ** 2 + (by - ay) ** 2)) / (2 * dt);
    potential += MASS * G * ((ay + by) / 2) * dt;
  }
  return { kinetic, potential, total: kinetic - potential };
}

/** Quanta azione in più rispetto alla parabola: mai negativa. */
export const excess = (path) => action(path).total - action(sample(natural, path.length - 1)).total;

/** Un passo di Gauss–Seidel verso il minimo: ogni punto va dove chiedono le equazioni di Newton. */
export function relax(path, times = 1) {
  const dt = TIME / (path.length - 1);
  for (let k = 0; k < times; k++) {
    for (let i = 1; i + 1 < path.length; i++) {
      path[i] = [
        (path[i - 1][0] + path[i + 1][0]) / 2,
        (path[i - 1][1] + path[i + 1][1] + G * dt * dt) / 2,
      ];
    }
  }
  return path;
}

/** Trascina il punto i fino a target, portando con sé i vicini; gli estremi restano fermi. */
export function pull(path, i, [x, y], width = 16) {
  const n = path.length - 1;
  const bell = (k) => Math.exp(-((k / width) ** 2));
  const weight = (j) => bell(j - i) - (1 - j / n) * bell(-i) - (j / n) * bell(n - i);
  const scale = weight(i);
  const dx = x - path[i][0];
  const dy = y - path[i][1];
  return path.map(([px, py], j) => {
    const w = weight(j) / scale;
    return [px + w * dx, py + w * dy];
  });
}
