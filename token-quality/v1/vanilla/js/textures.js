// Procedural canvas textures. Colours arrive from the body table in data.js;
// this module owns the noise, the banding and the brush strokes.

import * as THREE from 'three';

const TAU = Math.PI * 2;

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
const mix = (a, b, t) => a + (b - a) * t;

const smoothstep = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export const mulberry32 = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Lattice value noise. `cells` is the lattice size and therefore the wrap
// period: one cell is one feature, so feature size in texels is
// textureWidth / (cells * periods). Sampling x over a whole number of periods
// keeps the seam of a wrapped texture invisible.
export const createNoise = (seed, cells = 64) => {
  const random = mulberry32(seed);
  const mask = cells - 1;
  const lattice = new Float32Array(cells * cells);
  for (let i = 0; i < lattice.length; i++) lattice[i] = random();
  const sample = (ix, iy) => lattice[(iy & mask) * cells + (ix & mask)];
  const noise = (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = sample(x0, y0);
    const b = sample(x0 + 1, y0);
    const c = sample(x0, y0 + 1);
    const d = sample(x0 + 1, y0 + 1);
    return mix(mix(a, b, ux), mix(c, d, ux), uy);
  };
  noise.cells = cells;
  return noise;
};

// xPeriods / yPeriods count how many full noise periods span the texture axes.
const fbm = (noise, u, v, octaves, xPeriods = 1, yPeriods = 1, gain = 0.5) => {
  let amplitude = 1;
  let total = 0;
  let norm = 0;
  let xf = xPeriods * noise.cells;
  let yf = yPeriods * noise.cells;
  for (let i = 0; i < octaves; i++) {
    total += amplitude * noise(u * xf, v * yf);
    norm += amplitude;
    amplitude *= gain;
    xf *= 2;
    yf *= 2;
  }
  return total / norm;
};

