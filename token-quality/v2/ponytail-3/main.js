import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/* Bodies: exact spec table (radius, orbit, inclination, initialAngle, period, spin, seed) + info rows. */
const BODIES = [
  {
    name: 'Sun',
    radius: 9,
    seed: 101,
    spin: 60,
    tilt: 0,
    info: ['Star', '1,392,700 km', '—', '—', '25.4 days', '—', "Contains 99.86% of the Solar System's mass."],
  },
  {
    name: 'Mercury',
    radius: 0.8,
    orbit: 18,
    inc: 5.5,
    angle: 20,
    period: 9,
    spin: 40,
    tilt: 0,
    seed: 102,
    info: [
      'Terrestrial',
      '4,879 km',
      '0.39 AU',
      '88 days',
      '58.6 days',
      '0',
      'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.',
    ],
  },
  {
    name: 'Venus',
    radius: 1.5,
    orbit: 24,
    inc: 3,
    angle: 65,
    period: 14,
    spin: 55,
    retro: true,
    tilt: 177.4,
    seed: 103,
    info: [
      'Terrestrial',
      '12,104 km',
      '0.72 AU',
      '224.7 days',
      '243 days (retrograde)',
      '0',
      'The runaway greenhouse effect makes it the hottest planet, at 465 °C.',
    ],
  },
  {
    name: 'Earth',
    radius: 1.6,
    orbit: 31,
    inc: 1.5,
    angle: 110,
    period: 18,
    spin: 12,
    tilt: 23.4,
    seed: 104,
    info: ['Terrestrial', '12,756 km', '1.00 AU', '365.25 days', '23.9 hours', '1', 'The only world known to host life.'],
  },
  {
    name: 'Mars',
    radius: 1.1,
    orbit: 38,
    inc: 2.5,
    angle: 155,
    period: 24,
    spin: 12.5,
    tilt: 25.2,
    seed: 105,
    info: [
      'Terrestrial',
      '6,792 km',
      '1.52 AU',
      '687 days',
      '24.6 hours',
      '2',
      'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.',
    ],
  },
  {
    name: 'Jupiter',
    radius: 4.2,
    orbit: 55,
    inc: 2,
    angle: 205,
    period: 42,
    spin: 6,
    tilt: 3.1,
    seed: 106,
    info: ['Gas giant', '142,984 km', '5.20 AU', '11.86 years', '9.9 hours', '95', 'The Great Red Spot is a storm wider than Earth.'],
  },
  {
    name: 'Saturn',
    radius: 3.6,
    orbit: 72,
    inc: 2.5,
    angle: 255,
    period: 60,
    spin: 7,
    tilt: 26.7,
    seed: 107,
    info: [
      'Gas giant',
      '120,536 km',
      '9.58 AU',
      '29.4 years',
      '10.7 hours',
      '274',
      'Its rings span about 280,000 km but average only tens of metres thick.',
    ],
  },
  {
    name: 'Uranus',
    radius: 2.4,
    orbit: 90,
    inc: 1.5,
    angle: 300,
    period: 84,
    spin: 8,
    retro: true,
    tilt: 97.8,
    seed: 108,
    info: [
      'Ice giant',
      '51,118 km',
      '19.2 AU',
      '84 years',
      '17.2 hours (retrograde)',
      '28',
      'It rotates on its side, probably after an ancient collision.',
    ],
  },
  {
    name: 'Neptune',
    radius: 2.3,
    orbit: 108,
    inc: 2,
    angle: 340,
    period: 105,
    spin: 8,
    tilt: 28.3,
    seed: 109,
    info: [
      'Ice giant',
      '49,528 km',
      '30.05 AU',
      '164.8 years',
      '16.1 hours',
      '16',
      'The windiest planet — gusts reach about 2,000 km/h.',
    ],
  },
  {
    name: 'Moon',
    radius: 0.28 * 1.6,
    orbit: 2 * 1.6,
    inc: 0,
    angle: 90,
    period: 10,
    spin: 10,
    tilt: 0,
    seed: 110,
    moon: true,
  },
];

