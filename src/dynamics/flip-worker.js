/**
 * Calcola la mappa fuori dal filo principale, dal grossolano al fine (blocchi di 8, 4, 2, 1 pixel).
 * Per la simmetria (θ1, θ2) → (−θ1, −θ2) basta la metà superiore.
 */
import { flipTime, anglesAt } from './flip.js';

self.onmessage = ({ data: { n, values } }) => {
  for (const size of [8, 4, 2, 1]) {
    let batch = [];
    for (let j = 0; j < n / 2; j += size) {
      for (let i = 0; i < n; i += size) {
        const done = !Number.isNaN(values[j * n + i]);
        /* già calcolato a un livello più grossolano: non c'è niente da ridisegnare */
        if (size < 8 && i % (2 * size) === 0 && j % (2 * size) === 0) continue;
        if (!done) values[j * n + i] = flipTime(...anglesAt(i, j, n));
        batch.push(i, j, values[j * n + i]);
      }
      if (batch.length > 900) {
        self.postMessage({ size, batch });
        batch = [];
      }
    }
    self.postMessage({ size, batch });
  }
  self.postMessage({ done: true });
};
