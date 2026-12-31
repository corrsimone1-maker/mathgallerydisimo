import test from 'node:test';
import assert from 'node:assert/strict';
import { wind, rotation, oneTuft, calm, weather, twins, tangent, basis } from '../src/nature/sphere.js';

const sum = (list) => list.reduce((s, z) => s + z.index, 0);

test('il vento è tangente alla sfera', () => {
  const x = [2 / 3, -1 / 3, 2 / 3];
  const v = wind(5)(x);
  assert.ok(Math.abs(v[0] * x[0] + v[1] * x[1] + v[2] * x[2]) < 1e-12);
});

test('la base tangente è orientata verso l’esterno', () => {
  const x = [0, 0.6, 0.8];
  const [a, b] = basis(x);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  assert.ok(n.every((v, i) => Math.abs(v - x[i]) < 1e-12));
});

test('per ogni vento la somma degli indici è 2 (Poincaré–Hopf)', () => {
  for (let seed = 1; seed <= 25; seed++) assert.equal(sum(calm(wind(seed))), 2, `seed ${seed}`);
  assert.equal(sum(calm(rotation)), 2);
});

test('il ciuffo unico si annulla solo al polo sud', () => {
  assert.ok(Math.hypot(...oneTuft([0, 0, -1])) < 1e-12);
  assert.ok(Math.hypot(...oneTuft([0, 0, 1])) > 1);
  for (const p of [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0.6, 0, -0.8]]) assert.ok(Math.hypot(...tangent(oneTuft(p), p)) > 0.1);
});

test('esistono sempre due punti opposti con gli stessi valori (Borsuk–Ulam)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const w = weather(seed);
    const pairs = twins(w);
    assert.ok(pairs.length >= 1 && pairs.length % 2 === 1, `seed ${seed}: ${pairs.length}`);
    for (const x of pairs) {
      const y = x.map((v) => -v);
      assert.ok(Math.abs(w.temperature(x) - w.temperature(y)) < 1e-6 && Math.abs(w.pressure(x) - w.pressure(y)) < 1e-6);
    }
  }
});
