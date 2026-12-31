import test from 'node:test';
import assert from 'node:assert/strict';
import { displacement, universe, deposit, line } from '../src/universe/web.js';

test('lo spostamento ha media nulla e la divergenza voluta', () => {
  const n = 128;
  const [px, py] = displacement(3, n, 1.5);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(Math.abs(mean(px)) < 1e-6 && Math.abs(mean(py)) < 1e-6);
  let sum = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const div = ((px[j * n + ((i + 1) % n)] - px[j * n + ((i + n - 1) % n)]) * n) / 2 + ((py[((j + 1) % n) * n + i] - py[((j + n - 1) % n) * n + i]) * n) / 2;
      sum += div * div;
    }
  }
  assert.ok(Math.abs(Math.sqrt(sum / (n * n)) - 1.5) < 0.1, `${Math.sqrt(sum / (n * n))}`);
});

test('la materia si conserva e si raggruppa col tempo', () => {
  const u = universe(5, 160, 128);
  const out = new Float32Array(80 * 80);
  const spread = [0, 0.4, 1].map((D) => {
    deposit(u, D, 80, out);
    const total = out.reduce((s, v) => s + v, 0);
    assert.ok(Math.abs(total - out.length) < 1, `${total}`);
    return out.reduce((s, v) => s + (v - 1) ** 2, 0) / out.length;
  });
  assert.ok(spread[0] < 0.1 && spread[1] > 2 * spread[0] && spread[2] > 3 * spread[1], spread.join(' '));
});

test('in una dimensione le pieghe compaiono dopo D = ½', () => {
  for (const seed of [1, 7, 42]) {
    const s = line(seed);
    const folds = (D) => {
      let back = 0;
      for (let i = 0; i < 4000; i++) if ((i + 1) / 4000 + D * s((i + 1) / 4000) < i / 4000 + D * s(i / 4000)) back++;
      return back;
    };
    assert.equal(folds(0.49), 0);
    assert.ok(folds(0.6) > 0);
  }
});
