/**
 * Tastierino per scrivere le equazioni, sul modello di quello di GeoGebra.
 * La logica di inserimento (applyKey) è pura, così si controlla con i test; la classe Keypad
 * la collega alla casella di testo e, mentre è aperto, tiene giù la tastiera di sistema.
 */

const variable = (v) => ({ label: v, insert: v, kind: 'var' });
const digit = (d) => ({ label: d, insert: d, kind: 'digit' });
const symbol = (label, insert = label, name) => ({ label, insert, name });
const fn = (label, name = label) => ({ label, insert: `${name}()`, back: 1, kind: 'fn', name: label });

export const KEYS = [
  variable('x'), variable('y'), variable('z'), digit('7'), digit('8'), digit('9'), symbol('÷', '/', 'diviso'),
  variable('a'), variable('b'), variable('c'), digit('4'), digit('5'), digit('6'), symbol('×', '*', 'per'),
  symbol('□²', '^2', 'al quadrato'), symbol('^', '^', 'elevato a'), { ...fn('√', 'sqrt'), name: 'radice quadrata' }, digit('1'), digit('2'), digit('3'), symbol('−', '-', 'meno'),
  symbol('('), symbol(')'), symbol('='), digit('0'), symbol('.'), symbol('π', 'pi', 'pi greco'), symbol('+', '+', 'più'),
  fn('sin'), fn('cos'), fn('tan'), fn('exp'), fn('ln'), { ...fn('|□|', 'abs'), name: 'valore assoluto' }, symbol('e', 'e', 'numero di Nepero'),
  { label: '◀', action: 'left', name: 'cursore a sinistra' },
  { label: '▶', action: 'right', name: 'cursore a destra' },
  { label: '⌫', action: 'delete', name: 'cancella', wide: true },
  { label: 'Disegna', action: 'submit', name: 'disegna', wide: true, span: 3 },
];

/* ciò che si cancella in un colpo solo: nomi di funzione con la parentesi, e pi */
const UNITS = /(sqrt\(|sin\(|cos\(|tan\(|exp\(|abs\(|log\(|ln\(|pi)$/i;

/**
 * @param {{value: string, start: number, end: number}} state  testo e selezione
 * @param {object} key  una voce di KEYS
 * @returns {{value: string, start: number, end: number}}
 */
export function applyKey({ value, start, end }, key) {
  const at = (text, caret) => ({ value: text, start: caret, end: caret });
  const before = value.slice(0, start);
  const after = value.slice(end);
  if (key.insert) {
    // con del testo selezionato, una funzione o la parentesi aperta lo racchiudono
    const selected = value.slice(start, end);
    if (selected && key.back) {
      const text = `${key.insert.slice(0, -key.back)}${selected}${key.insert.slice(-key.back)}`;
      return at(before + text + after, start + text.length);
    }
    return at(before + key.insert + after, start + key.insert.length - (key.back || 0));
  }
  if (key.action === 'left') return at(value, start === end ? Math.max(0, start - 1) : start);
  if (key.action === 'right') return at(value, start === end ? Math.min(value.length, end + 1) : end);
  if (key.action === 'delete') {
    if (start !== end) return at(before + after, start);
    if (!start) return { value, start, end };
    const unit = before.match(UNITS)?.[0] ?? before.slice(-1);
    // «sin()» col cursore in mezzo se ne va intero, parentesi chiusa compresa
    const emptyCall = unit.length > 1 && unit.endsWith('(') && after.startsWith(')');
    return at(before.slice(0, -unit.length) + (emptyCall ? after.slice(1) : after), start - unit.length);
  }
  return { value, start, end };
}

export class Keypad {
  constructor({ input, panel, toggle, root, onSubmit }) {
    Object.assign(this, { input, panel, toggle, root, onSubmit });
    this.open = false;
    panel.replaceChildren(...KEYS.map((key) => this.button(key)));
    // il tocco sui tasti non deve togliere il cursore dalla casella
    panel.addEventListener('pointerdown', (e) => e.preventDefault());
    panel.addEventListener('mousedown', (e) => e.preventDefault());
    toggle.addEventListener('pointerdown', (e) => e.preventDefault());
    toggle.addEventListener('click', () => (this.open ? this.close() : this.show()));
  }

  button(key) {
    const button = document.createElement('button');
    button.type = 'button';
    const kind = key.kind || (key.action ? 'command' : 'symbol');
    button.className = `key key--${kind}${key.wide ? ' key--wide' : ''}`;
    if (key.span) button.style.gridColumn = `span ${key.span}`;
    button.textContent = key.label;
    if (key.name) button.setAttribute('aria-label', key.name);
    button.addEventListener('click', () => this.press(key));
    return button;
  }

  press(key) {
    if (key.action === 'submit') {
      this.onSubmit();
      return;
    }
    const { input } = this;
    const next = applyKey({ value: input.value, start: input.selectionStart, end: input.selectionEnd }, key);
    input.value = next.value;
    input.focus({ preventScroll: true });
    input.setSelectionRange(next.start, next.end);
  }

  show() {
    const { input } = this;
    this.open = true;
    // se la tastiera di sistema è già su, va tolto il fuoco prima di cambiare inputmode
    const [start, end] = document.activeElement === input ? [input.selectionStart, input.selectionEnd] : [input.value.length, input.value.length];
    input.blur();
    input.setAttribute('inputmode', 'none');
    input.focus({ preventScroll: true });
    input.setSelectionRange(start, end);
    this.sync();
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.input.blur();
    this.input.removeAttribute('inputmode');
    this.sync();
  }

  sync() {
    this.panel.hidden = !this.open;
    this.toggle.setAttribute('aria-expanded', String(this.open));
    this.root.classList.toggle('is-typing', this.open);
  }
}
