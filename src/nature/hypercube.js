/** L’ipercubo [−1, 1]ⁿ: vertici, spigoli, facce quadrate, rotazioni e sezioni. */

export function cube(n) {
  const vertices = Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => ((m >> i) & 1 ? 1 : -1)));
  const edges = [];
  const faces = [];
  for (let m = 0; m < 1 << n; m++) {
    for (let i = 0; i < n; i++) {
      if (m & (1 << i)) continue;
      edges.push([m, m | (1 << i)]);
      for (let j = i + 1; j < n; j++) {
        if (!(m & (1 << j))) faces.push([m, m | (1 << i), m | (1 << i) | (1 << j), m | (1 << j)]);
      }
    }
  }
  return { vertices, edges, faces };
}

/** Rotazione di angolo a nel piano delle coordinate i e j. */
export function rotate(v, i, j, a) {
  const out = v.slice();
  out[i] = v[i] * Math.cos(a) - v[j] * Math.sin(a);
  out[j] = v[i] * Math.sin(a) + v[j] * Math.cos(a);
  return out;
}

/**
 * La sezione con «ultima coordinata = h»: ogni faccia quadrata attraversata lascia un segmento,
 * e i segmenti sono gli spigoli della figura che si vede (nelle coordinate rimanenti).
 */
export function section(vertices, faces, h) {
  const out = [];
  for (const face of faces) {
    const hits = [];
    for (let k = 0; k < 4; k++) {
      const a = vertices[face[k]];
      const b = vertices[face[(k + 1) % 4]];
      const last = a.length - 1;
      if (a[last] < h !== b[last] < h) {
        const t = (h - a[last]) / (b[last] - a[last]);
        hits.push(a.slice(0, last).map((v, i) => v + (b[i] - v) * t));
      }
    }
    if (hits.length === 2) out.push(hits);
  }
  return out;
}
