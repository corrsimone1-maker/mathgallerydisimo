import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEIGHT, SIERPINSKI, CARPET, FERN, PENTAGON, PENTA_RATIO, GAMES, words, apply, compose, similarity, koch, cantor, choose } from '../src/fractals/fractals.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const area = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
const perimeter = (p) => p.reduce((s, [x, y], i) => s + Math.hypot(p[(i + 1) % p.length][0] - x, p[(i + 1) % p.length][1] - y), 0);

test('fiocco di Koch: perimetro (4/3)ⁿ e area che tende a 8/5', () => {
  for (let n = 0; n <= 5; n++) {
    const p = koch(n);
    assert.equal(p.length, 3 * 4 ** n);
    close(perimeter(p), 3 * (4 / 3) ** n, 1e-9);
    close(area(p) / (HEIGHT / 2), 1 + 0.6 * (1 - (4 / 9) ** n), 1e-9);
  }
});

test('Cantor: 2ⁿ intervalli di lunghezza totale (2/3)ⁿ', () => {
  const c = cantor(6);
  assert.equal(c.length, 64);
  close(c.reduce((s, [a, b]) => s + b - a, 0), (2 / 3) ** 6);
});

test('numero di pezzi e composizione delle mappe', () => {
  assert.equal(words(SIERPINSKI, 4).length, 81);
  assert.equal(words(CARPET, 3).length, 512);
  const [f, g] = [FERN[1], FERN[3]];
  apply(compose(f, g), [0.3, 2]).forEach((v, i) => close(v, apply(f, apply(g, [0.3, 2]))[i]));
});

test('dimensioni di autosomiglianza', () => {
  close(similarity(3, 1 / 2), 1.5849625007, 1e-9);
  close(similarity(4, 1 / 3), 1.2618595071, 1e-9);
  close(similarity(5, PENTA_RATIO), 1.672, 1e-3);
  close(similarity(4, 1 / 2), 2);
});

test('nel pentagono le copie vicine si toccano senza sovrapporsi', () => {
  // le copie attorno a due vertici consecutivi hanno un solo punto in comune lungo il lato
  const images = GAMES.pentagon.maps.map((f) => PENTAGON.map((v) => apply(f, v)));
  const [a, b] = [images[0], images[1]];
  const shortest = Math.min(...a.flatMap(([x, y]) => b.map(([u, v]) => Math.hypot(x - u, y - v))));
  close(shortest, 0, 1e-9);
});

test('il gioco del caos si avvicina all’attrattore dimezzando la distanza', () => {
  // distanza dal triangolo pieno, che contiene Sierpiński: il punto entra nel riquadro e ci resta
  let p = [20, -7];
  for (let n = 0; n < 40; n++) p = apply(SIERPINSKI[n % 3], p);
  assert.ok(p[0] > -1e-9 && p[0] < 1 + 1e-9 && p[1] > -1e-9 && p[1] < HEIGHT + 1e-9);
});

test('la felce resta nel suo riquadro e le mappe seguono i pesi', () => {
  const game = GAMES.fern;
  let seed = 5;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let p = [0, 0];
  const counts = [0, 0, 0, 0];
  for (let n = 0; n < 40000; n++) {
    const i = choose(game, random());
    counts[i] += 1;
    p = apply(game.maps[i], p);
    const [x0, x1, y0, y1] = game.box;
    assert.ok(p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1, `fuori: ${p}`);
  }
  close(counts[1] / 40000, 0.85, 0.01);
  assert.equal(choose(game, 0.999999), 3);
});
