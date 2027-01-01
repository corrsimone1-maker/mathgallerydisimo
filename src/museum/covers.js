/**
 * Copertine delle sale non ancora aperte. Sono immagini statiche, non simulazioni.
 */
import { sectionState, nextCrossing } from '../dynamics/henon.js';
import { ATTRACTORS, shape } from '../dynamics/attractors.js';
import { omega, lagrangePoints } from '../celestial/restricted.js';
import { figureEight, burrau, step as eightStep, EIGHT_PERIOD } from '../celestial/nbody.js';
import { twoSoliton } from '../statmech/kdv.js';
import { HEIGHT, TRIANGLE, SIERPINSKI, words, koch, GAMES, choose, apply } from '../fractals/fractals.js';
import { scene } from '../computing/image.js';
import { GOLDEN, seed } from '../nature/sunflower.js';
import { solve, regular } from '../nature/newton.js';
import { attractor } from '../nature/logistic.js';
import { cube, rotate } from '../nature/hypercube.js';
import { oneTuft, fibonacciSphere, random } from '../nature/sphere.js';
import { world, evolve, parse, place, PATTERNS } from '../nature/life.js';
import { forest, burn } from '../nature/fire.js';
import { phasor } from '../nature/waves.js';
import { town, advance, counts, SICK } from '../nature/epidemic.js';
import { maurer } from '../nature/roses.js';
import { coefficients, synthesize, heat } from '../nature/heatwave.js';
import { advance as swirl } from '../nature/vortices.js';
import { LAND } from '../nature/land.js';
import { vector, greatCircle, rhumb } from '../nature/geodesics.js';
import { IDENTITY, tiling, paint as paintDisc, translation } from '../nature/hyperbolic.js';
import { FIFTH } from '../nature/fifths.js';
import { GROUPS, act, toPlane, toLattice } from '../nature/wallpaper.js';
import { createPelt } from '../nature/leopard.js';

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

/** La catena di FPUT: i primi modi normali, uno sopra l'altro. */
export function drawFput(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const n = 31;
  ['255,221,140', '140,196,238', '232,150,128', '183,211,154', '201,168,230'].forEach((color, k) => {
    const y0 = height * (0.14 + 0.135 * k);
    const at = (j) => [24 + (j / (n + 1)) * (width - 48), y0 - 26 * Math.sin((Math.PI * (k + 1) * j) / (n + 1))];
    g.strokeStyle = `rgba(${color},0.55)`;
    g.lineWidth = 1.4;
    g.beginPath();
    for (let j = 0; j <= n + 1; j++) g[j ? 'lineTo' : 'moveTo'](...at(j));
    g.stroke();
    g.fillStyle = `rgb(${color})`;
    for (let j = 0; j <= n + 1; j++) {
      g.beginPath();
      g.arc(...at(j), 2.6, 0, 2 * Math.PI);
      g.fill();
    }
  });
  return canvas.toDataURL('image/png');
}

/** Il piano (x, t) di due solitoni che si urtano. */
export function drawSolitons(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const [k1, k2] = [1.9, 1];
  const small = surface(220, 250);
  const sg = small.getContext('2d');
  const image = sg.createImageData(220, 250);
  const V = (k1 * k1 + k2 * k2) / 2;
  for (let j = 0; j < 250; j++) {
    const t = 7 * (1 - j / 125);
    for (let i = 0; i < 220; i++) {
      const x = 13 * (i / 110 - 1) + V * t;
      const u = Math.min(1, twoSoliton(k1, k2, x, t) / ((k1 * k1) / 2)) ** 0.8;
      image.data.set([8 + 226 * u, 11 + 204 * u, 22 + 144 * u, 255], 4 * (j * 220 + i));
    }
  }
  sg.putImageData(image, 0, 0);
  g.drawImage(small, 0, 0, width, height);
  return canvas.toDataURL('image/png');
}

/** Un cammino casuale (con seme fisso) e il disco che lo percorre. */
export function drawBrownian(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  let seed = 5;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const points = [[0, 0]];
  for (let i = 0; i < 900; i++) {
    const [x, y] = points[i];
    const a = 2 * Math.PI * random();
    points.push([x + Math.cos(a), y + Math.sin(a)]);
  }
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((width - 90) / (x1 - x0), (height * 0.72) / (y1 - y0));
  const at = ([x, y]) => [width / 2 + k * (x - (x0 + x1) / 2), height * 0.43 + k * (y - (y0 + y1) / 2)];
  g.fillStyle = 'rgba(140,196,238,0.5)';
  for (let i = 0; i < 260; i++) g.fillRect(random() * width, random() * height, 2, 2);
  g.strokeStyle = 'rgba(255,221,140,0.75)';
  g.lineWidth = 1.3;
  g.beginPath();
  points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
  g.stroke();
  g.fillStyle = '#c4a56b';
  g.beginPath();
  g.arc(...at(points.at(-1)), 16, 0, 2 * Math.PI);
  g.fill();
  return canvas.toDataURL('image/png');
}

