/**
 * Parser di equazioni F(x,y,z) = 0.
 *
 * Catena: sorgente → token → AST → derivazione simbolica → { GLSL ES 1.00, closure JS, HTML }.
 * Lo stesso AST alimenta lo shader, i controlli numerici in JS e la formula mostrata a schermo,
 * così le tre cose non possono divergere.
 */

export class ParseError extends Error {
  constructor(message, position = null) {
    super(message);
    this.name = 'ParseError';
    this.position = position;
  }
}

const FUNCTIONS = ['sqrt', 'sin', 'cos', 'tan', 'exp', 'log', 'abs', 'ln'];
const CONSTANTS = { pi: Math.PI, e: Math.E };
const VARIABLES = ['x', 'y', 'z'];
const PARAMETERS = ['a', 'b', 'c'];
/* valori «generici», distinti, per stimare il grado senza cancellazioni accidentali */
const GENERIC = { a: 0.7391, b: 1.2917, c: 0.5831 };
const MAX_NODES = 1500;
const MAX_EXPONENT = 32;

/* ───────────────────────── Lexer ───────────────────────── */

function normalise(source) {
  return source
    .replace(/[−–]/g, '-')
    .replace(/[·×⋅∙]/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/⁶/g, '^6')
    .replace(/π/g, 'pi')
    .replace(/\*\*/g, '^')
    .replace(/(\d),(\d)/g, '$1.$2');
}

export function tokenize(source) {
  const s = normalise(source);
  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      const match = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
      if (!match) throw new ParseError(`Numero non valido in posizione ${i + 1}.`, i);
      tokens.push({ type: 'num', value: Number(match[0]), position: i });
      i += match[0].length;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      const rest = s.slice(i).toLowerCase();
      const fn = FUNCTIONS.find((name) => rest.startsWith(name));
      if (fn) {
        tokens.push({ type: 'fn', value: fn === 'ln' ? 'log' : fn, position: i });
        i += fn.length;
        continue;
      }
      if (rest.startsWith('pi')) {
        tokens.push({ type: 'const', value: 'pi', position: i });
        i += 2;
        continue;
      }
      const letter = ch.toLowerCase();
      if (VARIABLES.includes(letter)) tokens.push({ type: 'var', value: letter, position: i });
      else if (PARAMETERS.includes(letter)) tokens.push({ type: 'par', value: letter, position: i });
      else if (letter === 'e') tokens.push({ type: 'const', value: 'e', position: i });
      else throw new ParseError(`Simbolo «${ch}» non riconosciuto. Usa x, y, z e i parametri a, b, c.`, i);
      i++;
      continue;
    }
    if ('+-*/^()='.includes(ch)) {
      tokens.push({ type: ch, position: i });
      i++;
      continue;
    }
    throw new ParseError(`Carattere «${ch}» non ammesso.`, i);
  }
  return tokens;
}

/* ───────────────────────── Costruttori AST (con semplificazione) ───────────────────────── */

export const num = (v) => ({ t: 'num', v });
const isNum = (n, v) => n.t === 'num' && (v === undefined || n.v === v);

export function add(a, b) {
  if (isNum(a) && isNum(b)) return num(a.v + b.v);
  if (isNum(a, 0)) return b;
  if (isNum(b, 0)) return a;
  if (b.t === 'neg') return sub(a, b.a);
  return { t: 'add', a, b };
}
export function sub(a, b) {
  if (isNum(a) && isNum(b)) return num(a.v - b.v);
  if (isNum(b, 0)) return a;
  if (isNum(a, 0)) return neg(b);
  if (b.t === 'neg') return add(a, b.a);
  return { t: 'sub', a, b };
}
export function neg(a) {
  if (isNum(a)) return num(-a.v);
  if (a.t === 'neg') return a.a;
  return { t: 'neg', a };
}
export function mul(a, b) {
  if (isNum(a) && isNum(b)) return num(a.v * b.v);
  if (isNum(a, 0) || isNum(b, 0)) return num(0);
  if (isNum(a, 1)) return b;
  if (isNum(b, 1)) return a;
  if (isNum(a, -1)) return neg(b);
  if (isNum(b, -1)) return neg(a);
  if (a.t === 'neg') return neg(mul(a.a, b));
  if (b.t === 'neg') return neg(mul(a, b.a));
  return { t: 'mul', a, b };
}
export function div(a, b) {
  if (isNum(b, 0)) throw new ParseError('Divisione per zero nell’equazione.');
  if (isNum(a) && isNum(b)) return num(a.v / b.v);
  if (isNum(a, 0)) return num(0);
  if (isNum(b, 1)) return a;
  return { t: 'div', a, b };
}
export function pow(a, b) {
  if (isNum(b, 0)) return num(1);
  if (isNum(b, 1)) return a;
  if (isNum(a) && isNum(b)) {
    const v = Math.pow(a.v, b.v);
    if (Number.isFinite(v)) return num(v);
  }
  return { t: 'pow', a, b };
}
const fnNode = (f, a) => ({ t: 'fn', f, a });

