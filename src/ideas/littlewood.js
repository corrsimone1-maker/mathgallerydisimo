/** Polinomi di Littlewood Σ aₖxᵏ con aₖ = ±1: radici, profondità delle serie e «draghi». */

/**
 * Metodo di Aberth–Ehrlich. a[k] è il coefficiente di xᵏ; re, im contengono la stima
 * iniziale e alla fine le radici. Dà vero se ha raggiunto la precisione.
 */
export function aberth(a, re, im, limit = 40, eps = 1e-6) {
  const n = a.length - 1;
  for (let it = 0; it < limit; it++) {
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const x = re[i];
      const y = im[i];
      /* p(z) e p'(z) con Horner */
      let pr = a[n];
      let pi = 0;
      let dr = 0;
      let di = 0;
      for (let k = n - 1; k >= 0; k--) {
        const t = dr * x - di * y + pr;
        di = dr * y + di * x + pi;
        dr = t;
        const u = pr * x - pi * y + a[k];
        pi = pr * y + pi * x;
        pr = u;
      }
      const d2 = dr * dr + di * di;
      /* passo di Newton p/p' … */
      let nr = d2 ? (pr * dr + pi * di) / d2 : 0;
      let ni = d2 ? (pi * dr - pr * di) / d2 : 0;
      /* … corretto dalla repulsione delle altre radici */
      let sr = 0;
      let si = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const u = x - re[j];
        const v = y - im[j];
        const m = u * u + v * v || 1e-12;
        sr += u / m;
        si -= v / m;
      }
      const qr = 1 - (nr * sr - ni * si);
      const qi = -(nr * si + ni * sr);
      const q2 = qr * qr + qi * qi || 1e-12;
      const wr = (nr * qr + ni * qi) / q2;
      const wi = (ni * qr - nr * qi) / q2;
      re[i] = x - wr;
      im[i] = y - wi;
      worst = Math.max(worst, wr * wr + wi * wi);
    }
    if (worst < eps * eps) return true;
  }
  return false;
}

/** Stime iniziali sparse su una circonferenza, non simmetriche rispetto all’asse reale. */
export function spread(re, im) {
  const n = re.length;
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n + 0.4;
    re[i] = 1.02 * Math.cos(t);
    im[i] = 1.02 * Math.sin(t);
  }
}

/**
 * Tutte le radici di grado n, un po’ alla volta. Per simmetria (x → −x, coniugio) si
 * fissano aₙ = aₙ₋₁ = 1 e si salva ogni radice nel primo quadrante. I segni restanti
 * si percorrono col codice di Gray: ogni polinomio differisce dal precedente in un solo
 * coefficiente, e le sue radici partono da quelle appena trovate.
 */
export class Cloud {
  constructor(n) {
    this.n = n;
    this.total = 2 ** (n - 1);
    this.done = 0;
    this.points = new Float32Array(2 * n * this.total);
    this.length = 0; // radici salvate
    this.a = new Float64Array(n + 1).fill(1);
    this.re = new Float64Array(n);
    this.im = new Float64Array(n);
    spread(this.re, this.im);
  }

  get complete() {
    return this.done === this.total;
  }

  work(ms) {
    const end = performance.now() + ms;
    const { n, a, re, im, points } = this;
    while (this.done < this.total) {
      if (this.done) a[31 - Math.clz32(this.done & -this.done)] *= -1;
      if (!aberth(a, re, im, 12, 1e-4)) {
        spread(re, im);
        aberth(a, re, im, 60, 1e-4);
      }
      for (let i = 0; i < n; i++) {
        points[2 * this.length] = Math.abs(re[i]);
        points[2 * this.length + 1] = Math.abs(im[i]);
        this.length++;
      }
      this.done++;
      if (!(this.done & 63) && performance.now() > end) break;
    }
  }
}

/**
 * Fin dove si riescono a scegliere i segni perché z possa ancora annullare la serie:
 * |Σₖ≤ₘ εₖzᵏ| ≤ |z|ᵐ⁺¹ / (1 − |z|). Se si arriva a `max`, z è (a quella precisione) uno
 * zero. Fuori dal disco si usa 1/z, che ha lo stesso comportamento.
 */
export function depth(x, y, max = 24, budget = 500) {
  const m2 = x * x + y * y;
  if (m2 > 1) return depth(x / m2, -y / m2, max, budget);
  const r = Math.min(Math.sqrt(m2), 0.97);
  if (r < 0.5) return 0;
  const powR = new Float64Array(max + 2);
  const powI = new Float64Array(max + 2);
  powR[0] = 1;
  for (let k = 1; k <= max; k++) {
    powR[k] = powR[k - 1] * x - powI[k - 1] * y;
    powI[k] = powR[k - 1] * y + powI[k - 1] * x;
  }
  let best = 0;
  let nodes = 0;
  const visit = (k, sr, si, size) => {
    if (k > best) best = k;
    if (k >= max || ++nodes > budget) return;
    const next = size * r; // |z|^(k+1)
    const bound = (next * r) / (1 - r);
    const ar = sr + powR[k + 1];
    const ai = si + powI[k + 1];
    const br = sr - powR[k + 1];
    const bi = si - powI[k + 1];
    const a = ar * ar + ai * ai;
    const b = br * br + bi * bi;
    const limit = bound * bound;
    /* prima il ramo che si avvicina di più allo zero */
    if (a < b) {
      if (a <= limit) visit(k + 1, ar, ai, next);
      if (best < max && b <= limit) visit(k + 1, br, bi, next);
    } else {
      if (b <= limit) visit(k + 1, br, bi, next);
      if (best < max && a <= limit) visit(k + 1, ar, ai, next);
    }
  };
  if (1 <= r / (1 - r)) visit(0, 1, 0, 1);
  return best;
}

/** Il drago di q: i valori Σₖ<ₙ εₖqᵏ per tutte le scelte dei segni. */
export function dragon(x, y, n = 15) {
  let points = new Float32Array(2);
  let pr = 1;
  let pi = 0;
  for (let k = 0; k < n; k++) {
    const next = new Float32Array(points.length * 2);
    for (let i = 0; i < points.length; i += 2) {
      next.set([points[i] + pr, points[i + 1] + pi], i);
      next.set([points[i] - pr, points[i + 1] - pi], points.length + i);
    }
    points = next;
    [pr, pi] = [pr * x - pi * y, pr * y + pi * x];
  }
  return points;
}
