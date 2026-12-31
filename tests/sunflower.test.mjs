import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN, seed, gap, spirals, spacing } from '../src/nature/sunflower.js';

test('l’angolo aureo vale circa 137,508°', () => assert.ok(Math.abs(GOLDEN - 137.50776405) < 1e-7));

test('gap è la distanza fra i due semi', () => {
  const [a, b] = [seed(100, GOLDEN), seed(134, GOLDEN)];
  assert.ok(Math.abs(gap(100, 34, GOLDEN) - Math.hypot(a[0] - b[0], a[1] - b[1])) < 1e-9);
});

test('con l’angolo aureo le spirali sono numeri di Fibonacci consecutivi, in versi opposti', () => {
  const fibonacci = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];
  for (const n of [30, 100, 300, 600]) {
    const [a, b] = spirals(n, GOLDEN);
    const [low, high] = [a.d, b.d].sort((x, y) => x - y);
    assert.equal(fibonacci[fibonacci.indexOf(low) + 1], high);
    assert.ok(a.turn * b.turn < 0);
  }
});

test('l’angolo aureo impacchetta meglio dei vicini e delle frazioni', () => {
  for (const other of [90, 120, 137, 138, 144, 100.5]) assert.ok(spacing(GOLDEN) > spacing(other));
});
