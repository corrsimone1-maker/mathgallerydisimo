import test from 'node:test';
import assert from 'node:assert/strict';
import { gap, frequency, noteName } from '../src/nature/fifths.js';

test('il comma pitagorico vale 23,46 cent', () => assert.ok(Math.abs(gap(12) - 23.46) < 0.005));

test('i primati di avvicinamento sono a 1, 2, 5, 12, 41, 53 quinte', () => {
  const records = [];
  let best = Infinity;
  for (let k = 1; k <= 60; k++) {
    if (Math.abs(gap(k)) < best) {
      best = Math.abs(gap(k));
      records.push(k);
    }
  }
  assert.deepEqual(records, [1, 2, 5, 12, 41, 53]);
});

test('dopo dodici quinte si battono circa sei volte al secondo', () => assert.ok(Math.abs(frequency(12) - frequency(0) - 6) < 0.01));

test('i nomi delle note', () => assert.deepEqual([0, 3, 7, 12].map(noteName), ['La', 'Fa♯', 'La♯', 'Sol♯♯']));
