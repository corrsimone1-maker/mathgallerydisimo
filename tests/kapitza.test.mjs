// node --test tests/kapitza.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { step, release, slowAngle, effective, mathieuTrace, linearlyStable, timeStep } from '../src/dynamics/kapitza.js';

/* massimo scostamento dell'angolo lento dalla posizione di partenza */
function excursion(eps, Omega, start, centre, time = 100) {
  let s = release(start, eps);
  let max = 0;
  while (s.t < time) {
    s = step(s, eps, Omega);
    max = Math.max(max, Math.abs(slowAngle(s, eps, Omega) - centre));
  }
  return max;
}

test('Mathieu con q = 0: la traccia è 2 cos(√a π)', () => {
  for (const a of [0.3, 1.7, 5]) assert.ok(Math.abs(mathieuTrace(a, 0) - 2 * Math.cos(Math.sqrt(a) * Math.PI)) < 1e-6);
});

test('i bordi di stabilità seguono gli sviluppi noti di a0 e b1', () => {
  const q = 0.3;
  const a0 = -(q ** 2) / 2 + (7 * q ** 4) / 128;
  const b1 = 1 - q - q ** 2 / 8 + q ** 3 / 64;
  assert.ok(Math.abs(mathieuTrace(a0, q) - 2) < 1e-4, `${mathieuTrace(a0, q)}`);
  assert.ok(Math.abs(mathieuTrace(b1, q) + 2) < 1e-3, `${mathieuTrace(b1, q)}`);
});

test('b1 si annulla vicino a q = 0,908', () => {
  assert.ok((mathieuTrace(0, 0.9) + 2) * (mathieuTrace(0, 0.915) + 2) < 0);
});

test('per ω grande la soglia lineare in alto è aω = √(2gℓ)', () => {
  const Omega = 40;
  assert.ok(linearlyStable((Math.SQRT2 * 1.03) / Omega, Omega, true));
  assert.ok(!linearlyStable((Math.SQRT2 * 0.97) / Omega, Omega, true));
});

test('i quattro casi proposti si comportano come dichiarato', () => {
  assert.ok(linearlyStable(0.1, 20, true));
  assert.ok(excursion(0.1, 20, 0.35, 0) < 0.45, 'resta in piedi');
  assert.ok(!linearlyStable(0.1, 10, true));
  assert.ok(excursion(0.1, 10, 0.35, 0) > 1.5, 'troppo lento: cade');
  assert.ok(!linearlyStable(0.1, 2, false));
  assert.ok(excursion(0.1, 2, Math.PI - 0.15, Math.PI) > 0.6, 'la risonanza fa crescere');
  assert.ok(!linearlyStable(0.55, 20, true), 'troppo ampio: la media non basta');
  assert.ok(excursion(0.55, 20, 0.1, 0) > 0.6);
});

test('il potenziale efficace ha un minimo in alto solo oltre la soglia', () => {
  const second = (eps, Omega) => (effective(1e-3, eps, Omega) - effective(0, eps, Omega)) > 0;
  assert.ok(second(0.1, 20));
  assert.ok(!second(0.1, 10));
});

test('il passo risolve sempre il periodo della forzante', () => {
  for (const Omega of [1.5, 10, 40]) assert.ok((2 * Math.PI) / Omega / timeStep(Omega) >= 59.9);
});
