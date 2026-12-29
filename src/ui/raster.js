/** Un campo scalare su griglia disegnato in un canvas: si riempie un buffer e lo si ingrandisce. */
export function createRaster(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  image.data.fill(255);
  return {
    width,
    height,
    canvas,
    data: image.data,
    /** Disegna il buffer nel rettangolo dato del canvas di destinazione. */
    draw(g, x, y, w, h, smooth = true) {
      context.putImageData(image, 0, 0);
      g.imageSmoothingEnabled = smooth;
      g.drawImage(canvas, x, y, w, h);
    },
  };
}

/** Il rettangolo più grande di proporzioni w:h al centro del canvas, con un margine. */
export function fitRect({ width, height }, w, h, margin = 0) {
  const k = Math.min((width - 2 * margin) / w, (height - 2 * margin) / h);
  return [(width - w * k) / 2, (height - h * k) / 2, w * k, h * k];
}

/** Coordinate del puntatore in pixel del canvas. */
export function pointer(canvas, event) {
  const box = canvas.getBoundingClientRect();
  return [((event.clientX - box.left) * canvas.width) / box.width, ((event.clientY - box.top) * canvas.height) / box.height];
}

/** Trascinamento con un dito o col mouse: move riceve la posizione e se è il primo tocco. */
export function onDrag(canvas, move) {
  let down = false;
  canvas.addEventListener('pointerdown', (e) => {
    down = true;
    canvas.setPointerCapture(e.pointerId);
    move(pointer(canvas, e), 'start');
  });
  canvas.addEventListener('pointermove', (e) => down && move(pointer(canvas, e), 'move'));
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => {
      if (down) move(pointer(canvas, e), 'end');
      down = false;
    });
  }
}
