import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;

/* ---------------------------------------------------------------- data -- */

const EARTH_RADIUS = 1.6;

const BODIES = [
  { key: 'sun',     name: 'Sun',     radius: 9.0, orbitRadius: 0,   inclination: 0,   initialAngle: 0,   period: 0,   spin: 60,   seed: 101, axialTilt: 0,     retrograde: false },
  { key: 'mercury', name: 'Mercury', radius: 0.8, orbitRadius: 18,  inclination: 5.5, initialAngle: 20,  period: 9,   spin: 40,   seed: 102, axialTilt: 0,     retrograde: false },
  { key: 'venus',   name: 'Venus',   radius: 1.5, orbitRadius: 24,  inclination: 3.0, initialAngle: 65,  period: 14,  spin: 55,   seed: 103, axialTilt: 177.4, retrograde: true  },
  { key: 'earth',   name: 'Earth',   radius: EARTH_RADIUS, orbitRadius: 31, inclination: 1.5, initialAngle: 110, period: 18, spin: 12,   seed: 104, axialTilt: 23.4,  retrograde: false },
  { key: 'mars',    name: 'Mars',    radius: 1.1, orbitRadius: 38,  inclination: 2.5, initialAngle: 155, period: 24,  spin: 12.5, seed: 105, axialTilt: 25.2,  retrograde: false },
  { key: 'jupiter', name: 'Jupiter', radius: 4.2, orbitRadius: 55,  inclination: 2.0, initialAngle: 205, period: 42,  spin: 6,    seed: 106, axialTilt: 3.1,   retrograde: false },
  { key: 'saturn',  name: 'Saturn',  radius: 3.6, orbitRadius: 72,  inclination: 2.5, initialAngle: 255, period: 60,  spin: 7,    seed: 107, axialTilt: 26.7,  retrograde: false },
  { key: 'uranus',  name: 'Uranus',  radius: 2.4, orbitRadius: 90,  inclination: 1.5, initialAngle: 300, period: 84,  spin: 8,    seed: 108, axialTilt: 97.8,  retrograde: true  },
  { key: 'neptune', name: 'Neptune', radius: 2.3, orbitRadius: 108, inclination: 2.0, initialAngle: 340, period: 105, spin: 8,    seed: 109, axialTilt: 28.3,  retrograde: false },
];

const MOON = {
  name: 'Moon',
  radius: 0.28 * EARTH_RADIUS,
  orbitRadius: 2.0 * EARTH_RADIUS,
  inclination: 0,
  initialAngle: 90,
  period: 10,
  seed: 110,
};

const INFO = {
  sun: {
    name: 'Sun', type: 'Star', diameter: '1,392,700 km', distance: '—', period: '—',
    day: '25.4 days', moons: '—', fact: "Contains 99.86% of the Solar System's mass.",
  },
  mercury: {
    name: 'Mercury', type: 'Terrestrial', diameter: '4,879 km', distance: '0.39 AU', period: '88 days',
    day: '58.6 days', moons: '0',
    fact: 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.',
  },
  venus: {
    name: 'Venus', type: 'Terrestrial', diameter: '12,104 km', distance: '0.72 AU', period: '224.7 days',
    day: '243 days (retrograde)', moons: '0',
    fact: 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.',
  },
  earth: {
    name: 'Earth', type: 'Terrestrial', diameter: '12,756 km', distance: '1.00 AU', period: '365.25 days',
    day: '23.9 hours', moons: '1',
    fact: 'The only world known to host life.',
  },
  mars: {
    name: 'Mars', type: 'Terrestrial', diameter: '6,792 km', distance: '1.52 AU', period: '687 days',
    day: '24.6 hours', moons: '2',
    fact: 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.',
  },
  jupiter: {
    name: 'Jupiter', type: 'Gas giant', diameter: '142,984 km', distance: '5.20 AU', period: '11.86 years',
    day: '9.9 hours', moons: '95',
    fact: 'The Great Red Spot is a storm wider than Earth.',
  },
  saturn: {
    name: 'Saturn', type: 'Gas giant', diameter: '120,536 km', distance: '9.58 AU', period: '29.4 years',
    day: '10.7 hours', moons: '274',
    fact: 'Its rings span about 280,000 km but average only tens of metres thick.',
  },
  uranus: {
    name: 'Uranus', type: 'Ice giant', diameter: '51,118 km', distance: '19.2 AU', period: '84 years',
    day: '17.2 hours (retrograde)', moons: '28',
    fact: 'It rotates on its side, probably after an ancient collision.',
  },
  neptune: {
    name: 'Neptune', type: 'Ice giant', diameter: '49,528 km', distance: '30.05 AU', period: '164.8 years',
    day: '16.1 hours', moons: '16',
    fact: 'The windiest planet — gusts reach about 2,000 km/h.',
  },
};

