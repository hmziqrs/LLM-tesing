import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEG, SUN, MOON, PLANETS, INFO, INFO_ROWS } from './data.js';
import { createBodyTexture, createRingTexture, createDotTexture, createGlowTexture, makeRng } from './textures.js';

/* ---------------------------------------------------------------- DOM refs */

const dom = {
  mount: document.getElementById('scene-mount'),
  loading: document.getElementById('loading'),
  play: document.getElementById('play-toggle'),
  speed: document.getElementById('speed'),
  speedReadout: document.getElementById('speed-readout'),
  orbitToggle: document.getElementById('orbit-toggle'),
  nav: document.getElementById('quick-nav'),
  infoPanel: document.getElementById('info-panel'),
  infoName: document.getElementById('info-name'),
  infoFields: document.getElementById('info-fields'),
  infoFact: document.getElementById('info-fact'),
  infoClose: document.getElementById('info-close'),
  infoBack: document.getElementById('info-back'),
  help: document.getElementById('help'),
  hoverLabel: document.getElementById('hover-label'),
};

/* ---------------------------------------------------------------- renderer */

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
dom.mount.appendChild(renderer.domElement);

const canvas = renderer.domElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 3000);
camera.position.set(0, 75, 280);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 8;
controls.maxDistance = 420;
controls.enablePan = false;
controls.target.set(0, 0, 0);
controls.update();

scene.add(new THREE.PointLight(0xfff2dc, 2.0, 0, 0));
scene.add(new THREE.AmbientLight(0x223344, 0.35));

/* ---------------------------------------------------------------- star field */

