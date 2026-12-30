import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aberth, spread, Cloud, depth, dragon } from '../src/ideas/littlewood.js';

const value = (a, x, y) => {
  let [r, i] = [0, 0];
  for (let k = a.length - 1; k >= 0; k--) [r, i] = [r * x - i * y + a[k], r * y + i * x];
  return Math.hypot(r, i);
};

test('Aberth trova le radici dei polinomi ±1', () => {
  for (const a of [[1, 1, 1], [-1, 1, 1, -1, 1, 1], [1, -1, -1, 1, -1, -1, 1, 1, 1]]) {
    const [re, im] = [new Float64Array(a.length - 1), new Float64Array(a.length - 1)];
    spread(re, im);
    assert.ok(aberth(a, re, im, 80, 1e-10));
    re.forEach((x, i) => assert.ok(value(a, x, im[i]) < 1e-7));
  }
});

test('la nuvola di grado 8 contiene le radici di tutti i polinomi, nell’anello 1/2 < |z| < 2', () => {
  const n = 8;
  const cloud = new Cloud(n);
  while (!cloud.complete) cloud.work(50);
  assert.equal(cloud.length, n * 2 ** (n - 1));
  const at = [];
  for (let i = 0; i < cloud.length; i++) {
    const [x, y] = [cloud.points[2 * i], cloud.points[2 * i + 1]];
    const m = Math.hypot(x, y);
    assert.ok(m > 0.5 && m < 2);
    at.push([x, y]);
  }
  /* le radici di un polinomio scelto a parte, ripiegate nel primo quadrante, ci sono */
  const a = [-1, 1, -1, -1, 1, 1, -1, -1, 1];
  const [re, im] = [new Float64Array(n), new Float64Array(n)];
  spread(re, im);
  aberth(a, re, im, 80, 1e-10);
  re.forEach((x, i) => assert.ok(at.some(([u, v]) => Math.hypot(u - Math.abs(x), v - Math.abs(im[i])) < 1e-3)));
});

test('la profondità è massima sugli zeri veri e nulla vicino all’origine', () => {
  assert.equal(depth(0.3, 0.1), 0);
  /* 1 − x − x² si annulla in (√5 − 1)/2, e anche la serie che ripete i suoi segni per x³ */
  assert.equal(depth((Math.sqrt(5) - 1) / 2, 0, 24, 5000), 24);
  assert.ok(depth(0.52, 0.3, 24, 5000) < 24);
  assert.equal(depth(1.618033988749895, 0, 24, 5000), 24);
});

test('il drago è simmetrico e sta entro 1/(1 − |q|)', () => {
  const d = dragon(0.4, 0.5, 10);
  assert.equal(d.length, 2 * 1024);
  const bound = 1 / (1 - Math.hypot(0.4, 0.5));
  let [sx, sy] = [0, 0];
  for (let i = 0; i < d.length; i += 2) {
    assert.ok(Math.hypot(d[i], d[i + 1]) <= bound + 1e-5);
    sx += d[i];
    sy += d[i + 1];
  }
  assert.ok(Math.abs(sx) < 1e-2 && Math.abs(sy) < 1e-2);
});
