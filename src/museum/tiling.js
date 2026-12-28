/**
 * Tassellazione regolare {p,q} del disco di Poincaré: p-agoni iperbolici, q in ogni vertice
 * (serve 1/p + 1/q < 1/2). Si parte dal poligono centrato nell'origine e lo si riflette nei
 * propri lati: nel modello del disco la riflessione in una geodetica è l'inversione nel cerchio
 * ortogonale al bordo che la contiene.
 */

/** Raggio euclideo dei vertici del poligono centrale. */
export function vertexRadius(p, q) {
  if ((p - 2) * (q - 2) <= 4) throw new RangeError(`{${p},${q}} non è una tassellazione iperbolica`);
  const a = Math.tan(Math.PI / 2 - Math.PI / q);
  const b = Math.tan(Math.PI / p);
  return Math.sqrt((a - b) / (a + b));
}

/**
 * La geodetica per due punti del disco: l'arco di un cerchio di centro c e raggio r con
 * |c|² − r² = 1, oppure (null) un diametro.
 */
export function geodesic([ax, ay], [bx, by]) {
  const det = ax * by - ay * bx;
  if (Math.abs(det) < 1e-9) return null;
  // a·c = (1+|a|²)/2 e b·c = (1+|b|²)/2
  const ka = (1 + ax * ax + ay * ay) / 2;
  const kb = (1 + bx * bx + by * by) / 2;
  const cx = (ka * by - kb * ay) / det;
  const cy = (kb * ax - ka * bx) / det;
  return { cx, cy, r: Math.sqrt(cx * cx + cy * cy - 1) };
}

/** Riflessione iperbolica di z nella geodetica per a e b. */
export function reflect(z, a, b) {
  const g = geodesic(a, b);
  if (!g) {
    const [ux, uy] = Math.hypot(...a) > Math.hypot(...b) ? a : b;
    const k = (2 * (z[0] * ux + z[1] * uy)) / (ux * ux + uy * uy);
    return [k * ux - z[0], k * uy - z[1]];
  }
  const dx = z[0] - g.cx;
  const dy = z[1] - g.cy;
  const s = (g.r * g.r) / (dx * dx + dy * dy);
  return [g.cx + s * dx, g.cy + s * dy];
}

/** Distanza iperbolica nel disco (curvatura −1). */
export function distance([ax, ay], [bx, by]) {
  const num = (ax - bx) ** 2 + (ay - by) ** 2;
  return Math.acosh(1 + (2 * num) / ((1 - ax * ax - ay * ay) * (1 - bx * bx - by * by)));
}

/**
 * I poligoni con il centro entro `limit` (raggio euclideo) e i loro lati senza doppioni.
 */
export function tiling(p, q, limit = 0.9) {
  const r = vertexRadius(p, q);
  const first = {
    center: [0, 0],
    vertices: Array.from({ length: p }, (_, i) => {
      const t = -Math.PI / 2 + (2 * Math.PI * i) / p;
      return [r * Math.cos(t), r * Math.sin(t)];
    }),
  };
  const key = ([x, y]) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
  const polygons = [first];
  const seen = new Set([key(first.center)]);
  const edges = new Map();
  for (let n = 0; n < polygons.length; n++) {
    const { center, vertices } = polygons[n];
    for (let i = 0; i < p; i++) {
      const a = vertices[i];
      const b = vertices[(i + 1) % p];
      const middle = key([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      if (!edges.has(middle)) edges.set(middle, [a, b]);
      const image = reflect(center, a, b);
      if (Math.hypot(...image) > limit || seen.has(key(image))) continue;
      seen.add(key(image));
      polygons.push({ center: image, vertices: vertices.map((v) => reflect(v, a, b)) });
    }
  }
  return { polygons, edges: [...edges.values()] };
}
