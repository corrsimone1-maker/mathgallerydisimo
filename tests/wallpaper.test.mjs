import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, act, toPlane, toLattice } from '../src/nature/wallpaper.js';

const mod = (v) => ((Math.round(v * 2) % 2) + 2) % 2;
const key = ([a, b, c, d, e, f]) => [a, b, mod(c), d, e, mod(f)].join();
/* g ∘ h */
const compose = (g, h) => [g[0] * h[0] + g[1] * h[3], g[0] * h[1] + g[1] * h[4], g[0] * h[2] + g[1] * h[5] + g[2], g[3] * h[0] + g[4] * h[3], g[3] * h[1] + g[4] * h[4], g[3] * h[2] + g[4] * h[5] + g[5]];

test('sono diciassette, con gli ordini giusti', () => {
  assert.equal(GROUPS.length, 17);
  assert.deepEqual(GROUPS.map((g) => g.ops.length), [1, 2, 2, 2, 4, 4, 4, 4, 8, 4, 8, 8, 3, 6, 6, 6, 12]);
});

test('ogni insieme di operazioni è chiuso a meno di traslazioni', () => {
  for (const { name, ops } of GROUPS) {
    const keys = new Set(ops.map(key));
    assert.equal(keys.size, ops.length, name);
    for (const g of ops) for (const h of ops) assert.ok(keys.has(key(compose(g, h))), `${name}: ${g} ∘ ${h}`);
  }
});

test('ogni operazione è un’isometria del piano', () => {
  for (const { name, basis, ops } of GROUPS) {
    for (const op of ops) {
      for (const [p, q] of [[[0.1, 0.2], [0.7, 0.3]], [[-0.4, 0.9], [0.2, -0.6]]]) {
        const length = (u, v) => Math.hypot(...toPlane(basis, [u[0] - v[0], u[1] - v[1]]));
        assert.ok(Math.abs(length(act(op, p), act(op, q)) - length(p, q)) < 1e-9, `${name} ${op}`);
      }
    }
    const back = toLattice(basis, toPlane(basis, [0.3, 0.8]));
    assert.ok(Math.abs(back[0] - 0.3) < 1e-12 && Math.abs(back[1] - 0.8) < 1e-12);
  }
});

test('i gruppi hanno le simmetrie che il nome promette', () => {
  const by = Object.fromEntries(GROUPS.map((g) => [g.name, g.ops]));
  const det = (o) => o[0] * o[4] - o[1] * o[3];
  for (const name of ['p1', 'p2', 'p4', 'p3', 'p6']) assert.ok(by[name].every((o) => det(o) === 1), name);
  for (const name of ['pm', 'pg', 'cm', 'p4m', 'p4g', 'p31m', 'p3m1', 'p6m']) assert.equal(by[name].filter((o) => det(o) === -1).length, by[name].length / 2, name);
});
