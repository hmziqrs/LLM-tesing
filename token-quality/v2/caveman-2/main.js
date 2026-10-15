// ORBITAL — scene setup, HUD wiring, interaction, animation loop.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SUN, PLANETS, MOON, INFO } from './data.js';
import {
  createBodyCanvas,
  createRingCanvas,
  createStarCanvas,
  createGlowCanvas,
  createTexture,
  mulberry32,
} from './textures.js';

const INITIAL_CAMERA = new THREE.Vector3(0, 75, 280);
const INITIAL_TARGET = new THREE.Vector3(0, 0, 0);
const STAR_COUNT = 5000;
const STAR_DRIFT_RATE = 0.002;
const NAV_BODIES = [SUN, ...PLANETS];
const INFO_ROWS = [
  ['TYPE', 'type'],
  ['DIAMETER', 'diameter'],
  ['DISTANCE FROM SUN', 'distance'],
  ['ORBITAL PERIOD', 'period'],
  ['DAY LENGTH', 'day'],
  ['MOONS', 'moons'],
];
const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const el = {
  canvas: document.getElementById('scene'),
  hoverLabel: document.getElementById('hoverLabel'),
  loading: document.getElementById('loading'),
  navPanel: document.getElementById('navPanel'),
  pauseBtn: document.getElementById('pauseBtn'),
  speedSlider: document.getElementById('speedSlider'),
  speedValue: document.getElementById('speedValue'),
  orbitToggle: document.getElementById('orbitToggle'),
  infoPanel: document.getElementById('infoPanel'),
  infoName: document.getElementById('infoName'),
  infoFields: document.getElementById('infoFields'),
  infoFact: document.getElementById('infoFact'),
  infoClose: document.getElementById('infoClose'),
  infoBack: document.getElementById('infoBack'),
  helpOverlay: document.getElementById('helpOverlay'),
};

const state = {
  simTime: 0,
  speed: 1,
  paused: false,
  reducedMotion: reduceMotionQuery.matches,
  flight: null,
  follow: null,
  hovered: null,
  selected: null,
  helpOpen: false,
};

let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let clock = null;
let starGroup = null;
let starMaterial = null;
let moonRecord = null;
const records = new Map();
const orbitLineMeshes = [];
const raycastTargets = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const worldPosition = new THREE.Vector3();
let pointerDownX = 0;
let pointerDownY = 0;
let pointerActive = false;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createOrbitLine(radius) {
  const points = [];
  for (let i = 0; i < 256; i++) {
    const angle = (i / 256) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, -Math.sin(angle) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x44607a, transparent: true, opacity: 0.45 });
  return new THREE.LineLoop(geometry, material);
}

function createRingGeometry(inner, outer) {
  const geometry = new THREE.RingGeometry(inner, outer, 128, 4);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const radius = Math.sqrt(x * x + y * y);
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
  }
  uv.needsUpdate = true;
  return geometry;
}

