import test from 'node:test';
import assert from 'node:assert/strict';
import { D, shadowAngle, impact, trace, table, redshift } from '../src/universe/blackhole.js';

test('senza massa i raggi sono rette', () => {
  for (const theta of [0.05, 0.3, 1.2]) assert.ok(Math.abs(Math.PI - trace(theta, 0).phi - theta) < 1e-4);
});

test('lontano dal buco la deflessione è 4M/b + 15πM²/(4b²)', () => {
  const at = 1e6;
  for (const b of [60, 200]) {
    const theta = b / at;
    const ray = trace(theta, 1, null, at, 0.005);
    const alpha = theta - (Math.PI - ray.phi);
    const expected = 4 / b + (15 * Math.PI) / (4 * b * b);
    assert.ok(Math.abs(alpha - expected) / expected < 0.005, `b = ${b}: ${alpha} contro ${expected}`);
  }
});

test('il raggio critico è b = 3√3 M', () => {
  const edge = shadowAngle(1);
  assert.ok(Math.abs(impact(edge, 1) - 3 * Math.sqrt(3)) < 1e-12);
  assert.equal(trace(edge * 0.995, 1).phi, null);
  assert.ok(trace(edge * 1.005, 1).phi > Math.PI);
});

test('la tabella ritrova i raggi e l’indice è l’inverso di angle', () => {
  const t = table(1, 256);
  for (const i of [0, 40, 127, 128, 200, 255]) assert.ok(Math.abs(t.index(t.angle(i)) - i) < 1e-6);
  assert.ok(Number.isNaN(t.beta[20]));
  const far = 250;
  assert.ok(Math.abs(t.beta[far] - (Math.PI - trace(t.angle(far), 1).phi)) < 1e-12);
  assert.ok(Math.abs(t.u[far * t.length] - 1 / D) < 1e-7);
});

test('il lato del disco che viene verso l’osservatore è più blu', () => {
  assert.ok(redshift(8, 5, 1) > 1);
  assert.ok(redshift(8, -5, 1) < redshift(8, 0, 1));
  assert.ok(redshift(8, 0, 1) < 1);
});