const NAV = BODIES.filter((b) => !b.moon);
const FIELDS = ['TYPE', 'DIAMETER', 'DISTANCE FROM SUN', 'ORBITAL PERIOD', 'DAY LENGTH', 'MOONS'];

/* ---------- seeded integer-hash value noise (xorshift32) ---------- */

function rng(seed) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function valueNoise(seed) {
  const rand = rng(seed);
  const N = 128;
  const grid = new Float32Array(N * N);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % N) + N) % N;
    const y0 = ((yi % N) + N) % N;
    const x1 = (x0 + 1) % N;
    const y1 = (y0 + 1) % N;
    const a = grid[y0 * N + x0];
    const b = grid[y0 * N + x1];
    const c = grid[y1 * N + x0];
    const d = grid[y1 * N + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

const fbm = (n, x, y) =>
  0.5 * n(x, y) + 0.25 * n(x * 2, y * 2) + 0.125 * n(x * 4, y * 4) + 0.0625 * n(x * 8, y * 8);

/* ---------- canvas helpers ---------- */

const col = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const put = (d, i, c, a = 255) => {
  d[i] = c[0];
  d[i + 1] = c[1];
  d[i + 2] = c[2];
  d[i + 3] = a;
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function radialCanvas(size, stops) {
  const c = canvas2d(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* ---------- body surface textures (512 x 256, 4-octave fBm) ---------- */

const W = 512;
const H = 256;

function craters(ctx, rand, count, dark, light) {
  ctx.lineWidth = 1;
  for (let k = 0; k < count; k++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 2 + rand() * 8;
    for (const dx of [-W, 0, W]) {
      ctx.beginPath();
      ctx.arc(x + dx, y, r, 0, TAU);
      ctx.fillStyle = `rgba(${dark.join(',')},0.45)`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${light.join(',')},0.5)`;
      ctx.stroke();
    }
  }
}

function bodyCanvas(b) {
  const rand = rng(b.seed);
  const n1 = valueNoise(b.seed);
  const n2 = valueNoise(b.seed + 1013);
  let pixel;
  let overlay = null;

  switch (b.name) {
    case 'Sun': {
      const base = col('#ffcf6b');
      const hot = col('#fff3c4');
      const cool = col('#e8a840');
      pixel = (x, y, d, i) => {
        const v = fbm(n1, x / 6, y / 6);
        put(d, i, mix(mix(cool, base, smooth(0.3, 0.55, v)), hot, smooth(0.55, 0.8, v)));
      };
      break;
    }
    case 'Mercury': {
      const dark = col('#5c554f');
      const light = col('#a89e94');
      pixel = (x, y, d, i) => put(d, i, mix(dark, light, fbm(n1, x / 20, y / 20)));
      overlay = (ctx) => craters(ctx, rand, 60, dark, light);
      break;
    }
    case 'Venus': {
      const base = col('#e8c07a');
      const mid = col('#d3a558');
      const light = col('#f6e3b8');
      pixel = (x, y, d, i) => {
        const v = fbm(n1, x / 8, y);
        const swirl = fbm(n2, x / 8, y + v * 30);
        put(d, i, mix(mix(base, mid, swirl), light, smooth(0.6, 0.85, swirl) * 0.7));
      };
      break;
    }
    case 'Earth': {
      const ocean = col('#17335f');
      const land = col('#3d6e3a');
      const high = col('#6b8f4e');
      const desert = col('#c2a76b');
      const ice = col('#eef2f5');
      const white = [255, 255, 255];
      pixel = (x, y, d, i) => {
        const lat = Math.abs(90 - (y / H) * 180);
        const v = fbm(n1, x / 30, y / 30);
        let c;
        if (lat > 72) c = ice;
        else if (v > 0.55) {
          c = mix(land, high, smooth(0.6, 0.75, v));
          if (v < 0.6 && lat < 40) c = mix(c, desert, smooth(0.56, 0.6, v));
        } else c = mix(ocean, land, smooth(0.52, 0.55, v) * 0.4);
        if (fbm(n2, x / 25, y / 25) > 0.6) c = mix(c, white, 0.85);
        put(d, i, c);
      };
      break;
    }
    case 'Mars': {
      const dark = col('#8a4527');
      const light = col('#d99a6c');
      const caps = col('#f2ece6');
      pixel = (x, y, d, i) => {
        const lat = Math.abs(90 - (y / H) * 180);
        put(d, i, lat > 80 ? caps : mix(dark, light, fbm(n1, x / 22, y / 22)));
      };
      break;
    }
    case 'Jupiter': {
      const bands = ['#e8d5b8', '#c8a271', '#a97c50', '#f2e4cd'].map(col);
      const spot = col('#b5523a');
      pixel = (x, y, d, i) => {
        const v = (y / H) * 5;
        const n = fbm(n1, x / 10, y / 10);
        const f = (0.5 + 0.5 * Math.sin(v * TAU + n * 3)) * (bands.length - 1);
        const k = Math.min(bands.length - 2, Math.floor(f));
        put(d, i, mix(bands[k], bands[k + 1], f - k));
      };
      overlay = (ctx) => {
        const cx = (W * 45) / 360;
        const cy = (H * 112) / 180;
        ctx.fillStyle = `rgba(${spot.join(',')},0.45)`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 17, 10, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = `rgb(${spot.join(',')})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 14, 7, 0, 0, TAU);
        ctx.fill();
      };
      break;
    }
    case 'Saturn': {
      const bands = ['#e6d2a8', '#cdb27c', '#b89a5f'].map(col);
      pixel = (x, y, d, i) => {
        const n = fbm(n1, x / 8, y / 8);
        const t = 0.5 + 0.5 * Math.sin((y / H) * 4 * TAU + n * 2);
        put(d, i, mix(mix(bands[0], bands[2], t), bands[1], 0.5));
      };
      break;
    }
    case 'Uranus': {
      const base = col('#a8dfe0');
      const band = col('#c3eceb');
      pixel = (x, y, d, i) => {
        const n = fbm(n1, x / 20, y / 20);
        const t = 0.5 + 0.5 * Math.sin((y / H) * 3 * TAU + n);
        put(d, i, mix(base, band, 0.15 + 0.2 * t));
      };
      break;
    }
    case 'Neptune': {
      const base = col('#3f6fd8');
      const dark = col('#2a4fa8');
      const light = col('#7fa3ee');
      pixel = (x, y, d, i) => {
        const n = fbm(n1, x / 20, y / 20);
        const t = 0.5 + 0.5 * Math.sin((y / H) * 4 * TAU + n * 1.5);
        put(d, i, mix(mix(base, light, 0.3 * t), dark, 0.15 * n));
      };
      overlay = (ctx) => {
        ctx.fillStyle = `rgba(${dark.join(',')},0.85)`;
        ctx.beginPath();
        ctx.ellipse((W * 120) / 360, (H * 120) / 180, 5, 2.5, 0, 0, TAU);
        ctx.fill();
      };
      break;
    }
    case 'Moon': {
      const dark = col('#8f8b86');
      const light = col('#d8d5d0');
      pixel = (x, y, d, i) => put(d, i, mix(dark, light, fbm(n1, x / 18, y / 18)));
      overlay = (ctx) => craters(ctx, rand, 25, dark, light);
      break;
    }
  }

  const c = canvas2d(W, H);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) pixel(x, y, img.data, (y * W + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  if (overlay) overlay(ctx);
  return c;
}

/* ---------- Saturn rings (1024 x 64, u = inner -> outer radius) ---------- */

function ringCanvas() {
  const rw = 1024;
  const rh = 64;
  const n = valueNoise(107);
  const base = col('#d8cdb4');
  const white = [255, 255, 255];
  const gaps = [
    [0.35, 0.25],
    [0.55, 0.05],
    [0.78, 0.3],
  ];
  const c = canvas2d(rw, rh);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(rw, rh);
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const u = x / rw;
      const v = fbm(n, x / 30, y / 6);
      let a = 0.9 * (0.7 + 0.3 * v);
      for (const [at, ga] of gaps) a *= 1 - Math.exp(-((u - at) ** 2) / 0.0003) * (1 - ga / 0.9);
      const edge = Math.min(1, u / 0.1, (1 - u) / 0.1);
      a = a * edge + 0.2 * (1 - edge);
      put(img.data, (y * rw + x) * 4, mix(base, white, v * 0.3), Math.round(clamp01(a) * 255));
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const dotCanvas = () =>
  radialCanvas(64, [
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,255,255,0.5)'],
    [1, 'rgba(255,255,255,0)'],
  ]);

const glowCanvas = () =>
  radialCanvas(128, [
    [0, 'rgba(255,255,255,0.9)'],
    [0.4, 'rgba(255,255,255,0.25)'],
    [1, 'rgba(255,255,255,0)'],
  ]);

/* ---------- renderer, scene, camera, lights ---------- */

const canvasEl = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.5, 3000);
camera.position.set(0, 75, 280);

const controls = new OrbitControls(camera, canvasEl);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 420;
controls.enablePan = false;

scene.add(new THREE.PointLight(0xfff2dc, 2, 0, 0));
scene.add(new THREE.AmbientLight(0x223344, 0.35));

const glowMap = new THREE.CanvasTexture(glowCanvas());
glowMap.colorSpace = THREE.SRGBColorSpace;
for (const [size, opacity] of [
  [30, 0.35],
  [21, 0.5],
]) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap,
      color: 0xffcf8a,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.scale.set(size, size, 1);
  scene.add(sprite);
}

