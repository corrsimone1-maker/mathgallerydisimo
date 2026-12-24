// node --test tests/math.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { compileEquation, ParseError } from '../src/surfaces/parser.js';
import { SURFACES, CATEGORIES, getSurface, defaultValues } from '../src/surfaces/dataset.js';
import { cayleyClebschLines, findSingularPoints, clipToBall } from '../src/surfaces/geometry.js';

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/* per ogni superficie: i valori di default, quelli notevoli e, se ha più parametri, una terna a caso */
const paramValues = (s) => {
  if (s.params) return [defaultValues(s), Object.fromEntries(s.params.map((p) => [p.name, p.min + (p.max - p.min) * random()]))];
  return s.param ? [s.param.default, ...s.param.presets.map((p) => p.value)] : [0];
};
const at = (l, t) => l.p.map((v, i) => v + t * l.d[i]);

test('le derivate simboliche coincidono con le differenze finite', () => {
  const extra = ['sin(x)cos(y) + exp(z/3) - sqrt(x^2+1) + log(y^2+2) + abs(z) + tan(x/4)', 'x/(y^2+1) - z^-2 + 2^x + (x^2+1)^0.5'];
  for (const equation of [...SURFACES.map((s) => s.equation), ...extra]) {
    const k = compileEquation(equation);
    for (let n = 0; n < 40; n++) {
      const p = [random() * 2 - 1, random() * 2 - 1, random() * 1.5 + 0.2];
      const g = k.grad(...p, 1.3);
      for (let i = 0; i < 3; i++) {
        const a = p.slice();
        const b = p.slice();
        a[i] += 1e-6;
        b[i] -= 1e-6;
        const numeric = (k.f(...a, 1.3) - k.f(...b, 1.3)) / 2e-6;
        assert.ok(Math.abs(numeric - g[i]) < 1e-4 * (1 + Math.abs(g[i])), `${equation} d${'xyz'[i]}: ${g[i]} vs ${numeric}`);
      }
    }
  }
});

test('parser: precedenze, moltiplicazione implicita, errori', () => {
  const value = (s, x = 0, y = 0, z = 0, c = 0) => compileEquation(s).f(x, y, z, c);
  assert.equal(value('-x^2', 3), -9);
  assert.equal(value('2xy', 3, 4), 24);
  assert.equal(value('x(y+z)', 2, 3, 4), 14);
  assert.equal(value('xyz', 2, 3, 4), 24);
  assert.equal(value('x^2^3', 2), 256);
  assert.equal(value('x = y', 5, 2), 3);
  assert.equal(value('x² + 2,5y', 2, 2), 9);
  assert.ok(Math.abs(value('sin(pi x)', 0.5) - 1) < 1e-12);
  assert.deepEqual(compileEquation('x^2 + c').params, ['c']);
  assert.deepEqual(compileEquation('x^2/a^2 + y^2/b^2 - c').params, ['a', 'b', 'c']);
  assert.equal(compileEquation('x^2/a^2 + y^2/b^2 - c').f(2, 3, 0, { a: 2, b: 3, c: 2 }), 0);
  assert.equal(compileEquation('(a - b) x^3 + y').degree, 3);
  for (const bad of ['', 'x +', 'x = y = z', '(x', 'x)', 'foo(x)', 'x + d', '3 = 3', 'sin x', 'x/0']) {
    assert.throws(() => compileEquation(bad), ParseError, bad);
  }
});