function createBodyRecord(def) {
  const bodyGroup = new THREE.Group();
  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(def.tilt);
  bodyGroup.add(tiltGroup);

  const texture = createTexture(createBodyCanvas(def.kind, def.seed));
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0 });
  if (def.kind === 'sun') {
    material.emissive.set(0xffb84d);
    material.emissiveMap = texture;
  }

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 64, 48), material);
  mesh.userData.bodyName = def.name;
  tiltGroup.add(mesh);

  if (def.rings) {
    const inner = def.radius * def.rings.innerFactor;
    const outer = def.radius * def.rings.outerFactor;
    const ringMaterial = new THREE.MeshStandardMaterial({
      map: createTexture(createRingCanvas()),
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(createRingGeometry(inner, outer), ringMaterial);
    ringMesh.rotation.x = -Math.PI / 2;
    tiltGroup.add(ringMesh);
  }

  const record = { def, bodyGroup, tiltGroup, mesh, material, baseEmissive: material.emissive.clone() };
  records.set(def.name, record);
  if (def.selectable !== false) raycastTargets.push(mesh);
  return record;
}

function createGlowSprite(texture, size, opacity) {
  const material = new THREE.SpriteMaterial({
    map: texture,
    color: 0xffcf8a,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(size, size, 1);
  return sprite;
}

function buildBodies() {
  const sunRecord = createBodyRecord(SUN);
  scene.add(sunRecord.bodyGroup);
  const glowTexture = createTexture(createGlowCanvas());
  sunRecord.bodyGroup.add(createGlowSprite(glowTexture, 30, 0.35));
  sunRecord.bodyGroup.add(createGlowSprite(glowTexture, 21, 0.5));

  for (const planet of PLANETS) {
    const record = createBodyRecord(planet);
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.x = THREE.MathUtils.degToRad(planet.inclination);
    orbitGroup.add(record.bodyGroup);
    const orbitLine = createOrbitLine(planet.orbit);
    orbitGroup.add(orbitLine);
    orbitLineMeshes.push(orbitLine);
    scene.add(orbitGroup);
    if (planet.name === 'Earth') {
      moonRecord = createBodyRecord(MOON);
      record.bodyGroup.add(moonRecord.bodyGroup);
    }
  }
}

function buildStars() {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const rng = mulberry32(20251015);
  const white = new THREE.Color(0xffffff);
  const blue = new THREE.Color(0xcfe3ff);
  const warm = new THREE.Color(0xffd9a0);

  for (let i = 0; i < STAR_COUNT; i++) {
    const radius = 300 + rng() * 600;
    const theta = rng() * Math.PI * 2;
    const cosPhi = rng() * 2 - 1;
    const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
    positions[i * 3] = radius * sinPhi * Math.cos(theta);
    positions[i * 3 + 1] = radius * cosPhi;
    positions[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

    const colorRoll = rng();
    const color = colorRoll < 0.7 ? white : colorRoll < 0.9 ? blue : warm;
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;

    const sizeRoll = rng();
    if (sizeRoll < 0.6) sizes[i] = 0.6 + rng() * 0.3;
    else if (sizeRoll < 0.9) sizes[i] = 1.0 + rng() * 0.4;
    else sizes[i] = 1.6 + rng() * 0.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  starMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: createTexture(createStarCanvas()) },
      uScale: { value: 1 },
      uPixelRatio: { value: 1 },
    },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSize;
      uniform float uScale;
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (uScale / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      void main() {
        float alpha = texture2D(uMap, gl_PointCoord).a;
        if (alpha <= 0.001) discard;
        gl_FragColor = vec4(vColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  starGroup = new THREE.Group();
  starGroup.add(new THREE.Points(geometry, starMaterial));
  scene.add(starGroup);
}

function buildHud() {
  for (const def of NAV_BODIES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav-btn';
    button.textContent = def.name;
    button.setAttribute('aria-label', 'Focus ' + def.name);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => selectBody(def));
    el.navPanel.append(button);
  }

  el.pauseBtn.addEventListener('click', togglePause);

  el.speedSlider.addEventListener('input', () => {
    state.speed = parseFloat(el.speedSlider.value);
    el.speedValue.textContent = state.speed.toFixed(1) + '×';
  });

  el.orbitToggle.addEventListener('change', () => {
    for (const line of orbitLineMeshes) line.visible = el.orbitToggle.checked;
  });

  el.infoClose.addEventListener('click', closeInfo);
  el.infoBack.addEventListener('click', goToOverview);

  el.canvas.addEventListener('pointerdown', (event) => {
    pointerDownX = event.clientX;
    pointerDownY = event.clientY;
    pointerActive = true;
  });

  el.canvas.addEventListener('pointerup', (event) => {
    if (!pointerActive) return;
    pointerActive = false;
    const moved = Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY);
    if (moved >= 5) return;
    const hit = pickBody(event.clientX, event.clientY);
    if (hit) selectBody(hit);
    else if (!pickMoon(event.clientX, event.clientY)) goToOverview();
  });

  el.canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const hit = pickBody(event.clientX, event.clientY);
    applyHover(hit);
    if (hit) {
      el.hoverLabel.style.left = event.clientX + 12 + 'px';
      el.hoverLabel.style.top = event.clientY + 12 + 'px';
    }
  });

  el.canvas.addEventListener('pointerleave', () => applyHover(null));

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.code === 'Space') {
      event.preventDefault();
      togglePause();
      return;
    }
    if (event.key >= '1' && event.key <= '9') {
      selectBody(NAV_BODIES[Number(event.key) - 1]);
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'r') goToOverview();
    else if (key === 'h') toggleHelp();
    else if (event.key === 'Escape') {
      if (state.helpOpen) toggleHelp();
      else goToOverview();
    }
  });

  window.addEventListener('resize', onResize);
}

