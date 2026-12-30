import test from 'node:test';
import assert from 'node:assert/strict';
import { BOX, SLOTS, LEVELS, level, twist, forward, inverse, pairs, segments, solution, cross, extend, distance } from '../src/ideas/connect.js';

const near = (a, b, eps = 1e-9) => Math.hypot(a[0] - b[0], a[1] - b[1]) < eps;
const sample = Array.from({ length: 60 }, (_, i) => [((i * 0.618) % 1) * 2.6 - 1.3, ((i * 0.414) % 1) * 2.3 - 1.15]);

test('ogni deformazione è invertibile e conserva le aree', () => {
  for (const lv of Object.values(LEVELS)) {
    for (const t of [0.4, 1, lv.twists.length]) {
      for (const p of sample) {
        assert.ok(near(inverse(forward(p, lv, t), lv, t), p, 1e-8));
        /* differenze centrate: dove si stira molto quelle in avanti sbagliano */
        const h = 1e-7;
        const column = (dx, dy) => {
          const [a, b] = [forward([p[0] + dx, p[1] + dy], lv, t), forward([p[0] - dx, p[1] - dy], lv, t)];
          return [(a[0] - b[0]) / (2 * h), (a[1] - b[1]) / (2 * h)];
        };
        const [u, v] = [column(h, 0), column(0, h)];
        const det = u[0] * v[1] - v[0] * u[1];
        assert.ok(Math.abs(det - 1) < 1e-2, `determinante ${det}`);
      }
    }
  }
});

test('il bordo del riquadro resta fermo', () => {
  for (const lv of Object.values(LEVELS)) {
    for (const s of [-1, -0.5, 0, 0.3, 1]) {
      for (const p of [[s * BOX.x, BOX.y], [s * BOX.x, -BOX.y], [BOX.x, s * BOX.y], [-BOX.x, s * BOX.y]]) assert.ok(near(forward(p, lv), p));
    }
  }
});

test('una torsione fuori dalla corona non muove niente', () => {
  const d = { cx: 0, cy: 0, r0: 0.3, r1: 0.6 };
  assert.deepEqual(twist([0.7, 0], d, Math.PI), [0.7, 0]);
  assert.ok(near(twist([0.2, 0], d, Math.PI), [-0.2, 0]));
});

test('la deformazione porta le lettere una sopra l’altra, anche con più mosse', () => {
  const extra = level([[1, 4, 1], [3, 4, -1], [1, 2, 1], [0, 3, 1]]);
  for (const lv of [LEVELS.facile, LEVELS.medio, LEVELS.diabolico, extra]) {
    assert.deepEqual([...lv.letters].sort(), ['A', 'A', 'B', 'B', 'C', 'C']);
    pairs(lv).forEach(([i, j], k) => {
      const ends = [forward(SLOTS[i], lv), forward(SLOTS[j], lv)].sort((a, b) => b[1] - a[1]);
      assert.ok(near(ends[0], SLOTS[k]) && near(ends[1], SLOTS[k + 3]));
    });
  }
});

test('le linee trovate non si toccano, mentre quelle dritte si incrociano', () => {
  for (const name of ['facile', 'medio', 'diabolico']) {
    const lv = LEVELS[name];
    const sol = solution(lv);
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) assert.ok(!cross(sol[i], sol[j]), name);
    const straight = pairs(lv).map((pair) => pair.map((i) => lv.points[i]));
    assert.ok([[0, 1], [0, 2], [1, 2]].some(([i, j]) => cross(straight[i], straight[j])), name);
    for (const line of sol) assert.ok(line.every(([x, y]) => Math.abs(x) < BOX.x && Math.abs(y) < BOX.y));
    /* e passano al largo delle altre lettere, così si possono rifare col dito */
    sol.forEach((line, k) => {
      lv.points.forEach((p, i) => {
        if (pairs(lv)[k].includes(i)) return;
        for (let n = 0; n + 1 < line.length; n++) assert.ok(distance(p, line[n], line[n + 1]) > 0.08, name);
      });
    });
  }
});

test('nel livello impossibile i segmenti si incrociano comunque si deformi', () => {
  const [a, b] = solution(LEVELS.impossibile);
  assert.ok(cross(a, b));
  assert.ok(cross(...segments(LEVELS.impossibile)));
});

test('il tratto disegnato perde i cappi', () => {
  let path = [[0, 0]];
  for (const p of [[1, 0], [1, 1], [0.5, 1], [0.5, -0.5]]) path = extend(path, p);
  assert.equal(path.length, 3);
  assert.ok(near(path[1], [0.5, 0]) && near(path[2], [0.5, -0.5]));
});

test('due tratti allineati ma lontani non si incrociano', () => {
  assert.ok(!cross([[0, 0], [0, 1]], [[0, 2], [0, 3]]));
  assert.ok(cross([[0, 0], [0, 1]], [[0, 0.5], [0, 3]]));
});

test('fra due linee diverse resta sempre uno spazio che si vede', () => {
  for (const name of ['facile', 'medio', 'diabolico']) {
    const sol = solution(LEVELS[name]);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        if (i === j) continue;
        for (const p of sol[i]) for (let n = 0; n + 1 < sol[j].length; n++) assert.ok(distance(p, sol[j][n], sol[j][n + 1]) > 0.07, name);
      }
    }
  }
});
