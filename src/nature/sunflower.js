/**
 * Fillotassi secondo Vogel (1979): il seme n sta all'angolo n·α e a distanza √n dal centro,
 * così ogni seme occupa in media la stessa area.
 */
export const PHI = (1 + Math.sqrt(5)) / 2;
/** L'angolo aureo in gradi: 360° (1 − 1/φ). */
export const GOLDEN = 360 * (1 - 1 / PHI);

export function seed(n, degrees) {
  const t = (n * degrees * Math.PI) / 180;
  const r = Math.sqrt(n);
  return [r * Math.cos(t), r * Math.sin(t)];
}

/** Distanza fra i semi n e n + d (teorema del coseno). */
export function gap(n, d, degrees) {
  const m = n + d;
  return Math.sqrt(Math.max(0, n + m - 2 * Math.sqrt(n * m) * Math.cos((d * degrees * Math.PI) / 180)));
}

/**
 * Le due famiglie di spirali che l'occhio vede attorno al seme n: i salti d con i vicini più
 * prossimi. `turn` > 0 se il braccio gira in senso antiorario andando verso l'esterno.
 */
export function spirals(n, degrees, max = 200) {
  const list = [];
  for (let d = 1; d <= max; d++) {
    const turn = ((((d * degrees) % 360) + 540) % 360) - 180;
    list.push({ d, turn, gap: gap(n, d, degrees) });
  }
  list.sort((a, b) => a.gap - b.gap || a.d - b.d);
  const first = list[0];
  const second = list.find((s) => s.d % first.d !== 0 && first.d % s.d !== 0) ?? list[1];
  return [first, second];
}

/** La distanza minima fra due semi qualunque dei primi `count`: quanto è «largo» l'incastro. */
export function spacing(degrees, count = 300) {
  let best = Infinity;
  const xs = new Float64Array(count + 1);
  const ys = new Float64Array(count + 1);
  for (let n = 1; n <= count; n++) [xs[n], ys[n]] = seed(n, degrees);
  for (let i = 1; i <= count; i++) {
    for (let j = i + 1; j <= count; j++) {
      const dx = xs[i] - xs[j];
      const d2 = dx * dx + (ys[i] - ys[j]) ** 2;
      if (d2 < best) best = d2;
    }
  }
  return Math.sqrt(best);
}
