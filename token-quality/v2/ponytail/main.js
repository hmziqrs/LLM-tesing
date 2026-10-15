import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const EARTH_R = 1.6;

/* ---------------------------------------------------------------- data */

const BODIES = [
  { name: 'Sun', radius: 9, seed: 101, spin: 60, tilt: 0 },
  { name: 'Mercury', radius: 0.8, seed: 102, orbit: 18, inc: 5.5, angle: 20, period: 9, spin: 40, tilt: 0 },
  { name: 'Venus', radius: 1.5, seed: 103, orbit: 24, inc: 3.0, angle: 65, period: 14, spin: 55, tilt: 177.4, retro: true },
  { name: 'Earth', radius: EARTH_R, seed: 104, orbit: 31, inc: 1.5, angle: 110, period: 18, spin: 12, tilt: 23.4 },
  { name: 'Mars', radius: 1.1, seed: 105, orbit: 38, inc: 2.5, angle: 155, period: 24, spin: 12.5, tilt: 25.2 },
  { name: 'Jupiter', radius: 4.2, seed: 106, orbit: 55, inc: 2.0, angle: 205, period: 42, spin: 6, tilt: 3.1 },
  { name: 'Saturn', radius: 3.6, seed: 107, orbit: 72, inc: 2.5, angle: 255, period: 60, spin: 7, tilt: 26.7, rings: true },
  { name: 'Uranus', radius: 2.4, seed: 108, orbit: 90, inc: 1.5, angle: 300, period: 84, spin: 8, tilt: 97.8, retro: true },
  { name: 'Neptune', radius: 2.3, seed: 109, orbit: 108, inc: 2.0, angle: 340, period: 105, spin: 8, tilt: 28.3 },
];

const MOON = { name: 'Moon', radius: 0.28 * EARTH_R, seed: 110, orbit: 2 * EARTH_R, angle: 90, period: 10 };

const INFO = {
  Sun: { type: 'Star', diameter: '1,392,700 km', distance: '—', period: '—', day: '25.4 days', moons: '—', fact: "Contains 99.86% of the Solar System's mass." },
  Mercury: { type: 'Terrestrial', diameter: '4,879 km', distance: '0.39 AU', period: '88 days', day: '58.6 days', moons: '0', fact: 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.' },
  Venus: { type: 'Terrestrial', diameter: '12,104 km', distance: '0.72 AU', period: '224.7 days', day: '243 days (retrograde)', moons: '0', fact: 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.' },
  Earth: { type: 'Terrestrial', diameter: '12,756 km', distance: '1.00 AU', period: '365.25 days', day: '23.9 hours', moons: '1', fact: 'The only world known to host life.' },
  Mars: { type: 'Terrestrial', diameter: '6,792 km', distance: '1.52 AU', period: '687 days', day: '24.6 hours', moons: '2', fact: 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.' },
  Jupiter: { type: 'Gas giant', diameter: '142,984 km', distance: '5.20 AU', period: '11.86 years', day: '9.9 hours', moons: '95', fact: 'The Great Red Spot is a storm wider than Earth.' },
  Saturn: { type: 'Gas giant', diameter: '120,536 km', distance: '9.58 AU', period: '29.4 years', day: '10.7 hours', moons: '274', fact: 'Its rings span about 280,000 km but average only tens of metres thick.' },
  Uranus: { type: 'Ice giant', diameter: '51,118 km', distance: '19.2 AU', period: '84 years', day: '17.2 hours (retrograde)', moons: '28', fact: 'It rotates on its side, probably after an ancient collision.' },
  Neptune: { type: 'Ice giant', diameter: '49,528 km', distance: '30.05 AU', period: '164.8 years', day: '16.1 hours', moons: '16', fact: 'The windiest planet — gusts reach about 2,000 km/h.' },
};

/* ------------------------------------------------------- noise + canvas */

function rng(seed) {
  let s = seed | 0 || 1;
  return () => {
    s ^= s << 13; s |= 0;
    s ^= s >>> 17;
    s ^= s << 5; s |= 0;
    return (s >>> 0) / 4294967296;
  };
}

// xorshift32-style integer hash of a lattice point
function hash(x, y, seed) {
  let h = (seed ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1)) | 0;
  h ^= h << 13; h |= 0;
  h ^= h >>> 17;
  h ^= h << 5; h |= 0;
  return (h >>> 0) / 4294967296;
}

const smooth = t => t * t * (3 - 2 * t);

function vnoise(seed, x, y, period) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = smooth(x - xi), fy = smooth(y - yi);
  const x0 = ((xi % period) + period) % period, x1 = (x0 + 1) % period;
  const a = hash(x0, yi, seed), b = hash(x1, yi, seed);
  const c = hash(x0, yi + 1, seed), d = hash(x1, yi + 1, seed);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

const OCTAVE_WEIGHTS = [0.5, 0.25, 0.125, 0.0625];

// 4 octaves, lacunarity 2, wrapping in x over `period` lattice cells
function fbm(seed, x, y, period) {
  let sum = 0, f = 1;
  for (let o = 0; o < 4; o++) {
    sum += OCTAVE_WEIGHTS[o] * vnoise(seed + o * 7919, x * f, y * f, period * f);
    f *= 2;
  }
  return sum / 0.9375;
}

const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : t);

function palette(pal, t) {
  const s = clamp01(t) * (pal.length - 1);
  const i = Math.min(Math.floor(s), pal.length - 2);
  return mixc(pal[i], pal[i + 1], s - i);
}

function paint(w, h, fn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = fn((x + 0.5) / w, (y + 0.5) / h, x, y);
      const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, ctx };
}

