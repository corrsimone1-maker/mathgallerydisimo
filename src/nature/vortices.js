/** Vortici puntiformi nel piano ideale, e lo strato di vortici periodico di Krasny. */

const SOFT = 1e-4;

/** Velocità nel punto (x, y) generata dai vortici [x, y, Γ]; `soft` smussa il centro. */
export function velocity(x, y, vortices, soft = SOFT) {
  let u = 0;
  let v = 0;
  for (const [a, b, gamma] of vortices) {
    const dx = x - a;
    const dy = y - b;
    const r2 = dx * dx + dy * dy;
    if (r2 === 0) continue;
    const k = gamma / (2 * Math.PI * (r2 + soft));
    u -= k * dy;
    v += k * dx;
  }
  return [u, v];
}

function rk4(points, field, h) {
  const shift = (k, c) => points.map((p, i) => [p[0] + c * k[i][0], p[1] + c * k[i][1], p[2]]);
  const k1 = field(points, points);
  const p2 = shift(k1, h / 2);
  const k2 = field(p2, p2);
  const p3 = shift(k2, h / 2);
  const k3 = field(p3, p3);
  const p4 = shift(k3, h);
  const k4 = field(p4, p4);
  const next = points.map((p, i) => [p[0] + (h / 6) * (k1[i][0] + 2 * k2[i][0] + 2 * k3[i][0] + k4[i][0]), p[1] + (h / 6) * (k1[i][1] + 2 * k2[i][1] + 2 * k3[i][1] + k4[i][1]), p[2]]);
  return { next, middle: p3 };
}

/** Un passo: i vortici si muovono fra loro; le particelle di inchiostro [x, y] li seguono senza pesare. */
export function advance(vortices, ink, h) {
  const { next, middle } = rk4(vortices, (p) => p.map(([x, y]) => velocity(x, y, p)), h);
  for (const q of ink) {
    const [u, v] = velocity(q[0], q[1], vortices, 0.004);
    const [um, vm] = velocity(q[0] + (u * h) / 2, q[1] + (v * h) / 2, middle, 0.004);
    q[0] += um * h;
    q[1] += vm * h;
  }
  return next;
}

/** L’hamiltoniana: −(1/4π) Σ_{j<k} Γⱼ Γₖ log r². Si conserva. */
export function energy(vortices) {
  let h = 0;
  for (let j = 0; j < vortices.length; j++) {
    for (let k = j + 1; k < vortices.length; k++) {
      const r2 = (vortices[j][0] - vortices[k][0]) ** 2 + (vortices[j][1] - vortices[k][1]) ** 2;
      h -= (vortices[j][2] * vortices[k][2] * Math.log(r2 + SOFT)) / (4 * Math.PI);
    }
  }
  return h;
}

/** Strato di vortici di periodo 1 leggermente ondulato (Krasny 1986). */
export function sheet(n = 200, wiggle = 0.01) {
  return Array.from({ length: n }, (_, i) => {
    const a = i / n;
    return [a + wiggle * Math.sin(2 * Math.PI * a), -wiggle * Math.sin(2 * Math.PI * a)];
  });
}

export function advanceSheet(points, h, delta = 0.5) {
  const field = (p) => {
    const n = p.length;
    const out = p.map(() => [0, 0]);
    const ch = new Float64Array(n);
    const sh = new Float64Array(n);
    const c = new Float64Array(n);
    const s = new Float64Array(n);
    /* cosh e cos di differenze con le formule di addizione: un solo giro di funzioni trascendenti */
    for (let i = 0; i < n; i++) {
      const y = 2 * Math.PI * p[i][1];
      const x = 2 * Math.PI * p[i][0];
      ch[i] = Math.cosh(y);
      sh[i] = Math.sinh(y);
      c[i] = Math.cos(x);
      s[i] = Math.sin(x);
    }
    for (let j = 0; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const cosh = ch[j] * ch[k] - sh[j] * sh[k];
        const sinh = sh[j] * ch[k] - ch[j] * sh[k];
        const cos = c[j] * c[k] + s[j] * s[k];
        const sin = s[j] * c[k] - c[j] * s[k];
        const d = (2 * n) * (cosh - cos + delta * delta);
        out[j][0] -= sinh / d;
        out[j][1] += sin / d;
        out[k][0] += sinh / d;
        out[k][1] -= sin / d;
      }
    }
    return out;
  };
  return rk4(points, field, h).next.map(([x, y]) => [x, y]);
}
