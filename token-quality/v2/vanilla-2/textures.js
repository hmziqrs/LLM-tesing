import * as THREE from 'three';

const TAU = Math.PI * 2;
const OCTAVE_WEIGHTS = [0.5, 0.25, 0.125, 0.0625];
const OCTAVE_SUM = 0.9375;
const TABLE_SIZE = 4096;
const TABLE_MASK = 4095;

/* ------------------------------------------------------------------ *
 * seeded integer hash noise
 * ------------------------------------------------------------------ */

function xorshift32(value) {
  let x = value >>> 0;
  x = (x ^ (x << 13)) >>> 0;
  x = (x ^ (x >>> 17)) >>> 0;
  x = (x ^ (x << 5)) >>> 0;
  return x >>> 0;
}

function noiseTable(seed) {
  const table = new Float32Array(TABLE_SIZE);
  let state = xorshift32(Math.imul(seed, 0x9e3779b1) >>> 0) || 0x1234567;
  for (let i = 0; i < TABLE_SIZE; i++) {
    state = xorshift32((state + 0x9e3779b9) >>> 0);
    table[i] = state / 4294967296;
  }
  return table;
}

function randomFrom(seed) {
  let state = xorshift32(Math.imul(seed, 0x85ebca6b) >>> 0) || 0x27d4eb2d;
  return function next() {
    state = xorshift32((state + 0x6d2b79f5) >>> 0);
    return state / 4294967296;
  };
}

// value noise, smoothstep interpolated, periodic along x so textures wrap at u = 1
function valueNoise(table, x, y, period, octave) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % period) + period) % period;
  const x1 = x0 + 1 >= period ? 0 : x0 + 1;
  const off = Math.imul(octave, 0x27d4eb2d) >>> 0;
  const a = table[((Math.imul(x0, 73856093) ^ Math.imul(yi, 19349663) ^ off) >>> 0) & TABLE_MASK];
  const b = table[((Math.imul(x1, 73856093) ^ Math.imul(yi, 19349663) ^ off) >>> 0) & TABLE_MASK];
  const c = table[((Math.imul(x0, 73856093) ^ Math.imul(yi + 1, 19349663) ^ off) >>> 0) & TABLE_MASK];
  const d = table[((Math.imul(x1, 73856093) ^ Math.imul(yi + 1, 19349663) ^ off) >>> 0) & TABLE_MASK];
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sy;
}

// 4 octaves, weights [0.5, 0.25, 0.125, 0.0625], lacunarity 2
function fbm(table, u, v, freqU, freqV, octaveStart) {
  let sum = 0;
  let scale = 1;
  for (let i = 0; i < 4; i++) {
    const fu = freqU * scale;
    const fv = freqV * scale;
    sum += OCTAVE_WEIGHTS[i] * valueNoise(table, u * fu, v * fv, fu, octaveStart + i);
    scale *= 2;
  }
  return sum / OCTAVE_SUM;
}

/* ------------------------------------------------------------------ *
 * colour helpers
 * ------------------------------------------------------------------ */

function rgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smoothstep01(x) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function mixInto(out, a, b, t) {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}

function copyInto(out, a) {
  out[0] = a[0];
  out[1] = a[1];
  out[2] = a[2];
  return out;
}

function rampInto(out, stops, t) {
  const last = stops.length - 1;
  const x = clamp01(t) * last;
  const i = Math.min(Math.floor(x), last - 1);
  return mixInto(out, stops[i], stops[i + 1], x - i);
}

function shadeInto(out, dark, base, light, t) {
  if (t < 0.5) return mixInto(out, dark, base, t * 2);
  return mixInto(out, base, light, (t - 0.5) * 2);
}

function scaleRgb(color, k) {
  return [color[0] * k, color[1] * k, color[2] * k];
}

/* ------------------------------------------------------------------ *
 * palettes
 * ------------------------------------------------------------------ */

