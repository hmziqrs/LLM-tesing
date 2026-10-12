import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ------------------------------------------------------------------ data */

const TWO_PI = Math.PI * 2;
const DEG = Math.PI / 180;
const EARTH_SIDEREAL_HOURS = 23.934;

const SUN = {
  name: 'Sun',
  type: 'Star',
  diameter: '1,392,700 km',
  distance: '0.00 AU (system centre)',
  period: '≈ 230 million years (galactic)',
  day: '≈ 25 days (equator)',
  moons: '—',
  fact: 'The Sun holds 99.86% of the mass of the solar system.',
  radius: 3.4,
  follow: 4,
  axialTilt: 7.25,
  spinHours: 609.1,
  retrograde: false,
  surface: {
    mode: 'rock',
    seed: 5,
    grain: 0.2,
    cells: 18,
    palette: [[0, '#d55c0a'], [0.35, '#ff9d22'], [0.7, '#ffcf63'], [1, '#fff8e2']],
  },
};

const PLANETS = [
  {
    name: 'Mercury',
    type: 'Terrestrial',
    diameter: '4,879 km',
    distance: '0.39 AU',
    period: '88 days',
    day: '1,408 h (58.6 days)',
    moons: '0',
    fact: 'One Mercury day lasts about two Mercury years.',
    radius: 0.2,
    orbitRadius: 7.5,
    inclination: 7.0,
    axialTilt: 0.03,
    spinHours: 1407.6,
    retrograde: false,
    surface: {
      mode: 'rock',
      seed: 31,
      grain: 0.1,
      craters: 150,
      palette: [[0, '#4c4844'], [0.45, '#8a827a'], [1, '#c8c0b6']],
    },
  },
  {
    name: 'Venus',
    type: 'Terrestrial',
    diameter: '12,104 km',
    distance: '0.72 AU',
    period: '225 days',
    day: '5,832 h (243 days, retrograde)',
    moons: '0',
    fact: 'Surface pressure is about 92 times the pressure at Earth’s sea level.',
    radius: 0.36,
    orbitRadius: 10.2,
    inclination: 3.4,
    axialTilt: 177.4,
    spinHours: 5832.5,
    retrograde: true,
    surface: {
      mode: 'swirl',
      seed: 32,
      bandFreq: 5,
      warp: 5,
      grain: 0.05,
      palette: [[0, '#7d5f2c'], [0.35, '#c9a86a'], [0.7, '#efdcae'], [1, '#fbf3dc']],
    },
  },
  {
    name: 'Earth',
    type: 'Terrestrial',
    diameter: '12,756 km',
    distance: '1.00 AU',
    period: '365.26 days',
    day: '23.9 h',
    moons: '1',
    fact: 'The only planet known to hold liquid surface water and life.',
    radius: 0.38,
    orbitRadius: 13.6,
    inclination: 0,
    axialTilt: 23.44,
    spinHours: EARTH_SIDEREAL_HOURS,
    retrograde: false,
    moon: true,
    surface: {
      mode: 'terra',
      seed: 33,
      grain: 0.04,
      ocean: [[0, '#0a2a4e'], [1, '#1d6fa8']],
      land: [[0, '#2b6b3d'], [0.5, '#7c7f46'], [1, '#cbbf96']],
      capColor: '#eef6fb',
      capStart: 0.86,
    },
  },
  {
    name: 'Mars',
    type: 'Terrestrial',
    diameter: '6,792 km',
    distance: '1.52 AU',
    period: '687 days',
    day: '24.6 h',
    moons: '2',
    fact: 'Home to Olympus Mons, the tallest volcano in the solar system.',
    radius: 0.26,
    orbitRadius: 17.4,
    inclination: 1.85,
    axialTilt: 25.19,
    spinHours: 24.62,
    retrograde: false,
    surface: {
      mode: 'rock',
      seed: 34,
      grain: 0.12,
      craters: 90,
      capColor: '#efe2d8',
      capStart: 0.94,
      palette: [[0, '#4a2314'], [0.4, '#9c4a26'], [0.75, '#c8703c'], [1, '#e8a271']],
    },
  },
  {
    name: 'Jupiter',
    type: 'Gas giant',
    diameter: '142,984 km',
    distance: '5.20 AU',
    period: '11.86 years',
    day: '9.9 h',
    moons: '95',
    fact: 'Its Great Red Spot is a storm that has lasted for centuries.',
    radius: 1.25,
    orbitRadius: 24.5,
    inclination: 1.3,
    axialTilt: 3.13,
    spinHours: 9.93,
    retrograde: false,
    surface: {
      mode: 'bands',
      seed: 35,
      bandFreq: 13,
      warp: 2.6,
      grain: 0.03,
      spot: { u: 0.62, v: 0.62, rx: 0.055, ry: 0.026 },
      palette: [[0, '#4f3626'], [0.28, '#a97e52'], [0.55, '#ddc39a'], [0.8, '#f2e6cc'], [1, '#fbf4e4']],
    },
  },
  {
    name: 'Saturn',
    type: 'Gas giant',
    diameter: '120,536 km',
    distance: '9.58 AU',
    period: '29.45 years',
    day: '10.7 h',
    moons: '146',
    fact: 'Its rings are mostly water ice and span about 280,000 km.',
    radius: 1.05,
    orbitRadius: 31.5,
    inclination: 2.49,
    axialTilt: 26.73,
    spinHours: 10.66,
    retrograde: false,
    rings: true,
    surface: {
      mode: 'bands',
      seed: 36,
      bandFreq: 9,
      warp: 1.5,
      grain: 0.03,
      palette: [[0, '#7d6538'], [0.3, '#c4a672'], [0.62, '#e8d9b2'], [1, '#faf1da']],
    },
  },
  {
    name: 'Uranus',
    type: 'Ice giant',
    diameter: '51,118 km',
    distance: '19.19 AU',
    period: '84.0 years',
    day: '17.2 h (retrograde)',
    moons: '28',
    fact: 'It rotates on its side, with an axial tilt of about 98 degrees.',
    radius: 0.72,
    orbitRadius: 38.5,
    inclination: 0.77,
    axialTilt: 97.77,
    spinHours: 17.24,
    retrograde: true,
    surface: {
      mode: 'swirl',
      seed: 37,
      bandFreq: 4,
      warp: 3,
      grain: 0.02,
      palette: [[0, '#276f7f'], [0.5, '#79c8cf'], [1, '#d9f2f4']],
    },
  },
  {
    name: 'Neptune',
    type: 'Ice giant',
    diameter: '49,528 km',
    distance: '30.07 AU',
    period: '164.8 years',
    day: '16.1 h',
    moons: '16',
    fact: 'Its winds reach about 2,000 km/h, the fastest measured in the solar system.',
    radius: 0.7,
    orbitRadius: 45,
    inclination: 1.77,
    axialTilt: 28.32,
    spinHours: 16.11,
    retrograde: false,
    surface: {
      mode: 'swirl',
      seed: 38,
      bandFreq: 5,
      warp: 4,
      grain: 0.03,
      palette: [[0, '#16306e'], [0.45, '#3a6fc4'], [1, '#a9cdf3']],
    },
  },
];

