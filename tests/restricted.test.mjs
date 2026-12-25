import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTH, omega, jacobi, advance, lagrangePoints } from '../src/celestial/restricted.js';

test('soglia di Routh', () => assert.ok(Math.abs(ROUTH - 0.0385209) < 1e-6));

test('i punti di Lagrange annullano il gradiente di Ω', () => {
  for (const mu of [0.000954, 0.01215, 0.05, 0.3]) {
    for (const [x, y] of lagrangePoints(mu)) {
      const d = 1e-6;
      assert.ok(Math.abs((omega(mu, x + d, y) - omega(mu, x - d, y)) / (2 * d)) < 1e-6);
      assert.ok(Math.abs((omega(mu, x, y + d) - omega(mu, x, y - d)) / (2 * d)) < 1e-6);
    }
  }
});

test('Terra–Luna: L1, L2, L3 nelle posizioni note', () => {
  const [l1, l2, l3] = lagrangePoints(0.01215);
  assert.ok(Math.abs(l1[0] - 0.8369) < 2e-4);
  assert.ok(Math.abs(l2[0] - 1.1557) < 2e-4);
  assert.ok(Math.abs(l3[0] + 1.0051) < 2e-4);
});

const excursion = (mu, T) => {
  const [x, y] = lagrangePoints(mu)[3];
  const state = [x + 0.001, y, 0, 0];
  const C = jacobi(mu, state);
  let max = 0;
  for (let t = 0; t < T; t += advance(mu, state)) max = Math.max(max, Math.hypot(state[0] - x, state[1] - y));
  return { max, drift: Math.abs(jacobi(mu, state) - C) };
};

test('presso L4 si resta sotto la soglia di Routh e si scappa sopra; C si conserva', () => {
  const stable = excursion(0.02, 200);
  const unstable = excursion(0.05, 200);
  assert.ok(stable.max < 0.03, `stabile: ${stable.max}`);
  assert.ok(unstable.max > 0.2, `instabile: ${unstable.max}`);
  assert.ok(stable.drift < 1e-6);
});
