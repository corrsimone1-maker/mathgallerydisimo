import test from 'node:test';
import assert from 'node:assert/strict';
import { CRITICAL, maxEccentricity, solve, eccentricity } from '../src/celestial/kozai.js';

const invariants = ([jx, jy, jz, ex, ey, ez]) => [
  jx * jx + jy * jy + jz * jz + ex * ex + ey * ey + ez * ez,
  jx * ex + jy * ey + jz * ez,
  jz,
  -6 * (ex * ex + ey * ey + ez * ez) - 3 * jz * jz + 15 * ez * ez,
];

test('angolo critico', () => assert.ok(Math.abs(CRITICAL - 39.2315) < 1e-3));

test('si conservano vincoli, componente verticale del momento ed energia', () => {
  const samples = solve(70, 30);
  const start = invariants(samples[0]);
  for (const s of samples) invariants(s).forEach((v, i) => assert.ok(Math.abs(v - start[i]) < 1e-6, `invariante ${i}`));
});

test('sopra l’angolo critico l’eccentricità arriva al massimo previsto, sotto resta piccola', () => {
  for (const i0 of [50, 65, 80]) {
    const max = Math.max(...solve(i0, 30).map(eccentricity));
    assert.ok(Math.abs(max - maxEccentricity(i0)) < 0.005, `${i0}: ${max} contro ${maxEccentricity(i0)}`);
  }
  assert.ok(Math.max(...solve(30, 30).map(eccentricity)) < 0.03);
});
