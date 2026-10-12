import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const ACCENT = 0x5ee0ff;
const STAR_COUNT = 4200;
const DAYS_PER_SEC = 0.8;                       // simulated days per real second at 1×
const REF_MOTION = matchMedia('(prefers-reduced-motion: reduce)');
const OVERVIEW = new THREE.Vector3(0, 110, 235);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);

/* ── data: every fact, size, colour and speed ─────────────────────────────
   Distances and radii are artistic; real size and period ordering is kept. */

const BODIES = [
  {
    name: 'Sun', type: 'Star', light: true,
    radius: 6, orbitR: 0, inc: 0, angle0: 0, spinHours: 610, tilt: 7,
    diameter: 1392700, au: null, periodDays: 0, periodText: '—', dayText: '25.4 days', moons: null,
    fact: 'Holds 99.86% of the Solar System’s mass; its light takes 8.3 minutes to reach Earth.',
    tex: { base: '#ffcf5e', blotch: ['#fff4c0', '#ff8f2e', '#ffe8a0'], blotchCount: 80, speckle: 200 },
  },
  {
    name: 'Mercury', type: 'Terrestrial',
    radius: 0.55, orbitR: 16, inc: 7, angle0: 0.4, spinHours: 1408, tilt: 0.03,
    diameter: 4879, au: 0.39, periodDays: 87.97, periodText: '88 days', dayText: '58.6 days', moons: 0,
    fact: 'Its solar day is twice as long as its year: one sunrise to the next takes 176 Earth days.',
    tex: { base: '#8d8579', blotch: ['#5a544c', '#b3aa9c', '#6f675c'], blotchCount: 140, speckle: 520 },
  },
  {
    name: 'Venus', type: 'Terrestrial',
    radius: 0.95, orbitR: 22, inc: 3.4, angle0: 2.1, spinHours: 5832, tilt: 2.6, spinDir: -1,
    diameter: 12104, au: 0.72, periodDays: 224.7, periodText: '224.7 days', dayText: '243 days (retrograde)', moons: 0,
    fact: 'Air pressure at the surface is 92 times Earth’s, and it is the hottest planet at 464 °C.',
    tex: { base: '#d9b06a', band: ['#f0dba6', '#c1934f', '#e8c98a'], bandCount: 10, blotch: ['#f6e7bd', '#b98c46'], blotchCount: 40, speckle: 120 },
  },
  {
    name: 'Earth', type: 'Terrestrial',
    radius: 1, orbitR: 29, inc: 0, angle0: 3.4, spinHours: 24, tilt: 23.4,
    diameter: 12756, au: 1, periodDays: 365.25, periodText: '365.2 days', dayText: '24 hours', moons: 1,
    fact: 'The only world known to hold liquid surface water and life.',
    tex: { base: '#1a5a8f', band: ['#17497a', '#2a7ab0'], bandCount: 4, blotch: ['#3f8a4a', '#2f6b3a', '#7c6b45', '#eef4fb'], blotchCount: 46, caps: true },
    moon: {
      radius: 0.27, orbitR: 2.4, periodDays: 27.3,
      tex: { base: '#9c9a96', blotch: ['#6f6d69', '#b8b6b0', '#7d7b76'], blotchCount: 110, speckle: 320 },
    },
  },
  {
    name: 'Mars', type: 'Terrestrial',
    radius: 0.72, orbitR: 37, inc: 1.9, angle0: 5.1, spinHours: 24.6, tilt: 25.2,
    diameter: 6792, au: 1.52, periodDays: 687, periodText: '687 days', dayText: '24.6 hours', moons: 2,
    fact: 'Olympus Mons rises about 22 km — two and a half times the height of Everest.',
    tex: { base: '#a8502c', band: ['#c26a3f', '#8d3f20'], bandCount: 4, blotch: ['#7c3a1e', '#c97a4a', '#6e3520'], blotchCount: 90, speckle: 420, caps: true },
  },
  {
    name: 'Jupiter', type: 'Gas giant',
    radius: 3.2, orbitR: 55, inc: 1.3, angle0: 1.2, spinHours: 9.9, tilt: 3.1,
    diameter: 142984, au: 5.2, periodDays: 4331, periodText: '11.9 years', dayText: '9.9 hours', moons: 95,
    fact: 'The Great Red Spot has spun for centuries and is still wider than Earth.',
    tex: {
      base: '#d9c4a3', band: ['#b8936b', '#efe3cd', '#8a6a4d', '#c9a97f', '#e8d8bb'], bandCount: 14,
      blotch: ['#f2e6cf', '#a8835c'], blotchCount: 40, speckle: 60,
      spot: { x: 0.66, y: 0.62, rx: 0.07, ry: 0.045, color: '#b06a4a' },
    },
  },
  {
    name: 'Saturn', type: 'Gas giant', rings: true,
    radius: 2.8, orbitR: 72, inc: 2.5, angle0: 4.3, spinHours: 10.7, tilt: 26.7,
    diameter: 120536, au: 9.58, periodDays: 10747, periodText: '29.4 years', dayText: '10.7 hours', moons: 146,
    fact: 'Its rings span roughly 280,000 km but are only tens of metres thick.',
    tex: { base: '#e0cda0', band: ['#c8ad74', '#f2e7c6', '#a8905f'], bandCount: 12, blotch: ['#f5ecd0', '#b8a271'], blotchCount: 30, speckle: 40 },
  },
  {
    name: 'Uranus', type: 'Ice giant',
    radius: 1.7, orbitR: 88, inc: 0.8, angle0: 0.2, spinHours: 17.2, tilt: 97.8,
    diameter: 51118, au: 19.2, periodDays: 30589, periodText: '84 years', dayText: '17.2 hours', moons: 28,
    fact: 'Tipped 98° on its side, it rolls around the Sun like a ball rather than spinning upright.',
    tex: { base: '#9fd8dd', band: ['#b9e6e9', '#7fc0c8', '#cdeef0'], bandCount: 8, blotch: ['#cdeef0', '#8ecdd6'], blotchCount: 16, speckle: 20 },
  },
  {
    name: 'Neptune', type: 'Ice giant',
    radius: 1.65, orbitR: 102, inc: 1.8, angle0: 2.7, spinHours: 16.1, tilt: 28.3,
    diameter: 49528, au: 30.05, periodDays: 59800, periodText: '164.8 years', dayText: '16.1 hours', moons: 16,
    fact: 'Winds here reach 2,100 km/h, the fastest measured on any planet.',
    tex: {
      base: '#3a63c8', band: ['#2b4c9e', '#5c86e0', '#7ea6ee'], bandCount: 10,
      blotch: ['#8fb2f2', '#25418c'], blotchCount: 26, speckle: 30,
      spot: { x: 0.34, y: 0.62, rx: 0.055, ry: 0.035, color: '#1d3374' },
    },
  },
];

