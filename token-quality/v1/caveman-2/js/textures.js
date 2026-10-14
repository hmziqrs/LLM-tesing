import * as THREE from 'three';

// Every texture is drawn into an offscreen canvas from seeded noise; no image
// ever leaves the page. One rng, seeded once, so runs are identical.
let seedState = 0x9e3779b9;
const rng = () => {
  seedState ^= seedState << 13;
  seedState ^= seedState >>> 17;
  seedState ^= seedState << 5;
  return ((seedState >>> 0) / 4294967296);
};

const fade = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// Lattice hash: same input gives the same corner value, so neighbouring pixels
// share corners and the noise field is coherent rather than white noise.
const HASH_SEED = 0x27d4eb2f;
const hashAt = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + HASH_SEED) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177) | 0;
  h = (h ^ (h >>> 16)) | 0;
  return (h >>> 0) / 4294967296;
};

const valueNoise = (x, y) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = fade(x - xi);
  const yf = fade(y - yi);
  return lerp(
    lerp(hashAt(xi, yi), hashAt(xi + 1, yi), xf),
    lerp(hashAt(xi, yi + 1), hashAt(xi + 1, yi + 1), xf),
    yf,
  );
};

/** fBm over fractal coordinates. `x` and `y` are texture pixels; `radiusPx` is
 *  the feature size, so adjacent pixels share lattice cells and the field is
 *  coherent. x wraps every widthPx so the sphere seam matches. */
const makeFbm = (widthPx) => (x, y, octaves, radiusPx) => {
  let value = 0;
  let amplitude = 1;
  let total = 0;
  let size = radiusPx;
  for (let i = 0; i < octaves; i += 1) {
    const px = (((x / size) % widthPx) + widthPx) % widthPx;
    value += valueNoise(px, y / size) * amplitude;
    total += amplitude;
    amplitude *= 0.5;
    size /= 2.03;
  }
  return value / total;
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (t) => {
  const v = clamp01(t);
  return v * v * (3 - 2 * v);
};

/** Similar to THREE.Color's hsl conversion, but hue in turns avoids surprises.
 *  Returns 0..255 channels. */
const fromHSL = (h, s, l) => {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))));
  };
  return [f(0), f(8), f(4)];
};

const rgb = ([r, g, b]) => `rgb(${r},${g},${b})`;

/** Hex/CSS colour -> [r,g,b] in sRGB bytes, matching what canvas expects.
 *  (THREE.Color would convert to linear; canvas pixels are sRGB.) */
const toBytes = (color) => {
  if (typeof color === 'string' && !color.startsWith('#')) {
    const match = color.match(/rgba?\(([^)]+)\)/);
    if (match) {
      const [r, g, b] = match[1].split(',').map((part) => Number.parseFloat(part));
      return [r, g, b];
    }
  }
  const three = new THREE.Color(color);
  const srgb = three.clone().convertLinearToSRGB();
  return [srgb.r * 255, srgb.g * 255, srgb.b * 255];
};

const mixBytes = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const makeCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  // Object-space rows tile in y as well as x; both wrap thanks to the
  // per-pixel modulo sampling in makeFbm.
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  return ctx;
};

