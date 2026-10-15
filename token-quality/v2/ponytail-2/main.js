import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const $ = (id) => document.getElementById(id);

/* ---------- seeded integer-hash value noise ---------- */

function hash(x, y, seed) {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(seed, 0x9e3779b1);
  h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
  return (h >>> 0) / 4294967296;
}

function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y, seed) {
  let v = 0, w = 0.5;
  for (let o = 0; o < 4; o++) { v += w * noise(x, y, seed + o * 131); w *= 0.5; x *= 2; y *= 2; }
  return v;
}

function rand(seed) {
  let s = (seed | 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function ramp(cols, t) {
  const f = Math.min(0.9999, Math.max(0, t)) * (cols.length - 1);
  const i = Math.floor(f);
  return mix(cols[i], cols[i + 1], f - i);
}

function canvasTex(w, h, fn) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      const c = fn(x, y);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

function craters(ctx, random, count, rMin, rMax) {
  for (let i = 0; i < count; i++) {
    const x = random() * 512, y = random() * 256, r = rMin + random() * (rMax - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.32)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.1)');
    g.addColorStop(0.9, 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}

/* ---------- per-body texture recipes (512x256, rings 1024x64) ---------- */

function paintMercury(seed) {
  const base = rgb(0x8a8078), dark = rgb(0x5c554f), light = rgb(0xa89e94);
  const cv = canvasTex(512, 256, (x, y) => ramp([dark, base, light], (fbm(x / 26, y / 26, seed) - 0.3) * 1.8));
  craters(cv.getContext('2d'), rand(seed), 60, 2, 10);
  return cv;
}

function paintVenus(seed) {
  const base = rgb(0xe8c07a), mid = rgb(0xd3a558), light = rgb(0xf6e3b8);
  return canvasTex(512, 256, (x, y) => {
    const n = fbm(x / 128, y / 16, seed);
    const b = 0.5 + 0.5 * Math.sin((y / 256) * TAU * 7 + n * 5);
    return ramp([mid, base, light], 0.2 + 0.6 * b);
  });
}

function paintEarth(seed) {
  const ocean = rgb(0x17335f), land = rgb(0x3d6e3a), high = rgb(0x6b8f4e), desert = rgb(0xc2a76b), ice = rgb(0xeef2f5);
  return canvasTex(512, 256, (x, y) => {
    const la = Math.abs(90 - 180 * (y + 0.5) / 256);
    const n = fbm(x / 34, y / 34, seed);
    let c;
    if (la > 72) c = ice;
    else if (n > 0.55) c = n > 0.66 ? high : (fbm(x / 15, y / 15, seed + 313) > 0.62 && la < 45 ? desert : land);
    else c = ocean;
    if (fbm(x / 26, y / 26, seed + 991) > 0.6) c = mix(c, [255, 255, 255], 0.85);
    return c;
  });
}

function paintMars(seed) {
  const base = rgb(0xb4633a), dark = rgb(0x8a4527), light = rgb(0xd99a6c), cap = rgb(0xf2ece6);
  return canvasTex(512, 256, (x, y) => {
    if (Math.abs(90 - 180 * (y + 0.5) / 256) > 80) return cap;
    return ramp([dark, base, light], (fbm(x / 30, y / 30, seed) - 0.3) * 1.9);
  });
}

function paintJupiter(seed) {
  const b0 = rgb(0xe8d5b8), b1 = rgb(0xc8a271), b2 = rgb(0xa97c50), b3 = rgb(0xf2e4cd);
  const cv = canvasTex(512, 256, (x, y) => {
    const n = fbm(x / 400, y / 40, seed);
    const b = 0.5 + 0.5 * Math.sin((y / 256) * TAU * 5 + n * 3.5);
    return ramp([b0, b1, b2, b3], b);
  });
  const ctx = cv.getContext('2d');
  const cx = (45 / 360) * 512, cy = ((90 + 22) / 180) * 256;
  ctx.fillStyle = 'rgba(181, 82, 58, 0.45)';
  ctx.beginPath(); ctx.ellipse(cx, cy, 10, 6.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b5523a';
  ctx.beginPath(); ctx.ellipse(cx, cy, 7, 3.5, 0, 0, TAU); ctx.fill();
  return cv;
}

function paintSaturn(seed) {
  const b0 = rgb(0xe6d2a8), b1 = rgb(0xcdb27c), b2 = rgb(0xb89a5f);
  return canvasTex(512, 256, (x, y) => {
    const n = fbm(x / 320, y / 40, seed);
    const b = 0.5 + 0.5 * Math.sin((y / 256) * TAU * 7 + n * 2.5);
    return mix(b1, ramp([b0, b1, b2], b), 0.5);
  });
}

function paintUranus(seed) {
  const base = rgb(0xa8dfe0), band = rgb(0xc3eceb);
  return canvasTex(512, 256, (x, y) => {
    const n = fbm(x / 200, y / 50, seed);
    const b = 0.5 + 0.5 * Math.sin((y / 256) * TAU * 3 + n * 1.5);
    return mix(base, band, b * 0.3);
  });
}

function paintNeptune(seed) {
  const base = rgb(0x3f6fd8), light = rgb(0x7fa3ee);
  const cv = canvasTex(512, 256, (x, y) => {
    const n = fbm(x / 260, y / 40, seed);
    const b = 0.5 + 0.5 * Math.sin((y / 256) * TAU * 4 + n * 2);
    return mix(base, light, b * 0.35);
  });
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(42, 79, 168, 0.9)';
  ctx.beginPath(); ctx.ellipse(142, 171, 5, 2.5, 0, 0, TAU); ctx.fill();
  return cv;
}

function paintSun(seed) {
  const base = rgb(0xffcf6b), hot = rgb(0xfff3c4), cool = rgb(0xe8a840);
  return canvasTex(512, 256, (x, y) => {
    const cells = fbm(x / 7, y / 7, seed);
    const fine = fbm(x / 3, y / 3, seed + 77);
    return ramp([cool, base, hot], (cells * 0.7 + fine * 0.3 - 0.3) * 2.2);
  });
}

function paintMoon(seed) {
  const base = rgb(0xb8b4ae), dark = rgb(0x8f8b86), light = rgb(0xd8d5d0);
  const cv = canvasTex(512, 256, (x, y) => ramp([dark, base, light], (fbm(x / 22, y / 22, seed) - 0.3) * 1.6));
  craters(cv.getContext('2d'), rand(seed), 25, 2, 9);
  return cv;
}

function paintRings(seed) {
  const base = rgb(0xd8cdb4);
  const gaps = [[0.35, 0.25], [0.55, 0.05], [0.78, 0.30]];
  return canvasTex(1024, 64, (x, y) => {
    const u = (x + 0.5) / 1024;
    const n = fbm(x / 6, y / 8, seed);
    let a = 0.9 * (0.85 + 0.3 * n);
    for (const [g, ga] of gaps) {
      const d = Math.abs(u - g);
      if (d < 0.008) a *= ga + (1 - ga) * (d / 0.008);
    }
    const e = Math.min(1, Math.min(u, 1 - u) / 0.1);
    a *= 0.2 + 0.8 * e;
    const L = 0.8 + 0.4 * n;
    return [base[0] * L, base[1] * L, base[2] * L, 255 * Math.min(1, a)];
  });
}

/* ---------- spec constants ---------- */

const DATA = [
  { name: 'Sun', radius: 9, orbit: 0, inc: 0, a0: 0, period: 0, spin: 60, tilt: 0, seed: 101, paint: paintSun,
    info: ['Star', '1,392,700 km', '—', '—', '25.4 days', '—', "Contains 99.86% of the Solar System's mass."] },
  { name: 'Mercury', radius: 0.8, orbit: 18, inc: 5.5, a0: 20, period: 9, spin: 40, tilt: 0, seed: 102, paint: paintMercury,
    info: ['Terrestrial', '4,879 km', '0.39 AU', '88 days', '58.6 days', '0', 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.'] },
  { name: 'Venus', radius: 1.5, orbit: 24, inc: 3, a0: 65, period: 14, spin: 55, retro: true, tilt: 177.4, seed: 103, paint: paintVenus,
    info: ['Terrestrial', '12,104 km', '0.72 AU', '224.7 days', '243 days (retrograde)', '0', 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.'] },
  { name: 'Earth', radius: 1.6, orbit: 31, inc: 1.5, a0: 110, period: 18, spin: 12, tilt: 23.4, seed: 104, paint: paintEarth,
    info: ['Terrestrial', '12,756 km', '1.00 AU', '365.25 days', '23.9 hours', '1', 'The only world known to host life.'] },
  { name: 'Mars', radius: 1.1, orbit: 38, inc: 2.5, a0: 155, period: 24, spin: 12.5, tilt: 25.2, seed: 105, paint: paintMars,
    info: ['Terrestrial', '6,792 km', '1.52 AU', '687 days', '24.6 hours', '2', 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.'] },
  { name: 'Jupiter', radius: 4.2, orbit: 55, inc: 2, a0: 205, period: 42, spin: 6, tilt: 3.1, seed: 106, paint: paintJupiter,
    info: ['Gas giant', '142,984 km', '5.20 AU', '11.86 years', '9.9 hours', '95', 'The Great Red Spot is a storm wider than Earth.'] },
  { name: 'Saturn', radius: 3.6, orbit: 72, inc: 2.5, a0: 255, period: 60, spin: 7, tilt: 26.7, seed: 107, paint: paintSaturn,
    info: ['Gas giant', '120,536 km', '9.58 AU', '29.4 years', '10.7 hours', '274', 'Its rings span about 280,000 km but average only tens of metres thick.'] },
  { name: 'Uranus', radius: 2.4, orbit: 90, inc: 1.5, a0: 300, period: 84, spin: 8, retro: true, tilt: 97.8, seed: 108, paint: paintUranus,
    info: ['Ice giant', '51,118 km', '19.2 AU', '84 years', '17.2 hours (retrograde)', '28', 'It rotates on its side, probably after an ancient collision.'] },
  { name: 'Neptune', radius: 2.3, orbit: 108, inc: 2, a0: 340, period: 105, spin: 8, tilt: 28.3, seed: 109, paint: paintNeptune,
    info: ['Ice giant', '49,528 km', '30.05 AU', '164.8 years', '16.1 hours', '16', 'The windiest planet — gusts reach about 2,000 km/h.'] },
];

const MOON = { a0: 90, period: 10, seed: 110 };

/* ---------- renderer, scene, camera, lights ---------- */

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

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

scene.add(new THREE.PointLight(0xfff2dc, 2, 0, 0));
scene.add(new THREE.AmbientLight(0x223344, 0.35));

const tex = (cv) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

/* ---------- bodies, orbit lines, rings, glow ---------- */

const bodies = [];
const lines = [];
const lineMat = new THREE.LineBasicMaterial({ color: 0x3b4a63, transparent: true, opacity: 0.65 });

for (const d of DATA) {
  const holder = new THREE.Group();
  holder.rotation.x = d.inc * D2R;
  const pivot = new THREE.Group();
  pivot.position.x = d.orbit;
  holder.add(pivot);
  const tilt = new THREE.Group();
  tilt.rotation.z = d.tilt * D2R;
  pivot.add(tilt);

  const map = tex(d.paint(d.seed));
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  const emissive = d.name === 'Sun' ? 0xffb84d : 0x000000;
  material.emissive.setHex(emissive);
  if (emissive) material.emissiveMap = map;

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(d.radius, 48, 24), material);
  tilt.add(mesh);
  scene.add(holder);

  if (d.orbit) {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * TAU;
      pts.push(new THREE.Vector3(Math.cos(a) * d.orbit, 0, -Math.sin(a) * d.orbit));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    holder.add(line);
    lines.push(line);
  }

  if (d.name === 'Saturn') {
    const inner = d.radius * 1.35, outer = d.radius * 2.3;
    const g = new THREE.RingGeometry(inner, outer, 128, 1);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - inner) / (outer - inner), 0.5);
    const ring = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      map: tex(paintRings(d.seed)), transparent: true, side: THREE.DoubleSide, roughness: 0.95, metalness: 0,
    }));
    ring.rotation.x = -Math.PI / 2;
    tilt.add(ring);
  }

  bodies.push({ ...d, holder, pivot, mesh, emissive });
}

const glowTex = tex(canvasTex(256, 256, (x, y) => {
  const a = Math.pow(1 - Math.min(1, Math.hypot(x - 127.5, y - 127.5) / 128), 2.2);
  return [255, 255, 255, 255 * a];
}));

for (const [size, opacity] of [[30, 0.35], [21, 0.5]]) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffcf8a, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  sprite.scale.set(size, size, 1);
  scene.add(sprite);
}

const earth = bodies.find((b) => b.name === 'Earth');
const moonOrbit = new THREE.Group();
moonOrbit.position.x = earth.radius * 2.0;
earth.pivot.add(moonOrbit);
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(earth.radius * 0.28, 32, 16),
  new THREE.MeshStandardMaterial({ map: tex(paintMoon(MOON.seed)), roughness: 0.95, metalness: 0 }),
);
moonOrbit.add(moon);

/* ---------- star field: 5000 points, shell 300-900 ---------- */

const starGroup = new THREE.Group();
{
  const N = 5000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const r = rand(7);
  const white = rgb(0xffffff), blue = rgb(0xcfe3ff), warm = rgb(0xffd9a0);
  for (let i = 0; i < N; i++) {
    const u = 2 * r() - 1, phi = TAU * r(), s = Math.sqrt(1 - u * u), rad = 300 + 600 * r();
    pos[i * 3] = s * Math.cos(phi) * rad;
    pos[i * 3 + 1] = u * rad;
    pos[i * 3 + 2] = s * Math.sin(phi) * rad;
    const c = i < 3500 ? white : i < 4500 ? blue : warm;
    col[i * 3] = c[0] / 255; col[i * 3 + 1] = c[1] / 255; col[i * 3 + 2] = c[2] / 255;
    size[i] = i < 3000 ? 0.6 + 0.3 * r() : i < 4500 ? 1 + 0.4 * r() : 1.6 + 0.6 * r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

  const dot = tex(canvasTex(64, 64, (x, y) => {
    const a = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 32);
    return [255, 255, 255, 255 * a * a];
  }));

  const mat = new THREE.PointsMaterial({
    map: dot, vertexColors: true, transparent: true, size: 1,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPR = { value: renderer.getPixelRatio() };
    sh.vertexShader = 'attribute float aSize;\nuniform float uPR;\n' +
      sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = aSize * uPR;');
  };
  starGroup.add(new THREE.Points(g, mat));
  scene.add(starGroup);
}

/* ---------- HUD ---------- */

const navBtns = [...document.querySelectorAll('#nav button')];
const info = $('info'), label = $('label'), loading = $('loading');
const playBtn = $('play'), speedEl = $('speed'), readout = $('readout'), orbitsEl = $('orbits');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const INFO_KEYS = ['type', 'diam', 'dist', 'period', 'day', 'moons'];

let playing = true, speed = 1, focused = null, hovered = null, helpOpen = false;

playBtn.onclick = () => {
  playing = !playing;
  playBtn.textContent = playing ? 'Pause' : 'Play';
  playBtn.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
};

speedEl.oninput = () => {
  speed = +speedEl.value;
  readout.textContent = speed.toFixed(1) + '×';
};

orbitsEl.onchange = () => { for (const l of lines) l.visible = orbitsEl.checked; };

navBtns.forEach((btn, i) => { btn.onclick = () => select(bodies[i]); });

function openInfo(b) {
  $('iname').textContent = b.name;
  INFO_KEYS.forEach((k, i) => { $('i' + k).textContent = b.info[i]; });
  $('ifact').textContent = b.info[6];
  info.hidden = false;
  document.body.classList.add('sheet');
}

function closeInfo() {
  info.hidden = true;
  document.body.classList.remove('sheet');
}

$('close').onclick = closeInfo;
$('back').onclick = () => overview();

/* ---------- selection, flights, follow ---------- */

const HOME_POS = new THREE.Vector3(0, 75, 280);
const HOME_TGT = new THREE.Vector3(0, 0, 0);
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), prev = new THREE.Vector3();
let flight = null;

function flyTo(b) {
  flight = {
    t: 0,
    dur: reduced.matches ? 0.2 : 1,
    fromPos: camera.position.clone(),
    fromTgt: controls.target.clone(),
    body: b,
    dist: b ? (b.name === 'Sun' ? 30 : Math.max(6 * b.radius, 6)) : 0,
    dir: _p.copy(camera.position).sub(controls.target).normalize().clone(),
  };
  controls.enabled = false;
}

function select(b) {
  focused = b;
  flyTo(b);
  openInfo(b);
  navBtns.forEach((btn, i) => { btn.classList.toggle('sel', bodies[i] === b); });
}

function overview() {
  focused = null;
  flyTo(null);
  closeInfo();
  navBtns.forEach((btn) => btn.classList.remove('sel'));
}

function toggleHelp() {
  helpOpen = !helpOpen;
  $('help').hidden = !helpOpen;
}

/* ---------- pointer input ---------- */

const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
const pickables = bodies.map((b) => b.mesh);
let downAt = null, moved = 0;

function pick(e) {
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables, false)[0];
  return hit ? bodies[pickables.indexOf(hit.object)] : null;
}

function setHover(b) {
  if (b === hovered) return;
  if (hovered) {
    hovered.mesh.scale.setScalar(1);
    hovered.mesh.material.emissive.setHex(hovered.emissive);
  }
  hovered = b;
  if (b) {
    b.mesh.scale.setScalar(1.06);
    b.mesh.material.emissive.setHex(0x1e3a44);
    label.textContent = b.name;
  }
  canvas.style.cursor = b ? 'pointer' : '';
  label.hidden = !b;
}

canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; moved = 0; });

