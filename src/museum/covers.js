/**
 * Copertine delle sale non ancora aperte. Sono immagini statiche, non simulazioni.
 */
import { sectionState, nextCrossing } from '../dynamics/henon.js';
import { ATTRACTORS, shape } from '../dynamics/attractors.js';
import { omega, lagrangePoints } from '../celestial/restricted.js';
import { figureEight, burrau, step as eightStep, EIGHT_PERIOD } from '../celestial/nbody.js';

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
    g.fillStyle = n % 7 === 3 ? 'rgba(234,215,166,0.85)' : `rgba(${120 + 100 * tone},${135 + 95 * tone},${180 + 50 * tone},0.62)`;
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
      const color = warm ? '241,234,219' : '196,165,107';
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
  g.strokeStyle = 'rgba(234,215,166,0.6)';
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

/** Traiettoria nello stadio di Bunimovich (segmenti retti, riflessione speculare). */
export function drawStadium(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const r = width * 0.22;
  const a = width * 0.2; // semilunghezza dei lati rettilinei
  const cx = width / 2;
  const cy = height / 2;
  const inside = (x, y) => Math.hypot(x - Math.max(-a, Math.min(a, x)), y) < r;
  let x = 3;
  let y = -7;
  let vx = Math.cos(0.83);
  let vy = Math.sin(0.83);
  g.strokeStyle = 'rgba(234,215,166,0.42)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(cx + x, cy + y);
  for (let bounce = 0; bounce < 70; bounce++) {
    while (inside(x + vx, y + vy)) {
      x += vx;
      y += vy;
    }
    g.lineTo(cx + x, cy + y);
    let nx = x - Math.max(-a, Math.min(a, x));
    let ny = y;
    const n = Math.hypot(nx, ny);
    nx /= n;
    ny /= n;
    const dot = vx * nx + vy * ny;
    vx -= 2 * dot * nx;
    vy -= 2 * dot * ny;
  }
  g.stroke();
  g.strokeStyle = 'rgba(241,234,219,0.85)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(cx + a, cy, r, -Math.PI / 2, Math.PI / 2);
  g.arc(cx - a, cy, r, Math.PI / 2, (3 * Math.PI) / 2);
  g.closePath();
  g.stroke();
  return canvas.toDataURL('image/png');
}

/** La mappa del gatto [[2,1],[1,1]] applicata due volte a un disco su un reticolo. */
export function drawCatMap(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const N = 56;
  const side = width * 0.68;
  const x0 = (width - side) / 2;
  const y0 = (height - side) / 2;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (Math.hypot(i - N / 2, j - N / 2) > N * 0.3) continue;
      let x = i;
      let y = j;
      for (let k = 0; k < 2; k++) [x, y] = [(2 * x + y) % N, (x + y) % N];
      g.fillStyle = i < N / 2 ? 'rgba(234,215,166,0.85)' : 'rgba(170,184,225,0.8)';
      g.fillRect(x0 + (x / N) * side, y0 + (1 - (y + 1) / N) * side, side / N - 1, side / N - 1);
    }
  }
  return canvas.toDataURL('image/png');
}

/** Il pendolo rovesciato e il punto di sospensione che vibra. */
export function drawKapitza(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const cx = width / 2;
  const base = height * 0.68;
  const length = height * 0.38;
  for (let k = -5; k <= 5; k++) {
    const angle = 0.55 * Math.sin((k / 5) * (Math.PI / 2));
    const y = base + 16 * Math.cos(k * Math.PI);
    const alpha = k === 3 ? 0.95 : 0.16;
    g.strokeStyle = g.fillStyle = `rgba(234,215,166,${alpha})`;
    g.lineWidth = k === 3 ? 2 : 1;
    g.beginPath();
    g.moveTo(cx, y);
    g.lineTo(cx + length * Math.sin(angle), y - length * Math.cos(angle));
    g.stroke();
    g.beginPath();
    g.arc(cx + length * Math.sin(angle), y - length * Math.cos(angle), k === 3 ? 13 : 9, 0, 2 * Math.PI);
    g.fill();
  }
  g.strokeStyle = 'rgba(241,234,219,0.7)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(cx, base - 34);
  g.lineTo(cx, base + 34);
  g.moveTo(cx - 5, base - 27);
  g.lineTo(cx, base - 34);
  g.lineTo(cx + 5, base - 27);
  g.moveTo(cx - 5, base + 27);
  g.lineTo(cx, base + 34);
  g.lineTo(cx + 5, base + 27);
  g.stroke();
  return canvas.toDataURL('image/png');
}

/** Sezione di Poincaré di Hénon–Heiles a E = 1/8. */
export function drawHenon(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const E = 1 / 8;
  const k = width * 0.95;
  for (let i = 0; i < 15; i++) {
    let state = i < 9 ? sectionState(-0.36 + 0.09 * i, 0, E) : sectionState(0, (i % 2 ? 1 : -1) * (0.08 + 0.045 * (i - 9)), E);
    g.fillStyle = i % 5 === 2 ? 'rgba(234,215,166,0.9)' : `rgba(${130 + 6 * i},${145 + 6 * i},${195 + 3 * i},0.7)`;
    for (let n = 0; state && n < 260; n++) {
      g.fillRect(width / 2 + (state.y - 0.1) * k, height / 2 - state.py * k, 1.4, 1.4);
      state = nextCrossing(state, 0.08);
    }
  }
  return canvas.toDataURL('image/png');
}

