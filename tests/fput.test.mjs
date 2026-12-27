// node --test tests/fput.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { N, omega, createChain, advance, totalEnergy, modeEnergies, effectiveModes } from '../src/statmech/fput.js';

const sum = (a) => a.reduce((x, y) => x + y, 0);
const T1 = (2 * Math.PI) / omega(1);

test('senza non linearità la somma delle energie dei modi è l’energia totale, tutta nel modo scelto', () => {
  const chain = createChain({ mode: 3, amplitude: 0.7 });
  advance(chain, 2000);
  const E = modeEnergies(chain);
  assert.ok(Math.abs(sum(E) - totalEnergy(chain)) < 1e-10);
  assert.ok(E[2] / sum(E) > 0.99999);
});

test('l’energia non deriva', () => {
  for (const model of [{ alpha: 0.25, amplitude: 1 }, { beta: 0.25, amplitude: 12 }]) {
    const chain = createChain(model);
    const H = totalEnergy(chain);
    advance(chain, 200000);
    assert.ok(Math.abs(totalEnergy(chain) / H - 1) < 0.01);
  }
});

test('la ricorrenza del 1955: il modo 1 si svuota e verso 147 periodi si riprende il 98%', () => {
  const chain = createChain({ alpha: 0.25, amplitude: 1 });
  let lowest = 1;
  let back = 0;
  for (let t = 0; t < 160; t += 0.5) {
    advance(chain, Math.round((0.5 * T1) / 0.1));
    const E = modeEnergies(chain);
    const share = E[0] / sum(E);
    if (t < 100) lowest = Math.min(lowest, share);
    if (t > 130) back = Math.max(back, share);
  }
  assert.ok(lowest < 0.1, `${lowest}`);
  assert.ok(back > 0.97, `${back}`);
});

test('β oltre la soglia: in media quasi tutti i modi sono accesi', () => {
  const chain = createChain({ beta: 0.25, amplitude: 12 });
  const average = new Float64Array(N);
  for (let i = 0; i < 1000; i++) {
    advance(chain, Math.round(T1 / 0.1));
    if (i >= 500) modeEnergies(chain).forEach((e, k) => { average[k] += e; });
  }
  assert.ok(effectiveModes(average) > 28, `${effectiveModes(average)}`);
});