const P = {
  mercury: { base: rgb('#8a8078'), dark: rgb('#5c554f'), light: rgb('#a89e94') },
  venus: { base: rgb('#e8c07a'), mid: rgb('#d3a558'), light: rgb('#f6e3b8') },
  earth: {
    ocean: rgb('#17335f'), land: rgb('#3d6e3a'), highland: rgb('#6b8f4e'),
    desert: rgb('#c2a76b'), ice: rgb('#eef2f5'),
  },
  mars: { base: rgb('#b4633a'), dark: rgb('#8a4527'), light: rgb('#d99a6c'), caps: rgb('#f2ece6') },
  jupiter: {
    bands: [rgb('#e8d5b8'), rgb('#c8a271'), rgb('#a97c50'), rgb('#f2e4cd')],
    spot: rgb('#b5523a'),
  },
  saturn: { bands: [rgb('#e6d2a8'), rgb('#cdb27c'), rgb('#b89a5f')] },
  uranus: { base: rgb('#a8dfe0'), band: rgb('#c3eceb') },
  neptune: { base: rgb('#3f6fd8'), dark: rgb('#2a4fa8'), light: rgb('#7fa3ee') },
  sun: { base: rgb('#ffcf6b'), hot: rgb('#fff3c4'), cool: rgb('#e8a840') },
  moon: { base: rgb('#b8b4ae'), dark: rgb('#8f8b86'), light: rgb('#d8d5d0') },
  ring: { base: rgb('#d8cdb4') },
};

const EARTH_DEEP = scaleRgb(P.earth.ocean, 0.55);

/* ------------------------------------------------------------------ *
 * surface painters: write one rgb triple per texel
 * ------------------------------------------------------------------ */

function paintMercury(u, v, table, out) {
  shadeInto(out, P.mercury.dark, P.mercury.base, P.mercury.light, fbm(table, u, v, 8, 8, 0));
}

function paintVenus(u, v, table, out) {
  const n = fbm(table, u, v, 1, 8, 0);
  const band = 0.5 + 0.5 * Math.sin((v * 3 + n * 0.9) * TAU);
  rampInto(out, [P.venus.base, P.venus.mid, P.venus.light], n * 0.45 + band * 0.55);
}

function paintEarth(u, v, table, out) {
  const lat = (0.5 - v) * 180;
  const absLat = Math.abs(lat);
  const n = fbm(table, u, v, 6, 6, 0);
  if (n > 0.55) {
    const high = fbm(table, u, v, 4, 4, 4);
    const dry = fbm(table, u, v, 3, 3, 8);
    if (high > 0.63) {
      mixInto(out, P.earth.land, P.earth.highland, smoothstep01((high - 0.63) / 0.18));
    } else if (absLat > 12 && absLat < 34 && dry > 0.56) {
      mixInto(out, P.earth.land, P.earth.desert, smoothstep01((dry - 0.56) / 0.14));
    } else {
      copyInto(out, P.earth.land);
    }
    const shade = 0.88 + clamp01((n - 0.55) / 0.45) * 0.24;
    out[0] *= shade; out[1] *= shade; out[2] *= shade;
  } else {
    mixInto(out, EARTH_DEEP, P.earth.ocean, clamp01(n / 0.55));
  }
  if (absLat > 72) {
    mixInto(out, out, P.earth.ice, 0.88 + 0.12 * n);
  }
  const cloud = fbm(table, u, v, 7, 7, 12);
  if (cloud > 0.6) {
    mixInto(out, out, P.earth.ice, 0.85 * smoothstep01((cloud - 0.6) / 0.2));
  }
}

function paintMars(u, v, table, out) {
  const lat = (0.5 - v) * 180;
  const n = fbm(table, u, v, 6, 6, 0);
  const fine = fbm(table, u, v, 20, 20, 4);
  shadeInto(out, P.mars.dark, P.mars.base, P.mars.light, n * 0.75 + fine * 0.25);
  if (Math.abs(lat) > 80) {
    mixInto(out, out, P.mars.caps, 0.9);
  }
}

