import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================================
   Constants
   ========================================================= */

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const STAR_DRIFT_RATE = 0.002;   // rad/s at 1x
const STAR_COUNT = 5000;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const flightDuration = () => (prefersReducedMotion.matches ? 0.2 : 1.0);

/* =========================================================
   Body data (exact spec values)
   ========================================================= */

const SUN = {
  name: 'Sun',
  radius: 9.0,
  inclination: 0,
  initialAngle: 0,
  period: 0,             // the Sun never orbits
  spin: 60,
  retrograde: false,
  tilt: 0,
  seed: 101,
  emissive: '#ffb84d',
  info: {
    type: 'Star',
    diameter: '1,392,700 km',
    distance: '—',
    period: '—',
    day: '25.4 days',
    moons: '—',
    fact: "Contains 99.86% of the Solar System's mass."
  }
};

const PLANETS = [
  {
    name: 'Mercury', radius: 0.8, orbit: 18, inclination: 5.5, initialAngle: 20,
    period: 9, spin: 40, retrograde: false, tilt: 0, seed: 102, emissive: '#000000',
    info: {
      type: 'Terrestrial', diameter: '4,879 km', distance: '0.39 AU', period: '88 days',
      day: '58.6 days', moons: '0',
      fact: 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.'
    }
  },
  {
    name: 'Venus', radius: 1.5, orbit: 24, inclination: 3.0, initialAngle: 65,
    period: 14, spin: 55, retrograde: true, tilt: 177.4, seed: 103, emissive: '#000000',
    info: {
      type: 'Terrestrial', diameter: '12,104 km', distance: '0.72 AU', period: '224.7 days',
      day: '243 days (retrograde)', moons: '0',
      fact: 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.'
    }
  },
  {
    name: 'Earth', radius: 1.6, orbit: 31, inclination: 1.5, initialAngle: 110,
    period: 18, spin: 12, retrograde: false, tilt: 23.4, seed: 104, emissive: '#000000',
    info: {
      type: 'Terrestrial', diameter: '12,756 km', distance: '1.00 AU', period: '365.25 days',
      day: '23.9 hours', moons: '1',
      fact: 'The only world known to host life.'
    }
  },
  {
    name: 'Mars', radius: 1.1, orbit: 38, inclination: 2.5, initialAngle: 155,
    period: 24, spin: 12.5, retrograde: false, tilt: 25.2, seed: 105, emissive: '#000000',
    info: {
      type: 'Terrestrial', diameter: '6,792 km', distance: '1.52 AU', period: '687 days',
      day: '24.6 hours', moons: '2',
      fact: 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.'
    }
  },
  {
    name: 'Jupiter', radius: 4.2, orbit: 55, inclination: 2.0, initialAngle: 205,
    period: 42, spin: 6, retrograde: false, tilt: 3.1, seed: 106, emissive: '#000000',
    info: {
      type: 'Gas giant', diameter: '142,984 km', distance: '5.20 AU', period: '11.86 years',
      day: '9.9 hours', moons: '95',
      fact: 'The Great Red Spot is a storm wider than Earth.'
    }
  },
  {
    name: 'Saturn', radius: 3.6, orbit: 72, inclination: 2.5, initialAngle: 255,
    period: 60, spin: 7, retrograde: false, tilt: 26.7, seed: 107, emissive: '#000000',
    info: {
      type: 'Gas giant', diameter: '120,536 km', distance: '9.58 AU', period: '29.4 years',
      day: '10.7 hours', moons: '274',
      fact: 'Its rings span about 280,000 km but average only tens of metres thick.'
    }
  },
  {
    name: 'Uranus', radius: 2.4, orbit: 90, inclination: 1.5, initialAngle: 300,
    period: 84, spin: 8, retrograde: true, tilt: 97.8, seed: 108, emissive: '#000000',
    info: {
      type: 'Ice giant', diameter: '51,118 km', distance: '19.2 AU', period: '84 years',
      day: '17.2 hours (retrograde)', moons: '28',
      fact: 'It rotates on its side, probably after an ancient collision.'
    }
  },
  {
    name: 'Neptune', radius: 2.3, orbit: 108, inclination: 2.0, initialAngle: 340,
    period: 105, spin: 8, retrograde: false, tilt: 28.3, seed: 109, emissive: '#000000',
    info: {
      type: 'Ice giant', diameter: '49,528 km', distance: '30.05 AU', period: '164.8 years',
      day: '16.1 hours', moons: '16',
      fact: 'The windiest planet — gusts reach about 2,000 km/h.'
    }
  }
];

