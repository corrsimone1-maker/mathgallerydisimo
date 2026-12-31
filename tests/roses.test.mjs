import test from 'node:test';
import assert from 'node:assert/strict';
import { rose, rosePoint, maurer, planets } from '../src/nature/roses.js';
import { phasor } from '../src/nature/waves.js';

test('numero di petali', () => {
  for (const [n, d, petals] of [[3, 1, 3], [2, 1, 4], [5, 1, 5], [1, 2, 2], [3, 5, 3], [2, 4, 2]]) assert.equal(rose(n, d).petals, petals, `${n}/${d}`);
});

test('dopo un periodo la curva si richiude, a metà no', () => {
  for (const [n, d] of [[3, 1], [2, 1], [3, 5], [4, 3]]) {
    const { period } = rose(n, d);
    const gap = (t) => Math.hypot(...rosePoint(n, d, t + 0.3).map((v, i) => v - rosePoint(n, d, 0.3)[i]));
    assert.ok(gap(period) < 1e-9);
    assert.ok(gap(period / 2) > 1e-3);
  }
});

test('la rosa di Maurer ha 361 punti e si chiude', () => {
  const p = maurer(6, 71);
  assert.equal(p.length, 361);
  assert.ok(Math.hypot(p[360][0] - p[0][0], p[360][1] - p[0][1]) < 1e-9);
});

test('Venere e la Terra in otto anni si ritrovano quasi', () => {
  const a = planets(0);
  const b = planets(8);
  assert.ok(Math.hypot(a.venus[0] - b.venus[0], a.venus[1] - b.venus[1]) < 0.03);
});

test('in mezzo a due sorgenti in opposizione c’è quiete', () => {
  const sources = [{ x: -5, y: 0, phase: 0 }, { x: 5, y: 0, phase: Math.PI }];
  for (const y of [1, 7, 30]) assert.ok(Math.hypot(...phasor(0, y, sources, 4)) < 1e-9);
});
