/** Sorgente in moto uniforme: x(τ) = p₀ + v τ, onde di velocità c, ascoltatore in o. */

/**
 * Istanti di emissione τ ∈ [from, t] dei segnali che arrivano in o all'istante t,
 * cioè radici di |o − p₀ − vτ| = c (t − τ). Con v < c ce n'è al più una, con v > c zero o due.
 */
export function emissionTimes(o, p0, v, c, t, from = 0) {
  const dx = o[0] - p0[0];
  const dy = o[1] - p0[1];
  const a = v[0] ** 2 + v[1] ** 2 - c * c;
  const b = 2 * (c * c * t - dx * v[0] - dy * v[1]);
  const k = dx * dx + dy * dy - c * c * t * t;
  let roots;
  if (Math.abs(a) < 1e-9) roots = b ? [-k / b] : [];
  else {
    const disc = b * b - 4 * a * k;
    roots = disc < 0 ? [] : [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)];
  }
  return roots.filter((tau) => tau >= from && tau <= t + 1e-12).sort((x, y) => x - y);
}

/** Rapporto f ascoltata / f emessa: 1 / |1 − v·n/c|, con n dalla sorgente all'ascoltatore. */
export function pitch(o, p0, v, c, tau) {
  const nx = o[0] - p0[0] - v[0] * tau;
  const ny = o[1] - p0[1] - v[1] * tau;
  const r = Math.hypot(nx, ny) || 1e-12;
  return 1 / Math.abs(1 - (v[0] * nx + v[1] * ny) / (r * c));
}

/** Semiapertura del cono di Mach: sin μ = c / v. */
export const machAngle = (mach) => (mach > 1 ? Math.asin(1 / mach) : null);