const INFO_FIELDS = [
  ['TYPE', 'type'],
  ['DIAMETER', 'diameter'],
  ['DISTANCE FROM SUN', 'distance'],
  ['ORBITAL PERIOD', 'period'],
  ['DAY LENGTH', 'day'],
  ['MOONS', 'moons'],
];

const INITIAL_CAMERA = new THREE.Vector3(0, 75, 280);
const INITIAL_TARGET = new THREE.Vector3(0, 0, 0);
const HOVER_EMISSIVE = 0x1e3a44;

/* -------------------------------------------------------------- noise --- */

function makeRng(seed) {
  let s = seed | 0;
  if (s === 0) s = 0x9e3779b9;
  return () => {
    s ^= s << 13; s |= 0;
    s ^= s >>> 17;
    s ^= s << 5; s |= 0;
    return (s >>> 0) / 4294967296;
  };
}

function hash2(seed, x, y) {
  let h = (seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)) | 0;
  h ^= h << 13; h |= 0;
  h ^= h >>> 17;
  h ^= h << 5; h |= 0;
  return (h >>> 0) / 4294967296;
}

function valueNoise(seed, x, y, wrapX) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const xa = wrapX ? ((x0 % wrapX) + wrapX) % wrapX : x0;
  const xb = wrapX ? (((x0 + 1) % wrapX) + wrapX) % wrapX : x0 + 1;
  const v00 = hash2(seed, xa, y0);
  const v10 = hash2(seed, xb, y0);
  const v01 = hash2(seed, xa, y0 + 1);
  const v11 = hash2(seed, xb, y0 + 1);
  const top = v00 + (v10 - v00) * sx;
  const bot = v01 + (v11 - v01) * sx;
  return top + (bot - top) * sy;
}

function fbm(seed, u, v, baseX, baseY) {
  let sum = 0;
  let amp = 0.5;
  for (let o = 0; o < 4; o++) {
    const fx = baseX * (1 << o);
    const fy = baseY * (1 << o);
    sum += amp * valueNoise(seed + o * 1013, u * fx, v * fy, fx);
    amp *= 0.5;
  }
  return sum / 0.9375;
}

/* ------------------------------------------------------------ painting -- */

const COLOR_CACHE = new Map();

function rgb(hex) {
  let c = COLOR_CACHE.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    COLOR_CACHE.set(hex, c);
  }
  return c;
}

function mix(a, b, t) {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function paintSurface(seed, fn) {
  const w = 512;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = (0.5 - v) * 180;
    for (let x = 0; x < w; x++) {
      const col = fn(x / w, v, lat, seed);
      const i = (y * w + x) * 4;
      d[i] = col[0];
      d[i + 1] = col[1];
      d[i + 2] = col[2];
      d[i + 3] = col[3] === undefined ? 255 : col[3];
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, ctx, w, h };
}

function drawCrater(ctx, rng, w, h, minR, maxR) {
  const cx = rng() * w;
  const cy = rng() * h;
  const r = minR + rng() * (maxR - minR);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TWO_PI);
  ctx.fillStyle = 'rgba(40, 38, 36, 0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - r * 0.25, cy - r * 0.25, r * 0.75, 0, TWO_PI);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
}

