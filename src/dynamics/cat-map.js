/**
 * La mappa del gatto di Arnold, A = [[2,1],[1,1]] sul toro, e la sua versione sul reticolo N×N.
 */

export const LAMBDA = (3 + Math.sqrt(5)) / 2; // = φ², autovalore instabile

/** A^n modulo N, come [a, b, c, d] (per righe). */
export function powerMod(n, N) {
  let [a, b, c, d] = [1, 0, 0, 1];
  for (let k = 0; k < n; k++) [a, b, c, d] = [(2 * a + c) % N, (2 * b + d) % N, (a + c) % N, (b + d) % N];
  return [a, b, c, d];
}

/** Il più piccolo n ≥ 1 con A^n ≡ I (mod N): dopo n passi ogni punto del reticolo è tornato. */
export function period(N) {
  if (N < 2) return 1;
  let [a, b, c, d] = [2 % N, 1, 1, 1];
  let n = 1;
  while (!(a === 1 && b === 0 && c === 0 && d === 1)) {
    [a, b, c, d] = [(2 * a + c) % N, (2 * b + d) % N, (a + c) % N, (b + d) % N];
    n++;
  }
  return n;
}

/**
 * La potenza reale A^t = λ^t P₊ + λ^(−t) P₋ (P± proiettori ortogonali sugli autospazi).
 * Ha determinante 1 per ogni t: deforma il quadrato senza cambiarne l'area.
 */
export function realPower(t) {
  // P+ = (A − λ⁻¹ I) / (λ − λ⁻¹)
  const inv = 1 / LAMBDA;
  const gap = LAMBDA - inv;
  const P = [(2 - inv) / gap, 1 / gap, 1 / gap, (1 - inv) / gap];
  const Q = [1 - P[0], -P[1], -P[2], 1 - P[3]];
  const up = LAMBDA ** t;
  const down = 1 / up;
  return P.map((v, i) => up * v + down * Q[i]);
}

/**
 * Sposta i pixel di un'immagine N×N (RGBA, righe dall'alto) secondo A^n.
 * Il punto del reticolo (i, j) ha j crescente verso l'alto.
 */
export function transport(source, target, N, n) {
  const [a, b, c, d] = powerMod(n, N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = (a * i + b * j) % N;
      const y = (c * i + d * j) % N;
      target[(N - 1 - y) * N + x] = source[(N - 1 - j) * N + i];
    }
  }
  return target;
}
