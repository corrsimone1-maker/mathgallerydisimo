// node --test tests/lbm.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow, step, createProbe } from '../src/fluids/lbm.js';

function run(Re, steps) {
  const flow = createFlow({ Re });
  const probe = createProbe(flow);
  for (let i = 0; i < steps; i++) {
    step(flow);
    probe.sample();
  }
  return { flow, probe };
}

test('a Re = 30 la scia resta ferma', () => {
  assert.equal(run(30, 6000).probe.strouhal(), null);
});

test('a Re = 100 si staccano vortici con St vicino a 0,18', () => {
  const { flow, probe } = run(100, 9000);
  const St = probe.strouhal();
  assert.ok(St > 0.16 && St < 0.2, `${St}`);
  assert.ok(flow.ux.every(Number.isFinite));
});
