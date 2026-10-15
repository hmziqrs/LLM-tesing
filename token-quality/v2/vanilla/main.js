// ORBITAL — interactive 3D solar system.
// Scene, bodies, camera behaviour and HUD wiring. Textures live in textures.js.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createBodyTexture,
  createRingTexture,
  createStarTexture,
  createGlowTexture,
} from './textures.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const INITIAL_CAMERA = new THREE.Vector3(0, 75, 280);
const ORIGIN = new THREE.Vector3(0, 0, 0);

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const SHEET_QUERY = window.matchMedia('(max-width: 700px)');
let reducedMotion = REDUCED_MOTION.matches;

// ---------------------------------------------------------------- data

const BODIES = [
  { key: 'sun', name: 'Sun', radius: 9.0, orbit: 0, inclination: 0, initialAngle: 0, period: 0, spin: 60, retrograde: false, axialTilt: 0, seed: 101 },
  { key: 'mercury', name: 'Mercury', radius: 0.8, orbit: 18, inclination: 5.5, initialAngle: 20, period: 9, spin: 40, retrograde: false, axialTilt: 0, seed: 102 },
  { key: 'venus', name: 'Venus', radius: 1.5, orbit: 24, inclination: 3.0, initialAngle: 65, period: 14, spin: 55, retrograde: true, axialTilt: 177.4, seed: 103 },
  { key: 'earth', name: 'Earth', radius: 1.6, orbit: 31, inclination: 1.5, initialAngle: 110, period: 18, spin: 12, retrograde: false, axialTilt: 23.4, seed: 104 },
  { key: 'mars', name: 'Mars', radius: 1.1, orbit: 38, inclination: 2.5, initialAngle: 155, period: 24, spin: 12.5, retrograde: false, axialTilt: 25.2, seed: 105 },
  { key: 'jupiter', name: 'Jupiter', radius: 4.2, orbit: 55, inclination: 2.0, initialAngle: 205, period: 42, spin: 6, retrograde: false, axialTilt: 3.1, seed: 106 },
  { key: 'saturn', name: 'Saturn', radius: 3.6, orbit: 72, inclination: 2.5, initialAngle: 255, period: 60, spin: 7, retrograde: false, axialTilt: 26.7, seed: 107 },
  { key: 'uranus', name: 'Uranus', radius: 2.4, orbit: 90, inclination: 1.5, initialAngle: 300, period: 84, spin: 8, retrograde: true, axialTilt: 97.8, seed: 108 },
  { key: 'neptune', name: 'Neptune', radius: 2.3, orbit: 108, inclination: 2.0, initialAngle: 340, period: 105, spin: 8, retrograde: false, axialTilt: 28.3, seed: 109 },
];

const MOON = { key: 'moon', name: 'Moon', radius: 0.45, orbit: 3.2, initialAngle: 90, period: 10, seed: 110 };

