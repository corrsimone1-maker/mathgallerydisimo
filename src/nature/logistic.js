/** La mappa logistica x′ = r x (1 − x): la popolazione dell’anno dopo, in frazione del massimo. */

export const next = (r, x) => r * x * (1 - x);

export function series(r, x0, n) {
  const out = [x0];
  for (let i = 1; i < n; i++) out.push(next(r, out[i - 1]));
  return out;
}

/** Il periodo dell’orbita a cui si tende da x = 0,5 (0 se non se ne trova uno fino a `max`). */
export function period(r, max = 64, transient = 20000) {
  let x = 0.5;
  for (let i = 0; i < transient; i++) x = next(r, x);
  let y = x;
  for (let p = 1; p <= max; p++) {
    y = next(r, y);
    if (Math.abs(y - x) < 1e-5) return p;
  }
  return 0;
}

/** I valori visitati a regime, per disegnare una colonna del diagramma. */
export function attractor(r, count, transient = 500) {
  let x = 0.5;
  for (let i = 0; i < transient; i++) x = next(r, x);
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) out[i] = x = next(r, x);
  return out;
}

/** Soglie note: prima e seconda biforcazione, accumulo, nascita del periodo 3. */
export const THRESHOLDS = { two: 3, four: 1 + Math.sqrt(6), chaos: 3.5699456, three: 1 + Math.sqrt(8) };
