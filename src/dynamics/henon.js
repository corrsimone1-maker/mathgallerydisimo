/**
 * Hénon–Heiles: H = (px² + py²)/2 + (x² + y²)/2 + x²y − y³/3.
 * Integratore simplettico del quarto ordine (Yoshida) e sezione di Poincaré x = 0, px > 0,
 * con il passaggio esatto sulla sezione col trucco di Hénon (x come variabile indipendente).
 */
export const ESCAPE = 1 / 6;

export const potential = (x, y) => (x * x + y * y) / 2 + x * x * y - (y * y * y) / 3;
export const energy = ({ x, y, px, py }) => (px * px + py * py) / 2 + potential(x, y);

const W1 = 1 / (2 - Math.cbrt(2));
const W0 = 1 - 2 * W1;
const DRIFT = [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2];
const KICK = [W1, W0, W1];

export function step(s, h) {
  let { x, y, px, py } = s;
  for (let i = 0; i < 4; i++) {
    x += DRIFT[i] * h * px;
    y += DRIFT[i] * h * py;
    if (i === 3) break;
    px -= KICK[i] * h * (x + 2 * x * y);
    py -= KICK[i] * h * (y + x * x - y * y);
  }
  return { x, y, px, py };
}

/** Lo stato sulla sezione x = 0 con energia E, o null se (y, py) non è raggiungibile. */
export function sectionState(y, py, E) {
  const px2 = 2 * E - py * py - y * y + (2 * y * y * y) / 3;
  if (px2 <= 0 || y >= 1) return null;
  return { x: 0, y, px: Math.sqrt(px2), py };
}

/* derivate rispetto a x di (y, px, py) */
const along = (x, [y, px, py]) => [py / px, (-x - 2 * x * y) / px, (-y - x * x + y * y) / px];

/** Un passo di Runge–Kutta in x che riporta lo stato esattamente su x = 0. */
function landOnSection(s) {
  const d = -s.x;
  const v = [s.y, s.px, s.py];
  const add = (a, k, c) => a.map((u, i) => u + c * k[i]);
  const k1 = along(s.x, v);
  const k2 = along(s.x + d / 2, add(v, k1, d / 2));
  const k3 = along(s.x + d / 2, add(v, k2, d / 2));
  const k4 = along(0, add(v, k3, d));
  const [y, px, py] = v.map((u, i) => u + (d / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  return { x: 0, y, px, py };
}

export const escaped = ({ x, y }) => x * x + y * y > 9;

/** Il prossimo attraversamento della sezione, o null se non arriva entro `limit` passi. */
export function nextCrossing(state, h = 0.05, limit = 4000) {
  let previous = state;
  for (let i = 0; i < limit; i++) {
    const s = step(previous, h);
    if (escaped(s)) return null;
    if (previous.x < 0 && s.x >= 0) return landOnSection(s);
    previous = s;
  }
  return null;
}

/** Estremi in y della regione accessibile sulla sezione (le due radici vicine di y²/2 − y³/3 = E). */
export function sectionRange(E) {
  const root = (a, b) => {
    const f = (y) => (y * y) / 2 - (y * y * y) / 3 - E;
    for (let i = 0; i < 60; i++) {
      const m = (a + b) / 2;
      if (f(a) * f(m) <= 0) b = m;
      else a = m;
    }
    return (a + b) / 2;
  };
  return [root(-1, 0), E >= ESCAPE ? 1 : root(0, 1)];
}
