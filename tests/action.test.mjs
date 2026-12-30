import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTESTANTS, START, HOOP, TIME, MASS, N, sample, action, excess, relax, pull, natural } from '../src/ideas/action.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('tutte le traiettorie partono dalla mano e arrivano al canestro', () => {
  for (const { id, curve } of CONTESTANTS) {
    for (const [s, point] of [[0, START], [1, HOOP]]) curve(s).forEach((v, i) => assert.ok(Math.abs(v - point[i]) < 1e-9, `${id} ${s}`));
  }
});

test('la parabola ha l’azione minima, e il di più è l’energia cinetica della deviazione', () => {
  const dt = TIME / N;
  const best = sample(natural);
  for (const { id, curve } of CONTESTANTS.slice(1)) {
    const path = sample(curve);
    let extra = 0;
    for (let i = 0; i < N; i++) {
      const d = [0, 1].map((j) => path[i + 1][j] - best[i + 1][j] - (path[i][j] - best[i][j]));
      extra += (MASS * (d[0] ** 2 + d[1] ** 2)) / (2 * dt);
    }
    close(excess(path), extra, 1e-8);
    assert.ok(excess(path) > 1, `${id}: ${excess(path)}`);
  }
  close(excess(best), 0);
});

test('lasciando fare alla natura il punteggio scende sempre e si arriva alla parabola', () => {
  const path = sample(CONTESTANTS[3].curve);
  let before = action(path).total;
  for (let k = 0; k < 400; k++) {
    relax(path, 100);
    const now = action(path).total;
    assert.ok(now <= before + 1e-9);
    before = now;
  }
  sample(natural).forEach((p, i) => p.forEach((v, j) => close(path[i][j], v, 1e-6)));
});

test('trascinando un punto lo si porta dove si vuole e gli estremi non si muovono', () => {
  const path = pull(sample(natural), 40, [2, 5]);
  close(path[40][0], 2);
  close(path[40][1], 5);
  close(path[0][1], START[1]);
  close(path[N][0], HOOP[0]);
});
