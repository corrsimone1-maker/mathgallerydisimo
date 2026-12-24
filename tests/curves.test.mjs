// node --test tests/curves.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileEquation } from '../src/surfaces/parser.js';
import { CURVES, getCurve } from '../src/curves/data.js';
import { traceImplicit } from '../src/curves/trace.js';
import { TROTT_BITANGENTS } from '../src/curves/bitangents.js';

const values = (s) => (s.param ? [s.param.default, ...s.param.presets.map((p) => p.value)] : [0]);

test('gradi dichiarati', () => {
  for (const s of CURVES) assert.equal(compileEquation(s.equation).degree, s.degree, s.id);
});

test('le parametrizzazioni stanno sulle curve', () => {
  for (const s of CURVES.filter((s) => s.branches)) {
    const k = compileEquation(s.equation);
    for (const c of values(s)) {
      for (const [x, y] of s.branches(c).flat()) {
        const scale = 1 + Math.hypot(x, y) ** s.degree;
        assert.ok(Math.abs(k.f(x, y, 0, c)) / scale < 1e-8, `${s.id} (${x}, ${y})`);
      }
    }
  }
});

test('punti singolari: F = 0 e ∇F = 0', () => {
  for (const s of CURVES) {
    const k = compileEquation(s.equation);
    for (const c of values(s)) {
      for (const [x, y] of s.points?.(c) || []) {
        assert.ok(Math.abs(k.f(x, y, 0, c)) < 1e-9, s.id);
        assert.ok(Math.hypot(...k.grad(x, y, 0, c).slice(0, 2)) < 1e-9, `${s.id} ${c}`);
      }
    }
  }
});

test('Trott: 28 rette distinte, ciascuna tangente due volte', () => {
  const F = compileEquation(getCurve('trott').equation).f;
  assert.equal(TROTT_BITANGENTS.length, 28);
  assert.equal(new Set(TROTT_BITANGENTS.map((l) => l.map((v) => (v + 0).toFixed(5)).join())).size, 28);
  for (const [a, b, k] of TROTT_BITANGENTS) {
    const at = (t) => F(a * k - b * t, b * k + a * t);
    // coefficienti della restrizione (grado 4) da cinque valori
    const [m2, m1, z, p1, p2] = [-2, -1, 0, 1, 2].map(at);
    const c4 = (p2 - 4 * p1 + 6 * z - 4 * m1 + m2) / 24;
    const c3 = (p2 - 2 * p1 + 2 * m1 - m2) / 12;
    const c2 = (p1 + m1) / 2 - z - c4;
    const c1 = (p1 - m1) / 2 - c3;
    // deve essere c4 (t² + u t + v)²
    const u = c3 / (2 * c4);
    const v = (c2 / c4 - u * u) / 2;
    assert.ok(Math.abs(c1 / c4 - 2 * u * v) < 1e-6 && Math.abs(z / c4 - v * v) < 1e-6, `${a} ${b} ${k}`);
  }
});

test('il tracciato implicito disegna il cerchio', () => {
  const segments = traceImplicit((x, y) => x * x + y * y - 1, [-2, -2, 2, 2], 200, 200);
  let length = 0;
  for (const [x1, y1, x2, y2] of segments) {
    assert.ok(Math.abs(Math.hypot(x1, y1) - 1) < 1e-3);
    length += Math.hypot(x2 - x1, y2 - y1);
  }
  assert.ok(Math.abs(length - 2 * Math.PI) < 1e-3);
});
