/**
 * La ragnatela cosmica nell'approssimazione di Zel'dovich, in due dimensioni e su un quadrato
 * periodico: ogni granello va dritto, x(q, D) = q + D ψ(q), con ψ = −∇φ e φ casuale.
 */
import { fft } from '../statmech/kdv.js';

function random(seed) {
  let s = (seed % 2147483646) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

/* trasformata bidimensionale di un campo n×n, riga per riga e poi colonna per colonna */
function fft2(re, im, n, inverse) {
  const a = new Float64Array(n);
  const b = new Float64Array(n);
  for (const [stride, jump] of [[1, n], [n, 1]]) {
    for (let line = 0; line < n; line++) {
      for (let i = 0; i < n; i++) [a[i], b[i]] = [re[line * jump + i * stride], im[line * jump + i * stride]];
      fft(a, b, inverse);
      for (let i = 0; i < n; i++) [re[line * jump + i * stride], im[line * jump + i * stride]] = [a[i], b[i]];
    }
  }
}

/** Il campo di spostamenti ψ su una griglia n×n; la sua divergenza ha scarto quadratico `strength`. */
export function displacement(seed, n = 256, strength = 1.5, cut = 11) {
  const next = random(seed);
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  for (let i = 0; i < re.length; i++) re[i] = Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  fft2(re, im, n, false);
  const out = [0, 1].map(() => [new Float64Array(n * n), new Float64Array(n * n)]);
  let power = 0;
  for (let j = 0; j < n; j++) {
    const ky = j < n / 2 ? j : j - n;
    for (let i = 0; i < n; i++) {
      const kx = i < n / 2 ? i : i - n;
      const k = Math.hypot(kx, ky);
      /* la riga di Nyquist non ha derivata reale */
      if (k === 0 || i === n / 2 || j === n / 2) continue;
      /* spettro del contrasto di densità: ∝ 1/k, tagliato alle scale piccole */
      const amplitude = Math.exp(-((k / cut) ** 2) / 2) / Math.sqrt(k);
      const at = j * n + i;
      const dr = re[at] * amplitude;
      const di = im[at] * amplitude;
      power += dr * dr + di * di;
      /* ψ_k = i k δ_k / |k|², così che −div ψ = δ */
      for (const [c, q] of [[0, kx], [1, ky]]) {
        const f = q / (2 * Math.PI * k * k);
        out[c][0][at] = -di * f;
        out[c][1][at] = dr * f;
      }
    }
  }
  const scale = strength / (Math.sqrt(power) / (n * n));
  return out.map(([r, i]) => {
    fft2(r, i, n, true);
    return Float32Array.from(r, (v) => v * scale);
  });
}

/** I granelli: posizione di partenza (quasi su un reticolo) e spostamento per D = 1. */
export function universe(seed, side = 400, n = 256) {
  const [px, py] = displacement(seed, n);
  const next = random(seed + 1);
  const count = side * side;
  const [qx, qy, sx, sy] = [0, 1, 2, 3].map(() => new Float32Array(count));
  const at = (field, x, y) => {
    const [gx, gy] = [x * n, y * n];
    const [i, j] = [Math.floor(gx), Math.floor(gy)];
    const [u, v] = [gx - i, gy - j];
    const value = (a, b) => field[((b + n) % n) * n + ((a + n) % n)];
    return (value(i, j) * (1 - u) + value(i + 1, j) * u) * (1 - v) + (value(i, j + 1) * (1 - u) + value(i + 1, j + 1) * u) * v;
  };
  for (let k = 0; k < count; k++) {
    const x = ((k % side) + 0.15 + 0.7 * next()) / side;
    const y = (Math.floor(k / side) + 0.15 + 0.7 * next()) / side;
    qx[k] = x;
    qy[k] = y;
    sx[k] = at(px, x, y);
    sy[k] = at(py, x, y);
  }
  return { count, qx, qy, sx, sy };
}

/** La densità al tempo D su una griglia size×size, in unità della media. */
export function deposit({ count, qx, qy, sx, sy }, D, size, out) {
  out.fill(0);
  const mass = (size * size) / count;
  for (let k = 0; k < count; k++) {
    let x = qx[k] + D * sx[k];
    let y = qy[k] + D * sy[k];
    x = (x - Math.floor(x)) * size;
    y = (y - Math.floor(y)) * size;
    const i = x | 0;
    const j = y | 0;
    const u = x - i;
    const v = y - j;
    const i1 = i + 1 === size ? 0 : i + 1;
    const j1 = j + 1 === size ? 0 : j + 1;
    out[j * size + i] += mass * (1 - u) * (1 - v);
    out[j * size + i1] += mass * u * (1 - v);
    out[j1 * size + i] += mass * (1 - u) * v;
    out[j1 * size + i1] += mass * u * v;
  }
  return out;
}

/**
 * La stessa cosa in una dimensione: x(q) = q + D s(q). s è una somma di poche onde, scalata in
 * modo che le prime pieghe compaiano a D = ½.
 */
export function line(seed) {
  const next = random(seed + 2);
  const waves = [2, 3, 5].map((k) => [k, (0.6 + 0.8 * next()) / k ** 0.5, 2 * Math.PI * next()]);
  let steepest = 0;
  for (let i = 0; i < 2000; i++) steepest = Math.max(steepest, waves.reduce((sum, [k, a, f]) => sum + a * Math.cos(2 * Math.PI * k * (i / 2000) + f), 0));
  return (q) => -waves.reduce((sum, [k, a, f]) => sum + (a / (2 * Math.PI * k)) * Math.sin(2 * Math.PI * k * q + f), 0) * (2 / steepest);
}