const BODIES = [SUN, ...PLANETS];

const MOON = {
  radius: 0.105,
  orbitRadius: 1.15,
  periodSeconds: 8,
  tilt: 0.16,
  surface: {
    mode: 'rock',
    seed: 41,
    grain: 0.09,
    craters: 70,
    palette: [[0, '#3c3c40'], [0.5, '#86868c'], [1, '#c9c9cd']],
  },
};

const SCENE = {
  background: 0x05070d,
  accent: 0x5ad7f0,
  earthOrbitSeconds: 26,
  earthSpinSeconds: 6,
  earthOrbitRadius: 13.6,
  orbitSpread: 1.9,
  starDrift: 0.0045,
  starTiers: [
    { count: 2400, size: 0.6 },
    { count: 1400, size: 1.0 },
    { count: 800, size: 1.55 },
  ],
  starColors: ['#ffffff', '#ffffff', '#ffffff', '#e8f1ff', '#c9dbff', '#ffeccd', '#ffd9a1'],
  cameraStart: new THREE.Vector3(0, 44, 74),
  cameraFar: 1400,
  minDistance: 1.6,
  maxDistance: 200,
  flySeconds: 1.05,
  followDistance: 6.2,
  // A decay below the physical 2 keeps Neptune visible instead of black while
  // stopping Mercury from clipping to white.
  sunIntensity: 150,
  sunDecay: 1.3,
  ambient: 6,
  ambientColor: 0x33455f,
  surfaceWidth: 512,
  surfaceHeight: 256,
  noiseCells: 6,
};

