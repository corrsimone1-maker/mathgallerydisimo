import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, energy, sheet, advanceSheet } from '../src/nature/vortices.js';

const run = (v, steps, h = 0.01) => {
  for (let i = 0; i < steps; i++) v = advance(v, [], h);
  return v;
};

test('due vortici uguali girano restando alla stessa distanza', () => {
  const out = run([[-0.4, 0, 1], [0.4, 0, 1]], 2000);
  assert.ok(Math.abs(Math.hypot(out[0][0] - out[1][0], out[0][1] - out[1][1]) - 0.8) < 1e-6);
});

test('due opposti avanzano insieme', () => {
  const out = run([[0, 0.3, -1], [0, -0.3, 1]], 500);
  assert.ok(Math.abs(out[0][0] - out[1][0]) < 1e-9);
  assert.ok(Math.abs(out[0][0]) > 0.5);
});

test('l’hamiltoniana si conserva con quattro vortici', () => {
  const start = [[-0.5, 0.1, 1], [0.4, 0.3, -0.7], [0.1, -0.5, 1], [0.6, -0.2, 0.5]];
  assert.ok(Math.abs(energy(run(start, 1000, 0.005)) - energy(start)) < 1e-5);
});

test('lo strato di vortici si arrotola e conserva il baricentro', () => {
  let p = sheet(120);
  const mean = (q, i) => q.reduce((s, v) => s + v[i], 0) / q.length;
  const before = [mean(p, 0), mean(p, 1)];
  for (let i = 0; i < 80; i++) p = advanceSheet(p, 0.05);
  assert.ok(Math.max(...p.map((q) => Math.abs(q[1]))) > 0.08);
  assert.ok(Math.abs(mean(p, 0) - before[0]) < 1e-9 && Math.abs(mean(p, 1) - before[1]) < 1e-9);
});
