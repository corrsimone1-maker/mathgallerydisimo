// node --test tests/brownian.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBath, advance, energy, theory, expectedMSD, createMSD } from '../src/statmech/brownian.js';

test('urti elastici: energia e quantità di moto si conservano', () => {
  const bath = createBath();
  const E = energy(bath);
  advance(bath, 2000);
  assert.ok(Math.abs(energy(bath) / E - 1) < 1e-10);
  const P = bath.vx.reduce((a, b) => a + b, 0) + bath.M * bath.big.vx;
  assert.ok(Math.abs(P) < 1e-8);
});

test('lo scarto quadratico medio segue la teoria entro il 20%', () => {
  const ratios = [1, 2, 3, 4].map((seed) => {
    const bath = createBath({ seed: seed * 7919 });
    const msd = createMSD(20, 2);
    for (let i = 0; i < 5000; i++) {
      advance(bath, 8);
      msd.add(bath.big.x, bath.big.y);
    }
    return msd.value(20) / expectedMSD(40, theory(bath));
  });
  const mean = ratios.reduce((a, b) => a + b) / ratios.length;
  assert.ok(Math.abs(mean - 1) < 0.2, `${ratios}`);
});