function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function blob(ctx, x, y, rx, ry, css, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function craters(ctx, seed, count, rmin, rmax, darkCss, lightCss) {
  const rand = rng(seed * 7 + 3);
  for (let i = 0; i < count; i++) {
    const cx = rand() * 512, cy = rand() * 256, r = rmin + rand() * (rmax - rmin);
    for (const dx of [-512, 0, 512]) {
      blob(ctx, cx + dx, cy, r, r, darkCss, 0.45);
      blob(ctx, cx + dx - r * 0.25, cy - r * 0.25, r * 0.55, r * 0.55, lightCss, 0.3);
    }
  }
}

/* ------------------------------------------------------------ textures */

function sunTexture(seed) {
  const base = rgb(0xffcf6b), hot = rgb(0xfff3c4), cool = rgb(0xe8a840);
  return tex(paint(512, 256, (u, v) => {
    const n = fbm(seed, u * 24, v * 24, 24);
    const t = clamp01((n - 0.34) * 2.2);
    const c = t < 0.5 ? mixc(cool, base, t * 2) : mixc(base, hot, (t - 0.5) * 2);
    return shade(c, 1 + (fbm(seed + 5, u * 60, v * 60, 60) - 0.5) * 0.16);
  }).canvas);
}

function mercuryTexture(seed) {
  const base = rgb(0x8a8078), dark = rgb(0x5c554f), light = rgb(0xa89e94);
  const { canvas, ctx } = paint(512, 256, (u, v) => {
    const n = fbm(seed, u * 6, v * 6, 6);
    const t = clamp01(n * 1.3 - 0.15);
    const c = t < 0.5 ? mixc(dark, base, t * 2) : mixc(base, light, (t - 0.5) * 2);
    return shade(c, 1 + (fbm(seed + 9, u * 40, v * 40, 40) - 0.5) * 0.2);
  });
  craters(ctx, seed, 60, 2, 10, '#5c554f', '#a89e94');
  return tex(canvas);
}

function venusTexture(seed) {
  const base = rgb(0xe8c07a), mid = rgb(0xd3a558), light = rgb(0xf6e3b8);
  return tex(paint(512, 256, (u, v) => {
    const n = fbm(seed, u, v * 8, 1);                       // stretched 8x in u
    const swirl = 0.5 + 0.5 * Math.sin((v * 5 + n * 2.4) * TAU);
    const t = n * 0.55 + swirl * 0.45;
    return t < 0.5 ? mixc(base, mid, t * 2) : mixc(mid, light, (t - 0.5) * 2);
  }).canvas);
}

function earthTexture(seed) {
  const ocean = rgb(0x17335f), land = rgb(0x3d6e3a), high = rgb(0x6b8f4e), desert = rgb(0xc2a76b), ice = rgb(0xeef2f5);
  return tex(paint(512, 256, (u, v) => {
    const lat = (0.5 - v) * 180;
    const n = fbm(seed, u * 5, v * 5, 5);
    let c;
    if (n > 0.55) {
      const h = fbm(seed + 17, u * 9, v * 9, 9);
      c = h > 0.62 ? high : (Math.abs(lat) < 35 && h < 0.46 ? desert : land);
    } else {
      c = mixc(shade(ocean, 0.7), ocean, clamp01(n / 0.55));
    }
    if (Math.abs(lat) > 72) c = ice;
    if (fbm(seed + 29, u * 7, v * 7, 7) > 0.6) c = mixc(c, [255, 255, 255], 0.85);
    return c;
  }).canvas);
}

function marsTexture(seed) {
  const base = rgb(0xb4633a), dark = rgb(0x8a4527), light = rgb(0xd99a6c), caps = rgb(0xf2ece6);
  return tex(paint(512, 256, (u, v) => {
    const n = fbm(seed, u * 6, v * 6, 6);
    const t = clamp01(n * 1.2 - 0.1);
    let c = t < 0.5 ? mixc(dark, base, t * 2) : mixc(base, light, (t - 0.5) * 2);
    c = shade(c, 1 + (fbm(seed + 3, u * 32, v * 32, 32) - 0.5) * 0.2);
    if (Math.abs((0.5 - v) * 180) > 80) c = caps;
    return c;
  }).canvas);
}

function jupiterTexture(seed) {
  const B = [rgb(0xa97c50), rgb(0xc8a271), rgb(0xe8d5b8), rgb(0xf2e4cd), rgb(0xe8d5b8), rgb(0xc8a271), rgb(0xa97c50)];
  const { canvas, ctx } = paint(512, 256, (u, v) => {
    const n = fbm(seed, u, v * 10, 1);                      // stretched 10x in u
    const band = 0.5 + 0.5 * Math.sin((v * 5 + (n - 0.5) * 1.1) * TAU);
    const c = palette(B, band);
    return shade(c, 1 + (fbm(seed + 13, u * 3, v * 30, 3) - 0.5) * 0.18);
  });
  const cx = 0.625 * 512, cy = 0.6222 * 256;                // 22S, 45E
  for (const dx of [-512, 0, 512]) {
    blob(ctx, cx + dx, cy, 10, 6.5, '#b5523a', 0.4);
    blob(ctx, cx + dx, cy, 7, 3.5, '#b5523a', 0.85);
  }
  return tex(canvas);
}

function saturnTexture(seed) {
  const base = rgb(0xcdb27c);
  const B = [rgb(0xb89a5f), rgb(0xcdb27c), rgb(0xe6d2a8), rgb(0xcdb27c), rgb(0xb89a5f)];
  return tex(paint(512, 256, (u, v) => {
    const n = fbm(seed, u, v * 8, 1);                       // stretched 8x in u
    const band = 0.5 + 0.5 * Math.sin((v * 4 + (n - 0.5) * 0.8) * TAU);
    const c = mixc(base, palette(B, band), 0.6);
    return shade(c, 1 + (fbm(seed + 11, u * 2, v * 24, 2) - 0.5) * 0.1);
  }).canvas);
}

function uranusTexture(seed) {
  const base = rgb(0xa8dfe0), band = rgb(0xc3eceb);
  return tex(paint(512, 256, (u, v) => {
    const n = fbm(seed, u * 2, v * 6, 2);
    const s = 0.5 + 0.5 * Math.sin((v * 3 + (n - 0.5) * 0.6) * TAU);
    return mixc(base, band, 0.12 + 0.2 * s);
  }).canvas);
}

function neptuneTexture(seed) {
  const base = rgb(0x3f6fd8), light = rgb(0x7fa3ee);
  const { canvas, ctx } = paint(512, 256, (u, v) => {
    const n = fbm(seed, u * 2, v * 6, 2);
    const s = 0.5 + 0.5 * Math.sin((v * 4 + (n - 0.5) * 0.7) * TAU);
    return mixc(base, light, 0.15 + 0.25 * s);
  });
  const cx = 0.7778 * 512, cy = 0.6389 * 256;               // 25S, 100E
  for (const dx of [-512, 0, 512]) blob(ctx, cx + dx, cy, 5, 2.5, '#2a4fa8', 0.7);
  return tex(canvas);
}

function moonTexture(seed) {
  const base = rgb(0xb8b4ae), dark = rgb(0x8f8b86), light = rgb(0xd8d5d0);
  const { canvas, ctx } = paint(512, 256, (u, v) => {
    const n = fbm(seed, u * 6, v * 6, 6);
    const t = clamp01(n * 1.3 - 0.15);
    return t < 0.5 ? mixc(dark, base, t * 2) : mixc(base, light, (t - 0.5) * 2);
  });
  craters(ctx, seed, 25, 2, 8, '#8f8b86', '#d8d5d0');
  return tex(canvas);
}

function ringTexture(seed) {
  const base = rgb(0xd8cdb4);
  const { canvas, ctx } = paint(1024, 64, (u, v) => shade(base, 0.82 + 0.36 * fbm(seed, u * 128, v * 8, 128)));
  const img = ctx.getImageData(0, 0, 1024, 64);
  const d = img.data;
  const gaps = [[0.35, 0.25], [0.55, 0.05], [0.78, 0.30]];
  for (let x = 0; x < 1024; x++) {
    const u = (x + 0.5) / 1024;
    let a = 0.9 * (0.8 + 0.4 * fbm(seed, u * 128, 4, 128));
    for (const [g, ga] of gaps) if (Math.abs(u - g) < 0.012) a = ga;
    if (u < 0.1) a *= 0.2 + (u / 0.1) * 0.8;
    else if (u > 0.9) a *= 0.2 + ((1 - u) / 0.1) * 0.8;
    for (let y = 0; y < 64; y++) d[(y * 1024 + x) * 4 + 3] = Math.round(clamp01(a) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return tex(canvas);
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return tex(c);
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return tex(c);
}

/* --------------------------------------------------------------- scene */

// let the loading overlay paint before the synchronous texture pass
await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

const TEXTURE_PAINTERS = {
  Sun: sunTexture, Mercury: mercuryTexture, Venus: venusTexture, Earth: earthTexture,
  Mars: marsTexture, Jupiter: jupiterTexture, Saturn: saturnTexture, Uranus: uranusTexture,
  Neptune: neptuneTexture,
};
const textures = {};
for (const def of BODIES) textures[def.name] = TEXTURE_PAINTERS[def.name](def.seed);
textures.Moon = moonTexture(MOON.seed);
textures.SaturnRings = ringTexture(107);

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.5, 3000);
camera.position.set(0, 75, 280);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 420;
controls.enablePan = false;
controls.target.set(0, 0, 0);

scene.add(new THREE.PointLight(0xfff2dc, 2.0, 0, 0));
scene.add(new THREE.AmbientLight(0x223344, 0.35));

// Sun glow: exactly two additive sprites
const glowTex = glowTexture();
for (const [size, opacity] of [[30, 0.35], [21, 0.5]]) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffcf8a, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  sprite.scale.set(size, size, 1);
  scene.add(sprite);
}

/* -------------------------------------------------------------- bodies */

function orbitLine(radius) {
  const pts = [];
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * TAU;
    pts.push(new THREE.Vector3(radius * Math.cos(a), 0, -radius * Math.sin(a)));
  }
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x31425c, transparent: true, opacity: 0.6 }),
  );
}

