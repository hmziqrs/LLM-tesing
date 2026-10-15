import * as THREE from 'three';

// Procedural texture generation: seeded integer-hash value noise, 4-octave fBm
// (weights 0.5 / 0.25 / 0.125 / 0.0625, lacunarity 2), painted synchronously
// into canvases before the first rendered frame.

const OCTAVE_WEIGHTS = [0.5, 0.25, 0.125, 0.0625];
const TEXTURE_W = 512;
const TEXTURE_H = 256;
const RING_W = 1024;
const RING_H = 64;

export function makeRng(seed) {
  let s = (Math.imul(seed >>> 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  if (s === 0) s = 0x6d2b79f5;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function hash(x, y, seed) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b9);
  h >>>= 0;
  h ^= h << 13;
  h >>>= 0;
  h ^= h >>> 17;
  h ^= h << 5;
  h >>>= 0;
  return h;
}

function valueNoise(x, y, seed, periodX) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  let x0 = xi;
  let x1 = xi + 1;
  if (periodX > 0) {
    x0 = ((xi % periodX) + periodX) % periodX;
    x1 = ((xi + 1) % periodX + periodX) % periodX;
  }
  const v00 = hash(x0, yi, seed) / 4294967296;
  const v10 = hash(x1, yi, seed) / 4294967296;
  const v01 = hash(x0, yi + 1, seed) / 4294967296;
  const v11 = hash(x1, yi + 1, seed) / 4294967296;
  const a = v00 + (v10 - v00) * sx;
  const b = v01 + (v11 - v01) * sx;
  return a + (b - a) * sy;
}

// periodX keeps the field seamless across the u = 0 / u = 1 wrap.
function fbm(x, y, seed, periodX) {
  let sum = 0;
  let norm = 0;
  let freq = 1;
  for (let o = 0; o < OCTAVE_WEIGHTS.length; o++) {
    sum += OCTAVE_WEIGHTS[o] * valueNoise(x * freq, y * freq, seed + o * 1013, periodX > 0 ? periodX * freq : 0);
    norm += OCTAVE_WEIGHTS[o];
    freq *= 2;
  }
  return sum / norm;
}

// ---------------------------------------------------------------- helpers

function rgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function paint(width, height, shade) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);
  const data = img.data;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      shade((x + 0.5) / width, v, data, (y * width + x) * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, ctx };
}

function makeTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function drawCrater(ctx, cx, cy, r, dark, light) {
  const offsets = [0];
  if (cx - r < 0) offsets.push(TEXTURE_W);
  if (cx + r > TEXTURE_W) offsets.push(-TEXTURE_W);
  for (const off of offsets) {
    const x = cx + off;
    const g = ctx.createRadialGradient(x, cy, r * 0.1, x, cy, r);
    g.addColorStop(0, `rgba(${dark[0]},${dark[1]},${dark[2]},0.36)`);
    g.addColorStop(0.72, `rgba(${dark[0]},${dark[1]},${dark[2]},0.3)`);
    g.addColorStop(0.88, `rgba(${light[0]},${light[1]},${light[2]},0.5)`);
    g.addColorStop(1, `rgba(${light[0]},${light[1]},${light[2]},0)`);
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }
}

