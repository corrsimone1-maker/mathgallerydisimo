/**
 * Geometria sovrapposta alle superfici: rette, semirette, punti.
 *
 * Tutte le rette sono date in forma esatta. Una retta è { p, d } (punto e direzione),
 * una semiretta ha in più ray: true e parte da p. I segmenti vengono poi ritagliati
 * dalla sfera ||q|| ≤ R con clipToBall.
 */

const line = (p, d) => ({ p, d });
const ray = (p, d) => ({ p, d, ray: true });

/** Permutazione ciclica che porta la coordinata costante nella posizione m. */
function place(m, i, j, k) {
  const v = [0, 0, 0];
  v[m] = k;
  v[(m + 1) % 3] = i;
  v[(m + 2) % 3] = j;
  return v;
}

/**
 * Rette reali affini di  x² + y² + z² + 2xyz = c.
 *
 * Il termine cubico 2xyz ristretto a p + t·d vale 2 d₁d₂d₃ t³, quindi ogni retta sta in un piano
 * coordinato z = k (o x = k, y = k). Su z = k l'equazione diventa x² + 2kxy + y² = c − k²,
 * una conica che si spezza in due rette esattamente se k² = 1 oppure k² = c. Ne segue:
 *   c < 1 : nessuna retta reale affine;
 *   c = 1 : i 6 spigoli del tetraedro dei nodi (cubica di Cayley, 9 rette con le 3 all'infinito);
 *   c > 1 : 24 rette reali affini (27 con le 3 all'infinito).
 */
export function cayleyClebschLines(c) {
  if (c < 1 - 1e-9) return [];
  const s = Math.sqrt(Math.max(0, c - 1));
  const degenerate = s < 1e-6;
  const lines = [];
  for (let m = 0; m < 3; m++) {
    // piani m = +1: i + j = ±s ;  piani m = −1: i − j = ±s
    for (const k of [1, -1]) {
      for (const sign of degenerate ? [1] : [1, -1]) {
        lines.push(line(place(m, sign * s, 0, k), place(m, 1, -k, 0)));
      }
    }
    if (degenerate) continue;
    // piani m = ±√c: rette per (0,0,k) con i = (−k ± √(c−1))·j
    const root = Math.sqrt(c);
    for (const k of [root, -root]) {
      for (const sign of [1, -1]) {
        lines.push(line(place(m, 0, 0, k), place(m, -k + sign * s, 1, 0)));
      }
    }
  }
  return lines;
}

/** Le tre rette reali di x + y + z = xyz: concorrenti in O, nel piano tangente x + y + z = 0. */
export function tangentCubicLines() {
  return [line([0, 0, 0], [0, 1, -1]), line([0, 0, 0], [1, 0, -1]), line([0, 0, 0], [1, -1, 0])];
}

/** Le due schiere dell'iperboloide x² + y² − z² = 1. */
export function hyperboloidRulings(count = 8) {
  const lines = [];
  for (let k = 0; k < count; k++) {
    const t = (2 * Math.PI * k) / count;
    const p = [Math.cos(t), Math.sin(t), 0];
    lines.push(line(p, [-Math.sin(t), Math.cos(t), 1]));
    lines.push(line(p, [-Math.sin(t), Math.cos(t), -1]));
  }
  return lines;
}

/** Le due schiere della sella z = x² − y²: x − y = k e x + y = k. */
export function saddleRulings(values = [-1.2, -0.6, 0, 0.6, 1.2]) {
  const lines = [];
  for (const k of values) {
    lines.push(line([k / 2, -k / 2, 0], [1, 1, 2 * k])); // x − y = k, z = k(x + y)
    lines.push(line([k / 2, k / 2, 0], [1, -1, 2 * k])); // x + y = k, z = k(x − y)
  }
  return lines;
}

/** Generatrici del cono x² + y² = z². */
export function coneRulings(count = 12) {
  return Array.from({ length: count }, (_, k) => {
    const t = (2 * Math.PI * k) / count;
    return line([0, 0, 0], [Math.cos(t), Math.sin(t), 1]);
  });
}

/** Manico dell'ombrello di Whitney: {x = y = 0, z < 0}. */
export function whitneyHandle() {
  return [ray([0, 0, 0], [0, 0, -1])];
}

/** I sei «baffi» della superficie romana: le parti degli assi con |coordinata| > 1/2. */
export function steinerWhiskers() {
  const rays = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const s of [1, -1]) {
      const p = [0, 0, 0];
      const d = [0, 0, 0];
      p[axis] = s * 0.5;
      d[axis] = s;
      rays.push(ray(p, d));
    }
  }
  return rays;
}

/** Immagine di rette sotto (x, y, z) ↦ (sx·x, sy·y, sz·z): la mappa lineare manda rette in rette. */
export function scaleLines(lines, [sx, sy, sz]) {
  const map = ([x, y, z]) => [sx * x, sy * y, sz * z];
  return lines.map((l) => ({ ...l, p: map(l.p), d: map(l.d) }));
}