function paintMercury() {
  const base = rgb('#8a8078');
  const dark = rgb('#5c554f');
  const light = rgb('#a89e94');
  const { canvas, ctx, w, h } = paintSurface(102, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 6, 3);
    const fine = fbm(seed + 7, u, v, 48, 24);
    let col = mix(dark, base, n * 1.1);
    col = mix(col, light, Math.max(0, fine - 0.6) * 1.5);
    return col;
  });
  const rng = makeRng(102);
  for (let k = 0; k < 60; k++) drawCrater(ctx, rng, w, h, 2, 10);
  return canvas;
}

function paintVenus() {
  const base = rgb('#e8c07a');
  const mid = rgb('#d3a558');
  const light = rgb('#f6e3b8');
  const { canvas } = paintSurface(103, (u, v, lat, seed) => {
    const vv = v + 0.05 * Math.sin(u * TWO_PI * 2 + v * 6);
    const n = fbm(seed, u, vv, 2, 16);
    let col = mix(base, mid, n);
    col = mix(col, light, Math.max(0, n - 0.62) * 2);
    return col;
  });
  return canvas;
}

function paintEarth() {
  const ocean = rgb('#17335f');
  const deep = rgb('#0e2140');
  const land = rgb('#3d6e3a');
  const highland = rgb('#6b8f4e');
  const desert = rgb('#c2a76b');
  const ice = rgb('#eef2f5');
  const cloud = rgb('#ffffff');
  const { canvas } = paintSurface(104, (u, v, lat, seed) => {
    const c = fbm(seed, u, v, 5, 3);
    const m = fbm(seed + 31, u, v, 8, 5);
    let col;
    if (Math.abs(lat) > 72) {
      col = ice;
    } else if (c > 0.55) {
      col = c > 0.68 ? highland : m > 0.6 ? desert : land;
    } else {
      col = mix(ocean, deep, (0.55 - c) * 1.6);
    }
    const cl = fbm(seed + 77, u, v, 7, 4);
    if (cl > 0.6) col = mix(col, cloud, 0.85);
    return col;
  });
  return canvas;
}

function paintMars() {
  const base = rgb('#b4633a');
  const dark = rgb('#8a4527');
  const light = rgb('#d99a6c');
  const caps = rgb('#f2ece6');
  const { canvas } = paintSurface(105, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 6, 3);
    const fine = fbm(seed + 21, u, v, 24, 12);
    const t = n * 0.75 + fine * 0.25;
    let col = mix(dark, base, t * 1.25);
    col = mix(col, light, Math.max(0, t - 0.6) * 1.8);
    if (Math.abs(lat) > 80) col = caps;
    return col;
  });
  return canvas;
}

function paletteLerp(stops, t) {
  const k = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(k));
  return mix(stops[i], stops[i + 1], k - i);
}

function paintJupiter() {
  const bands = [rgb('#e8d5b8'), rgb('#c8a271'), rgb('#a97c50'), rgb('#f2e4cd')];
  const spot = rgb('#b5523a');
  const { canvas, ctx, w, h } = paintSurface(106, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 1, 10);
    const band = Math.sin((v * 5 + n * 0.6) * TWO_PI) * 0.5 + 0.5;
    let col = paletteLerp(bands, band);
    col = mix(col, bands[3], Math.max(0, n - 0.55) * 0.8);
    return col;
  });
  const cx = 0.625 * w;
  const cy = (0.5 + 22 / 180) * h;
  ctx.fillStyle = 'rgba(181, 82, 58, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 6.5, 0, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = `rgb(${spot[0]}, ${spot[1]}, ${spot[2]})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 7, 3.5, 0, 0, TWO_PI);
  ctx.fill();
  return canvas;
}

function paintSaturn() {
  const bands = [rgb('#e6d2a8'), rgb('#cdb27c'), rgb('#b89a5f')];
  const { canvas } = paintSurface(107, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 2, 16);
    const b = Math.sin((v * 6 + n * 0.8) * TWO_PI) * 0.5 + 0.5;
    let col = mix(bands[0], bands[1], b * 0.6);
    col = mix(col, bands[2], Math.max(0, 0.5 - b) * 0.35 + (n - 0.5) * 0.12);
    return col;
  });
  return canvas;
}