const INFO = {
  sun: { type: 'Star', diameter: '1,392,700 km', distance: '—', period: '—', day: '25.4 days', moons: '—', fact: "Contains 99.86% of the Solar System's mass." },
  mercury: { type: 'Terrestrial', diameter: '4,879 km', distance: '0.39 AU', period: '88 days', day: '58.6 days', moons: '0', fact: 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.' },
  venus: { type: 'Terrestrial', diameter: '12,104 km', distance: '0.72 AU', period: '224.7 days', day: '243 days (retrograde)', moons: '0', fact: 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.' },
  earth: { type: 'Terrestrial', diameter: '12,756 km', distance: '1.00 AU', period: '365.25 days', day: '23.9 hours', moons: '1', fact: 'The only world known to host life.' },
  mars: { type: 'Terrestrial', diameter: '6,792 km', distance: '1.52 AU', period: '687 days', day: '24.6 hours', moons: '2', fact: 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.' },
  jupiter: { type: 'Gas giant', diameter: '142,984 km', distance: '5.20 AU', period: '11.86 years', day: '9.9 hours', moons: '95', fact: 'The Great Red Spot is a storm wider than Earth.' },
  saturn: { type: 'Gas giant', diameter: '120,536 km', distance: '9.58 AU', period: '29.4 years', day: '10.7 hours', moons: '274', fact: 'Its rings span about 280,000 km but average only tens of metres thick.' },
  uranus: { type: 'Ice giant', diameter: '51,118 km', distance: '19.2 AU', period: '84 years', day: '17.2 hours (retrograde)', moons: '28', fact: 'It rotates on its side, probably after an ancient collision.' },
  neptune: { type: 'Ice giant', diameter: '49,528 km', distance: '30.05 AU', period: '164.8 years', day: '16.1 hours', moons: '16', fact: 'The windiest planet — gusts reach about 2,000 km/h.' },
};

const FIELD_LABELS = ['TYPE', 'DIAMETER', 'DISTANCE FROM SUN', 'ORBITAL PERIOD', 'DAY LENGTH', 'MOONS'];
const FIELD_KEYS = ['type', 'diameter', 'distance', 'period', 'day', 'moons'];

// ---------------------------------------------------------------- renderer

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 3000);
camera.position.copy(INITIAL_CAMERA);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(ORIGIN);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 420;
controls.enablePan = false;
controls.update();

const sunLight = new THREE.PointLight(0xfff2dc, 2.0, 0, 0);
scene.add(sunLight);
scene.add(new THREE.AmbientLight(0x223344, 0.35));

// ---------------------------------------------------------------- bodies

const bodyByKey = new Map();
const selectable = [];

for (const body of BODIES) {
  const texture = createBodyTexture(body.key, body.seed);
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0 });
  if (body.key === 'sun') {
    material.emissive = new THREE.Color(0xffb84d);
    material.emissiveMap = texture;
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(body.radius, 64, 32), material);
  mesh.userData.body = body;
  mesh.userData.baseEmissive = material.emissive.clone();
  scene.add(mesh);

  body.mesh = mesh;
  body.position = new THREE.Vector3();
  body.tiltQuat = new THREE.Quaternion().setFromAxisAngle(AXIS_Z, body.axialTilt * DEG);
  body.inclQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), body.inclination * DEG);
  body.angle0 = body.initialAngle * DEG;
  bodyByKey.set(body.key, body);
  selectable.push(mesh);
}

const moonTexture = createBodyTexture(MOON.key, MOON.seed);
const moonMaterial = new THREE.MeshStandardMaterial({ map: moonTexture, roughness: 0.95, metalness: 0 });
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(MOON.radius, 64, 32), moonMaterial);
moonMesh.userData.baseEmissive = moonMaterial.emissive.clone();
scene.add(moonMesh);
MOON.angle0 = MOON.initialAngle * DEG;

// Saturn's rings, in the planet's equatorial plane.
const saturn = bodyByKey.get('saturn');
const ringInner = saturn.radius * 1.35;
const ringOuter = saturn.radius * 2.30;
const ringGeometry = new THREE.RingGeometry(ringInner, ringOuter, 128, 1);
{
  const positions = ringGeometry.attributes.position;
  const uvs = ringGeometry.attributes.uv;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    vertex.fromBufferAttribute(positions, i);
    const radius = Math.hypot(vertex.x, vertex.y);
    const angle = Math.atan2(vertex.y, vertex.x);
    uvs.setXY(i, (radius - ringInner) / (ringOuter - ringInner), angle / TAU + 0.5);
  }
  uvs.needsUpdate = true;
}
const ringMaterial = new THREE.MeshStandardMaterial({
  map: createRingTexture(),
  roughness: 0.95,
  metalness: 0,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
});
// A dim self-lit floor keeps the rings readable while the ring plane crosses the light.
ringMaterial.emissive = new THREE.Color(0x6a6152);
ringMaterial.emissiveMap = ringMaterial.map;
const rings = new THREE.Mesh(ringGeometry, ringMaterial);
rings.rotation.x = -Math.PI / 2;
saturn.mesh.add(rings);

// Orbit lines.
const orbitGroup = new THREE.Group();
for (const body of BODIES) {
  if (!body.orbit) continue;
  const points = [];
  for (let i = 0; i < 256; i++) {
    const angle = (i / 256) * TAU;
    points.push(new THREE.Vector3(Math.cos(angle) * body.orbit, 0, -Math.sin(angle) * body.orbit));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x54657f, transparent: true, opacity: 0.45 });
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.x = body.inclination * DEG;
  orbitGroup.add(line);
}
scene.add(orbitGroup);

// ---------------------------------------------------------------- stars

const STAR_COUNT = 5000;
const starPositions = new Float32Array(STAR_COUNT * 3);
const starColors = new Float32Array(STAR_COUNT * 3);
const starSizes = new Float32Array(STAR_COUNT);

