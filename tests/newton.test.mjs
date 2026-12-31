import test from 'node:test';
import assert from 'node:assert/strict';
import { step, solve, orbit, regular } from '../src/nature/newton.js';

test('il passo coincide con z − p/p′ per z³ − 1', () => {
  const z = [0.7, 0.4];
  const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
  const z2 = mul(z, z);
  const p = mul(z2, z).map((v, i) => v - (i ? 0 : 1));
  const dp = z2.map((v) => 3 * v);
  const n = dp[0] ** 2 + dp[1] ** 2;
  const q = mul(p, [dp[0] / n, -dp[1] / n]);
  const got = step(z, regular(3));
  assert.ok(Math.hypot(got[0] - (z[0] - q[0]), got[1] - (z[1] - q[1])) < 1e-12);
});

test('vicino a una radice si arriva a quella radice in pochi passi', () => {
  for (const n of [3, 4, 5]) {
    regular(n).forEach(([x, y], k) => {
      const out = solve([x * 1.1, y * 1.1], regular(n));
      assert.equal(out.root, k);
      assert.ok(out.steps <= 4);
    });
  }
});

test('dove p′ = 0 il passo non esiste', () => assert.equal(step([0, 0], regular(3)), null));

test('z³ − 2z + 2 resta nel ciclo 0 ↔ 1', () => {
  /* le radici: una reale e due coniugate */
  let r = -1.7693;
  for (let i = 0; i < 20; i++) r -= (r ** 3 - 2 * r + 2) / (3 * r * r - 2);
  const re = -r / 2;
  const im = Math.sqrt(-2 / r - re * re);
  const path = orbit([0, 0], [[r, 0], [re, im], [re, -im]], 6);
  path.forEach(([x, y], i) => assert.ok(Math.hypot(x - (i % 2), y) < 1e-6));
});