function updateCursorPosition(clientX, clientY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function pickBody(clientX, clientY) {
  updateCursorPosition(clientX, clientY);
  const hits = raycaster.intersectObjects(raycastTargets, false);
  if (hits.length === 0) return null;
  const name = hits[0].object.userData.bodyName;
  return NAV_BODIES.find((def) => def.name === name) || null;
}

function pickMoon(clientX, clientY) {
  if (!moonRecord) return false;
  updateCursorPosition(clientX, clientY);
  return raycaster.intersectObject(moonRecord.mesh, false).length > 0;
}

function applyHover(def) {
  if (state.hovered === def) return;
  if (state.hovered) {
    const previous = records.get(state.hovered.name);
    previous.tiltGroup.scale.setScalar(1);
    previous.material.emissive.copy(previous.baseEmissive);
    state.hovered = null;
  }
  if (def) {
    const record = records.get(def.name);
    record.tiltGroup.scale.setScalar(1.06);
    record.material.emissive.set(0x1e3a44);
    state.hovered = def;
    el.hoverLabel.textContent = def.name;
    el.hoverLabel.hidden = false;
    el.canvas.classList.add('is-hovering');
  } else {
    el.hoverLabel.hidden = true;
    el.canvas.classList.remove('is-hovering');
  }
}

function setActiveNav(def) {
  const buttons = el.navPanel.querySelectorAll('.nav-btn');
  NAV_BODIES.forEach((body, index) => {
    const active = def !== null && body.name === def.name;
    buttons[index].classList.toggle('is-active', active);
    buttons[index].setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function openInfo(def) {
  const info = INFO[def.name];
  el.infoName.textContent = def.name;
  el.infoFields.textContent = '';
  for (const [label, key] of INFO_ROWS) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = info[key];
    el.infoFields.append(dt, dd);
  }
  el.infoFact.textContent = info.fact;
  el.infoPanel.hidden = false;
  document.body.classList.add('info-open');
}

function closeInfo() {
  el.infoPanel.hidden = true;
  document.body.classList.remove('info-open');
}

function startFlight(options) {
  state.follow = null;
  state.flight = Object.assign({ t: 0, duration: state.reducedMotion ? 0.2 : 1.0 }, options);
}

function selectBody(def) {
  if (!def) return;
  const record = records.get(def.name);
  record.bodyGroup.getWorldPosition(worldPosition);
  const direction = camera.position.clone().sub(worldPosition);
  if (direction.lengthSq() < 1e-4) direction.set(0, 0.35, 1);
  direction.normalize();
  const endDistance = def.name === 'Sun' ? 30 : Math.max(6 * def.radius, 6);
  // Keep the specified end distance reachable for small bodies (Mercury, Mars).
  controls.minDistance = Math.min(8, endDistance);
  startFlight({
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    body: record,
    direction,
    endDistance,
  });
  state.selected = def;
  setActiveNav(def);
  openInfo(def);
}

function goToOverview() {
  controls.minDistance = 8;
  startFlight({
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    body: null,
    endPosition: INITIAL_CAMERA.clone(),
    endTarget: INITIAL_TARGET.clone(),
  });
  state.selected = null;
  setActiveNav(null);
  closeInfo();
}

function togglePause() {
  state.paused = !state.paused;
  el.pauseBtn.textContent = state.paused ? 'Play' : 'Pause';
}

function toggleHelp() {
  state.helpOpen = !state.helpOpen;
  el.helpOverlay.hidden = !state.helpOpen;
}

function updateFlight(delta) {
  const flight = state.flight;
  if (!flight) return;
  flight.t = Math.min(flight.t + delta, flight.duration);
  const progress = flight.duration > 0 ? flight.t / flight.duration : 1;
  const eased = easeInOutCubic(progress);

  if (flight.body) {
    flight.body.bodyGroup.getWorldPosition(worldPosition);
    const endPosition = worldPosition.clone().addScaledVector(flight.direction, flight.endDistance);
    camera.position.lerpVectors(flight.fromPosition, endPosition, eased);
    controls.target.lerpVectors(flight.fromTarget, worldPosition, eased);
  } else {
    camera.position.lerpVectors(flight.fromPosition, flight.endPosition, eased);
    controls.target.lerpVectors(flight.fromTarget, flight.endTarget, eased);
  }

  if (progress >= 1) {
    if (flight.body) {
      state.follow = { record: flight.body, previous: flight.body.bodyGroup.getWorldPosition(new THREE.Vector3()) };
    }
    state.flight = null;
  }
}

function updateFollow() {
  const follow = state.follow;
  if (!follow) return;
  const current = follow.record.bodyGroup.getWorldPosition(new THREE.Vector3());
  const delta = current.clone().sub(follow.previous);
  camera.position.add(delta);
  controls.target.add(delta);
  follow.previous.copy(current);
}

function updateSimulation() {
  for (const record of records.values()) {
    const def = record.def;
    if (def.orbit !== null) {
      const angle = THREE.MathUtils.degToRad(def.initialAngle + 360 * (state.simTime / def.period));
      record.bodyGroup.position.set(def.orbit * Math.cos(angle), 0, -def.orbit * Math.sin(angle));
    }
    record.mesh.rotation.y = THREE.MathUtils.degToRad(360 * (state.simTime / def.spin)) * def.spinDir;
  }

  if (moonRecord) {
    const moonAngle = THREE.MathUtils.degToRad(MOON.initialAngle + 360 * (state.simTime / MOON.period));
    moonRecord.mesh.rotation.y = moonAngle + Math.PI;
  }

  starGroup.rotation.y = state.reducedMotion ? 0 : STAR_DRIFT_RATE * state.simTime;
}

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  starMaterial.uniforms.uScale.value = size.y * 0.5;
  starMaterial.uniforms.uPixelRatio.value = 1;
}

function animate() {
  const delta = Math.min(clock.getDelta(), 0.25);
  if (!state.paused) state.simTime += delta * state.speed;
  updateSimulation();
  updateFlight(delta);
  updateFollow();
  controls.update();
  renderer.render(scene, camera);
}

function init() {
  renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 3000);
  camera.position.copy(INITIAL_CAMERA);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(INITIAL_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 8;
  controls.maxDistance = 420;
  controls.enablePan = false;
  controls.update();

  scene.add(new THREE.AmbientLight(0x223344, 0.35));
  scene.add(new THREE.PointLight(0xfff2dc, 2.0, 0, 0));

  buildBodies();
  buildStars();
  buildHud();
  onResize();

  clock = new THREE.Clock();
}

reduceMotionQuery.addEventListener('change', (event) => {
  state.reducedMotion = event.matches;
});

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    init();
    renderer.render(scene, camera);
    renderer.setAnimationLoop(animate);
    window.setTimeout(() => {
      el.loading.classList.add('is-hidden');
      el.loading.addEventListener('transitionend', () => {
        el.loading.hidden = true;
      }, { once: true });
    }, 300);
  });
});
