import test from 'node:test';
import assert from 'node:assert/strict';
import { next, period, attractor, THRESHOLDS } from '../src/nature/logistic.js';

test('periodi nelle finestre note', () => {
  for (const [r, p] of [[2.8, 1], [3.2, 2], [3.5, 4], [3.555, 8], [3.832, 3]]) assert.equal(period(r), p);
  assert.equal(period(3.9), 0);
});

test('le soglie separano i periodi', () => {
  assert.equal(period(THRESHOLDS.two - 0.02), 1);
  assert.equal(period(THRESHOLDS.two + 0.02), 2);
  assert.equal(period(THRESHOLDS.four + 0.01), 4);
  assert.equal(period(THRESHOLDS.three + 0.002), 3);
});

test('il coniugio con z² + c', () => {
  const r = 3.7;
  const x = 0.31;
  const z = (v) => r * (0.5 - v);
  assert.ok(Math.abs(z(next(r, x)) - (z(x) ** 2 + (r / 2) * (1 - r / 2))) < 1e-12);
});

test('l’attrattore resta in [0, 1]', () => assert.ok(attractor(4, 500).every((x) => x >= 0 && x <= 1)));
