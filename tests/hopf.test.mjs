import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fibre, hopf, turn, stereographic, circle, linking } from '../src/fractals/hopf.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('tutta la fibra sta su S³ e va nello stesso punto di S²', () => {
  for (const [theta, phi] of [[0.4, 0.2], [1.57, 3], [2.8, -1]]) {
    const point = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
    for (let t = 0; t < 7; t += 0.9) {
      const x = fibre(theta, phi, t);
      close(Math.hypot(...x), 1);
      hopf(x).forEach((v, i) => close(v, point[i]));
      close(Math.hypot(...turn(x, 1.3)), 1);
    }
  }
});

test('la proiezione stereografica lascia ferma la sfera equatoriale', () => {
  assert.deepEqual(stereographic([1, 0, 0, 0]), [1, 0, 0]);
  assert.deepEqual(stereographic([0, 0, 0, -1]), [0, 0, 0]);
});

test('due fibre qualunque sono concatenate una volta, sempre con lo stesso verso', () => {
  const links = [
    linking(circle(1.2, 0.3), circle(2, 3.4)),
    linking(circle(0.8, 0), circle(0.8, 1)),
    linking(circle(1.2, 0.3, 0.7), circle(2, 3.4, 0.7)),
  ];
  for (const l of links) close(Math.abs(l), 1, 0.05);
  assert.equal(new Set(links.map(Math.sign)).size, 1);
});
