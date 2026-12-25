/**
 * Pendolo di Kapitza in unità adimensionali: tempo τ = ω₀t con ω₀² = g/ℓ, ε = a/ℓ, Ω = ω/ω₀,
 * θ misurato dalla verticale verso l'alto:  θ'' = (1 − εΩ² cos Ωτ) sin θ.
 */
export const timeStep = (Omega) => Math.min(0.01, (2 * Math.PI) / (60 * Omega));

export function step({ t, th, v }, eps, Omega, h = timeStep(Omega)) {
  const f = (t, th) => (1 - eps * Omega * Omega * Math.cos(Omega * t)) * Math.sin(th);
  const k1 = [v, f(t, th)];
  const k2 = [v + (h / 2) * k1[1], f(t + h / 2, th + (h / 2) * k1[0])];
  const k3 = [v + (h / 2) * k2[1], f(t + h / 2, th + (h / 2) * k2[0])];
  const k4 = [v + h * k3[1], f(t + h, th + h * k3[0])];
  return {
    t: t + h,
    th: th + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    v: v + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  };
}

/** Partenza da fermo con angolo lento Θ: l'oscillazione veloce ε sin Θ cos Ωτ è già inclusa. */
export const release = (slow, eps) => ({ t: 0, th: slow + eps * Math.sin(slow), v: 0 });
export const slowAngle = ({ t, th }, eps, Omega) => th - eps * Math.sin(th) * Math.cos(Omega * t);

/** Potenziale efficace mediato, in unità g/ℓ. */
export const effective = (th, eps, Omega) => Math.cos(th) + ((eps * Omega) ** 2 / 4) * Math.sin(th) ** 2;

/** Traccia della matrice di monodromia di y'' + (a − 2q cos 2z) y = 0 sul periodo π. */
export function mathieuTrace(a, q, steps = 200) {
  const h = Math.PI / steps;
  const k = (z) => -(a - 2 * q * Math.cos(2 * z));
  const solve = (y, v) => {
    for (let n = 0; n < steps; n++) {
      const z = n * h;
      const [k0, km, k1] = [k(z), k(z + h / 2), k(z + h)];
      const a1 = v, b1 = k0 * y;
      const a2 = v + (h / 2) * b1, b2 = km * (y + (h / 2) * a1);
      const a3 = v + (h / 2) * b2, b3 = km * (y + (h / 2) * a2);
      const a4 = v + h * b3, b4 = k1 * (y + h * a3);
      y += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
      v += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    }
    return [y, v];
  };
  return solve(1, 0)[0] + solve(0, 1)[1];
}

/** Parametri di Mathieu (z = ωt/2) della linearizzazione: in alto a = −4/Ω², in basso +4/Ω²; q = 2ε. */
export const mathieuPoint = (eps, Omega, top) => ({ a: ((top ? -4 : 4) / Omega ** 2), q: 2 * eps });

export function linearlyStable(eps, Omega, top) {
  const { a, q } = mathieuPoint(eps, Omega, top);
  return Math.abs(mathieuTrace(a, q)) < 2;
}
