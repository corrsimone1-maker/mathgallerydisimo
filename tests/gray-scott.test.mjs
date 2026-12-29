import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createField, seed, step } from '../src/patterns/gray-scott.js';

test('lo stato u = 1, v = 0 è un equilibrio', () => {
  const f = createField(16, 12);
  step(f, 0.04, 0.06, 50);
  assert.ok(f.u.every((x) => Math.abs(x - 1) < 1e-6) && f.v.every((x) => x === 0));
});

test('da un seme il disegno cresce e le concentrazioni restano limitate', () => {
  const f = createField(64, 64);
  seed(f, 32, 32, 4);
  const mass = () => f.v.reduce((s, x) => s + x, 0);
  const before = mass();
  step(f, 0.0545, 0.062, 4000);
  assert.ok(mass() > 3 * before, `${mass()} contro ${before}`);
  assert.ok(f.u.every((x) => x >= -0.01 && x <= 1.01) && f.v.every((x) => x >= 0 && x <= 1));
});

test('il seme attraversa il bordo del toro', () => {
  const f = createField(20, 20);
  seed(f, 0, 0, 2);
  assert.ok(f.v[19 * 20 + 19] > 0);
});