function ringGeometry(planetRadius) {
  const inner = 1.35 * planetRadius, outer = 2.30 * planetRadius;
  const g = new THREE.RingGeometry(inner, outer, 192, 1);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    uv.setXY(i, (r - inner) / (outer - inner), 0.5);
  }
  g.rotateX(-Math.PI / 2);
  return g;
}

const bodies = [];
const pickables = [];
const orbitLines = [];

for (const def of BODIES) {
  const material = new THREE.MeshStandardMaterial({ map: textures[def.name], roughness: 0.95, metalness: 0 });
  if (def.name === 'Sun') {
    material.emissive = new THREE.Color(0xffb84d);
    material.emissiveMap = textures.Sun;
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 48, 32), material);
  const tilt = new THREE.Group();
  tilt.rotation.z = def.tilt * D2R;
  tilt.add(mesh);
  const pivot = new THREE.Group();
  pivot.add(tilt);

  if (def.orbit === undefined) {
    scene.add(pivot);
  } else {
    const plane = new THREE.Group();
    plane.rotation.x = def.inc * D2R;
    const line = orbitLine(def.orbit);
    plane.add(pivot);
    plane.add(line);
    orbitLines.push(line);
    scene.add(plane);
  }

  if (def.rings) {
    tilt.add(new THREE.Mesh(ringGeometry(def.radius), new THREE.MeshStandardMaterial({
      map: textures.SaturnRings, roughness: 0.95, metalness: 0,
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
    })));
  }

  const body = { ...def, mesh, pivot, baseEmissive: new THREE.Color(def.name === 'Sun' ? 0xffb84d : 0x000000) };
  mesh.userData.body = body;
  bodies.push(body);
  pickables.push(mesh);
}