/* ---------- bodies ---------- */

const orbitMat = new THREE.LineBasicMaterial({ color: 0x33455c, transparent: true, opacity: 0.6 });
const orbitLines = [];
const pickables = [];
const byName = new Map();

for (const b of BODIES) {
  const holder = new THREE.Group();

  if (b.moon) {
    byName.get('Earth').holder.add(holder);
  } else if (!b.orbit) {
    scene.add(holder);
  } else {
    const plane = new THREE.Group();
    plane.rotation.x = b.inc * DEG;
    plane.add(holder);
    scene.add(plane);
    const pts = [];
    for (let k = 0; k < 128; k++) {
      const a = (k / 128) * TAU;
      pts.push(new THREE.Vector3(b.orbit * Math.cos(a), 0, -b.orbit * Math.sin(a)));
    }
    const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), orbitMat);
    plane.add(line);
    orbitLines.push(line);
  }

  const tilt = new THREE.Group();
  tilt.rotation.z = b.tilt * DEG;
  holder.add(tilt);

  const material = new THREE.MeshStandardMaterial({ map: texture(bodyCanvas(b)), roughness: 0.95, metalness: 0 });
  if (b.name === 'Sun') {
    material.emissive = new THREE.Color(0xffb84d);
    material.emissiveMap = material.map;
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(b.radius, 48, 32), material);
  mesh.userData = { body: b, baseEmissive: material.emissive.clone() };
  tilt.add(mesh);

  if (b.name === 'Saturn') {
    const inner = 1.35 * b.radius;
    const outer = 2.3 * b.radius;
    const geo = new THREE.RingGeometry(inner, outer, 128, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k);
      uv.setXY(k, (v.length() - inner) / (outer - inner), 0.5);
    }
    const rings = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: texture(ringCanvas()),
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.95,
        metalness: 0,
        depthWrite: false,
      }),
    );
    rings.rotation.x = -Math.PI / 2;
    tilt.add(rings);
  }

  b.holder = holder;
  b.mesh = mesh;
  if (!b.moon) {
    pickables.push(mesh);
    byName.set(b.name, b);
  }
}

