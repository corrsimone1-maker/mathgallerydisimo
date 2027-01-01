import test from 'node:test';
import assert from 'node:assert/strict';
import { greatCircle, greatDistance, rhumb, rhumbDistance, mercator, unwrap } from '../src/nature/geodesics.js';
import { LAND } from '../src/nature/land.js';

const ROME = [41.9, 12.5];
const NEW_YORK = [40.71, -74.01];

test('Roma–New York: le due distanze', () => {
  assert.ok(Math.abs(greatDistance(ROME, NEW_YORK) - 6890) < 25);
  assert.ok(rhumbDistance(ROME, NEW_YORK) > greatDistance(ROME, NEW_YORK) + 200);
});

test('il cerchio massimo sale a nord di entrambe le città', () => {
  const top = Math.max(...greatCircle(ROME, NEW_YORK).map((p) => p[0]));
  assert.ok(top > 50 && top < 54, String(top));
});

test('la rotta a bussola costante è una retta in Mercatore e resta fra le due latitudini', () => {
  const path = rhumb(ROME, NEW_YORK, 40);
  assert.ok(path.every((p) => p[0] <= ROME[0] + 1e-9 && p[0] >= NEW_YORK[0] - 1e-9));
  const slope = path.slice(1).map((p, i) => (mercator(p[0]) - mercator(path[i][0])) / (p[1] - path[i][1]));
  assert.ok(Math.max(...slope) - Math.min(...slope) < 1e-9);
});

test('lungo un meridiano e lungo l’equatore le due rotte coincidono', () => {
  for (const [a, b] of [[[10, 20], [60, 20]], [[0, -30], [0, 80]]]) assert.ok(Math.abs(greatDistance(a, b) - rhumbDistance(a, b)) < 1e-6);
});

test('le coste sono coordinate sensate', () => {
  assert.ok(LAND.length > 100);
  for (const ring of LAND) ring.forEach((v, i) => assert.ok(Math.abs(v) <= (i % 2 ? 900 : 1800)));
});

test('nessun contorno attraversa la carta, polo sud a parte', () => {
  for (const ring of LAND) {
    const flat = unwrap(Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i + 1] / 10, ring[2 * i] / 10]));
    flat.forEach(([lat, lon], i) => i && lat > -85 && assert.ok(Math.abs(lon - flat[i - 1][1]) <= 180));
  }
});
