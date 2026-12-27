// node --test tests/kdv.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { soliton, twoSoliton, shifts, freeCentre, zabuskyKruskal, BREAKING } from '../src/statmech/kdv.js';

test('la soluzione a due solitoni risolve KdV', () => {
  const u = (x, t) => twoSoliton(1.8, 1, x, t);
  const h = 2e-3;
  for (let x = -6; x <= 6; x += 0.7) {
    for (let t = -1.5; t <= 1.5; t += 0.3) {
      const ut = (u(x, t + h) - u(x, t - h)) / (2 * h);
      const ux = (u(x + h, t) - u(x - h, t)) / (2 * h);
      const uxxx = (u(x + 2 * h, t) - 2 * u(x + h, t) + 2 * u(x - h, t) - u(x - 2 * h, t)) / (2 * h ** 3);
      assert.ok(Math.abs(ut + 6 * u(x, t) * ux + uxxx) < 5e-4);
    }
  }
});

test('lontano dall’urto restano due solitoni liberi, sfasati come dichiarato', () => {
  const [k1, k2] = [1.9, 1];
  const [forward, back] = shifts(k1, k2);
  assert.ok(forward > 0 && back < 0);
  for (const [k, shift] of [[k1, forward], [k2, back]]) {
    for (const [t, extra] of [[-30, 0], [30, shift]]) {
      const x = freeCentre(k, k1, k2, t) + extra;
      assert.ok(Math.abs(twoSoliton(k1, k2, x, t) - soliton(k, x, t, x - k * k * t)) < 1e-6);
    }
  }
});

test('criterio di Lax: un massimo al centro se c₁/c₂ > 3, due se è piccolo', () => {
  const maxima = (k1, k2) => {
    let count = 0;
    for (let x = -10; x <= 10; x += 0.01) {
      const [a, b, c] = [x - 0.01, x, x + 0.01].map((y) => twoSoliton(k1, k2, y, 0));
      if (b > a && b >= c) count++;
    }
    return count;
  };
  assert.equal(maxima(Math.sqrt(3.4), 1), 1);
  assert.equal(maxima(Math.sqrt(2.4), 1), 2);
});

test('Zabusky–Kruskal conserva massa e momento', () => {
  const system = zabuskyKruskal();
  while (system.t < 3.6 * BREAKING) system.step();
  const u = system.values();
  const mass = u.reduce((a, b) => a + b, 0) / u.length;
  const momentum = u.reduce((a, b) => a + b * b, 0) / u.length;
  assert.ok(Math.abs(mass) < 1e-12);
  assert.ok(Math.abs(momentum - 0.5) < 1e-4);
  assert.ok(Math.max(...u) > 1.8, 'si è formato il treno di solitoni');
});