/* --------------------------------------------------------------- helpers */

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const mulberry32 = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hash2 = (x, y, seed) => {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

// Wrapping x at `period` keeps the noise seamless across the texture seam.
const noise2 = (x, y, seed, period) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = period ? ((xi % period) + period) % period : xi;
  const x1 = period ? (x0 + 1) % period : xi + 1;
  const a = hash2(x0, yi, seed);
  const b = hash2(x1, yi, seed);
  const c = hash2(x0, yi + 1, seed);
  const d = hash2(x1, yi + 1, seed);
  return mix(mix(a, b, u), mix(c, d, u), v);
};

const fbm = (x, y, octaves, seed, period) => {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += amplitude * noise2(x * frequency, y * frequency, seed + i * 131, period * frequency);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return sum / norm;
};

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const buildRamp = (stops) => {
  const points = stops.map(([t, hex]) => [t, hexToRgb(hex)]);
  const lut = new Uint8Array(768);
  let segment = 0;
  for (let i = 0; i < 256; i += 1) {
    const t = i / 255;
    while (segment < points.length - 2 && t > points[segment + 1][0]) segment += 1;
    const [t0, c0] = points[segment];
    const [t1, c1] = points[segment + 1];
    const k = t1 === t0 ? 0 : clamp01((t - t0) / (t1 - t0));
    for (let channel = 0; channel < 3; channel += 1) {
      lut[i * 3 + channel] = Math.round(mix(c0[channel], c1[channel], k));
    }
  }
  return lut;
};

/* -------------------------------------------------------------- textures */

let maxAnisotropy = 1;

