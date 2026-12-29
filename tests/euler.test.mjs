import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INERTIA, energy, omega, rotate, step, upright, growthRate, polhode, separatrices } from '../src/tops/euler.js';

const close = (a, b, eps = 1e-8) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const run = (state, t, dt, see) => {
  for (let i = 0; i < Math.round(t / dt); i++) {
    state = step(state, dt);
    see?.(state);
  }
  return state;
};

test('energia, |M| e momento angolare nello spazio sono conservati', () => {
  const start = upright([0.5, 8, 0.7]);
  const space = rotate(start.q, start.M);
  [0, 0, Math.hypot(...start.M)].forEach((v, i) => close(space[i], v));
  const end = run(start, 12, 0.004);
  close(energy(end.M), energy(start.M), 1e-6);
  close(Math.hypot(...end.M), Math.hypot(...start.M), 1e-6);
  rotate(end.q, end.M).forEach((v, i) => close(v, space[i], 1e-6));
});

test('attorno all’asse intermedio ci si ribalta, attorno agli altri no', () => {
  for (const [axis, flips] of [[0, false], [1, true], [2, false]]) {
    const M = [0.02, 0.02, 0.02];
    M[axis] = 4;
    let lowest = 4;
    run(upright(M), 15, 0.004, (s) => (lowest = Math.min(lowest, s.M[axis])));
    assert.equal(lowest < -3.5, flips, `asse ${axis + 1}: minimo ${lowest}`);
  }
});

test('il tasso di instabilità è quello previsto', () => {
  const w = 3;
  const eps = 1e-6;
  const [a, b, c] = INERTIA;
  const rate = growthRate(w);
  /* direzione instabile: I₁ λ ω₁ = (I₂ − I₃) w ω₃ */
  const w3 = -(a * rate * eps) / ((c - b) * w);
  const end = run({ M: [a * eps, b * w, c * w3], q: [1, 0, 0, 0] }, 2, 0.002);
  close(Math.log(omega(end.M)[0] / eps) / 2, rate, 1e-4);
});

test('polodie e separatrici stanno sulla sfera al livello giusto', () => {
  const level = (m) => m.reduce((s, v, i) => s + (v * v) / INERTIA[i], 0);
  for (const h of [0.4, 0.45, 0.6, 0.9]) {
    for (const curve of polhode(h)) {
      for (const m of curve) {
        close(Math.hypot(...m), 1);
        close(level(m), h);
      }
    }
  }
  for (const curve of separatrices()) {
    for (const m of curve) {
      close(Math.hypot(...m), 1);
      close(level(m), 1 / INERTIA[1]);
    }
  }
});
