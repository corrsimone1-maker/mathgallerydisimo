/* Calcola una fetta della mappa, dal grossolano al fine, fuori dal filo dell'interfaccia. */
import { ejectionTime, inRegion, X_MAX, Y_MAX } from './ejection.js';

onmessage = ({ data: { width, height, part, parts, done } }) => {
  let count = 0;
  for (const size of [8, 4, 2, 1]) {
    let batch = [];
    for (let j = 0; j < height; j += size) {
      for (let i = 0; i < width; i += size) {
        /* le celle già fatte a una scala più grossa non si rifanno */
        if (size < 8 && i % (2 * size) === 0 && j % (2 * size) === 0) continue;
        if (count++ % parts !== part || done[j * width + i]) continue;
        const x = ((i + 0.5) / width) * X_MAX;
        const y = ((j + 0.5) / height) * Y_MAX;
        batch.push(i, j, inRegion(x, y) ? ejectionTime(x, y) : -1);
        if (batch.length >= 3 * 12) {
          postMessage({ size, batch });
          batch = [];
        }
      }
    }
    postMessage({ size, batch });
  }
  postMessage({ finished: true });
};