const toTexture = (ctx, srgb) => {
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const paintPixels = (ctx, width, height, shade) => {
  const image = ctx.createImageData(width, height);
  const data = image.data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = shade(x, y);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
};

const drawCraters = (ctx, width, height, count, palette) => {
  for (let i = 0; i < count; i += 1) {
    const size = 2 + rng() * 11;
    if (rng() < 0.22) {
      ctx.fillStyle = palette.light;
      ctx.beginPath();
      ctx.arc(rng() * width, rng() * height, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = palette.dark;
    ctx.lineWidth = Math.max(1, size * 0.22);
    ctx.beginPath();
    ctx.arc(rng() * width, rng() * height, size, 0, Math.PI * 2);
    ctx.stroke();
  }
};

const drawSpots = (ctx, width, height, count, colour, maxSize) => {
  for (let i = 0; i < count; i += 1) {
    const size = 2 + rng() * maxSize;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(rng() * width, rng() * height, size, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** Full-surface colour map for any body. Branch per surface style. */
const paintSurface = (record) => {
  if (record.surface === 'gas') return paintGasGiant(record);
  if (record.surface === 'earthlike') return paintEarthlike(record);
  if (record.surface === 'ice') return paintIceGiant(record);
  if (record.surface === 'moon') return paintMoon(record);
  if (record.surface === 'sun') return paintSun(record);
  return paintRocky(record);
};

const paintRocky = (record) => {
  const width = 1024;
  const height = 512;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const base = toBytes(record.palette.base);
  const dark = toBytes(record.palette.dark);
  const lightC = record.palette.light ? toBytes(record.palette.light) : null;

  paintPixels(ctx, width, height, (x, y) => {
    const n1 = fbm(x, y, 4, 260);
    const n2 = fbm(x, y, 3, 34);
    const v = clamp01(n1 * 0.6 + n2 * 0.4);
    let c = mixBytes(dark, base, Math.pow(v, 0.85));
    if (lightC && v > 0.6) c = mixBytes(c, lightC, smoothstep((v - 0.6) / 0.4) * 0.5);
    return c;
  });

  if (record.caps) {
    const cap = toBytes(record.palette.cap ?? '#f2f5f7');
    const capPx = Math.max(6, height * record.caps);
    for (let y = 0; y < height; y += 1) {
      const edge = Math.min(y, height - 1 - y);
      if (edge < capPx) {
        ctx.fillStyle = rgb(cap);
        ctx.globalAlpha = smoothstep(1 - edge / capPx) * 0.92;
        ctx.fillRect(0, y, width, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  drawCraters(ctx, width, height, Math.round(width * 0.07), {
    dark: 'rgba(0,0,0,0.20)',
    light: 'rgba(255,255,255,0.06)',
  });
  return toTexture(ctx, true);
};

const paintGasGiant = (record) => {
  const width = 1024;
  const height = 512;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const glows = record.glows ?? [0.5];
  const stops = glows
    .map((level) => ({ level, color: toBytes(rgb(fromHSL(record.hue ?? 0.085, record.sat ?? 0.42, level))) }))
    .sort((a, b) => a.level - b.level);

  paintPixels(ctx, width, height, (x, y) => {
    const bandCount = record.bands ?? 10;
    const warp = (fbm(x, y, 3, 210) - 0.5) * 0.5;
    const band = 0.5 + 0.5 * Math.sin((y / height + warp) * Math.PI * bandCount * 1.05);
    const value = clamp01(0.45 + band * 0.44 + (fbm(x, y, 2, 26) - 0.5) * 0.1);
    let lower = stops[0];
    let upper = stops[stops.length - 1];
    for (let i = 0; i < stops.length; i += 1) {
      if (stops[i].level <= value) lower = stops[i];
      if (stops[i].level >= value) { upper = stops[i]; break; }
    }
    const span = Math.max(0.001, upper.level - lower.level);
    const t = smoothstep((value - lower.level) / span);
    return mixBytes(lower.color, upper.color, t);
  });

  const streakCount = record.streaks ?? 20;
  const stripeHeight = height / (record.bands ?? 10);
  for (let i = 0; i < streakCount; i += 1) {
    const y = rng() * height;
    const alpha = (record.streakAlpha ?? 0.05) * (0.4 + rng() * 0.9);
    const h = stripeHeight * (0.06 + rng() * 0.16);
    ctx.fillStyle = rng() < 0.55 ? 'rgba(0,0,0,0.55)' : 'rgba(255,245,225,0.45)';
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, y, width, h);
  }
  ctx.globalAlpha = 1;

  if (record.spot) {
    const cx = width * (0.14 + rng() * 0.1);
    const cy = height * (0.5 + record.spot.lat);
    const rx = Math.max(width, height) * record.spot.size * 0.62;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.09);
    ctx.scale(1, 0.42);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, record.spot.color);
    grad.addColorStop(0.7, 'rgba(190,90,60,0.4)');
    grad.addColorStop(1, 'rgba(190,90,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return toTexture(ctx, true);
};

const paintEarthlike = (record) => {
  const width = 1024;
  const height = 512;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const p = record.palette;
  const deep = toBytes(p.p1);
  const mid = toBytes(p.p2);
  const shallow = toBytes(p.p3);
  const sand = toBytes(p.s1);
  const rock = toBytes(p.s2);
  const grass = toBytes(p.g1);
  const grass2 = toBytes(p.g2);
  const dry = toBytes(p.g3);
  const cap = toBytes(p.cap);

  paintPixels(ctx, width, height, (x, y) => {
    const continent = fbm(x, y, 3, 170);
    const islands = fbm(x, y, 3, 42);
    const detail = fbm(x, y, 2, 12);
    const e = continent * 0.6 + islands * 0.28 + detail * 0.12;
    let c;
    if (e < 0.46) {
      const depth = smoothstep(e / 0.46);
      c = mixBytes(deep, mid, depth * 0.8);
      c = mixBytes(c, shallow, smoothstep(Math.max(0, (depth - 0.45) / 0.55)) * 0.95);
    } else if (e < 0.485) {
      c = mixBytes(shallow, sand, (e - 0.46) / 0.025);
    } else {
      const t = smoothstep((e - 0.485) / 0.515);
      const climate = fbm(x, y, 2, 220);
      c = mixBytes(grass, grass2, clamp01(fbm(x, y, 3, 26)));
      if (climate > 0.54) c = mixBytes(c, dry, smoothstep((climate - 0.54) / 0.46) * 0.8);
      if (t > 0.45) c = mixBytes(c, rock, smoothstep((t - 0.45) / 0.55) * 0.55);
    }
    const cold = Math.abs(y / height - 0.5) * 2;
    if (cold > 0.86) c = mixBytes(c, cap, smoothstep((cold - 0.86) / 0.14) * 0.95);
    return c;
  });

  // Weather: thin white wisps, drawn additively so they read as cloud cover.
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i += 1) {
    const cx = rng() * width;
    const cy = rng() * height;
    const rx = 26 + rng() * 80;
    const ry = rx * (0.26 + rng() * 0.4);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, `rgba(255,255,255,${0.10 + rng() * 0.12})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  return toTexture(ctx, true);
};

const paintIceGiant = (record) => {
  const width = 512;
  const height = 256;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const base = toBytes(record.palette.base);
  const mid = toBytes(record.palette.mid ?? record.palette.light);
  const dark = toBytes(record.palette.dark);

  paintPixels(ctx, width, height, (x, y) => {
    const bands = 0.5 + 0.5 * Math.sin((y / height) * Math.PI * 7 + (fbm(x, y, 2, 150) - 0.5) * 2);
    const v = clamp01(bands * 0.7 + (fbm(x, y, 2, 40) - 0.5) * 0.3);
    let c = mixBytes(base, mid, smoothstep(v) * 0.5);
    c = mixBytes(c, dark, smoothstep(1 - v) * 0.28);
    return c;
  });

  for (let i = 0; i < 10; i += 1) {
    const y = rng() * height;
    const h = 2 + rng() * 6;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';
    ctx.globalAlpha = 0.04 + rng() * 0.05;
    ctx.fillRect(0, y, width, h);
  }
  ctx.globalAlpha = 1;

  if (record.spot) {
    const cx = width * (0.2 + rng() * 0.1);
    const cy = height * (0.5 + record.spot.lat);
    const rx = Math.max(width, height) * record.spot.size;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.42);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, record.spot.color);
    grad.addColorStop(1, 'rgba(20,32,90,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return toTexture(ctx, true);
};

const paintSun = (record) => {
  const width = 512;
  const height = 256;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const hot = [record.vRam[0] * 255, record.vRam[1] * 255, record.vRam[2] * 255];

  paintPixels(ctx, width, height, (x, y) => {
    const warp = (fbm(x, y, 2, 90) - 0.5) * 60;
    const g = fbm(x + warp, y, 4, 26);
    const factor = 0.85 + 0.75 * g;
    return [Math.min(255, hot[0] * factor), Math.min(255, hot[1] * factor), Math.min(255, hot[2] * factor)];
  });

  drawSpots(ctx, width, height, 22, 'rgba(255,244,196,0.16)', 4);
  drawSpots(ctx, width, height, 12, 'rgba(150,60,10,0.14)', 5);
  return toTexture(ctx, true);
};

const paintMoon = (record) => {
  const width = 512;
  const height = 256;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const base = toBytes(record.palette.base);
  const dark = toBytes(record.palette.dark);
  const lightC = toBytes(record.palette.light);

  paintPixels(ctx, width, height, (x, y) => {
    const v = clamp01(fbm(x, y, 4, 150) * 0.6 + fbm(x, y, 3, 22) * 0.4);
    let c = mixBytes(dark, base, Math.pow(v, 0.8));
    c = mixBytes(c, lightC, Math.pow(v, 3) * 0.6);
    return c;
  });

  drawCraters(ctx, width, height, 90, {
    dark: 'rgba(18,16,13,0.30)',
    light: 'rgba(245,242,235,0.14)',
  });
  return toTexture(ctx, true);
};

/** Grayscale map used as a bump map; only the luminance matters. */
const paintDetail = (record) => {
  const width = 512;
  const height = 256;
  const ctx = makeCanvas(width, height);
  const fbm = makeFbm(width);
  const rocky = record.surface === 'rocky' || record.surface === 'moon';

  paintPixels(ctx, width, height, (x, y) => {
    const v = rocky
      ? clamp01(fbm(x, y, 3, 120) * 0.6 + fbm(x, y, 2, 18) * 0.4)
      : clamp01(fbm(x, y, 2, 90) * 0.5 + fbm(x, y, 1, 20) * 0.5);
    const value = 90 + v * 120;
    return [value, value, value];
  });
  return toTexture(ctx, false);
};

/** Radial banding in U; Saturn gets the full system, Uranus a faint echo. */
const paintRings = (record) => {
  const width = 512;
  const ctx = makeCanvas(width, 1);
  const rings = record.ring.faint
    ? [
        [0.0, 'rgba(170,220,230,0)'],
        [0.12, 'rgba(196,232,240,0.42)'],
        [0.55, 'rgba(214,240,246,0.3)'],
        [0.9, 'rgba(170,220,230,0.18)'],
        [1.0, 'rgba(170,220,230,0)'],
      ]
    : [
        [0.0, 'rgba(210,190,150,0)'],
        [0.08, 'rgba(214,196,158,0.30)'],
        [0.24, 'rgba(240,230,204,0.62)'],
        [0.36, 'rgba(178,156,118,0.24)'],
        [0.41, 'rgba(52,44,36,0.20)'],
        [0.5, 'rgba(236,226,198,0.70)'],
        [0.66, 'rgba(204,186,150,0.56)'],
        [0.76, 'rgba(150,130,100,0.26)'],
        [0.88, 'rgba(224,212,184,0.46)'],
        [1.0, 'rgba(180,166,138,0.0)'],
      ];
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  for (const [offset, colour] of rings) gradient.addColorStop(offset, colour);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, 1);
  return toTexture(ctx, true);
};

/** Soft round dot with a hot core: used for both stars and the sun halo. */
const paintDot = (size, coreAlpha) => {
  const ctx = makeCanvas(size, size);
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(255,255,255,${coreAlpha})`);
  grad.addColorStop(0.32, `rgba(255,255,255,${coreAlpha * 0.4})`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return toTexture(ctx, true);
};

export const loadTextures = (records) => {
  const map = new Map();
  for (const record of records) {
    if (record.core?.map === 'sun') {
      map.set('sun', paintSurface({ ...record, surface: 'sun' }));
      continue;
    }
    if (record.orbit === null) continue;
    map.set(record.id, paintSurface(record));
    if (record.bump) map.set(`${record.id}Detail`, paintDetail(record));
    if (record.ring) map.set(`${record.id}Ring`, paintRings(record));
  }
  map.set('star', paintDot(64, 1));
  map.set('halo', paintDot(256, 0.85));
  return map;
};