function paintUranus() {
  const base = rgb('#a8dfe0');
  const band = rgb('#c3eceb');
  const { canvas } = paintSurface(108, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 2, 8);
    const b = Math.sin((v * 4 + n * 0.5) * TWO_PI) * 0.5 + 0.5;
    return mix(base, band, b * 0.25 + n * 0.1);
  });
  return canvas;
}

function paintNeptune() {
  const base = rgb('#3f6fd8');
  const dark = rgb('#2a4fa8');
  const light = rgb('#7fa3ee');
  const { canvas, ctx, w, h } = paintSurface(109, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 2, 10);
    const b = Math.sin((v * 5 + n * 1.5) * TWO_PI) * 0.5 + 0.5;
    let col = mix(base, light, b * 0.35);
    col = mix(col, dark, Math.max(0, 0.45 - n) * 0.8);
    return col;
  });
  const cx = (60 / 360 + 0.5) * w;
  const cy = (0.5 + 35 / 180) * h;
  ctx.fillStyle = 'rgba(42, 79, 168, 0.9)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 5, 2.5, 0, 0, TWO_PI);
  ctx.fill();
  return canvas;
}

function paintSun() {
  const base = rgb('#ffcf6b');
  const hot = rgb('#fff3c4');
  const cool = rgb('#e8a840');
  const { canvas } = paintSurface(101, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 36, 18);
    const n2 = fbm(seed + 13, u, v, 18, 9);
    const t = n * 0.7 + n2 * 0.3;
    let col = mix(cool, base, t * 1.25);
    col = mix(col, hot, Math.max(0, t - 0.6) * 2.2);
    return col;
  });
  return canvas;
}

function paintMoon() {
  const base = rgb('#b8b4ae');
  const dark = rgb('#8f8b86');
  const light = rgb('#d8d5d0');
  const { canvas, ctx, w, h } = paintSurface(110, (u, v, lat, seed) => {
    const n = fbm(seed, u, v, 8, 4);
    let col = mix(dark, base, n * 1.2);
    col = mix(col, light, Math.max(0, n - 0.65) * 1.6);
    return col;
  });
  const rng = makeRng(110);
  for (let k = 0; k < 25; k++) drawCrater(ctx, rng, w, h, 1.5, 6);
  return canvas;
}

