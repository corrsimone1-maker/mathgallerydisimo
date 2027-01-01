/**
 * I 17 gruppi di simmetria del piano (posizioni generali delle International Tables, vol. A).
 * Ogni operazione [a, b, c, d, e, f] manda (x, y), coordinate nel reticolo, in (ax + by + c, dx + ey + f),
 * modulo le traslazioni intere.
 */

const parse = (text) =>
  text.split(' ').map((op) => {
    const row = (expression) => {
      const out = [0, 0, 0];
      for (const [, sign, term] of expression.matchAll(/([+-]?)(x|y|h)/g)) {
        const s = sign === '-' ? -1 : 1;
        if (term === 'x') out[0] += s;
        else if (term === 'y') out[1] += s;
        else out[2] += s / 2;
      }
      return out;
    };
    const [u, v] = op.split(',');
    return [...row(u), ...row(v)];
  });

/* «h» vale un mezzo */
const centred = (text) => `${text} ${text.split(' ').map((op) => op.split(',').map((e) => `${e}+h`).join(',')).join(' ')}`;

const P2MM = 'x,y -x,-y -x,y x,-y';
const P4 = 'x,y -x,-y -y,x y,-x';
const P3 = 'x,y -y,x-y -x+y,-x';
const P6 = `${P3} -x,-y y,-x+y x-y,x`;

const LATTICES = {
  oblique: [[1, 0], [0.32, 0.86]],
  rectangular: [[1, 0], [0, 0.78]],
  centred: [[1.25, 0], [0, 0.9]],
  square: [[1, 0], [0, 1]],
  hexagonal: [[1, 0], [-0.5, Math.sqrt(3) / 2]],
};

/* nome, simbolo di Conway, reticolo, operazioni */
export const GROUPS = [
  ['p1', 'o', 'oblique', 'x,y'],
  ['p2', '2222', 'oblique', 'x,y -x,-y'],
  ['pm', '**', 'rectangular', 'x,y -x,y'],
  ['pg', '××', 'rectangular', 'x,y -x,y+h'],
  ['cm', '*×', 'centred', centred('x,y -x,y')],
  ['pmm', '*2222', 'rectangular', P2MM],
  ['pmg', '22*', 'rectangular', 'x,y -x,-y -x+h,y x+h,-y'],
  ['pgg', '22×', 'rectangular', 'x,y -x,-y -x+h,y+h x+h,-y+h'],
  ['cmm', '2*22', 'centred', centred(P2MM)],
  ['p4', '442', 'square', P4],
  ['p4m', '*442', 'square', `${P4} -x,y x,-y y,x -y,-x`],
  ['p4g', '4*2', 'square', `${P4} -x+h,y+h x+h,-y+h y+h,x+h -y+h,-x+h`],
  ['p3', '333', 'hexagonal', P3],
  ['p3m1', '*333', 'hexagonal', `${P3} -y,-x -x+y,y x,x-y`],
  ['p31m', '3*3', 'hexagonal', `${P3} y,x x-y,-y -x,-x+y`],
  ['p6', '632', 'hexagonal', P6],
  ['p6m', '*632', 'hexagonal', `${P6} -y,-x -x+y,y x,x-y y,x x-y,-y -x,-x+y`],
].map(([name, orbifold, lattice, ops]) => ({ name, orbifold, basis: LATTICES[lattice], ops: parse(ops) }));

export const act = ([a, b, c, d, e, f], [x, y]) => [a * x + b * y + c, d * x + e * y + f];

/** Da coordinate nel reticolo a coordinate del piano, e ritorno. */
export const toPlane = ([a, b], [x, y]) => [a[0] * x + b[0] * y, a[1] * x + b[1] * y];
export function toLattice([a, b], [u, v]) {
  const det = a[0] * b[1] - b[0] * a[1];
  return [(b[1] * u - b[0] * v) / det, (a[0] * v - a[1] * u) / det];
}
