import test from 'node:test';
import assert from 'node:assert/strict';
import { inRegion, ejectionTime, timeColor, T_MAX } from '../src/celestial/ejection.js';

test('la regione D', () => {
  assert.ok(inRegion(0.1, 0.5));
  assert.ok(!inRegion(0.4, 0.8));
  assert.ok(!inRegion(-0.1, 0.1));
});

test('tempi brevi di fuga, confermati con un integratore indipendente (DOP853)', () => {
  for (const [x, y, t] of [[0.02, 0.7, 0.74], [0.36, 0.25, 0.61], [0.2, 0.3, 3.8]]) {
    const found = ejectionTime(x, y);
    assert.ok(Math.abs(found - t) < 0.05 * t + 0.05, `(${x}, ${y}): ${found} contro ${t}`);
  }
});

test('colori: il nero è riservato a chi non scappa', () => {
  assert.deepEqual(timeColor(Infinity), [8, 11, 22]);
  assert.notDeepEqual(timeColor(T_MAX), [8, 11, 22]);
});