function paintJupiter(u, v, table, out) {
  const n = fbm(table, u, v, 1, 10, 0);
  const fine = fbm(table, u, v, 1, 10, 4);
  const band = Math.sin((v * 5 + (n - 0.5) * 0.5) * TAU);
  rampInto(out, P.jupiter.bands, 0.5 + band * 0.42 + (fine - 0.5) * 0.34);
}

function paintSaturn(u, v, table, out) {
  const n = fbm(table, u, v, 1, 8, 0);
  const band = Math.sin((v * 4 + (n - 0.5) * 0.35) * TAU);
  rampInto(out, P.saturn.bands, 0.5 + band * 0.3 + (n - 0.5) * 0.25);
}

function paintUranus(u, v, table, out) {
  const n = fbm(table, u, v, 1, 6, 0);
  const band = Math.sin((v * 4 + (n - 0.5) * 0.3) * TAU);
  mixInto(out, P.uranus.base, P.uranus.band, clamp01(0.5 + band * 0.2 + (n - 0.5) * 0.25) * 0.6);
}

function paintNeptune(u, v, table, out) {
  const n = fbm(table, u, v, 1, 8, 0);
  const band = Math.sin((v * 5 + (n - 0.5) * 0.4) * TAU);
  rampInto(out, [P.neptune.dark, P.neptune.base, P.neptune.light], 0.5 + band * 0.24 + (n - 0.5) * 0.3);
}

function paintSun(u, v, table, out) {
  const n = fbm(table, u, v, 32, 32, 0);
  shadeInto(out, P.sun.cool, P.sun.base, P.sun.hot, clamp01((n - 0.36) / 0.26));
}

function paintMoon(u, v, table, out) {
  shadeInto(out, P.moon.dark, P.moon.base, P.moon.light, fbm(table, u, v, 10, 10, 0));
}

/* ------------------------------------------------------------------ *
 * canvas plumbing
 * ------------------------------------------------------------------ */

function paintSurface(seed, painter, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const table = noiseTable(seed);
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const color = [0, 0, 0];
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      painter((x + 0.5) / width, v, table, color);
      const o = (y * width + x) * 4;
      data[o] = color[0];
      data[o + 1] = color[1];
      data[o + 2] = color[2];
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, ctx };
}