const earth = bodies.find(b => b.name === 'Earth');
const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(MOON.radius, 32, 24),
  new THREE.MeshStandardMaterial({ map: textures.Moon, roughness: 0.95, metalness: 0 }),
);
const moonPivot = new THREE.Group();
moonPivot.add(moonMesh);
earth.pivot.add(moonPivot);
const moonOrbit = orbitLine(MOON.orbit);
earth.pivot.add(moonOrbit);
orbitLines.push(moonOrbit);

/* --------------------------------------------------------- star field */

const starGroup = new THREE.Group();
scene.add(starGroup);

const starTexture = dotTexture();
const starMaterial = new THREE.ShaderMaterial({
  uniforms: { map: { value: starTexture }, uScale: { value: innerHeight * 0.5 } },
  vertexShader: `
    uniform float uScale;
    attribute float size;
    attribute vec3 starColor;
    varying vec3 vColor;
    void main() {
      vColor = starColor;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (uScale / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform sampler2D map;
    varying vec3 vColor;
    void main() {
      gl_FragColor = vec4(vColor, 1.0) * texture2D(map, gl_PointCoord);
    }`,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

{
  const N = 5000;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const siz = new Float32Array(N);
  const hexes = [0xffffff, 0xcfe3ff, 0xffd9a0];
  for (let i = 0; i < N; i++) {
    const r = Math.cbrt(300 ** 3 + Math.random() * (900 ** 3 - 300 ** 3));
    const z = Math.random() * 2 - 1, phi = Math.random() * TAU, s = Math.sqrt(1 - z * z);
    pos[i * 3] = r * s * Math.cos(phi);
    pos[i * 3 + 1] = r * z;
    pos[i * 3 + 2] = r * s * Math.sin(phi);
    const cr = Math.random();
    const hex = hexes[cr < 0.7 ? 0 : cr < 0.9 ? 1 : 2];
    col[i * 3] = ((hex >> 16) & 255) / 255;
    col[i * 3 + 1] = ((hex >> 8) & 255) / 255;
    col[i * 3 + 2] = (hex & 255) / 255;
    const sr = Math.random();
    siz[i] = sr < 0.6 ? 0.6 + Math.random() * 0.3 : sr < 0.9 ? 1.0 + Math.random() * 0.4 : 1.6 + Math.random() * 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('starColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  starGroup.add(new THREE.Points(geo, starMaterial));
}

/* ----------------------------------------------------------------- HUD */

const navButtons = [...document.querySelectorAll('#nav button')];
const speedInput = document.getElementById('speed');
const speedReadout = document.getElementById('speed-readout');
const playPause = document.getElementById('play-pause');
const orbitToggle = document.getElementById('orbit-toggle');
const infoPanel = document.getElementById('info-panel');
const infoName = document.getElementById('info-name');
const infoFields = {
  type: document.getElementById('info-type'),
  diameter: document.getElementById('info-diameter'),
  distance: document.getElementById('info-distance'),
  period: document.getElementById('info-period'),
  day: document.getElementById('info-day'),
  moons: document.getElementById('info-moons'),
};
const infoFact = document.getElementById('info-fact');
const hoverLabel = document.getElementById('hover-label');
const helpOverlay = document.getElementById('help-overlay');
const loading = document.getElementById('loading');

/* ----------------------------------------------------------- interaction */

const OVERVIEW_POS = new THREE.Vector3(0, 75, 280);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = reducedQuery.matches;
reducedQuery.addEventListener('change', e => { reducedMotion = e.matches; });

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

let playing = true;
let speed = 1;
let simTime = 0;
let hovered = null;
let focused = null;
let flight = null;
let followPos = new THREE.Vector3();
let helpOpen = false;

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function pickAt(clientX, clientY) {
  pointer.x = (clientX / innerWidth) * 2 - 1;
  pointer.y = -(clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.body : null;
}

const HOVER_EMISSIVE = new THREE.Color(0x1e3a44);

function setHover(body, on) {
  if (!body) return;
  body.mesh.scale.setScalar(on ? 1.06 : 1);
  body.mesh.material.emissive.copy(on ? HOVER_EMISSIVE : body.baseEmissive);
  canvas.style.cursor = on ? 'pointer' : '';
}

function showInfo(body) {
  const row = INFO[body.name];
  infoName.textContent = body.name;
  for (const key of Object.keys(infoFields)) infoFields[key].textContent = row[key];
  infoFact.textContent = row.fact;
  infoPanel.hidden = false;
  document.body.classList.add('sheet-open');
}

function hideInfo() {
  infoPanel.hidden = true;
  document.body.classList.remove('sheet-open');
}

function markNav(body) {
  navButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(bodies[i] === body)));
}

function startFlight(body, targetPos, endDist) {
  flight = {
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    dir: body ? camera.position.clone().sub(targetPos).normalize() : null,
    body, endDist,
    start: performance.now(),
    duration: reducedMotion ? 200 : 1000,
  };
  focused = body;
}

function select(body) {
  const target = body.pivot.getWorldPosition(new THREE.Vector3());
  startFlight(body, target, body.name === 'Sun' ? 30 : Math.max(6 * body.radius, 6));
  showInfo(body);
  markNav(body);
}

function overview() {
  startFlight(null, OVERVIEW_TARGET, 0);
  hideInfo();
  markNav(null);
}

canvas.addEventListener('pointermove', e => {
  const body = pickAt(e.clientX, e.clientY);
  if (body !== hovered) {
    setHover(hovered, false);
    setHover(body, true);
    hovered = body;
  }
  if (hovered) {
    hoverLabel.textContent = hovered.name;
    hoverLabel.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
    hoverLabel.hidden = false;
  } else {
    hoverLabel.hidden = true;
  }
});

canvas.addEventListener('pointerleave', () => {
  setHover(hovered, false);
  hovered = null;
  hoverLabel.hidden = true;
});

let downX = 0, downY = 0;
canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  downX = e.clientX;
  downY = e.clientY;
});
canvas.addEventListener('pointerup', e => {
  if (e.button !== 0) return;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 5) return;
  const body = pickAt(e.clientX, e.clientY);
  if (body) select(body); else overview();
});

