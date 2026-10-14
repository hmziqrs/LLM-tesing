/**
 * Procedural surface textures. Everything is painted into offscreen canvases
 * with a small value-noise toolkit: no images are ever fetched, and the same
 * seeds always produce the same surfaces.
 */

import * as THREE from 'three';
import { SUN, PLANETS, MOON, TAU } from './data.js';
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const mix = (a, b, t) => a + (b - a) * t;

const smoothstep = (t) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

/** Small deterministic PRNG so a reload gives the identical system. */
export const makeRandom = (seed) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const hash3 = (x, y, z) => {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2d);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const noise3 = (x, y, z) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);
  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);
  const x00 = mix(c000, c100, fx);
  const x10 = mix(c010, c110, fx);
  const x01 = mix(c001, c101, fx);
  const x11 = mix(c011, c111, fx);
  return mix(mix(x00, x10, fy), mix(x01, x11, fy), fz);
};

const fbm3 = (x, y, z, octaves, gain = 0.5, lacunarity = 2.07) => {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * freq, y * freq, z * freq);
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return sum / norm;
};

/** Ridged noise: sharper crests, good for crater rims and rocky relief. */
const ridged3 = (x, y, z, octaves, gain = 0.5) => {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise3(x * freq, y * freq, z * freq) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    amp *= gain;
    freq *= 2.11;
  }
  return sum / norm;
};

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Colour ramp evaluated into a reusable array (no per-pixel allocation). */
const buildRamp = (stops) => {
  const points = stops
    .map(([pos, hex]) => ({ pos, rgb: hexToRgb(hex) }))
    .sort((a, b) => a.pos - b.pos);
  return (t, out) => {
    const value = clamp01(t);
    let i = 0;
    while (i < points.length - 2 && value > points[i + 1].pos) i++;
    const a = points[i];
    const b = points[i + 1] ?? a;
    const span = b.pos - a.pos;
    const k = span > 1e-6 ? clamp01((value - a.pos) / span) : 0;
    out[0] = mix(a.rgb[0], b.rgb[0], k);
    out[1] = mix(a.rgb[1], b.rgb[1], k);
    out[2] = mix(a.rgb[2], b.rgb[2], k);
  };
};

/**
 * Paints a full sphere map by sampling 3D noise on the unit sphere, which makes
 * the texture wrap seamlessly at the longitude seam.
 * `sample(x, y, z, u, v, out)` fills out with 0..1 rgb and may return alpha.
 */
const paintSphere = (width, height, sample) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const out = [0, 0, 0];
  let i = 0;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const lat = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const lon = u * TAU;
      const alpha = sample(cosLat * Math.cos(lon), sinLat, cosLat * Math.sin(lon), u, v, out);
      data[i++] = out[0] * 255;
      data[i++] = out[1] * 255;
      data[i++] = out[2] * 255;
      data[i++] = (alpha === undefined ? 1 : alpha) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, ctx };
};

/** Scattered impact craters: dark bowl, faint bright rim. */
const drawCraters = (ctx, width, height, count, rng, spec) => {
  if (count <= 0) return;
  const scale = width / 1024;
  const dark = spec.craterDark ?? 'rgba(22,19,16,0.5)';
  const rim = spec.craterRim ?? 'rgba(255,248,236,0.16)';
  for (let i = 0; i < count; i++) {
    const sinLat = rng() * 2 - 1;
    if (Math.abs(sinLat) > 0.985) continue;
    const lat = Math.asin(sinLat);
    const lon = rng() * TAU;
    const px = (lon / TAU) * width;
    const py = (0.5 - lat / Math.PI) * height;
    const radius = (1.6 + rng() ** 3 * 20) * scale;
    for (const offset of [-width, 0, width]) {
      const cx = px + offset;
      if (cx < -radius || cx > width + radius) continue;
      const gradient = ctx.createRadialGradient(cx, py, radius * 0.12, cx, py, radius);
      gradient.addColorStop(0, dark);
      gradient.addColorStop(0.68, 'rgba(28,24,20,0.14)');
      gradient.addColorStop(0.86, rim);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, py, radius, 0, TAU);
      ctx.fill();
    }
  }
};