{
  let state = 0x5eed >>> 0;
  const random = () => {
    state = state ^ (state << 13); state >>>= 0;
    state = state ^ (state >>> 17);
    state = state ^ (state << 5); state >>>= 0;
    return state / 4294967296;
  };
  const white = new THREE.Color(0xffffff);
  const blue = new THREE.Color(0xcfe3ff);
  const warm = new THREE.Color(0xffd9a0);
  const minR = 300;
  const maxR = 900;
  for (let i = 0; i < STAR_COUNT; i++) {
    const z = 1 - 2 * random();
    const phi = TAU * random();
    const ring = Math.sqrt(1 - z * z);
    const radius = Math.cbrt(minR ** 3 + random() * (maxR ** 3 - minR ** 3));
    starPositions[i * 3] = ring * Math.cos(phi) * radius;
    starPositions[i * 3 + 1] = z * radius;
    starPositions[i * 3 + 2] = ring * Math.sin(phi) * radius;

    const colorRoll = random();
    const color = colorRoll < 0.7 ? white : colorRoll < 0.9 ? blue : warm;
    starColors[i * 3] = color.r;
    starColors[i * 3 + 1] = color.g;
    starColors[i * 3 + 2] = color.b;

    const sizeRoll = random();
    starSizes[i] = sizeRoll < 0.6
      ? 0.6 + random() * 0.3
      : sizeRoll < 0.9
        ? 1.0 + random() * 0.4
        : 1.6 + random() * 0.6;
  }
}

const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
starGeometry.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));

const starMaterial = new THREE.PointsMaterial({
  size: 1,
  sizeAttenuation: true,
  map: createStarTexture(),
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
starMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uMaxSize = { value: 4 * renderer.getPixelRatio() };
  shader.vertexShader = 'attribute float aSize;\nuniform float uMaxSize;\n' + shader.vertexShader
    .replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;')
    .replace('gl_PointSize *= ( scale / - mvPosition.z );', 'gl_PointSize = min( gl_PointSize * ( scale / - mvPosition.z ), uMaxSize );');
  starMaterial.userData.shader = shader;
};

const starfield = new THREE.Group();
starfield.add(new THREE.Points(starGeometry, starMaterial));
scene.add(starfield);

// ---------------------------------------------------------------- sun glow

const glowTexture = createGlowTexture();
const glowWide = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture,
  color: 0xffcf8a,
  blending: THREE.AdditiveBlending,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
}));
glowWide.scale.set(30, 30, 1);
const glowTight = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture,
  color: 0xffcf8a,
  blending: THREE.AdditiveBlending,
  transparent: true,
  opacity: 0.5,
  depthWrite: false,
}));
glowTight.scale.set(21, 21, 1);
scene.add(glowWide, glowTight);

// ---------------------------------------------------------------- hud

const dom = {
  loading: document.getElementById('loading'),
  nav: document.getElementById('nav'),
  playPause: document.getElementById('play-pause'),
  speed: document.getElementById('speed'),
  speedReadout: document.getElementById('speed-readout'),
  orbitToggle: document.getElementById('orbit-toggle'),
  infoPanel: document.getElementById('info-panel'),
  infoName: document.getElementById('info-name'),
  infoFields: document.getElementById('info-fields'),
  infoFact: document.getElementById('info-fact'),
  infoClose: document.getElementById('info-close'),
  infoBack: document.getElementById('info-back'),
  help: document.getElementById('help'),
  hoverLabel: document.getElementById('hover-label'),
  topBar: document.querySelector('.hud-top'),
  bottomBar: document.querySelector('.hud-bottom'),
};

const navButtons = new Map();
for (const button of dom.nav.querySelectorAll('button')) {
  navButtons.set(button.dataset.body, button);
}

const fieldValues = new Map();
for (let i = 0; i < FIELD_LABELS.length; i++) {
  const row = document.createElement('div');
  row.className = 'info-row';
  const label = document.createElement('dt');
  label.textContent = FIELD_LABELS[i];
  const value = document.createElement('dd');
  row.append(label, value);
  dom.infoFields.append(row);
  fieldValues.set(FIELD_KEYS[i], value);
}

function showInfo(body) {
  const info = INFO[body.key];
  dom.infoName.textContent = body.name;
  for (const key of FIELD_KEYS) fieldValues.get(key).textContent = info[key];
  dom.infoFact.textContent = info.fact;
  dom.infoPanel.classList.add('open');
  updateSheetState();
}

function hideInfo() {
  dom.infoPanel.classList.remove('open');
  updateSheetState();
}

