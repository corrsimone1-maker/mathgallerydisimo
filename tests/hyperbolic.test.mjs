import test from 'node:test';
import assert from 'node:assert/strict';
import { IDENTITY, apply, compose, translation, distance, geodesic, angle, tiling, fold, recentre } from '../src/nature/hyperbolic.js';

const close = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('le traslazioni conservano le distanze', () => {
  const t = translation([0.3, -0.5]);
  const [p, q] = [[0.1, 0.2], [-0.6, 0.4]];
  close(distance(apply(t, p), apply(t, q)), distance(p, q));
});

test('composizione con riflessioni', () => {
  const g = { ...translation([0.2, 0.1]), flip: true };
  const h = { ...translation([-0.4, 0.3]), flip: true };
  const z = [0.15, -0.25];
  const [u, v] = [apply(compose(g, h), z), apply(g, apply(h, z))];
  close(u[0], v[0]);
  close(u[1], v[1]);
});

test('nei triangoli la somma degli angoli è minore di π', () => {
  const [a, b, c] = [[0.7, 0], [-0.35, 0.6], [-0.35, -0.6]];
  const sum = angle(a, b, c) + angle(b, c, a) + angle(c, a, b);
  assert.ok(sum > 0 && sum < Math.PI - 0.5);
  assert.equal(geodesic(a, b, 10).length, 11);
});

test('nella {p,q} il triangolo fondamentale ha angoli π/p, π/q, π/2', () => {
  for (const [p, q] of [[7, 3], [5, 4], [4, 6], [3, 7]]) {
    const t = tiling(p, q);
    close(t.d * t.d - t.r * t.r, 1);
    /* il vertice: incontro fra la retta a π/p e il cerchio */
    const c = t.d * Math.cos(Math.PI / p);
    const s = c - Math.sqrt(c * c - 1);
    const corner = [s * Math.cos(Math.PI / p), s * Math.sin(Math.PI / p)];
    const middle = [t.d - t.r, 0];
    close(angle(corner, [0, 0], middle), Math.PI / q, 1e-6);
    close(angle(middle, [0, 0], corner), Math.PI / 2, 1e-6);
  }
  assert.throws(() => tiling(4, 4));
});

test('la piegatura porta nel triangolo fondamentale', () => {
  const t = tiling(7, 3);
  for (const [x, y] of [[0.9, 0.1], [-0.5, -0.7], [0.01, 0.97]]) {
    const f = fold(t, x, y);
    const a = Math.atan2(f.y, f.x);
    assert.ok(a >= -1e-9 && a <= Math.PI / 7 + 1e-9);
    assert.ok(Math.hypot(f.x - t.d, f.y) >= t.r - 1e-9);
  }
});

test('ricentrando, il disegno non cambia e la vista resta vicina', () => {
  const t = tiling(5, 4);
  let far = IDENTITY;
  for (let i = 0; i < 6; i++) far = compose(far, translation([0.5, 0.2]));
  const near = recentre(t, far);
  assert.ok(Math.hypot(...apply(near, [0, 0])) < 0.75);
  for (const z of [[0, 0], [0.3, 0.4], [-0.5, 0.1]]) {
    const u = fold(t, ...apply(far, z), 200);
    const v = fold(t, ...apply(near, z), 200);
    close(u.x, v.x, 1e-6);
    close(u.y, v.y, 1e-6);
    assert.equal((u.count + (far.flip ? 1 : 0)) % 2, (v.count + (near.flip ? 1 : 0)) % 2);
  }
});