function drawEllipse(ctx, cx, cy, rx, ry, color, alpha, coreStop) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},${alpha})`);
  g.addColorStop(coreStop, `rgba(${color[0]},${color[1]},${color[2]},${alpha * 0.9})`);
  g.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- bodies

function paintMercury(seed) {
  const base = rgb(0x8a8078);
  const dark = rgb(0x5c554f);
  const light = rgb(0xa89e94);
  const { canvas, ctx } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const n = fbm(u * 12, v * 6, seed, 12);
    const c = n < 0.5 ? mix(dark, base, n * 2) : mix(base, light, (n - 0.5) * 2);
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  });
  const rng = makeRng(seed);
  for (let k = 0; k < 60; k++) {
    drawCrater(ctx, rng() * TEXTURE_W, 14 + rng() * (TEXTURE_H - 28), 2 + rng() * 8, dark, light);
  }
  return canvas;
}

function paintVenus(seed) {
  const base = rgb(0xe8c07a);
  const mid = rgb(0xd3a558);
  const light = rgb(0xf6e3b8);
  const { canvas } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const swirl = fbm(u * 2, v * 8, seed, 2); // base u frequency 16, stretched 8×
    const fine = fbm(u * 12, v * 6, seed + 41, 12);
    const t = clamp01(0.5 + 0.5 * Math.sin((v * 3.5 + (swirl - 0.5) * 1.7) * Math.PI * 2));
    const band = t < 0.5 ? mix(base, mid, t * 2) : mix(mid, light, (t - 0.5) * 2);
    const c = mix(base, band, 0.62);
    const lum = 0.94 + 0.12 * fine;
    d[i] = c[0] * lum;
    d[i + 1] = c[1] * lum;
    d[i + 2] = c[2] * lum;
    d[i + 3] = 255;
  });
  return canvas;
}

function paintEarth(seed) {
  const ocean = rgb(0x17335f);
  const land = rgb(0x3d6e3a);
  const highland = rgb(0x6b8f4e);
  const desert = rgb(0xc2a76b);
  const ice = rgb(0xeef2f5);
  const white = [255, 255, 255];
  const { canvas } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const lat = (0.5 - v) * 180;
    const n = fbm(u * 12, v * 6, seed, 12);
    const detail = fbm(u * 24, v * 12, seed + 17, 24);
    const dryness = fbm(u * 9, v * 5, seed + 53, 9);
    const clouds = fbm(u * 10, v * 5, seed + 29, 10);
    const highT = smoothstep(0.6, 0.7, detail);
    let landColor = mix(land, highland, highT);
    landColor = mix(landColor, desert, smoothstep(0.54, 0.62, dryness) * (1 - highT));
    let c = mix(ocean, landColor, smoothstep(0.53, 0.57, n)); // continents where noise > 0.55
    c = mix(c, ice, smoothstep(72, 76, Math.abs(lat))); // ice caps beyond 72°
    c = mix(c, white, smoothstep(0.585, 0.615, clouds) * 0.85); // baked clouds, alpha 0.85
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  });
  return canvas;
}

function paintMars(seed) {
  const base = rgb(0xb4633a);
  const dark = rgb(0x8a4527);
  const light = rgb(0xd99a6c);
  const caps = rgb(0xf2ece6);
  const { canvas } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const lat = (0.5 - v) * 180;
    const n = 0.5 * fbm(u * 12, v * 6, seed, 12) + 0.5 * fbm(u * 24, v * 12, seed + 3, 24);
    let c = n < 0.45 ? mix(dark, base, n / 0.45) : mix(base, light, (n - 0.45) / 0.55);
    c = mix(c, caps, smoothstep(80, 83, Math.abs(lat))); // caps beyond 80°
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  });
  return canvas;
}

function paintJupiter(seed) {
  const bands = [rgb(0xe8d5b8), rgb(0xc8a271), rgb(0xa97c50), rgb(0xf2e4cd)];
  const spot = rgb(0xb5523a);
  const { canvas, ctx } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const swirl = fbm(u * 2, v * 6, seed, 2); // base u frequency 20, stretched 10×
    const fine = fbm(u * 24, v * 12, seed + 7, 24);
    const band = Math.sin((v * 5 + (swirl - 0.5) * 0.9) * Math.PI * 2); // frequency 5 in v
    const t = clamp01(0.5 + 0.5 * band);
    let c;
    if (t < 1 / 3) c = mix(bands[0], bands[1], t * 3);
    else if (t < 2 / 3) c = mix(bands[1], bands[2], (t - 1 / 3) * 3);
    else c = mix(bands[2], bands[3], (t - 2 / 3) * 3);
    const lum = 0.88 + 0.24 * fine;
    d[i] = c[0] * lum;
    d[i + 1] = c[1] * lum;
    d[i + 2] = c[2] * lum;
    d[i + 3] = 255;
  });
  // Great Red Spot: 22°S, 35°–55°E, 14 × 7 px core + 3 px penumbra
  const cx = (45 / 360) * TEXTURE_W;
  const cy = (0.5 + 22 / 180) * TEXTURE_H;
  drawEllipse(ctx, cx, cy, 10, 6.5, spot, 0.35, 0.6);
  drawEllipse(ctx, cx, cy, 7, 3.5, spot, 0.85, 0.72);
  return canvas;
}

function paintSaturn(seed) {
  const bands = [rgb(0xe6d2a8), rgb(0xcdb27c), rgb(0xb89a5f)];
  const { canvas } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const swirl = fbm(u * 2, v * 6, seed, 2); // base u frequency 16, stretched 8×
    const fine = fbm(u * 24, v * 12, seed + 5, 24);
    const band = Math.sin((v * 4 + (swirl - 0.5) * 0.7) * Math.PI * 2);
    const t = clamp01(0.5 + 0.5 * band);
    const c = t < 0.5 ? mix(bands[0], bands[1], t * 2) : mix(bands[1], bands[2], (t - 0.5) * 2);
    const low = mix(bands[0], c, 0.55); // low contrast
    const lum = 0.93 + 0.14 * fine;
    d[i] = low[0] * lum;
    d[i + 1] = low[1] * lum;
    d[i + 2] = low[2] * lum;
    d[i + 3] = 255;
  });
  return canvas;
}

function paintUranus(seed) {
  const base = rgb(0xa8dfe0);
  const band = rgb(0xc3eceb);
  const { canvas } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const swirl = fbm(u * 2, v * 6, seed, 2);
    const fine = fbm(u * 24, v * 12, seed + 11, 24);
    const t = clamp01(0.5 + 0.5 * Math.sin((v * 3 + (swirl - 0.5) * 0.4) * Math.PI * 2));
    const c = mix(base, band, 0.16 + 0.2 * t); // very faint bands
    const lum = 0.985 + 0.03 * fine;
    d[i] = c[0] * lum;
    d[i + 1] = c[1] * lum;
    d[i + 2] = c[2] * lum;
    d[i + 3] = 255;
  });
  return canvas;
}

function paintNeptune(seed) {
  const base = rgb(0x3f6fd8);
  const dark = rgb(0x2a4fa8);
  const light = rgb(0x7fa3ee);
  const { canvas, ctx } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const swirl = fbm(u * 2, v * 6, seed, 2);
    const fine = fbm(u * 24, v * 12, seed + 13, 24);
    const t = clamp01(0.5 + 0.5 * Math.sin((v * 4 + (swirl - 0.5) * 0.8) * Math.PI * 2));
    const c = t < 0.5 ? mix(base, dark, (0.5 - t) * 0.5) : mix(base, light, (t - 0.5) * 0.5);
    const lum = 0.94 + 0.12 * fine;
    d[i] = c[0] * lum;
    d[i + 1] = c[1] * lum;
    d[i + 2] = c[2] * lum;
    d[i + 3] = 255;
  });
  // one dark spot: 10 × 5 px ellipse
  drawEllipse(ctx, 0.32 * TEXTURE_W, 0.45 * TEXTURE_H, 5, 2.5, dark, 0.8, 0.7);
  return canvas;
}

function paintSun(seed) {
  const base = rgb(0xffcf6b);
  const hot = rgb(0xfff3c4);
  const cool = rgb(0xe8a840);
  const { canvas } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const n = 0.55 * fbm(u * 28, v * 14, seed, 28) + 0.45 * fbm(u * 56, v * 28, seed + 3, 56);
    const t = clamp01(n);
    const c = t < 0.45 ? mix(cool, base, t / 0.45) : mix(base, hot, (t - 0.45) / 0.55);
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  });
  return canvas;
}

function paintMoon(seed) {
  const base = rgb(0xb8b4ae);
  const dark = rgb(0x8f8b86);
  const light = rgb(0xd8d5d0);
  const { canvas, ctx } = paint(TEXTURE_W, TEXTURE_H, (u, v, d, i) => {
    const n = fbm(u * 14, v * 7, seed, 14);
    const c = n < 0.5 ? mix(dark, base, n * 2) : mix(base, light, (n - 0.5) * 2);
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  });
  const rng = makeRng(seed);
  for (let k = 0; k < 25; k++) {
    drawCrater(ctx, rng() * TEXTURE_W, 10 + rng() * (TEXTURE_H - 20), 1.5 + rng() * 4.5, dark, light);
  }
  return canvas;
}

const PAINTERS = {
  Sun: paintSun,
  Mercury: paintMercury,
  Venus: paintVenus,
  Earth: paintEarth,
  Mars: paintMars,
  Jupiter: paintJupiter,
  Saturn: paintSaturn,
  Uranus: paintUranus,
  Neptune: paintNeptune,
  Moon: paintMoon,
};

export function createBodyTexture(name, seed) {
  return makeTexture(PAINTERS[name](seed));
}

// Saturn's rings: u maps inner → outer radius (1.35× → 2.30× planet radius).
export function createRingTexture(seed) {
  const base = rgb(0xd8cdb4);
  const gaps = [
    [0.35, 0.015, 0.25],
    [0.55, 0.025, 0.05], // Cassini division
    [0.78, 0.015, 0.3],
  ];
  const { canvas } = paint(RING_W, RING_H, (u, v, d, i) => {
    const fine = fbm(u * 40, v * 4, seed, 40);
    let alpha = 0.9 * (0.78 + 0.22 * fine);
    for (const [center, halfWidth, gapAlpha] of gaps) {
      const dist = Math.abs(u - center);
      if (dist < halfWidth) {
        alpha += (gapAlpha - alpha) * (1 - smoothstep(0, halfWidth, dist));
      }
    }
    if (u < 0.1) alpha = 0.2 + (alpha - 0.2) * (u / 0.1);
    else if (u > 0.9) alpha = 0.2 + (alpha - 0.2) * ((1 - u) / 0.1);
    const lum = 0.82 + 0.3 * fine;
    d[i] = base[0] * lum;
    d[i + 1] = base[1] * lum;
    d[i + 2] = base[2] * lum;
    d[i + 3] = clamp01(alpha) * 255;
  });
  return makeTexture(canvas);
}

// ---------------------------------------------------------------- sprites

export function createDotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.3)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createGlowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.12, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.34)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.1)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.02)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
