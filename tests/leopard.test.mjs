import test from 'node:test';
import assert from 'node:assert/strict';
import { band, solveCyclic, createPelt } from '../src/nature/leopard.js';

test('il sistema ciclico è risolto esattamente', () => {
  const r = [1, -2, 3, 0.5, 4, -1];
  const x = new Float64Array(6);
  solveCyclic(r, 2.7, x);
  r.forEach((v, i) => assert.ok(Math.abs((1 + 5.4) * x[i] - 2.7 * (x[(i + 5) % 6] + x[(i + 1) % 6]) - v) < 1e-10));
});

test('la coda sottile è oltre la banda instabile per ogni γ del cursore', () => {
  for (const gamma of [0.5, 0.7, 0.9]) assert.ok((2 * Math.PI) / 8 > band(gamma)[1]);
});

const spread = (row) => Math.max(...row) - Math.min(...row);
const grown = (circumference) => {
  const pelt = createPelt({ N: 24, L: 40, circumference: () => circumference, gamma: 0.7, seed: 3 });
  pelt.step(9000);
  return Array.from({ length: 40 }, (_, y) => Array.from(pelt.u.subarray(y * 24, (y + 1) * 24)));
};

test('coda sottile: anelli; pelle larga: macchie', () => {
  const thin = grown(8);
  assert.ok(thin.every((row) => spread(row) < 0.05));
  assert.ok(spread(thin.map((row) => row[0])) > 0.5);
  assert.ok(grown(40).some((row) => spread(row) > 0.5));
});
