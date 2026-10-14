import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------------------------------------------------------- tunables */

const TAU = Math.PI * 2;
const ORBIT_SECONDS = 0.45; // wall seconds per sqrt(orbital day): keeps the real speed ordering watchable
const DAY_SECONDS = 3; // wall seconds per rotation day
const STAR_COUNT = 4500;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLIGHT_SECONDS = REDUCED ? 0.2 : 1.1;
const OVERVIEW_POS = new THREE.Vector3(0, 66, 148);
const ORIGIN = new THREE.Vector3();

/* --------------------------------------------------------------- body data */

const bodies = [
  {
    name: 'Sun',
    type: 'Star',
    size: 6,
    orbit: 0,
    incline: 0,
    tilt: 7.3,
    periodDays: 0,
    rotationHours: 609,
    diameter: '1,391,000 km',
    distance: '0 AU',
    period: '—',
    day: '25.4 d',
    moons: '0',
    fact: 'Holds 99.86% of the mass of the solar system and lights every planet in view.',
    surface: { kind: 'mottle', palette: ['#e2600d', '#ffab35', '#ffeec2'], grain: 2.4, seed: 11 },
  },
  {
    name: 'Mercury',
    type: 'Terrestrial',
    size: 0.9,
    orbit: 15,
    incline: 7,
    tilt: 0.03,
    periodDays: 88,
    rotationHours: 1407.6,
    diameter: '4,879 km',
    distance: '0.39 AU',
    period: '88 days',
    day: '1407.6 h',
    moons: '0',
    fact: 'A single day here lasts 176 Earth days: 59 to spin once, three spins per two orbits.',
    surface: { kind: 'mottle', palette: ['#565049', '#8d8479', '#c9c2b6'], grain: 2.2, seed: 21 },
  },
  {
    name: 'Venus',
    type: 'Terrestrial',
    size: 1.5,
    orbit: 21,
    incline: 3.4,
    tilt: 177.4,
    periodDays: 224.7,
    rotationHours: 5832.5,
    diameter: '12,104 km',
    distance: '0.72 AU',
    period: '224.7 days',
    day: '5832.5 h',
    moons: '0',
    fact: 'Sulphuric acid clouds trap enough heat to make it the hottest planet, at 464 °C.',
    surface: { kind: 'bands', bands: 5, palette: ['#b1844c', '#dfc088', '#f4e0b4'], grain: 1.1, seed: 31 },
  },
  {
    name: 'Earth',
    type: 'Terrestrial',
    size: 1.6,
    orbit: 28,
    incline: 0,
    tilt: 23.4,
    periodDays: 365.2,
    rotationHours: 23.93,
    diameter: '12,742 km',
    distance: '1 AU',
    period: '365.2 days',
    day: '23.9 h',
    moons: '1',
    fact: 'The only world known to hold life, and 71% of its surface is liquid water.',
    surface: { kind: 'mottle', caps: '#eef4ff', palette: ['#0d3a72', '#1f6f9c', '#5f8f4a'], grain: 1.8, seed: 41 },
    moon: {
      name: 'Moon',
      size: 0.45,
      distance: 3.5,
      periodDays: 27.3,
      surface: { kind: 'mottle', palette: ['#525252', '#8a8a8a', '#c4c4c4'], grain: 2.4, seed: 51 },
    },
  },
  {
    name: 'Mars',
    type: 'Terrestrial',
    size: 1.1,
    orbit: 36,
    incline: 1.9,
    tilt: 25.2,
    periodDays: 687,
    rotationHours: 24.6,
    diameter: '6,779 km',
    distance: '1.52 AU',
    period: '687 days',
    day: '24.6 h',
    moons: '2',
    fact: 'Olympus Mons rises 22 km above the plains, the tallest volcano in the solar system.',
    surface: { kind: 'mottle', caps: '#e8eef6', palette: ['#8a4527', '#c16a3d', '#dfa276'], grain: 1.7, seed: 61 },
  },
  {
    name: 'Jupiter',
    type: 'Gas giant',
    size: 4.2,
    orbit: 52,
    incline: 1.3,
    tilt: 3.1,
    periodDays: 4332.6,
    rotationHours: 9.9,
    diameter: '139,820 km',
    distance: '5.20 AU',
    period: '11.86 years',
    day: '9.9 h',
    moons: '95',
    fact: 'The Great Red Spot is a storm wider than Earth that has run for centuries.',
    surface: { kind: 'bands', bands: 9, palette: ['#8a5a38', '#d8c19c', '#f2e7cf'], grain: 2.2, seed: 71 },
  },
  {
    name: 'Saturn',
    type: 'Gas giant',
    size: 3.6,
    orbit: 66,
    incline: 2.5,
    tilt: 26.7,
    periodDays: 10759,
    rotationHours: 10.7,
    diameter: '116,460 km',
    distance: '9.58 AU',
    period: '29.46 years',
    day: '10.7 h',
    moons: '146',
    fact: 'Its rings are mostly water ice, spread across 280,000 km but only tens of metres thick.',
    surface: { kind: 'bands', bands: 7, palette: ['#b09166', '#e0d0a6', '#f2e8cd'], grain: 1.6, seed: 81 },
    rings: { inner: 1.35, outer: 2.4 },
  },
  {
    name: 'Uranus',
    type: 'Ice giant',
    size: 2.4,
    orbit: 78,
    incline: 0.8,
    tilt: 97.8,
    periodDays: 30688,
    rotationHours: 17.2,
    diameter: '50,724 km',
    distance: '19.20 AU',
    period: '84 years',
    day: '17.2 h',
    moons: '28',
    fact: 'It rolls on its side at a 98° tilt, so each pole faces the Sun for 42 years at a time.',
    surface: { kind: 'bands', bands: 4, palette: ['#5aa9bd', '#93d7e2', '#c8f0f4'], grain: 1, seed: 91 },
  },
  {
    name: 'Neptune',
    type: 'Ice giant',
    size: 2.3,
    orbit: 88,
    incline: 1.8,
    tilt: 28.3,
    periodDays: 60190,
    rotationHours: 16.1,
    diameter: '49,244 km',
    distance: '30.05 AU',
    period: '164.8 years',
    day: '16.1 h',
    moons: '16',
    fact: 'Winds reach 2,100 km/h, the fastest measured on any planet.',
    surface: { kind: 'bands', bands: 5, palette: ['#1f3c8c', '#3f6fd6', '#82a8ee'], grain: 1.8, seed: 101 },
  },
];

