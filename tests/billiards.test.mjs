// node --test tests/billiards.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLES, nextCollision, fromBirkhoff, focalProduct, caustic, unfoldStep } from '../src/billiards/tables.js';

let seed = 5;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const starts = (table, n) => Array.from({ length: n }, () => fromBirkhoff(table, random(), 1.7 * random() - 0.85));
const run = (table, state, n, visit) => {
  for (let i = 0; i < n; i++) {
    state = nextCollision(table, state);
    if (state.miss) break;
    visit?.(state, i);
  }
  return state;
};

test('gli urti restano sul bordo, dentro il tavolo, a velocità unitaria', () => {
  for (const table of Object.values(TABLES)) {
    for (const start of starts(table, 8)) {
      let previous = start;
      run(table, start, 400, (hit) => {
        assert.ok(Math.abs(Math.hypot(hit.vx, hit.vy) - 1) < 1e-9, table.id);
        assert.ok(hit.s >= 0 && hit.s < 1 && Math.abs(hit.p) <= 1, table.id);
        const [x1, y1, x2, y2] = hit.path.at(-1);
        assert.ok(table.inside((x1 + x2) / 2, (y1 + y2) / 2), `${table.id}: punto medio fuori`);
        previous = hit;
      });
      assert.ok(Number.isFinite(previous.x));
    }
  }
});

test('coordinate di Birkhoff: andata e ritorno', () => {
  for (const table of Object.values(TABLES)) {
    for (const start of starts(table, 40)) {
      const hit = nextCollision(table, start);
      if (hit.miss) continue;
      const again = fromBirkhoff(table, hit.s, hit.p);
      for (const k of ['x', 'y', 'vx', 'vy']) assert.ok(Math.abs(again[k] - hit[k]) < 1e-7, `${table.id} ${k}: ${again[k]} vs ${hit[k]}`);
    }
  }
});

test('la mappa del biliardo conserva l’area ds dp (determinante jacobiano 1)', () => {
  const h = 1e-7;
  for (const table of Object.values(TABLES)) {
    let checked = 0;
    for (let n = 0; n < 200 && checked < 30; n++) {
      const [s, p] = [random(), 1.4 * random() - 0.7];
      const map = (s, p) => nextCollision(table, fromBirkhoff(table, s, p));
      const [a, b, c, d] = [map(s + h, p), map(s - h, p), map(s, p + h), map(s, p - h)];
      // lontano da spigoli, raccordi e tangenze: i quattro urti sulla stessa parete e vicini
      if ([a, b, c, d].some((m) => m.miss || m.wall !== a.wall || m.path.length !== a.path.length)) continue;
      if ([b, c, d].some((m) => Math.abs(m.s - a.s) > 1e-3 || Math.abs(m.p - a.p) > 1e-3)) continue;
      const det = ((a.s - b.s) * (c.p - d.p) - (c.s - d.s) * (a.p - b.p)) / (4 * h * h);
      assert.ok(Math.abs(det - 1) < 1e-4, `${table.id}: det = ${det}`);
      checked++;
    }
    assert.ok(checked >= 20, `${table.id}: solo ${checked} punti controllati`);
  }
});

test('ellisse: M1·M2 è un integrale primo e le corde toccano la caustica', () => {
  const table = TABLES.ellisse;
  for (const start of starts(table, 10)) {
    const first = nextCollision(table, start);
    const P = focalProduct(table, first);
    const k = caustic(table, first);
    run(table, first, 500, (hit) => {
      assert.ok(Math.abs(focalProduct(table, hit) - P) < 1e-6);
      // retta n·X = d tangente a x²/A + y²/B = 1 se e solo se A nx² + B ny² = d²
      const [nx, ny] = [-hit.vy, hit.vx];
      const d = nx * hit.x + ny * hit.y;
      const B = k.type === 'ellisse' ? k.b ** 2 : -(k.b ** 2);
      assert.ok(Math.abs(k.a ** 2 * nx * nx + B * ny * ny - d * d) < 1e-6, k.type);
    });
  }
});

test('ellisse: una corda per un fuoco riparte verso l’altro', () => {
  const table = TABLES.ellisse;
  const f = table.foci;
  const v = [Math.cos(1.1), Math.sin(1.1)];
  const hit = nextCollision(table, { x: f, y: 0, vx: v[0], vy: v[1] });
  assert.ok(Math.abs((-f - hit.x) * hit.vy - (0 - hit.y) * hit.vx) < 1e-9);
});

test('fungo: chi ha |M| > w nel cappello non scende mai nel gambo', () => {
  const table = TABLES.fungo;
  for (const M of [0.36, 0.5, 0.9, -0.6]) {
    const start = { x: 0, y: Math.abs(M), vx: M > 0 ? -1 : 1, vy: 0 };
    run(table, start, 2000, (hit) => {
      assert.ok(hit.y > -1e-9);
      assert.ok(Math.abs(Math.abs(hit.x * hit.vy - hit.y * hit.vx) - Math.abs(M)) < 1e-6);
    });
  }
});

test('tavolo a L: quattro sole direzioni e, sviluppato, una retta', () => {
  const table = TABLES.elle;
  const v = [Math.cos(0.7), Math.sin(0.7)];
  let copy = [1, 0, 1, 0];
  run(table, { x: 0.3, y: 0.2, vx: v[0], vy: v[1] }, 500, (hit) => {
    const X = copy[0] * hit.x + copy[1];
    const Y = copy[2] * hit.y + copy[3];
    assert.ok(Math.abs((X - 0.3) * v[1] - (Y - 0.2) * v[0]) < 1e-6);
    copy = unfoldStep(table, copy, hit.wall);
    assert.ok(Math.abs(Math.abs(hit.vx) - v[0]) < 1e-9 && Math.abs(Math.abs(hit.vy) - v[1]) < 1e-9);
  });
});
