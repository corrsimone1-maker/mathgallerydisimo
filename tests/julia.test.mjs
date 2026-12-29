import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escape, mandel, inMainBulbs, criticalOrbit, cardioid } from '../src/fractals/julia.js';

test('tempi di fuga: dentro e fuori', () => {
  assert.equal(escape(0, 0, 0, 0, 500), -1);
  assert.equal(escape(0, 0, -2, 0, 500), -1);
  assert.ok(escape(0, 0, 1, 0, 500) > 0);
  assert.ok(escape(3, 0, 0, 0, 500) > 0);
  assert.equal(mandel(-0.122561, 0.744862, 500), -1);
  assert.ok(mandel(0.26, 0, 2000) > 0);
});

test('la scorciatoia per cardioide e disco non contiene punti che scappano', () => {
  for (let x = -1.3; x < 0.4; x += 0.0137) {
    for (let y = -0.7; y < 0.7; y += 0.0173) {
      if (inMainBulbs(x, y)) assert.equal(escape(0, 0, x, y, 300), -1, `${x} ${y}`);
    }
  }
});

test('l’orbita di 0: periodi noti, fuga, casi senza ciclo attrattivo', () => {
  assert.deepEqual(criticalOrbit(0, 0), { period: 1 });
  assert.deepEqual(criticalOrbit(-1, 0), { period: 2 });
  assert.deepEqual(criticalOrbit(-0.122561, 0.744862), { period: 3 });
  assert.deepEqual(criticalOrbit(-1.3107, 0), { period: 4 });
  assert.deepEqual(criticalOrbit(0, 1), { bounded: true });
  assert.deepEqual(criticalOrbit(-0.75, 0), { bounded: true });
  assert.deepEqual(criticalOrbit(-0.390541, -0.586788), { bounded: true });
  assert.ok(criticalOrbit(0.36, 0.55).escapes > 0);
});

test('il bordo del cardioide ha il moltiplicatore richiesto', () => {
  for (const theta of [0.3, 2, 4.5]) {
    const [x, y] = cardioid(theta);
    /* il punto fisso z = λ/2 soddisfa z² + c = z */
    const [u, v] = [Math.cos(theta) / 2, Math.sin(theta) / 2];
    assert.ok(Math.hypot(u * u - v * v + x - u, 2 * u * v + y - v) < 1e-12);
  }
});
