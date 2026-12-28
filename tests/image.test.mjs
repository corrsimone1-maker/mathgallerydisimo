import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scene, OPERATIONS, filter, SOBEL_X, svd, lowRank, DCT, HAAR, forward, backward, quantTable, LUMINANCE, compress, psnr } from '../src/computing/image.js';

const close = (a, b, eps = 1e-8) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const same = (a, b, eps = 1e-8) => a.forEach((v, i) => close(v, b[i], eps));

test('operazioni sulla griglia: rotazione = trasposta poi specchio', () => {
  const a = [1, 2, 3, 4];
  assert.deepEqual(OPERATIONS.rotate(a, 2), [3, 1, 4, 2]);
  assert.deepEqual(OPERATIONS.mirror(OPERATIONS.transpose(a, 2), 2), OPERATIONS.rotate(a, 2));
  let b = a;
  for (let k = 0; k < 4; k++) b = OPERATIONS.rotate(b, 2);
  assert.deepEqual(b, a);
});

test('filtri: identità, media su zona costante, Sobel su una rampa', () => {
  const ramp = Float64Array.from({ length: 36 }, (_, k) => 10 * (k % 6));
  same(filter(ramp, 6, [0, 0, 0, 0, 1, 0, 0, 0, 0]), ramp);
  const flat = new Float64Array(36).fill(80);
  same(filter(flat, 6, [1, 2, 1, 2, 4, 2, 1, 2, 1].map((v) => v / 16)), flat);
  close(filter(ramp, 6, SOBEL_X)[2 * 6 + 3], 80);
});

test('SVD: ricostruzione esatta, ortonormalità ed errore di Eckart–Young', () => {
  const n = 24;
  const a = scene(n);
  const d = svd(a, n, n);
  d.sigma.forEach((s, i) => i && assert.ok(s <= d.sigma[i - 1] + 1e-9));
  same(lowRank(d, n), a, 1e-6);
  for (let p = 0; p < 5; p++) {
    for (let q = 0; q < 5; q++) close(d.v[p].reduce((s, x, i) => s + x * d.v[q][i], 0), +(p === q), 1e-9);
  }
  const k = 4;
  const error = Math.hypot(...lowRank(d, k).map((v, i) => v - a[i]));
  close(error, Math.hypot(...d.sigma.slice(k)), 1e-6);
});

test('DCT e Haar sono ortogonali e invertibili', () => {
  for (const B of [DCT, HAAR]) {
    assert.equal(B.length, 8);
    for (let p = 0; p < 8; p++) for (let q = 0; q < 8; q++) close(B[p].reduce((s, x, i) => s + x * B[q][i], 0), +(p === q), 1e-12);
    const block = scene(8);
    same(backward(forward(block, B), B), block, 1e-9);
  }
});

test('tabella di quantizzazione e compressione', () => {
  assert.deepEqual(quantTable(50), LUMINANCE);
  assert.ok(quantTable(100).every((q) => q === 1));
  const n = 32;
  const a = scene(n);
  const [low, high] = [compress(a, n, 'jpeg', 10), compress(a, n, 'jpeg', 90)];
  assert.ok(low.kept < high.kept && psnr(a, low.image) < psnr(a, high.image));
  for (const mode of ['dct', 'haar']) {
    same(compress(a, n, mode, 64).image, a, 1e-9);
    assert.ok(compress(a, n, mode, 3).kept <= 3 * 16);
  }
});
