/**
 * «Collega A–A, B–B, C–C». Il piano si deforma con una composizione di mezze torsioni:
 * ciascuna ruota di π un disco che contiene due punti (e li scambia), sfumando fino a zero
 * in una corona. È un diffeomorfismo che conserva le aree, invertibile in forma chiusa.
 */
export const BOX = { x: 1.3, y: 1.15 };

/** Sei posti: la fila in alto 0, 1, 2 e quella in basso 3, 4, 5. */
export const SLOTS = [[-0.55, 0.45], [0, 0.45], [0.55, 0.45], [-0.55, -0.45], [0, -0.45], [0.55, -0.45]];

/** Nel piano deformato le coppie stanno una sopra l’altra. */
export const TARGET = ['A', 'B', 'C', 'A', 'B', 'C'];

/* il disco che scambia due posti vicini */
function disc(a, b) {
  const [p, q] = [SLOTS[a], SLOTS[b]];
  const half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
  return {
    cx: (p[0] + q[0]) / 2,
    cy: (p[1] + q[1]) / 2,
    r0: half + 0.025,
    r1: half > 0.4 ? 0.69 : 0.68,
  };
}

/** Ruota p attorno al centro del disco di `angle` al massimo, di meno nella corona. */
export function twist([x, y], { cx, cy, r0, r1 }, angle) {
  const dx = x - cx;
  const dy = y - cy;
  const r = Math.hypot(dx, dy);
  if (r >= r1) return [x, y];
  const u = Math.min(1, (r1 - r) / (r1 - r0));
  const a = angle * u * u * (3 - 2 * u);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [cx + c * dx - s * dy, cy + s * dx + c * dy];
}

export function level(moves) {
  const twists = moves.map(([a, b, turn]) => ({ a, b, turn, ...disc(a, b) }));
  /* il posto da cui parte il punto che la deformazione porta in ciascun posto finale */
  const at = [0, 1, 2, 3, 4, 5];
  for (const { a, b } of twists) [at[a], at[b]] = [at[b], at[a]];
  const letters = [];
  at.forEach((slot, target) => (letters[slot] = TARGET[target]));
  return { twists, letters, points: SLOTS };
}

export const LEVELS = {
  facile: level([[3, 4, 1]]),
  medio: level([[3, 4, 1], [0, 1, -1], [4, 5, 1]]),
  diabolico: level([[3, 4, 1], [3, 4, 1], [1, 2, -1], [2, 5, -1], [3, 4, -1]]),
  /* le lettere sono sul bordo, alternate: nessuna deformazione del riquadro aiuta */
  impossibile: {
    points: [[-BOX.x, 0], [0, BOX.y], [BOX.x, 0], [0, -BOX.y]],
    letters: ['A', 'B', 'A', 'B'],
    twists: [{ turn: 1, cx: 0, cy: 0, r0: 0.15, r1: 1.12 }],
  },
};

/** Le coppie di punti con la stessa lettera, in ordine di lettera. */
export const pairs = ({ letters }) => [...new Set(letters)].sort().map((L) => [letters.indexOf(L), letters.lastIndexOf(L)]);

/** φ_t: le prime ⌊t⌋ mosse per intero e la successiva in parte. */
export function forward(p, { twists }, t = twists.length) {
  for (let i = 0; i < twists.length && i < t; i++) p = twist(p, twists[i], Math.PI * twists[i].turn * Math.min(1, t - i));
  return p;
}

/** L’inversa di φ_t. */
export function inverse(p, { twists }, t = twists.length) {
  for (let i = Math.ceil(Math.min(t, twists.length)) - 1; i >= 0; i--) p = twist(p, twists[i], -Math.PI * twists[i].turn * Math.min(1, t - i));
  return p;
}

/** L’immagine di un segmento sotto f, infittendo dove si stira. */
export function image(f, a, b, step = 0.02, coarse = 1 / 24) {
  const lerp = (s) => [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
  const out = [f(a)];
  const visit = (s0, p0, s1, p1, deep) => {
    if (deep > 0 && (s1 - s0 > coarse || Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > step)) {
      const s = (s0 + s1) / 2;
      const p = f(lerp(s));
      visit(s0, p0, s, p, deep - 1);
      visit(s, p, s1, p1, deep - 1);
    } else out.push(p1);
  };
  visit(0, out[0], 1, f(b), 14);
  return out;
}

/** I segmenti dritti fra le coppie, nel piano deformato. */
export const segments = (lv) => pairs(lv).map((pair) => pair.map((i) => forward(lv.points[i], lv)));

/** Le linee nel piano di partenza: controimmagini dei segmenti dritti. */
export const solution = (lv) => segments(lv).map(([a, b]) => image((p) => inverse(p, lv), a, b));

const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

/** Vero se le due spezzate si attraversano. */
export function cross(one, two) {
  for (let i = 0; i + 1 < one.length; i++) {
    const [a, b] = [one[i], one[i + 1]];
    for (let j = 0; j + 1 < two.length; j++) {
      const [c, d] = [two[j], two[j + 1]];
      if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0])) continue;
      if (Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue;
      if (side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0) return true;
    }
  }
  return false;
}

/* dove si tagliano le rette dei due segmenti */
function meet(a, b, c, d) {
  const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (Math.abs(den) < 1e-12) return b;
  const s = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
  return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
}

/** Allunga il tratto disegnato fino a p, cancellando i cappi: resta sempre un arco semplice. */
export function extend(path, p) {
  const last = path[path.length - 1];
  for (let i = 0; i + 2 < path.length; i++) {
    if (cross([path[i], path[i + 1]], [last, p])) return [...path.slice(0, i + 1), meet(path[i], path[i + 1], last, p), p];
  }
  return [...path, p];
}

/** La distanza di p dal segmento ab. */
export function distance(p, a, b) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const s = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - s * dx, p[1] - a[1] - s * dy);
}