function setNavActive(key) {
  for (const [navKey, button] of navButtons) {
    button.classList.toggle('active', navKey === key);
  }
}

function updateSheetState() {
  const open = dom.infoPanel.classList.contains('open');
  document.body.classList.toggle('sheet-open', open && SHEET_QUERY.matches);
  layoutVars();
}

function layoutVars() {
  const root = document.documentElement.style;
  root.setProperty('--top-h', dom.topBar.offsetHeight + 'px');
  root.setProperty('--bottom-h', dom.bottomBar.offsetHeight + 'px');
  root.setProperty('--sheet-h', document.body.classList.contains('sheet-open') ? dom.infoPanel.offsetHeight + 'px' : '0px');
}

// ---------------------------------------------------------------- state

const clock = new THREE.Clock();
let simTime = 0;
let speed = 1;
let playing = true;
let focused = null;
let hovered = null;
let flight = null;
let helpOpen = false;
let firstFrame = true;

const followPrev = new THREE.Vector3();
const flightDir = new THREE.Vector3();
const scratch = new THREE.Vector3();
const spinQuat = new THREE.Quaternion();
const pointerNdc = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const pointer = { active: false, id: -1, x: 0, y: 0, lastX: 0, lastY: 0, moved: 0 };

// ---------------------------------------------------------------- simulation

function updateBodies() {
  for (const body of BODIES) {
    if (body.orbit > 0) {
      const angle = body.angle0 + TAU * (simTime / body.period);
      scratch.set(Math.cos(angle) * body.orbit, 0, -Math.sin(angle) * body.orbit);
      scratch.applyQuaternion(body.inclQuat);
      body.position.copy(scratch);
      body.mesh.position.copy(scratch);
    }
    const spinAngle = (body.retrograde ? -1 : 1) * TAU * (simTime / body.spin);
    spinQuat.setFromAxisAngle(AXIS_Y, spinAngle);
    body.mesh.quaternion.copy(body.tiltQuat).multiply(spinQuat);
  }

  const moonAngle = MOON.angle0 + TAU * (simTime / MOON.period);
  scratch.set(Math.cos(moonAngle) * MOON.orbit, 0, -Math.sin(moonAngle) * MOON.orbit);
  scratch.add(bodyByKey.get('earth').position);
  moonMesh.position.copy(scratch);
  moonMesh.rotation.y = moonAngle - Math.PI / 2;
}

// ---------------------------------------------------------------- camera

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function startFlight(body) {
  flightDir.copy(camera.position).sub(controls.target);
  if (flightDir.lengthSq() === 0) flightDir.set(0, 0.26, 0.97);
  flightDir.normalize();
  if (body && body.orbit > 0) {
    // Arrive on the sunlit side so the body reads well on arrival.
    scratch.copy(ORIGIN).sub(body.position).normalize();
    if (flightDir.dot(scratch) < 0.15) flightDir.lerp(scratch, 0.75).normalize();
  }
  const distance = body ? (body.key === 'sun' ? 30 : Math.max(6 * body.radius, 6)) : 0;
  // Keep the specified end distance reachable for small bodies.
  controls.minDistance = body ? Math.min(8, distance) : 8;
  const toCamera = body
    ? body.position.clone().addScaledVector(flightDir, distance)
    : INITIAL_CAMERA.clone();
  flight = {
    body,
    distance,
    fromCamera: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toCamera,
    start: performance.now(),
    duration: reducedMotion ? 200 : 1000,
  };
  focused = null;
  controls.enabled = false;
}

function updateFlight() {
  if (!flight) return;
  const t = Math.min(1, (performance.now() - flight.start) / flight.duration);
  const eased = easeInOutCubic(t);
  if (flight.body) {
    flight.toCamera.copy(flight.body.position).addScaledVector(flightDir, flight.distance);
  }
  camera.position.lerpVectors(flight.fromCamera, flight.toCamera, eased);
  controls.target.lerpVectors(flight.fromTarget, flight.body ? flight.body.position : ORIGIN, eased);
  if (t >= 1) {
    const body = flight.body;
    flight = null;
    controls.enabled = true;
    focused = body;
    if (body) followPrev.copy(body.position);
  }
}

function updateFollow() {
  if (!focused || flight) return;
  scratch.copy(focused.position).sub(followPrev);
  camera.position.add(scratch);
  controls.target.add(scratch);
  followPrev.copy(focused.position);
}

function focusBody(body) {
  startFlight(body);
  showInfo(body);
  setNavActive(body.key);
}

