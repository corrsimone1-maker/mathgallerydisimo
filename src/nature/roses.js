/** Curve in coordinate polari: rose di Grandi, rose di Maurer, e il fiore di Venere. */

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** Petali e giro completo di r = cos(nθ/d). */
export function rose(n, d) {
  const g = gcd(n, d);
  const [p, q] = [n / g, d / g];
  const odd = (p * q) % 2 === 1;
  return { petals: odd ? p : 2 * p, period: (odd ? 1 : 2) * Math.PI * q };
}

export function rosePoint(n, d, t) {
  const r = Math.cos((n * t) / d);
  return [r * Math.cos(t), r * Math.sin(t)];
}

/** I 361 punti della rosa di Maurer: sulla rosa r = sin(nθ), passi di `step` gradi. */
export function maurer(n, step) {
  return Array.from({ length: 361 }, (_, i) => {
    const t = (i * step * Math.PI) / 180;
    const r = Math.sin(n * t);
    return [r * Math.cos(t), r * Math.sin(t)];
  });
}

/* orbite circolari: distanza dal Sole in unità astronomiche, periodo in anni terrestri */
export const VENUS = { radius: 0.72333, period: 0.615197 };

export function planets(years) {
  const a = 2 * Math.PI * years;
  const b = a / VENUS.period;
  return { earth: [Math.cos(a), Math.sin(a)], venus: [VENUS.radius * Math.cos(b), VENUS.radius * Math.sin(b)] };
}