const makeSurfaceTexture = (options) => {
  const {
    mode = 'bands',
    seed = 1,
    bandFreq = 8,
    warp = 2,
    grain = 0.05,
    craters = 0,
    spot = null,
    palette,
    ocean = null,
    land = null,
    capColor = null,
    capStart = 0.9,
    cells = SCENE.noiseCells,
  } = options;

  const width = SCENE.surfaceWidth;
  const height = SCENE.surfaceHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const pixels = image.data;
  const ramp = palette ? buildRamp(palette) : null;
  const oceanRamp = ocean ? buildRamp(ocean) : null;
  const landRamp = land ? buildRamp(land) : null;
  const cap = capColor ? hexToRgb(capColor) : null;

  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    const latitude = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const n = fbm(u * cells, v * cells, 3, seed, cells);
      let r;
      let g;
      let b;

      if (mode === 'terra') {
        const seaT = Math.min(1, n / 0.47);
        const landT = Math.min(1, Math.max(0, (n - 0.47) / 0.33));
        const seaIndex = ((seaT * 255) | 0) * 3;
        const landIndex = ((landT * 255) | 0) * 3;
        const shore = smoothstep(0.465, 0.505, n);
        r = mix(oceanRamp[seaIndex], landRamp[landIndex], shore);
        g = mix(oceanRamp[seaIndex + 1], landRamp[landIndex + 1], shore);
        b = mix(oceanRamp[seaIndex + 2], landRamp[landIndex + 2], shore);
      } else if (mode === 'bands' || mode === 'swirl') {
        const phase = v * bandFreq * TWO_PI + (n - 0.5) * warp;
        const index = (((0.5 + 0.5 * Math.sin(phase)) * 255) | 0) * 3;
        r = ramp[index];
        g = ramp[index + 1];
        b = ramp[index + 2];
      } else {
        const index = ((clamp01(0.5 + (n - 0.5) * 1.9) * 255) | 0) * 3;
        r = ramp[index];
        g = ramp[index + 1];
        b = ramp[index + 2];
      }

      if (cap) {
        const ice = smoothstep(capStart, 1, latitude);
        r = mix(r, cap[0], ice);
        g = mix(g, cap[1], ice);
        b = mix(b, cap[2], ice);
      }

      const speck = (hash2(x, y, seed + 977) - 0.5) * grain * 255;
      const i = (y * width + x) * 4;
      pixels[i] = r + speck;
      pixels[i + 1] = g + speck;
      pixels[i + 2] = b + speck;
      pixels[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  if (craters) drawCraters(ctx, craters, seed);
  if (spot) drawSpot(ctx, spot);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
};

const drawCraters = (ctx, count, seed) => {
  const random = mulberry32(seed * 2654435761);
  for (let i = 0; i < count; i += 1) {
    const x = random() * SCENE.surfaceWidth;
    const y = SCENE.surfaceHeight * (0.08 + random() * 0.84);
    const radius = 1.4 + random() * 3.6;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
    gradient.addColorStop(0.62, 'rgba(20, 16, 12, 0.16)');
    gradient.addColorStop(1, 'rgba(20, 16, 12, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TWO_PI);
    ctx.fill();
  }
};

const drawSpot = (ctx, { u, v, rx, ry }) => {
  const x = u * SCENE.surfaceWidth;
  const y = v * SCENE.surfaceHeight;
  const radius = rx * SCENE.surfaceWidth;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, (ry * SCENE.surfaceHeight) / radius);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, 'rgba(178, 66, 36, 0.62)');
  gradient.addColorStop(0.6, 'rgba(150, 66, 40, 0.32)');
  gradient.addColorStop(1, 'rgba(150, 66, 40, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
};

const drawRingTexture = () => {
  const width = 256;
  const height = 8;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const pixels = image.data;
  const ramp = buildRamp([[0, '#9c8a66'], [0.5, '#d8c9a6'], [1, '#efe4cc']]);

  for (let x = 0; x < width; x += 1) {
    const t = x / (width - 1);
    let alpha = 0.28 + 0.24 * Math.sin(t * 24 + 1.1) + 0.18 * Math.sin(t * 7.3 + 0.4);
    alpha += (hash2(x, 3, 7) - 0.5) * 0.08;
    if (t > 0.6 && t < 0.67) alpha *= 0.12;
    if (t > 0.28 && t < 0.32) alpha *= 0.35;
    alpha = clamp01(alpha);
    const index = (((0.35 + 0.65 * t) * 255) | 0) * 3;
    for (let y = 0; y < height; y += 1) {
      const i = (y * width + x) * 4;
      pixels[i] = ramp[index];
      pixels[i + 1] = ramp[index + 1];
      pixels[i + 2] = ramp[index + 2];
      pixels[i + 3] = alpha * 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
};

const makeDotTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.32, 'rgba(255, 255, 255, 0.86)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

/* --------------------------------------------------------------- runtime */

const canvas = document.getElementById('scene');
const hoverLabel = document.getElementById('body-label');
const navEl = document.getElementById('quicknav');
const panel = document.getElementById('info');
const playBtn = document.getElementById('play');
const speedInput = document.getElementById('speed');
const speedOut = document.getElementById('speed-out');
const orbitToggle = document.getElementById('orbits');
const helpEl = document.getElementById('help');
const helpClose = document.getElementById('help-close');
const overviewBtn = document.getElementById('overview');
const loadingEl = document.getElementById('loading');

const fields = {
  name: document.getElementById('info-name'),
  type: document.getElementById('info-type'),
  diameter: document.getElementById('info-diameter'),
  distance: document.getElementById('info-distance'),
  period: document.getElementById('info-period'),
  day: document.getElementById('info-day'),
  moons: document.getElementById('info-moons'),
  fact: document.getElementById('info-fact'),
};

let renderer;
let scene;
let camera;
let controls;
let starField;
let moonPivot = null;
const bodies = [];
const pickables = [];
const orbitLines = [];
const glowSprites = [];

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const tmpPos = new THREE.Vector3();

let playing = true;
let speed = 1;
let reduced = false;
let hovered = null;
let helpOpen = false;
let rendered = false;
let activePointers = 0;
let dragBeyondSlop = false;
let downX = 0;
let downY = 0;

const view = {
  mode: 'overview',
  body: null,
  t: 0,
  dir: SCENE.cameraStart.clone().normalize(),
  dist: SCENE.cameraStart.length(),
  fromPos: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  endLook: new THREE.Vector3(),
  look: new THREE.Vector3(),
  delta: new THREE.Vector3(),
  track: new THREE.Vector3(),
};

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const narrowQuery = matchMedia('(max-width: 700px)');
reduced = motionQuery.matches;
motionQuery.addEventListener('change', (event) => {
  reduced = event.matches;
});

/* ---------------------------------------------------------------- build */

// Rotation periods run from 9.9 h to 5,832 h. The compressed exponent keeps slow
// rotators visibly turning at 1x instead of standing still.
const spinRadiansPerSecond = (hours, retrograde) =>
  (TWO_PI / (SCENE.earthSpinSeconds * Math.pow(hours / EARTH_SIDEREAL_HOURS, 0.45))) *
  (retrograde ? -1 : 1);

const makeOrbitLine = (radius) => {
  const points = [];
  for (let i = 0; i < 160; i += 1) {
    const angle = (i / 160) * TWO_PI;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: SCENE.accent,
    transparent: true,
    opacity: 0.16,
  });
  return new THREE.LineLoop(geometry, material);
};

const makeGlowSprite = (scale, offset, stops) => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [stop, color] of stops) gradient.addColorStop(stop, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sprite.scale.setScalar(scale);
  sprite.userData.offset = offset;
  return sprite;
};

// The Sun sits at the origin, so the camera position doubles as the
// "towards the camera" axis for parking the corona behind the disc.
const placeGlow = () => {
  for (const sprite of glowSprites) {
    sprite.position.copy(camera.position).normalize().multiplyScalar(-sprite.userData.offset);
  }
};

const makeRings = (data) => {
  const inner = data.radius * 1.35;
  const outer = data.radius * 2.35;
  const geometry = new THREE.RingGeometry(inner, outer, 180, 4);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i += 1) {
    const radius = Math.hypot(position.getX(i), position.getY(i));
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
  }
  const material = new THREE.MeshBasicMaterial({
    map: drawRingTexture(),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

const makeStars = () => {
  const group = new THREE.Group();
  const dot = makeDotTexture();
  const random = mulberry32(2024);
  const color = new THREE.Color();

  for (const tier of SCENE.starTiers) {
    const positions = new Float32Array(tier.count * 3);
    const colors = new Float32Array(tier.count * 3);
    for (let i = 0; i < tier.count; i += 1) {
      const z = random() * 2 - 1;
      const angle = random() * TWO_PI;
      const ring = Math.sqrt(1 - z * z);
      const distance = 240 + random() * 200;
      positions[i * 3] = Math.cos(angle) * ring * distance;
      positions[i * 3 + 1] = z * distance;
      positions[i * 3 + 2] = Math.sin(angle) * ring * distance;
      color.set(SCENE.starColors[(random() * SCENE.starColors.length) | 0]);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: tier.size,
      map: dot,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.Points(geometry, material));
  }

  group.rotation.z = 0.4;
  return group;
};

const makeMoon = () => {
  const pivot = new THREE.Group();
  pivot.rotation.z = MOON.tilt;
  const material = new THREE.MeshStandardMaterial({
    map: makeSurfaceTexture(MOON.surface),
    roughness: 0.92,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(MOON.radius, 24, 12), material);
  mesh.position.x = MOON.orbitRadius;
  pivot.add(mesh);
  return pivot;
};

const buildSun = () => {
  const texture = makeSurfaceTexture(SUN.surface);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: new THREE.Color(1.55, 1.35, 1.1),
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, 64, 32), material);
  const body = {
    data: SUN,
    mesh,
    material,
    node: mesh,
    spinTarget: mesh,
    spin: spinRadiansPerSecond(SUN.spinHours, SUN.retrograde),
    omega: 0,
    angle: 0,
  };
  mesh.userData.body = body;
  scene.add(mesh);
  glowSprites.push(
    makeGlowSprite(SUN.radius * 5.4, SUN.radius * 1.15, [
      [0, 'rgba(255, 238, 206, 0.5)'],
      [0.22, 'rgba(255, 196, 118, 0.26)'],
      [0.55, 'rgba(255, 146, 62, 0.08)'],
      [1, 'rgba(255, 120, 40, 0)'],
    ]),
    makeGlowSprite(SUN.radius * 11, SUN.radius * 1.7, [
      [0, 'rgba(255, 214, 158, 0.16)'],
      [0.45, 'rgba(255, 152, 74, 0.06)'],
      [1, 'rgba(255, 120, 40, 0)'],
    ])
  );
  bodies.push(body);
  pickables.push(mesh);
};

const buildPlanet = (data, index) => {
  const body = {
    data,
    mesh: null,
    material: null,
    node: null,
    mover: null,
    spinTarget: null,
    spin: spinRadiansPerSecond(data.spinHours, data.retrograde),
    omega: TWO_PI / (SCENE.earthOrbitSeconds * Math.pow(data.orbitRadius / SCENE.earthOrbitRadius, 1.5)),
    angle: index * SCENE.orbitSpread,
  };

  const orbit = new THREE.Group();
  orbit.rotation.x = data.inclination * DEG;
  orbit.rotation.y = index * 1.31;
  scene.add(orbit);

  const line = makeOrbitLine(data.orbitRadius);
  orbit.add(line);
  orbitLines.push(line);

  const mover = new THREE.Group();
  orbit.add(mover);

  const tilt = new THREE.Group();
  tilt.rotation.z = data.axialTilt * DEG;
  mover.add(tilt);

  const spinner = new THREE.Group();
  tilt.add(spinner);

  const texture = makeSurfaceTexture(data.surface);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    roughness: 0.88,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 48, 24), material);
  spinner.add(mesh);

  if (data.rings) tilt.add(makeRings(data));
  if (data.moon) {
    moonPivot = makeMoon();
    mover.add(moonPivot);
  }

  body.mesh = mesh;
  body.material = material;
  body.node = mover;
  body.mover = mover;
  body.spinTarget = spinner;
  mesh.userData.body = body;
  bodies.push(body);
  pickables.push(mesh);
  return body;
};

