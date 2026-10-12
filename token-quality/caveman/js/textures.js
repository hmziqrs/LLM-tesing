import * as THREE from 'three';

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);

const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const mix = (a, b, t) => a + (b - a) * t;

const gaussian = (x, center, width) => Math.exp(-((x - center) ** 2) / (2 * width * width));

const toRgb = (hex) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const hash = (x, y, seed) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const valueNoise = (x, y, seed, period) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = smoothstep(0, 1, x - xi);
  const ty = smoothstep(0, 1, y - yi);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const n00 = hash(x0, yi, seed);
  const n10 = hash(x1, yi, seed);
  const n01 = hash(x0, yi + 1, seed);
  const n11 = hash(x1, yi + 1, seed);
  return mix(mix(n00, n10, tx), mix(n01, n11, tx), ty);
};

const fbm = (x, y, seed, octaves, period) => {
  let amplitude = 0.5;
  let frequency = 1;
  let sum = 0;
  let norm = 0;
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += amplitude * valueNoise(x * frequency, y * frequency, seed + octave * 101, period * frequency);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return sum / norm;
};

const sampleRamp = (palette, t, out, index) => {
  const scaled = clamp01(t) * (palette.length - 1);
  const stop = Math.min(palette.length - 2, Math.floor(scaled));
  const blend = scaled - stop;
  out[index] = mix(palette[stop][0], palette[stop + 1][0], blend);
  out[index + 1] = mix(palette[stop][1], palette[stop + 1][1], blend);
  out[index + 2] = mix(palette[stop][2], palette[stop + 1][2], blend);
};

const seedFrom = (text) => {
  let seed = 0;
  for (let i = 0; i < text.length; i += 1) seed = (Math.imul(seed, 31) + text.charCodeAt(i)) | 0;
  return seed;
};

const rockyShader = (def, seed) => {
  const palette = def.palette.map(toRgb);
  const craterScale = def.craterScale ?? 24;
  const capSize = def.capSize ?? 0;
  const cap = capSize > 0 ? toRgb(def.capColor ?? '#ece7de') : null;
  return (u, v, out, index) => {
    const lat = Math.abs(v - 0.5) * 2;
    const broad = fbm(u * 6, v * 3, seed, 5, 6);
    const grain = fbm(u * 42, v * 21, seed + 11, 3, 42);
    sampleRamp(palette, clamp01(broad * 0.8 + grain * 0.2), out, index);
    const crater = valueNoise(u * craterScale * 2, v * craterScale, seed + 31, craterScale * 2);
    if (crater > 0.87) {
      out[index] *= 0.72;
      out[index + 1] *= 0.72;
      out[index + 2] *= 0.72;
    } else if (crater < 0.08) {
      out[index] = Math.min(255, out[index] * 1.18);
      out[index + 1] = Math.min(255, out[index + 1] * 1.18);
      out[index + 2] = Math.min(255, out[index + 2] * 1.18);
    }
    if (cap && lat > 1 - capSize) {
      const blend = smoothstep(1 - capSize, 1 - capSize * 0.45, lat + (grain - 0.5) * 0.3);
      out[index] = mix(out[index], cap[0], blend);
      out[index + 1] = mix(out[index + 1], cap[1], blend);
      out[index + 2] = mix(out[index + 2], cap[2], blend);
    }
  };
};

const bandsShader = (def, seed) => {
  const palette = def.palette.map(toRgb);
  const bandCount = def.bandCount ?? 8;
  const turbulence = def.turbulence ?? 0.5;
  const contrast = def.contrast ?? 1;
  const spot = def.spot ? { ...def.spot, color: toRgb(def.spot.color) } : null;
  return (u, v, out, index) => {
    const warp = (fbm(u * 4, v * 8, seed + 5, 4, 4) - 0.5) * turbulence;
    const detail = (fbm(u * 16, v * 32, seed + 9, 4, 16) - 0.5) * turbulence * 0.5;
    const band = Math.sin((v + warp * 0.09 + detail * 0.05) * Math.PI * bandCount) * 0.5 + 0.5;
    const grain = fbm(u * 12, v * 24, seed + 2, 3, 12);
    const t = clamp01(0.5 + (band * 0.68 + grain * 0.32 - 0.5) * contrast);
    sampleRamp(palette, t, out, index);
    if (spot) {
      const du = (u - spot.u) / spot.ru;
      const dv = (v - spot.v) / spot.rv;
      const blend = smoothstep(1.4, 0.35, du * du + dv * dv);
      out[index] = mix(out[index], spot.color[0], blend);
      out[index + 1] = mix(out[index + 1], spot.color[1], blend);
      out[index + 2] = mix(out[index + 2], spot.color[2], blend);
    }
  };
};

