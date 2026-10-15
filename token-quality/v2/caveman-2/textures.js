// Procedural canvas textures. Everything is generated synchronously at startup
// from seeded integer-hash value noise (xorshift32-style hash, fBm, 4 octaves).

import * as THREE from 'three';

const TEX_W = 512;
const TEX_H = 256;
const RING_W = 1024;
const RING_H = 64;
const OCTAVE_WEIGHTS = [0.5, 0.25, 0.125, 0.0625];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function xorshift32(value) {
  let s = value | 0;
  s = (s ^ (s << 13)) >>> 0;
  s = (s ^ (s >>> 17)) >>> 0;
  s = (s ^ (s << 5)) >>> 0;
  return s >>> 0;
}

function hash2(x, y, seed) {
  const h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 362437)) | 0;
  return xorshift32(h) / 4294967295;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

function valueNoise(x, y, seed, periodX) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = smoothstep(x - xi);
  const ty = smoothstep(y - yi);
  const x0 = periodX > 0 ? mod(xi, periodX) : xi;
  const x1 = periodX > 0 ? mod(xi + 1, periodX) : xi + 1;
  const n00 = hash2(x0, yi, seed);
  const n10 = hash2(x1, yi, seed);
  const n01 = hash2(x0, yi + 1, seed);
  const n11 = hash2(x1, yi + 1, seed);
  const a = n00 + (n10 - n00) * tx;
  const b = n01 + (n11 - n01) * tx;
  return a + (b - a) * ty;
}

function fbm(x, y, seed, periodX) {
  let sum = 0;
  let norm = 0;
  let freq = 1;
  for (let o = 0; o < OCTAVE_WEIGHTS.length; o++) {
    const weight = OCTAVE_WEIGHTS[o];
    sum += weight * valueNoise(x * freq, y * freq, seed + o * 1013, periodX > 0 ? periodX * freq : 0);
    norm += weight;
    freq *= 2;
  }
  return sum / norm;
}

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a, b, t) {
  const k = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

function clampByte(value) {
  return clamp(Math.round(value), 0, 255);
}

function rgbCss(rgb) {
  return 'rgb(' + clampByte(rgb[0]) + ',' + clampByte(rgb[1]) + ',' + clampByte(rgb[2]) + ')';
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function withImageData(width, height, paintPixels, decorate) {
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  paintPixels(image.data, width, height);
  ctx.putImageData(image, 0, 0);
  if (decorate) decorate(ctx, width, height);
  return canvas;
}

function writePixel(data, index, rgb, alpha) {
  data[index] = clampByte(rgb[0]);
  data[index + 1] = clampByte(rgb[1]);
  data[index + 2] = clampByte(rgb[2]);
  data[index + 3] = alpha === undefined ? 255 : clampByte(alpha * 255);
}

function drawCraters(ctx, width, height, seed, count, darkHex, lightHex) {
  const rng = mulberry32(Math.imul(seed, 2654435761) + 17);
  const dark = rgbCss(hexToRgb(darkHex));
  const light = rgbCss(hexToRgb(lightHex));
  for (let i = 0; i < count; i++) {
    const cx = rng() * width;
    const cy = height * 0.1 + rng() * height * 0.8;
    const r = 2 + rng() * 8;
    const stamp = (x) => {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(1, r * 0.22);
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = light;
      ctx.beginPath();
      ctx.arc(x, cy, r * 0.82, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.strokeStyle = dark;
      ctx.beginPath();
      ctx.arc(x, cy, r * 0.82, Math.PI * 0.05, Math.PI * 0.95);
      ctx.stroke();
    };
    stamp(cx);
    if (cx < r) stamp(cx + width);
    else if (cx > width - r) stamp(cx - width);
  }
  ctx.globalAlpha = 1;
}

function paintMercury(data, width, height, seed) {
  const dark = hexToRgb('#5c554f');
  const base = hexToRgb('#8a8078');
  const light = hexToRgb('#a89e94');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u * 16, v * 8, seed, 16);
      const shade = n < 0.5 ? mix(dark, base, n * 2) : mix(base, light, (n - 0.5) * 2);
      const fine = 0.9 + 0.2 * fbm(u * 96, v * 48, seed + 7, 96);
      writePixel(data, (y * width + x) * 4, [shade[0] * fine, shade[1] * fine, shade[2] * fine]);
    }
  }
}

function paintVenus(data, width, height, seed) {
  const base = hexToRgb('#e8c07a');
  const mid = hexToRgb('#d3a558');
  const light = hexToRgb('#f6e3b8');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const swirl = fbm(u * 2, v * 6, seed, 2);
      const wave = 0.5 + 0.5 * Math.sin((v * 5 + swirl * 0.9) * Math.PI * 2);
      const band = wave < 0.5 ? mix(base, mid, wave * 2) : mix(mid, light, (wave - 0.5) * 2);
      const shade = mix(base, band, 0.5);
      const fine = 0.94 + 0.12 * fbm(u * 40, v * 20, seed + 5, 40);
      writePixel(data, (y * width + x) * 4, [shade[0] * fine, shade[1] * fine, shade[2] * fine]);
    }
  }
}