canvas.addEventListener('pointermove', (e) => {
  if (downAt) moved = Math.max(moved, Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]));
  setHover(pick(e));
  if (hovered) {
    label.style.left = (e.clientX + 12) + 'px';
    label.style.top = (e.clientY + 12) + 'px';
  }
});

canvas.addEventListener('pointerup', (e) => {
  const isClick = downAt && moved < 5;
  downAt = null;
  if (!isClick) return;
  const b = pick(e);
  if (b) select(b); else overview();
});

canvas.addEventListener('pointerleave', () => { setHover(null); downAt = null; });

/* ---------- keyboard ---------- */

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); playBtn.click(); return; }
  if (e.key >= '1' && e.key <= '9') { select(bodies[+e.key - 1]); return; }
  const k = e.key.toLowerCase();
  if (k === 'r') overview();
  else if (k === 'h') toggleHelp();
  else if (e.key === 'Escape') { if (helpOpen) toggleHelp(); else overview(); }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------- loop ---------- */

const clock = new THREE.Clock();
let simTime = 0, skip = true;

function frame() {
  requestAnimationFrame(frame);
  const dt = clock.getDelta();
  if (skip) skip = false; else simTime += dt * speed * (playing ? 1 : 0);

  for (const b of bodies) {
    if (b.period) b.pivot.rotation.y = b.a0 * D2R + TAU * simTime / b.period;
    b.mesh.rotation.y = (b.retro ? -1 : 1) * TAU * simTime / b.spin;
  }
  // tidally locked: no local spin, the pivot keeps the same face toward Earth
  moonOrbit.rotation.y = MOON.a0 * D2R + TAU * simTime / MOON.period - earth.pivot.rotation.y;
  if (!reduced.matches) starGroup.rotation.y = simTime * 0.002;

  scene.updateMatrixWorld();

  if (flight) {
    flight.t = Math.min(1, flight.t + dt / flight.dur);
    const t = flight.t;
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const tgt = flight.body ? flight.body.pivot.getWorldPosition(_p) : HOME_TGT;
    const to = flight.body ? _d.copy(tgt).addScaledVector(flight.dir, flight.dist) : HOME_POS;
    controls.target.copy(flight.fromTgt).lerp(tgt, e);
    camera.position.copy(flight.fromPos).lerp(to, e);
    if (t === 1) {
      controls.enabled = true;
      if (focused) focused.pivot.getWorldPosition(prev);
      flight = null;
    }
  } else {
    if (focused) {
      focused.pivot.getWorldPosition(_p);
      _d.copy(_p).sub(prev);
      camera.position.add(_d);
      controls.target.add(_d);
      prev.copy(_p);
    }
    controls.update();
  }

  renderer.render(scene, camera);
}

renderer.render(scene, camera);
setTimeout(() => loading.classList.add('out'), 300);
requestAnimationFrame(frame);
