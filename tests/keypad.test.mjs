// node --test tests/keypad.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, applyKey } from '../src/surfaces/keypad.js';
import { compileEquation } from '../src/surfaces/parser.js';

const key = (label) => KEYS.find((k) => k.label === label);
const type = (labels, state = { value: '', start: 0, end: 0 }) => labels.reduce((s, l) => applyKey(s, key(l)), state);

test('si scrive una sfera e il parser la legge', () => {
  const s = type(['x', '□²', '+', 'y', '□²', '+', 'z', '□²', '=', '4']);
  assert.equal(s.value, 'x^2+y^2+z^2=4');
  assert.equal(compileEquation(s.value).f(2, 0, 0), 0);
});

test('le funzioni lasciano il cursore fra le parentesi', () => {
  const s = type(['sin', 'x', '▶', '+', '√', 'y']);
  assert.equal(s.value, 'sin(x)+sqrt(y)');
});

test('ogni tasto che inserisce produce testo valido per il parser', () => {
  for (const k of KEYS.filter((k) => k.kind === 'fn')) {
    assert.doesNotThrow(() => compileEquation(type([k.label, 'x']).value + '+1.5'), k.label);
  }
  assert.doesNotThrow(() => compileEquation(type(['(', 'x', '÷', '2', ')', '×', 'π', '−', 'e', '^', 'z', '.', '5']).value));
});

test('cancella: un carattere, un nome intero, una selezione', () => {
  assert.equal(type(['x', 'y', '⌫']).value, 'x');
  assert.equal(type(['x', '+', 'sin', '⌫']).value, 'x+');
  assert.equal(type(['π', '⌫']).value, '');
  assert.equal(applyKey({ value: 'sqrt(x)', start: 5, end: 5 }, key('⌫')).value, 'x)');
  assert.equal(applyKey({ value: 'x+y', start: 1, end: 3 }, key('⌫')).value, 'x');
  assert.equal(type(['⌫']).value, '');
});

test('con una selezione la funzione la racchiude', () => {
  assert.deepEqual(applyKey({ value: 'x+y', start: 0, end: 3 }, key('cos')), { value: 'cos(x+y)', start: 8, end: 8 });
});
