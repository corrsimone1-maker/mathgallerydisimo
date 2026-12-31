import test from 'node:test';
import assert from 'node:assert/strict';
import { forest, burn, chance } from '../src/nature/fire.js';
import { random } from '../src/nature/sphere.js';

const source = (seed) => {
  const next = random(seed);
  return () => (next() + 1) / 2;
};

test('un bosco pieno brucia tutto, uno vuoto niente', () => {
  assert.ok(burn(forest(10, 10, 1.01)).crossed);
  assert.ok(!burn(forest(10, 10, 0)).crossed);
});

test('un muro senza alberi ferma il fuoco', () => {
  const f = forest(10, 10, 1.01);
  for (let y = 0; y < 10; y++) f.trees[y * 10 + 5] = 0;
  assert.ok(!burn(f).crossed);
});

test('la soglia separa i due comportamenti', () => {
  assert.ok(chance(0.5, 40, 100, source(1)) < 0.1);
  assert.ok(chance(0.68, 40, 100, source(2)) > 0.9);
});
