/**
 * Immagini come matrici: array per righe di m × n numeri (0 nero, 255 bianco).
 * Scena di prova, operazioni sulla griglia, filtri, SVD, DCT, Haar.
 */

/** La scena di prova, n × n: cielo sfumato, sole, due montagne, una casa e uno steccato. */
export function scene(n) {
  const data = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) / n;
      const y = (i + 0.5) / n;
      let v = 90 + 130 * y; // cielo
      if (Math.hypot(x - 0.76, y - 0.2) < 0.11) v = 250;
      if (y > 0.34 + 1.1 * Math.abs(x - 0.3)) v = 70 + 40 * x;
      if (y > 0.47 + 0.9 * Math.abs(x - 0.78)) v = 45;
      if (y > 0.74) v = 120 - 60 * (y - 0.74);
      if (x > 0.16 && x < 0.44 && y > 0.6 && y < 0.82) v = 215; // muri
      if (y <= 0.6 && y > 0.48 + 0.75 * Math.abs(x - 0.3) && Math.abs(x - 0.3) < 0.17) v = 35; // tetto
      if (x > 0.22 && x < 0.28 && y > 0.68 && y < 0.82) v = 40; // porta
      if (x > 0.33 && x < 0.4 && y > 0.65 && y < 0.72) v = 90; // finestra
      if (y > 0.83 && y < 0.95 && x > 0.5 && Math.floor(x * 24) % 2 === 0) v = 235; // steccato
      data[i * n + j] = v;
    }
  }
  return data;
}

const clamp = (v) => Math.max(0, Math.min(255, v));

/* ───────────── operazioni su una matrice quadrata n × n ───────────── */

const remap = (a, n, index) => a.map((_, k) => a[index(Math.floor(k / n), k % n)]);

export const OPERATIONS = {
  /* rotazione di 90° in senso orario: AᵀJ */
  rotate: (a, n) => remap(a, n, (i, j) => (n - 1 - j) * n + i),
  mirror: (a, n) => remap(a, n, (i, j) => i * n + (n - 1 - j)), // A J
  flip: (a, n) => remap(a, n, (i, j) => (n - 1 - i) * n + j), // J A
  transpose: (a, n) => remap(a, n, (i, j) => j * n + i),
  negative: (a) => a.map((v) => 255 - v),
};

/* ───────────── filtri 3 × 3 ───────────── */

/**
 * Ogni pixel nuovo è la somma dei nove vicini pesata col nucleo (a rigore una correlazione;
 * la convoluzione ribalta il nucleo di 180°). Al bordo si ripete l'ultimo pixel.
 */
export function filter(a, n, kernel) {
  const out = new Float64Array(n * n);
  const at = (i, j) => a[Math.max(0, Math.min(n - 1, i)) * n + Math.max(0, Math.min(n - 1, j))];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) s += kernel[(u + 1) * 3 + v + 1] * at(i + u, j + v);
      out[i * n + j] = s;
    }
  }
  return out;
}

export const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
export const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

/* ───────────── SVD ───────────── */

/**
 * SVD di una matrice m × n (m ≥ n) col metodo di Jacobi a un lato: rotazioni che rendono
 * ortogonali le colonne. Restituisce σ decrescenti e i vettori singolari per colonne.
 */
export function svd(a, m, n) {
  const col = Array.from({ length: n }, (_, j) => Float64Array.from({ length: m }, (_, i) => a[i * n + j]));
  const v = Array.from({ length: n }, (_, j) => Float64Array.from({ length: n }, (_, i) => +(i === j)));
  const rotate = (p, q, c, s) => {
    for (let i = 0; i < p.length; i++) {
      const [x, y] = [p[i], q[i]];
      p[i] = c * x - s * y;
      q[i] = s * x + c * y;
    }
  };
  for (let sweep = 0; sweep < 40; sweep++) {
    let turned = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += col[p][i] * col[p][i];
          beta += col[q][i] * col[q][i];
          gamma += col[p][i] * col[q][i];
        }
        if (Math.abs(gamma) <= 1e-12 * Math.sqrt(alpha * beta)) continue;
        turned += 1;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        rotate(col[p], col[q], c, c * t);
        rotate(v[p], v[q], c, c * t);
      }
    }
    if (!turned) break;
  }
  const sigma = col.map((c) => Math.hypot(...c));
  const order = sigma.map((_, j) => j).sort((x, y) => sigma[y] - sigma[x]);
  return {
    m,
    n,
    sigma: order.map((j) => sigma[j]),
    u: order.map((j) => col[j].map((x) => (sigma[j] > 0 ? x / sigma[j] : 0))),
    v: order.map((j) => v[j]),
  };
}