/* ------------------------------------------------------ procedural texture */

function rand(seed) {
  let state = seed >>> 0;
  return () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// Wrapping value noise on a size x size grid; sample with integer multipliers so texture seams match.
function noiseField(size, rnd) {
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const at = (x, y) => grid[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  return (x, y) => {
    const fx = x * size;
    const fy = y * size;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return top + (bottom - top) * sy;
  };
}

function canvasTexture(width, height, paint, maxAniso) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  return texture;
}

const rgbOf = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function surfaceTexture(spec, maxAniso) {
  const rnd = rand(spec.seed);
  const coarse = noiseField(8, rnd);
  const fine = noiseField(24, rnd);
  const low = rgbOf(spec.palette[0]);
  const mid = rgbOf(spec.palette[1]);
  const high = rgbOf(spec.palette[2]);
  const cap = spec.caps ? rgbOf(spec.caps) : null;
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      let k;
      if (spec.kind === 'bands') {
        const warp = (coarse(u * 2, v * 5) - 0.5) * 0.3;
        k = 0.5 + 0.5 * Math.sin((v + warp) * TAU * spec.bands);
        k = k * 0.6 + fine(u * 4, v * 4) * 0.4;
      } else {
        k = coarse(u * 2, v * 2) * 0.6 + fine(u * 4, v * 4) * 0.4;
      }
      let color = k < 0.5 ? mix(low, mid, k * 2) : mix(mid, high, (k - 0.5) * 2);
      if (cap) {
        const pole = Math.min(v, 1 - v) / 0.07;
        if (pole < 1) color = mix(color, cap, (1 - pole) * 0.85);
      }
      const shade = (fine(u * 16, v * 16) - 0.5) * 30 * spec.grain;
      const i = (y * width + x) * 4;
      image.data[i] = color[0] + shade;
      image.data[i + 1] = color[1] + shade;
      image.data[i + 2] = color[2] + shade;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  return texture;
}

const glowTexture = (maxAniso) =>
  canvasTexture(
    256,
    256,
    (ctx, w) => {
      const gradient = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gradient.addColorStop(0, 'rgba(255, 244, 214, 1)');
      gradient.addColorStop(0.18, 'rgba(255, 196, 120, 0.55)');
      gradient.addColorStop(0.45, 'rgba(255, 148, 62, 0.16)');
      gradient.addColorStop(1, 'rgba(255, 130, 40, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, w);
    },
    maxAniso,
  );

function ringTexture(maxAniso) {
  const noise = noiseField(24, rand(7));
  return canvasTexture(
    512,
    2,
    (ctx, w, h) => {
      for (let x = 0; x < w; x++) {
        const t = x / w;
        let alpha = 0.18 + 0.8 * noise(t * 6, 0.5);
        if (t > 0.58 && t < 0.66) alpha *= 0.12; // Cassini division
        const shade = 0.7 + 0.3 * noise(t * 20, 0.2);
        ctx.fillStyle = `rgba(${Math.round(232 * shade)}, ${Math.round(210 * shade)}, ${Math.round(170 * shade)}, ${alpha.toFixed(3)})`;
        ctx.fillRect(x, 0, 1, h);
      }
    },
    maxAniso,
  );
}

/* ------------------------------------------------- renderer, scene, camera */

const canvas = document.createElement('canvas');
document.getElementById('stage').append(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 3000);
camera.position.copy(OVERVIEW_POS);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.8;
controls.enablePan = false;
controls.minDistance = 3;
controls.maxDistance = 340;

const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ------------------------------------------------------------- starfield */

const stars = (() => {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const tints = [[1, 1, 1], [0.78, 0.86, 1], [1, 0.86, 0.7]];
  const rnd = rand(9);
  for (let i = 0; i < STAR_COUNT; i++) {
    const radius = 380 + rnd() * 440;
    const theta = rnd() * TAU;
    const phi = Math.acos(2 * rnd() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const pick = rnd();
    const tint = pick < 0.6 ? tints[0] : pick < 0.85 ? tints[1] : tints[2];
    const brightness = 0.55 + rnd() * 0.45;
    colors[i * 3] = tint[0] * brightness;
    colors[i * 3 + 1] = tint[1] * brightness;
    colors[i * 3 + 2] = tint[2] * brightness;
    sizes[i] = 1.3 + rnd() * 2.4;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPixelRatio: { value: 1 } },
    vertexShader: `
      attribute float aSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (420.0 / -viewPosition.z), 1.0, 14.0);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.1, d));
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);
  return points;
})();

/* ------------------------------------------------------------------- bodies */

const pickables = [];
const orbiters = [];
const spinners = [];
const lineLayer = new THREE.Group();
scene.add(lineLayer);

function orbitLine(radius) {
  const points = [];
  for (let i = 0; i < 180; i++) {
    const angle = (i / 180) * TAU;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

function buildRings(body) {
  const inner = body.size * body.rings.inner;
  const outer = body.size * body.rings.outer;
  const geometry = new THREE.RingGeometry(inner, outer, 180, 1);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getY(i));
    uv.setXY(i, (r - inner) / (outer - inner), 0.5); // radial UVs so the band texture runs outward
  }
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      map: ringTexture(maxAniso),
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      opacity: 0.95,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const lineMaterial = new THREE.LineBasicMaterial({ color: 0x4d7f8c, transparent: true, opacity: 0.5 });

const sunBody = bodies[0];
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(sunBody.size, 64, 40),
  new THREE.MeshBasicMaterial({ map: surfaceTexture(sunBody.surface, maxAniso), side: THREE.DoubleSide }),
);
sunBody.mesh = sunMesh;
pickables.push(sunMesh);
scene.add(sunMesh);

const glow = glowTexture(maxAniso);
for (const [scale, opacity] of [[sunBody.size * 3.1, 0.85], [sunBody.size * 7.5, 0.4]]) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: 0xffb457,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.scale.setScalar(scale);
  scene.add(sprite);
}

scene.add(new THREE.PointLight(0xffe2b8, 3, 0, 0));
scene.add(new THREE.AmbientLight(0x2f3f5c, 1.1));

// Head-light fill: keeps the night side of every planet readable while the camera orbits.
const fill = new THREE.DirectionalLight(0x9fb8dd, 0.6);
fill.position.set(0, 0, 1);
camera.add(fill);
scene.add(camera);

for (const body of bodies.slice(1)) {
  const orbitGroup = new THREE.Group();
  orbitGroup.rotation.z = THREE.MathUtils.degToRad(body.incline);
  scene.add(orbitGroup);

  const holder = new THREE.Group();
  orbitGroup.add(holder);

  const place = new THREE.Group();
  place.position.x = body.orbit;
  holder.add(place);

  const axis = new THREE.Group();
  axis.rotation.z = THREE.MathUtils.degToRad(body.tilt);
  place.add(axis);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(body.size, 64, 40),
    new THREE.MeshStandardMaterial({ map: surfaceTexture(body.surface, maxAniso), roughness: 0.9, metalness: 0 }),
  );
  axis.add(mesh);
  body.mesh = mesh;
  body.glow = new THREE.Color(body.surface.palette[1]).multiplyScalar(0.5);
  mesh.userData.body = body;
  pickables.push(mesh);

  orbiters.push({ holder, rate: TAU / (ORBIT_SECONDS * Math.sqrt(body.periodDays)) });
  spinners.push({
    mesh,
    rate: (TAU / ((DAY_SECONDS * Math.abs(body.rotationHours)) / 24)) * Math.sign(body.rotationHours),
  });

  const line = new THREE.LineLoop(orbitLine(body.orbit), lineMaterial);
  line.rotation.z = orbitGroup.rotation.z;
  lineLayer.add(line);

  if (body.rings) axis.add(buildRings(body));

  if (body.moon) {
    const pivot = new THREE.Group();
    axis.add(pivot);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(body.moon.size, 40, 24),
      new THREE.MeshStandardMaterial({ map: surfaceTexture(body.moon.surface, maxAniso), roughness: 0.95, metalness: 0 }),
    );
    moon.position.x = body.moon.distance;
    pivot.add(moon);
    orbiters.push({ holder: pivot, rate: TAU / (ORBIT_SECONDS * Math.sqrt(body.moon.periodDays)) });
  }
}

/* --------------------------------------------------------------------- HUD */

const navEl = document.getElementById('nav');
const infoEl = document.getElementById('info');
const helpEl = document.getElementById('help');
const hoverEl = document.getElementById('hover');
const loadingEl = document.getElementById('loading');
const playEl = document.getElementById('play');
const speedEl = document.getElementById('speed');
const rateEl = document.getElementById('rate');
const orbitsEl = document.getElementById('orbits');
const backEl = document.getElementById('info-back');
const helpCloseEl = document.getElementById('help-close');

const fields = {};
for (const key of ['name', 'type', 'diameter', 'distance', 'period', 'day', 'moons', 'fact']) {
  fields[key] = document.getElementById(`info-${key}`);
}

const navButtons = bodies.map((body, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = body.name;
  button.setAttribute('aria-label', `${body.name}, key ${index + 1}`);
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => select(body));
  navEl.append(button);
  return button;
});

let playing = true;
let speed = 1;
let elapsed = 0;
let selected = null;
let hovered = null;
let helpOpen = false;
let helpReturn = null;

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

/* --------------------------------------------------------- camera movement */

const view = {
  object: null,
  direction: new THREE.Vector3(),
  distance: 0,
  fromPos: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  previous: new THREE.Vector3(),
  t: 0,
  flying: false,
};

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function beginFlight(object, direction, distance) {
  view.object = object;
  view.direction.copy(direction).normalize();
  view.distance = distance;
  view.fromPos.copy(camera.position);
  view.fromTarget.copy(controls.target);
  view.t = 0;
  view.flying = true;
  controls.enabled = false;
}

function updateCamera(dt) {
  if (view.flying) {
    view.t = Math.min(1, view.t + dt / FLIGHT_SECONDS);
    const k = easeInOut(view.t);
    const look = view.object ? view.object.getWorldPosition(tmpA) : tmpA.copy(ORIGIN);
    const destination = tmpB.copy(look).addScaledVector(view.direction, view.distance);
    camera.position.lerpVectors(view.fromPos, destination, k);
    controls.target.lerpVectors(view.fromTarget, look, k);
    if (view.t === 1) {
      view.flying = false;
      view.previous.copy(look);
      controls.enabled = true;
    }
    return;
  }
  if (!view.object) return;
  // Rigid follow: move camera and target by the body's world delta so the orbit offset survives.
  const point = view.object.getWorldPosition(tmpA);
  tmpB.subVectors(point, view.previous);
  camera.position.add(tmpB);
  controls.target.add(tmpB);
  view.previous.copy(point);
}

function select(body) {
  selected = body;
  const point = body.mesh.getWorldPosition(tmpA);
  tmpB.subVectors(camera.position, point);
  if (tmpB.lengthSq() < 1) tmpB.set(0.4, 0.3, 1);
  tmpB.normalize();
  tmpB.y = Math.max(tmpB.y, 0.18);
  beginFlight(body.mesh, tmpB, THREE.MathUtils.clamp(body.size * 6 + 4, 6, 96));
  for (const [key, element] of Object.entries(fields)) element.textContent = body[key];
  infoEl.classList.add('open');
  infoEl.inert = false;
  navButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(bodies[index] === body)));
  setHelp(false);
}

function clearSelection() {
  if (!selected) return;
  selected = null;
  beginFlight(null, tmpB.copy(OVERVIEW_POS).normalize(), OVERVIEW_POS.length());
  infoEl.classList.remove('open');
  infoEl.inert = true;
  navButtons.forEach((button) => button.setAttribute('aria-pressed', 'false'));
}

function togglePlay() {
  playing = !playing;
  playEl.textContent = playing ? 'Pause' : 'Play';
  playEl.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
  playEl.setAttribute('aria-pressed', String(playing));
}

function setHelp(open) {
  if (open === helpOpen) return;
  helpOpen = open;
  helpEl.classList.toggle('open', open);
  helpEl.inert = !open;
  if (open) {
    helpReturn = document.activeElement;
    helpCloseEl.focus();
  } else if (helpReturn instanceof HTMLElement) {
    helpReturn.focus();
    helpReturn = null;
  }
}

/* ---------------------------------------------------------------- pointer */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointerStart = { x: 0, y: 0 };

function toNdc(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
}

function pick() {
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.body : null;
}

function setHover(body) {
  if (hovered === body) return;
  if (hovered) {
    hovered.mesh.material.emissive?.setRGB(0, 0, 0);
    hovered.mesh.scale.setScalar(1);
  }
  hovered = body;
  if (body) {
    body.mesh.material.emissive?.copy(body.glow);
    body.mesh.scale.setScalar(1.06);
    hoverEl.textContent = body.name;
    hoverEl.hidden = false;
    canvas.style.cursor = 'pointer';
  } else {
    hoverEl.hidden = true;
    canvas.style.cursor = '';
  }
}

canvas.addEventListener('pointerdown', (event) => {
  pointerStart.x = event.clientX;
  pointerStart.y = event.clientY;
});

canvas.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;
  toNdc(event);
  setHover(pick());
  if (hovered) {
    hoverEl.style.left = `${event.clientX}px`;
    hoverEl.style.top = `${event.clientY}px`;
  }
});

canvas.addEventListener('pointerleave', () => setHover(null));

canvas.addEventListener('click', (event) => {
  if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) return;
  toNdc(event);
  const body = pick();
  if (body) select(body);
  else clearSelection();
});

playEl.addEventListener('click', togglePlay);

speedEl.addEventListener('input', () => {
  speed = Number(speedEl.value);
  rateEl.textContent = `${speed.toFixed(1)}×`;
});

orbitsEl.addEventListener('click', () => {
  const visible = orbitsEl.getAttribute('aria-pressed') !== 'true';
  orbitsEl.setAttribute('aria-pressed', String(visible));
  lineLayer.visible = visible;
});

backEl.addEventListener('click', clearSelection);
helpCloseEl.addEventListener('click', () => setHelp(false));

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'Escape') {
    if (helpOpen) setHelp(false);
    else clearSelection();
    return;
  }
  if (event.key >= '1' && event.key <= '9') {
    select(bodies[Number(event.key) - 1]);
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'r') clearSelection();
  else if (key === 'h') setHelp(!helpOpen);
  else if (event.code === 'Space') {
    event.preventDefault();
    togglePlay();
  }
});

/* ------------------------------------------------------------------- loop */

const clock = new THREE.Clock();
let firstFrame = true;

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  stars.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
}

function tick() {
  const dt = Math.min(clock.getDelta(), 0.1);
  elapsed += playing ? dt * speed : 0;
  for (const orbiter of orbiters) orbiter.holder.rotation.y = elapsed * orbiter.rate;
  for (const spinner of spinners) spinner.mesh.rotation.y = elapsed * spinner.rate;
  if (!REDUCED) stars.rotation.y += playing ? dt * 0.004 * Math.min(speed, 1) : 0;
  updateCamera(dt);
  controls.update();
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    loadingEl.classList.add('done');
  }
}

window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(tick);
