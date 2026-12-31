/** Campi sulla sfera: venti a caso, i loro punti di calma, e coppie di punti agli antipodi. */

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const n = Math.hypot(...a);
  return [a[0] / n, a[1] / n, a[2] / n];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const tangent = (v, x) => {
  const k = dot(v, x);
  return [v[0] - k * x[0], v[1] - k * x[1], v[2] - k * x[2]];
};

/** Generatore di numeri pseudocasuali riproducibile, in (−1, 1). */
export function random(seed) {
  let s = (seed * 2654435761) % 2147483647 || 1;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1;
}

/** Un polinomio di grado 2 in tre variabili con coefficienti a caso. */
function polynomial(next) {
  const c = Array.from({ length: 10 }, next);
  return ([x, y, z]) => c[0] + c[1] * x + c[2] * y + c[3] * z + c[4] * x * x + c[5] * y * y + c[6] * z * z + c[7] * x * y + c[8] * y * z + c[9] * z * x;
}

/** Un vento liscio a caso: la parte tangente di un campo polinomiale. */
export function wind(seed) {
  const next = random(seed);
  const parts = [polynomial(next), polynomial(next), polynomial(next)];
  return (x) => tangent(parts.map((p) => p(x)), x);
}

/** Rotazione uniforme attorno all’asse z: due vortici. */
export const rotation = ([x, y]) => [-y, x, 0];
/** Un solo punto di calma, al polo sud, di indice 2. */
export const oneTuft = (p) => {
  const g = tangent([1, 0, 0], p);
  return [g[0] + p[2], g[1], g[2] - p[0]];
};

export function fibonacciSphere(n) {
  return Array.from({ length: n }, (_, i) => {
    const z = 1 - (2 * i + 1) / n;
    const r = Math.sqrt(1 - z * z);
    const a = i * 2.399963229728653;
    return [r * Math.cos(a), r * Math.sin(a), z];
  });
}

/* base ortonormale del piano tangente, con e1 × e2 = x */
export function basis(x) {
  const e1 = unit(cross(Math.abs(x[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x));
  return [e1, cross(x, e1)];
}

const move = (x, e1, e2, a, b) => unit([0, 1, 2].map((i) => x[i] + a * e1[i] + b * e2[i]));

/* Newton per g(x, e1, e2) = 0 ∈ R², con il differenziale alle differenze finite */
function newton(g, x) {
  const h = 1e-6;
  for (let n = 0; n < 30; n++) {
    const [e1, e2] = basis(x);
    const at = (a, b) => g(move(x, e1, e2, a, b), e1, e2);
    const f = at(0, 0);
    const p = at(h, 0);
    const m = at(-h, 0);
    const q = at(0, h);
    const r = at(0, -h);
    const J = [(p[0] - m[0]) / (2 * h), (q[0] - r[0]) / (2 * h), (p[1] - m[1]) / (2 * h), (q[1] - r[1]) / (2 * h)];
    const det = J[0] * J[3] - J[1] * J[2];
    if (Math.hypot(...f) < 1e-10) return { x, det };
    if (Math.abs(det) < 1e-12) return null;
    let a = (J[3] * f[0] - J[1] * f[1]) / det;
    let b = (J[0] * f[1] - J[2] * f[0]) / det;
    /* passi corti: la sfera è curva */
    const long = Math.hypot(a, b);
    if (long > 0.25) [a, b] = [(a * 0.25) / long, (b * 0.25) / long];
    x = move(x, e1, e2, -a, -b);
  }
  return null;
}

function search(g, seeds = 400) {
  const found = [];
  for (const seed of fibonacciSphere(seeds)) {
    const root = newton(g, seed);
    if (root && !found.some((f) => Math.hypot(...f.x.map((v, i) => v - root.x[i])) < 1e-4)) found.push(root);
  }
  return found;
}

/** I punti di calma di un vento, con il loro indice: +1 (vortice, sorgente, pozzo) o −1 (sella). */
export function calm(field) {
  return search((x, e1, e2) => {
    const v = field(x);
    return [dot(v, e1), dot(v, e2)];
  }).map(({ x, det }) => ({ x, index: Math.sign(det) }));
}

/** Temperatura (°C) e pressione (hPa) inventate ma lisce. */
export function weather(seed) {
  const next = random(seed + 101);
  const t = polynomial(next);
  const p = polynomial(next);
  return { temperature: (x) => 14 + 9 * t(x), pressure: (x) => 1013 + 11 * p(x) };
}

/** Le coppie di punti opposti con la stessa temperatura e la stessa pressione (Borsuk–Ulam). */
export function twins({ temperature, pressure }) {
  const opposite = (x) => x.map((v) => -v);
  const found = search((x) => [temperature(x) - temperature(opposite(x)), pressure(x) - pressure(opposite(x))]);
  /* ogni coppia compare due volte: se ne tiene una */
  const pairs = [];
  for (const { x } of found) if (!pairs.some((y) => Math.hypot(...y.map((v, i) => v + x[i])) < 1e-4)) pairs.push(x);
  return pairs;
}
