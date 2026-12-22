/**
 * Copertine delle sale non ancora aperte. Sono immagini statiche, non simulazioni.
 */

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Ritratto di fase della mappa standard p' = p + K sin θ, θ' = θ + p' (mod 2π)
 * a K = 0.9716, circa il valore di Greene in cui si rompe l'ultima curva invariante rotazionale.
 */
export function drawStandardMap(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const K = 0.9716;
  const TAU = 2 * Math.PI;
  const orbits = 52;
  for (let n = 0; n < orbits; n++) {
    let theta = n % 2 ? Math.PI : 0.02;
    let p = (TAU * (n + 0.5)) / orbits;
    const tone = n / orbits;
    g.fillStyle = n % 7 === 3 ? 'rgba(237,232,218,0.75)' : `rgba(${40 + 90 * tone},${170 + 60 * tone},${165 + 50 * tone},0.62)`;
    for (let i = 0; i < 700; i++) {
      p = (((p + K * Math.sin(theta)) % TAU) + TAU) % TAU;
      theta = (theta + p) % TAU;
      g.fillRect((theta / TAU) * width, (1 - p / TAU) * height, 1.15, 1.15);
    }
  }
  return canvas.toDataURL('image/png');
}

/** Due camere di particelle separate da una parete con una porta. */
export function drawChambers(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [side, count, warm] of [[0, 90, true], [1, 90, false]]) {
    for (let i = 0; i < count; i++) {
      const x = side * (width / 2) + 24 + random() * (width / 2 - 48);
      const y = 40 + random() * (height - 80);
      const angle = random() * Math.PI * 2;
      const speed = warm ? 16 + random() * 18 : 3 + random() * 6;
      const color = warm ? '237,232,218' : '60,200,184';
      const trail = g.createLinearGradient(x, y, x - Math.cos(angle) * speed, y - Math.sin(angle) * speed);
      trail.addColorStop(0, `rgba(${color},0.8)`);
      trail.addColorStop(1, `rgba(${color},0)`);
      g.strokeStyle = trail;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - Math.cos(angle) * speed, y - Math.sin(angle) * speed);
      g.stroke();
      g.fillStyle = `rgb(${color})`;
      g.beginPath();
      g.arc(x, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(167,230,220,0.55)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(width / 2, 20);
  g.lineTo(width / 2, height / 2 - 36);
  g.moveTo(width / 2, height / 2 + 36);
  g.lineTo(width / 2, height - 20);
  g.moveTo(width / 2, height / 2 - 36);
  g.lineTo(width / 2 + 30, height / 2 + 24);
  g.stroke();
  return canvas.toDataURL('image/png');
}
