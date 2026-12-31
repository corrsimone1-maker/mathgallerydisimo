/** Un cielo stellato inventato, in proiezione equirettangolare: tre byte per punto. */
export const SKY = { width: 2048, height: 1024 };

let cache = null;

function random(seed) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

/* rumore liscio su un reticolo tridimensionale */
function noise(x, y, z) {
  const hash = (i, j, k) => {
    const h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t));
  const mix = (a, b, t) => a + (b - a) * t;
  const face = (dk) => mix(mix(hash(i, j, k + dk), hash(i + 1, j, k + dk), u), mix(hash(i, j + 1, k + dk), hash(i + 1, j + 1, k + dk), u), v);
  return mix(face(0), face(1), w);
}

export function skyTexture() {
  if (cache) return cache;
  const { width, height } = SKY;
  const out = new Uint8ClampedArray(width * height * 3);
  /* il fondo e la Via Lattea, a metà risoluzione */
  const normal = [0.35, 0.86, 0.37];
  for (let y = 0; y < height; y += 2) {
    const lat = Math.PI * (0.5 - y / height);
    for (let x = 0; x < width; x += 2) {
      const lon = 2 * Math.PI * (x / width - 0.5);
      const d = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
      const off = d[0] * normal[0] + d[1] * normal[1] + d[2] * normal[2];
      const band = Math.exp(-off * off * 22);
      const cloud = band > 0.01 ? noise(d[0] * 6, d[1] * 6, d[2] * 6) * 0.65 + noise(d[0] * 17, d[1] * 17, d[2] * 17) * 0.35 : 0;
      const glow = band * cloud * cloud;
      const veil = noise(d[0] * 2.3 + 9, d[1] * 2.3, d[2] * 2.3);
      const colour = [6 + 92 * glow + 5 * veil, 8 + 78 * glow + 3 * veil, 17 + 84 * glow + 12 * veil];
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.set(colour, ((y + dy) * width + x + dx) * 3);
    }
  }
  /* le stelle: uniformi sulla sfera, poche molto luminose */
  const next = random(7);
  const tints = [[255, 246, 228], [200, 216, 255], [255, 214, 170], [255, 255, 255]];
  for (let n = 0; n < 9000; n++) {
    const lat = Math.asin(2 * next() - 1);
    const x = next() * width;
    const y = (0.5 - lat / Math.PI) * height;
    const power = next() ** 7;
    const bright = 0.22 + 0.78 * power;
    const radius = 0.55 + 2.3 * power;
    const tint = tints[Math.floor(next() * tints.length)];
    /* vicino ai poli un punto del cielo occupa più colonne */
    const wide = 1 / Math.max(0.08, Math.cos(lat));
    for (let j = Math.floor(y - radius); j <= y + radius; j++) {
      if (j < 0 || j >= height) continue;
      for (let i = Math.floor(x - radius * wide); i <= x + radius * wide; i++) {
        const d = Math.hypot((i + 0.5 - x) / wide, j + 0.5 - y) / radius;
        if (d >= 1) continue;
        const at = (j * width + ((i + width) % width)) * 3;
        const light = bright * (1 - d * d);
        for (let c = 0; c < 3; c++) out[at + c] += (tint[c] - out[at + c]) * light;
      }
    }
  }
  return (cache = out);
}