const MOON = {
  name: 'Moon',
  radius: 1.6 * 0.28,   // 0.28 x Earth radius
  orbit: 1.6 * 2.0,     // 2.0 x Earth radius
  inclination: 0,
  initialAngle: 90,
  period: 10,
  spin: 10,             // tidally locked: spin period equals orbit period
  retrograde: false,
  tilt: 0,
  seed: 110,
  emissive: '#000000',
  info: {
    type: 'Natural satellite', diameter: '3,474 km', distance: '1.00 AU (with Earth)', period: '27.3 days',
    day: '27.3 days (tidally locked)', moons: '—',
    fact: 'It always shows the same face to Earth.'
  }
};

const NAV_BODIES = [SUN, ...PLANETS];

/* =========================================================
   Renderer, scene, camera
   ========================================================= */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 3000);
camera.position.set(0, 75, 280);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 420;
controls.enablePan = false;
controls.update();

scene.add(new THREE.PointLight(0xfff2dc, 2.0, 0, 0));
scene.add(new THREE.AmbientLight(0x223344, 0.35));

/* =========================================================
   Seeded integer-hash value noise + fBm
   ========================================================= */

function hash2(x, y, seed) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (seed | 0) * 1442695041;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

/* Value noise. x wraps every `period` units, so u textures tile seamlessly. */
function valueNoise(x, y, seed, period) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = smoothstep(x - xi);
  const ty = smoothstep(y - yi);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const a = hash2(x0, yi, seed);
  const b = hash2(x1, yi, seed);
  const c = hash2(x0, yi + 1, seed);
  const d = hash2(x1, yi + 1, seed);
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

const FBM_WEIGHTS = [0.5, 0.25, 0.125, 0.0625];

/* fBm: 4 octaves, weights [0.5, 0.25, 0.125, 0.0625], lacunarity 2. */
function fbm(x, y, seed, freq) {
  let total = 0;
  let sum = 0;
  let f = freq;
  for (let o = 0; o < 4; o++) {
    total += FBM_WEIGHTS[o] * valueNoise(x * f, y * f, seed + o * 1013, f);
    sum += FBM_WEIGHTS[o];
    f *= 2;
  }
  return total / sum;
}

/* =========================================================
   Color helpers
   ========================================================= */

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function ramp(stops, t) {
  const n = stops.length - 1;
  const u = Math.min(1, Math.max(0, t)) * n;
  const i = Math.min(n - 1, Math.floor(u));
  return mix(stops[i], stops[i + 1], u - i);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/* =========================================================
   Canvas texture helpers
   ========================================================= */

function makeCanvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}

function finalizeTexture(canvasEl) {
  const tex = new THREE.CanvasTexture(canvasEl);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const UNIT_DISK = (() => {
  const N = 128;
  const half = N >> 1;
  const d = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = (i - half + 0.5) / half;
      const y = (j - half + 0.5) / half;
      const r = Math.sqrt(x * x + y * y);
      d[j * N + i] = r < 1 ? r : -1;
    }
  }
  return d;
})();

/* Craters and spots: darker interior, lighter rim, elliptical when rx !== ry. */
function paintCrater(ctx, w, h, cx, cy, rx, ry, strength, dark, light) {
  const x0 = Math.max(0, Math.floor(cx - rx * 1.6));
  const x1 = Math.min(w - 1, Math.ceil(cx + rx * 1.6));
  const y0 = Math.max(0, Math.floor(cy - ry * 1.6));
  const y1 = Math.min(h - 1, Math.ceil(cy + ry * 1.6));
  if (x1 < x0 || y1 < y0) return;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const img = ctx.getImageData(x0, y0, bw, bh);
  const px = img.data;
  const N = 128;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r >= 1.6) continue;
      let k;
      if (r <= 1) {
        const ti = Math.min(N - 1, Math.max(0, Math.floor((dx * 0.5 + 0.5) * N)));
        const tj = Math.min(N - 1, Math.max(0, Math.floor((dy * 0.5 + 0.5) * N)));
        const cell = UNIT_DISK[tj * N + ti];
        k = (cell < 0 ? 1 : cell) * strength;
      } else {
        k = -(1 - (r - 1) / 0.6) * 0.5 * strength;
      }
      if (k === 0) continue;
      const idx = ((y - y0) * bw + (x - x0)) * 4;
      if (k > 0) {
        px[idx] += (dark[0] - px[idx]) * k;
        px[idx + 1] += (dark[1] - px[idx + 1]) * k;
        px[idx + 2] += (dark[2] - px[idx + 2]) * k;
      } else {
        const m = -k;
        px[idx] += (light[0] - px[idx]) * m;
        px[idx + 1] += (light[1] - px[idx + 1]) * m;
        px[idx + 2] += (light[2] - px[idx + 2]) * m;
      }
    }
  }
  ctx.putImageData(img, x0, y0);
}

