/** Percolazione di sito su griglia quadrata, raccontata come un incendio. */

export const THRESHOLD = 0.592746;

export function forest(width, height, density, random = Math.random) {
  const trees = new Uint8Array(width * height);
  for (let i = 0; i < trees.length; i++) trees[i] = random() < density ? 1 : 0;
  return { width, height, trees };
}

/** A che turno brucia ogni albero (−1: mai), partendo dal bordo sinistro, fra vicini di lato. */
export function burn({ width, height, trees }) {
  const time = new Int32Array(width * height).fill(-1);
  let front = [];
  for (let y = 0; y < height; y++) {
    if (trees[y * width]) {
      time[y * width] = 0;
      front.push(y * width);
    }
  }
  let turns = 0;
  let crossed = false;
  while (front.length) {
    turns++;
    const next = [];
    for (const i of front) {
      const x = i % width;
      if (x === width - 1) crossed = true;
      for (const j of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (j >= 0 && j < trees.length && trees[j] && time[j] < 0) {
          time[j] = turns;
          next.push(j);
        }
      }
    }
    front = next;
  }
  return { time, turns, crossed };
}

/** La frazione di boschi quadrati di lato n in cui il fuoco arriva dall’altra parte. */
export function chance(density, n, trials, random) {
  let hits = 0;
  for (let t = 0; t < trials; t++) if (burn(forest(n, n, density, random)).crossed) hits++;
  return hits / trials;
}