const hexToRgb = (hex) => {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const scaleRgb = (rgb, factor) => [rgb[0] * factor, rgb[1] * factor, rgb[2] * factor];

const mixRgb = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const rgba = (rgb, alpha) => `rgba(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])},${alpha})`;

const rampColor = (stops, t) => {
  const scaled = clamp01(t) * (stops.length - 1);
  const index = Math.min(Math.floor(scaled), stops.length - 2);
  const f = scaled - index;
  return mixRgb(stops[index], stops[index + 1], f);
};

const createCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

// shade(u, v, out) writes rgb into `out` for every texel (u, v in 0..1).
const paintPixels = (canvas, shade) => {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const rgb = [0, 0, 0];
  let index = 0;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      shade(u, v, rgb);
      data[index++] = rgb[0];
      data[index++] = rgb[1];
      data[index++] = rgb[2];
      data[index++] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return ctx;
};

// Impact craters, stretched in longitude so they stay round on the sphere.
const drawCraters = (ctx, random, { count, minRadius, maxRadius, core, rim }) => {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  for (let i = 0; i < count; i++) {
    const x = random() * width;
    const y = height * (0.06 + random() * 0.88);
    const radius = minRadius + random() * (maxRadius - minRadius);
    const latitude = Math.abs(y / height - 0.5) * 2;
    const stretch = Math.min(4.5, 1 / Math.max(0.22, Math.cos(latitude * Math.PI * 0.5)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((random() - 0.5) * 0.7);
    ctx.scale(stretch, 1);
    const gradient = ctx.createRadialGradient(0, 0, radius * 0.05, 0, 0, radius);
    gradient.addColorStop(0, rgba(core, 0.4));
    gradient.addColorStop(0.55, rgba(core, 0.18));
    gradient.addColorStop(0.84, rgba(rim, 0.28));
    gradient.addColorStop(1, rgba(rim, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
};

// Soft elliptical storm, positioned and coloured from the body palette.
const drawSpot = (ctx, spot) => {
  const color = hexToRgb(spot.color);
  const halo = mixRgb(color, [255, 255, 255], 0.45);
  ctx.save();
  ctx.translate(spot.u * ctx.canvas.width, spot.v * ctx.canvas.height);
  ctx.rotate(spot.rotation);
  ctx.scale(spot.rx * ctx.canvas.width, spot.ry * ctx.canvas.height);
  const gradient = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1);
  gradient.addColorStop(0, rgba(color, spot.alpha));
  gradient.addColorStop(0.55, rgba(mixRgb(color, [255, 255, 255], 0.18), spot.alpha * 0.8));
  gradient.addColorStop(0.86, rgba(halo, spot.alpha * 0.32));
  gradient.addColorStop(1, rgba(halo, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
};

const bandedShade = ({ warpSeed, detailSeed, stops, bands, warp, detail, contrast, pole }) => {
  const warpNoise = createNoise(warpSeed, 16);
  const detailNoise = createNoise(detailSeed, 128);
  return (u, v, out) => {
    const wobble = (fbm(warpNoise, u, v, 3, 2, 3) - 0.5) * warp;
    const latitude = clamp01(v + wobble);
    const band = 0.5 + 0.5 * Math.sin(latitude * Math.PI * bands);
    // Zonal turbulence: wide in longitude, thin in latitude.
    const fine = fbm(detailNoise, u, v, 3, 1, 2);
    const blend = clamp01((band - 0.5) * contrast + 0.5) * (1 - detail) + fine * detail;
    const color = rampColor(stops, blend);
    const poleShade = 1 - pole * smoothstep(0.6, 1, Math.abs(v - 0.5) * 2);
    out[0] = color[0] * poleShade;
    out[1] = color[1] * poleShade;
    out[2] = color[2] * poleShade;
  };
};

const SURFACES = {
  sun: (palette) => {
    const grain = createNoise(101, 128);
    const flow = createNoise(202, 16);
    const stops = palette.ramp.map(hexToRgb);
    return {
      width: 1024,
      height: 512,
      seed: 3,
      shade: (u, v, out) => {
        const fine = fbm(grain, u, v, 3, 2, 2);
        const macro = fbm(flow, u, v, 3, 1, 2);
        const color = rampColor(stops, clamp01(0.25 + fine * 0.45 + macro * 0.4));
        const spot = smoothstep(0.72, 0.92, fbm(flow, u + 0.37, v - 0.21, 2, 1, 2));
        out[0] = color[0] * (1 - spot * 0.34);
        out[1] = color[1] * (1 - spot * 0.42);
        out[2] = color[2] * (1 - spot * 0.52);
      },
    };
  },

  mercury: (palette) => {
    const stops = palette.ramp.map(hexToRgb);
    const rock = createNoise(303, 32);
    const dust = createNoise(404, 256);
    return {
      width: 1024,
      height: 512,
      seed: 5,
      shade: (u, v, out) => {
        const base = fbm(rock, u, v, 5, 3, 4);
        const speck = fbm(dust, u, v, 3, 2, 3);
        const color = rampColor(stops, clamp01((base - 0.5) * 1.5 + 0.5 + (speck - 0.5) * 0.34));
        out[0] = color[0];
        out[1] = color[1];
        out[2] = color[2];
      },
      decorate: (ctx, random) => drawCraters(ctx, random, {
        count: 240,
        minRadius: 3,
        maxRadius: 19,
        core: scaleRgb(stops[0], 0.5),
        rim: stops[3],
      }),
    };
  },

  venus: (palette) => {
    const stops = palette.ramp.map(hexToRgb);
    const swirl = createNoise(505, 16);
    const haze = createNoise(606, 64);
    return {
      width: 1024,
      height: 512,
      shade: (u, v, out) => {
        const bands = fbm(swirl, u, v, 3, 2, 10);
        const fine = fbm(haze, u, v, 3, 3, 6);
        const color = rampColor(stops, clamp01((bands - 0.5) * 1.15 + 0.5 + (fine - 0.5) * 0.24));
        out[0] = color[0];
        out[1] = color[1];
        out[2] = color[2];
      },
    };
  },

  earth: (palette) => {
    const water = palette.water.map(hexToRgb);
    const ground = palette.ground.map(hexToRgb);
    const ice = hexToRgb(palette.ice);
    const continent = createNoise(711, 8);
    const relief = createNoise(722, 32);
    const cap = createNoise(733, 8);
    return {
      width: 1024,
      height: 512,
      shade: (u, v, out) => {
        const base = fbm(continent, u, v, 6, 1, 1);
        const detail = fbm(relief, u, v, 4, 2, 2);
        const height = clamp01((base - 0.5) * 1.7 + 0.5 + (detail - 0.5) * 0.2);
        const latitude = Math.abs(v - 0.5) * 2;
        let color;
        if (height > 0.55) {
          color = rampColor(ground, (height - 0.55) / 0.4);
          const desert = smoothstep(0.34, 0.04, latitude) * 0.55;
          color = mixRgb(color, [196, 166, 108], desert);
        } else {
          color = rampColor(water, height / 0.55);
          const shelf = smoothstep(0.48, 0.55, height) * 0.55;
          color = mixRgb(color, [96, 132, 148], shelf);
        }
        const capNoise = fbm(cap, u, v, 3, 2, 2);
        const iceMix = smoothstep(0.74, 0.94, latitude + (capNoise - 0.5) * 0.2);
        out[0] = mix(color[0], ice[0], iceMix);
        out[1] = mix(color[1], ice[1], iceMix);
        out[2] = mix(color[2], ice[2], iceMix);
      },
    };
  },

  mars: (palette) => {
    const stops = palette.ramp.map(hexToRgb);
    const cap = hexToRgb(palette.cap);
    const rock = createNoise(811, 32);
    const maria = createNoise(822, 8);
    const dust = createNoise(833, 128);
    return {
      width: 1024,
      height: 512,
      shade: (u, v, out) => {
        const base = fbm(rock, u, v, 5, 3, 4);
        const dark = fbm(maria, u, v, 3, 1, 1);
        const speck = fbm(dust, u, v, 3, 2, 3);
        const color = rampColor(stops, clamp01((base - 0.5) * 1.4 + 0.5 + (speck - 0.5) * 0.3));
        const shade = smoothstep(0.56, 0.8, dark) * 0.36;
        const latitude = Math.abs(v - 0.5) * 2;
        const polar = smoothstep(0.86, 0.97, latitude + (speck - 0.5) * 0.12);
        out[0] = mix(color[0] * (1 - shade), cap[0], polar);
        out[1] = mix(color[1] * (1 - shade), cap[1], polar);
        out[2] = mix(color[2] * (1 - shade), cap[2], polar);
      },
    };
  },

  jupiter: (palette) => ({
    width: 1024,
    height: 512,
    shade: bandedShade({
      warpSeed: 911,
      detailSeed: 912,
      stops: palette.ramp.map(hexToRgb),
      bands: 9,
      warp: 0.13,
      detail: 0.3,
      contrast: 1.1,
      pole: 0.18,
    }),
    decorate: (ctx) => palette.spots.forEach((spot) => drawSpot(ctx, spot)),
  }),

  saturn: (palette) => ({
    width: 1024,
    height: 512,
    shade: bandedShade({
      warpSeed: 921,
      detailSeed: 922,
      stops: palette.ramp.map(hexToRgb),
      bands: 7,
      warp: 0.08,
      detail: 0.2,
      contrast: 0.85,
      pole: 0.12,
    }),
  }),

  uranus: (palette) => ({
    width: 1024,
    height: 512,
    shade: bandedShade({
      warpSeed: 931,
      detailSeed: 932,
      stops: palette.ramp.map(hexToRgb),
      bands: 5,
      warp: 0.03,
      detail: 0.1,
      contrast: 0.35,
      pole: 0.06,
    }),
  }),

  neptune: (palette) => ({
    width: 1024,
    height: 512,
    shade: bandedShade({
      warpSeed: 941,
      detailSeed: 942,
      stops: palette.ramp.map(hexToRgb),
      bands: 7,
      warp: 0.07,
      detail: 0.22,
      contrast: 0.7,
      pole: 0.1,
    }),
    decorate: (ctx) => palette.spots.forEach((spot) => drawSpot(ctx, spot)),
  }),

  moon: (palette) => {
    const stops = palette.ramp.map(hexToRgb);
    const rock = createNoise(951, 32);
    const mare = createNoise(952, 8);
    return {
      width: 512,
      height: 256,
      seed: 9,
      shade: (u, v, out) => {
        const base = fbm(rock, u, v, 5, 3, 4);
        const dark = fbm(mare, u, v, 3, 1, 1);
        const color = rampColor(stops, clamp01((base - 0.5) * 1.3 + 0.5));
        const shade = smoothstep(0.52, 0.78, dark) * 0.4;
        out[0] = color[0] * (1 - shade);
        out[1] = color[1] * (1 - shade);
        out[2] = color[2] * (1 - shade);
      },
      decorate: (ctx, random) => drawCraters(ctx, random, {
        count: 130,
        minRadius: 2,
        maxRadius: 11,
        core: scaleRgb(stops[0], 0.45),
        rim: stops[3],
      }),
    };
  },
};

export const createSurfaceTexture = (kind, palette) => {
  const spec = SURFACES[kind](palette);
  const canvas = createCanvas(spec.width, spec.height);
  paintPixels(canvas, spec.shade);
  if (spec.decorate) spec.decorate(canvas.getContext('2d'), mulberry32(spec.seed ?? 1));
  return canvas;
};

export const createCloudTexture = () => {
  const width = 1024;
  const height = 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const shape = createNoise(1212, 16);
  const wisps = createNoise(1313, 32);
  let index = 0;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const belts = 0.72 + 0.4 * Math.cos((v - 0.5) * Math.PI * 4.4);
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const density = fbm(shape, u, v, 5, 1, 1) * 0.78 + fbm(wisps, u, v, 2, 2, 2) * 0.22;
      const alpha = smoothstep(0.47, 0.7, clamp01((density - 0.5) * 1.7 + 0.5) * belts);
      data[index++] = 255;
      data[index++] = 255;
      data[index++] = 255;
      data[index++] = alpha * 226;
    }
  }
  ctx.putImageData(image, 0, 0);
  // Softens the noise into cloud masses on engines that support 2D filters;
  // elsewhere the self-draw is a no-op and the map is simply crisper.
  ctx.filter = 'blur(2px)';
  ctx.drawImage(canvas, 0, 0);
  ctx.filter = 'none';
  return canvas;
};

export const createRingTexture = (palette) => {
  const width = 1024;
  const height = 32;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const data = image.data;
  // Radial density profile: C ring, B ring, Cassini division, A ring, Encke gap.
  const profile = [
    [0, 0.02],
    [0.05, 0.18],
    [0.12, 0.36],
    [0.2, 0.64],
    [0.28, 0.82],
    [0.36, 0.9],
    [0.44, 0.96],
    [0.52, 0.9],
    [0.58, 0.5],
    [0.62, 0.07],
    [0.66, 0.44],
    [0.72, 0.88],
    [0.8, 0.94],
    [0.86, 0.78],
    [0.9, 0.34],
    [0.94, 0.64],
    [0.98, 0.26],
    [1, 0],
  ];
  const profileAt = (r) => {
    for (let i = 1; i < profile.length; i++) {
      if (r <= profile[i][0]) {
        const [r0, a0] = profile[i - 1];
        const [r1, a1] = profile[i];
        return mix(a0, a1, clamp01((r - r0) / (r1 - r0)));
      }
    }
    return 0;
  };
  const grain = createNoise(9090, 64);
  const spokes = createNoise(9191, 16);
  const ramp = palette.ramp.map(hexToRgb);
  const light = mixRgb(ramp[3], [255, 255, 255], 0.3);
  const shade = mixRgb(ramp[0], ramp[2], 0.5);
  for (let y = 0; y < height; y++) {
    const angle = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const r = (x + 0.5) / width;
      const fine = fbm(grain, r, angle, 4, 8, 2);
      const spoke = 0.94 + 0.12 * fbm(spokes, r * 0.5 + 0.25, angle, 2, 2, 2);
      const alpha = clamp01(profileAt(r) * (0.72 + 0.34 * fine)) * spoke;
      const color = rampColor([shade, light], clamp01(fine * 0.85 + 0.08));
      const index = (y * width + x) * 4;
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
};

export const createGlowTexture = (palette) => {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const core = mixRgb(hexToRgb(palette.ramp[3]), [255, 255, 255], 0.6);
  const mid = hexToRgb(palette.ramp[2]);
  const outer = hexToRgb(palette.glow);
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, rgba(core, 1));
  gradient.addColorStop(0.3, rgba(mid, 0.9));
  gradient.addColorStop(0.5, rgba(mid, 0.62));
  gradient.addColorStop(0.7, rgba(outer, 0.32));
  gradient.addColorStop(0.88, rgba(outer, 0.1));
  gradient.addColorStop(1, rgba(outer, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
};

export const canvasTexture = (canvas, options = {}) => {
  const {
    srgb = true,
    anisotropy = 1,
    wrapS = THREE.RepeatWrapping,
    wrapT = THREE.ClampToEdgeWrapping,
  } = options;
  const texture = new THREE.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = wrapS;
  texture.wrapT = wrapT;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
};
