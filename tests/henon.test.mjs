// node --test tests/henon.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ESCAPE, potential, energy, step, sectionState, nextCrossing, sectionRange } from '../src/dynamics/henon.js';

test('le tre selle stanno a energia 1/6 e la curva di livello è un triangolo', () => {
  for (const [x, y] of [[0, 1], [Math.sqrt(3) / 2, -0.5], [-Math.sqrt(3) / 2, -0.5]]) {
    assert.ok(Math.abs(potential(x, y) - ESCAPE) < 1e-12);
  }
  for (let i = 0; i < 50; i++) {
    const x = Math.sin(i) * 2;
    const y = Math.cos(3 * i) * 2;
    assert.ok(Math.abs(potential(x, y) - (ESCAPE - ((y + 0.5) * ((y - 1) ** 2 - 3 * x * x)) / 3)) < 1e-10);
  }
});

test('l’integratore conserva l’energia anche vicino alla soglia', () => {
  let s = sectionState(0.1, 0.1, 0.16);
  for (let i = 0; i < 100000; i++) s = step(s, 0.05);
  assert.ok(Math.abs(energy(s) - 0.16) < 1e-5, `deriva ${energy(s) - 0.16}`);
});

test('gli attraversamenti cadono su x = 0 con px > 0 e la stessa energia', () => {
  for (const E of [0.01, 1 / 12, 1 / 8, ESCAPE]) {
    let s = sectionState(0.05, 0.05, E);
    for (let i = 0; i < 100; i++) {
      s = nextCrossing(s);
      assert.ok(s && s.x === 0 && s.px > 0);
      assert.ok(Math.abs(energy(s) - E) < 1e-5, `E=${E}: ${energy(s) - E}`);
    }
  }
});

test('la mappa di ritorno conserva l’area dy dpy', () => {
  const E = 0.12;
  const h = 1e-5;
  for (const [y, py] of [[0.1, 0], [-0.2, 0.1], [0.3, -0.15], [0, 0.25]]) {
    const P = (y, py) => nextCrossing(sectionState(y, py, E), 0.01, 20000);
    const [a, b, c, d] = [P(y + h, py), P(y - h, py), P(y, py + h), P(y, py - h)];
    const det = ((a.y - b.y) * (c.py - d.py) - (c.y - d.y) * (a.py - b.py)) / (4 * h * h);
    assert.ok(Math.abs(det - 1) < 1e-4, `det ${det}`);
  }
});

test('gli estremi della sezione annullano il potenziale meno l’energia', () => {
  for (const E of [0.01, 0.1, ESCAPE]) {
    for (const y of sectionRange(E)) assert.ok(Math.abs(potential(0, y) - E) < 1e-9);
  }
});
