/**
 * Moto browniano da un modello meccanico: un disco pesante (massa M, raggio R) in un gas
 * ideale di punti leggeri (massa 1) che non interagiscono fra loro, su un toro di lato L.
 * Gli urti col disco sono elastici.
 */
export function createBath({ M = 40, kT = 1, n = 900, L = 100, R = 4, seed = 1 } = {}) {
  let state = seed % 2147483647 || 1;
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const vx = new Float64Array(n);
  const vy = new Float64Array(n);
  const s = Math.sqrt(kT);
  let px = 0;
  let py = 0;
  const big = { x: 0, y: 0, vx: s * gauss() / Math.sqrt(M), vy: s * gauss() / Math.sqrt(M) };
  for (let i = 0; i < n; i++) {
    do {
      x[i] = random() * L;
      y[i] = random() * L;
    } while (Math.hypot(x[i] - L * Math.round(x[i] / L), y[i] - L * Math.round(y[i] / L)) < R);
    vx[i] = s * gauss();
    vy[i] = s * gauss();
    px += vx[i];
    py += vy[i];
  }
  /* quantità di moto totale nulla, così il gas intero non scivola */
  for (let i = 0; i < n; i++) {
    vx[i] -= (px + M * big.vx) / n;
    vy[i] -= (py + M * big.vy) / n;
  }
  return { M, kT, n, L, R, t: 0, x, y, vx, vy, big };
}

export function advance(bath, steps, h = 0.25) {
  const { n, L, R, M, x, y, vx, vy, big } = bath;
  for (let k = 0; k < steps; k++) {
    big.x += h * big.vx;
    big.y += h * big.vy;
    for (let i = 0; i < n; i++) {
      x[i] += h * vx[i];
      y[i] += h * vy[i];
      x[i] -= L * Math.floor(x[i] / L);
      y[i] -= L * Math.floor(y[i] / L);
      let dx = x[i] - big.x;
      let dy = y[i] - big.y;
      dx -= L * Math.round(dx / L);
      dy -= L * Math.round(dy / L);
      const d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const approach = (vx[i] - big.vx) * nx + (vy[i] - big.vy) * ny;
      if (approach >= 0) continue;
      const J = (2 * M * approach) / (M + 1);
      vx[i] -= J * nx;
      vy[i] -= J * ny;
      big.vx += (J / M) * nx;
      big.vy += (J / M) * ny;
    }
  }
  bath.t += steps * h;
  return bath;
}

export function energy({ n, M, vx, vy, big }) {
  let E = (M * (big.vx ** 2 + big.vy ** 2)) / 2;
  for (let i = 0; i < n; i++) E += (vx[i] ** 2 + vy[i] ** 2) / 2;
  return E;
}

/**
 * Teoria cinetica, disco lento e pesante: γ = 2nR √(2π m kT), D = kT/γ, τ = M/γ.
 * Il gas è finito e la quantità di moto totale è nulla: il disco trascina il centro di massa
 * del gas, e con f = Nm/(M + Nm) si ha D → f²D, τ → fτ.
 */
export function theory({ n, L, R, M, kT }) {
  const density = n / (L * L - Math.PI * R * R);
  const gamma = 2 * density * R * Math.sqrt(2 * Math.PI * kT);
  const f = n / (M + n);
  return { gamma, D: (f * f * kT) / gamma, tau: (f * M) / gamma };
}

/** ⟨r²(t)⟩ di Ornstein–Uhlenbeck in due dimensioni. */
export const expectedMSD = (t, { D, tau }) => 4 * D * (t - tau * (1 - Math.exp(-t / tau)));

/** Scarto quadratico medio mediato lungo la traiettoria, un campione ogni `every` unità di tempo. */
export function createMSD(lags = 100, every = 2) {
  const past = [];
  const sum = new Float64Array(lags + 1);
  const count = new Float64Array(lags + 1);
  return {
    every,
    lags,
    add(px, py) {
      past.push([px, py]);
      if (past.length > lags + 1) past.shift();
      const last = past.length - 1;
      for (let l = 1; l <= last; l++) {
        const [qx, qy] = past[last - l];
        sum[l] += (px - qx) ** 2 + (py - qy) ** 2;
        count[l]++;
      }
    },
    value: (l) => (count[l] ? sum[l] / count[l] : 0),
    count: (l) => count[l],
  };
}