/** Fronti d'onda di una sorgente supersonica e il suo cono di Mach. */
export function drawDoppler(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const M = 1.7;
  const [sx, sy] = [width * 0.82, height * 0.42];
  g.lineWidth = 1.4;
  for (let i = 1; i <= 9; i++) {
    const r = 24 * i;
    g.strokeStyle = `rgba(170,184,225,${0.85 - i * 0.07})`;
    g.beginPath();
    g.arc(sx - M * r, sy, r, 0, 2 * Math.PI);
    g.stroke();
  }
  const mu = Math.asin(1 / M);
  g.strokeStyle = 'rgba(255,221,140,0.9)';
  g.beginPath();
  for (const side of [1, -1]) {
    g.moveTo(sx, sy);
    g.lineTo(sx - width * Math.cos(mu), sy + side * width * Math.sin(mu));
  }
  g.stroke();
  g.fillStyle = '#ffdd8c';
  g.beginPath();
  g.arc(sx, sy, 9, 0, 2 * Math.PI);
  g.fill();
  return canvas.toDataURL('image/png');
}

/** Il fiocco di neve di Koch con dentro il triangolo di Sierpiński. */
export function drawFractals(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const k = width * 0.74;
  const at = ([x, y]) => [width / 2 + k * (x - 0.5), height * 0.43 - k * (y - HEIGHT / 3)];
  g.beginPath();
  koch(4).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p)));
  g.closePath();
  g.strokeStyle = 'rgba(234,215,166,0.95)';
  g.lineWidth = 1.4;
  g.stroke();
  /* triangolo ridotto attorno al baricentro, per non toccare il bordo */
  const small = ([x, y]) => [0.5 + (x - 0.5) * 0.66, HEIGHT / 3 + (y - HEIGHT / 3) * 0.66];
  g.fillStyle = 'rgba(170,184,225,0.85)';
  for (const [a, b, c, d, e, f] of words(SIERPINSKI, 5)) {
    g.beginPath();
    TRIANGLE.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...at(small([a * x + b * y + e, c * x + d * y + f]))));
    g.fill();
  }
  return canvas.toDataURL('image/png');
}

/** La felce di Barnsley, disegnata col gioco del caos (semi fissi: sempre la stessa). */
export function drawFern(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const game = GAMES.fern;
  const k = (height * 0.86) / 10;
  let seed = 3;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let p = [0, 0];
  g.fillStyle = 'rgba(169,211,160,0.85)';
  for (let n = 0; n < 26000; n++) {
    p = apply(game.maps[choose(game, random())], p);
    g.fillRect(width / 2 + k * (p[0] - 0.24), height * 0.93 - k * p[1], 1.2, 1.2);
  }
  return canvas.toDataURL('image/png');
}

