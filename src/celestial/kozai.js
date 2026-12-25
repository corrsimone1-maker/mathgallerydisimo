/**
 * Kozai–Lidov: equazioni secolari al quadrupolo per una particella di prova, in forma vettoriale
 * (j = √(1 − e²) n̂, e = vettore eccentricità; Liu, Muñoz e Lai 2015). L'orbita esterna sta nel
 * piano xy. Il tempo è in unità di t_K.
 */
export const CRITICAL = (Math.acos(Math.sqrt(3 / 5)) * 180) / Math.PI;

/** Eccentricità massima partendo da un'orbita circolare inclinata di i0 gradi. */
export const maxEccentricity = (i0) => Math.sqrt(Math.max(0, 1 - (5 / 3) * Math.cos((i0 * Math.PI) / 180) ** 2));

function derivative([jx, jy, jz, ex, ey, ez]) {
  const k = 3 / 4;
  return [
    k * (jz * jy - 5 * ez * ey),
    k * (-jz * jx + 5 * ez * ex),
    0,
    k * (jz * ey + 2 * (jy * ez - jz * ey) - 5 * ez * jy),
    k * (-jz * ex + 2 * (jz * ex - jx * ez) + 5 * ez * jx),
    k * 2 * (jx * ey - jy * ex),
  ];
}

export function initial(i0, e0 = 0.01, argument = 0.3) {
  const i = (i0 * Math.PI) / 180;
  const j = Math.sqrt(1 - e0 * e0);
  return [0, -j * Math.sin(i), j * Math.cos(i), e0 * Math.cos(argument), e0 * Math.sin(argument) * Math.cos(i), e0 * Math.sin(argument) * Math.sin(i)];
}

export function advance(state, h) {
  const shift = (k, c) => state.map((s, i) => s + c * k[i]);
  const k1 = derivative(state);
  const k2 = derivative(shift(k1, h / 2));
  const k3 = derivative(shift(k2, h / 2));
  const k4 = derivative(shift(k3, h));
  return state.map((s, i) => s + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

export const eccentricity = (s) => Math.hypot(s[3], s[4], s[5]);
export const inclination = (s) => (Math.acos(s[2] / Math.hypot(s[0], s[1], s[2])) * 180) / Math.PI;

/** La soluzione campionata ogni 0,05 t_K fino a T. */
export function solve(i0, T, h = 0.01) {
  let state = initial(i0);
  const samples = [state];
  for (let n = 1; n * h <= T + 1e-9; n++) {
    state = advance(state, h);
    if (n % 5 === 0) samples.push(state);
  }
  return samples;
}
