/**
 * I tavoli e la fisica del biliardo: urti calcolati in forma chiusa (rette, cerchi, ellisse),
 * coordinate di Birkhoff (s, p = cos φ), con s lunghezza d'arco normalizzata percorrendo il bordo
 * col tavolo a sinistra, e φ angolo fra la velocità uscente e la tangente.
 */
const TAU = 2 * Math.PI;
const EPS = 1e-9;
const mod = (a, n) => ((a % n) + n) % n;

const seg = (p, q) => ({ type: 'seg', p, q, length: Math.hypot(q[0] - p[0], q[1] - p[1]) });
const arc = (c, r, from, to) => ({ type: 'arc', c, r, from, to, length: r * (to - from) });

/* lunghezza d'arco dell'ellisse: tabella cumulativa, interpolata nei due versi */
function ellipseWall(a, b, n = 4096) {
  const table = new Float64Array(n + 1);
  const speed = (t) => Math.hypot(a * Math.sin(t), b * Math.cos(t));
  const h = TAU / n;
  for (let i = 0; i < n; i++) table[i + 1] = table[i] + (h / 6) * (speed(i * h) + 4 * speed((i + 0.5) * h) + speed((i + 1) * h));
  const lengthAt = (t) => {
    const u = mod(t, TAU) / h;
    const i = Math.min(n - 1, Math.floor(u));
    // Simpson sul pezzo di intervallo
    const t0 = i * h;
    const d = (u - i) * h;
    return table[i] + (d / 6) * (speed(t0) + 4 * speed(t0 + d / 2) + speed(t0 + d));
  };
  const angleAt = (l) => {
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (table[mid] <= l) lo = mid;
      else hi = mid;
    }
    let t = h * (lo + (l - table[lo]) / (table[lo + 1] - table[lo]));
    for (let k = 0; k < 3; k++) t -= (lengthAt(t) - l) / speed(t);
    return t;
  };
  return { type: 'ellipse', a, b, length: table[n], lengthAt, angleAt };
}

function polygonTable(walls, extra) {
  let total = 0;
  for (const wall of walls) { wall.offset = total; total += wall.length; }
  return { walls, perimeter: total, ...extra };
}

const L = 0.6;
const W = 0.35;
const H = 0.9;
const R = 0.25;
const inBox = (x, y, x0, y0, x1, y1) => x > x0 && x < x1 && y > y0 && y < y1;

export const TABLES = {
  ellisse: polygonTable([ellipseWall(1, 0.65)], {
    id: 'ellisse', name: 'Ellisse', box: [-1, -0.65, 1, 0.65], foci: Math.sqrt(1 - 0.65 ** 2),
    inside: (x, y) => x * x + (y / 0.65) ** 2 < 1,
  }),
  stadio: polygonTable(
    [seg([-L, -L], [L, -L]), arc([L, 0], L, -Math.PI / 2, Math.PI / 2), seg([L, L], [-L, L]), arc([-L, 0], L, Math.PI / 2, (3 * Math.PI) / 2)],
    { id: 'stadio', name: 'Stadio', box: [-2 * L, -L, 2 * L, L], inside: (x, y) => Math.hypot(x - Math.max(-L, Math.min(L, x)), y) < L },
  ),
  fungo: polygonTable(
    [seg([-W, -H], [W, -H]), seg([W, -H], [W, 0]), seg([W, 0], [1, 0]), arc([0, 0], 1, 0, Math.PI), seg([-1, 0], [-W, 0]), seg([-W, 0], [-W, -H])],
    { id: 'fungo', name: 'Fungo', stem: W, box: [-1, -H, 1, 1], inside: (x, y) => (y > 0 && x * x + y * y < 1) || inBox(x, y, -W, -H, W, 1e-9) },
  ),
  elle: polygonTable(
    [seg([0, 0], [2, 0]), seg([2, 0], [2, 1]), seg([2, 1], [1, 1]), seg([1, 1], [1, 2]), seg([1, 2], [0, 2]), seg([0, 2], [0, 0])],
    { id: 'elle', name: 'L', box: [0, 0, 2, 2], inside: (x, y) => inBox(x, y, 0, 0, 2, 1) || inBox(x, y, 0, 0, 1, 2) },
  ),
  sinai: {
    id: 'sinai', name: 'Sinai', torus: true, radius: R, perimeter: TAU * R, walls: [], box: [-0.5, -0.5, 0.5, 0.5],
    inside: (x, y) => Math.abs(x) <= 0.5 && Math.abs(y) <= 0.5 && Math.hypot(x, y) > R,
  },
};