function paintEarth(data, width, height, seed) {
  const ocean = hexToRgb('#17335f');
  const land = hexToRgb('#3d6e3a');
  const highland = hexToRgb('#6b8f4e');
  const desert = hexToRgb('#c2a76b');
  const ice = hexToRgb('#eef2f5');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    const absLat = Math.abs((0.5 - v) * 180);
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u * 8, v * 4, seed, 8);
      let rgb;
      if (n > 0.55) {
        rgb = mix(land, highland, (n - 0.55) / 0.45);
        const d = fbm(u * 12 + 3.7, v * 6, seed + 17, 12);
        if (d > 0.58 && absLat < 34) rgb = mix(rgb, desert, (d - 0.58) / 0.24);
      } else {
        const shade = 0.82 + 0.36 * (n / 0.55);
        rgb = [ocean[0] * shade, ocean[1] * shade, ocean[2] * shade];
      }
      if (absLat > 72) rgb = ice;
      const clouds = fbm(u * 10, v * 5, seed + 31, 10);
      if (clouds > 0.6) rgb = mix(rgb, ice, 0.85);
      writePixel(data, (y * width + x) * 4, rgb);
    }
  }
}

function paintMars(data, width, height, seed) {
  const base = hexToRgb('#b4633a');
  const dark = hexToRgb('#8a4527');
  const light = hexToRgb('#d99a6c');
  const caps = hexToRgb('#f2ece6');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    const absLat = Math.abs((0.5 - v) * 180);
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u * 14, v * 7, seed, 14);
      let rgb = n < 0.5 ? mix(dark, base, n * 2) : mix(base, light, (n - 0.5) * 2);
      const fine = 0.92 + 0.16 * fbm(u * 80, v * 40, seed + 9, 80);
      rgb = [rgb[0] * fine, rgb[1] * fine, rgb[2] * fine];
      if (absLat > 80) rgb = caps;
      writePixel(data, (y * width + x) * 4, rgb);
    }
  }
}

function paintJupiter(data, width, height, seed) {
  const palette = [hexToRgb('#e8d5b8'), hexToRgb('#c8a271'), hexToRgb('#a97c50'), hexToRgb('#f2e4cd')];
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const swirl = fbm(u * 2, v * 8, seed, 2);
      const bandPos = v * 5 + swirl * 0.45;
      const band = bandPos - Math.floor(bandPos);
      const scaled = band * 4;
      const index = Math.floor(scaled) % 4;
      const rgb = mix(palette[index], palette[(index + 1) % 4], scaled - Math.floor(scaled));
      const fine = 0.94 + 0.12 * fbm(u * 64, v * 32, seed + 11, 64);
      writePixel(data, (y * width + x) * 4, [rgb[0] * fine, rgb[1] * fine, rgb[2] * fine]);
    }
  }
}

function paintSaturn(data, width, height, seed) {
  const palette = [hexToRgb('#e6d2a8'), hexToRgb('#cdb27c'), hexToRgb('#b89a5f')];
  const base = hexToRgb('#e6d2a8');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const swirl = fbm(u * 2, v * 8, seed, 2);
      const bandPos = v * 7 + swirl * 0.3;
      const band = bandPos - Math.floor(bandPos);
      const scaled = band * 3;
      const index = Math.floor(scaled) % 3;
      const rgb = mix(palette[index], palette[(index + 1) % 3], scaled - Math.floor(scaled));
      const low = mix(base, rgb, 0.45);
      const fine = 0.95 + 0.1 * fbm(u * 48, v * 24, seed + 13, 48);
      writePixel(data, (y * width + x) * 4, [low[0] * fine, low[1] * fine, low[2] * fine]);
    }
  }
}

function paintUranus(data, width, height, seed) {
  const base = hexToRgb('#a8dfe0');
  const band = hexToRgb('#c3eceb');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const swirl = fbm(u * 2, v * 8, seed, 2);
      const wave = 0.5 + 0.5 * Math.sin((v * 6 + swirl * 0.25) * Math.PI * 2);
      const rgb = mix(base, band, wave * 0.15);
      const fine = 0.98 + 0.04 * fbm(u * 40, v * 20, seed + 15, 40);
      writePixel(data, (y * width + x) * 4, [rgb[0] * fine, rgb[1] * fine, rgb[2] * fine]);
    }
  }
}