/* ---------- star field ---------- */

const starMap = new THREE.CanvasTexture(dotCanvas());
starMap.colorSpace = THREE.SRGBColorSpace;

const starMat = new THREE.ShaderMaterial({
  uniforms: { uMap: { value: starMap }, uScale: { value: 1 } },
  vertexShader: `
    attribute float aSize;
    attribute vec3 aColor;
    uniform float uScale;
    varying vec3 vColor;
    void main() {
      vColor = aColor;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * (uScale / -mv.z);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    varying vec3 vColor;
    void main() {
      vec4 t = texture2D(uMap, gl_PointCoord);
      gl_FragColor = vec4(vColor * t.rgb, t.a);
    }
  `,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

const stars = (() => {
  const rand = rng(7);
  const N = 5000;
  const positions = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const sizes = new Float32Array(N);
  const palette = [col('#ffffff'), col('#cfe3ff'), col('#ffd9a0')];
  for (let i = 0; i < N; i++) {
    const r = 300 + 600 * rand();
    const theta = rand() * TAU;
    const phi = Math.acos(2 * rand() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const pick = rand();
    const c = palette[pick < 0.7 ? 0 : pick < 0.9 ? 1 : 2];
    colors[i * 3] = c[0] / 255;
    colors[i * 3 + 1] = c[1] / 255;
    colors[i * 3 + 2] = c[2] / 255;
    const bucket = rand();
    sizes[i] = bucket < 0.6 ? 0.6 + 0.3 * rand() : bucket < 0.9 ? 1 + 0.4 * rand() : 1.6 + 0.6 * rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  return new THREE.Points(geo, starMat);
})();
scene.add(stars);

const bufSize = new THREE.Vector2();
function sizeStars() {
  renderer.getDrawingBufferSize(bufSize);
  starMat.uniforms.uScale.value = bufSize.y / 2;
}
sizeStars();

/* ---------- simulation ---------- */

const clock = new THREE.Clock();
const motionMQ = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionMQ.matches;
motionMQ.addEventListener('change', (e) => {
  reduced = e.matches;
});

let simTime = 0;
let started = false;
let paused = false;
let simSpeed = 1;

const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
const followPrev = new THREE.Vector3();

let flight = null;
let focus = null;
let hovered = null;

function bodyWorld(b, out) {
  return b.holder.getWorldPosition(out);
}

function updateBodies(t) {
  for (const b of BODIES) {
    if (b.orbit) {
      const a = b.angle * DEG + TAU * (t / b.period);
      b.holder.position.set(b.orbit * Math.cos(a), 0, -b.orbit * Math.sin(a));
      if (b.moon) b.mesh.rotation.y = a;
    }
    if (!b.moon) b.mesh.rotation.y = (b.retro ? -1 : 1) * TAU * (t / b.spin);
  }
}

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

function startFlight(body, offset, pos, target) {
  flight = {
    t0: performance.now() / 1000,
    dur: reduced ? 0.2 : 1,
    from: camera.position.clone(),
    fromTarget: controls.target.clone(),
    body,
    offset,
    pos,
    target,
  };
  controls.enabled = false;
}

function stepFlight(now) {
  const k = Math.min(1, (now - flight.t0) / flight.dur);
  const e = ease(k);
  if (flight.body) {
    bodyWorld(flight.body, _t);
    _p.copy(_t).add(flight.offset);
  } else {
    _t.copy(flight.target);
    _p.copy(flight.pos);
  }
  camera.position.lerpVectors(flight.from, _p, e);
  controls.target.lerpVectors(flight.fromTarget, _t, e);
  camera.lookAt(controls.target);
  if (k === 1) {
    focus = flight.body;
    if (focus) bodyWorld(focus, followPrev);
    controls.enabled = true;
    flight = null;
  }
}

function focusBody(b) {
  bodyWorld(b, _t);
  // shortcut: OrbitControls minDistance (8) overrides the spec's 6 for Mercury and Mars, so arrival does not snap.
  const dist = b.name === 'Sun' ? 30 : Math.max(6 * b.radius, 6, controls.minDistance);
  startFlight(b, camera.position.clone().sub(_t).normalize().multiplyScalar(dist), null, null);
}

function overview() {
  focus = null;
  setActive(null);
  closePanel();
  startFlight(null, null, new THREE.Vector3(0, 75, 280), new THREE.Vector3(0, 0, 0));
}

/* ---------- hover and click ---------- */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function pickBody(event) {
  const rect = canvasEl.getBoundingClientRect();
  pointer.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.body : null;
}

function setHover(b) {
  if (hovered === b) return;
  if (hovered) {
    hovered.mesh.scale.setScalar(1);
    hovered.mesh.material.emissive.copy(hovered.mesh.userData.baseEmissive);
  }
  hovered = b;
  if (b) {
    b.mesh.scale.setScalar(1.06);
    b.mesh.material.emissive.set(0x1e3a44);
  }
  canvasEl.style.cursor = b ? 'pointer' : '';
  labelEl.hidden = !b;
  if (b) labelEl.textContent = b.name;
}

/* ---------- HUD ---------- */

const labelEl = document.getElementById('label');
const loadingEl = document.getElementById('loading');
const helpEl = document.getElementById('help');
const infoEl = document.getElementById('info');
const infoName = document.getElementById('info-name');
const infoFields = document.getElementById('info-fields');
const infoFact = document.getElementById('info-fact');
const playBtn = document.getElementById('play');
const speedInput = document.getElementById('speed');
const speedValue = document.getElementById('speed-value');
const orbitInput = document.getElementById('orbits');
const navButtons = [...document.querySelectorAll('#nav button')];

function setActive(b) {
  navButtons.forEach((btn, k) => {
    const on = !!b && NAV[k] === b;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function openPanel(b) {
  infoName.textContent = b.name;
  infoFields.innerHTML = FIELDS.map((f, k) => `<dt>${f}</dt><dd>${b.info[k]}</dd>`).join('');
  infoFact.textContent = b.info[6];
  infoEl.hidden = false;
}

function closePanel() {
  infoEl.hidden = true;
}

function selectBody(b) {
  focusBody(b);
  openPanel(b);
  setActive(b);
}

function setPaused(p) {
  paused = p;
  playBtn.textContent = p ? 'Play' : 'Pause';
}

navButtons.forEach((btn, k) => btn.addEventListener('click', () => selectBody(NAV[k])));
document.getElementById('info-close').addEventListener('click', closePanel);
document.getElementById('info-back').addEventListener('click', overview);
playBtn.addEventListener('click', () => setPaused(!paused));

speedInput.addEventListener('input', () => {
  simSpeed = parseFloat(speedInput.value);
  speedValue.textContent = simSpeed.toFixed(1) + '×';
});

orbitInput.addEventListener('change', () => {
  for (const line of orbitLines) line.visible = orbitInput.checked;
});

canvasEl.addEventListener('pointermove', (e) => {
  setHover(pickBody(e));
  if (hovered) labelEl.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;
});
canvasEl.addEventListener('pointerleave', () => setHover(null));

let down = null;
canvasEl.addEventListener('pointerdown', (e) => {
  down = [e.clientX, e.clientY];
});
canvasEl.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
  down = null;
  if (moved >= 5) return;
  const b = pickBody(e);
  if (b) selectBody(b);
  else overview();
});

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  switch (e.key) {
    case ' ':
      e.preventDefault();
      setPaused(!paused);
      break;
    case 'Escape':
      if (helpEl.hidden) overview();
      else helpEl.hidden = true;
      break;
    case 'r':
    case 'R':
      overview();
      break;
    case 'h':
    case 'H':
      helpEl.hidden = !helpEl.hidden;
      break;
    default:
      if (e.key >= '1' && e.key <= '9') selectBody(NAV[Number(e.key) - 1]);
  }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  sizeStars();
});

/* ---------- frame loop ---------- */

renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  const now = performance.now() / 1000;

  if (started) simTime += dt * (paused ? 0 : simSpeed);
  updateBodies(simTime);
  stars.rotation.y = reduced ? 0 : 0.002 * simTime;
  scene.updateMatrixWorld();

  if (flight) {
    stepFlight(now);
  } else if (focus) {
    bodyWorld(focus, _p);
    _t.copy(_p).sub(followPrev);
    camera.position.add(_t);
    controls.target.add(_t);
    followPrev.copy(_p);
    controls.update();
  } else {
    controls.update();
  }

  renderer.render(scene, camera);

  if (!started) {
    started = true;
    setTimeout(() => loadingEl.classList.add('fade'), 300);
  }
});