/** Rock, ice and cloud-deck worlds: fbm mottling plus optional domain warp. */
const paintRock = (width, height, spec, rng) => {
  const ramp = buildRamp(spec.ramp);
  const capColor = spec.capColor ? hexToRgb(spec.capColor) : null;
  const relief = spec.relief ?? 0.3;
  const wRidge = relief;
  const wFine = (1 - relief) * 0.42;
  const wBroad = 1 - wRidge - wFine;
  const contrast = spec.contrast ?? 1.5;
  const seed = spec.seed * 0.731;

  const { canvas, ctx } = paintSphere(width, height, (x, y, z, u, v, out) => {
    const broad = fbm3(x * 2.1 + seed, y * 2.1, z * 2.1, 5, 0.55);
    const fine = fbm3(x * 9.3, y * 9.3, z * 9.3, 4, 0.5);
    const ridge = ridged3(x * 5.5, y * 5.5, z * 5.5, 4);
    let t = broad * wBroad + fine * wFine + ridge * wRidge;
    if (spec.warp) {
      const wx = fbm3(x * 3.4 + 11.3, y * 3.4, z * 3.4, 2, 0.5) - 0.5;
      const wy = fbm3(x * 3.4, y * 3.4 + 7.1, z * 3.4, 2, 0.5) - 0.5;
      t += (wx + wy) * spec.warp;
    }
    if (spec.maria) {
      const m = smoothstep((0.52 - fbm3(x * 1.15 + 3.7, y * 1.15, z * 1.15, 3, 0.5)) * 4.0);
      t = mix(t, t * 0.5, m * spec.maria);
    }
    ramp(clamp01(0.5 + (t - 0.53) * contrast), out);
    if (capColor) {
      const cap = smoothstep((Math.abs(y) - spec.capStart + (fine - 0.5) * 0.07) * 8);
      if (cap > 0) {
        out[0] = mix(out[0], capColor[0], cap);
        out[1] = mix(out[1], capColor[1], cap);
        out[2] = mix(out[2], capColor[2], cap);
      }
    }
  });

  drawCraters(ctx, width, height, spec.craters ?? 0, rng, spec);
  return { canvas, ctx };
};

/** Gas and ice giants: latitude bands, turbulent swirls, optional storm spot. */
const paintBanded = (width, height, spec) => {
  const ramp = buildRamp(spec.bands);
  const spot = spec.spot ? { ...spec.spot, rgb: hexToRgb(spec.spot.color) } : null;
  const seed = spec.seed * 0.137;
  const profile = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    profile[y] = clamp01(0.5 + (fbm3(v * spec.bandFreq, seed, 0.5, 5, 0.52) - 0.5) * spec.bandContrast * 2);
  }

  return paintSphere(width, height, (x, y, z, u, v, out) => {
    const swirl = (fbm3(x * 2.6, y * 2.6, z * 2.6, 3, 0.55) - 0.5) * spec.warp * 4;
    const band = clamp01(v + swirl) * (height - 1);
    const i0 = Math.floor(band);
    const i1 = Math.min(i0 + 1, height - 1);
    ramp(profile[i0] + (profile[i1] - profile[i0]) * (band - i0), out);
    if (spec.streak) {
      const streak = 1 + (fbm3(x * 2.2, y * 15, z * 2.2, 3, 0.5) - 0.5) * spec.streak * 0.45;
      out[0] *= streak;
      out[1] *= streak;
      out[2] *= streak;
    }
    if (spot) {
      const du = Math.abs(u - spot.u);
      const wrapped = Math.min(du, 1 - du);
      const ex = wrapped / spot.ru;
      const ey = (v - spot.v) / spot.rv;
      const d = ex * ex + ey * ey;
      if (d < 1) {
        const detail = fbm3(x * 7, y * 7, z * 7, 3, 0.5);
        const k = smoothstep(1 - Math.sqrt(d)) * (0.72 + 0.28 * detail);
        out[0] = mix(out[0], spot.rgb[0], k);
        out[1] = mix(out[1], spot.rgb[1], k);
        out[2] = mix(out[2], spot.rgb[2], k);
      }
    }
  });
};