function paintRings() {
  const w = 1024;
  const h = 64;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const base = rgb('#d8cdb4');
  const dark = rgb('#b3a88e');
  const light = rgb('#efe6cf');
  const gaps = [
    [0.35, 0.25],
    [0.55, 0.05],
    [0.78, 0.30],
  ];
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const n = fbm(107 + 411, u, 0.5, 8, 1);
    const lum = 0.85 + n * 0.3;
    let col = n > 0.5 ? mix(base, light, (n - 0.5) * 2 * lum) : mix(base, dark, (0.5 - n) * 2 * lum);
    let alpha = 0.9 * (0.8 + 0.2 * n);
    for (const [g, ga] of gaps) {
      const t = Math.max(0, 1 - Math.abs(u - g) / 0.025);
      alpha = alpha * (1 - t) + ga * t;
    }
    const edge = u < 0.1 ? u / 0.1 : u > 0.9 ? (1 - u) / 0.1 : 1;
    alpha = 0.2 + (alpha - 0.2) * edge;
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      d[i] = col[0];
      d[i + 1] = col[1];
      d[i + 2] = col[2];
      d[i + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function makeRadialTexture(size, stops) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function surfaceTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/* ---------------------------------------------------------- textures --- */

// Everything below runs synchronously: every canvas is painted before the
// first rendered frame, while the loading overlay is still visible.
const TEXTURES = {
  sun: surfaceTexture(paintSun()),
  mercury: surfaceTexture(paintMercury()),
  venus: surfaceTexture(paintVenus()),
  earth: surfaceTexture(paintEarth()),
  mars: surfaceTexture(paintMars()),
  jupiter: surfaceTexture(paintJupiter()),
  saturn: surfaceTexture(paintSaturn()),
  uranus: surfaceTexture(paintUranus()),
  neptune: surfaceTexture(paintNeptune()),
  moon: surfaceTexture(paintMoon()),
  rings: surfaceTexture(paintRings()),
};

const STAR_TEXTURE = new THREE.CanvasTexture(makeRadialTexture(64, [
  [0, 'rgba(255, 255, 255, 1)'],
  [0.35, 'rgba(255, 255, 255, 0.85)'],
  [1, 'rgba(255, 255, 255, 0)'],
]));
STAR_TEXTURE.colorSpace = THREE.SRGBColorSpace;

const GLOW_TEXTURE = new THREE.CanvasTexture(makeRadialTexture(128, [
  [0, 'rgba(255, 255, 255, 1)'],
  [0.25, 'rgba(255, 255, 255, 0.55)'],
  [0.6, 'rgba(255, 255, 255, 0.14)'],
  [1, 'rgba(255, 255, 255, 0)'],
]));
GLOW_TEXTURE.colorSpace = THREE.SRGBColorSpace;

/* ------------------------------------------------------------- scene --- */

const canvas = document.getElementById('scene');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 3000);
camera.position.copy(INITIAL_CAMERA);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 420;
controls.enablePan = false;
controls.target.copy(INITIAL_TARGET);

const sunLight = new THREE.PointLight(0xfff2dc, 2.0, 0, 0);
sunLight.decay = 0;
scene.add(sunLight);

const ambientLight = new THREE.AmbientLight(0x223344, 0.35);
scene.add(ambientLight);

/* ------------------------------------------------------------- bodies --- */

const bodyMap = new Map();
const pickables = [];

for (const data of BODIES) {
  const material = new THREE.MeshStandardMaterial({
    map: TEXTURES[data.key],
    roughness: 0.95,
    metalness: 0,
  });
  if (data.key === 'sun') {
    material.emissiveMap = TEXTURES.sun;
    material.emissive.setHex(0xffb84d);
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 64, 32), material);
  mesh.userData.key = data.key;

  const tilt = new THREE.Group();
  // Retrograde bodies pair their >90° tilt with a negative spin rate, so the
  // rotation still reads clockwise when viewed from +Y.
  tilt.rotation.z = (data.retrograde ? data.axialTilt - 180 : data.axialTilt) * DEG;
  tilt.add(mesh);

  const pivot = new THREE.Group();
  pivot.add(tilt);
  scene.add(pivot);

  const record = { data, pivot, tilt, mesh, material, baseEmissive: material.emissive.getHex() };
  bodyMap.set(data.key, record);
  if (data.key !== 'sun') pickables.push(mesh);
}
pickables.push(bodyMap.get('sun').mesh);

const sunRecord = bodyMap.get('sun');
const planetRecords = BODIES.filter((b) => b.key !== 'sun').map((b) => bodyMap.get(b.key));
const earthRecord = bodyMap.get('earth');

/* ------------------------------------------------------------- glow ----- */

const glowOuter = new THREE.Sprite(new THREE.SpriteMaterial({
  map: GLOW_TEXTURE,
  color: 0xffcf8a,
  transparent: true,
  opacity: 0.35,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
}));
glowOuter.scale.set(30, 30, 1);

const glowInner = new THREE.Sprite(new THREE.SpriteMaterial({
  map: GLOW_TEXTURE,
  color: 0xffcf8a,
  transparent: true,
  opacity: 0.5,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
}));
glowInner.scale.set(21, 21, 1);

scene.add(glowOuter, glowInner);

/* ------------------------------------------------------- Saturn rings --- */