const advance = (step) => {
  for (const body of bodies) {
    const data = body.data;
    if (data.orbitRadius) {
      body.angle += body.omega * step;
      body.mover.position.set(
        Math.cos(body.angle) * data.orbitRadius,
        0,
        Math.sin(body.angle) * data.orbitRadius
      );
    }
    body.spinTarget.rotation.y += body.spin * step;
  }
  if (moonPivot) moonPivot.rotation.y += (TWO_PI / MOON.periodSeconds) * step;
};

const buildScene = () => {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(SCENE.background, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, SCENE.cameraFar);
  camera.position.copy(SCENE.cameraStart);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = SCENE.minDistance;
  controls.maxDistance = SCENE.maxDistance;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.9;

  const sunLight = new THREE.PointLight(0xfff2df, SCENE.sunIntensity, 0, SCENE.sunDecay);
  scene.add(sunLight);
  scene.add(new THREE.AmbientLight(SCENE.ambientColor, SCENE.ambient));

  starField = makeStars();
  scene.add(starField);
  buildSun();
  PLANETS.forEach(buildPlanet);
  advance(0);
};

/* ------------------------------------------------------------------- HUD */

const highlight = (body, on) => {
  body.mesh.scale.setScalar(on ? 1.06 : 1);
  if (body.material.emissive) body.material.emissive.setScalar(on ? 0.32 : 0);
};