/* =========================================================
   Body textures: 512 x 256, painted before the first frame
   ========================================================= */

function generateBodyTexture(body) {
  const W = 512;
  const H = 256;
  const canvasEl = makeCanvas(W, H);
  const ctx = canvasEl.getContext('2d', { willReadFrequently: true });
  const img = ctx.createImageData(W, H);
  const px = img.data;
  const seed = body.seed;
  const name = body.name;
  const rand = mulberry32(seed ^ 0x9e3779b9);

  if (name === 'Sun') {
    const stops = ['#e8a840', '#ffcf6b', '#fff3c4'].map(hexToRgb);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const n = fbm(u, v, seed, 96);
        const c = ramp(stops, clamp01((n - 0.3) / 0.45));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Earth') {
    const ocean = hexToRgb('#17335f');
    const land = hexToRgb('#3d6e3a');
    const highland = hexToRgb('#6b8f4e');
    const desert = hexToRgb('#c2a76b');
    const ice = hexToRgb('#eef2f5');
    for (let y = 0; y < H; y++) {
      const v = y / H;
      const lat = Math.abs(v - 0.5) * 180;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const n = fbm(u, v, seed, 6);
        let c;
        if (n > 0.55) {
          c = mix(land, highland, clamp01((n - 0.55) / 0.45));
          const d = fbm(u, v, seed + 733, 13);
          if (d > 0.58) c = mix(c, desert, clamp01((d - 0.58) / 0.42) * 0.85);
        } else {
          c = mix(ocean, land, clamp01((n - 0.5) / 0.05) * 0.35);
        }
        const cloud = fbm(u, v, seed + 211, 9);
        if (cloud > 0.6) c = mix(c, [255, 255, 255], 0.85 * clamp01((cloud - 0.6) / 0.4));
        if (lat > 72) c = mix(c, ice, clamp01((lat - 72) / 8) * 0.95);
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Jupiter') {
    const stops = ['#e8d5b8', '#c8a271', '#a97c50', '#f2e4cd'].map(hexToRgb);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 5);
        const n = fbm(u, v * 10, seed, 8);
        const c = ramp(stops, clamp01(band * 0.78 + n * 0.22));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Saturn') {
    const stops = ['#e6d2a8', '#cdb27c', '#b89a5f'].map(hexToRgb);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 5);
        const n = fbm(u, v * 8, seed, 7);
        const c = ramp(stops, clamp01(band * 0.5 + n * 0.5));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Uranus') {
    const base = hexToRgb('#a8dfe0');
    const band = hexToRgb('#c3eceb');
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const b = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 4);
        const n = fbm(u, v, seed, 5);
        const c = mix(base, band, b * 0.18 + n * 0.12);
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Neptune') {
    const base = hexToRgb('#3f6fd8');
    const dark = hexToRgb('#2a4fa8');
    const light = hexToRgb('#7fa3ee');
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const b = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 4);
        const n = fbm(u, v, seed, 6);
        const c = mix(mix(base, light, b * 0.22), dark, n * 0.3);
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Venus') {
    const stops = ['#e8c07a', '#d3a558', '#f6e3b8'].map(hexToRgb);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const n = fbm(u, v, seed, 4);
        const swirl = fbm(u, v * 8, seed + 421, 3);
        const c = ramp(stops, clamp01(n * 0.45 + swirl * 0.55));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Mars') {
    const stops = ['#8a4527', '#b4633a', '#d99a6c'].map(hexToRgb);
    const caps = hexToRgb('#f2ece6');
    for (let y = 0; y < H; y++) {
      const v = y / H;
      const lat = Math.abs(v - 0.5) * 180;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const n = fbm(u, v, seed, 7);
        let c = ramp(stops, clamp01(n * 1.25));
        c = mix(c, stops[2], clamp01((n - 0.6) / 0.4) * 0.8);
        if (lat > 80) c = mix(c, caps, clamp01((lat - 80) / 6));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else if (name === 'Moon') {
    const stops = ['#8f8b86', '#b8b4ae', '#d8d5d0'].map(hexToRgb);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const n = fbm(u, v, seed, 8);
        const c = ramp(stops, clamp01(n * 1.25));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  } else {
    /* Mercury: fine noise, then 60 crater blobs */
    const stops = ['#5c554f', '#8a8078', '#a89e94'].map(hexToRgb);
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const n = fbm(u, v, seed, 9);
        const c = ramp(stops, clamp01(n * 1.3));
        const idx = (y * W + x) * 4;
        px[idx] = c[0];
        px[idx + 1] = c[1];
        px[idx + 2] = c[2];
        px[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  if (name === 'Mercury') {
    const dark = hexToRgb('#5c554f');
    const light = hexToRgb('#a89e94');
    for (let i = 0; i < 60; i++) {
      const r = 2 + rand() * 8;
      paintCrater(ctx, W, H, rand() * W, rand() * H, r, r, 0.3 + rand() * 0.45, dark, light);
    }
  } else if (name === 'Moon') {
    const dark = hexToRgb('#8f8b86');
    const light = hexToRgb('#d8d5d0');
    for (let i = 0; i < 25; i++) {
      const r = 2 + rand() * 8;
      paintCrater(ctx, W, H, rand() * W, rand() * H, r, r, 0.3 + rand() * 0.4, dark, light);
    }
  } else if (name === 'Jupiter') {
    /* Great Red Spot: 22 deg S, 35-55 deg E; 14 x 7 px core plus 3 px penumbra */
    const cx = 0.45 * W;
    const cy = (0.5 + 22 / 180) * H;
    const spot = hexToRgb('#b5523a');
    paintCrater(ctx, W, H, cx, cy, 10, 6.5, 0.85, spot, spot);
    paintCrater(ctx, W, H, cx, cy, 7, 3.5, 0.95, spot, spot);
  } else if (name === 'Neptune') {
    /* one dark spot, 10 x 5 px ellipse */
    const spot = hexToRgb('#2a4fa8');
    paintCrater(ctx, W, H, 0.6 * W, 0.42 * H, 5, 2.5, 0.8, spot, spot);
  }

  return finalizeTexture(canvasEl);
}

/* Saturn's rings: 1024 x 64; u runs inner (1.35x) to outer (2.30x) radius. */
function generateRingTexture(seed) {
  const W = 1024;
  const H = 64;
  const canvasEl = makeCanvas(W, H);
  const ctx = canvasEl.getContext('2d');
  const img = ctx.createImageData(W, H);
  const px = img.data;
  const base = hexToRgb('#d8cdb4');
  const gaps = [[0.35, 0.25], [0.55, 0.05], [0.78, 0.30]];

  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const n = fbm(u, v, seed, 14);
      const lum = 0.72 + n * 0.56;
      let alpha = 0.9 * lum;
      if (u < 0.1) alpha *= 0.2 + (u / 0.1) * 0.8;
      if (u > 0.9) alpha *= 0.2 + ((1 - u) / 0.1) * 0.8;
      for (let g = 0; g < gaps.length; g++) {
        const d = Math.abs(u - gaps[g][0]);
        if (d < 0.012) alpha *= gaps[g][1] + (1 - gaps[g][1]) * (d / 0.012);
      }
      alpha = clamp01(alpha);
      const idx = (y * W + x) * 4;
      px[idx] = Math.min(255, base[0] * lum);
      px[idx + 1] = Math.min(255, base[1] * lum);
      px[idx + 2] = Math.min(255, base[2] * lum);
      px[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeTexture(canvasEl);
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/* Soft round dot for the star field. */
function generateDotTexture() {
  const size = 64;
  const canvasEl = makeCanvas(size, size);
  const ctx = canvasEl.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(canvasEl);
}

/* Soft radial glow for the Sun's two sprites. */
function generateGlowTexture(hex) {
  const size = 256;
  const canvasEl = makeCanvas(size, size);
  const ctx = canvasEl.getContext('2d');
  const c = hexToRgb(hex);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},1)`);
  g.addColorStop(0.25, `rgba(${c[0]},${c[1]},${c[2]},0.55)`);
  g.addColorStop(0.6, `rgba(${c[0]},${c[1]},${c[2]},0.16)`);
  g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = finalizeTexture(canvasEl);
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/* =========================================================
   Scene construction
   ========================================================= */

const bodies = [];        // Sun, 8 planets, Moon
const navBodies = [];     // Sun + 8 planets, in nav order
const orbitLines = [];
const hoverable = [];     // Sun + 8 planets only

const glowTexture = generateGlowTexture('#ffcf8a');

function buildSun() {
  const texture = generateBodyTexture(SUN);
  const pivot = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(SUN.radius, 64, 48),
    new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.95,
      metalness: 0,
      emissive: new THREE.Color(SUN.emissive),
      emissiveMap: texture,
      emissiveIntensity: 0.9
    })
  );
  pivot.add(mesh);
  scene.add(pivot);

  const glowMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: new THREE.Color('#ffcf8a'),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false
  });
  const glowA = new THREE.Sprite(glowMaterial.clone());
  glowA.scale.set(30, 30, 1);
  glowA.material.opacity = 0.35;
  scene.add(glowA);
  const glowB = new THREE.Sprite(glowMaterial.clone());
  glowB.scale.set(21, 21, 1);
  glowB.material.opacity = 0.5;
  scene.add(glowB);
  glowMaterial.dispose();

  const entry = {
    data: SUN,
    mesh,
    pivot,
    orbitGroup: null,
    parent: null,
    followPos: new THREE.Vector3(),
    emissiveBase: new THREE.Color(SUN.emissive),
    emissiveHover: new THREE.Color('#1e3a44')
  };
  mesh.userData.bodyEntry = entry;
  return entry;
}

function buildBody(data, parentEntry) {
  const texture = generateBodyTexture(data);

  const orbitGroup = new THREE.Group();
  orbitGroup.rotation.x = data.inclination * DEG;
  if (parentEntry) parentEntry.pivot.add(orbitGroup);
  else scene.add(orbitGroup);

  const positionGroup = new THREE.Group();
  orbitGroup.add(positionGroup);

  const pivot = new THREE.Group();
  pivot.rotation.z = data.tilt * DEG;
  positionGroup.add(pivot);

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.95,
    metalness: 0
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 64, 48), material);
  pivot.add(mesh);

  const entry = {
    data,
    mesh,
    pivot,
    orbitGroup,
    parent: parentEntry,
    followPos: new THREE.Vector3(),
    emissiveBase: new THREE.Color(data.emissive),
    emissiveHover: new THREE.Color('#1e3a44')
  };
  mesh.userData.bodyEntry = entry;

  if (data.name === 'Saturn') {
    const ringTex = generateRingTexture(111);
    const inner = data.radius * 1.35;
    const outer = data.radius * 2.30;
    const geo = new THREE.RingGeometry(inner, outer, 128, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i);
      const r = Math.hypot(v3.x, v3.y);
      uv.setXY(i, (r - inner) / (outer - inner), 0.5);
    }
    geo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      map: ringTex,
      transparent: true,
      side: THREE.DoubleSide,
      roughness: 0.95,
      metalness: 0
    });
    const ringMesh = new THREE.Mesh(geo, ringMat);
    pivot.add(ringMesh);
    entry.rings = { mesh: ringMesh, material: ringMat, texture: ringTex };
  }

  return entry;
}

function buildOrbitLine(data) {
  const segs = 256;
  const inc = data.inclination * DEG;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * TAU;
    pts.push(new THREE.Vector3(
      data.orbit * Math.cos(a),
      data.orbit * Math.sin(a) * Math.sin(inc),
      data.orbit * Math.sin(a) * Math.cos(inc)
    ));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x8fa3b8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  return new THREE.Line(geo, mat);
}

const sunEntry = buildSun();
bodies.push(sunEntry);
navBodies.push(sunEntry);
hoverable.push(sunEntry.mesh);

let earthEntry = null;
for (const planet of PLANETS) {
  const entry = buildBody(planet, null);
  bodies.push(entry);
  navBodies.push(entry);
  hoverable.push(entry.mesh);
  if (planet.name === 'Earth') earthEntry = entry;

  const line = buildOrbitLine(planet);
  scene.add(line);
  orbitLines.push(line);
}

/* Moon: not selectable, no orbit line. */
const moonEntry = buildBody(MOON, earthEntry);
bodies.push(moonEntry);

/* =========================================================
   Star field: 5000 points in a spherical shell, 300-900
   ========================================================= */

const starGroup = new THREE.Group();
const starGeo = new THREE.BufferGeometry();

{
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const rand = mulberry32(0x5eed1234);
  const white = new THREE.Color('#ffffff');
  const blue = new THREE.Color('#cfe3ff');
  const warm = new THREE.Color('#ffd9a0');

  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 300 + rand() * 600;
    const theta = Math.acos(2 * rand() - 1);
    const phi = rand() * TAU;
    const sinT = Math.sin(theta);
    positions[i * 3] = r * sinT * Math.cos(phi);
    positions[i * 3 + 1] = r * Math.cos(theta);
    positions[i * 3 + 2] = r * sinT * Math.sin(phi);

    const roll = rand();
    const c = roll < 0.7 ? white : roll < 0.9 ? blue : warm;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    const sizeRoll = rand();
    sizes[i] = sizeRoll < 0.6
      ? 0.6 + rand() * 0.3
      : sizeRoll < 0.9
        ? 1.0 + rand() * 0.4
        : 1.6 + rand() * 0.6;
  }

  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
}

const starMaterial = new THREE.PointsMaterial({
  map: generateDotTexture(),
  vertexColors: true,
  size: 1,
  sizeAttenuation: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
starMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aSize;')
    .replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
};

const stars = new THREE.Points(starGeo, starMaterial);
starGroup.add(stars);
scene.add(starGroup);

/* =========================================================
   HUD wiring
   ========================================================= */

const navEl = document.getElementById('nav');
const playButton = document.getElementById('play');
const speedInput = document.getElementById('speed');
const speedReadout = document.getElementById('speed-readout');
const orbitToggle = document.getElementById('orbit-toggle');
const infoPanel = document.getElementById('info');
const infoName = document.getElementById('info-name');
const infoBody = document.getElementById('info-body');
const infoFields = document.getElementById('info-fields');
const infoFact = document.getElementById('info-fact');
const infoClose = document.getElementById('info-close');
const infoBack = document.getElementById('info-back');
const helpOverlay = document.getElementById('help');
const hoverLabel = document.getElementById('label');
const loadingOverlay = document.getElementById('loading');

const navButtons = [];
for (const entry of navBodies) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = entry.data.name;
  button.setAttribute('aria-label', `Focus ${entry.data.name}`);
  button.addEventListener('click', () => selectBody(entry));
  navEl.appendChild(button);
  navButtons.push(button);
}

/* =========================================================
   State
   ========================================================= */

const clock = new THREE.Clock();
let simTime = 0;
let speed = 1.0;
let playing = true;
let firstFrame = true;
let helpOpen = false;
let focusedEntry = null;
let hoverEntry = null;
let labelShown = false;

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let pointerClientX = 0;
let pointerClientY = 0;
let pointerOnCanvas = false;
let pointerId = -1;
let downOnCanvas = false;
let downButton = 0;
let downX = 0;
let downY = 0;
let moved = 0;

let flight = null;

const HOME_POS = new THREE.Vector3(0, 75, 280);
const HOME_TARGET = new THREE.Vector3(0, 0, 0);
const tmpVec = new THREE.Vector3();
const tmpVec2 = new THREE.Vector3();

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* =========================================================
   Selection, info panel, camera flights
   ========================================================= */

function setFocused(entry) {
  focusedEntry = entry;
  for (let i = 0; i < navButtons.length; i++) {
    navButtons[i].setAttribute('aria-pressed', navBodies[i] === entry ? 'true' : 'false');
  }
  if (!entry) {
    infoPanel.hidden = true;
    return;
  }
  const info = entry.data.info;
  infoName.textContent = entry.data.name;
  infoFields.textContent = '';
  const rows = [
    ['TYPE', info.type],
    ['DIAMETER', info.diameter],
    ['DISTANCE FROM SUN', info.distance],
    ['ORBITAL PERIOD', info.period],
    ['DAY LENGTH', info.day],
    ['MOONS', info.moons]
  ];
  for (const [label, value] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    infoFields.append(dt, dd);
  }
  infoFact.textContent = info.fact;
  infoPanel.hidden = false;
  infoBody.scrollTop = 0;
}

function startFlight(entry, distance) {
  const targetPos = new THREE.Vector3();
  entry.mesh.getWorldPosition(targetPos);

  /* Approach from the current direction, biased toward the lit side so the
     body is not shown as a dark disk when flying in from the overview. */
  const dir = new THREE.Vector3().subVectors(camera.position, targetPos);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0.3, 1);
  dir.normalize();
  if (entry !== sunEntry) {
    const sunward = targetPos.clone().negate().normalize();   // the Sun sits at the origin
    dir.multiplyScalar(0.4).addScaledVector(sunward, 0.6).normalize();
    dir.y += 0.18;
    dir.normalize();
  }

  flight = {
    entry,
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    basePos: targetPos.clone().addScaledVector(dir, distance),
    bodyStart: targetPos.clone(),
    bodyPos: targetPos.clone(),
    t: 0,
    duration: flightDuration()
  };
  controls.enabled = false;
  setHover(null);
  setFocused(entry);
}

function startHomeFlight() {
  flight = {
    entry: null,
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    basePos: HOME_POS.clone(),
    bodyStart: new THREE.Vector3(),
    bodyPos: new THREE.Vector3(),
    t: 0,
    duration: flightDuration()
  };
  controls.enabled = false;
  setHover(null);
  setFocused(null);
}

function selectBody(entry) {
  const specDistance = entry === sunEntry ? 30 : Math.max(6 * entry.data.radius, 6);
  startFlight(entry, Math.max(specDistance, controls.minDistance));
}

function backToOverview() {
  if (flight && !flight.entry) return;
  startHomeFlight();
}

/* =========================================================
   Hover: scale 1.06 + emissive #1e3a44, cursor label at (+12, +12)
   ========================================================= */

function setHover(entry) {
  if (hoverEntry === entry) return;
  if (hoverEntry) {
    hoverEntry.mesh.scale.setScalar(1);
    hoverEntry.mesh.material.emissive.copy(hoverEntry.emissiveBase);
  }
  hoverEntry = entry;
  if (hoverEntry) {
    hoverEntry.mesh.scale.setScalar(1.06);
    hoverEntry.mesh.material.emissive.copy(hoverEntry.emissiveHover);
  }
}

function updateHover() {
  if (!pointerOnCanvas || flight || helpOpen) {
    setHover(null);
    return;
  }
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(hoverable, false);
  setHover(hits.length ? hits[0].object.userData.bodyEntry : null);
}

function updateHoverLabel() {
  const show = Boolean(hoverEntry) && pointerOnCanvas && !flight;
  if (show) {
    hoverLabel.textContent = hoverEntry.data.name;
    hoverLabel.style.left = `${pointerClientX + 12}px`;
    hoverLabel.style.top = `${pointerClientY + 12}px`;
    if (!labelShown) {
      hoverLabel.style.display = 'block';
      labelShown = true;
    }
  } else if (labelShown) {
    hoverLabel.style.display = 'none';
    labelShown = false;
  }
  canvas.classList.toggle('is-pointer', Boolean(hoverEntry) && pointerOnCanvas);
}

/* =========================================================
   Pointer input: click is under 5 px of total movement
   ========================================================= */

renderer.domElement.addEventListener('pointerdown', (event) => {
  pointerOnCanvas = true;
  if (pointerId !== -1) return;
  pointerId = event.pointerId;
  downOnCanvas = true;
  downButton = event.button;
  downX = event.clientX;
  downY = event.clientY;
  moved = 0;
});

window.addEventListener('pointermove', (event) => {
  const target = event.target;
  pointerOnCanvas = Boolean(target && target.closest && target.closest('#scene'));
  pointerClientX = event.clientX;
  pointerClientY = event.clientY;
  pointerNdc.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointerNdc.y = -(event.clientY / window.innerHeight) * 2 + 1;
  if (event.pointerId === pointerId) {
    moved = Math.max(moved, Math.hypot(event.clientX - downX, event.clientY - downY));
  }
});

window.addEventListener('pointerup', (event) => {
  if (event.pointerId !== pointerId) return;
  const isClick = downOnCanvas && downButton === 0 && moved < 5;
  pointerId = -1;
  downOnCanvas = false;
  if (!isClick) return;
  if (hoverEntry) selectBody(hoverEntry);
  else backToOverview();
});

window.addEventListener('pointercancel', (event) => {
  if (event.pointerId !== pointerId) return;
  pointerId = -1;
  downOnCanvas = false;
});

/* =========================================================
   Controls and keyboard
   ========================================================= */

function togglePlay() {
  playing = !playing;
  playButton.textContent = playing ? 'Pause' : 'Play';
  playButton.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
}

playButton.addEventListener('click', togglePlay);

speedInput.addEventListener('input', () => {
  speed = parseFloat(speedInput.value);
  speedReadout.textContent = `${speed.toFixed(1)}×`;
});

orbitToggle.addEventListener('change', () => {
  for (const line of orbitLines) line.visible = orbitToggle.checked;
});

infoClose.addEventListener('click', backToOverview);
infoBack.addEventListener('click', backToOverview);

function setHelp(open) {
  helpOpen = open;
  helpOverlay.hidden = !open;
}

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === ' ' || key === 'Spacebar') {
    event.preventDefault();
    togglePlay();
    return;
  }
  if (key === 'h' || key === 'H') {
    setHelp(!helpOpen);
    return;
  }
  if (key === 'Escape') {
    if (helpOpen) setHelp(false);
    else backToOverview();
    return;
  }
  if (key === 'r' || key === 'R') {
    backToOverview();
    return;
  }
  if (key >= '1' && key <= '9') {
    const entry = navBodies[key.charCodeAt(0) - 49];   // 1 = Sun ... 9 = Neptune
    if (entry) selectBody(entry);
  }
});

/* =========================================================
   Resize
   ========================================================= */

let lastWidth = window.innerWidth;
let lastHeight = window.innerHeight;

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  lastWidth = width;
  lastHeight = height;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

/* =========================================================
   Frame loop
   ========================================================= */

function animate() {
  if (window.innerWidth !== lastWidth || window.innerHeight !== lastHeight) resize();

  const rawDelta = Math.min(clock.getDelta(), 0.1);
  const delta = playing ? rawDelta * speed : 0;
  simTime += delta;

  for (const entry of bodies) {
    const data = entry.data;
    if (data.period > 0) {
      const angle = data.initialAngle * DEG + TAU * (simTime / data.period);
      entry.orbitGroup.position.set(
        data.orbit * Math.cos(angle),
        0,
        -data.orbit * Math.sin(angle)
      );
    }
    entry.mesh.rotation.y = (data.retrograde ? -1 : 1) * TAU * (simTime / data.spin);
  }

  if (!prefersReducedMotion.matches) {
    starGroup.rotation.y = STAR_DRIFT_RATE * simTime;
  }

  updateHover();

  if (flight) {
    flight.t = Math.min(1, flight.t + rawDelta / flight.duration);
    const k = easeInOutCubic(flight.t);
    if (flight.entry) flight.entry.mesh.getWorldPosition(flight.bodyPos);
    tmpVec.copy(flight.basePos).add(tmpVec2.subVectors(flight.bodyPos, flight.bodyStart));
    camera.position.lerpVectors(flight.fromPos, tmpVec, k);
    controls.target.lerpVectors(flight.fromTarget, flight.bodyPos, k);
    camera.lookAt(controls.target);
    if (flight.t >= 1) {
      const entry = flight.entry;
      flight = null;
      controls.enabled = true;
      if (entry) {
        entry.mesh.getWorldPosition(entry.followPos);
      }
    }
  } else {
    if (focusedEntry) {
      focusedEntry.mesh.getWorldPosition(tmpVec);
      tmpVec2.subVectors(tmpVec, focusedEntry.followPos);
      camera.position.add(tmpVec2);
      controls.target.add(tmpVec2);
      focusedEntry.followPos.copy(tmpVec);
    }
    controls.update();
  }

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    window.setTimeout(() => {
      loadingOverlay.classList.add('is-hidden');
    }, 300);
  }

  updateHoverLabel();
}

renderer.setAnimationLoop(animate);