/* ───────────────────────── Parser ricorsivo discendente ───────────────────────── */

export function parseExpression(tokens) {
  let index = 0;
  let depth = 0;
  const peek = () => tokens[index];
  const next = () => tokens[index++];

  function expression() {
    let node = term();
    while (peek() && (peek().type === '+' || peek().type === '-')) {
      const op = next().type;
      const right = term();
      node = op === '+' ? add(node, right) : sub(node, right);
    }
    return node;
  }

  const startsFactor = (tok) => tok && ['num', 'var', 'par', 'const', 'fn', '('].includes(tok.type);

  function term() {
    let node = unary();
    for (;;) {
      const tok = peek();
      if (tok && (tok.type === '*' || tok.type === '/')) {
        next();
        const right = unary();
        node = tok.type === '*' ? mul(node, right) : div(node, right);
      } else if (startsFactor(tok)) {
        // moltiplicazione implicita: 2xy, x(y+z), (x+1)(y-1)
        node = mul(node, power());
      } else {
        return node;
      }
    }
  }

  function unary() {
    if (peek() && peek().type === '-') { next(); return neg(unary()); }
    if (peek() && peek().type === '+') { next(); return unary(); }
    return power();
  }

  function power() {
    const base = atom();
    if (peek() && peek().type === '^') {
      next();
      return pow(base, unary()); // associativa a destra
    }
    return base;
  }

  function atom() {
    const tok = next();
    if (!tok) throw new ParseError('L’espressione termina troppo presto: manca un termine.');
    if (tok.type === 'num') return num(tok.value);
    if (tok.type === 'var') return { t: 'var', n: tok.value };
    if (tok.type === 'par') return { t: 'par', n: tok.value };
    if (tok.type === 'const') return num(CONSTANTS[tok.value]);
    if (tok.type === 'fn') {
      if (!peek() || peek().type !== '(') throw new ParseError(`Dopo «${tok.value}» serve una parentesi: ${tok.value}(…).`, tok.position);
      return fnNode(tok.value, atom());
    }
    if (tok.type === '(') {
      if (++depth > 40) throw new ParseError('Troppe parentesi annidate.', tok.position);
      const inner = expression();
      const close = next();
      if (!close || close.type !== ')') throw new ParseError('Parentesi aperta e mai chiusa.', tok.position);
      depth--;
      return inner;
    }
    throw new ParseError(`«${tok.type}» inatteso in posizione ${tok.position + 1}.`, tok.position);
  }

  const node = expression();
  if (index < tokens.length) {
    const tok = tokens[index];
    throw new ParseError(tok.type === ')' ? 'Parentesi chiusa senza apertura.' : `Simbolo inatteso in posizione ${tok.position + 1}.`, tok.position);
  }
  return node;
}

/** Divide «L = R» e restituisce { left, right, F = L − R }. Senza «=» si intende F = 0. */
export function parseEquation(source) {
  if (!source || !source.trim()) throw new ParseError('Scrivi un’equazione, per esempio x^2 + y^2 - z^2 = 1.');
  if (source.length > 600) throw new ParseError('Equazione troppo lunga (massimo 600 caratteri).');
  const tokens = tokenize(source);
  const equals = tokens.map((t, i) => (t.type === '=' ? i : -1)).filter((i) => i >= 0);
  if (equals.length > 1) throw new ParseError('C’è più di un segno «=».');
  if (equals.length === 0) {
    const left = parseExpression(tokens);
    return { left, right: num(0), F: left };
  }
  const k = equals[0];
  if (k === 0 || k === tokens.length - 1) throw new ParseError('Serve un’espressione da entrambi i lati di «=».');
  const left = parseExpression(tokens.slice(0, k));
  const right = parseExpression(tokens.slice(k + 1));
  return { left, right, F: sub(left, right) };
}

/* ───────────────────────── Analisi ───────────────────────── */