const showPanel = (body) => {
  const data = body.data;
  panel.inert = false;
  panel.classList.add('open');
  document.body.classList.add('panel-open');
  fields.name.textContent = data.name;
  fields.type.textContent = data.type;
  fields.diameter.textContent = data.diameter;
  fields.distance.textContent = data.distance;
  fields.period.textContent = data.period;
  fields.day.textContent = data.day;
  fields.moons.textContent = data.moons;
  fields.fact.textContent = data.fact;
};

const hidePanel = () => {
  panel.classList.remove('open');
  document.body.classList.remove('panel-open');
  panel.inert = true;
};

const setSelected = (body) => {
  for (const item of bodies) {
    if (!item.btn) continue;
    item.btn.classList.toggle('active', item === body);
    if (item === body) {
      item.btn.setAttribute('aria-current', 'true');
      item.btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else {
      item.btn.removeAttribute('aria-current');
    }
  }
  if (body) showPanel(body);
  else hidePanel();
};

const setPlaying = (on) => {
  playing = on;
  playBtn.textContent = on ? 'Pause' : 'Play';
  playBtn.setAttribute('aria-label', on ? 'Pause simulation' : 'Play simulation');
};

const setSpeed = (value) => {
  speed = value;
  speedOut.textContent = `${value.toFixed(1)}×`;
};

const setHelp = (open) => {
  if (open === helpOpen) return;
  helpOpen = open;
  if (open) {
    helpEl.hidden = false;
    requestAnimationFrame(() => helpEl.classList.add('show'));
    helpClose.focus();
  } else {
    helpEl.classList.remove('show');
    helpClose.blur();
    setTimeout(() => {
      if (!helpOpen) helpEl.hidden = true;
    }, 240);
  }
};

const buildNav = () => {
  for (const body of bodies) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav-btn';
    button.textContent = body.data.name;
    button.setAttribute('aria-label', `Focus ${body.data.name}`);
    button.addEventListener('click', () => focusBody(body));
    body.btn = button;
    navEl.append(button);
  }
};