/** Ritaglia una retta o semiretta con la palla di raggio R; restituisce [a, b] oppure null. */
export function clipToBall({ p, d, ray: isRay }, R) {
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const pd = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
  const pp = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
  const disc = pd * pd - dd * (pp - R * R);
  if (disc <= 0) return null;
  let t0 = (-pd - Math.sqrt(disc)) / dd;
  const t1 = (-pd + Math.sqrt(disc)) / dd;
  if (isRay) t0 = Math.max(t0, 0);
  if (t1 <= t0) return null;
  const at = (t) => [p[0] + t * d[0], p[1] + t * d[1], p[2] + t * d[2]];
  return [at(t0), at(t1)];
}

/* ───────────────────────── Punti singolari (numerico) ───────────────────────── */

function solve3(m, v) {
  const det = (a) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const D = det(m);
  if (!Number.isFinite(D) || Math.abs(D) < 1e-14) return null;
  return [0, 1, 2].map((col) => det(m.map((row, i) => row.map((e, j) => (j === col ? v[i] : e)))) / D);
}

/**
 * Cerca i punti reali con F = 0 e ∇F = 0 nella palla di raggio R: metodo di Newton (smorzato)
 * sul sistema ∇F = 0 a partire da una griglia di semi, poi filtro su |F|.
 * È un metodo numerico: può mancare soluzioni, non costituisce una dimostrazione.
 *
 * Restituisce { points, nonIsolated } dove nonIsolated segnala un hessiano degenere in qualche
 * soluzione (curve singolari, punti più degeneri di A₁).
 */
export function findSingularPoints(compiled, c, R, { seeds = 11, maxPoints = 80 } = {}) {
  const found = [];
  let nonIsolated = false;
  const h = 1e-5;
  const norm = (v) => Math.hypot(v[0], v[1], v[2]);
  const hessian = (q) => {
    const cols = [0, 1, 2].map((j) => {
      const a = q.slice();
      const b = q.slice();
      a[j] += h;
      b[j] -= h;
      const ga = compiled.grad(a[0], a[1], a[2], c);
      const gb = compiled.grad(b[0], b[1], b[2], c);
      return ga.map((v, i) => (v - gb[i]) / (2 * h));
    });
    return [0, 1, 2].map((i) => [cols[0][i], cols[1][i], cols[2][i]]);
  };

  // Scala tipica di |F| nella palla, per rendere relative le tolleranze.
  let scale = 0;
  for (let i = 0; i < 64; i++) {
    const t = i * 2.399963;
    const r = R * 0.6 * Math.cbrt((i + 0.5) / 64);
    const u = 1 - (2 * (i + 0.5)) / 64;
    const s = Math.sqrt(1 - u * u);
    const v = Math.abs(compiled.f(r * s * Math.cos(t), r * s * Math.sin(t), r * u, c));
    if (Number.isFinite(v)) scale += Math.min(v, 1e6) / 64;
  }
  scale = Math.max(scale, 1e-3);

  const step = (2 * R) / (seeds - 1);
  for (let i = 0; i < seeds && found.length < maxPoints; i++) {
    for (let j = 0; j < seeds && found.length < maxPoints; j++) {
      for (let k = 0; k < seeds && found.length < maxPoints; k++) {
        let q = [-R + i * step + 0.0137 * step, -R + j * step + 0.0071 * step, -R + k * step + 0.0029 * step];
        let g = compiled.grad(q[0], q[1], q[2], c);
        for (let it = 0; it < 40; it++) {
          if (!(norm(g) > 1e-10 * scale)) break;
          const delta = solve3(hessian(q), g);
          if (!delta) break;
          const len = norm(delta);
          const damp = Math.min(1, (0.25 * R) / Math.max(len, 1e-12));
          q = q.map((v, n) => v - damp * delta[n]);
          if (!(norm(q) < 2 * R)) break;
          g = compiled.grad(q[0], q[1], q[2], c);
        }
        if (!(norm(q) <= R)) continue;
        if (!(norm(g) < 1e-5 * scale)) continue;
        if (!(Math.abs(compiled.f(q[0], q[1], q[2], c)) < 1e-5 * scale)) continue;
        if (found.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.03 * R)) continue;
        const H = hessian(q);
        const size = Math.max(...H.flat().map(Math.abs), 1e-12);
        const det =
          H[0][0] * (H[1][1] * H[2][2] - H[1][2] * H[2][1]) -
          H[0][1] * (H[1][0] * H[2][2] - H[1][2] * H[2][0]) +
          H[0][2] * (H[1][0] * H[2][1] - H[1][1] * H[2][0]);
        if (Math.abs(det) < 1e-4 * size ** 3) nonIsolated = true;
        found.push(q);
      }
    }
  }
  return { points: found, nonIsolated };
}