/** Earth: ocean, continental plates, ice caps, then weather on a second map. */
const paintEarth = (width, height, spec) => {
  const SEA = 0.545;
  const ocean = buildRamp([[0, '#031a30'], [0.4, '#0a3b6b'], [0.72, '#10639c'], [1, '#2a8cc2']]);
  const land = buildRamp([
    [0, '#8a8355'], [0.16, '#2f6b39'], [0.5, '#357a44'], [0.72, '#5f7a42'],
    [0.86, '#8a7f68'], [1, '#dfe7ea']
  ]);
  const ice = [0.9, 0.95, 0.99];
  const seed = spec.seed * 0.517;

  return paintSphere(width, height, (x, y, z, u, v, out) => {
    const plates = fbm3(x * 0.95 + seed, y * 0.95, z * 0.95, 3, 0.55);
    const base = fbm3(x * 1.85, y * 1.85, z * 1.85, 6, 0.52);
    const detail = fbm3(x * 6.5, y * 6.5, z * 6.5, 4, 0.5);
    const h = (base * 0.62 + plates * 0.38) * 0.78 + detail * 0.22;

    if (h < SEA) {
      ocean(clamp01(1 - (SEA - h) / 0.18), out);
    } else {
      land(clamp01((h - SEA) / 0.26), out);
    }

    const cap = smoothstep((Math.abs(y) - 0.895 + (detail - 0.5) * 0.05) * 8);
    if (cap > 0) {
      out[0] = mix(out[0], ice[0], cap);
      out[1] = mix(out[1], ice[1], cap);
      out[2] = mix(out[2], ice[2], cap);
    }
  });
};

/** Cloud deck for Earth, carried in the alpha channel. */
const paintClouds = (width, height) => paintSphere(width, height, (x, y, z, u, v, out) => {
  const banks = fbm3(x * 2.35, y * 2.35, z * 2.35, 5, 0.55);
  const wisps = fbm3(x * 6.8 + 4.2, y * 6.8, z * 6.8, 3, 0.5);
  const swirl = fbm3(x * 1.3, y * 1.3, z * 1.3, 3, 0.5);
  const density = banks * 0.72 + wisps * 0.28 + (swirl - 0.5) * 0.14;
  out[0] = 1;
  out[1] = 1;
  out[2] = 1;
  return smoothstep((density - 0.565) * 6) * 0.92;
});

/** Sun: granulation, hot ridges and a few darker spots. */
const paintSun = (width, height, spec) => {
  const ramp = buildRamp([
    [0, '#e0691a'], [0.22, '#f48d22'], [0.42, '#fbb13c'], [0.6, '#ffd06c'],
    [0.78, '#ffeab4'], [1, '#fffefa']
  ]);
  const seed = spec.seed * 0.913;

  return paintSphere(width, height, (x, y, z, u, v, out) => {
    const grain = fbm3(x * 9 + seed, y * 9, z * 9, 4, 0.55);
    const hot = ridged3(x * 21, y * 21, z * 21, 3);
    let t = grain * 0.68 + hot * 0.32;
    const spot = smoothstep((0.44 - fbm3(x * 3.1, y * 3.1, z * 3.1, 3, 0.5)) * 9);
    if (spot > 0) t *= 1 - 0.3 * spot;
    ramp(clamp01(0.6 + (t - 0.52) * 0.95), out);
  });
};

