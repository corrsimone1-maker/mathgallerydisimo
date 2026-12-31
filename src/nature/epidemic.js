/** Un contagio fra puntini che si muovono in un rettangolo 1 × h: sani, malati, guariti. */

export const HEALTHY = 0;
export const SICK = 1;
export const RECOVERED = 2;
export const IMMUNE = 3;

export const RADIUS = 0.022;
const RATE = 2.2; // probabilità di contagio per secondo di contatto
export const ILLNESS = 4; // secondi

export function town({ count = 320, height = 1, still = 0, vaccinated = 0, first = 3 }, random = Math.random) {
  const people = Array.from({ length: count }, () => {
    const angle = random() * 2 * Math.PI;
    const moves = random() >= still;
    return { x: random(), y: random() * height, vx: moves ? 0.11 * Math.cos(angle) : 0, vy: moves ? 0.11 * Math.sin(angle) : 0, state: random() < vaccinated ? IMMUNE : HEALTHY, age: 0, caused: 0 };
  });
  let seeded = 0;
  for (const p of people) {
    if (seeded < first && p.state === HEALTHY) {
      p.state = SICK;
      seeded++;
    }
  }
  return { people, height, time: 0, random };
}

export function advance(t, dt) {
  const { people, height, random } = t;
  t.time += dt;
  for (const p of people) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 0 || p.x > 1) p.vx *= -1;
    if (p.y < 0 || p.y > height) p.vy *= -1;
    p.x = Math.max(0, Math.min(1, p.x));
    p.y = Math.max(0, Math.min(height, p.y));
  }
  const sick = people.filter((p) => p.state === SICK);
  for (const a of sick) {
    for (const b of people) {
      if (b.state !== HEALTHY || Math.abs(a.x - b.x) > RADIUS || Math.hypot(a.x - b.x, a.y - b.y) > RADIUS) continue;
      if (random() < RATE * dt) {
        b.state = SICK;
        b.age = 0;
        a.caused++;
      }
    }
  }
  for (const p of sick) {
    p.age += dt;
    if (p.age > ILLNESS) p.state = RECOVERED;
  }
  return t;
}

export function counts({ people }) {
  const out = [0, 0, 0, 0];
  for (const p of people) out[p.state]++;
  return out;
}
