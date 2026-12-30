import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walked, REST, END } from '../src/museum/passage.js';

test('il cammino parte fermo, avanza sempre e si ferma davanti al muro in fondo', () => {
  assert.equal(walked(-1), 0);
  assert.equal(walked(0), 0);
  assert.ok(Math.abs(walked(1) - REST) < 1e-12);
  assert.equal(walked(2), walked(1));
  assert.ok(REST < END);
  for (let t = 0; t < 1; t += 0.01) assert.ok(walked(t + 0.01) > walked(t));
});