test('nessuna potenza intera diventa pow() nello shader', () => {
  for (const s of SURFACES) assert.ok(!/\bpow\(/.test(compileEquation(s.equation).glsl), s.id);
});

test('gradi', () => {
  for (const s of SURFACES) assert.equal(compileEquation(s.equation).degree, s.degree, s.id);
  assert.equal(compileEquation('x^4 - x^4 + y').degree, 1);
  assert.equal(compileEquation('sin(x) + y').degree, null);
});

test('le rette disegnate stanno sulle superfici', () => {
  for (const s of SURFACES.filter((s) => s.lines || s.extras)) {
    const k = compileEquation(s.equation);
    for (const c of paramValues(s)) {
      for (const l of [...(s.lines?.get(c) || []), ...(s.extras?.get(c) || [])]) {
        for (const t of [0, 0.3, 1, 2.5]) assert.ok(Math.abs(k.f(...at(l, t), c)) < 1e-8, `${s.id} ${JSON.stringify(c)}`);
      }
    }
  }
});

test('Cayley–Clebsch: 0 / 6 / 24 rette reali affini, tutte distinte', () => {
  const key = (l) => {
    // coordinate di Plücker normalizzate
    const [p, d] = [l.p, l.d];
    const m = [p[1] * d[2] - p[2] * d[1], p[2] * d[0] - p[0] * d[2], p[0] * d[1] - p[1] * d[0]];
    const v = [...d, ...m];
    const pivot = v.find((x) => Math.abs(x) > 1e-9);
    return v.map((x) => (x / pivot + 0).toFixed(6).replace('-0.000000', '0.000000')).join();
  };
  const count = (c) => new Set(cayleyClebschLines(c).map(key)).size;
  assert.equal(count(0.5), 0);
  assert.equal(count(1), 6);
  assert.equal(count(2), 24);
  assert.equal(count(5), 24);
  const k = compileEquation(getSurface('clebsch').equation);
  for (const c of [1, 1.7, 5]) {
    for (const l of cayleyClebschLines(c)) for (const t of [-2, 0.7, 3]) assert.ok(Math.abs(k.f(...at(l, t), c)) < 1e-9);
  }
});

test('punti singolari dichiarati: F = 0 e ∇F = 0', () => {
  for (const s of SURFACES) {
    const k = compileEquation(s.equation);
    for (const c of paramValues(s)) {
      for (const p of [...(s.points?.get?.(c) || []), ...(s.isolated?.(c) || [])]) {
        assert.ok(Math.abs(k.f(...p, c)) < 1e-9, `${s.id} F`);
        assert.ok(Math.hypot(...k.grad(...p, c)) < 1e-9, `${s.id} grad`);
      }
    }
  }
});

test('conteggio numerico dei nodi', () => {
  const count = (id, c) => {
    const s = getSurface(id);
    return findSingularPoints(compileEquation(s.equation), c, s.view.boundRadius, { seeds: 13, maxPoints: 100 }).points.length;
  };
  for (const c of [1.3, 1.69, 2.3]) assert.equal(count('kummer', c), 16, `kummer ${c}`);
  assert.equal(count('barth', 0), 50);
  assert.equal(count('chmutov', -1), 12);
  assert.equal(count('chmutov', 1), 6);
  assert.equal(count('chmutov', 0), 0);
  assert.equal(count('clebsch', 1), 4);
  assert.equal(count('tangenti', 0), 0);
});

test('ritaglio con la palla', () => {
  const [a, b] = clipToBall({ p: [0, 0, 0], d: [1, 0, 0] }, 2);
  assert.deepEqual([a, b], [[-2, 0, 0], [2, 0, 0]]);
  assert.equal(clipToBall({ p: [5, 0, 0], d: [0, 1, 0] }, 2), null);
  const [c] = clipToBall({ p: [0.5, 0, 0], d: [1, 0, 0], ray: true }, 2);
  assert.deepEqual(c, [0.5, 0, 0]);
});

test('sezioni: ogni superficie sta in quella del suo grado e le copertine esistono', () => {
  const degrees = { quadriche: 2, cubiche: 3, quartiche: 4, sestiche: 6, altre: null };
  for (const s of SURFACES) assert.equal(s.degree, degrees[s.category], s.id);
  for (const c of CATEGORIES) assert.equal(getSurface(c.cover)?.category, c.id, c.id);
});

test('tanglecube: punti singolari ai quattro valori, e solo lì', () => {
  const s = getSurface('tanglecube');
  const k = compileEquation(s.equation);
  for (const [c, n] of [[0, 1], [6.25, 6], [12.5, 12], [18.75, 8]]) {
    const points = c ? s.points.get(c) : s.isolated(c);
    assert.equal(points.length, n, `c = ${c}`);
    for (const p of points) assert.ok(Math.abs(k.f(...p, c)) < 1e-9 && Math.hypot(...k.grad(...p, c)) < 1e-9);
  }
  assert.equal(s.points.get(11.8).length, 0);
});

test('cuore di Taubin: ∇F = 0 lungo l’ellisse z = 0', () => {
  const k = compileEquation(getSurface('cuore').equation);
  for (const t of [0, 0.4, 1.9, 4.2]) {
    const p = [Math.cos(t), (2 / 3) * Math.sin(t), 0];
    assert.ok(Math.abs(k.f(...p)) < 1e-9 && Math.hypot(...k.grad(...p)) < 1e-9);
  }
});