const starMaterial = new THREE.ShaderMaterial({
  uniforms: {
    pointTexture: { value: createDotTexture() },
    sizeScale: { value: 400 },
  },
  vertexShader: `
    attribute float size;
    attribute vec3 color;
    uniform float sizeScale;
    varying vec3 vColor;
    void main() {
      vColor = color;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = max(1.0, size * (sizeScale / -mvPosition.z));
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform sampler2D pointTexture;
    varying vec3 vColor;
    void main() {
      vec4 texel = texture2D(pointTexture, gl_PointCoord);
      gl_FragColor = vec4(vColor, 1.0) * texel;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

function shuffle(values, rng) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = values[i];
    values[i] = values[j];
    values[j] = tmp;
  }
}

function buildStarField() {
  const COUNT = 5000;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const rng = makeRng(2025);

  const palette = [];
  for (let i = 0; i < 3500; i++) palette.push(new THREE.Color(0xffffff));
  for (let i = 0; i < 1000; i++) palette.push(new THREE.Color(0xcfe3ff));
  for (let i = 0; i < 500; i++) palette.push(new THREE.Color(0xffd9a0));
  shuffle(palette, rng);

  const sizeValues = new Float32Array(COUNT);
  let cursor = 0;
  for (let i = 0; i < 3000; i++) sizeValues[cursor++] = 0.6 + 0.3 * rng();
  for (let i = 0; i < 1500; i++) sizeValues[cursor++] = 1.0 + 0.4 * rng();
  for (let i = 0; i < 500; i++) sizeValues[cursor++] = 1.6 + 0.6 * rng();
  shuffle(sizeValues, rng);

  for (let i = 0; i < COUNT; i++) {
    const z = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const s = Math.sqrt(1 - z * z);
    const radius = 300 + 600 * rng();
    positions[i * 3] = Math.cos(phi) * s * radius;
    positions[i * 3 + 1] = z * radius;
    positions[i * 3 + 2] = Math.sin(phi) * s * radius;
    const color = palette[i];
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
    sizes[i] = sizeValues[i];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  return new THREE.Points(geometry, starMaterial);
}

const starGroup = new THREE.Group();
starGroup.add(buildStarField());
scene.add(starGroup);

/* ---------------------------------------------------------------- bodies */

const bodies = [];
const planets = [];
const orbitLines = [];
const hoverTargets = [];

function addBody(entry) {
  entry.mesh.userData.bodyIndex = bodies.length;
  bodies.push(entry);
  hoverTargets.push(entry.mesh);
}

const sunMaterial = new THREE.MeshStandardMaterial({
  map: createBodyTexture('Sun', SUN.seed),
  roughness: 0.95,
  metalness: 0,
});
sunMaterial.emissive.setHex(0xffb84d);
sunMaterial.emissiveMap = sunMaterial.map;

const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, 64, 32), sunMaterial);
sunMesh.name = SUN.name;
scene.add(sunMesh);
addBody({ name: SUN.name, mesh: sunMesh, radius: SUN.radius, emissive: 0xffb84d });

const glowTexture = createGlowTexture();
for (const [size, opacity] of [[30, 0.35], [21, 0.5]]) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xffcf8a,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  sprite.scale.set(size, size, 1);
  scene.add(sprite);
}

const orbitLineMaterial = new THREE.LineBasicMaterial({
  color: 0x67e8f9,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
});

let moonPivot = null;

for (const planet of PLANETS) {
  const plane = new THREE.Group();
  plane.rotation.x = planet.inclination * DEG;
  scene.add(plane);

  const points = [];
  for (let i = 0; i < 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * planet.orbitRadius, 0, -Math.sin(a) * planet.orbitRadius));
  }
  const orbitLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), orbitLineMaterial);
  plane.add(orbitLine);
  orbitLines.push(orbitLine);

  const pivot = new THREE.Group();
  const anchor = new THREE.Group();
  anchor.position.set(planet.orbitRadius, 0, 0);

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = planet.tilt * DEG;

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(planet.radius, 64, 32),
    new THREE.MeshStandardMaterial({
      map: createBodyTexture(planet.name, planet.seed),
      roughness: 0.95,
      metalness: 0,
    }),
  );
  mesh.name = planet.name;
  tiltGroup.add(mesh);

  if (planet.name === 'Saturn') {
    const inner = planet.radius * 1.35;
    const outer = planet.radius * 2.3;
    const ringGeometry = new THREE.RingGeometry(inner, outer, 256, 1);
    const ringPosition = ringGeometry.attributes.position;
    const ringUv = ringGeometry.attributes.uv;
    for (let i = 0; i < ringPosition.count; i++) {
      const x = ringPosition.getX(i);
      const y = ringPosition.getY(i);
      const r = Math.sqrt(x * x + y * y);
      ringUv.setXY(i, (r - inner) / (outer - inner), 0.5);
    }
    ringUv.needsUpdate = true;
    const ring = new THREE.Mesh(ringGeometry, new THREE.MeshStandardMaterial({
      map: createRingTexture(planet.seed),
      roughness: 0.95,
      metalness: 0,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    }));
    ring.rotation.x = -Math.PI / 2;
    tiltGroup.add(ring);
  }

  pivot.add(anchor);
  anchor.add(tiltGroup);
  plane.add(pivot);

  if (planet.name === 'Earth') {
    moonPivot = new THREE.Group();
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(MOON.radius, 48, 24),
      new THREE.MeshStandardMaterial({
        map: createBodyTexture('Moon', MOON.seed),
        roughness: 0.95,
        metalness: 0,
      }),
    );
    moonMesh.name = MOON.name;
    moonMesh.position.set(MOON.orbitRadius, 0, 0);
    moonPivot.add(moonMesh);
    anchor.add(moonPivot);
  }

  planets.push({ ...planet, pivot, anchor, mesh });
  addBody({ name: planet.name, mesh, radius: planet.radius, emissive: 0x000000 });
}

/* ---------------------------------------------------------------- simulation state */

let simTime = 0;
let playing = true;
let speed = 1;
let selected = -1;
let hovered = null;
let flight = null;
let follow = null;
let helpOpen = false;
let sheetOpen = false;
let interactUntil = 0;
let started = false;

const clock = new THREE.Clock();

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduceMotion = motionQuery.matches;
motionQuery.addEventListener('change', (event) => {
  reduceMotion = event.matches;
});

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();
const tmpD = new THREE.Vector3();

function updateBodies(t) {
  sunMesh.rotation.y = (t / SUN.spin) * Math.PI * 2;
  for (const planet of planets) {
    const theta = planet.initialAngle * DEG + (t / planet.period) * Math.PI * 2;
    planet.pivot.rotation.y = theta;
    planet.anchor.rotation.y = -theta;
    planet.mesh.rotation.y = (t / planet.spin) * Math.PI * 2 * (planet.retrograde ? -1 : 1);
  }
  moonPivot.rotation.y = MOON.initialAngle * DEG + (t / MOON.period) * Math.PI * 2;
  starGroup.rotation.y = reduceMotion ? 0 : t * 0.002;
}

/* ---------------------------------------------------------------- camera flight */

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function startFlight(config) {
  follow = null;
  flight = {
    ...config,
    elapsed: 0,
    duration: reduceMotion ? 0.2 : 1.0,
  };
  controls.enabled = false;
}

function updateFlight(delta) {
  flight.elapsed += delta;
  const t = Math.min(1, flight.elapsed / flight.duration);
  const e = easeInOutCubic(t);

  if (flight.bodyIndex !== undefined) {
    const body = bodies[flight.bodyIndex];
    body.mesh.getWorldPosition(tmpA);
    tmpB.copy(flight.dir).multiplyScalar(flight.endDistance).add(tmpA);
    tmpC.copy(tmpA);
  } else {
    tmpB.copy(flight.toPos);
    tmpC.copy(flight.toTarget);
  }

  camera.position.copy(flight.fromPos).lerp(tmpB, e);
  tmpD.copy(flight.fromTarget).lerp(tmpC, e);
  controls.target.copy(tmpD);
  camera.lookAt(tmpD);

  if (t >= 1) {
    const finished = flight;
    flight = null;
    controls.enabled = true;
    if (finished.followAfter) {
      const body = bodies[finished.bodyIndex];
      body.mesh.getWorldPosition(tmpA);
      follow = { index: finished.bodyIndex, prev: tmpA.clone() };
    }
  }
}

function updateFollow() {
  const body = bodies[follow.index];
  body.mesh.getWorldPosition(tmpA);
  tmpB.copy(tmpA).sub(follow.prev);
  camera.position.add(tmpB);
  controls.target.copy(tmpA);
  follow.prev.copy(tmpA);
}

function focusBody(index) {
  const body = bodies[index];
  body.mesh.getWorldPosition(tmpA);
  const dir = camera.position.clone().sub(tmpA);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0.3, 1);
  dir.normalize();
  startFlight({
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    dir,
    endDistance: index === 0 ? 30 : Math.max(6 * body.radius, 6),
    bodyIndex: index,
    followAfter: true,
  });
  selected = index;
  updateNav();
  openInfo(index);
}

function resetToOverview() {
  selected = -1;
  updateNav();
  closeInfo();
  startFlight({
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPos: new THREE.Vector3(0, 75, 280),
    toTarget: new THREE.Vector3(0, 0, 0),
    followAfter: false,
  });
}

/* ---------------------------------------------------------------- info panel */

function openInfo(index) {
  const name = bodies[index].name;
  const info = INFO[name];
  dom.infoName.textContent = name;
  dom.infoFields.textContent = '';
  for (const [label, key] of INFO_ROWS) {
    const field = document.createElement('div');
    field.className = 'info-field';
    const term = document.createElement('dt');
    term.textContent = label;
    const value = document.createElement('dd');
    value.textContent = info[key];
    field.append(term, value);
    dom.infoFields.append(field);
  }
  dom.infoFact.textContent = info.fact;
  dom.infoPanel.hidden = false;
  sheetOpen = true;
  document.body.classList.add('sheet-open');
  measureSheet();
}

function closeInfo() {
  if (dom.infoPanel.hidden) return;
  dom.infoPanel.hidden = true;
  sheetOpen = false;
  document.body.classList.remove('sheet-open');
}

function measureSheet() {
  if (!sheetOpen) return;
  document.body.style.setProperty('--sheet-height', `${dom.infoPanel.offsetHeight}px`);
}

/* ---------------------------------------------------------------- navigation */

const navButtons = [];
for (let i = 0; i < bodies.length; i++) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nav-btn';
  button.textContent = bodies[i].name;
  button.setAttribute('aria-label', bodies[i].name);
  button.addEventListener('click', () => focusBody(i));
  dom.nav.append(button);
  navButtons.push(button);
}

function updateNav() {
  navButtons.forEach((button, i) => {
    button.classList.toggle('selected', i === selected);
  });
}

/* ---------------------------------------------------------------- hover */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function setHovered(entry) {
  if (hovered === entry) return;
  if (hovered) {
    hovered.mesh.scale.setScalar(1);
    hovered.mesh.material.emissive.setHex(hovered.emissive);
  }
  hovered = entry;
  if (hovered) {
    hovered.mesh.scale.setScalar(1.06);
    hovered.mesh.material.emissive.setHex(0x1e3a44);
    dom.hoverLabel.textContent = hovered.name;
    dom.hoverLabel.hidden = false;
    canvas.style.cursor = 'pointer';
  } else {
    dom.hoverLabel.hidden = true;
    canvas.style.cursor = '';
  }
}

function pick(x, y) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hoverTargets, false);
  return hits.length > 0 ? bodies[hits[0].object.userData.bodyIndex] : null;
}

let pointerDown = false;
let dragMoved = false;
let downX = 0;
let downY = 0;
let pointerOnCanvas = false;
let pointerX = 0;
let pointerY = 0;

function noteInteraction() {
  interactUntil = performance.now() + 1500;
}

function updateHover() {
  if (!pointerOnCanvas) {
    setHovered(null);
    return;
  }
  setHovered(pick(pointerX, pointerY));
  if (hovered) {
    dom.hoverLabel.style.transform = `translate(${pointerX + 12}px, ${pointerY + 12}px)`;
  }
}

canvas.addEventListener('pointerdown', (event) => {
  pointerDown = true;
  dragMoved = false;
  downX = event.clientX;
  downY = event.clientY;
});

window.addEventListener('pointermove', (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
  pointerOnCanvas = event.target === canvas;
  if (pointerDown) {
    const dx = event.clientX - downX;
    const dy = event.clientY - downY;
    if (dx * dx + dy * dy >= 25) dragMoved = true;
    if (dragMoved) noteInteraction();
  }
  updateHover();
});

window.addEventListener('pointerup', (event) => {
  if (!pointerDown) return;
  pointerDown = false;
  if (event.pointerType !== 'mouse') {
    pointerOnCanvas = false;
    updateHover();
  }
  if (dragMoved) {
    noteInteraction();
    return;
  }
  if (event.target !== canvas) return;
  const dx = event.clientX - downX;
  const dy = event.clientY - downY;
  if (dx * dx + dy * dy >= 25) return;
  const hit = pick(event.clientX, event.clientY);
  if (hit) focusBody(hit.mesh.userData.bodyIndex);
  else resetToOverview();
});

document.addEventListener('pointerleave', () => {
  pointerOnCanvas = false;
  updateHover();
});

canvas.addEventListener('wheel', () => {
  noteInteraction();
}, { passive: true });

/* ---------------------------------------------------------------- HUD wiring */

function setPlaying(next) {
  playing = next;
  dom.play.textContent = playing ? 'Pause' : 'Play';
  dom.play.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
}

dom.play.addEventListener('click', () => setPlaying(!playing));

dom.speed.addEventListener('input', () => {
  speed = Number(dom.speed.value);
  dom.speedReadout.textContent = `${speed.toFixed(1)}×`;
});

dom.orbitToggle.addEventListener('change', () => {
  for (const line of orbitLines) line.visible = dom.orbitToggle.checked;
});

dom.infoClose.addEventListener('click', closeInfo);
dom.infoBack.addEventListener('click', resetToOverview);

function setHelp(next) {
  helpOpen = next;
  dom.help.hidden = !helpOpen;
}

/* ---------------------------------------------------------------- keyboard */

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) setPlaying(!playing);
    return;
  }
  if (event.key >= '1' && event.key <= '9') {
    focusBody(Number(event.key) - 1);
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    resetToOverview();
    return;
  }
  if (event.key === 'h' || event.key === 'H') {
    setHelp(!helpOpen);
    return;
  }
  if (event.key === 'Escape') {
    if (helpOpen) setHelp(false);
    else resetToOverview();
  }
});

/* ---------------------------------------------------------------- resize */

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  starMaterial.uniforms.sizeScale.value = canvas.height * 0.5;
  measureSheet();
}

window.addEventListener('resize', onResize);
starMaterial.uniforms.sizeScale.value = canvas.height * 0.5;

/* ---------------------------------------------------------------- main loop */

function tick() {
  requestAnimationFrame(tick);

  const delta = clock.getDelta();
  if (playing) simTime += delta * speed;
  updateBodies(simTime);

  if (flight) {
    controls.update();
    updateFlight(delta);
  } else if (follow) {
    if (performance.now() < interactUntil) controls.update();
    updateFollow();
  } else if (performance.now() < interactUntil) {
    controls.update();
  }

  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  updateHover();
  renderer.render(scene, camera);

  if (!started) {
    started = true;
    window.setTimeout(() => {
      dom.loading.classList.add('fade-out');
      window.setTimeout(() => dom.loading.remove(), 400);
    }, 300);
  }
}

tick();
