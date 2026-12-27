/**
 * Scia dietro un cilindro col metodo di Boltzmann su reticolo, D2Q9, collisione BGK.
 * Unità di reticolo; viscosità ν = (τ − 1/2)/3; Re = U D / ν.
 */
const EX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
const EY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
const OPPOSITE = [0, 3, 4, 1, 2, 7, 8, 5, 6];

export const equilibrium = (i, rho, ux, uy) => {
  const eu = EX[i] * ux + EY[i] * uy;
  return W[i] * rho * (1 + 3 * eu + 4.5 * eu * eu - 1.5 * (ux * ux + uy * uy));
};

export function createFlow({ nx = 360, ny = 144, D = 18, Re = 100, U = 0.1 } = {}) {
  const size = nx * ny;
  const flow = {
    nx, ny, D, U, t: 0,
    cx: Math.round(nx / 5),
    cy: (ny - 1) / 2,
    f: new Float32Array(9 * size),
    next: new Float32Array(9 * size),
    ux: new Float32Array(size),
    uy: new Float32Array(size),
    solid: new Uint8Array(size),
  };
  setReynolds(flow, Re);
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const at = y * nx + x;
      flow.solid[at] = Math.hypot(x - flow.cx, y - flow.cy) <= D / 2 ? 1 : 0;
      /* una piccola perturbazione asimmetrica: senza, la scia instabile tarda a muoversi */
      const bump = 0.05 * U * Math.exp(-(((x - flow.cx - D) ** 2 + (y - flow.cy) ** 2) / D ** 2));
      const u = flow.solid[at] ? 0 : U;
      const v = flow.solid[at] ? 0 : bump;
      flow.ux[at] = u;
      flow.uy[at] = v;
      for (let i = 0; i < 9; i++) flow.f[9 * at + i] = equilibrium(i, 1, u, v);
    }
  }
  flow.next.set(flow.f);
  return flow;
}

export function setReynolds(flow, Re) {
  flow.Re = Re;
  flow.tau = 0.5 + (3 * flow.U * flow.D) / Re;
}

/** Un passo: trasporto (si «tira» dai vicini, rimbalzo sul cilindro) e collisione. */
export function step(flow) {
  const { nx, ny, U, f, next, ux, uy, solid } = flow;
  const omega = 1 / flow.tau;
  const keep = 1 - omega;
  for (let y = 1; y < ny - 1; y++) {
    for (let x = 1; x < nx - 1; x++) {
      const at = y * nx + x;
      if (solid[at]) continue;
      const k = 9 * at;
      let from = at - 1;
      const f0 = f[k];
      const f1 = solid[from] ? f[k + 3] : f[9 * from + 1];
      from = at - nx;
      const f2 = solid[from] ? f[k + 4] : f[9 * from + 2];
      from = at + 1;
      const f3 = solid[from] ? f[k + 1] : f[9 * from + 3];
      from = at + nx;
      const f4 = solid[from] ? f[k + 2] : f[9 * from + 4];
      from = at - nx - 1;
      const f5 = solid[from] ? f[k + 7] : f[9 * from + 5];
      from = at - nx + 1;
      const f6 = solid[from] ? f[k + 8] : f[9 * from + 6];
      from = at + nx + 1;
      const f7 = solid[from] ? f[k + 5] : f[9 * from + 7];
      from = at + nx - 1;
      const f8 = solid[from] ? f[k + 6] : f[9 * from + 8];
      const rho = f0 + f1 + f2 + f3 + f4 + f5 + f6 + f7 + f8;
      const u = (f1 - f3 + f5 - f6 - f7 + f8) / rho;
      const v = (f2 - f4 + f5 + f6 - f7 - f8) / rho;
      ux[at] = u;
      uy[at] = v;
      const base = 1 - 1.5 * (u * u + v * v);
      const r0 = (omega * rho * 4) / 9;
      const r1 = (omega * rho) / 9;
      const r2 = (omega * rho) / 36;
      const a = 3 * u;
      const b = 3 * v;
      const c = a + b;
      const d = b - a;
      next[k] = keep * f0 + r0 * base;
      next[k + 1] = keep * f1 + r1 * (base + a + 0.5 * a * a);
      next[k + 2] = keep * f2 + r1 * (base + b + 0.5 * b * b);
      next[k + 3] = keep * f3 + r1 * (base - a + 0.5 * a * a);
      next[k + 4] = keep * f4 + r1 * (base - b + 0.5 * b * b);
      next[k + 5] = keep * f5 + r2 * (base + c + 0.5 * c * c);
      next[k + 6] = keep * f6 + r2 * (base + d + 0.5 * d * d);
      next[k + 7] = keep * f7 + r2 * (base - c + 0.5 * c * c);
      next[k + 8] = keep * f8 + r2 * (base - d + 0.5 * d * d);
    }
  }
  /* bordi: corrente uniforme in ingresso, sopra e sotto; in uscita gradiente nullo */
  for (let x = 0; x < nx; x++) {
    for (const y of [0, ny - 1]) for (let i = 0; i < 9; i++) next[9 * (y * nx + x) + i] = equilibrium(i, 1, U, 0);
  }
  for (let y = 1; y < ny - 1; y++) {
    const left = y * nx;
    const right = left + nx - 1;
    for (let i = 0; i < 9; i++) {
      next[9 * left + i] = equilibrium(i, 1, U, 0);
      next[9 * right + i] = next[9 * (right - 1) + i];
    }
    ux[right] = ux[right - 1];
    uy[right] = uy[right - 1];
  }
  flow.f = next;
  flow.next = f;
  flow.t++;
}

/** Vorticità ∂v/∂x − ∂u/∂y con differenze centrate. */
export function vorticity({ nx, ux, uy }, at) {
  return (uy[at + 1] - uy[at - 1] - ux[at + nx] + ux[at - nx]) / 2;
}

/**
 * Numero di Strouhal St = f D / U dalla velocità trasversale in un punto della scia:
 * si contano i passaggi per lo zero verso l'alto. Vale null finché la scia non oscilla
 * con ampiezza ormai stabile: mentre cresce, anche la frequenza sta ancora cambiando.
 */
export function createProbe(flow) {
  const at = Math.round(flow.cy) * flow.nx + flow.cx + 3 * flow.D;
  const crossings = [];
  let previous = 0;
  let peak = 0;
  let amplitude = 0;
  const peaks = [];
  return {
    sample() {
      const v = flow.uy[at];
      peak = Math.max(peak, Math.abs(v));
      if (previous < 0 && v >= 0) {
        crossings.push(flow.t);
        if (crossings.length > 6) crossings.shift();
        amplitude = peak;
        peaks.push(peak);
        if (peaks.length > 4) peaks.shift();
        peak = 0;
      }
      previous = v;
    },
    strouhal() {
      const last = crossings.length - 1;
      if (crossings.length < 4 || amplitude < 0.05 * flow.U || flow.t - crossings[last] > 4000) return null;
      if (Math.max(...peaks) - Math.min(...peaks) > 0.05 * amplitude) return null;
      return (flow.D * last) / ((crossings[last] - crossings[0]) * flow.U);
    },
    amplitude: () => amplitude / flow.U,
  };
}