/* ------------------------------------------------------------ camera view */

const focusBody = (body) => {
  setSelected(body);
  body.node.getWorldPosition(tmpPos);
  view.dir.copy(camera.position).sub(tmpPos);
  if (view.dir.lengthSq() < 1e-6) view.dir.set(0, 0.4, 1);
  view.dir.normalize();
  view.dir.y = Math.max(view.dir.y, 0.22);
  view.dir.normalize();
  view.dist = Math.max(body.data.radius * (body.data.follow ?? SCENE.followDistance), 2.2);
  view.mode = 'fly';
  view.body = body;
  view.t = 0;
  view.fromPos.copy(camera.position);
  view.fromTarget.copy(controls.target);
  controls.enabled = false;
};

const goOverview = () => {
  if (!view.body && view.mode === 'overview') return;
  setSelected(null);
  view.mode = 'fly';
  view.body = null;
  view.t = 0;
  view.fromPos.copy(camera.position);
  view.fromTarget.copy(controls.target);
  view.dir.copy(SCENE.cameraStart).normalize();
  view.dist = SCENE.cameraStart.length();
  controls.enabled = false;
};

const updateView = (dt) => {
  if (view.mode === 'overview') return;
  const body = view.body;

  if (body) body.node.getWorldPosition(tmpPos);
  else tmpPos.set(0, 0, 0);

  if (view.mode === 'fly') {
    view.t = Math.min(1, view.t + dt / SCENE.flySeconds);
    const eased = easeInOutCubic(view.t);
    view.endPos.copy(tmpPos).addScaledVector(view.dir, view.dist);
    view.endLook.copy(tmpPos);
    // On phones the info panel is a bottom sheet: aim slightly below the body
    // so it sits in the free strip above the sheet instead of behind it.
    if (narrowQuery.matches) {
      view.endLook.y -= Math.tan((camera.fov * DEG) / 2) * view.dist * 0.3;
    }
    camera.position.lerpVectors(view.fromPos, view.endPos, eased);
    view.look.lerpVectors(view.fromTarget, view.endLook, eased);
    controls.target.copy(view.look);
    if (view.t === 1) {
      view.mode = body ? 'body' : 'overview';
      controls.enabled = true;
      if (body) view.track.copy(tmpPos);
    }
    return;
  }

  view.delta.copy(tmpPos).sub(view.track);
  camera.position.add(view.delta);
  controls.target.add(view.delta);
  view.track.copy(tmpPos);
};

