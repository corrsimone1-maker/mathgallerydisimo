/** Sorgenti puntiformi nel piano: la somma delle onde come ampiezza complessa. */

/** [re, im] di Σ a(r) e^{i(kr + φ)} nel punto (x, y); le sorgenti sono { x, y, phase }. */
export function phasor(x, y, sources, wavelength) {
  let re = 0;
  let im = 0;
  for (const s of sources) {
    const r = Math.hypot(x - s.x, y - s.y);
    const a = 1 / Math.sqrt(1 + r / wavelength / 3);
    const t = (2 * Math.PI * r) / wavelength + s.phase;
    re += a * Math.cos(t);
    im += a * Math.sin(t);
  }
  return [re, im];
}