export function walk(node, visit) {
  visit(node);
  if (node.a) walk(node.a, visit);
  if (node.b) walk(node.b, visit);
}

export function contains(node, names) {
  let found = false;
  walk(node, (n) => { if ((n.t === 'var' || n.t === 'par') && names.includes(n.n)) found = true; });
  return found;
}

/* ───────────────────────── Derivazione simbolica ───────────────────────── */

export function derive(node, v) {
  switch (node.t) {
    case 'num':
    case 'par':
      return num(0);
    case 'var':
      return num(node.n === v ? 1 : 0);
    case 'neg':
      return neg(derive(node.a, v));
    case 'add':
      return add(derive(node.a, v), derive(node.b, v));
    case 'sub':
      return sub(derive(node.a, v), derive(node.b, v));
    case 'mul':
      return add(mul(derive(node.a, v), node.b), mul(node.a, derive(node.b, v)));
    case 'div': {
      const da = derive(node.a, v);
      const db = derive(node.b, v);
      if (isNum(db, 0)) return div(da, node.b);
      return div(sub(mul(da, node.b), mul(node.a, db)), pow(node.b, num(2)));
    }
    case 'pow': {
      const du = derive(node.a, v);
      const dw = derive(node.b, v);
      if (isNum(dw, 0)) {
        if (isNum(du, 0)) return num(0);
        return mul(mul(node.b, pow(node.a, sub(node.b, num(1)))), du);
      }
      // d(u^w) = u^w (w' log u + w u'/u), valida per u > 0
      return mul(node, add(mul(dw, fnNode('log', node.a)), div(mul(node.b, du), node.a)));
    }
    case 'fn': {
      const u = node.a;
      const du = derive(u, v);
      if (isNum(du, 0)) return num(0);
      switch (node.f) {
        case 'sin': return mul(fnNode('cos', u), du);
        case 'cos': return neg(mul(fnNode('sin', u), du));
        case 'tan': return div(du, pow(fnNode('cos', u), num(2)));
        case 'exp': return mul(node, du);
        case 'log': return div(du, u);
        case 'sqrt': return div(du, mul(num(2), node));
        case 'abs': return mul(fnNode('sign', u), du);
        case 'sign': return num(0);
        default: throw new ParseError(`Funzione «${node.f}» non derivabile.`);
      }
    }
    default:
      throw new ParseError('Nodo sconosciuto.');
  }
}

/* ───────────────────────── Grado polinomiale (espansione esatta in monomi) ───────────────────────── */

/**
 * Restituisce il grado in (x,y,z) se F è un polinomio, altrimenti null.
 * I termini che si cancellano identicamente non contano.
 */
export function polynomialDegree(node) {
  const LIMIT = 4000;
  const combine = (p, q, sign) => {
    const out = new Map(p);
    for (const [k, v] of q) out.set(k, (out.get(k) || 0) + sign * v);
    return out;
  };
  const times = (p, q) => {
    if (p.size * q.size > LIMIT * 4) throw new Error('troppo grande');
    const out = new Map();
    for (const [k1, v1] of p) {
      const e1 = k1.split(',').map(Number);
      for (const [k2, v2] of q) {
        const e2 = k2.split(',').map(Number);
        const key = e1.map((e, i) => e + e2[i]).join(',');
        out.set(key, (out.get(key) || 0) + v1 * v2);
      }
    }
    if (out.size > LIMIT) throw new Error('troppo grande');
    return out;
  };
  const expand = (n) => {
    switch (n.t) {
      case 'num': return new Map([['0,0,0', n.v]]);
      case 'var': return new Map([[VARIABLES.map((v) => (v === n.n ? 1 : 0)).join(','), 1]]);
      case 'par': return new Map([['0,0,0', GENERIC[n.n]]]);
      case 'neg': return combine(new Map(), expand(n.a), -1);
      case 'add': return combine(expand(n.a), expand(n.b), 1);
      case 'sub': return combine(expand(n.a), expand(n.b), -1);
      case 'mul': return times(expand(n.a), expand(n.b));
      case 'div': {
        if (contains(n.b, VARIABLES)) throw new Error('non polinomiale');
        // denominatore che dipende al più dal parametro: valutato in un valore generico
        const d = toFunction(n.b)(0, 0, 0, GENERIC);
        return times(expand(n.a), new Map([['0,0,0', 1 / d]]));
      }
      case 'pow': {
        if (n.b.t !== 'num' || !Number.isInteger(n.b.v) || n.b.v < 0 || n.b.v > MAX_EXPONENT) throw new Error('non polinomiale');
        const base = expand(n.a);
        let out = new Map([['0,0,0', 1]]);
        for (let i = 0; i < n.b.v; i++) out = times(out, base);
        return out;
      }
      default: throw new Error('non polinomiale');
    }
  };
  try {
    let degree = 0;
    for (const [key, value] of expand(node)) {
      if (Math.abs(value) < 1e-9) continue;
      const [i, j, k] = key.split(',').map(Number);
      degree = Math.max(degree, i + j + k);
    }
    return degree;
  } catch {
    return null;
  }
}