{
  const data = bodyMap.get('saturn').data;
  const inner = 1.35 * data.radius;
  const outer = 2.3 * data.radius;
  const geometry = new THREE.RingGeometry(inner, outer, 128, 1);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const span = outer - inner;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    uv.setXY(i, (r - inner) / span, 0.5);
  }
  uv.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({
    map: TEXTURES.rings,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rings = new THREE.Mesh(geometry, material);
  bodyMap.get('saturn').tilt.add(rings);
}

/* --------------------------------------------------------- orbit lines -- */

const orbitLines = [];
for (const record of planetRecords) {
  const { orbitRadius, inclination } = record.data;
  const points = [];
  for (let i = 0; i < 256; i++) {
    const a = (i / 256) * TWO_PI;
    points.push(new THREE.Vector3(Math.cos(a) * orbitRadius, 0, -Math.sin(a) * orbitRadius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x3b4a63, transparent: true, opacity: 0.6 });
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.x = inclination * DEG;
  scene.add(line);
  orbitLines.push(line);
}

/* ---------------------------------------------------------------- moon -- */

const moonMaterial = new THREE.MeshStandardMaterial({
  map: TEXTURES.moon,
  roughness: 0.95,
  metalness: 0,
});
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(MOON.radius, 32, 16), moonMaterial);
const moonGroup = new THREE.Group();
moonGroup.add(moonMesh);
scene.add(moonGroup);

/* -------------------------------------------------------------- stars --- */

const STAR_COUNT = 5000;
const starGroup = new THREE.Group();

{
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const rng = makeRng(2025);
  const white = new THREE.Color('#ffffff');
  const blue = new THREE.Color('#cfe3ff');
  const warm = new THREE.Color('#ffd9a0');
  const tmp = new THREE.Color();

  for (let i = 0; i < STAR_COUNT; i++) {
    const radius = 300 + rng() * 600;
    const z = rng() * 2 - 1;
    const phi = rng() * TWO_PI;
    const s = Math.sqrt(1 - z * z);
    positions[i * 3] = radius * s * Math.cos(phi);
    positions[i * 3 + 1] = radius * z;
    positions[i * 3 + 2] = radius * s * Math.sin(phi);

    const colorRoll = rng();
    tmp.copy(colorRoll < 0.7 ? white : colorRoll < 0.9 ? blue : warm);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    const sizeRoll = rng();
    sizes[i] = sizeRoll < 0.6
      ? 0.6 + rng() * 0.3
      : sizeRoll < 0.9
        ? 1.0 + rng() * 0.4
        : 1.6 + rng() * 0.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.PointsMaterial({
    size: 1,
    sizeAttenuation: true,
    map: STAR_TEXTURE,
    transparent: true,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float aSize;\n' + shader.vertexShader.replace(
      'gl_PointSize = size;',
      'gl_PointSize = size * aSize;'
    );
  };

  starGroup.add(new THREE.Points(geometry, material));
  scene.add(starGroup);
}

/* ---------------------------------------------------------------- HUD --- */

const loadingEl = document.getElementById('loading');
const speedInput = document.getElementById('speed');
const speedReadout = document.getElementById('speed-readout');
const pauseBtn = document.getElementById('pause');
const orbitsInput = document.getElementById('orbits');
const helpEl = document.getElementById('help');
const infoPanel = document.getElementById('info');
const infoTitle = document.getElementById('info-title');
const infoFields = document.getElementById('info-fields');
const infoFact = document.getElementById('info-fact');
const infoClose = document.getElementById('info-close');
const infoBack = document.getElementById('info-back');
const hoverLabel = document.getElementById('hover-label');
const navButtons = Array.from(document.querySelectorAll('.nav-btn'));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  simTime: 0,
  speed: 1,
  playing: true,
  focused: null,
  hovered: null,
  helpOpen: false,
  following: false,
  firstFrame: false,
  reducedMotion,
};

const flight = {
  active: false,
  t: 0,
  duration: 1,
  targetKey: null,
  startCam: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endCam: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  dir: new THREE.Vector3(),
  endDistance: 0,
};

const followPrev = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

/* ----------------------------------------------------------- flights --- */

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function startFlight(key) {
  flight.active = true;
  flight.t = 0;
  flight.duration = state.reducedMotion ? 0.2 : 1;
  flight.targetKey = key;
  flight.startCam.copy(camera.position);
  flight.startTarget.copy(controls.target);
  if (key) {
    const record = bodyMap.get(key);
    const pos = record.pivot.position;
    flight.dir.copy(camera.position).sub(pos);
    if (flight.dir.lengthSq() < 1e-6) flight.dir.set(0, 1, 0.5);
    flight.dir.normalize();
    if (key !== 'sun') {
      // Prefer the sunlit hemisphere so a focused body never reads as a black
      // disc; keep the current azimuth when it already faces the light.
      const litDir = pos.clone().negate().normalize();
      if (flight.dir.dot(litDir) < 0.15) flight.dir.lerp(litDir, 0.75).normalize();
    }
    if (flight.dir.y < 0.18) {
      flight.dir.y = 0.18;
      flight.dir.normalize();
    }
    flight.endDistance = key === 'sun' ? 30 : Math.max(6 * record.data.radius, 6);
  }
}

function updateFlight(delta) {
  if (!flight.active) return;
  flight.t = Math.min(1, flight.t + delta / flight.duration);
  const e = easeInOutCubic(flight.t);
  if (flight.targetKey) {
    const pos = bodyMap.get(flight.targetKey).pivot.position;
    flight.endTarget.copy(pos);
    flight.endCam.copy(pos).addScaledVector(flight.dir, flight.endDistance);
  } else {
    flight.endTarget.copy(INITIAL_TARGET);
    flight.endCam.copy(INITIAL_CAMERA);
  }
  camera.position.lerpVectors(flight.startCam, flight.endCam, e);
  controls.target.lerpVectors(flight.startTarget, flight.endTarget, e);
  if (flight.t >= 1) {
    flight.active = false;
    if (flight.targetKey) {
      state.following = true;
      followPrev.copy(bodyMap.get(flight.targetKey).pivot.position);
    } else {
      state.following = false;
    }
  }
}

const followDelta = new THREE.Vector3();

function updateFollow() {
  if (!state.following || !state.focused) return;
  const pos = bodyMap.get(state.focused).pivot.position;
  followDelta.copy(pos).sub(followPrev);
  camera.position.add(followDelta);
  controls.target.add(followDelta);
  followPrev.copy(pos);
}

/* ------------------------------------------------------------- info ----- */

function renderInfo(key) {
  const info = INFO[key];
  infoTitle.textContent = info.name;
  const frag = document.createDocumentFragment();
  for (const [label, prop] of INFO_FIELDS) {
    const row = document.createElement('div');
    row.className = 'field';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = info[prop];
    row.append(dt, dd);
    frag.append(row);
  }
  infoFields.replaceChildren(frag);
  infoFact.textContent = info.fact;
}

function updateSheetHeight() {
  if (infoPanel.hidden || window.innerWidth > 700) {
    document.documentElement.style.removeProperty('--sheet-h');
    return;
  }
  document.documentElement.style.setProperty('--sheet-h', infoPanel.getBoundingClientRect().height + 'px');
}

function openInfo(key) {
  renderInfo(key);
  infoPanel.hidden = false;
  document.body.classList.add('sheet-open');
  updateSheetHeight();
}

function closeInfo() {
  infoPanel.hidden = true;
  document.body.classList.remove('sheet-open');
  document.documentElement.style.removeProperty('--sheet-h');
}

function updateNavActive() {
  for (const btn of navButtons) btn.classList.toggle('active', btn.dataset.key === state.focused);
}

/* --------------------------------------------------------- selection --- */

function selectBody(key) {
  state.focused = key;
  startFlight(key);
  openInfo(key);
  updateNavActive();
}

function resetToOverview() {
  state.focused = null;
  state.following = false;
  startFlight(null);
  closeInfo();
  updateNavActive();
}

/* ------------------------------------------------------------ hover ---- */

function pickBody(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  return hits.length ? hits[0].object.userData.key : null;
}

function setHovered(key) {
  if (key === state.hovered) return;
  if (state.hovered) {
    const prev = bodyMap.get(state.hovered);
    prev.mesh.scale.setScalar(1);
    prev.material.emissive.setHex(prev.baseEmissive);
  }
  state.hovered = key;
  if (key) {
    const record = bodyMap.get(key);
    record.mesh.scale.setScalar(1.06);
    record.material.emissive.setHex(HOVER_EMISSIVE);
    hoverLabel.textContent = record.data.name;
    hoverLabel.hidden = false;
    renderer.domElement.style.cursor = 'pointer';
  } else {
    hoverLabel.hidden = true;
    renderer.domElement.style.cursor = '';
  }
}

/* ------------------------------------------------------------- input --- */

canvas.addEventListener('pointermove', (event) => {
  const key = pickBody(event.clientX, event.clientY);
  setHovered(key);
  if (key) {
    hoverLabel.style.left = `${event.clientX + 12}px`;
    hoverLabel.style.top = `${event.clientY + 12}px`;
  }
});

canvas.addEventListener('pointerleave', () => setHovered(null));

let downX = 0;
let downY = 0;
let downId = -1;

canvas.addEventListener('pointerdown', (event) => {
  downX = event.clientX;
  downY = event.clientY;
  downId = event.pointerId;
});

canvas.addEventListener('pointerup', (event) => {
  if (event.pointerId !== downId) return;
  downId = -1;
  if (Math.hypot(event.clientX - downX, event.clientY - downY) >= 5) return;
  const key = pickBody(event.clientX, event.clientY);
  if (key) selectBody(key);
  else resetToOverview();
});

for (const btn of navButtons) {
  btn.addEventListener('click', () => selectBody(btn.dataset.key));
}

speedInput.addEventListener('input', () => {
  state.speed = parseFloat(speedInput.value);
  speedReadout.textContent = `${state.speed.toFixed(1)}×`;
});

function setPlaying(playing) {
  state.playing = playing;
  pauseBtn.textContent = playing ? 'Pause' : 'Play';
  pauseBtn.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
}

pauseBtn.addEventListener('click', () => setPlaying(!state.playing));

orbitsInput.addEventListener('change', () => {
  for (const line of orbitLines) line.visible = orbitsInput.checked;
});

function setHelp(open) {
  state.helpOpen = open;
  helpEl.hidden = !open;
}

infoClose.addEventListener('click', resetToOverview);
infoBack.addEventListener('click', resetToOverview);

const NAV_KEYS = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) setPlaying(!state.playing);
    return;
  }
  if (event.key === 'Escape') {
    if (state.helpOpen) setHelp(false);
    else resetToOverview();
    return;
  }
  if (event.key === 'h' || event.key === 'H') {
    setHelp(!state.helpOpen);
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    resetToOverview();
    return;
  }
  if (event.key >= '1' && event.key <= '9') {
    selectBody(NAV_KEYS[Number(event.key) - 1]);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateSheetHeight();
});

