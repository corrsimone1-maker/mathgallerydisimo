import test from 'node:test';
import assert from 'node:assert/strict';
import { cube, rotate, section } from '../src/nature/hypercube.js';

test('conteggi di vertici, spigoli e facce', () => {
  for (const [n, v, e, f] of [[2, 4, 4, 1], [3, 8, 12, 6], [4, 16, 32, 24]]) {
    const c = cube(n);
    assert.deepEqual([c.vertices.length, c.edges.length, c.faces.length], [v, e, f]);
  }
});

test('la rotazione conserva le lunghezze', () => {
  const v = rotate(rotate([1, 2, 3, 4], 0, 3, 0.7), 1, 2, 1.9);
  assert.ok(Math.abs(Math.hypot(...v) - Math.sqrt(30)) < 1e-12);
});

test('la fetta diritta di un ipercubo è un cubo, di un cubo un quadrato', () => {
  for (const n of [3, 4]) {
    const c = cube(n);
    const cut = section(c.vertices, c.faces, 0.3);
    assert.equal(cut.length, cube(n - 1).edges.length);
    for (const segment of cut) for (const p of segment) assert.ok(p.every((x) => Math.abs(x) === 1));
  }
});

test('fuori dalla figura non si vede niente', () => {
  const c = cube(4);
  assert.equal(section(c.vertices, c.faces, 1.5).length, 0);
});
