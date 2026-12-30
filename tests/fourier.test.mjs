import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resample, dft, order, chain, relativeError, SHAPES } from '../src/fourier/fourier.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('il ricampionamento ha passo costante in lunghezza d’arco', () => {
  const samples = resample(SHAPES.quadrato, 64);
  samples.forEach((p, i) => {
    const q = samples[(i + 1) % 64];
    close(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]), 6 / 64);
  });
});

test('un cerchio percorso in senso antiorario è il solo coefficiente k = 1', () => {
  const circle = Array.from({ length: 32 }, (_, j) => [0.2 + Math.cos((2 * Math.PI * j) / 32), Math.sin((2 * Math.PI * j) / 32)]);
  for (const { k, re, r } of dft(circle)) {
    if (k === 0) close(re, 0.2);
    else if (k === 1) close(r, 1);
    else close(r, 0);
  }
});

test('con tutti i cerchi la punta ripassa dai campioni, e vale Parseval', () => {
  const samples = resample(SHAPES.stella, 64);
  const series = order(dft(samples));
  for (const j of [0, 7, 40]) chain(series, 63, j / 64).at(-1).forEach((v, i) => close(v, samples[j][i]));
  const centre = [series.centre.re, series.centre.im];
  const spread = samples.reduce((a, p) => a + (p[0] - centre[0]) ** 2 + (p[1] - centre[1]) ** 2, 0) / 64;
  for (const count of [3, 12]) {
    const error = samples.reduce((a, p, j) => {
      const q = chain(series, count, j / 64).at(-1);
      return a + (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    }, 0) / 64;
    close(Math.sqrt(error / spread), relativeError(series, count));
  }
});

test('a parità di cerchi i più grandi fanno meglio delle frequenze basse', () => {
  for (const shape of Object.values(SHAPES)) {
    const c = dft(resample(shape, 128));
    for (const count of [2, 6, 20]) {
      assert.ok(relativeError(order(c, true), count) <= relativeError(order(c, false), count) + 1e-12);
    }
  }
  assert.deepEqual(order(dft(resample(SHAPES.pi, 8)), false).terms.map((t) => t.k), [1, -1, 2, -2, 3, -3, -4]);
});

test('per una spezzata i coefficienti decadono almeno come 1/k²', () => {
  const c = dft(resample(SHAPES.quadrato, 1024));
  const bound = Math.max(...c.filter(({ k }) => k !== 0 && Math.abs(k) <= 10).map(({ k, r }) => r * k * k));
  for (const { k, r } of c) if (Math.abs(k) > 10 && Math.abs(k) < 100) assert.ok(r * k * k <= bound * 1.05, `k = ${k}`);
});

test('con simmetria di rotazione di ordine n restano le frequenze k ≡ 1 (mod n)', () => {
  for (const [shape, n] of [[SHAPES.stella, 5], [SHAPES.quadrato, 4]]) {
    for (const { k, r } of dft(resample(shape, 40 * n))) {
      if ((((k - 1) % n) + n) % n !== 0) close(r, 0);
    }
  }
});
