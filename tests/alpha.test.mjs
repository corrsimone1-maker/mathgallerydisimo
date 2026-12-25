import test from 'node:test';
import assert from 'node:assert/strict';
import { step, escaper, energy } from '../src/celestial/nbody.js';
import { REAL_RATIO, INNER_PERIOD, outerPeriod, threshold, alphaSystem, stepFor } from '../src/celestial/alpha.js';

test('periodi e soglia di Mardling–Aarseth di α Centauri', () => {
  assert.ok(Math.abs(INNER_PERIOD - 80) < 0.5);
  assert.ok(Math.abs(outerPeriod(REAL_RATIO) / 550000 - 1) < 0.03);
  assert.ok(Math.abs(threshold() - 7.74) < 0.05);
});

const evolve = (ratio, orbits) => {
  const s = alphaSystem(ratio);
  const h = stepFor(s);
  const E = energy(s);
  let gone = -1;
  for (let n = 0; s.t < orbits * outerPeriod(ratio) && gone < 0; n++) {
    step(s, h);
    if (n % 200 === 0) gone = escaper(s);
  }
  return { gone, drift: Math.abs((energy(s) - E) / E) };
};

test('a 4 Proxima viene espulsa, a 9 resta; l’energia si conserva', () => {
  assert.equal(evolve(4, 50).gone, 2);
  const far = evolve(9, 50);
  assert.equal(far.gone, -1);
  assert.ok(far.drift < 1e-6);
});

test('il sistema vero resta legato per un giro di Proxima', () => {
  assert.equal(evolve(REAL_RATIO, 1).gone, -1);
});
