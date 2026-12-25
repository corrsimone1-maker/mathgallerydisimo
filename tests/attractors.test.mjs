// node --test tests/attractors.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ATTRACTORS, advance, shape, cloud, spread } from '../src/dynamics/attractors.js';

/* primo esponente di Lyapunov con due traiettorie rinormalizzate (Benettin) */
function lyapunov(system, time) {
  const p = [...system.start];
  for (let i = 0; i < 100 / system.h; i++) advance(system, p);
  const q = [p[0] + 1e-8, p[1], p[2]];
  let sum = 0;
  const steps = Math.round(time / system.h);
  for (let i = 1; i <= steps; i++) {
    advance(system, p);
    advance(system, q);
    const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    sum += Math.log(d / 1e-8);
    for (let k = 0; k < 3; k++) q[k] = p[k] + ((q[k] - p[k]) * 1e-8) / d;
  }
  return sum / (steps * system.h);
}

test('il primo esponente di Lyapunov è positivo e vicino al valore scritto nella scheda', () => {
  for (const [id, time] of [['lorenz', 300], ['thomas', 6000], ['aizawa', 1500]]) {
    const value = lyapunov(ATTRACTORS[id], time);
    const expected = ATTRACTORS[id].lyapunov;
    assert.ok(Math.abs(value - expected) < 0.2 * expected, `${id}: ${value}`);
  }
});

test('le orbite restano dentro l’inquadratura', () => {
  for (const system of Object.values(ATTRACTORS)) {
    for (const p of shape(system, 3000)) {
      assert.ok(Math.hypot(p[0] - system.center[0], p[1] - system.center[1], p[2] - system.center[2]) < 1.35 * system.radius, `${system.name} ${p}`);
    }
  }
});

test('la nuvola parte piccola e si apre fino alla taglia dell’attrattore', () => {
  for (const system of Object.values(ATTRACTORS)) {
    const points = cloud(shape(system, 1)[0], system.cloud);
    assert.equal(points.length, 150);
    assert.ok(spread(points) <= system.cloud);
    for (let i = 0; i < (25 * system.speed) / system.h; i++) points.forEach((p) => advance(system, p));
    assert.ok(spread(points) > 0.2 * system.radius, `${system.name}: ${spread(points)}`);
  }
});