for (const b of BODIES) {
  // 1/sqrt(period) keeps the real ordering (Mercury fastest) while outer planets still crawl visibly
  b.orbitRate = b.orbitR ? (Math.PI * 2) / Math.sqrt(b.periodDays) : 0;
  // real spin rates would blur; clamp to a 2–45 s revolution at 1×
  b.spinRate = (Math.PI * 2) / (DAYS_PER_SEC * Math.min(45, Math.max(2, b.spinHours / 6)));
}

/* ── procedural textures ─────────────────────────────────────────────── */

function surfaceTexture({ base, band = [], bandCount = 0, blotch, blotchCount = 0, speckle = 0, caps = false, spot = null }) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const pick = (list) => list[(Math.random() * list.length) | 0];

  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // overlapping translucent bands read as soft gas-giant stripes
  for (let i = 0; i < bandCount * 3; i++) {
    g.globalAlpha = 0.1 + Math.random() * 0.22;
    g.fillStyle = pick(band);
    g.fillRect(0, Math.random() * h, w, (h / bandCount) * (0.3 + Math.random()));
  }
  // soft radial blots mottle rocky surfaces and double as Earth's clouds
  for (let i = 0; i < blotchCount; i++) {
    const r = h * (0.03 + Math.random() * 0.1);
    const x = Math.random() * w;
    const y = Math.random() * h;
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, pick(blotch));
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.18 + Math.random() * 0.32;
    g.fillStyle = gradient;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < speckle; i++) {
    g.globalAlpha = 0.15;
    g.fillStyle = pick(blotch);
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
  if (spot) {
    g.globalAlpha = 0.75;
    g.save();
    g.translate(spot.x * w, spot.y * h);
    g.scale(1, spot.ry / spot.rx);
    const r = spot.rx * w;
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gradient.addColorStop(0, spot.color);
    gradient.addColorStop(0.55, spot.color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gradient;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  if (caps) {
    g.globalAlpha = 1;
    for (const [y0, y1] of [[0, h * 0.07], [h, h * 0.93]]) {
      const gradient = g.createLinearGradient(0, y0, 0, y1);
      gradient.addColorStop(0, 'rgba(255,255,255,0.85)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gradient;
      g.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
    }
  }
  g.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function ringTexture() {
  const w = 512;
  const h = 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const shades = ['#efe4c6', '#d3c19a', '#b3a17c', '#f7f0dc'];

  for (let i = 0; i < 110; i++) {
    g.globalAlpha = 0.22 + Math.random() * 0.5;
    g.fillStyle = shades[(Math.random() * shades.length) | 0];
    g.fillRect((i / 110) * w, 0, w / 110 + 1, h);
  }
  g.globalAlpha = 1;
  g.clearRect(0.6 * w, 0, 0.03 * w, h);                        // Cassini division
  const fade = g.createLinearGradient(0, 0, w, 0);             // soften inner and outer edges
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(0.05, 'rgba(0,0,0,0)');
  fade.addColorStop(0.95, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function glowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,240,205,0.95)');
  gradient.addColorStop(0.25, 'rgba(255,196,110,0.42)');
  gradient.addColorStop(0.6, 'rgba(255,150,60,0.12)');
  gradient.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ── renderer, camera, lights, stars ─────────────────────────────────── */

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 8000);
camera.position.copy(OVERVIEW);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.rotateSpeed = 0.85;
controls.minDistance = 1.5;
controls.maxDistance = 620;

scene.add(new THREE.AmbientLight(0x3a4a66, 1.1));
// decay 0: even artistic lighting keeps the outer planets visible
scene.add(new THREE.PointLight(0xfff1d6, 2.6, 0, 0));

function starField(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const radius = 700 + Math.random() * 800;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const roll = Math.random();
    color.setHex(roll < 0.62 ? 0xffffff : roll < 0.86 ? 0xbdd6ff : 0xffd9ae);
    color.multiplyScalar(0.55 + Math.random() * 0.45);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    sizes[i] = 1.2 + Math.random() * 2.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uPx;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPx * (900.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.12, d));
      }`,
  });

  return new THREE.Points(geometry, material);
}

const stars = starField(STAR_COUNT);
stars.material.uniforms.uPx.value = renderer.getPixelRatio();
scene.add(stars);

/* ── build the system ───────────────────────────────────────────────── */

const orbitRoot = new THREE.Group();
const orbits = new THREE.Group();
const pickables = [];
let moonPivot = null;
let moonRate = 0;

scene.add(orbitRoot, orbits);

for (const [index, b] of BODIES.entries()) {
  b.index = index;

  const plane = new THREE.Group();                       // orbit plane, tilted by inclination
  plane.rotation.x = THREE.MathUtils.degToRad(b.inc);
  orbitRoot.add(plane);

  const carrier = new THREE.Group();                     // travels along the orbit
  plane.add(carrier);
  b.carrier = carrier;

  const tilt = new THREE.Group();                        // axial tilt
  tilt.rotation.z = THREE.MathUtils.degToRad(b.tilt);
  carrier.add(tilt);

  const material = b.light
    ? new THREE.MeshBasicMaterial({ map: surfaceTexture(b.tex) })
    : new THREE.MeshStandardMaterial({ map: surfaceTexture(b.tex), roughness: 0.92, metalness: 0.02, emissive: ACCENT, emissiveIntensity: 0 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(b.radius, 48, 32), material);
  mesh.userData.body = b;
  tilt.add(mesh);
  b.mesh = mesh;
  b.material = material;
  pickables.push(mesh);

  if (b.light) {
    const glow = glowTexture();
    for (const [scale, opacity] of [[b.radius * 3.6, 0.5], [b.radius * 7, 0.18]]) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glow, color: 0xffd9a0, transparent: true, opacity,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      sprite.scale.setScalar(scale);
      tilt.add(sprite);
    }
  }

  if (b.rings) {
    const inner = b.radius * 1.35;
    const outer = b.radius * 2.35;
    const geometry = new THREE.RingGeometry(inner, outer, 160, 1);
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i);
      uv.setXY(i, (vertex.length() - inner) / (outer - inner), 0.5);   // sample ring texture across the radius
    }
    geometry.rotateX(-Math.PI / 2);
    tilt.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map: ringTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.95,
    })));
  }

  if (b.moon) {
    moonPivot = new THREE.Group();
    tilt.add(moonPivot);
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(b.moon.radius, 24, 16),
      new THREE.MeshStandardMaterial({ map: surfaceTexture(b.moon.tex), roughness: 0.95, metalness: 0 }),
    );
    moonMesh.position.x = b.moon.orbitR;
    moonPivot.add(moonMesh);
    moonRate = (Math.PI * 2) / b.moon.periodDays;
  }

  if (b.orbitR) {
    const points = [];
    for (let s = 0; s <= 160; s++) {
      const a = (s / 160) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(a) * b.orbitR, 0, Math.sin(a) * b.orbitR));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0x3f7099, transparent: true, opacity: 0.42 }),
    );
    line.rotation.x = THREE.MathUtils.degToRad(b.inc);   // same plane as the planet's path
    orbits.add(line);
  }
}

/* ── time engine ────────────────────────────────────────────────────── */

const clock = new THREE.Clock();
const tmpA = new THREE.Vector3();
const bodyPos = new THREE.Vector3();
const prevBodyPos = new THREE.Vector3();
const focusOffset = new THREE.Vector3();
const fly = {
  kind: 'idle', t: 0, dur: 1,
  from: new THREE.Vector3(), fromTarget: new THREE.Vector3(),
  to: new THREE.Vector3(), toTarget: new THREE.Vector3(),
};

let playing = true;
let speed = 1;
let simDays = 0;
let hovered = null;
let selected = null;
let ready = false;

function stepBodies(simDt) {
  simDays += simDt * DAYS_PER_SEC;
  for (const b of BODIES) {
    if (b.orbitR) {
      const a = b.angle0 + simDays * b.orbitRate;
      b.carrier.position.set(Math.cos(a) * b.orbitR, 0, Math.sin(a) * b.orbitR);
    }
    b.mesh.rotation.y = simDays * b.spinRate * (b.spinDir ?? 1);
  }
  if (moonPivot) moonPivot.rotation.y = simDays * moonRate;
}

/* ── camera: fly to a body, then follow it ─────────────────────────── */

function startFlight() {
  fly.kind = 'fly';
  fly.t = 0;
  fly.dur = REF_MOTION.matches ? 0.22 : 1;
  fly.from.copy(camera.position);
  fly.fromTarget.copy(controls.target);
  controls.enabled = false;
}

function stepCamera(dt) {
  if (selected) {
    bodyPos.setFromMatrixPosition(selected.carrier.matrixWorld);
    if (fly.kind === 'idle') {                            // follow: ride along with the body
      camera.position.add(tmpA.copy(bodyPos).sub(prevBodyPos));
      controls.target.copy(bodyPos);
      prevBodyPos.copy(bodyPos);
      return;
    }
    fly.to.copy(bodyPos).add(focusOffset);
    fly.toTarget.copy(bodyPos);
  } else {
    if (fly.kind === 'idle') return;
    fly.to.copy(OVERVIEW);
    fly.toTarget.copy(OVERVIEW_TARGET);
  }

  fly.t = Math.min(1, fly.t + dt / fly.dur);
  const eased = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2;
  camera.position.lerpVectors(fly.from, fly.to, eased);
  controls.target.lerpVectors(fly.fromTarget, fly.toTarget, eased);

  if (fly.t === 1) {
    fly.kind = 'idle';
    controls.enabled = true;
    if (selected) prevBodyPos.copy(bodyPos);
  }
}

/* ── HUD ────────────────────────────────────────────────────────────── */

const panel = document.getElementById('panel');
const pName = document.getElementById('pName');
const pType = document.getElementById('pType');
const pData = document.getElementById('pData');
const pFact = document.getElementById('pFact');
const playBtn = document.getElementById('playBtn');
const speedInput = document.getElementById('speed');
const speedOut = document.getElementById('speedOut');
const orbitsBtn = document.getElementById('orbitsBtn');
const help = document.getElementById('help');
const loading = document.getElementById('loading');
const label = document.getElementById('label');

const nav = document.getElementById('quicknav');
const navButtons = BODIES.map((b, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn nav';
  button.setAttribute('aria-label', `Focus ${b.name}`);
  button.setAttribute('aria-current', 'false');
  button.innerHTML = `<span class="dot" style="background:${b.tex.base}"></span>${b.name}`;
  button.addEventListener('click', () => selectBody(i));
  nav.append(button);
  return button;
});

function setPlaying(next) {
  playing = next;
  playBtn.textContent = playing ? 'Pause' : 'Play';
  playBtn.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} simulation`);
}

// the quick-nav wraps to more rows as the window narrows, so the panel starts below it
function layoutPanel() {
  panel.style.top = innerWidth > 700 ? `${Math.max(96, nav.getBoundingClientRect().bottom + 12)}px` : '';
}
layoutPanel();

function setHelp(open) {
  help.hidden = !open;
  if (open) document.getElementById('helpClose').focus();
}

playBtn.addEventListener('click', () => setPlaying(!playing));
speedInput.addEventListener('input', () => {
  speed = Number(speedInput.value);
  speedOut.textContent = `${speed.toFixed(1)}×`;
});
orbitsBtn.addEventListener('click', () => {
  orbits.visible = !orbits.visible;
  orbitsBtn.setAttribute('aria-pressed', String(orbits.visible));
});
document.getElementById('panelClose').addEventListener('click', resetView);
document.getElementById('backBtn').addEventListener('click', resetView);
document.getElementById('helpClose').addEventListener('click', () => setHelp(false));

// mouse clicks should not leave the focus ring behind on a button
addEventListener('click', (e) => {
  const button = e.target.closest?.('button');
  if (button && e.detail > 0) button.blur();
});

/* ── selection, panel, highlights ──────────────────────────────────── */

function setHighlight(b, on) {
  const lit = on || b === selected;
  if (b.light) b.mesh.scale.setScalar(lit ? 1.06 : 1);
  else b.material.emissiveIntensity = lit ? 0.35 : 0;
}

function refreshHighlights() {
  for (const b of BODIES) setHighlight(b, b === hovered);
}

function openPanel(b) {
  pName.textContent = b.name;
  pType.textContent = b.type;
  pData.innerHTML = [
    ['Diameter', `${b.diameter.toLocaleString('en-US')} km`],
    ['Distance from Sun', b.au === null ? '—' : `${b.au.toFixed(2)} AU`],
    ['Orbital period', b.periodText],
    ['Day length', b.dayText],
    ['Moons', b.moons === null ? '—' : String(b.moons)],
  ].map(([term, value]) => `<dt>${term}</dt><dd>${value}</dd>`).join('');
  pFact.textContent = b.fact;
  panel.classList.add('open');
  document.body.classList.add('panel-open');
}

function closePanel() {
  panel.classList.remove('open');
  document.body.classList.remove('panel-open');
}

function selectBody(i) {
  selected = BODIES[i];
  selected.carrier.getWorldPosition(bodyPos);
  const distance = selected.light ? selected.radius * 2.2 : Math.max(3.2, selected.radius * 4 + 2.2);
  focusOffset.copy(camera.position).sub(bodyPos);
  if (focusOffset.lengthSq() < 1e-4) focusOffset.set(1, 0.5, 1);
  focusOffset.normalize().multiplyScalar(distance);
  openPanel(selected);
  navButtons.forEach((button, j) => button.setAttribute('aria-current', String(j === i)));
  refreshHighlights();
  startFlight();
}

function resetView() {
  selected = null;
  closePanel();
  navButtons.forEach((button) => button.setAttribute('aria-current', 'false'));
  refreshHighlights();
  startFlight();
}

/* ── pointer interaction ────────────────────────────────────────────── */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const canvas = renderer.domElement;
let pressed = null;

function pickAt(x, y) {
  pointer.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.body : null;
}

function setHover(b) {
  if (b === hovered) return;
  if (hovered) setHighlight(hovered, false);
  hovered = b;
  if (hovered) setHighlight(hovered, true);
  label.classList.toggle('on', Boolean(hovered));
  if (hovered) label.textContent = hovered.name;
  document.body.classList.toggle('hovering', Boolean(hovered));
}

canvas.addEventListener('pointerdown', (e) => {
  pressed = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointerup', (e) => {
  if (!pressed) return;
  const dragged = Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 6;
  pressed = null;
  if (dragged) return;
  const body = pickAt(e.clientX, e.clientY);
  if (body) selectBody(body.index);
  else resetView();
});
canvas.addEventListener('pointermove', (e) => {
  if (!pressed) setHover(pickAt(e.clientX, e.clientY));
  if (hovered) label.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
});
canvas.addEventListener('pointerleave', () => setHover(null));

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!help.hidden) setHelp(false);
    else if (selected) resetView();
    return;
  }
  if (e.key >= '1' && e.key <= '9') {
    selectBody(Number(e.key) - 1);
    return;
  }
  const key = e.key.toLowerCase();
  if (key === 'r') resetView();
  else if (key === 'h') setHelp(help.hidden);
  else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    setPlaying(!playing);
  }
});

/* ── loop ───────────────────────────────────────────────────────────── */

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  stars.material.uniforms.uPx.value = renderer.getPixelRatio();
  layoutPanel();
});

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  stepBodies(playing ? dt * speed : 0);
  if (!REF_MOTION.matches) stars.rotation.y += dt * 0.006;
  stepCamera(dt);
  controls.update();
  renderer.render(scene, camera);
  if (!ready) {
    ready = true;
    loading.classList.add('done');
  }
}

animate();