/* -------------------------------------------------------------- pointers */

const bodyAt = (clientX, clientY) => {
  // The canvas fills the viewport exactly (CSS: position fixed, inset 0).
  ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.body : null;
};

const setHover = (body) => {
  if (body === hovered) return;
  if (hovered) highlight(hovered, false);
  hovered = body;
  if (body) highlight(body, true);
  canvas.classList.toggle('pick', Boolean(body));
  hoverLabel.hidden = !body;
  if (body) hoverLabel.textContent = body.data.name;
};

const moveLabel = (clientX, clientY) => {
  hoverLabel.style.transform = `translate3d(${clientX + 16}px, ${clientY - 12}px, 0)`;
};

const wireCanvas = () => {
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    moveLabel(event.clientX, event.clientY);
    setHover(bodyAt(event.clientX, event.clientY));
  });

  canvas.addEventListener('pointerleave', () => setHover(null));

  canvas.addEventListener('pointerdown', (event) => {
    activePointers += 1;
    if (activePointers > 1) {
      dragBeyondSlop = true;
    } else {
      dragBeyondSlop = false;
      downX = event.clientX;
      downY = event.clientY;
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    const tap =
      activePointers === 1 &&
      !dragBeyondSlop &&
      Math.hypot(event.clientX - downX, event.clientY - downY) < 7;
    activePointers = Math.max(0, activePointers - 1);
    dragBeyondSlop = false;
    if (!tap) return;
    const body = bodyAt(event.clientX, event.clientY);
    if (body) focusBody(body);
    else goOverview();
  });

  canvas.addEventListener('pointercancel', () => {
    activePointers = Math.max(0, activePointers - 1);
    dragBeyondSlop = false;
  });
};

const onKeyDown = (event) => {
  const tag = event.target instanceof HTMLElement ? event.target.tagName : '';
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  if (event.key === 'Escape') {
    if (helpOpen) setHelp(false);
    else goOverview();
    return;
  }
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

  if (event.code === 'Space') {
    if (tag === 'BUTTON') return;
    event.preventDefault();
    setPlaying(!playing);
    return;
  }

  const digit = Number(event.key);
  if (digit >= 1 && digit <= 9) {
    focusBody(bodies[digit - 1]);
    return;
  }

  const key = event.key.toLowerCase();
  if (key === 'r') goOverview();
  else if (key === 'h') setHelp(!helpOpen);
};

const wireHud = () => {
  buildNav();
  playBtn.addEventListener('click', () => setPlaying(!playing));
  speedInput.addEventListener('input', () => setSpeed(parseFloat(speedInput.value)));
  orbitToggle.addEventListener('change', () => {
    for (const line of orbitLines) line.visible = orbitToggle.checked;
  });
  overviewBtn.addEventListener('click', goOverview);
  helpClose.addEventListener('click', () => setHelp(false));
  helpEl.addEventListener('click', (event) => {
    if (event.target === helpEl) setHelp(false);
  });
  window.addEventListener('keydown', onKeyDown);
  setPlaying(true);
  setSpeed(parseFloat(speedInput.value));
};

/* ------------------------------------------------------------------ loop */

const resize = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
};

const tick = () => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const step = playing ? dt * speed : 0;

  if (step > 0) {
    advance(step);
    if (!reduced) starField.rotation.y += step * SCENE.starDrift;
  }

  updateView(dt);
  controls.update();
  placeGlow();
  renderer.render(scene, camera);

  if (!rendered) {
    rendered = true;
    loadingEl.classList.add('done');
    setTimeout(() => loadingEl.remove(), 900);
  }
};

const boot = () => {
  buildScene();
  wireHud();
  wireCanvas();
  resize();
  window.addEventListener('resize', resize);
  renderer.setAnimationLoop(tick);
};

// Two frames of breathing room so the loading overlay paints before the
// procedural textures block the main thread.
requestAnimationFrame(() => requestAnimationFrame(boot));
