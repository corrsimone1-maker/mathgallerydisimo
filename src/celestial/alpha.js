/** α Centauri A e B con Proxima, nel piano. Unità: UA, anni, masse solari. */
import { makeSystem, potential } from './nbody.js';

export const ALPHA = { mA: 1.1, mB: 0.9, mC: 0.12, a: 23.4, e: 0.52, eOut: 0.5, G: 4 * Math.PI ** 2 };
export const REAL_RATIO = 372;

const { mA, mB, mC, a, e, eOut, G } = ALPHA;

export const INNER_PERIOD = Math.sqrt(a ** 3 / (mA + mB)); // anni, con G = 4π²
export const outerPeriod = (ratio) => Math.sqrt((ratio * a) ** 3 / (mA + mB + mC));

/** Il valore di a_out / a_in sotto il quale Mardling–Aarseth prevede instabilità (orbite complanari). */
export function threshold() {
  const q = mC / (mA + mB);
  return (2.8 * (((1 + q) * (1 + eOut)) / Math.sqrt(1 - eOut)) ** 0.4) / (1 - eOut);
}

/** Coppia e Proxima partono entrambe dall'apoastro, con orbite nello stesso verso. */
export function alphaSystem(ratio) {
  const M = mA + mB;
  const r = a * (1 + e);
  const v = Math.sqrt(((G * M) / a) * ((1 - e) / (1 + e)));
  const R = ratio * a * (1 + eOut);
  const V = Math.sqrt(((G * (M + mC)) / (ratio * a)) * ((1 - eOut) / (1 + eOut)));
  return makeSystem([
    [mA, (-r * mB) / M, 0, 0, (-v * mB) / M],
    [mB, (r * mA) / M, 0, 0, (v * mA) / M],
    [mC, R, 0, 0, V],
  ], G);
}

/** Passo dell'integratore: circa 150 passi per giro della coppia stretta. */
export const stepFor = (system) => (potential(system) * INNER_PERIOD) / 150;
