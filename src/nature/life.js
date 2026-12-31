/** Il gioco della vita di Conway su una griglia finita: fuori dal bordo è tutto vuoto. */

export function world(width, height) {
  return { width, height, cells: new Uint8Array(width * height), spare: new Uint8Array(width * height) };
}

export function evolve(w) {
  const { width, height, cells, spare } = w;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const j = y + dy;
        if (j < 0 || j >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const i = x + dx;
          if (i >= 0 && i < width && (dx || dy)) n += cells[j * width + i];
        }
      }
      spare[y * width + x] = n === 3 || (n === 2 && cells[y * width + x]) ? 1 : 0;
    }
  }
  w.cells = spare;
  w.spare = cells;
  return w;
}

/** Legge il formato RLE delle figure: b morta, o viva, $ a capo. */
export function parse(rle) {
  const out = [];
  let x = 0;
  let y = 0;
  for (const [, count, tag] of rle.matchAll(/(\d*)([bo$!])/g)) {
    const n = count ? +count : 1;
    if (tag === '$') {
      y += n;
      x = 0;
    } else if (tag !== '!') {
      if (tag === 'o') for (let i = 0; i < n; i++) out.push([x + i, y]);
      x += n;
    }
  }
  return out;
}

export function place(w, cells, x, y) {
  for (const [i, j] of cells) if (i + x >= 0 && i + x < w.width && j + y >= 0 && j + y < w.height) w.cells[(j + y) * w.width + i + x] = 1;
  return w;
}

export const population = (w) => w.cells.reduce((s, c) => s + c, 0);

export const PATTERNS = {
  Aliante: 'bo$2bo$3o!',
  'Cannone di alianti': '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!',
  'Cinque cellule': 'b2o$2o$bo!',
  Pulsar: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!',
  Astronave: 'bo2bo$o$o3bo$4o!',
};
