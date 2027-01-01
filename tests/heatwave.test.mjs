import test from 'node:test';
import assert from 'node:assert/strict';
import { coefficients, synthesize, heat, wave, measure } from '../src/nature/heatwave.js';

const N = 63;
const step = Array.from({ length: N }, (_, i) => ((i + 1) / 64 > 0.55 && (i + 1) / 64 < 0.8 ? 0.7 : 0));
const distance = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

test('la serie di seni ricostruisce i dati', () => assert.ok(distance(synthesize(coefficients(step)), step) < 1e-10));

test('un modo di seno decade come previsto', () => {
  const b = coefficients(Array.from({ length: N }, (_, i) => Math.sin((2 * Math.PI * (i + 1)) / 64)));
  assert.ok(Math.abs(heat(b, 0.01)[1] - Math.exp(-4 * Math.PI ** 2 * 0.01)) < 1e-10);
});

test('la corda torna indietro anche dopo una misura a tre decimali, il calore no', () => {
  const b = coefficients(step);
  const [u, v] = wave(b, b.map(() => 0), 3.35);
  const back = wave(coefficients(measure(synthesize(u))), coefficients(measure(synthesize(v))), -3.35)[0];
  assert.ok(distance(synthesize(back), step) < 0.05);
  const seen = coefficients(measure(synthesize(heat(b, 0.012))));
  assert.ok(distance(synthesize(heat(seen, -0.012)), step) > 100);
});
