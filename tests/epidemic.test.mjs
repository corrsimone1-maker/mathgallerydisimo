import test from 'node:test';
import assert from 'node:assert/strict';
import { town, advance, counts, HEALTHY, SICK } from '../src/nature/epidemic.js';
import { random } from '../src/nature/sphere.js';

const run = (options, seed) => {
  const next = random(seed);
  const t = town(options, () => (next() + 1) / 2);
  for (let i = 0; i < 4000 && counts(t)[SICK]; i++) advance(t, 0.033);
  const [healthy, , , immune] = counts(t);
  return 1 - (healthy + immune) / t.people.length;
};

test('senza difese si ammalano quasi tutti, con molti vaccinati quasi nessuno', () => {
  assert.ok(run({}, 4) > 0.7);
  assert.ok(run({ vaccinated: 0.85 }, 4) < 0.05);
});

test('i sani non nascono dal nulla', () => {
  const t = town({ count: 50 });
  const before = counts(t)[HEALTHY];
  advance(t, 0.033);
  assert.ok(counts(t)[HEALTHY] <= before);
});
