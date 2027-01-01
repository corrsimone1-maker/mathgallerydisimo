/**
 * Il disco di Poincaré. I punti sono [x, y] con x² + y² < 1; la metrica è 2|dz|/(1 − |z|²), curvatura −1.
 * Una isometria è { a, b, flip }: z ↦ (a w + b)/(b̄ w + ā), con w = z oppure z̄, e |a|² − |b|² = 1.
 */

const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
const add = ([a, b], [c, d]) => [a + c, b + d];
const conj = ([a, b]) => [a, -b];
const div = (u, v) => {
  const n = v[0] * v[0] + v[1] * v[1];
  const [x, y] = mul(u, conj(v));
  return [x / n, y / n];
};

export const IDENTITY = { a: [1, 0], b: [0, 0], flip: false };

export function apply({ a, b, flip }, z) {
  const w = flip ? conj(z) : z;
  return div(add(mul(a, w), b), add(mul(conj(b), w), conj(a)));
}

/** g ∘ h. */
export function compose(g, h) {
  const a = g.flip ? conj(h.a) : h.a;
  const b = g.flip ? conj(h.b) : h.b;
  const c = add(mul(g.a, a), mul(g.b, conj(b)));
  const d = add(mul(g.a, b), mul(g.b, conj(a)));
  /* si riporta |a|² − |b|² a 1 contro gli errori di arrotondamento */
  const k = 1 / Math.sqrt(c[0] * c[0] + c[1] * c[1] - d[0] * d[0] - d[1] * d[1]);
  return { a: [c[0] * k, c[1] * k], b: [d[0] * k, d[1] * k], flip: g.flip !== h.flip };
}

/** La traslazione che porta l’origine in p. */
export function translation(p) {
  const k = 1 / Math.sqrt(1 - p[0] * p[0] - p[1] * p[1]);
  return { a: [k, 0], b: [p[0] * k, p[1] * k], flip: false };
}

export const distance = (p, q) => 2 * Math.atanh(Math.hypot(...apply(translation([-p[0], -p[1]]), q)));

/** Punti lungo la geodetica da p a q. */
export function geodesic(p, q, n = 48) {
  const t = translation(p);
  const end = apply(translation([-p[0], -p[1]]), q);
  return Array.from({ length: n + 1 }, (_, i) => apply(t, [(end[0] * i) / n, (end[1] * i) / n]));
}

/** Angolo in p fra le geodetiche verso q e r. */
export function angle(p, q, r) {
  const back = translation([-p[0], -p[1]]);
  const [u, v] = [apply(back, q), apply(back, r)];
  return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
}

/**
 * La tassellazione regolare {p, q}: p lati, q poligoni a ogni vertice. Esiste nel disco se 1/p + 1/q < 1/2.
 * Gli specchi sono le rette per l’origine a 0 e π/p e il cerchio di centro (d, 0) e raggio r, con d² − r² = 1.
 */
export function tiling(p, q) {
  const s = Math.cos(Math.PI / q) ** 2 - Math.sin(Math.PI / p) ** 2;
  if (s <= 1e-12) throw new Error('non è iperbolica');
  return { p, q, d: Math.cos(Math.PI / q) / Math.sqrt(s), r: Math.sin(Math.PI / p) / Math.sqrt(s) };
}

const mirrors = ({ p, d, r }) => ({
  real: { a: [1, 0], b: [0, 0], flip: true },
  /* z ↦ e^{iθ} z */
  rotate: (theta) => ({ a: [Math.cos(theta / 2), Math.sin(theta / 2)], b: [0, 0], flip: false }),
  circle: { a: [0, -d / r], b: [0, 1 / r], flip: true },
});

/**
 * Riporta il punto nel triangolo fondamentale riflettendo negli specchi.
 * Restituisce le coordinate, il numero di riflessioni e l’ultima distanza dallo specchio curvo.
 */
export function fold(t, x, y, limit = 60) {
  const sector = (2 * Math.PI) / t.p;
  let count = 0;
  for (let i = 0; i < limit; i++) {
    let angle = Math.atan2(y, x);
    const turns = Math.floor(angle / sector);
    angle -= turns * sector;
    const mirrored = angle > sector / 2;
    if (mirrored) angle = sector - angle;
    const radius = Math.hypot(x, y);
    x = radius * Math.cos(angle);
    y = radius * Math.sin(angle);
    /* una rotazione vale due riflessioni: non cambia la parità */
    if (mirrored) count++;
    const dx = x - t.d;
    const n = dx * dx + y * y;
    if (n >= t.r * t.r) break;
    const k = (t.r * t.r) / n;
    x = t.d + dx * k;
    y *= k;
    count++;
  }
  return { x, y, count };
}

/** Sostituisce la vista con una equivalente per simmetria, vicina all’origine: si può camminare all’infinito. */
export function recentre(t, view) {
  const m = mirrors(t);
  let g = view;
  const sector = (2 * Math.PI) / t.p;
  for (let i = 0; i < 60; i++) {
    const [x, y] = apply(g, [0, 0]);
    const turns = Math.floor(Math.atan2(y, x) / sector);
    if (turns) g = compose(m.rotate(-turns * sector), g);
    let [u, v] = apply(g, [0, 0]);
    if (Math.atan2(v, u) > sector / 2) {
      g = compose(compose(m.rotate(sector), m.real), g);
      [u, v] = apply(g, [0, 0]);
    }
    if ((u - t.d) ** 2 + v * v >= t.r * t.r - 1e-12) break;
    g = compose(m.circle, g);
  }
  return g;
}

/** Dipinge il disco in data (RGBA, size × size) visto attraverso view. */
export function paint(data, size, t, view, fade = 1) {
  const half = size / 2;
  const { a, b, flip } = view;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const o = 4 * (j * size + i);
      const zx = (i + 0.5 - half) / half;
      let zy = (half - j - 0.5) / half;
      const rim = zx * zx + zy * zy;
      if (rim >= 1) {
        data[o + 3] = 0;
        continue;
      }
      if (flip) zy = -zy;
      const nx = a[0] * zx - a[1] * zy + b[0];
      const ny = a[0] * zy + a[1] * zx + b[1];
      const mx = b[0] * zx + b[1] * zy + a[0];
      const my = b[0] * zy - b[1] * zx - a[1];
      const n = mx * mx + my * my;
      const f = fold(t, (nx * mx + ny * my) / n, (ny * mx - nx * my) / n);
      const edge = (Math.hypot(f.x - t.d, f.y) - t.r) / (1 - f.x * f.x - f.y * f.y);
      const odd = (f.count + (flip ? 1 : 0)) & 1;
      let colour = odd ? [38, 58, 96] : [22, 32, 60];
      if (edge < 0.022) colour = [234, 215, 166];
      /* vicino al bordo i dettagli sono più piccoli di un pixel: si sfuma */
      const soft = fade * Math.min(1, (1 - rim) * half * 0.09);
      data[o] = 24 + (colour[0] - 24) * soft;
      data[o + 1] = 32 + (colour[1] - 32) * soft;
      data[o + 2] = 56 + (colour[2] - 56) * soft;
      data[o + 3] = 255;
    }
  }
}