/* ----------------------------------------------------------- animate --- */

function updateBodies() {
  const t = state.simTime;
  for (const record of planetRecords) {
    const { initialAngle, inclination, orbitRadius, period, spin, retrograde } = record.data;
    const angle = initialAngle * DEG + TWO_PI * (t / period);
    const inc = inclination * DEG;
    const x = Math.cos(angle) * orbitRadius;
    const z = -Math.sin(angle) * orbitRadius;
    record.pivot.position.set(x, -z * Math.sin(inc), z * Math.cos(inc));
    record.mesh.rotation.y = (retrograde ? -1 : 1) * TWO_PI * (t / spin);
  }

  sunRecord.mesh.rotation.y = TWO_PI * (t / sunRecord.data.spin);

  const moonAngle = MOON.initialAngle * DEG + TWO_PI * (t / MOON.period);
  moonGroup.position.copy(earthRecord.pivot.position);
  moonMesh.position.set(
    Math.cos(moonAngle) * MOON.orbitRadius,
    0,
    -Math.sin(moonAngle) * MOON.orbitRadius
  );
  moonMesh.rotation.y = moonAngle;

  starGroup.rotation.y = state.reducedMotion ? 0 : 0.002 * t;
}

function endLoading() {
  loadingEl.classList.add('is-hidden');
  window.setTimeout(() => { loadingEl.hidden = true; }, 300);
}

const clock = new THREE.Clock();

function tick() {
  const delta = clock.getDelta();
  if (state.playing) state.simTime += delta * state.speed;
  updateBodies();
  updateFlight(delta);
  updateFollow();
  controls.update();
  renderer.render(scene, camera);
  if (!state.firstFrame) {
    state.firstFrame = true;
    endLoading();
  }
  window.requestAnimationFrame(tick);
}

window.requestAnimationFrame(tick);
