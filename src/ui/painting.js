/** Disegno progressivo di un campo sul piano: prima a blocchi di 4 pixel, poi di 2, poi pieno. */
import { createRaster } from './raster.js';

export class Painting {
  /** value(x, y, iterazioni) calcola il punto; paint(data, indice, valore) lo colora. */
  constructor(value, paint) {
    this.value = value;
    this.paint = paint;
    this.queue = [];
    this.shown = null;
  }

  restart(width, height, view) {
    this.size = [width, height];
    this.view = view;
    this.queue = [4, 2, 1];
    this.job = null;
  }

  /* passa ms millisecondi a calcolare; dà vero se c’è un’immagine nuova */
  work(ms) {
    const end = performance.now() + ms;
    let fresh = false;
    while (this.queue.length) {
      const block = this.queue[0];
      const [width, height] = this.size;
      this.job ??= { raster: createRaster(Math.ceil(width / block), Math.ceil(height / block)), row: 0 };
      const { raster } = this.job;
      const { x, y, unit, iterations } = this.view;
      while (this.job.row < raster.height) {
        const j = this.job.row++;
        const im = y - ((j + 0.5) * block - height / 2) * unit;
        for (let i = 0; i < raster.width; i++) {
          const re = x + ((i + 0.5) * block - width / 2) * unit;
          this.paint(raster.data, 4 * (j * raster.width + i), this.value(re, im, iterations));
        }
        /* il primo passaggio si fa tutto in una volta: segue il dito senza strappi */
        if (block < 4 && performance.now() > end) return fresh;
      }
      this.shown = { raster, block };
      this.job = null;
      this.queue.shift();
      fresh = true;
      if (performance.now() > end) break;
    }
    return fresh;
  }

  draw(g) {
    if (!this.shown) return;
    const { raster, block } = this.shown;
    raster.draw(g, 0, 0, raster.width * block, raster.height * block, block > 1);
  }
}