/** L’attrattore di Lorenz visto nel piano (x, z). */
export function drawLorenz(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const k = width / 48;
  const points = shape(ATTRACTORS.lorenz, 5000);
  g.lineWidth = 0.8;
  for (let i = 1; i < points.length; i++) {
    g.strokeStyle = points[i][0] > 0 ? 'rgba(234,215,166,0.45)' : 'rgba(170,184,225,0.45)';
    g.beginPath();
    g.moveTo(width / 2 + points[i - 1][0] * k, height / 2 - (points[i - 1][2] - 25) * k);
    g.lineTo(width / 2 + points[i][0] * k, height / 2 - (points[i][2] - 25) * k);
    g.stroke();
  }
  return canvas.toDataURL('image/png');
}

/** La figura a otto con i tre corpi a un terzo di periodo l’uno dall’altro. */
export function drawEight(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const k = width / 2.55;
  const system = figureEight();
  const points = [];
  while (system.t < EIGHT_PERIOD) {
    eightStep(system, 0.02);
    points.push([width / 2 + k * system.x[0], height / 2 - k * system.x[1]]);
  }
  g.strokeStyle = 'rgba(170,184,225,0.6)';
  g.lineWidth = 2;
  g.beginPath();
  points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p));
  g.closePath();
  g.stroke();
  ['255,221,140', '140,190,230', '232,150,128'].forEach((color, i) => {
    const [x, y] = points[Math.floor(((i / 3 + 0.08) % 1) * points.length)];
    g.fillStyle = `rgb(${color})`;
    g.beginPath();
    g.arc(x, y, 9, 0, 2 * Math.PI);
    g.fill();
  });
  return canvas.toDataURL('image/png');
}

/** Le prime scie del triangolo pitagorico. */
export function drawBurrau(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const k = width / 7.6;
  const system = burrau();
  const paths = [[], [], []];
  while (system.t < 16) {
    eightStep(system, 0.01);
    paths.forEach((p, i) => p.push([width / 2 + k * system.x[2 * i], height * 0.42 - k * system.x[2 * i + 1]]));
  }
  ['255,221,140', '140,190,230', '232,150,128'].forEach((color, i) => {
    g.strokeStyle = `rgba(${color},0.6)`;
    g.lineWidth = 1.6;
    g.beginPath();
    paths[i].forEach((p, n) => g[n ? 'lineTo' : 'moveTo'](...p));
    g.stroke();
    g.fillStyle = `rgb(${color})`;
    g.beginPath();
    g.arc(...paths[i].at(-1), 7 + i, 0, 2 * Math.PI);
    g.fill();
  });
  return canvas.toDataURL('image/png');
}

/** Curve di livello del potenziale efficace e i cinque punti di Lagrange (μ esagerato). */
export function drawLagrange(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const mu = 0.12;
  const k = width / 3;
  const [cx, cy] = [width / 2, height * 0.42];
  const image = g.createImageData(width, height);
  const band = (i, j) => Math.floor(7 * Math.log(2 * omega(mu, (i - cx) / k, (cy - j) / k) - 2.6));
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const b = band(i, j);
      if (b !== band(i + 1, j) || b !== band(i, j + 1)) image.data.set([170, 184, 225, b > 7 ? 0 : 130], 4 * (j * width + i));
    }
  }
  g.putImageData(image, 0, 0);
  const dot = ([x, y], r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(cx + k * x, cy - k * y, r, 0, 2 * Math.PI);
    g.fill();
  };
  dot([-mu, 0], 15, '#ffdd8c');
  dot([1 - mu, 0], 9, '#e89680');
  for (const p of lagrangePoints(mu)) dot(p, 4.5, '#f1eadb');
  return canvas.toDataURL('image/png');
}

/** Una coppia stretta e, lontanissima, una terza stella (scala non rispettata). */
export function drawAlpha(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const [cx, cy] = [width / 2, height * 0.4];
  const ring = (x, y, a, b, color) => {
    g.strokeStyle = color;
    g.lineWidth = 1.8;
    g.beginPath();
    g.ellipse(x, y, a, b, -0.35, 0, 2 * Math.PI);
    g.stroke();
  };
  const dot = (x, y, r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  };
  ring(cx + 26, cy - 10, width * 0.42, width * 0.26, 'rgba(232,150,128,0.55)');
  ring(cx, cy, 36, 22, 'rgba(170,184,225,0.7)');
  dot(cx - 26, cy + 14, 13, '#ffdd8c');
  dot(cx + 30, cy - 16, 10, '#8cbee6');
  dot(cx + 26 + width * 0.39, cy - 10 - width * 0.155, 6, '#e89680');
  return canvas.toDataURL('image/png');
}

/** Le orbite che si allungano: la stessa ellisse a eccentricità crescente, con un fuoco comune. */
export function drawKozai(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const a = width * 0.3;
  g.translate(width / 2, height * 0.4);
  g.rotate(-0.6);
  g.lineWidth = 1.6;
  [0, 0.35, 0.6, 0.8, 0.93].forEach((e, i) => {
    g.strokeStyle = `rgba(234,215,166,${0.25 + 0.16 * i})`;
    g.beginPath();
    g.ellipse(-a * e, 0, a, a * Math.sqrt(1 - e * e), 0, 0, 2 * Math.PI);
    g.stroke();
  });
  g.fillStyle = '#ffdd8c';
  g.beginPath();
  g.arc(0, 0, 9, 0, 2 * Math.PI);
  g.fill();
  return canvas.toDataURL('image/png');
}
