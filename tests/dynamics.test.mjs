import test from 'node:test';
import assert from 'node:assert/strict';
import { TAU, GREENE_K, GOLDEN, GOLDEN_CONVERGENTS, step, classify, asResonance, periodicOrbit } from '../src/dynamics/standard-map.js';
import { period, powerMod, transport, realPower } from '../src/dynamics/cat-map.js';

test('la mappa conserva l’area (det DF = 1, verifica alle differenze finite)', () => {
  const h = 1e-6;
  for (const [q, p] of [[1, 1], [2.5, 0.7], [4, 2]]) {
    const at = (a, b) => step([a, b], 0.9);
    const dq = at(q + h, p).map((v, i) => (v - at(q - h, p)[i]) / (2 * h));
    const dp = at(q, p + h).map((v, i) => (v - at(q, p - h)[i]) / (2 * h));
    assert.ok(Math.abs(dq[0] * dp[1] - dp[0] * dq[1] - 1) < 1e-5);
  }
});

test('punto fisso ellittico (π, 0): residuo K/4', () => {
  assert.ok(Math.abs(periodicOrbit(0, 1, 1.3).residue - 1.3 / 4) < 1e-12);
});

test('le orbite periodiche si chiudono', () => {
  for (const [m, n] of GOLDEN_CONVERGENTS) {
    const orbit = periodicOrbit(m, n, 0.9);
    assert.ok(orbit, `${m}/${n}`);
    assert.ok(Math.abs(orbit.closure) < 1e-6, `${m}/${n}: ${orbit.closure}`);
  }
});

test('criterio di Greene: alla soglia i residui tendono a ≈ 0,250', () => {
  for (const [m, n] of [[34, 55], [55, 89], [89, 144]]) {
    const { residue } = periodicOrbit(m, n, GREENE_K);
    assert.ok(Math.abs(residue - 0.25) < 0.004, `${m}/${n}: R = ${residue}`);
  }
});

test('sotto la soglia i residui decrescono, sopra crescono', () => {
  const R = (K) => GOLDEN_CONVERGENTS.slice(2).map(([m, n]) => periodicOrbit(m, n, K).residue);
  const below = R(0.9);
  const above = R(1.04);
  below.slice(1).forEach((r, i) => assert.ok(r < below[i] && r > 0));
  above.slice(1).forEach((r, i) => assert.ok(r > above[i]));
});

test('numero di rotazione e riconoscimento del caos', () => {
  const free = classify(1, TAU * 0.3, 0);
  assert.equal(free.chaotic, false);
  assert.ok(Math.abs(free.rotation - 0.3) < 1e-9);
  const golden = periodicOrbit(89, 144, 0.5);
  const near = classify(Math.PI, golden.p0, 0.5);
  assert.equal(near.chaotic, false);
  assert.ok(Math.abs(near.rotation - GOLDEN) < 1e-4);
  assert.equal(classify(0.1, 0.1, 5).chaotic, true);
  assert.deepEqual(asResonance(1 / 3), [1, 3]);
  assert.equal(asResonance(GOLDEN), null);
});

test('gatto di Arnold: periodi sul reticolo', () => {
  for (const [N, T] of [[2, 3], [101, 25], [124, 15], [150, 300], [250, 750]]) assert.equal(period(N), T, `N=${N}`);
  for (let N = 2; N <= 400; N++) {
    const T = period(N);
    assert.deepEqual(powerMod(T, N), [1, 0, 0, 1], `N=${N}`);
    assert.ok(T <= 3 * N, `Dyson–Falk, N=${N}`);
    assert.equal(T === 3 * N, [10, 50, 250].includes(N), `uguaglianza, N=${N}`);
  }
});

test('gatto di Arnold: il trasporto è una permutazione e torna dopo un periodo', () => {
  const N = 37;
  const source = Uint32Array.from({ length: N * N }, (_, i) => i);
  const once = transport(source, new Uint32Array(N * N), N, 1);
  assert.equal(new Set(once).size, N * N);
  assert.notDeepEqual(once, source);
  assert.deepEqual(transport(source, new Uint32Array(N * N), N, period(N)), source);
});

test('gatto di Arnold: potenze reali', () => {
  const close = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-12, `${a} vs ${b}`));
  close(realPower(0), [1, 0, 0, 1]);
  close(realPower(1), [2, 1, 1, 1]);
  close(realPower(2), [5, 3, 3, 2]);
  const [a, b, c, d] = realPower(0.37);
  assert.ok(Math.abs(a * d - b * c - 1) < 1e-12);
});