/** Normale interna (verso il tavolo) nel punto di una parete. */
function inwardNormal(wall, x, y) {
  if (wall.type === 'seg') return [-(wall.q[1] - wall.p[1]) / wall.length, (wall.q[0] - wall.p[0]) / wall.length];
  if (wall.type === 'arc') return [(wall.c[0] - x) / wall.r, (wall.c[1] - y) / wall.r];
  const g = [x / wall.a ** 2, y / wall.b ** 2];
  const n = Math.hypot(...g);
  return [-g[0] / n, -g[1] / n];
}

const roots = (A, B, C) => {
  const D = B * B - 4 * A * C;
  if (D < 0) return [];
  const q = -(B + Math.sign(B || 1) * Math.sqrt(D)) / 2;
  return q === 0 ? [0] : [q / A, C / q];
};

/** Tempo del primo urto contro la parete uscendo dal tavolo, oppure Infinity. */
function hitTime(wall, x, y, vx, vy) {
  const leaving = (t) => {
    const n = inwardNormal(wall, x + t * vx, y + t * vy);
    return n[0] * vx + n[1] * vy < -1e-12;
  };
  let best = Infinity;
  if (wall.type === 'seg') {
    const dx = wall.q[0] - wall.p[0];
    const dy = wall.q[1] - wall.p[1];
    const den = vx * dy - vy * dx;
    if (Math.abs(den) < 1e-14) return best;
    const t = ((wall.p[0] - x) * dy - (wall.p[1] - y) * dx) / den;
    const u = ((wall.p[0] - x) * vy - (wall.p[1] - y) * vx) / den;
    return t > EPS && u >= -1e-10 && u <= 1 + 1e-10 && leaving(t) ? t : best;
  }
  let candidates;
  if (wall.type === 'arc') {
    const [px, py] = [x - wall.c[0], y - wall.c[1]];
    candidates = roots(vx * vx + vy * vy, 2 * (px * vx + py * vy), px * px + py * py - wall.r ** 2);
  } else {
    const [a2, b2] = [wall.a ** 2, wall.b ** 2];
    candidates = roots(vx * vx / a2 + vy * vy / b2, 2 * (x * vx / a2 + y * vy / b2), x * x / a2 + y * y / b2 - 1);
  }
  for (const t of candidates) {
    if (t <= EPS || t >= best || !leaving(t)) continue;
    if (wall.type === 'arc') {
      const angle = mod(Math.atan2(y + t * vy - wall.c[1], x + t * vx - wall.c[0]) - wall.from, TAU);
      if (angle > wall.to - wall.from + 1e-9 && angle < TAU - 1e-9) continue;
    }
    best = t;
  }
  return best;
}

/** Lunghezza d'arco (normalizzata) di un punto del bordo. */
function arcPosition(table, wall, x, y) {
  let local;
  if (wall.type === 'seg') local = Math.hypot(x - wall.p[0], y - wall.p[1]);
  else if (wall.type === 'arc') {
    let angle = mod(Math.atan2(y - wall.c[1], x - wall.c[0]) - wall.from, TAU);
    if (angle > TAU - 1e-6) angle = 0;
    local = wall.r * angle;
  } else local = wall.lengthAt(Math.atan2(y / wall.b, x / wall.a));
  return mod((wall.offset + local) / table.perimeter, 1);
}

function reflect(vx, vy, [nx, ny]) {
  const k = 2 * (vx * nx + vy * ny);
  const [ux, uy] = [vx - k * nx, vy - k * ny];
  const norm = Math.hypot(ux, uy);
  return [ux / norm, uy / norm];
}

/* toro con un disco: si attraversa una cella per volta finché non si incontra il disco */
function nextOnTorus(table, { x, y, vx, vy }) {
  const path = [];
  for (let cell = 0; cell < 60; cell++) {
    const tx = vx ? ((vx > 0 ? 0.5 : -0.5) - x) / vx : Infinity;
    const ty = vy ? ((vy > 0 ? 0.5 : -0.5) - y) / vy : Infinity;
    const exit = Math.min(tx, ty);
    const t = roots(vx * vx + vy * vy, 2 * (x * vx + y * vy), x * x + y * y - table.radius ** 2)
      .filter((t) => t > EPS && t <= exit && (x + t * vx) * vx + (y + t * vy) * vy < 0)
      .sort((a, b) => a - b)[0];
    const end = t ?? exit;
    const [ex, ey] = [x + end * vx, y + end * vy];
    path.push([x, y, ex, ey]);
    if (t !== undefined) {
      const r = Math.hypot(ex, ey);
      const n = [ex / r, ey / r];
      const [ux, uy] = reflect(vx, vy, n);
      const hx = n[0] * table.radius;
      const hy = n[1] * table.radius;
      // il bordo del disco si percorre in senso orario (il tavolo resta a sinistra)
      const s = mod(-Math.atan2(hy, hx) / TAU, 1);
      return { x: hx, y: hy, vx: ux, vy: uy, s, p: ux * n[1] - uy * n[0], wall: 0, path };
    }
    x = tx <= ty ? -Math.sign(vx) * 0.5 : ex;
    y = ty <= tx ? -Math.sign(vy) * 0.5 : ey;
  }
  return { x, y, vx, vy, miss: true, path }; // orizzonte infinito: certe direzioni non urtano mai
}