/** Saturn's rings: radial banding with real gaps, carried in the alpha channel. */
const paintRing = (width) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, 8);
  const data = image.data;
  const ramp = buildRamp([
    [0, '#8f7f68'], [0.22, '#d8c9a8'], [0.44, '#efe6cf'], [0.62, '#cbb894'],
    [0.78, '#e6dcc2'], [1, '#a4977f']
  ]);
  const out = [0, 0, 0];
  const gaps = [[0.22, 0.246, 0.34], [0.44, 0.478, 0.1], [0.845, 0.862, 0.42]];
  const gapAt = (t, from, to, depth) => {
    const centre = (from + to) * 0.5;
    const half = (to - from) * 0.5;
    const d = Math.abs(t - centre) / half;
    return d < 1 ? depth + (1 - depth) * smoothstep(d) : 1;
  };

  for (let x = 0; x < width; x++) {
    const t = (x + 0.5) / width;
    let alpha = smoothstep(t / 0.045) * smoothstep((1 - t) / 0.05);
    alpha *= 0.5 + 0.72 * fbm3(t * 6.2, 2.35, 5.1, 4, 0.5);
    const ringlets = fbm3(t * 130, 7.7, 3.3, 3, 0.55) * 0.55 + fbm3(t * 470, 1.15, 9.9, 2, 0.5) * 0.45;
    alpha *= 0.5 + 0.95 * ringlets;
    for (const [from, to, depth] of gaps) alpha *= gapAt(t, from, to, depth);
    alpha = clamp01(alpha * 0.95);
    ramp(t, out);
    const shade = 0.86 + 0.14 * fbm3(t * 18, 4.4, 8.8, 2, 0.5);
    for (let row = 0; row < 8; row++) {
      const i = (row * width + x) * 4;
      data[i] = clamp01(out[0] * shade) * 255;
      data[i + 1] = clamp01(out[1] * shade) * 255;
      data[i + 2] = clamp01(out[2] * shade) * 255;
      data[i + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, ctx };
};

/** Soft round star sprite, with a faint diffraction cross. */
const paintStarSprite = () => {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.16, 'rgba(255,255,255,0.86)');
  gradient.addColorStop(0.38, 'rgba(214,232,255,0.24)');
  gradient.addColorStop(0.68, 'rgba(186,208,255,0.05)');
  gradient.addColorStop(1, 'rgba(180,205,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  ctx.globalCompositeOperation = 'lighter';
  const horizontal = ctx.createLinearGradient(0, 0, size, 0);
  horizontal.addColorStop(0, 'rgba(255,255,255,0)');
  horizontal.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  horizontal.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = horizontal;
  ctx.fillRect(0, 31, size, 2);
  const vertical = ctx.createLinearGradient(0, 0, 0, size);
  vertical.addColorStop(0, 'rgba(255,255,255,0)');
  vertical.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  vertical.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vertical;
  ctx.fillRect(31, 0, 2, size);
  return { canvas, ctx };
};

const toTexture = (canvas, { anisotropy = 1, repeat = true } = {}) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(anisotropy, 8);
  texture.needsUpdate = true;
  return texture;
};

const SURFACE_SIZES = {
  sun: [1024, 512],
  earth: [1024, 512],
  jupiter: [1024, 512],
  saturn: [1024, 512],
  mercury: [512, 256],
  venus: [512, 256],
  mars: [512, 256],
  uranus: [512, 256],
  neptune: [512, 256],
  moon: [512, 256]
};

/**
 * Builds every texture the scene needs. Yields to the browser between jobs so
 * the loading overlay keeps painting while the surfaces are generated.
 */
export async function createTextureSet({ anisotropy = 1, onProgress, yieldFrame } = {}) {
  const rng = makeRandom(0x0b17a1);

  const paintSurface = (body, width, height) => {
    switch (body.surface.kind) {
      case 'sun':
        return paintSun(width, height, body.surface);
      case 'banded':
        return paintBanded(width, height, body.surface);
      case 'earth':
        return paintEarth(width, height, body.surface);
      default:
        return paintRock(width, height, body.surface, rng);
    }
  };

  const jobs = [SUN, ...PLANETS, MOON].map((body) => {
    const [width, height] = SURFACE_SIZES[body.id];
    return { key: body.id, paint: () => paintSurface(body, width, height) };
  });
  jobs.push({ key: 'clouds', paint: () => paintClouds(512, 256) });
  jobs.push({ key: 'ring', paint: () => paintRing(1024) });
  jobs.push({ key: 'star', paint: paintStarSprite });

  const textures = {};
  for (let i = 0; i < jobs.length; i++) {
    const { key, paint } = jobs[i];
    const isSprite = key === 'star';
    textures[key] = toTexture(paint().canvas, { anisotropy, repeat: !isSprite });
    onProgress?.((i + 1) / jobs.length);
    if (yieldFrame) await yieldFrame();
  }
  return textures;
}
