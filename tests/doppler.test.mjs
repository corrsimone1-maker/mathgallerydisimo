// node --test tests/doppler.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { emissionTimes, pitch, machAngle } from '../src/fluids/doppler.js';

test('sulla linea del moto: f/(1 − M) davanti e f/(1 + M) dietro', () => {
  const [c, v, t] = [2, [1, 0], 10];
  for (const [mic, expected] of [[[30, 0], 2], [[-5, 0], 2 / 3]]) {
    const [tau] = emissionTimes(mic, [0, 0], v, c, 20);
    assert.ok(Math.abs(pitch(mic, [0, 0], v, c, tau) - expected) < 1e-9);
  }
  const [tau] = emissionTimes([3, 4], [0, 0], [0, 0], c, t);
  assert.ok(Math.abs(tau - 7.5) < 1e-9);
});

test('supersonico: silenzio fuori dal cono, due segnali dentro', () => {
  const [p0, v, c, t] = [[0, 0], [4, 0], 2, 10];
  const half = machAngle(2);
  assert.ok(Math.abs(half - Math.PI / 6) < 1e-12);
  const point = (angle) => [40 - 10 * Math.cos(angle), 10 * Math.sin(angle)];
  assert.equal(emissionTimes(point(half * 1.05), p0, v, c, t).length, 0);
  assert.equal(emissionTimes(point(half * 0.95), p0, v, c, t).length, 2);
});