function drawCraters(ctx, width, height, seed, count, minRadius, maxRadius, dark, light) {
  const next = randomFrom(seed);
  const darkPrefix = `rgba(${dark[0]},${dark[1]},${dark[2]},`;
  const lightPrefix = `rgba(${light[0]},${light[1]},${light[2]},`;
  for (let i = 0; i < count; i++) {
    const cx = next() * width;
    const cy = 6 + next() * (height - 12);
    const radius = minRadius + next() * (maxRadius - minRadius);
    for (let k = -1; k <= 1; k++) {
      const x = cx + k * width;
      if (x < -maxRadius || x > width + maxRadius) continue;
      const gradient = ctx.createRadialGradient(x, cy, 0, x, cy, radius);
      gradient.addColorStop(0, darkPrefix + '0.30)');
      gradient.addColorStop(0.55, darkPrefix + '0.20)');
      gradient.addColorStop(0.72, lightPrefix + '0.34)');
      gradient.addColorStop(0.88, lightPrefix + '0.10)');
      gradient.addColorStop(1, lightPrefix + '0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, cy, radius, 0, TAU);
      ctx.fill();
    }
  }
}

function textureFrom(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/* ------------------------------------------------------------------ *
 * individual textures
 * ------------------------------------------------------------------ */

function mercuryTexture() {
  const { canvas, ctx } = paintSurface(102, paintMercury, 512, 256);
  drawCraters(ctx, 512, 256, 1202, 60, 2, 10, P.mercury.dark, P.mercury.light);
  return textureFrom(canvas);
}

function venusTexture() {
  return textureFrom(paintSurface(103, paintVenus, 512, 256).canvas);
}

function earthTexture() {
  return textureFrom(paintSurface(104, paintEarth, 512, 256).canvas);
}

function marsTexture() {
  return textureFrom(paintSurface(105, paintMars, 512, 256).canvas);
}

function jupiterTexture() {
  const { canvas, ctx } = paintSurface(106, paintJupiter, 512, 256);
  // Great Red Spot: 22 degrees south, 45 degrees east, 14 x 7 px core plus penumbra
  const cx = (45 / 360) * 512;
  const cy = (0.5 + 22 / 180) * 256;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = `rgba(${P.jupiter.spot[0]},${P.jupiter.spot[1]},${P.jupiter.spot[2]},0.34)`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 6.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(${P.jupiter.spot[0]},${P.jupiter.spot[1]},${P.jupiter.spot[2]},0.92)`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 3.5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  return textureFrom(canvas);
}

function saturnTexture() {
  return textureFrom(paintSurface(107, paintSaturn, 512, 256).canvas);
}

function uranusTexture() {
  return textureFrom(paintSurface(108, paintUranus, 512, 256).canvas);
}

function neptuneTexture() {
  const { canvas, ctx } = paintSurface(109, paintNeptune, 512, 256);
  const cx = (120 / 360) * 512;
  const cy = (0.5 + 30 / 180) * 256;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = `rgba(${P.neptune.dark[0]},${P.neptune.dark[1]},${P.neptune.dark[2]},0.85)`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 2.5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  return textureFrom(canvas);
}

function sunTexture() {
  return textureFrom(paintSurface(101, paintSun, 512, 256).canvas);
}

function moonTexture() {
  const { canvas, ctx } = paintSurface(110, paintMoon, 512, 256);
  drawCraters(ctx, 512, 256, 1110, 25, 2, 8, P.moon.dark, P.moon.light);
  return textureFrom(canvas);
}

function ringTexture() {
  const width = 1024;
  const height = 64;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const table = noiseTable(107);
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const base = P.ring.base;
  const gaps = [[0.35, 0.25], [0.55, 0.05], [0.78, 0.30]];
  for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width;
    const lum = fbm(table, u, 0.3, 48, 2, 0);
    let alpha = 0.9 * (0.76 + lum * 0.36);
    for (let g = 0; g < gaps.length; g++) {
      const gap = gaps[g];
      const d = Math.abs(u - gap[0]) / 0.018;
      if (d < 1) {
        alpha = gap[1] + (alpha - gap[1]) * smoothstep01(d);
      }
    }
    const edge = Math.min(u, 1 - u) / 0.1;
    alpha = 0.2 + (alpha - 0.2) * smoothstep01(edge);
    const shade = 0.86 + lum * 0.24;
    for (let y = 0; y < height; y++) {
      const o = (y * width + x) * 4;
      data[o] = base[0] * shade;
      data[o + 1] = base[1] * shade;
      data[o + 2] = base[2] * shade;
      data[o + 3] = clamp01(alpha) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return textureFrom(canvas);
}

function starSprite() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.22, 'rgba(255,255,255,0.86)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.3)');
  gradient.addColorStop(0.78, 'rgba(255,255,255,0.06)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return textureFrom(canvas);
}

function glowSprite() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,0.92)');
  gradient.addColorStop(0.16, 'rgba(255,255,255,0.5)');
  gradient.addColorStop(0.34, 'rgba(255,255,255,0.2)');
  gradient.addColorStop(0.58, 'rgba(255,255,255,0.06)');
  gradient.addColorStop(0.8, 'rgba(255,255,255,0.015)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return textureFrom(canvas);
}

export function createTextures() {
  return {
    sun: sunTexture(),
    mercury: mercuryTexture(),
    venus: venusTexture(),
    earth: earthTexture(),
    mars: marsTexture(),
    jupiter: jupiterTexture(),
    saturn: saturnTexture(),
    uranus: uranusTexture(),
    neptune: neptuneTexture(),
    moon: moonTexture(),
    ring: ringTexture(),
    star: starSprite(),
    glow: glowSprite(),
  };
}