speedInput.addEventListener('input', () => {
  speed = Number(speedInput.value);
  speedReadout.textContent = `${speed.toFixed(1)}×`;
});

playPause.addEventListener('click', () => {
  playing = !playing;
  playPause.textContent = playing ? 'Pause' : 'Play';
});

orbitToggle.addEventListener('change', () => {
  for (const line of orbitLines) line.visible = orbitToggle.checked;
});

navButtons.forEach((btn, i) => btn.addEventListener('click', () => select(bodies[i])));
document.getElementById('info-close').addEventListener('click', hideInfo);
document.getElementById('info-back').addEventListener('click', overview);

function toggleHelp() {
  helpOpen = !helpOpen;
  helpOverlay.hidden = !helpOpen;
}

addEventListener('keydown', e => {
  if (e.key === ' ') {
    e.preventDefault();
    playPause.click();
    return;
  }
  if (e.key >= '1' && e.key <= '9') {
    select(bodies[Number(e.key) - 1]);
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'r') overview();
  else if (k === 'h') toggleHelp();
  else if (e.key === 'Escape') {
    if (helpOpen) toggleHelp();
    else overview();
  }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  starMaterial.uniforms.uScale.value = innerHeight * 0.5;
});

/* ---------------------------------------------------------------- loop */

let firstFrame = true;

