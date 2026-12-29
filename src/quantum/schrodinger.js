/**
 * Schrödinger in due dimensioni, i ψ_t = −½Δψ + Vψ (ħ = m = 1), su un toro N × N con passo 1.
 * Schema split-step di Strang con la trasformata di Fourier veloce: ogni fattore è unitario,
 * quindi ‖ψ‖ si conserva a meno degli arrotondamenti.
 */

/** FFT radix-2 sul posto; la lunghezza è una potenza di 2. sign = −1 diretta, +1 inversa (senza 1/n). */
export function createFFT(n) {
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = Math.sin((2 * Math.PI * i) / n);
  }
  const reversed = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let bit = 1, x = i; bit < n; bit <<= 1, x >>= 1) r = (r << 1) | (x & 1);
    reversed[i] = r;
  }
  return (re, im, offset, stride, sign) => {
    for (let i = 0; i < n; i++) {
      const j = reversed[i];
      if (j <= i) continue;
      const a = offset + i * stride;
      const b = offset + j * stride;
      let t = re[a]; re[a] = re[b]; re[b] = t;
      t = im[a]; im[a] = im[b]; im[b] = t;
    }
    for (let half = 1; half < n; half <<= 1) {
      const skip = n / (2 * half);
      for (let start = 0; start < n; start += 2 * half) {
        for (let k = 0; k < half; k++) {
          const wr = cos[k * skip];
          const wi = sign * sin[k * skip];
          const a = offset + (start + k) * stride;
          const b = a + half * stride;
          const xr = re[b] * wr - im[b] * wi;
          const xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
        }
      }
    }
  };
}

export function createWave(n, dt) {
  const size = n * n;
  const wave = {
    n,
    dt,
    re: new Float64Array(size),
    im: new Float64Array(size),
    V: new Float64Array(size),
    fft: createFFT(n),
    kinetic: [new Float64Array(size), new Float64Array(size)],
    absorb: new Float64Array(size),
    time: 0,
  };
  const k = (i) => ((2 * Math.PI) / n) * (i < n / 2 ? i : i - n);
  const edge = Math.round(n / 9);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const phase = -0.5 * (k(x) ** 2 + k(y) ** 2) * dt;
      wave.kinetic[0][y * n + x] = Math.cos(phase);
      wave.kinetic[1][y * n + x] = Math.sin(phase);
      /* bordo assorbente: smorzamento che cresce col quadrato avvicinandosi al lato */
      const d = Math.min(x, y, n - 1 - x, n - 1 - y);
      wave.absorb[y * n + x] = d < edge ? Math.exp(-dt * 0.35 * ((edge - d) / edge) ** 2) : 1;
    }
  }
  return wave;
}

/** Pacchetto gaussiano normalizzato: |ψ|² ha scarti sx, sy e il numero d'onda medio è (kx, ky). */
export function launch(wave, { x, y, sx, sy, kx, ky = 0 }) {
  const { n, re, im } = wave;
  let norm = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = Math.exp(-((i - x) ** 2) / (4 * sx * sx) - (j - y) ** 2 / (4 * sy * sy));
      const phase = kx * i + ky * j;
      re[j * n + i] = a * Math.cos(phase);
      im[j * n + i] = a * Math.sin(phase);
      norm += a * a;
    }
  }
  const s = 1 / Math.sqrt(norm);
  for (let i = 0; i < n * n; i++) {
    re[i] *= s;
    im[i] *= s;
  }
  wave.time = 0;
}

function halfPotential({ re, im, V, dt }) {
  for (let i = 0; i < re.length; i++) {
    if (V[i] === 0) continue;
    const c = Math.cos((V[i] * dt) / 2);
    const s = Math.sin((V[i] * dt) / 2);
    const a = re[i];
    re[i] = a * c + im[i] * s;
    im[i] = im[i] * c - a * s;
  }
}

function transform({ n, re, im, fft }, sign) {
  for (let y = 0; y < n; y++) fft(re, im, y * n, 1, sign);
  for (let x = 0; x < n; x++) fft(re, im, x, n, sign);
}

export function step(wave, absorbing = false) {
  const { re, im, kinetic: [c, s] } = wave;
  halfPotential(wave);
  transform(wave, -1);
  const inverse = 1 / re.length;
  for (let i = 0; i < re.length; i++) {
    const a = re[i] * inverse;
    const b = im[i] * inverse;
    re[i] = a * c[i] - b * s[i];
    im[i] = a * s[i] + b * c[i];
  }
  transform(wave, 1);
  halfPotential(wave);
  if (absorbing) {
    for (let i = 0; i < re.length; i++) {
      re[i] *= wave.absorb[i];
      im[i] *= wave.absorb[i];
    }
  }
  wave.time += wave.dt;
}

/** ∫|ψ|² sulle colonne [from, to). */
export function probability({ n, re, im }, from = 0, to = n) {
  let p = 0;
  for (let y = 0; y < n; y++) {
    for (let x = from; x < to; x++) p += re[y * n + x] ** 2 + im[y * n + x] ** 2;
  }
  return p;
}
