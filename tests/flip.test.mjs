// node --test tests/flip.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { step, energy, forbidden, flipTime, derivative, anglesAt, DT } from '../src/dynamics/flip.js';

test('le equazioni del moto sono quelle di Eulero–Lagrange', () => {
  /* d/dt ∂L/∂ω = ∂L/∂θ con L = u² + v²/2 + uv cos(a−b) + 2 cos a + cos b */
  for (const y of [[0.3, -1.2, 0.7, -0.4], [2.5, 1.1, -1.5, 2], [-2, 3, 0.2, 0.9]]) {
    const [a, b, u, v] = y;
    const [, , du, dv] = derivative(y);
    const c = Math.cos(a - b);
    const s = Math.sin(a - b);
    const first = 2 * du + dv * c - v * s * (u - v) - (-u * v * s - 2 * Math.sin(a));
    const second = dv + du * c - u * s * (u - v) - (u * v * s - Math.sin(b));
    assert.ok(Math.abs(first) < 1e-12 && Math.abs(second) < 1e-12, `${first} ${second}`);
  }
});

test('Runge–Kutta conserva l’energia al passo usato', () => {
  for (const [a, b] of [[1, 2], [2.5, -1.5], [3, 3]]) {
    let y = [a, b, 0, 0];
    const start = energy(y);
    for (let n = 0; n * DT < 60; n++) y = step(y);
    assert.ok(Math.abs(energy(y) - start) < 1e-3, `deriva ${energy(y) - start}`);
  }
});

test('nella regione vietata nessun braccio si capovolge', () => {
  let checked = 0;
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 24; j++) {
      const [a, b] = anglesAt(i, j, 24);
      if (!forbidden(a, b)) continue;
      checked++;
      let y = [a, b, 0, 0];
      for (let n = 0; n < 1200; n++) {
        y = step(y);
        assert.ok(Math.abs(y[0]) < Math.PI && Math.abs(y[1]) < Math.PI);
      }
    }
  }
  assert.ok(checked > 50);
});

test('il tempo del primo giro è simmetrico per (θ1, θ2) → (−θ1, −θ2)', () => {
  for (const [a, b] of [[2, 2.5], [1.7, -2], [-3, 0.4]]) assert.equal(flipTime(a, b), flipTime(-a, -b));
});
