/** Sfera: arco di cerchio massimo contro lossodromia (rotta a bussola costante). Punti [lat, lon] in gradi. */

export const RADIUS = 6371;
const RAD = Math.PI / 180;

export function vector([lat, lon]) {
  const c = Math.cos(lat * RAD);
  return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

export const place = ([x, y, z]) => [Math.atan2(z, Math.hypot(x, y)) / RAD, Math.atan2(y, x) / RAD];

/** Ordinata di Mercatore (adimensionale) della latitudine in gradi. */
export const mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
export const inverseMercator = (y) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;

const angle = (a, b) => {
  const [u, v] = [vector(a), vector(b)];
  const cross = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
  return Math.atan2(cross, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]);
};

export const greatDistance = (a, b) => RADIUS * angle(a, b);

export function greatCircle(a, b, n = 128) {
  const [u, v] = [vector(a), vector(b)];
  const w = angle(a, b);
  if (w < 1e-9) return [a, b];
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = Math.sin((1 - i / n) * w) / Math.sin(w);
    const t = Math.sin((i / n) * w) / Math.sin(w);
    return place([s * u[0] + t * v[0], s * u[1] + t * v[1], s * u[2] + t * v[2]]);
  });
}

/* differenza di longitudine per la via più corta */
const turn = (d) => d - 360 * Math.round(d / 360);

export function rhumbDistance(a, b) {
  const dPhi = (b[0] - a[0]) * RAD;
  const dLambda = turn(b[1] - a[1]) * RAD;
  const dPsi = mercator(b[0]) - mercator(a[0]);
  const q = Math.abs(dPsi) > 1e-10 ? dPhi / dPsi : Math.cos(a[0] * RAD);
  return RADIUS * Math.hypot(dPhi, q * dLambda);
}

/**
 * Toglie i salti di 360° al cambio di data, così un contorno si può riempire sulla carta.
 * Il bordo al polo sud (latitudine sotto −85°) attraversa davvero tutta la carta e resta com’è.
 */
export function unwrap(ring) {
  let shift = 0;
  return ring.map(([lat, lon], i) => {
    if (i && lat > -85 && Math.abs(lon - ring[i - 1][1]) > 180) shift -= 360 * Math.sign(lon - ring[i - 1][1]);
    return [lat, lon + shift];
  });
}

/** La rotta «dritta sulla carta»: un segmento nel piano di Mercatore. */
export function rhumb(a, b, n = 128) {
  const y0 = mercator(a[0]);
  const y1 = mercator(b[0]);
  const d = turn(b[1] - a[1]);
  return Array.from({ length: n + 1 }, (_, i) => [inverseMercator(y0 + ((y1 - y0) * i) / n), turn(a[1] + (d * i) / n)]);
}
