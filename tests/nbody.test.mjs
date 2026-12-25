import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSystem, figureEight, burrau, step, energy, escaper, EIGHT_PERIOD } from '../src/celestial/nbody.js';

const run = (s, t, h) => {
  while (s.t < t) step(s, h);
  /* riporta all'istante esatto con un passo lineare */
  return Array.from(s.x, (a, i) => a - (s.t - t) * s.v[i]);
};

test('la figura a otto si richiude dopo un periodo e conserva l’energia', () => {
  const s = figureEight();
  const start = [...s.x];
  const E = energy(s);
  const end = run(s, EIGHT_PERIOD, 0.02);
  end.forEach((a, i) => assert.ok(Math.abs(a - start[i]) < 1e-4, `coordinata ${i}`));
  assert.ok(Math.abs(energy(s) - E) < 1e-9);
});

test('nel sistema del baricentro la quantità di moto è nulla', () => {
  const s = figureEight(0.1);
  for (const d of [0, 1]) assert.ok(Math.abs(s.v[d] + s.v[2 + d] + s.v[4 + d]) < 1e-12);
});

test('Burrau: posizioni a t = 30 come con un integratore indipendente (DOP853)', () => {
  const x = run(burrau(), 30, 0.01);
  [0.856, 2.287, -0.878, -0.866, 0.189, -0.679].forEach((a, i) => assert.ok(Math.abs(x[i] - a) < 2e-3, `coordinata ${i}: ${x[i]}`));
});

test('Burrau: alla fine scappa la massa 3', () => {
  const s = burrau();
  let gone = -1;
  while (s.t < 100 && gone < 0) {
    step(s, 0.01);
    gone = escaper(s);
  }
  assert.equal(s.m[gone], 3);
  assert.ok(s.t > 50 && s.t < 80);
});

test('una coppia legata con un terzo corpo lontano e fermo non è una fuga', () => {
  const s = makeSystem([[1, -0.5, 0, 0, -0.7], [1, 0.5, 0, 0, 0.7], [1, 40, 0, 0, 0]]);
  assert.equal(escaper(s), -1);
});