function goOverview() {
  startFlight(null);
  hideInfo();
  setNavActive(null);
}

// ---------------------------------------------------------------- picking

function pick(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(selectable, false);
  return hits.length ? hits[0].object.userData.body : null;
}

function setHovered(body) {
  if (hovered === body) return;
  if (hovered) {
    hovered.mesh.scale.setScalar(1);
    hovered.mesh.material.emissive.copy(hovered.mesh.userData.baseEmissive);
  }
  hovered = body;
  if (body) {
    body.mesh.scale.setScalar(1.06);
    body.mesh.material.emissive.set(0x1e3a44);
  }
  canvas.style.cursor = body ? 'pointer' : '';
  dom.hoverLabel.textContent = body ? body.name : '';
  dom.hoverLabel.classList.toggle('visible', Boolean(body));
}

function updateHover(clientX, clientY) {
  setHovered(pick(clientX, clientY));
  if (hovered) {
    dom.hoverLabel.style.left = clientX + 12 + 'px';
    dom.hoverLabel.style.top = clientY + 12 + 'px';
  }
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  pointer.active = true;
  pointer.id = event.pointerId;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.lastX = event.clientX;
  pointer.lastY = event.clientY;
  pointer.moved = 0;
});

window.addEventListener('pointermove', (event) => {
  if (pointer.active && event.pointerId === pointer.id) {
    pointer.moved += Math.hypot(event.clientX - pointer.lastX, event.clientY - pointer.lastY);
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    setHovered(null);
    return;
  }
  if (event.target === canvas) updateHover(event.clientX, event.clientY);
  else setHovered(null);
});

window.addEventListener('pointerup', (event) => {
  if (!pointer.active || event.pointerId !== pointer.id) return;
  pointer.active = false;
  if (pointer.moved < 5) {
    const body = pick(event.clientX, event.clientY);
    if (body) focusBody(body);
    else goOverview();
  }
  if (event.target === canvas) updateHover(event.clientX, event.clientY);
});

canvas.addEventListener('pointerleave', () => {
  if (!pointer.active) setHovered(null);
});

// ---------------------------------------------------------------- controls

function setPlaying(next) {
  playing = next;
  dom.playPause.textContent = playing ? 'Pause' : 'Play';
  dom.playPause.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

function setHelp(open) {
  helpOpen = open;
  dom.help.classList.toggle('open', open);
}

dom.playPause.addEventListener('click', () => setPlaying(!playing));

dom.speed.addEventListener('input', () => {
  speed = parseFloat(dom.speed.value);
  dom.speedReadout.textContent = speed.toFixed(1) + '×';
});

dom.orbitToggle.addEventListener('change', () => {
  orbitGroup.visible = dom.orbitToggle.checked;
});

for (const [key, button] of navButtons) {
  button.addEventListener('click', () => focusBody(bodyByKey.get(key)));
}

dom.infoClose.addEventListener('click', hideInfo);
dom.infoBack.addEventListener('click', goOverview);

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.code === 'Space') {
    event.preventDefault();
    setPlaying(!playing);
    return;
  }
  if (event.key === 'Escape') {
    if (helpOpen) setHelp(false);
    else goOverview();
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    goOverview();
    return;
  }
  if (event.key === 'h' || event.key === 'H') {
    setHelp(!helpOpen);
    return;
  }
  if (event.key >= '1' && event.key <= '9') {
    const body = BODIES[Number(event.key) - 1];
    if (body) focusBody(body);
  }
});

REDUCED_MOTION.addEventListener('change', (event) => {
  reducedMotion = event.matches;
});

SHEET_QUERY.addEventListener('change', () => updateSheetState());

// ---------------------------------------------------------------- resize

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (starMaterial.userData.shader) {
    starMaterial.userData.shader.uniforms.uMaxSize.value = 4 * renderer.getPixelRatio();
  }
  layoutVars();
}

window.addEventListener('resize', onResize);

// ---------------------------------------------------------------- startup

// Textures above were generated synchronously; nothing is painted until they exist.
showInfo(bodyByKey.get('sun'));
hideInfo();
layoutVars();
updateBodies();

renderer.setAnimationLoop(() => {
  const delta = clock.getDelta();
  if (playing) simTime += delta * speed;

  updateBodies();
  if (!reducedMotion) starfield.rotation.y = simTime * 0.002;
  updateFlight();
  updateFollow();
  if (!flight) controls.update();

  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    window.setTimeout(() => dom.loading.classList.add('done'), 300);
  }
});
