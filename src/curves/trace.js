/** Traccia F(x, y) = 0 in un rettangolo con i «marching squares»: restituisce segmenti [x1, y1, x2, y2]. */
export function traceImplicit(F, [x0, y0, x1, y1], nx, ny) {
  const dx = (x1 - x0) / nx;
  const dy = (y1 - y0) / ny;
  const out = [];
  let below = Array.from({ length: nx + 1 }, (_, i) => F(x0 + i * dx, y0));
  for (let j = 0; j < ny; j++) {
    const y = y0 + j * dy;
    const above = Array.from({ length: nx + 1 }, (_, i) => F(x0 + i * dx, y + dy));
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * dx;
      const [a, b, c, d] = [below[i], below[i + 1], above[i + 1], above[i]]; // antiorario dall'angolo in basso a sinistra
      const hits = [];
      if (a > 0 !== b > 0) hits.push([x + (dx * a) / (a - b), y]);
      if (b > 0 !== c > 0) hits.push([x + dx, y + (dy * b) / (b - c)]);
      if (c > 0 !== d > 0) hits.push([x + (dx * d) / (d - c), y + dy]);
      if (d > 0 !== a > 0) hits.push([x, y + (dy * a) / (a - d)]);
      if (hits.length === 2) out.push([...hits[0], ...hits[1]]);
      else if (hits.length === 4) {
        // cella a sella: il segno al centro decide quali lati unire
        const centre = F(x + dx / 2, y + dy / 2);
        const [p, q, r, s] = hits;
        if (centre > 0 === a > 0) out.push([...p, ...q], [...r, ...s]);
        else out.push([...s, ...p], [...q, ...r]);
      }
    }
    below = above;
  }
  return out;
}
