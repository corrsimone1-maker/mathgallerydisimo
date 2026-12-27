/**
 * Solitoni di Korteweg–de Vries.
 *  · due solitoni esatti (Hirota) di  u_t + 6 u u_x + u_xxx = 0;
 *  · l'esperimento di Zabusky–Kruskal  u_t + u u_x + δ² u_xxx = 0  su [0, 2) periodico,
 *    con metodo pseudo-spettrale e Runge–Kutta a fattore integrante.
 */
export const soliton = (k, x, t, x0 = 0) => {
  const c = Math.cosh((k / 2) * (x - x0 - k * k * t));
  return (k * k) / (2 * c * c);
};

/** ln A₁₂ < 0, con A₁₂ = ((k₁−k₂)/(k₁+k₂))². */
export const logA = (k1, k2) => 2 * Math.log(Math.abs(k1 - k2) / (k1 + k2));

/**
 * u = 2 ∂²ₓ ln F con F = 1 + e^η₁ + e^η₂ + A e^(η₁+η₂); le fasi sono scelte perché l'urto
 * sia centrato in x = 0, t = 0. ∂²ₓ ln F è la varianza delle pendenze pesate coi termini di F.
 */
export function twoSoliton(k1, k2, x, t) {
  const L = logA(k1, k2);
  const e1 = k1 * x - k1 ** 3 * t - L / 2;
  const e2 = k2 * x - k2 ** 3 * t - L / 2;
  const logs = [0, e1, e2, e1 + e2 + L];
  const slopes = [0, k1, k2, k1 + k2];
  const top = Math.max(...logs);
  let Z = 0;
  let mean = 0;
  let square = 0;
  for (let i = 0; i < 4; i++) {
    const w = Math.exp(logs[i] - top);
    Z += w;
    mean += w * slopes[i];
    square += w * slopes[i] ** 2;
  }
  return 2 * (square / Z - (mean / Z) ** 2);
}

/** Sfasamenti: il veloce (k₁ > k₂) risulta spinto avanti, il lento indietro. */
export const shifts = (k1, k2) => [-logA(k1, k2) / k1, logA(k1, k2) / k2];

/** Dove sarebbe il solitone k se avesse continuato indisturbato dopo essere partito da t → −∞. */
export const freeCentre = (k, k1, k2, t) => k * k * t + ((k === Math.max(k1, k2) ? 1 : -1) * logA(k1, k2)) / (2 * k);

/* ───────────── Zabusky–Kruskal ───────────── */

export function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / len;
    const [wr, wi] = [Math.cos(angle), Math.sin(angle)];
    for (let i = 0; i < n; i += len) {
      let [cr, ci] = [1, 0];
      for (let j = 0; j < len / 2; j++) {
        const a = i + j;
        const b = a + len / 2;
        const r = re[b] * cr - im[b] * ci;
        const s = re[b] * ci + im[b] * cr;
        re[b] = re[a] - r;
        im[b] = im[a] - s;
        re[a] += r;
        im[a] += s;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) {
    re[i] /= n;
    im[i] /= n;
  }
}

export const DELTA = 0.022;
export const BREAKING = 1 / Math.PI; // istante in cui si formerebbe l'urto senza dispersione

export function zabuskyKruskal(n = 256, delta = DELTA, h = 0.001) {
  const wave = Float64Array.from({ length: n }, (_, j) => Math.PI * (j < n / 2 ? j : j - n));
  const re = Float64Array.from({ length: n }, (_, j) => Math.cos((2 * Math.PI * j) / n));
  const im = new Float64Array(n);
  fft(re, im);
  /* fattore integrante su mezzo passo: e^{i δ² k³ h/2} */
  const cos = wave.map((k) => Math.cos((delta * delta * k ** 3 * h) / 2));
  const sin = wave.map((k) => Math.sin((delta * delta * k ** 3 * h) / 2));
  const wr = new Float64Array(n);
  const wi = new Float64Array(n);

  /* −(ik/2) (u²)^ , con i due terzi delle frequenze per evitare l'aliasing */
  const nonlinear = (ar, ai) => {
    wr.set(ar);
    wi.set(ai);
    fft(wr, wi, true);
    for (let j = 0; j < n; j++) {
      wr[j] *= wr[j];
      wi[j] = 0;
    }
    fft(wr, wi);
    const or = new Float64Array(n);
    const oi = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      if (Math.abs(j < n / 2 ? j : j - n) > n / 3) continue;
      or[j] = (h * wave[j] * wi[j]) / 2;
      oi[j] = (-h * wave[j] * wr[j]) / 2;
    }
    return [or, oi];
  };
  const rotate = (ar, ai) => {
    const or = new Float64Array(n);
    const oi = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      or[j] = ar[j] * cos[j] - ai[j] * sin[j];
      oi[j] = ar[j] * sin[j] + ai[j] * cos[j];
    }
    return [or, oi];
  };
  const add = (a, b, c) => a.map((v, j) => v + c * b[j]);

  const system = {
    t: 0,
    n,
    step() {
      const [ar, ai] = nonlinear(re, im);
      const [er, ei] = rotate(re, im);
      const [ear, eai] = rotate(ar, ai);
      const [br, bi] = nonlinear(add(er, ear, 0.5), add(ei, eai, 0.5));
      const [cr, ci] = nonlinear(add(er, br, 0.5), add(ei, bi, 0.5));
      const [fr, fi] = rotate(er, ei);
      const [ecr, eci] = rotate(cr, ci);
      const [dr, di] = nonlinear(add(fr, ecr, 1), add(fi, eci, 1));
      const [eear, eeai] = rotate(ear, eai);
      const [ebr, ebi] = rotate(br, bi);
      for (let j = 0; j < n; j++) {
        re[j] = fr[j] + (eear[j] + 2 * (ebr[j] + ecr[j]) + dr[j]) / 6;
        im[j] = fi[j] + (eeai[j] + 2 * (ebi[j] + eci[j]) + di[j]) / 6;
      }
      system.t += h;
    },
    values() {
      const ur = re.slice();
      const ui = im.slice();
      fft(ur, ui, true);
      return ur;
    },
  };
  return system;
}
