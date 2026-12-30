import test from 'node:test';
import assert from 'node:assert/strict';
import { ZEROS, steps, wave, approx, pairAt, shift } from '../src/ideas/riemann.js';

const psi = (x, list) => list.reduce((sum, [n, h]) => (n <= x ? sum + h : sum), 0);

test('gli zeri sono 200, crescenti, e tanti quanti ne prevede Riemann–von Mangoldt', () => {
  assert.equal(ZEROS.length, 200);
  assert.ok(Math.abs(ZEROS[0] - 14.134725142) < 1e-8);
  for (let i = 1; i < ZEROS.length; i++) assert.ok(ZEROS[i] > ZEROS[i - 1]);
  for (const T of [50, 100, 200, 300]) {
    const expected = (T / (2 * Math.PI)) * Math.log(T / (2 * Math.PI * Math.E)) + 7 / 8;
    assert.ok(Math.abs(ZEROS.filter((g) => g <= T).length - expected) < 1.5, `T = ${T}`);
  }
});

test('la scala sale ai primi e alle loro potenze', () => {
  assert.deepEqual(steps(10).map(([n, , prime]) => [n, prime]), [[2, true], [3, true], [4, false], [5, true], [7, true], [8, false], [9, false]]);
  /* ψ(10) = ln mcm(1, …, 10) = ln 2520 */
  assert.ok(Math.abs(psi(10, steps(10)) - Math.log(2520)) < 1e-12);
});

test('con 200 zeri la formula esplicita ricostruisce la scala lontano dai salti', () => {
  const list = steps(60);
  for (const x of [6, 10, 14.5, 21, 27.5, 34.5, 45, 57]) {
    assert.ok(Math.abs(approx(x, 200) - psi(x, list)) < 0.5, `x = ${x}: ${approx(x, 200)} contro ${psi(x, list)}`);
  }
});

test('più zeri, meno errore', () => {
  const list = steps(60);
  const error = (n) => Array.from({ length: 400 }, (_, i) => 3 + i * 0.14).reduce((sum, x) => sum + Math.abs(approx(x, n) - psi(x, list)), 0) / 400;
  const [e0, e10, e200] = [error(0), error(10), error(200)];
  assert.ok(e0 > e10 && e10 > e200, `${e0} ${e10} ${e200}`);
});

test('l’onda di uno zero sulla retta ha ampiezza 2√x/|ρ|', () => {
  const g = ZEROS[0];
  for (const x of [5, 40, 1000]) assert.ok(Math.abs(wave(x, g)) <= (2 * Math.sqrt(x)) / Math.hypot(0.5, g) + 1e-12);
});

test('l’esperimento parte dagli zeri veri, li fa scontrare e li fa uscire a specchio', () => {
  assert.deepEqual(pairAt(0), [[0.5, ZEROS[0]], [0.5, ZEROS[1]]]);
  assert.ok(Math.abs(shift(100, 0)) < 1e-12);
  assert.ok(Math.abs(pairAt(0.5)[0][1] - pairAt(0.5)[1][1]) < 1e-12);
  const [a, b] = pairAt(1);
  assert.ok(Math.abs(a[0] + b[0] - 1) < 1e-12 && a[0] > 0.89 && a[1] === b[1]);
  /* continuo nel momento dello scontro */
  assert.ok(Math.abs(shift(100, 0.5) - shift(100, 0.5 + 1e-9)) < 1e-6);
  /* oscilla: si confrontano i massimi su un periodo, non due punti a caso */
  const peak = (x) => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(shift(x * Math.exp(i * 0.004), 1)) / Math.sqrt(x)));
  assert.ok(peak(1e6) > 10 * peak(100), `${peak(100)} ${peak(1e6)}`);
});
