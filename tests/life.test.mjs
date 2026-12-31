import test from 'node:test';
import assert from 'node:assert/strict';
import { world, evolve, parse, place, population, PATTERNS } from '../src/nature/life.js';

const alive = (w) => [...w.cells].flatMap((c, i) => (c ? [[i % w.width, Math.floor(i / w.width)]] : []));

test('l’aliante si sposta di una casella in diagonale ogni quattro generazioni', () => {
  const w = place(world(20, 20), parse(PATTERNS.Aliante), 3, 3);
  const before = alive(w);
  for (let i = 0; i < 4; i++) evolve(w);
  assert.deepEqual(alive(w), before.map(([x, y]) => [x + 1, y + 1]));
});

test('il cannone lancia un aliante ogni 30 generazioni', () => {
  const w = place(world(80, 80), parse(PATTERNS['Cannone di alianti']), 2, 2);
  const start = population(w);
  assert.equal(start, 36);
  for (let k = 1; k <= 4; k++) {
    for (let i = 0; i < 30; i++) evolve(w);
    assert.equal(population(w), start + 5 * k);
  }
});

test('il pulsar ha periodo tre', () => {
  const w = place(world(24, 24), parse(PATTERNS.Pulsar), 5, 5);
  const before = alive(w);
  for (let i = 0; i < 3; i++) evolve(w);
  assert.deepEqual(alive(w), before);
});
