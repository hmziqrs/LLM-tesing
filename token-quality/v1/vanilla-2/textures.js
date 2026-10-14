// ORBITAL — procedural texture factory.
// Every surface in the scene is painted here with canvas 2D and a small
// wrap-aware value-noise field. No image files are ever fetched.

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

const CACHE = new Map();

/* ---------- noise ---------- */

const noiseHash = (x, y) => {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
};

// Value noise on an integer lattice that wraps every `period` cells in x.
const noiseWrap = (x, y, period) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const a = noiseHash(x0, yi);
  const b = noiseHash(x1, yi);
  const c = noiseHash(x0, yi + 1);
  const d = noiseHash(x1, yi + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
};

const fbmWrap = (x, y, octaves, period) => {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let fx = x;
  let fy = y;
  let span = period;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * noiseWrap(fx, fy, span);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2.03;
    span *= 2;
  }
  return sum / norm;
};

/* ---------- colour helpers ---------- */

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const mixRgb = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const rampRgb = (stops, t) => {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  const scaled = clamped * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  return mixRgb(stops[i], stops[i + 1], scaled - i);
};

const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

/* ---------- canvas helpers ---------- */

const createCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const fill = (canvas, colour) => {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return ctx;
};

/* ---------- craters ---------- */

const drawCrater = (ctx, x, y, r, dark, light) => {
  const rim = ctx.createRadialGradient(x, y, r * 0.55, x, y, r * 1.15);
  rim.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rim.addColorStop(0.62, `rgba(${light}, 0.16)`);
  rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
  ctx.fill();

  const bowl = ctx.createRadialGradient(x, y, 0, x, y, r);
  bowl.addColorStop(0, `rgba(${dark}, 0.44)`);
  bowl.addColorStop(0.75, `rgba(${dark}, 0.26)`);
  bowl.addColorStop(1, `rgba(${dark}, 0)`);
  ctx.fillStyle = bowl;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(${light}, 0.18)`;
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.26, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
};

const scatterCraters = (canvas, count, palette, minR, maxR) => {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const dark = `${rgb(palette.dark).join(', ')}`;
  const light = `${rgb(palette.bright).join(', ')}`;
  let seed = 1201;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i += 1) {
    const x = rnd() * w;
    const y = h * (0.07 + rnd() * 0.86);
    const r = minR + rnd() * (maxR - minR);
    drawCrater(ctx, x, y, r, dark, light);
    if (x < r) drawCrater(ctx, x + w, y, r, dark, light);
    else if (x > w - r) drawCrater(ctx, x - w, y, r, dark, light);
  }
};

/* ---------- generators ---------- */

const paintSun = (canvas, palette) => {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const stops = [rgb(palette.dark), rgb(palette.base), rgb(palette.bright), rgb(palette.hot)];
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    const v = (y / h) * 5;
    for (let x = 0; x < w; x += 1) {
      const u = (x / w) * 12;
      const m = fbmWrap(u, v, 5, 12);
      const gran = fbmWrap(u * 4 + 5, v * 4 + 9, 2, 48);
      const value = clamp01(m * 0.72 + gran * 0.34);
      const c = rampRgb(stops, value);
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const paintMottled = (canvas, palette, { scale = 5, octaves = 4 } = {}) => {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const stops = [rgb(palette.dark), rgb(palette.accent ?? palette.base), rgb(palette.bright)];
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    const v = (y / h) * scale;
    for (let x = 0; x < w; x += 1) {
      const u = (x / w) * scale * 2;
      const m = fbmWrap(u, v, octaves, scale * 2);
      const c = rampRgb(stops, m);
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const paintBanded = (canvas, palette, { bands, warp, soft }) => {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const stops = palette.bands.map(rgb);
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    const v = (y / h) * 3;
    const lat = y / h;
    for (let x = 0; x < w; x += 1) {
      const u = (x / w) * 6;
      const turbulence = (fbmWrap(u * 1.5, v * 1.5, 3, 9) - 0.5) * warp;
      const band = fbmWrap(u, (lat + turbulence) * bands, 4, 6);
      const m = clamp01(0.5 + (band - 0.5) * (soft ? 0.62 : 1.25));
      const c = rampRgb(stops, m);
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const paintEarth = (canvas, palette) => {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const oceanDeep = rgb(palette.oceanDeep);
  const ocean = rgb(palette.ocean);
  const land = rgb(palette.land);
  const landDry = rgb(palette.landDry);
  const rock = rgb(palette.rock);
  const ice = rgb(palette.ice);
  const cloud = rgb(palette.cloud);
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    const v = (y / h) * 4;
    const absLat = Math.abs((y / h) * 2 - 1);
    for (let x = 0; x < w; x += 1) {
      const u = (x / w) * 8;
      const continent = fbmWrap(u, v, 4, 8);
      const rugged = fbmWrap(u * 2.5 + 11, v * 2.5 + 7, 2, 20);
      const detail = fbmWrap(u * 5 + 3, v * 5 + 3, 2, 40);
      let c;
      if (continent < 0.47) {
        c = rampRgb([oceanDeep, ocean], continent / 0.47 + detail * 0.12);
      } else {
        c = rampRgb([land, landDry], (continent - 0.47) / 0.28 + detail * 0.3 - 0.15);
        c = mixRgb(c, rock, clamp01((rugged - 0.55) * 2) * 0.5);
      }
      if (absLat > 0.78) {
        const blend = clamp01((absLat - 0.78) / (0.16 + rugged * 0.06));
        c = mixRgb(c, ice, blend * 0.95);
      }
      const cloudAmount = clamp01((fbmWrap(u * 1.75 + 4.5, v * 1.75 + 2.5, 3, 14) - 0.52) * 3.4);
      if (cloudAmount > 0) c = mixRgb(c, cloud, cloudAmount * 0.85);
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const paintMars = (canvas, palette) => {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const base = rgb(palette.base);
  const bright = rgb(palette.bright);
  const dark = rgb(palette.dark);
  const cap = rgb(palette.cap);
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    const v = (y / h) * 5;
    const absLat = Math.abs((y / h) * 2 - 1);
    for (let x = 0; x < w; x += 1) {
      const u = (x / w) * 10;
      const m = fbmWrap(u, v, 4, 10);
      const fine = fbmWrap(u * 3 + 7, v * 3 + 2, 2, 30);
      let c = rampRgb([dark, base, bright], clamp01(m * 1.25 - 0.1));
      if (m > 0.58) c = mixRgb(c, bright, clamp01((m - 0.58) * 2.2) * 0.5);
      c = mixRgb(c, dark, clamp01((fine - 0.6) * 1.6) * 0.35);
      if (absLat > 0.9) {
        const blend = clamp01((absLat - 0.9) / (0.07 + fine * 0.05));
        c = mixRgb(c, cap, blend);
      }
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const paintBandsOnly = (canvas, palette, { bands, soft }) => {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const stops = palette.bands.map(rgb);
  const dark = palette.dark ? rgb(palette.dark) : null;
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    const lat = y / h;
    const v = lat * 4;
    for (let x = 0; x < w; x += 1) {
      const u = (x / w) * 5;
      const turbulence = (fbmWrap(u, v, 3, 5) - 0.5) * 0.12;
      const band = fbmWrap(u, (lat + turbulence) * bands, 3, 5);
      const m = clamp01(0.5 + (band - 0.5) * (soft ? 0.55 : 1.15));
      let c = rampRgb(stops, m);
      if (dark) c = mixRgb(c, dark, clamp01((noiseWrap(u * 2.2, v * 2.4, 11) - 0.72) * 2.4));
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const paintJupiterSpot = (canvas, palette) => {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const spot = rgb(palette.spot);
  const x = w * 0.66;
  const y = h * 0.63;
  const rx = w * 0.055;
  const ry = h * 0.055;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, rx);
  grad.addColorStop(0, `rgba(${spot.join(', ')}, 0.85)`);
  grad.addColorStop(0.6, `rgba(${spot.join(', ')}, 0.5)`);
  grad.addColorStop(1, `rgba(${spot.join(', ')}, 0)`);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.translate(-x, -y);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

/* ---------- per-body paint jobs ---------- */

const PAINTERS = {
  sun: (canvas, palette) => paintSun(canvas, palette),
  mercury: (canvas, palette) => {
    paintMottled(canvas, palette, { scale: 5, octaves: 4 });
    scatterCraters(canvas, 120, palette, canvas.width * 0.004, canvas.width * 0.032);
  },
  venus: (canvas, palette) => paintBandsOnly(canvas, palette, { bands: 7, soft: true }),
  earth: (canvas, palette) => paintEarth(canvas, palette),
  mars: (canvas, palette) => {
    paintMars(canvas, palette);
    scatterCraters(canvas, 70, { dark: palette.dark, bright: palette.pale }, canvas.width * 0.004, canvas.width * 0.022);
  },
  jupiter: (canvas, palette) => {
    paintBanded(canvas, palette, { bands: 9, warp: 0.22, soft: false });
    paintJupiterSpot(canvas, palette);
  },
  saturn: (canvas, palette) => paintBandsOnly(canvas, palette, { bands: 7, soft: true }),
  uranus: (canvas, palette) => paintBandsOnly(canvas, palette, { bands: 4, soft: true }),
  neptune: (canvas, palette) => paintBandsOnly(canvas, palette, { bands: 5, soft: true }),
  moon: (canvas, palette) => {
    paintMottled(canvas, palette, { scale: 4, octaves: 3 });
    scatterCraters(canvas, 90, palette, canvas.width * 0.006, canvas.width * 0.045);
  },
};

const RESOLUTIONS = {
  sun: [1024, 512],
  mercury: [768, 384],
  venus: [768, 384],
  earth: [1024, 512],
  mars: [768, 384],
  jupiter: [1024, 512],
  saturn: [1024, 512],
  uranus: [512, 256],
  neptune: [512, 256],
  moon: [512, 256],
};

const buildBodyCanvas = (id, palette) => {
  const key = `body:${id}`;
  const cached = CACHE.get(key);
  if (cached) return cached;
  const [w, h] = RESOLUTIONS[id];
  const canvas = createCanvas(w, h);
  fill(canvas, palette.base ?? palette.bands?.[0] ?? '#000000');
  PAINTERS[id](canvas, palette);
  CACHE.set(key, canvas);
  return canvas;
};

/* ---------- public texture builders ---------- */

// Colour map plus a bump map that reuses the same pixels.
export const bodyTextures = (id, palette) => {
  const key = `textures:${id}`;
  const cached = CACHE.get(key);
  if (cached) return cached;
  const canvas = buildBodyCanvas(id, palette);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = 4;
  const bump = new CanvasTexture(canvas);
  bump.wrapS = RepeatWrapping;
  bump.anisotropy = 4;
  const result = { map, bump };
  CACHE.set(key, result);
  return result;
};

// Soft radial sprite used for the starfield points.
export const starSprite = () => {
  const cached = CACHE.get('star');
  if (cached) return cached;
  const size = 64;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.22, 'rgba(255, 255, 255, 0.85)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(0, size / 2 - 0.6, size, 1.2);
  ctx.fillRect(size / 2 - 0.6, 0, 1.2, size);
  const texture = new CanvasTexture(canvas);
  CACHE.set('star', texture);
  return texture;
};

// Layered radial gradient used for the Sun's glow sprites.
export const glowSprite = () => {
  const cached = CACHE.get('glow');
  if (cached) return cached;
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, 'rgba(255, 250, 238, 0.85)');
  g.addColorStop(0.14, 'rgba(255, 237, 197, 0.5)');
  g.addColorStop(0.32, 'rgba(255, 198, 124, 0.22)');
  g.addColorStop(0.56, 'rgba(255, 154, 74, 0.08)');
  g.addColorStop(1, 'rgba(255, 130, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  CACHE.set('glow', texture);
  return texture;
};

// Saturn's rings: radial banding in colour and alpha, drawn directly with
// per-radius gradients so the geometry's radial UV lines up exactly.
export const ringTexture = () => {
  const cached = CACHE.get('ring');
  if (cached) return cached;
  const w = 1024;
  const h = 64;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const palette = [
    [0, '#0d0d11'],
    [0.1, '#3d3830'],
    [0.18, '#c8baa0'],
    [0.33, '#e6dcc2'],
    [0.46, '#a08e74'],
    [0.52, '#3b352c'],
    [0.62, '#d8caa8'],
    [0.78, '#8a7c64'],
    [0.9, '#d0c2a6'],
    [1, '#5a5044'],
  ];
  const stops = palette.map(([pos, colour]) => [pos, rgb(colour)]);
  let seed = 97;
  const rnd = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const bands = [0.34, 0.41, 0.47, 0.57];
  for (let x = 0; x < w; x += 1) {
    const t = x / (w - 1);
    let c = rampRgb(stops.map(([, colour]) => colour), t);
    const detail = (fbmWrap(t * 40, 0.5, 3, 40) - 0.5) * 0.3;
    c = c.map((channel) => clamp01((channel / 255) * (1 + detail)) * 255);
    let alpha = 0.72 + detail * 0.7;
    for (const band of bands) alpha *= 0.4 + 0.6 * Math.min(1, Math.abs(t - band) / 0.02);
    alpha *= Math.min(1, t / 0.07) * (1 - Math.min(1, Math.max(0, (t - 0.9) / 0.1))) * 0.95;
    ctx.fillStyle = `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, h);
    if (rnd() < 0.02) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.05 + rnd() * 0.06).toFixed(3)})`;
      ctx.fillRect(x, 0, 1, h);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  CACHE.set('ring', texture);
  return texture;
};