/** La scena di prova a pixel grossi, con la griglia: in alto intera, in basso i numeri. */
export function drawPixels(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const n = 14;
  const data = scene(n);
  const cell = (width * 0.78) / n;
  const x0 = (width - cell * n) / 2;
  const y0 = height * 0.43 - (cell * n) / 2;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${cell * 0.38}px Georgia, serif`;
  for (let k = 0; k < n * n; k++) {
    const v = Math.round(data[k]);
    const [x, y] = [x0 + (k % n) * cell, y0 + Math.floor(k / n) * cell];
    g.fillStyle = `rgb(${v * 0.92},${v * 0.9},${v * 0.82 + 20})`;
    g.fillRect(x + 0.8, y + 0.8, cell - 1.6, cell - 1.6);
    if (k % n < n / 2) continue;
    g.fillStyle = v > 130 ? '#0a0e1c' : '#f1eadb';
    g.fillText(String(v), x + cell / 2, y + cell / 2);
  }
  return canvas.toDataURL('image/png');
}

/** Il girasole: 420 semi all’angolo aureo. */
export function drawSunflower(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const k = (width / 2 - 26) / Math.sqrt(420);
  for (let n = 1; n <= 420; n++) {
    const [x, y] = seed(n, GOLDEN);
    const u = n / 420;
    g.fillStyle = `hsl(${34 + 16 * u}, ${62 + 16 * u}%, ${38 + 36 * u}%)`;
    g.beginPath();
    g.arc(width / 2 + x * k, height / 2 - y * k, k * (0.62 + 0.16 * u), 0, 2 * Math.PI);
    g.fill();
  }
  return canvas.toDataURL('image/png');
}

/** I bacini del metodo di Newton per z³ = 1. */
export function drawNewton(width = 220, height = 250) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const image = g.createImageData(width, height);
  const colours = [[226, 184, 102], [79, 134, 198], [190, 96, 104]];
  const roots = regular(3);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const { root, steps } = solve([((i - width / 2) * 3) / width, ((height / 2 - j) * 3) / width], roots);
      const shade = root < 0 ? 0 : Math.max(0.22, 1 - steps / 22);
      const o = 4 * (j * width + i);
      for (let c = 0; c < 3; c++) image.data[o + c] = 10 + ((colours[root]?.[c] ?? 10) - 10) * shade;
      image.data[o + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Il diagramma di biforcazione della mappa logistica. */
export function drawLogistic(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(234,215,166,0.4)';
  for (let i = 20; i < width - 20; i++) {
    const r = 2.8 + (1.2 * (i - 20)) / (width - 40);
    for (const x of attractor(r, 260)) g.fillRect(i, height - 40 - x * (height - 80), 1, 1);
  }
  return canvas.toDataURL('image/png');
}

/** Un ipercubo in prospettiva: il cubo dentro il cubo. */
export function drawHypercube(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const { vertices, edges } = cube(4);
  const points = vertices.map((v) => {
    const w = v[3];
    let p = v.slice(0, 3).map((c) => (c * 3.2) / (3.2 - w));
    p = rotate(rotate(p, 0, 2, 0.55), 1, 2, 0.32);
    const k = (width * 0.155 * 6) / (6 - p[2]);
    return [width / 2 + p[0] * k, height / 2 - p[1] * k, w];
  });
  g.lineWidth = 2.4;
  for (const [a, b] of edges) {
    const w = points[a][2] + points[b][2];
    g.strokeStyle = w > 0 ? '#ead7a6' : w < 0 ? '#6eb4eb' : 'rgba(200,205,215,0.55)';
    g.beginPath();
    g.moveTo(points[a][0], points[a][1]);
    g.lineTo(points[b][0], points[b][1]);
    g.stroke();
  }
  return canvas.toDataURL('image/png');
}

/** Una sfera pettinata con un solo ciuffo. */
export function drawHairyBall(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const R = width * 0.42;
  g.lineCap = 'round';
  g.lineWidth = 1.5;
  /* si guarda dal polo sud, dove sta il ciuffo, un po’ inclinato */
  const view = ([x, y, z]) => [y, x * 0.87 + z * 0.5, -z * 0.87 + x * 0.5];
  for (let x of fibonacciSphere(1100)) {
    for (let i = 0; i < 9; i++) {
      const v = oneTuft(x);
      const speed = Math.hypot(...v);
      const p = x.map((c, j) => c + (speed ? (0.012 * v[j]) / Math.sqrt(speed) : 0));
      const n = Math.hypot(...p);
      const next = p.map((c) => c / n);
      const [a, b, depth] = view(x);
      const [c, d] = view(next);
      if (depth > 0) {
        g.strokeStyle = `rgba(241,234,219,${(0.15 + 0.7 * depth) * ((i + 1) / 9)})`;
        g.beginPath();
        g.moveTo(width / 2 + a * R, height / 2 - b * R);
        g.lineTo(width / 2 + c * R, height / 2 - d * R);
        g.stroke();
      }
      x = next;
    }
  }
  return canvas.toDataURL('image/png');
}

const source = (seed) => {
  const next = random(seed);
  return () => (next() + 1) / 2;
};

/** Il cannone di alianti dopo qualche giro. */
export function drawLife(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const w = place(world(60, 68), parse(PATTERNS['Cannone di alianti']), 8, 12);
  for (let i = 0; i < 138; i++) evolve(w);
  const cell = width / 50;
  g.fillStyle = '#ead7a6';
  w.cells.forEach((c, i) => c && g.fillRect(((i % w.width) - 4) * cell, (Math.floor(i / w.width) - 6) * cell + 40, cell - 1.5, cell - 1.5));
  return canvas.toDataURL('image/png');
}

/** Un incendio a metà strada. */
export function drawFire(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const f = forest(50, 56, 0.64, source(8));
  const { time, turns } = burn(f);
  const cell = width / 50;
  f.trees.forEach((tree, i) => {
    if (!tree) return;
    const age = time[i] < 0 ? -1 : turns * 0.5 - time[i];
    g.fillStyle = age < 0 ? '#3f6e52' : age < 5 ? '#ffd873' : age < 14 ? '#e0662f' : '#7a2f24';
    g.fillRect((i % 50) * cell, Math.floor(i / 50) * cell, cell - 1, cell - 1);
  });
  return canvas.toDataURL('image/png');
}

/** Due sorgenti in fase. */
export function drawWaves(width = 220, height = 250) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const image = g.createImageData(width, height);
  const sources = [{ x: width * 0.36, y: height * 0.62, phase: 0 }, { x: width * 0.64, y: height * 0.62, phase: 0 }];
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const u = Math.max(-1, Math.min(1, phasor(i, j, sources, 20)[0] / 1.3));
      const end = u > 0 ? [240, 220, 165] : [52, 120, 190];
      const o = 4 * (j * width + i);
      [12, 20, 40].forEach((base, c) => (image.data[o + c] = base + (end[c] - base) * Math.abs(u)));
      image.data[o + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

/** La stanza nel mezzo del contagio. */
export function drawEpidemic(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const t = town({ height: height / width }, source(5));
  for (let i = 0; i < 400 && counts(t)[SICK] < 90; i++) advance(t, 0.033);
  for (const p of t.people) {
    g.fillStyle = ['#7ea6d8', '#ff7a59', '#77798a', '#7fc8a0'][p.state];
    g.beginPath();
    g.arc(p.x * (width - 20) + 10, p.y * (width - 20) + 10, p.state === SICK ? 7 : 5, 0, 2 * Math.PI);
    g.fill();
  }
  return canvas.toDataURL('image/png');
}

/** Una rosa di Maurer. */
export function drawMaurer(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  g.strokeStyle = 'rgba(234,215,166,0.65)';
  g.lineWidth = 1;
  g.beginPath();
  for (const [x, y] of maurer(6, 71)) g.lineTo(width / 2 + x * width * 0.45, height / 2 - y * width * 0.45);
  g.stroke();
  return canvas.toDataURL('image/png');
}

/** Lo stesso gradino, dopo un po’ di calore e dopo un po’ di onde. */
export function drawHeatWave(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const N = 63;
  const start = Array.from({ length: N }, (_, i) => (i > 34 && i < 50 ? 1 : 0));
  const b = coefficients(start);
  const curve = (values, y, colour) => {
    g.strokeStyle = colour;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(20, y);
    values.forEach((v, i) => g.lineTo(20 + ((width - 40) * (i + 1)) / (N + 1), y - v * height * 0.22));
    g.lineTo(width - 20, y);
    g.stroke();
  };
  [0, 0.0004, 0.002, 0.006, 0.014].forEach((tau, i) => curve(synthesize(heat(b, tau)), height * 0.42, `rgba(240,140,90,${1 - i * 0.18})`));
  /* onde: la soluzione di d’Alembert spezza il gradino in due metà */
  const half = start.map((_, i) => ((start[i + 15] ?? 0) + (start[i - 15] ?? 0)) / 2);
  curve(start, height * 0.82, 'rgba(234,215,166,0.35)');
  curve(half, height * 0.82, '#ead7a6');
  return canvas.toDataURL('image/png');
}

/** Inchiostro mescolato da due vortici uguali. */
export function drawVortices(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const golden = Math.PI * (3 - Math.sqrt(5));
  const ink = Array.from({ length: 2600 }, (_, i) => {
    const r = 0.8 * Math.sqrt((i + 0.5) / 2600);
    return [r * Math.cos(i * golden), r * Math.sin(i * golden)];
  });
  const left = ink.map(([x]) => x < 0);
  let vortices = [[-0.35, 0, 1], [0.35, 0, 1]];
  for (let i = 0; i < 130; i++) vortices = swirl(vortices, ink, 0.02);
  const u = width * 0.52;
  ink.forEach(([x, y], i) => {
    g.fillStyle = left[i] ? '#78cdb4' : '#ead7a6';
    g.fillRect(width / 2 + x * u - 1.5, height / 2 - y * u - 1.5, 3, 3);
  });
  return canvas.toDataURL('image/png');
}

/** Il globo con le due rotte da Roma a New York. */
export function drawRoute(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const R = width * 0.43;
  const [lat, lon] = [(46 * Math.PI) / 180, (-32 * Math.PI) / 180];
  const basis = [
    [-Math.sin(lon), Math.cos(lon), 0],
    [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)],
    [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)],
  ];
  const line = (points, colour, w) => {
    g.strokeStyle = colour;
    g.lineWidth = w;
    g.beginPath();
    let down = false;
    for (const point of points) {
      const p = vector(point);
      const [x, y, z] = basis.map((e) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2]);
      if (z < 0) down = false;
      else {
        g[down ? 'lineTo' : 'moveTo'](width / 2 + R * x, height / 2 - R * y);
        down = true;
      }
    }
    g.stroke();
  };
  g.fillStyle = '#10203c';
  g.beginPath();
  g.arc(width / 2, height / 2, R, 0, 2 * Math.PI);
  g.fill();
  for (const ring of LAND) line(Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i + 1] / 10, ring[2 * i] / 10]), 'rgba(150,205,170,0.9)', 2);
  const [rome, york] = [[41.9, 12.5], [40.71, -74.01]];
  line(rhumb(rome, york, 80), '#ff7a59', 5);
  line(greatCircle(rome, york, 80), '#f0cf7a', 5);
  return canvas.toDataURL('image/png');
}

/** La tassellazione {7, 3} nel disco di Poincaré. */
export function drawHyperbolic(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const size = Math.round(width * 0.92);
  const disc = surface(size, size);
  const image = disc.getContext('2d').createImageData(size, size);
  paintDisc(image.data, size, tiling(7, 3), { ...IDENTITY, ...translation([0.12, 0.08]) });
  disc.getContext('2d').putImageData(image, 0, 0);
  g.drawImage(disc, (width - size) / 2, (height - size) / 2);
  g.strokeStyle = '#ead7a6';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(width / 2, height / 2, size / 2, 0, 2 * Math.PI);
  g.stroke();
  return canvas.toDataURL('image/png');
}

/** La spirale delle quinte. */
export function drawFifths(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const R = width * 0.44;
  const at = (k) => {
    const a = 2 * Math.PI * k * FIFTH - Math.PI / 2;
    const r = R * (0.25 + 0.75 * (k / 12));
    return [width / 2 + r * Math.cos(a), height / 2 + r * Math.sin(a)];
  };
  g.strokeStyle = '#ff9a6e';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i <= 12 * 24; i++) g[i ? 'lineTo' : 'moveTo'](...at(i / 24));
  g.stroke();
  for (let k = 0; k <= 12; k++) {
    g.fillStyle = k === 0 || k === 12 ? '#f1eadb' : '#f0cf7a';
    g.beginPath();
    g.arc(...at(k), k === 0 || k === 12 ? 11 : 7, 0, 2 * Math.PI);
    g.fill();
  }
  return canvas.toDataURL('image/png');
}

/** Un ricciolo ripetuto secondo p6m. */
export function drawWallpaper(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const { basis, ops } = GROUPS.find((group) => group.name === 'p6m');
  const unit = width / 2.1;
  const curl = Array.from({ length: 30 }, (_, i) => {
    const t = i / 29;
    const r = 0.05 + 0.18 * t;
    return toLattice(basis, [0.27 + r * Math.cos(5 * t), 0.08 + r * Math.sin(5 * t)]);
  });
  g.lineWidth = 2.4;
  for (const op of ops) {
    const image = curl.map((p) => act(op, p));
    const shift = [0, 1].map((k) => Math.floor(image[0][k]));
    g.strokeStyle = op[0] * op[4] - op[1] * op[3] > 0 ? '#f0cf7a' : '#ff8f66';
    g.beginPath();
    for (let m = -3; m <= 3; m++) {
      for (let n = -3; n <= 3; n++) {
        image.forEach((p, i) => {
          const [x, y] = toPlane(basis, [p[0] - shift[0] + m, p[1] - shift[1] + n]);
          g[i ? 'lineTo' : 'moveTo'](width / 2 + x * unit, height / 2 + y * unit);
        });
      }
    }
    g.stroke();
  }
  return canvas.toDataURL('image/png');
}

/** Un pezzo di pelliccia: macchie di Turing. */
export function drawLeopard(width = 440, height = 500) {
  const canvas = surface(width, height);
  const g = canvas.getContext('2d');
  const N = 48;
  const pelt = createPelt({ N, L: N, circumference: () => N, gamma: 0.7, seed: 11 });
  pelt.step(3500);
  const tile = surface(N, N);
  const image = tile.getContext('2d').createImageData(N, N);
  pelt.u.forEach((value, i) => {
    const m = Math.max(0, Math.min(1, (value - 1.1) / 0.4));
    image.data.set([222 - 172 * m, 170 - 140 * m, 90 - 75 * m, 255], 4 * i);
  });
  tile.getContext('2d').putImageData(image, 0, 0);
  const side = width * 0.84;
  g.beginPath();
  g.arc(width / 2, height / 2, side / 2, 0, 2 * Math.PI);
  g.clip();
  g.drawImage(tile, (width - side) / 2, (height - side) / 2, side, side);
  return canvas.toDataURL('image/png');
}