/** La migliore approssimazione di rango k: Σ_{r<k} σ_r u_r v_rᵀ. */
export function lowRank({ m, n, sigma, u, v }, k) {
  const out = new Float64Array(m * n);
  for (let r = 0; r < k; r++) {
    for (let i = 0; i < m; i++) {
      const s = sigma[r] * u[r][i];
      for (let j = 0; j < n; j++) out[i * n + j] += s * v[r][j];
    }
  }
  return out;
}

/* ───────────── blocchi 8 × 8: DCT e Haar ───────────── */

const N = 8;
/* le due basi ortonormali, per righe */
export const DCT = Array.from({ length: N }, (_, k) =>
  Array.from({ length: N }, (_, x) => Math.sqrt((k ? 2 : 1) / N) * Math.cos(((2 * x + 1) * k * Math.PI) / (2 * N))));

export const HAAR = (() => {
  const rows = [Array(N).fill(1 / Math.sqrt(N))];
  for (let length = N; length > 1; length /= 2) {
    for (let start = 0; start < N; start += length) {
      rows.push(Array.from({ length: N }, (_, x) =>
        x < start || x >= start + length ? 0 : (x < start + length / 2 ? 1 : -1) / Math.sqrt(length)));
    }
  }
  return rows;
})();

/* C = B A Bᵀ e A = Bᵀ C B */
export const forward = (block, B) => Float64Array.from({ length: 64 }, (_, k) => {
  const [u, v] = [Math.floor(k / N), k % N];
  let s = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) s += B[u][i] * block[i * N + j] * B[v][j];
  return s;
});
export const backward = (coefficients, B) => Float64Array.from({ length: 64 }, (_, k) => {
  const [i, j] = [Math.floor(k / N), k % N];
  let s = 0;
  for (let u = 0; u < N; u++) for (let v = 0; v < N; v++) s += B[u][i] * coefficients[u * N + v] * B[v][j];
  return s;
});

/* tabella di quantizzazione della luminanza, ITU-T T.81, allegato K */
export const LUMINANCE = [
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];

/** Qualità 1–100 secondo la convenzione della libreria IJG. */
export function quantTable(quality) {
  const scale = quality < 50 ? Math.floor(5000 / quality) : 200 - 2 * quality;
  return LUMINANCE.map((q) => Math.max(1, Math.min(255, Math.floor((q * scale + 50) / 100))));
}

/**
 * Comprime un'immagine n × n (n multiplo di 8) a blocchi.
 * mode 'jpeg': DCT e quantizzazione con qualità `level`;
 * mode 'dct' o 'haar': si tengono i `level` coefficienti più grandi di ogni blocco.
 */
export function compress(a, n, mode, level) {
  const B = mode === 'haar' ? HAAR : DCT;
  const table = mode === 'jpeg' ? quantTable(level) : null;
  const image = new Float64Array(n * n);
  const blocks = [];
  let kept = 0;
  for (let top = 0; top < n; top += N) {
    for (let left = 0; left < n; left += N) {
      const block = Float64Array.from({ length: 64 }, (_, k) => a[(top + Math.floor(k / N)) * n + left + (k % N)] - 128);
      let c = forward(block, B);
      if (table) c = c.map((x, k) => Math.round(x / table[k]) * table[k]);
      else {
        const keep = new Set([...c.keys()].sort((p, q) => Math.abs(c[q]) - Math.abs(c[p])).slice(0, level));
        c = c.map((x, k) => (keep.has(k) ? x : 0));
      }
      kept += c.reduce((s, x) => s + (Math.abs(x) > 1e-9), 0);
      blocks.push(c);
      backward(c, B).forEach((v, k) => {
        image[(top + Math.floor(k / N)) * n + left + (k % N)] = clamp(v + 128);
      });
    }
  }
  return { image, blocks, kept };
}

/** Rapporto segnale/rumore di picco, in dB (∞ se le immagini coincidono). */
export function psnr(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return s === 0 ? Infinity : 10 * Math.log10((255 * 255 * a.length) / s);
}
