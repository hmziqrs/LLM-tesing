// Procedural texture generation for ORBITAL.
// Seeded integer-hash (xorshift32 style) value noise, fBm with 4 octaves,
// weights [0.5, 0.25, 0.125, 0.0625], lacunarity 2. No external assets.

import * as THREE from 'three';

const OCTAVE_WEIGHTS = [0.5, 0.25, 0.125, 0.0625];

function xorshift32(value) {
  let x = value >>> 0;
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  return x >>> 0;
}

function hash2(x, y, seed) {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = xorshift32(h ^ Math.imul(x | 0, 0x85ebca6b));
  h = xorshift32(h ^ Math.imul(y | 0, 0xc2b2ae35));
  return h / 4294967296;
}

// Bilinear value noise on the integer lattice, smoothstep interpolated.
// periodU > 0 makes the field repeat every periodU lattice cells (u seam).
function lattice(x, y, seed, periodU) {
  let xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  if (periodU > 0) xi = ((xi % periodU) + periodU) % periodU;
  const x1 = periodU > 0 ? (xi + 1) % periodU : xi + 1;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(x1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(x1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// uSpan is the width of the u domain (1 for a full texture, 1/8 when the
// coordinate was stretched 8x) so the lattice period stays seamless.
function fbm(u, v, seed, freqU, freqV, uSpan) {
  const span = uSpan === undefined ? 1 : uSpan;
  let sum = 0;
  let fu = freqU;
  let fv = freqV;
  for (let o = 0; o < 4; o++) {
    const period = fu * span;
    const wrap = Number.isInteger(period) && period > 0 ? period : 0;
    sum += OCTAVE_WEIGHTS[o] * lattice(u * fu, v * fv, seed + o * 131, wrap);
    fu *= 2;
    fv *= 2;
  }
  return sum;
}

function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = xorshift32(state);
    return state / 4294967296;
  };
}

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function rgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function mix(a, b, t, out) {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
}

function rgba(color, alpha) {
  return 'rgba(' + color[0] + ',' + color[1] + ',' + color[2] + ',' + alpha + ')';
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function paintPixels(ctx, w, h, shader) {
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const out = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      shader((x + 0.5) / w, v, out);
      const i = (y * w + x) * 4;
      data[i] = out[0];
      data[i + 1] = out[1];
      data[i + 2] = out[2];
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function drawCrater(ctx, x, y, r, dark, light) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, rgba(dark, 0.7));
  gradient.addColorStop(0.62, rgba(dark, 0.35));
  gradient.addColorStop(0.74, rgba(light, 0.5));
  gradient.addColorStop(1, rgba(light, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawCraters(ctx, w, h, count, seed, dark, light) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 2 + rng() * 8;
    drawCrater(ctx, x, y, r, dark, light);
    drawCrater(ctx, x - w, y, r, dark, light);
    drawCrater(ctx, x + w, y, r, dark, light);
  }
}

function paintSun(ctx, w, h, seed) {
  const cool = rgb(0xe8a840);
  const base = rgb(0xffcf6b);
  const hot = rgb(0xfff3c4);
  paintPixels(ctx, w, h, (u, v, out) => {
    const cells = fbm(u, v, seed, 48, 24);
    const fine = fbm(u, v, seed + 87, 96, 48);
    const t = clamp01((cells * 0.65 + fine * 0.35 - 0.3) / 0.5);
    if (t < 0.5) mix(cool, base, t * 2, out);
    else mix(base, hot, (t - 0.5) * 2, out);
  });
}

function paintMercury(ctx, w, h, seed) {
  const dark = rgb(0x5c554f);
  const base = rgb(0x8a8078);
  const light = rgb(0xa89e94);
  paintPixels(ctx, w, h, (u, v, out) => {
    const n = fbm(u, v, seed, 10, 5);
    const fine = fbm(u, v, seed + 401, 48, 24);
    const t = clamp01(n * 0.8 + fine * 0.2);
    if (t < 0.5) mix(dark, base, t * 2, out);
    else mix(base, light, (t - 0.5) * 2, out);
  });
  drawCraters(ctx, w, h, 60, seed, dark, light);
}

function paintVenus(ctx, w, h, seed) {
  const base = rgb(0xe8c07a);
  const mid = rgb(0xd3a558);
  const light = rgb(0xf6e3b8);
  paintPixels(ctx, w, h, (u, v, out) => {
    const warp = 0.1 * Math.sin(u * Math.PI * 4 + 1.3) + 0.04 * Math.sin(u * Math.PI * 10 + 4.1);
    const n = fbm(u / 8, v + warp, seed, 16, 4, 1 / 8);
    const band = 0.5 + 0.5 * Math.sin((v + warp * 0.5) * Math.PI * 2 * 6 + (n - 0.47) * 3.2);
    const t = clamp01(n * 0.55 + band * 0.45);
    if (t < 0.5) mix(base, mid, t * 2, out);
    else mix(mid, light, (t - 0.5) * 2, out);
  });
}

function paintEarth(ctx, w, h, seed) {
  const ocean = rgb(0x17335f);
  const land = rgb(0x3d6e3a);
  const highland = rgb(0x6b8f4e);
  const desert = rgb(0xc2a76b);
  const ice = rgb(0xeef2f5);
  const cloud = [255, 255, 255];
  paintPixels(ctx, w, h, (u, v, out) => {
    const lat = (0.5 - v) * 180;
    const n = fbm(u, v, seed, 8, 4);
    const detail = fbm(u, v, seed + 131, 20, 10);
    const dry = fbm(u, v, seed + 977, 12, 6);
    const clouds = fbm(u, v, seed + 555, 6, 3);
    if (Math.abs(lat) > 72) {
      mix(ice, ice, 0, out);
    } else if (n > 0.55) {
      mix(land, highland, clamp01((detail - 0.35) / 0.5), out);
      if (dry > 0.58 && Math.abs(lat) < 50) {
        mix(out, desert, clamp01((dry - 0.58) / 0.2) * 0.9, out);
      }
    } else {
      const shade = 0.9 + 0.2 * detail;
      out[0] = ocean[0] * shade;
      out[1] = ocean[1] * shade;
      out[2] = ocean[2] * shade;
    }
    if (clouds > 0.6) mix(out, cloud, 0.85, out);
  });
}

function paintMars(ctx, w, h, seed) {
  const dark = rgb(0x8a4527);
  const base = rgb(0xb4633a);
  const light = rgb(0xd99a6c);
  const caps = rgb(0xf2ece6);
  paintPixels(ctx, w, h, (u, v, out) => {
    const lat = (0.5 - v) * 180;
    const n = fbm(u, v, seed, 10, 5);
    const fine = fbm(u, v, seed + 313, 40, 20);
    const t = clamp01(n * 0.7 + fine * 0.3);
    if (Math.abs(lat) > 80) mix(caps, caps, 0, out);
    else if (t < 0.5) mix(dark, base, t * 2, out);
    else mix(base, light, (t - 0.5) * 2, out);
  });
}

function paintJupiter(ctx, w, h, seed) {
  const c0 = rgb(0xe8d5b8);
  const c1 = rgb(0xc8a271);
  const c2 = rgb(0xa97c50);
  const c3 = rgb(0xf2e4cd);
  const spot = rgb(0xb5523a);
  paintPixels(ctx, w, h, (u, v, out) => {
    const n = fbm(u / 10, v, seed, 10, 5, 1 / 10);
    const turb = fbm(u / 10, v, seed + 211, 20, 10, 1 / 10);
    const s = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 5 + (turb - 0.47) * 4);
    if (s < 1 / 3) mix(c0, c1, s * 3, out);
    else if (s < 2 / 3) mix(c1, c2, (s - 1 / 3) * 3, out);
    else mix(c2, c3, (s - 2 / 3) * 3, out);
    const m = 0.9 + 0.2 * n;
    out[0] *= m; out[1] *= m; out[2] *= m;
  });
  // Great Red Spot: 22S, 45E. 14 x 7 px core with a 3 px penumbra.
  const cx = 64;
  const cy = 159.3;
  ctx.fillStyle = rgba(spot, 0.5);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(spot, 0.9);
  ctx.beginPath();
  ctx.ellipse(cx, cy, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintSaturn(ctx, w, h, seed) {
  const c0 = rgb(0xe6d2a8);
  const c1 = rgb(0xcdb27c);
  const c2 = rgb(0xb89a5f);
  paintPixels(ctx, w, h, (u, v, out) => {
    const n = fbm(u / 8, v, seed, 16, 6, 1 / 8);
    const s = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 7 + (n - 0.47) * 3);
    if (s < 0.5) mix(c0, c1, s * 2, out);
    else mix(c1, c2, (s - 0.5) * 2, out);
    mix(out, c1, 0.35, out);
    const m = 0.95 + 0.1 * n;
    out[0] *= m; out[1] *= m; out[2] *= m;
  });
}

function paintUranus(ctx, w, h, seed) {
  const base = rgb(0xa8dfe0);
  const band = rgb(0xc3eceb);
  paintPixels(ctx, w, h, (u, v, out) => {
    const n = fbm(u, v, seed, 8, 4);
    const s = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 4 + (n - 0.47) * 1.6);
    mix(base, band, 0.1 + 0.3 * s, out);
  });
}

function paintNeptune(ctx, w, h, seed) {
  const base = rgb(0x3f6fd8);
  const dark = rgb(0x2a4fa8);
  const light = rgb(0x7fa3ee);
  paintPixels(ctx, w, h, (u, v, out) => {
    const n = fbm(u, v, seed, 10, 5);
    const s = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 5 + (n - 0.47) * 3);
    mix(base, light, 0.08 + 0.32 * s, out);
  });
  // One dark spot, 10 x 5 px, at 30S 80E.
  ctx.fillStyle = rgba(dark, 0.85);
  ctx.beginPath();
  ctx.ellipse(113.8, 170.7, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintMoon(ctx, w, h, seed) {
  const dark = rgb(0x8f8b86);
  const base = rgb(0xb8b4ae);
  const light = rgb(0xd8d5d0);
  paintPixels(ctx, w, h, (u, v, out) => {
    const n = fbm(u, v, seed, 10, 5);
    const fine = fbm(u, v, seed + 401, 48, 24);
    const t = clamp01(n * 0.75 + fine * 0.25);
    if (t < 0.5) mix(dark, base, t * 2, out);
    else mix(base, light, (t - 0.5) * 2, out);
  });
  drawCraters(ctx, w, h, 25, seed, dark, light);
}

const PAINTERS = {
  sun: paintSun,
  mercury: paintMercury,
  venus: paintVenus,
  earth: paintEarth,
  mars: paintMars,
  jupiter: paintJupiter,
  saturn: paintSaturn,
  uranus: paintUranus,
  neptune: paintNeptune,
  moon: paintMoon,
};

export function createBodyTexture(key, seed) {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  PAINTERS[key](ctx, 512, 256, seed);
  return toTexture(canvas);
}

export function createRingTexture() {
  const w = 1024;
  const h = 64;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const base = rgb(0xd8cdb4);
  const gaps = [[0.35, 0.25], [0.55, 0.05], [0.78, 0.3]];
  const gapHalfWidth = 0.02;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  for (let y = 0; y < h; y++) {
    const angle = (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      const radius = (x + 0.5) / w;
      const n = fbm(angle, radius, 111, 32, 4);
      const lum = 0.85 + 0.3 * n;
      let alpha = 0.9;
      for (let g = 0; g < gaps.length; g++) {
        const d = Math.abs(radius - gaps[g][0]) / gapHalfWidth;
        if (d < 1) {
          const profile = 1 - d * d * (3 - 2 * d);
          alpha -= (0.9 - gaps[g][1]) * profile;
        }
      }
      if (radius < 0.1) alpha *= (0.2 + 0.7 * (radius / 0.1)) / 0.9;
      else if (radius > 0.9) alpha *= (0.2 + 0.7 * ((1 - radius) / 0.1)) / 0.9;
      const i = (y * w + x) * 4;
      data[i] = base[0] * lum;
      data[i + 1] = base[1] * lum;
      data[i + 2] = base[2] * lum;
      data[i + 3] = clamp01(alpha) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return toTexture(canvas);
}

export function createStarTexture() {
  const size = 64;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return toTexture(canvas);
}

export function createGlowTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.62, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(0.78, 'rgba(255,255,255,0.32)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return toTexture(canvas);
}