function paintNeptune(data, width, height, seed) {
  const base = hexToRgb('#3f6fd8');
  const dark = hexToRgb('#2a4fa8');
  const light = hexToRgb('#7fa3ee');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const swirl = fbm(u * 2, v * 8, seed, 2);
      const wave = 0.5 + 0.5 * Math.sin((v * 6 + swirl * 0.3) * Math.PI * 2);
      const rgb = mix(base, wave < 0.5 ? dark : light, wave * 0.3);
      const fine = 0.96 + 0.08 * fbm(u * 40, v * 20, seed + 19, 40);
      writePixel(data, (y * width + x) * 4, [rgb[0] * fine, rgb[1] * fine, rgb[2] * fine]);
    }
  }
}

function paintSun(data, width, height, seed) {
  const base = hexToRgb('#ffcf6b');
  const hot = hexToRgb('#fff3c4');
  const cool = hexToRgb('#e8a840');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u * 48, v * 24, seed, 48);
      let rgb;
      if (n > 0.56) rgb = mix(base, hot, (n - 0.56) / 0.24);
      else if (n < 0.44) rgb = mix(base, cool, (0.44 - n) / 0.24);
      else rgb = base;
      const coarse = 0.92 + 0.16 * fbm(u * 6, v * 3, seed + 3, 6);
      writePixel(data, (y * width + x) * 4, [rgb[0] * coarse, rgb[1] * coarse, rgb[2] * coarse]);
    }
  }
}

function paintMoon(data, width, height, seed) {
  const base = hexToRgb('#b8b4ae');
  const dark = hexToRgb('#8f8b86');
  const light = hexToRgb('#d8d5d0');
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u * 16, v * 8, seed, 16);
      const shade = n < 0.5 ? mix(dark, base, n * 2) : mix(base, light, (n - 0.5) * 2);
      const fine = 0.94 + 0.12 * fbm(u * 72, v * 36, seed + 23, 72);
      writePixel(data, (y * width + x) * 4, [shade[0] * fine, shade[1] * fine, shade[2] * fine]);
    }
  }
}

const PAINTERS = {
  mercury: { pixels: paintMercury, decorate: (ctx, w, h, seed) => drawCraters(ctx, w, h, seed, 60, '#5c554f', '#a89e94') },
  venus: { pixels: paintVenus },
  earth: { pixels: paintEarth },
  mars: { pixels: paintMars },
  jupiter: {
    pixels: paintJupiter,
    decorate: (ctx, w, h) => {
      const cx = 0.125 * w;
      const cy = 0.6222 * h;
      ctx.save();
      ctx.fillStyle = 'rgb(181,82,58)';
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  saturn: { pixels: paintSaturn },
  uranus: { pixels: paintUranus },
  neptune: {
    pixels: paintNeptune,
    decorate: (ctx, w, h) => {
      ctx.save();
      ctx.fillStyle = 'rgb(42,79,168)';
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(0.6 * w, 0.6 * h, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  sun: { pixels: paintSun },
  moon: { pixels: paintMoon, decorate: (ctx, w, h, seed) => drawCraters(ctx, w, h, seed, 25, '#8f8b86', '#d8d5d0') },
};

export function createBodyCanvas(kind, seed) {
  const painter = PAINTERS[kind];
  return withImageData(
    TEX_W,
    TEX_H,
    (data, width, height) => painter.pixels(data, width, height, seed),
    painter.decorate ? (ctx, width, height) => painter.decorate(ctx, width, height, seed) : null,
  );
}

export function createRingCanvas() {
  const base = hexToRgb('#d8cdb4');
  const gaps = [[0.35, 0.25], [0.55, 0.05], [0.78, 0.3]];
  return withImageData(RING_W, RING_H, (data, width, height) => {
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      let alpha = 0.9;
      if (u < 0.1) alpha = 0.2 + (0.9 - 0.2) * (u / 0.1);
      else if (u > 0.9) alpha = 0.2 + (0.9 - 0.2) * ((1 - u) / 0.1);
      for (const [gapU, gapAlpha] of gaps) {
        const d = Math.abs(u - gapU);
        const half = 0.014;
        const plateau = 0.004;
        if (d < half) {
          const target = Math.min(alpha, gapAlpha);
          const k = d <= plateau ? 0 : (d - plateau) / (half - plateau);
          alpha = target + (alpha - target) * k;
        }
      }
      for (let y = 0; y < height; y++) {
        const lum = fbm(u * 96, (y / height) * 4, 107, 96);
        const shade = 0.82 + 0.36 * lum;
        const index = (y * width + x) * 4;
        writePixel(data, index, [base[0] * shade, base[1] * shade, base[2] * shade], alpha * (0.94 + 0.12 * lum));
      }
    }
  });
}

export function createStarCanvas() {
  const size = 64;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.7)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function createGlowCanvas() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,244,220,1)');
  gradient.addColorStop(0.22, 'rgba(255,222,164,0.55)');
  gradient.addColorStop(0.55, 'rgba(255,196,110,0.16)');
  gradient.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function createTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}
