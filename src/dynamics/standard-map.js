/**
 * Mappa standard di Chirikov–Taylor:  p' = p + K sin q,  q' = q + p'  (mod 2π).
 * Qui solo matematica, senza DOM: la usano la vista, le copertine e i test.
 */
export const TAU = 2 * Math.PI;
export const GREENE_K = 0.971635;
export const GOLDEN = (Math.sqrt(5) - 1) / 2;
/** Convergenti di Fibonacci di 1/φ, come [m, n]. */
export const GOLDEN_CONVERGENTS = [[8, 13], [13, 21], [21, 34], [34, 55], [55, 89], [89, 144]];

export const wrap = (a) => {
  const r = a % TAU;
  return r < 0 ? r + TAU : r;
};

/** Un passo sul toro. Modifica e restituisce state = [q, p]. */
export function step(state, K) {
  const p = wrap(state[1] + K * Math.sin(state[0]));
  state[1] = p;
  state[0] = wrap(state[0] + p);
  return state;
}

/* ───────────── numero di rotazione e caos ───────────── */

/**
 * Media di Birkhoff pesata di p (sollevato, non ridotto) su n passi, divisa per 2π.
 * Con il peso exp(−1/(t(1−t))) la convergenza è rapidissima sulle orbite quasi periodiche.
 */
function weightedRotation(state, K, n) {
  let sum = 0;
  let norm = 0;
  for (let i = 1; i <= n; i++) {
    const p = state.p + K * Math.sin(state.q);
    state.p = p;
    state.q = wrap(state.q + p);
    const t = i / (n + 1);
    const w = Math.exp(-1 / (t * (1 - t)));
    sum += w * p;
    norm += w;
  }
  return sum / norm / TAU;
}

/**
 * Confronta le medie su due tratti consecutivi: se concordano l'orbita è regolare,
 * altrimenti è caotica. È un indicatore numerico (Sander e Meiss), non una dimostrazione.
 */
export function classify(q0, p0, K, n = 3000) {
  const state = { q: q0, p: p0 };
  const first = weightedRotation(state, K, n);
  const second = weightedRotation(state, K, n);
  const chaotic = Math.abs(first - second) > 1e-6;
  return { chaotic, rotation: ((first % 1) + 1) % 1 };
}

/** La frazione m/n con n piccolo vicina a ν, se c'è. */
export function asResonance(nu, maxDenominator = 12) {
  for (let n = 1; n <= maxDenominator; n++) {
    const m = Math.round(nu * n);
    if (Math.abs(nu - m / n) < 2e-6) return [m % n, n];
  }
  return null;
}

/* ───────────── orbite periodiche simmetriche e residuo di Greene ───────────── */

/*
 * La mappa è reversibile: con q₀ = π (la linea di simmetria dominante) l'orbita soddisfa
 * q₋ₖ = 2π − qₖ, quindi basta chiudere mezzo periodo. L'unica incognita è p₀.
 */
function halfPeriodDefect(p0, K, m, n) {
  let q = Math.PI;
  let p = p0;
  let dq = 0;
  let dp = 1;
  let previous = q;
  let dPrevious = 0;
  const half = Math.ceil(n / 2);
  for (let i = 1; i <= half; i++) {
    previous = q;
    dPrevious = dq;
    dp += K * Math.cos(q) * dq;
    p += K * Math.sin(q);
    dq += dp;
    q += p;
  }
  const target = Math.PI * (2 + 2 * m);
  return n % 2 === 0
    ? { f: q - Math.PI - Math.PI * m, df: dq }
    : { f: q + previous - target, df: dq + dPrevious };
}

function newton(p0, K, m, n) {
  let p = p0;
  for (let i = 0; i < 40; i++) {
    const { f, df } = halfPeriodDefect(p, K, m, n);
    const delta = f / df;
    if (!Number.isFinite(delta)) return null;
    p -= delta;
    if (Math.abs(delta) < 1e-13) return p;
  }
  return Math.abs(halfPeriodDefect(p, K, m, n).f) < 1e-7 ? p : null;
}

/**
 * Orbita periodica di numero di rotazione m/n, ottenuta per continuazione in K a partire
 * dal cerchio p = 2πm/n. Restituisce null se la continuazione si perde.
 */
export function periodicOrbit(m, n, K) {
  let k = 0;
  let p = (TAU * m) / n;
  let previous = p;
  let previousK = 0;
  let dk = 0.02;
  while (k < K - 1e-15) {
    const next = Math.min(K, k + dk);
    const slope = k > previousK ? (p - previous) / (k - previousK) : 0;
    const guess = p + slope * (next - k);
    const root = newton(guess, next, m, n);
    // un salto grande vuol dire che Newton è passato su un'altra orbita
    if (root === null || Math.abs(root - guess) > 0.3 / n) {
      dk /= 2;
      if (dk < 1e-5) return null;
      continue;
    }
    previous = p;
    previousK = k;
    p = root;
    k = next;
    dk = Math.min(0.02, dk * 1.5);
  }
  const points = [];
  let q = Math.PI;
  let momentum = p;
  // traccia di DF^n
  let a = 1;
  let b = 0;
  let c = 0;
  let d = 1;
  for (let i = 0; i < n; i++) {
    points.push([wrap(q), wrap(momentum)]);
    const kc = K * Math.cos(q);
    // J = [[1 + kc, 1], [kc, 1]] nelle variabili (q, p)
    [a, b, c, d] = [(1 + kc) * a + c, (1 + kc) * b + d, kc * a + c, kc * b + d];
    momentum += K * Math.sin(q);
    q += momentum;
  }
  return { p0: p, points, residue: (2 - a - d) / 4, closure: q - Math.PI - TAU * m };
}
