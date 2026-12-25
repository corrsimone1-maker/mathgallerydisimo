/**
 * Tre corpi nel piano. Integratore «logaritmico» (Mikkola–Tanikawa, Preto–Tremaine): il passo nel
 * tempo si accorcia da solo negli incontri ravvicinati. Composizione di Yoshida, ordine 4.
 */
const W1 = 1 / (2 - Math.cbrt(2));
const YOSHIDA = [W1, 1 - 2 * W1, W1];

export function kinetic({ m, v }) {
  return 0.5 * (m[0] * (v[0] * v[0] + v[1] * v[1]) + m[1] * (v[2] * v[2] + v[3] * v[3]) + m[2] * (v[4] * v[4] + v[5] * v[5]));
}

/** Somma di G mᵢmⱼ / rᵢⱼ (cioè l'energia potenziale cambiata di segno). */
export function potential({ m, x, G }) {
  return G * (
    (m[0] * m[1]) / Math.hypot(x[0] - x[2], x[1] - x[3]) +
    (m[0] * m[2]) / Math.hypot(x[0] - x[4], x[1] - x[5]) +
    (m[1] * m[2]) / Math.hypot(x[2] - x[4], x[3] - x[5])
  );
}

export const energy = (s) => kinetic(s) - potential(s);

/** Stato nel sistema del baricentro. `bodies` = [[massa, x, y, vx, vy], …] (tre). */
export function makeSystem(bodies, G = 1) {
  const m = bodies.map((b) => b[0]);
  const total = m[0] + m[1] + m[2];
  const mean = [1, 2, 3, 4].map((k) => bodies.reduce((sum, b) => sum + b[0] * b[k], 0) / total);
  const s = { m, G, t: 0, x: new Float64Array(6), v: new Float64Array(6), binding: 0 };
  bodies.forEach((b, i) => {
    s.x[2 * i] = b[1] - mean[0];
    s.x[2 * i + 1] = b[2] - mean[1];
    s.v[2 * i] = b[3] - mean[2];
    s.v[2 * i + 1] = b[4] - mean[3];
  });
  s.binding = -energy(s);
  return s;
}

function drift(s, h) {
  const dt = h / (kinetic(s) + s.binding);
  for (let i = 0; i < 6; i++) s.x[i] += dt * s.v[i];
  s.t += dt;
}

function kick(s, h) {
  const { m, x, v, G } = s;
  const dt = h / potential(s);
  for (let i = 0; i < 2; i++) {
    for (let j = i + 1; j < 3; j++) {
      const dx = x[2 * j] - x[2 * i];
      const dy = x[2 * j + 1] - x[2 * i + 1];
      const r2 = dx * dx + dy * dy;
      const f = (dt * G) / (r2 * Math.sqrt(r2));
      v[2 * i] += f * m[j] * dx;
      v[2 * i + 1] += f * m[j] * dy;
      v[2 * j] -= f * m[i] * dx;
      v[2 * j + 1] -= f * m[i] * dy;
    }
  }
}

/** Un passo di ampiezza h nel tempo fittizio: nel tempo fisico vale circa h / potenziale. */
export function step(s, h) {
  for (const w of YOSHIDA) {
    drift(s, (w * h) / 2);
    kick(s, w * h);
    drift(s, (w * h) / 2);
  }
}

/**
 * Chi è scappato: l'indice del corpo più lontano dal baricentro della coppia degli altri due,
 * se si allontana, è oltre `far` volte l'ampiezza della coppia e ha energia positiva. Altrimenti −1.
 */
export function escaper(s, far = 8) {
  const { m, x, v, G } = s;
  for (let i = 0; i < 3; i++) {
    const [j, k] = [(i + 1) % 3, (i + 2) % 3];
    const M = m[j] + m[k];
    const at = (a, d) => a[2 * i + d] - (m[j] * a[2 * j + d] + m[k] * a[2 * k + d]) / M;
    const [dx, dy, du, dv] = [at(x, 0), at(x, 1), at(v, 0), at(v, 1)];
    const r = Math.hypot(dx, dy);
    const pair = Math.hypot(x[2 * j] - x[2 * k], x[2 * j + 1] - x[2 * k + 1]);
    if (r < far * pair || dx * du + dy * dv <= 0) continue;
    if (0.5 * (du * du + dv * dv) > (G * (M + m[i])) / r) return i;
  }
  return -1;
}

/* ───────────── le condizioni iniziali celebri ───────────── */

/** La figura a otto (Chenciner–Montgomery); le costanti numeriche sono quelle di Simó. */
export const EIGHT_PERIOD = 6.32591398;

/** `push` scala la velocità del terzo corpo: 0 è la soluzione esatta. */
export function figureEight(push = 0) {
  const [px, py, u, w] = [0.97000436, -0.24308753, -0.93240737, -0.86473146];
  return makeSystem([
    [1, px, py, -u / 2, -w / 2],
    [1, -px, -py, -u / 2, -w / 2],
    [1, 0, 0, u * (1 + push), w * (1 + push)],
  ]);
}

/** Burrau: masse 3, 4, 5 ferme ai vertici opposti ai lati lunghi 3, 4, 5. */
export const burrau = () => makeSystem([
  [3, 1, 3, 0, 0],
  [4, -2, -1, 0, 0],
  [5, 1, -1, 0, 0],
]);
