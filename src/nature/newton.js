/** Metodo di Newton per p(z) = Π (z − rₖ): p/p′ = 1 / Σ 1/(z − rₖ). */

export function step([x, y], roots) {
  let sx = 0;
  let sy = 0;
  for (const [a, b] of roots) {
    const dx = x - a;
    const dy = y - b;
    const d = dx * dx + dy * dy;
    if (d === 0) return [x, y];
    sx += dx / d;
    sy -= dy / d;
  }
  const s = sx * sx + sy * sy;
  /* p′(z) = 0: la tangente è orizzontale e il passo non esiste */
  if (s < 1e-24) return null;
  return [x - sx / s, y + sy / s];
}

/** La radice raggiunta (−1 se nessuna entro `max` passi) e il numero di passi. */
export function solve(z, roots, max = 40) {
  for (let n = 0; n <= max; n++) {
    for (let k = 0; k < roots.length; k++) {
      if (Math.abs(z[0] - roots[k][0]) < 1e-3 && Math.abs(z[1] - roots[k][1]) < 1e-3) return { root: k, steps: n };
    }
    z = step(z, roots);
    if (!z) break;
  }
  return { root: -1, steps: max };
}

export function orbit(z, roots, max = 40) {
  const path = [z];
  for (let n = 0; n < max; n++) {
    const next = step(path[n], roots);
    if (!next) break;
    path.push(next);
    if (Math.hypot(next[0] - path[n][0], next[1] - path[n][1]) < 1e-4) break;
  }
  return path;
}

/** n radici equispaziate sul cerchio unitario. */
export const regular = (n) => Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)]);
