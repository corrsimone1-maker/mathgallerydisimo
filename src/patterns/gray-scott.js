/**
 * Reazione–diffusione di Gray–Scott su un toro di W × H celle:
 *   u_t = Du Δu − u v² + F (1 − u),   v_t = Dv Δv + u v² − (F + k) v.
 * Eulero esplicito con dx = dt = 1 e laplaciano a cinque punti (stabile per Du < 1/4).
 */
export const DU = 0.2097;
export const DV = 0.105;

export function createField(width, height) {
  const size = width * height;
  return {
    width,
    height,
    u: new Float32Array(size).fill(1),
    v: new Float32Array(size),
    nu: new Float32Array(size),
    nv: new Float32Array(size),
  };
}

/** Un seme: un disco di raggio r con dentro un po' di v. */
export function seed(field, x, y, r) {
  const { width: w, height: h, u, v } = field;
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r) continue;
      const k = ((((y + j) % h) + h) % h) * w + ((((x + i) % w) + w) % w);
      u[k] = 0.5;
      v[k] = 0.25 + 0.02 * Math.sin(7 * i + 13 * j); // rompe la simmetria del disco
    }
  }
}

export function step(field, F, k, steps = 1) {
  const { width: w, height: h } = field;
  for (let s = 0; s < steps; s++) {
    const { u, v, nu, nv } = field;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      const up = (y ? y - 1 : h - 1) * w;
      const down = (y < h - 1 ? y + 1 : 0) * w;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        const left = x ? i - 1 : i + w - 1;
        const right = x < w - 1 ? i + 1 : row;
        const a = u[i];
        const b = v[i];
        const r = a * b * b;
        nu[i] = a + DU * (u[left] + u[right] + u[up + x] + u[down + x] - 4 * a) - r + F * (1 - a);
        /* sotto una soglia minima v è zero: evita i numeri denormalizzati, lentissimi */
        const next = b + DV * (v[left] + v[right] + v[up + x] + v[down + x] - 4 * b) + r - (F + k) * b;
        nv[i] = next > 1e-9 ? next : 0;
      }
    }
    field.u = nu;
    field.v = nv;
    field.nu = u;
    field.nv = v;
  }
}
