import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vertexRadius, geodesic, reflect, distance, tiling } from '../src/museum/tiling.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('il raggio dei vertici rispetta cosh R = cot(π/p) cot(π/q)', () => {
  for (const [p, q] of [[7, 3], [5, 4], [4, 5], [3, 7]]) {
    const R = distance([0, 0], [vertexRadius(p, q), 0]);
    close(Math.cosh(R), 1 / (Math.tan(Math.PI / p) * Math.tan(Math.PI / q)), 1e-9);
  }
  assert.throws(() => vertexRadius(6, 3), RangeError);
});

test('la geodetica è ortogonale al bordo del disco', () => {
  const g = geodesic([0.3, 0.1], [-0.2, 0.5]);
  close(g.cx ** 2 + g.cy ** 2 - g.r ** 2, 1, 1e-9);
  close(Math.hypot(0.3 - g.cx, 0.1 - g.cy), g.r, 1e-9);
  close(Math.hypot(-0.2 - g.cx, 0.5 - g.cy), g.r, 1e-9);
});

test('la riflessione è un’isometria involutiva che fissa la geodetica', () => {
  const a = [0.3, 0.1];
  const b = [-0.2, 0.5];
  const u = [0.1, -0.4];
  const v = [-0.5, -0.1];
  close(distance(reflect(u, a, b), reflect(v, a, b)), distance(u, v), 1e-9);
  reflect(reflect(u, a, b), a, b).forEach((x, i) => close(x, u[i], 1e-9));
  reflect(a, a, b).forEach((x, i) => close(x, a[i], 1e-9));
  // diametro: la riflessione è quella euclidea
  reflect([0.2, 0.3], [0, 0], [0.5, 0]).forEach((x, i) => close(x, [0.2, -0.3][i], 1e-9));
});

test('{7,3}: lati tutti uguali e tre ettagoni in ogni vertice interno', () => {
  const { polygons, edges } = tiling(7, 3, 0.9);
  const side = distance(...edges[0]);
  for (const [a, b] of edges) close(distance(a, b), side, 1e-5);
  // vertici raggruppati per vicinanza (l'arrotondamento a cifre fisse li spezzerebbe)
  const around = [];
  for (const { vertices } of polygons) {
    for (const [x, y] of vertices) {
      const found = around.find((v) => Math.hypot(v.x - x, v.y - y) < 1e-5);
      if (found) found.count += 1;
      else around.push({ x, y, count: 1 });
    }
  }
  for (const { x, y, count } of around) {
    assert.ok(count <= 3, `vertice ${x}, ${y} in ${count} poligoni`);
    if (Math.hypot(x, y) < 0.6) assert.equal(count, 3);
  }
  // il primo anello: sette vicini attorno al poligono centrale
  const nearest = Math.min(...polygons.slice(1).map((s) => Math.hypot(...s.center)));
  assert.equal(polygons.filter((s) => Math.abs(Math.hypot(...s.center) - nearest) < 1e-6).length, 7);
});