/* ───────────────────────── Generazione GLSL ES 1.00 ───────────────────────── */

export function glslNumber(v) {
  if (!Number.isFinite(v)) throw new ParseError('Costante numerica troppo grande.');
  let s = String(v);
  if (!/[.e]/.test(s)) s += '.0';
  return v < 0 ? `(${s})` : s;
}

/* Nelle closure f e grad l'ultimo argomento è un numero (vale per ogni parametro) o { a, b, c }. */

/** Potenza intera per quadrature successive: mai pow(), che è indefinita per base negativa. */
function integerPowerHelper(n) {
  const lines = [`float ip${n}(float u){`];
  const factors = [];
  let square = 'u';
  let bit = 1;
  while (bit <= n) {
    if (n & bit) factors.push(square);
    bit <<= 1;
    if (bit <= n) {
      lines.push(`  float u${bit} = ${square}*${square};`);
      square = `u${bit}`;
    }
  }
  lines.push(`  return ${factors.join('*')};`, '}');
  return lines.join('\n');
}

/** Funzioni protette: fuori dal dominio alzano gBad e il campione viene ignorato dal ray marcher. */
export const GLSL_PRELUDE = `
float sdiv(float a, float b){ if (abs(b) < 1e-12) { b = b < 0.0 ? -1e-12 : 1e-12; } return a / b; }
float slog(float a){ if (a <= 0.0) { gBad = 1.0; return 0.0; } return log(a); }
float ssqrt(float a){ if (a < 0.0) { gBad = 1.0; return 0.0; } return sqrt(a); }
float sexp(float a){ return exp(min(a, 40.0)); }
float spow(float a, float b){ if (a < 0.0 || (a == 0.0 && b <= 0.0)) { gBad = 1.0; return 0.0; } if (a == 0.0) return 0.0; return exp(min(b * log(a), 40.0)); }
`;

export function toGLSL(node, powers) {
  const g = (n) => toGLSL(n, powers);
  switch (node.t) {
    case 'num': return glslNumber(node.v);
    case 'var': return `p.${node.n}`;
    case 'par': return `u${node.n.toUpperCase()}`;
    case 'neg': return `(-${g(node.a)})`;
    case 'add': return `(${g(node.a)} + ${g(node.b)})`;
    case 'sub': return `(${g(node.a)} - ${g(node.b)})`;
    case 'mul': return `(${g(node.a)} * ${g(node.b)})`;
    case 'div': return `sdiv(${g(node.a)}, ${g(node.b)})`;
    case 'pow': {
      const e = node.b;
      if (e.t === 'num' && Number.isInteger(e.v) && Math.abs(e.v) <= MAX_EXPONENT) {
        if (e.v === 0) return '1.0';
        const n = Math.abs(e.v);
        if (n > 1) powers.add(n);
        const positive = n === 1 ? g(node.a) : `ip${n}(${g(node.a)})`;
        return e.v > 0 ? positive : `sdiv(1.0, ${positive})`;
      }
      if (e.t === 'num' && Number.isInteger(e.v)) throw new ParseError(`Esponente troppo grande: il massimo è ${MAX_EXPONENT}.`);
      return `spow(${g(node.a)}, ${g(e)})`;
    }
    case 'fn': {
      const names = { log: 'slog', sqrt: 'ssqrt', exp: 'sexp' };
      return `${names[node.f] || node.f}(${g(node.a)})`;
    }
    default: throw new ParseError('Nodo sconosciuto.');
  }
}

/* ───────────────────────── Valutazione in JS (senza eval) ───────────────────────── */