const terraShader = (def, seed) => {
  const ocean = toRgb(def.ocean);
  const shallow = toRgb(def.shallow);
  const land = def.land.map(toRgb);
  const ice = toRgb(def.ice);
  const landLevel = def.landLevel;
  const capSize = def.capSize;
  return (u, v, out, index) => {
    const lat = Math.abs(v - 0.5) * 2;
    const warp = (fbm(u * 8, v * 4, seed + 21, 4, 8) - 0.5) * 0.09;
    const height = clamp01(0.5 + (fbm(u * 5 + warp, v * 2.5, seed, 6, 5) - 0.5) * 1.6);
    if (height < landLevel) {
      const blend = 1 - (1 - height / landLevel) ** 0.7;
      out[index] = mix(ocean[0], shallow[0], blend);
      out[index + 1] = mix(ocean[1], shallow[1], blend);
      out[index + 2] = mix(ocean[2], shallow[2], blend);
    } else {
      sampleRamp(land, (height - landLevel) / (1 - landLevel), out, index);
    }
    if (lat > 1 - capSize) {
      const edge = 1 - capSize + (fbm(u * 14, v * 7, seed + 41, 3, 14) - 0.5) * 0.1;
      const blend = smoothstep(edge, Math.min(1, edge + 0.07), lat);
      out[index] = mix(out[index], ice[0], blend);
      out[index + 1] = mix(out[index + 1], ice[1], blend);
      out[index + 2] = mix(out[index + 2], ice[2], blend);
    }
  };
};

const sunShader = (def, seed) => {
  const palette = def.palette.map(toRgb);
  const scale = def.granuleScale ?? 9;
  return (u, v, out, index) => {
    const granule = fbm(u * scale, v * (scale / 2), seed, 4, scale);
    const fine = fbm(u * scale * 6, v * scale * 3, seed + 17, 3, scale * 6);
    sampleRamp(palette, 1 - clamp01(granule * 0.62 + fine * 0.38), out, index);
  };
};

const makeShader = (def, seed) => {
  if (def.kind === 'sun') return sunShader(def, seed);
  if (def.kind === 'bands' || def.kind === 'clouds') return bandsShader(def, seed);
  if (def.kind === 'terra') return terraShader(def, seed);
  return rockyShader(def, seed);
};

const paint = (width, height, shader) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const data = image.data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      shader(x / width, y / height, data, index);
      data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
};

const toCanvasTexture = (canvas, anisotropy) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = anisotropy;
  return texture;
};

export const createBodyTexture = (body, anisotropy) =>
  toCanvasTexture(paint(512, 256, makeShader(body.surface, seedFrom(body.id))), anisotropy);

export const createRingTexture = () => {
  const width = 1024;
  const height = 8;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const data = image.data;
  for (let x = 0; x < width; x += 1) {
    const t = x / (width - 1);
    const edgeFade = smoothstep(0, 0.06, t) * (1 - smoothstep(0.88, 1, t));
    const cassini = 1 - 0.8 * gaussian(t, 0.6, 0.02);
    const encke = 1 - 0.55 * gaussian(t, 0.855, 0.007);
    const stripe = 0.6 + 0.4 * Math.sin(t * 210 + Math.sin(t * 44) * 2.2);
    const alpha = clamp01(edgeFade * cassini * encke * (0.5 + 0.5 * stripe)) * 0.95;
    const brightness = 0.72 + 0.2 * Math.sin(t * 57) + 0.16 * (1 - t);
    const red = Math.min(255, 214 * brightness);
    const green = Math.min(255, 202 * brightness);
    const blue = Math.min(255, 172 * brightness);
    for (let y = 0; y < height; y += 1) {
      const index = (y * width + x) * 4;
      data[index] = red;
      data[index + 1] = green;
      data[index + 2] = blue;
      data[index + 3] = Math.round(alpha * 255);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

export const createGlowTexture = () => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 240, 210, 0.85)');
  gradient.addColorStop(0.25, 'rgba(255, 214, 150, 0.42)');
  gradient.addColorStop(0.6, 'rgba(255, 176, 96, 0.12)');
  gradient.addColorStop(1, 'rgba(255, 160, 80, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};