function tick() {
  const dt = clock.getDelta();
  if (!firstFrame) simTime += dt * speed * (playing ? 1 : 0);

  for (const b of bodies) {
    if (b.orbit !== undefined) {
      const a = b.angle * D2R + TAU * simTime / b.period;
      b.pivot.position.set(b.orbit * Math.cos(a), 0, -b.orbit * Math.sin(a));
    }
    b.mesh.rotation.y = (TAU * simTime / b.spin) * (b.retro ? -1 : 1);
  }

  const moonAngle = MOON.angle * D2R + TAU * simTime / MOON.period;
  moonPivot.position.set(MOON.orbit * Math.cos(moonAngle), 0, -MOON.orbit * Math.sin(moonAngle));
  moonMesh.rotation.y = moonAngle + Math.PI;                  // tidally locked

  starGroup.rotation.y = reducedMotion ? 0 : simTime * 0.002;

  const now = performance.now();
  if (flight) {
    const target = flight.body ? flight.body.pivot.getWorldPosition(v1) : v2.copy(OVERVIEW_TARGET);
    const endPos = flight.body ? v3.copy(target).addScaledVector(flight.dir, flight.endDist) : OVERVIEW_POS;
    const e = easeInOut(Math.min(1, (now - flight.start) / flight.duration));
    camera.position.lerpVectors(flight.fromPos, endPos, e);
    controls.target.lerpVectors(flight.fromTarget, target, e);
    if (e >= 1) {
      followPos.copy(target);
      flight = null;
    }
  } else if (focused) {
    const target = focused.pivot.getWorldPosition(v1);
    v2.copy(target).sub(followPos);
    camera.position.add(v2);
    controls.target.add(v2);
    followPos.copy(target);
  }

  controls.enableDamping = !flight;   // consume any drag inertia during a flight so it lands exactly
  controls.update();
  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    setTimeout(() => {
      loading.classList.add('fade');
      setTimeout(() => { loading.hidden = true; }, 350);
    }, 300);
  }
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(tick);