export function toFunction(node) {
  switch (node.t) {
    case 'num': { const v = node.v; return () => v; }
    case 'var': return node.n === 'x' ? (x) => x : node.n === 'y' ? (x, y) => y : (x, y, z) => z;
    case 'par': { const name = node.n; return (x, y, z, q) => (typeof q === 'number' ? q : q[name]); }
    default: break;
  }
  const a = toFunction(node.a);
  if (node.t === 'neg') return (x, y, z, c) => -a(x, y, z, c);
  if (node.t === 'fn') {
    const f = Math[node.f];
    return (x, y, z, c) => f(a(x, y, z, c));
  }
  const b = toFunction(node.b);
  switch (node.t) {
    case 'add': return (x, y, z, c) => a(x, y, z, c) + b(x, y, z, c);
    case 'sub': return (x, y, z, c) => a(x, y, z, c) - b(x, y, z, c);
    case 'mul': return (x, y, z, c) => a(x, y, z, c) * b(x, y, z, c);
    case 'div': return (x, y, z, c) => a(x, y, z, c) / b(x, y, z, c);
    case 'pow': return (x, y, z, c) => Math.pow(a(x, y, z, c), b(x, y, z, c));
    default: throw new ParseError('Nodo sconosciuto.');
  }
}

/* ───────────────────────── Formula leggibile ───────────────────────── */

const PRECEDENCE = { add: 1, sub: 1, neg: 2, mul: 3, div: 3, pow: 5 };

function formatNumber(v) {
  if (Math.abs(v - Math.PI) < 1e-12) return 'π';
  if (Math.abs(v - Math.E) < 1e-12) return '<i>e</i>';
  return String(Number(v.toPrecision(6))).replace('-', '−');
}

export function toHTML(node, parent = 0) {
  const own = PRECEDENCE[node.t] || 9;
  let out;
  switch (node.t) {
    case 'num': out = formatNumber(node.v); break;
    case 'var':
    case 'par': out = `<i>${node.n}</i>`; break;
    case 'neg': out = `−${toHTML(node.a, 3)}`; break;
    case 'add': out = `${toHTML(node.a, 1)} + ${toHTML(node.b, 1)}`; break;
    case 'sub': out = `${toHTML(node.a, 1)} − ${toHTML(node.b, 2)}`; break;
    case 'mul': {
      const left = toHTML(node.a, 3);
      const right = toHTML(node.b, 3);
      const dot = /^[\d−]/.test(right) ? '·' : '\u2009';
      out = `${left}${dot}${right}`;
      break;
    }
    case 'div': out = `${toHTML(node.a, 3)}/${toHTML(node.b, 4)}`; break;
    case 'pow': out = `${toHTML(node.a, 6)}<sup>${toHTML(node.b, 0)}</sup>`; break;
    case 'fn': out = `${node.f}(${toHTML(node.a, 0)})`; break;
    default: out = '?';
  }
  return own < parent ? `(${out})` : out;
}

/* ───────────────────────── Compilazione completa ───────────────────────── */

export function compileEquation(source) {
  const { left, right, F } = parseEquation(source);

  let size = 0;
  walk(F, () => { size++; });
  if (size > MAX_NODES) throw new ParseError('Espressione troppo complessa per lo shader.');
  if (!contains(F, VARIABLES)) throw new ParseError('L’equazione deve contenere almeno una tra x, y, z.');

  const parameters = new Set();
  walk(F, (n) => { if (n.t === 'par') parameters.add(n.n); });

  const gradient = VARIABLES.map((v) => derive(F, v));
  const powers = new Set();
  const body = toGLSL(F, powers);
  const grads = gradient.map((g) => toGLSL(g, powers));
  if (body.length + grads.join('').length > 24000) throw new ParseError('Le derivate risultano troppo lunghe per lo shader.');

  const glsl = [
    GLSL_PRELUDE,
    ...[...powers].sort((a, b) => a - b).map(integerPowerHelper),
    `float F(vec3 p){ return ${body}; }`,
    `vec3 G(vec3 p){ return vec3(${grads.join(',\n  ')}); }`,
  ].join('\n');

  const fx = toFunction(F);
  const [gx, gy, gz] = gradient.map(toFunction);

  return {
    source,
    ast: F,
    gradientAst: gradient,
    params: [...parameters].sort(),
    degree: polynomialDegree(F),
    glsl,
    f: (x, y, z, c = 0) => fx(x, y, z, c),
    grad: (x, y, z, c = 0) => [gx(x, y, z, c), gy(x, y, z, c), gz(x, y, z, c)],
    html: `${toHTML(left)} = ${toHTML(right)}`,
  };
}