/** Dallo stato { x, y, vx, vy } (velocità unitaria) al prossimo urto, con la velocità già riflessa. */
export function nextCollision(table, state) {
  if (table.torus) return nextOnTorus(table, state);
  const { x, y, vx, vy } = state;
  let best = Infinity;
  let index = -1;
  const times = table.walls.map((wall) => hitTime(wall, x, y, vx, vy));
  times.forEach((t, i) => { if (t < best) { best = t; index = i; } });
  if (index < 0) return { x, y, vx, vy, miss: true, path: [] };
  const hx = x + best * vx;
  const hy = y + best * vy;
  const wall = table.walls[index];
  const normal = inwardNormal(wall, hx, hy);
  let [ux, uy] = reflect(vx, vy, normal);
  // in uno spigolo a squadra si urtano due pareti insieme: la pallina torna indietro
  times.forEach((t, i) => {
    if (i !== index && t - best < 1e-9) {
      const n = inwardNormal(table.walls[i], hx, hy);
      if (ux * n[0] + uy * n[1] < -1e-9) [ux, uy] = reflect(ux, uy, n);
    }
  });
  return {
    x: hx, y: hy, vx: ux, vy: uy, wall: index,
    s: arcPosition(table, wall, hx, hy),
    p: ux * normal[1] - uy * normal[0],
    path: [[x, y, hx, hy]],
  };
}

/** Lo stato che parte dal bordo nel punto s con cos φ = p. */
export function fromBirkhoff(table, s, p) {
  const q = Math.sqrt(Math.max(0, 1 - p * p));
  let x;
  let y;
  let n;
  if (table.torus) {
    const angle = -mod(s, 1) * TAU;
    n = [Math.cos(angle), Math.sin(angle)];
    [x, y] = [n[0] * table.radius, n[1] * table.radius];
  } else {
    let l = mod(s, 1) * table.perimeter;
    const wall = table.walls.find((w) => l <= w.offset + w.length) || table.walls.at(-1);
    l -= wall.offset;
    if (wall.type === 'seg') {
      const k = l / wall.length;
      [x, y] = [wall.p[0] + k * (wall.q[0] - wall.p[0]), wall.p[1] + k * (wall.q[1] - wall.p[1])];
    } else if (wall.type === 'arc') {
      const angle = wall.from + l / wall.r;
      [x, y] = [wall.c[0] + wall.r * Math.cos(angle), wall.c[1] + wall.r * Math.sin(angle)];
    } else {
      const angle = wall.angleAt(l);
      [x, y] = [wall.a * Math.cos(angle), wall.b * Math.sin(angle)];
    }
    n = inwardNormal(wall, x, y);
  }
  const tangent = [n[1], -n[0]];
  return { x, y, vx: p * tangent[0] + q * n[0], vy: p * tangent[1] + q * n[1] };
}

/** Ellisse: prodotto dei momenti angolari rispetto ai due fuochi, conservato a ogni urto. */
export function focalProduct(table, { x, y, vx, vy }) {
  const f = table.foci;
  return ((x - f) * vy - y * vx) * ((x + f) * vy - y * vx);
}

/** La conica confocale a cui le corde restano tangenti: ellisse se il prodotto è > 0, iperbole se < 0. */
export function caustic(table, state) {
  const P = focalProduct(table, state);
  const c2 = table.foci ** 2;
  if (Math.abs(P) < 1e-6) return { type: 'fuochi', P };
  return P > 0 ? { type: 'ellisse', P, a: Math.sqrt(c2 + P), b: Math.sqrt(P) } : { type: 'iperbole', P, a: Math.sqrt(Math.max(0, c2 + P)), b: Math.sqrt(-P) };
}

/** Sviluppo del tavolo a L: la riflessione sulla parete urtata si compone con la copia corrente X = sx·x + tx. */
export function unfoldStep(table, copy, wallIndex) {
  const wall = table.walls[wallIndex];
  const [sx, tx, sy, ty] = copy;
  return wall.p[0] === wall.q[0]
    ? [-sx, tx + 2 * wall.p[0] * sx, sy, ty]
    : [sx, tx, -sy, ty + 2 * wall.p[1] * sy];
}
