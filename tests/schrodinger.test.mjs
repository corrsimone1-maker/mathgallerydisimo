import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFFT, createWave, launch, step, probability } from '../src/quantum/schrodinger.js';

const close = (a, b, eps) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('FFT: un’armonica va in un solo coefficiente e l’inversa la ricostruisce', () => {
  const n = 16;
  const fft = createFFT(n);
  const re = Float64Array.from({ length: n }, (_, x) => Math.cos((2 * Math.PI * 3 * x) / n));
  const im = Float64Array.from({ length: n }, (_, x) => Math.sin((2 * Math.PI * 3 * x) / n));
  const original = [...re];
  fft(re, im, 0, 1, -1);
  re.forEach((v, k) => close(v, k === 3 ? n : 0, 1e-9));
  fft(re, im, 0, 1, 1);
  re.forEach((v, x) => close(v / n, original[x], 1e-9));
});

test('la probabilità si conserva anche contro un muro', () => {
  const wave = createWave(64, 0.5);
  for (let y = 0; y < 64; y++) wave.V[y * 64 + 32] = 2;
  launch(wave, { x: 18, y: 32, sx: 4, sy: 6, kx: 1 });
  close(probability(wave), 1, 1e-12);
  for (let s = 0; s < 80; s++) step(wave);
  close(probability(wave), 1, 1e-9);
});

test('pacchetto libero: velocità di gruppo k₀ e allargamento gaussiano', () => {
  const n = 128;
  const wave = createWave(n, 0.5);
  const sigma = 6;
  launch(wave, { x: 40, y: 64, sx: sigma, sy: sigma, kx: 0.8 });
  for (let s = 0; s < 80; s++) step(wave);
  let mean = 0;
  let square = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const p = wave.re[y * n + x] ** 2 + wave.im[y * n + x] ** 2;
      mean += p * x;
      square += p * x * x;
    }
  }
  close(wave.time, 40, 1e-9);
  close(mean, 40 + 0.8 * 40, 0.05);
  close(Math.sqrt(square - mean * mean), sigma * Math.sqrt(1 + (40 / (2 * sigma * sigma)) ** 2), 0.05);
});

test('il bordo assorbente toglie probabilità', () => {
  const wave = createWave(64, 0.5);
  launch(wave, { x: 40, y: 32, sx: 4, sy: 4, kx: 1.2 });
  for (let s = 0; s < 120; s++) step(wave, true);
  assert.ok(probability(wave) < 0.3, `${probability(wave)}`);
});
