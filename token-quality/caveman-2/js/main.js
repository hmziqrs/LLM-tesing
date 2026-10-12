import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BODIES, PLANETS, TAU, YEAR_RATE, getBody } from './data.js';
import { loadTextures } from './textures.js';

const STAR_COUNT = 4200;
const MAX_DELTA = 0.1;
const FLY_SECONDS = 1.1;
const CLICK_MOVE_PX = 7;
const CLICK_MS = 900;
const OVERVIEW_POSITION = new THREE.Vector3(0, 118, 250);
const ORIGIN = new THREE.Vector3(0, 0, 0);
const MIN_CAMERA_HEIGHT = 3;
const STAR_DRIFT_RATE = 0.004;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clamp01 = (value) => clamp(value, 0, 1);
const easeInOutCubic = (value) =>
  (value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2);

const state = {
  playing: true,
  speed: 1,
  orbitsVisible: true,
  selectedId: null,
  hoveredId: null,
  simTime: 0,
};

const el = {
  canvas: document.getElementById('scene'),
  overlay: document.getElementById('loading-overlay'),
  overlayNote: document.getElementById('loading-note'),
  titleSub: document.getElementById('title-sub'),
  quicknav: document.getElementById('quicknav'),
  playBtn: document.getElementById('play-btn'),
  playIcon: document.getElementById('play-icon'),
  speedRange: document.getElementById('speed-range'),
  speedReadout: document.getElementById('speed-readout'),
  orbitToggle: document.getElementById('orbit-toggle'),
  helpToggle: document.getElementById('help-toggle'),
  help: document.getElementById('help'),
  helpClose: document.getElementById('help-close'),
  infoPanel: document.getElementById('info-panel'),
  infoClose: document.getElementById('info-close'),
  infoName: document.getElementById('info-name'),
  infoType: document.getElementById('info-type'),
  infoFacts: document.getElementById('info-facts'),
  infoFact: document.getElementById('info-fact'),
  overviewBtn: document.getElementById('overview-btn'),
  tlabel: document.getElementById('tlabel'),
  srStatus: document.getElementById('sr-status'),
};

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
motionQuery.addEventListener?.('change', (event) => {
  reducedMotion = event.matches;
  document.body.classList.toggle('reduced-motion', reducedMotion);
});

const renderer = new THREE.WebGLRenderer({
  canvas: el.canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.5,
  8000,
);
camera.position.copy(OVERVIEW_POSITION);

const controls = new OrbitControls(camera, el.canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.rotateSpeed = 0.8;
controls.zoomSpeed = 0.85;
controls.enablePan = true;
controls.minDistance = 12;
controls.maxDistance = 760;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();
const stars = new THREE.Group();
scene.add(stars);

const bodies = new Map();
const coreMeshes = [];
const orbitLines = [];
const sunCorona = [];
const sunSprites = [];
const worldPosition = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const dialPosition = { x: 0, y: 0 };

let sunRecord = null;
let sunCore = null;

// --------------------------------------------------------------- starfield --

const buildStarfield = (starTexture) => {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const tints = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xdce8ff),
    new THREE.Color(0xfff0d6),
  ];
  const tint = new THREE.Color();
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const radius = 780 + Math.pow(Math.random(), 0.65) * 2600;
    const theta = Math.random() * TAU;
    const phi = Math.acos(1 - 2 * Math.random());
    const i3 = i * 3;
    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = radius * Math.cos(phi);
    positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    tint.copy(tints[i % tints.length]).multiplyScalar(0.72 + Math.random() * 0.5);
    colors[i3] = tint.r;
    colors[i3 + 1] = tint.g;
    colors[i3 + 2] = tint.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 2.6,
    map: starTexture,
    sizeAttenuation: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  stars.add(new THREE.Points(geometry, material));
};

// ------------------------------------------------------------- glow shader --

const makeCoronaMaterial = (color, opacity) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-viewPosition.xyz);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.6);
        gl_FragColor = vec4(uColor, 1.0) * rim * uOpacity;
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });

// ------------------------------------------------------------------ bodies --

const buildBody = (record, textures) => {
  const group = new THREE.Group();
  const map = record.core?.map ? textures.get(record.core.map) : textures.get(record.id);
  const material = record.core
    ? new THREE.MeshStandardMaterial({
        map,
        emissive: record.core.emissive,
        emissiveMap: map,
        emissiveIntensity: record.core.emissiveIntensity,
        roughness: record.core.roughness,
        metalness: 0,
      })
    : new THREE.MeshStandardMaterial({
        map,
        roughness: record.surface === 'gas' || record.surface === 'ice' ? 0.9 : 0.82,
        metalness: 0.03,
        emissive: record.glow,
        emissiveIntensity: 0,
      });
  if (record.bump) {
    material.bumpMap = textures.get(`${record.id}Detail`);
    material.bumpScale = record.bump;
  }  const segments = record.radius > 3 ? 72 : 48;
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(record.radius, segments, segments / 2),
    material,
  );
  core.userData.bodyId = record.id;
  group.add(core);
  const entry = { record, group, core, material, pivot: null };
  bodies.set(record.id, entry);
  coreMeshes.push(core);
  return entry;
};

const buildRings = (record, textures) => {
  const segments = 160;
  const positions = new Float32Array(segments * 2 * 3);
  const uvs = new Float32Array(segments * 2 * 2);
  const indices = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * TAU;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const inner = i * 2;
    const outer = inner + 1;
    positions[inner * 3] = cos * record.ring.inner;
    positions[inner * 3 + 1] = 0;
    positions[inner * 3 + 2] = sin * record.ring.inner;
    positions[outer * 3] = cos * record.ring.outer;
    positions[outer * 3 + 1] = 0;
    positions[outer * 3 + 2] = sin * record.ring.outer;
    const u = i / segments;
    uvs[inner * 2] = u;
    uvs[inner * 2 + 1] = 1;
    uvs[outer * 2] = u;
    uvs[outer * 2 + 1] = 0;
    if (i < segments - 1) {
      indices.push(inner, outer, inner + 2, outer, outer + 2, inner + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    map: textures.get(`${record.id}Ring`),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    opacity: record.ring.faint ? 0.3 : 0.92,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = THREE.MathUtils.degToRad(90 - record.ring.tiltDeg);
  return mesh;
};

const buildWorld = (textures) => {
  buildStarfield(textures.get('star'));

  sunRecord = getBody('sun');
  const sun = buildBody(sunRecord, textures);
  sunCore = sun.core;
  scene.add(sun.group);

  for (const layer of [
    { scale: 1.75, opacity: 0.3 },
    { scale: 2.6, opacity: 0.15 },
    { scale: 3.9, opacity: 0.07 },
  ]) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(sunRecord.radius, 32, 16),
      makeCoronaMaterial(sunRecord.core.emissive, layer.opacity),
    );
    mesh.scale.setScalar(layer.scale);
    sun.group.add(mesh);
    sunCorona.push(mesh);
  }

  const halo = textures.get('halo');
  const outerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo,
      color: sunRecord.core.emissive,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: sunRecord.glowSprite.opacity,
    }),
  );
  outerHalo.scale.setScalar(sunRecord.radius * sunRecord.glowSprite.scale);
  sun.group.add(outerHalo);
  const innerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: halo,
      color: 0xfff0d2,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: sunRecord.glowSprite.opacity * 1.5,
    }),
  );
  innerHalo.scale.setScalar(sunRecord.radius * sunRecord.glowSprite.scale * 0.42);
  sun.group.add(innerHalo);
  sunSprites.push(outerHalo, innerHalo);

  for (const record of PLANETS) {
    const entry = buildBody(record, textures);
    const pivot = new THREE.Group();
    pivot.rotation.x = THREE.MathUtils.degToRad(record.inclinationDeg ?? 0);
    pivot.rotation.y = record.start ?? 0;
    entry.pivot = pivot;
    entry.group.position.set(record.distance, 0, 0);
    pivot.add(entry.group);
    scene.add(pivot);

    const orbitGeometry = new THREE.RingGeometry(record.distance - 0.06, record.distance + 0.06, 256);
    orbitGeometry.rotateX(Math.PI / 2);
    const orbit = new THREE.Mesh(
      orbitGeometry,
      new THREE.MeshBasicMaterial({
        color: 0x59c6d8,
        transparent: true,
        opacity: 0.17,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    orbit.rotation.x = pivot.rotation.x;
    scene.add(orbit);
    orbitLines.push(orbit);

    if (record.ring) entry.group.add(buildRings(record, textures));

    if (record.id === 'earth') {
      const moonRecord = getBody('moon');
      const moon = buildBody(moonRecord, textures);
      const moonPivot = new THREE.Group();
      moon.pivot = moonPivot;
      moon.group.position.set(moonRecord.orbitalDistance, 0, 0);
      moonPivot.add(moon.group);
      entry.group.add(moonPivot);
    }
  }

  const sunLight = new THREE.PointLight(0xffd8a0, 2.6);
  sunLight.decay = 0;
  scene.add(sunLight);
  scene.add(new THREE.AmbientLight(0x27314a, 0.42));
  scene.add(new THREE.HemisphereLight(0x0f1626, 0x05070d, 0.3));
};

// ------------------------------------------------------------------ travel --

const isNarrowViewport = () => window.innerWidth <= 760;

const capturePortrait = (record, fromBody) => {
  const zoom = clamp(record.focus ?? 2.7, 1.9, 3.3);
  const distance = clamp(record.radius * (2.2 + zoom), 4, 140);
  const direction = new THREE.Vector3();
  const entry = bodies.get(record.id);
  entry.group.getWorldPosition(worldPosition);
  if (fromBody && worldPosition.lengthSq() > 1e-6) {
    // Reach for the lit hemisphere, tilted a little above the ecliptic.
    direction.copy(worldPosition).multiplyScalar(-1);
    direction.y = Math.max(direction.y * 0.4, 0);
    direction.normalize();
    direction.y += 0.28;
  } else {
    direction.copy(OVERVIEW_POSITION);
  }
  direction.normalize();
  direction.multiplyScalar(distance);
  return { direction, distance };
};

const travel = {
  active: null,
  portrait: null,
  start({ entry, direction, distanceFrom, distanceTo }) {
    this.active = {
      entry,
      direction,
      distanceFrom,
      distanceTo,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      elapsed: 0,
    };
    controls.enabled = false;
  },
  focus(record) {
    const portrait = capturePortrait(record, true);
    this.portrait = portrait.direction.clone();
    const entry = bodies.get(record.id);
    const fromDistance = camera.position.distanceTo(controls.target);
    this.start({
      entry,
      direction: portrait.direction.clone(),
      distanceFrom: clamp(fromDistance, 4, 600),
      distanceTo: portrait.distance,
    });
  },
  overview() {
    const direction = OVERVIEW_POSITION.clone().normalize();
    this.portrait = direction.clone().multiplyScalar(OVERVIEW_POSITION.length());
    this.start({
      entry: null,
      direction,
      distanceFrom: Math.max(camera.position.length(), 4),
      distanceTo: OVERVIEW_POSITION.length(),
    });
  },
  cancel() {
    if (!this.active) return;
    this.active = null;
    controls.enabled = true;
  },
  update(delta) {
    const step = this.active;
    if (!step) return;
    step.elapsed += delta;
    const eased = easeInOutCubic(clamp01(step.elapsed / FLY_SECONDS));
    if (step.entry) {
      step.entry.group.getWorldPosition(worldPosition);
      controls.target.lerpVectors(step.fromTarget, worldPosition, eased);
    } else {
      worldPosition.copy(ORIGIN);
      controls.target.lerpVectors(step.fromTarget, ORIGIN, eased);
    }
    const distance = step.distanceFrom + (step.distanceTo - step.distanceFrom) * eased;
    cameraOffset.copy(step.direction).multiplyScalar(distance).add(worldPosition);
    cameraOffset.y = Math.max(cameraOffset.y, MIN_CAMERA_HEIGHT);
    camera.position.lerpVectors(step.fromPosition, cameraOffset, eased);
    camera.position.y = Math.max(camera.position.y, MIN_CAMERA_HEIGHT);
    if (step.elapsed >= FLY_SECONDS) {
      camera.position.copy(cameraOffset);
      controls.target.copy(worldPosition);
      this.active = null;
      controls.enabled = true;
    }
  },
};

const followSelected = (delta) => {
  if (!state.selectedId || travel.active) return;
  const entry = bodies.get(state.selectedId);
  entry.group.getWorldPosition(worldPosition);
  controls.target.lerp(worldPosition, 1 - Math.exp(-7 * delta));
  if (travel.portrait.lengthSq() < 1e-6) return;
  const baseDistance = travel.portrait.length();
  const desiredDistance = isNarrowViewport() ? baseDistance * 1.08 : baseDistance;
  cameraOffset.copy(camera.position).sub(worldPosition);
  const currentDistance = cameraOffset.length();
  if (currentDistance < 1e-3) return;
  const nextDistance = desiredDistance
    + (currentDistance - desiredDistance) * Math.exp(-3.5 * delta);
  cameraOffset.multiplyScalar(nextDistance / currentDistance).add(worldPosition);
  cameraOffset.y = Math.max(cameraOffset.y, MIN_CAMERA_HEIGHT);
  camera.position.copy(cameraOffset);
};

// --------------------------------------------------------------- selection --

// Read-only handle for tooling and automated checks; the app itself never reads it.
window.__orbital = Object.freeze({
  camera,
  scene,
  bodies,
  starRotation: () => stars.rotation.y,
  orbitVisibility: () => orbitLines.every((line) => line.visible),
  frameCount: () => framesRendered,
  simTime: () => state.simTime,
  travelState: () => (travel.active ? 'flying' : 'idle'),
  projectBodyToScreen: (id) => {
    bodies.get(id).group.getWorldPosition(worldPosition);
    camera.updateMatrixWorld();
    const point = worldPosition.clone().project(camera);
    return {
      x: ((point.x + 1) / 2) * window.innerWidth,
      y: ((1 - point.y) / 2) * window.innerHeight,
      depth: point.z,
    };
  },
});

const announce = (text) => {
  el.srStatus.textContent = text;
};

const updateLandingHint = () => {
  const record = state.selectedId ? getBody(state.selectedId) : null;
  el.titleSub.textContent = record
    ? `${record.name} focused — Esc returns to overview`
    : 'Overview — drag to orbit · scroll to zoom · click a body';
};

const updateNavSelection = () => {
  for (const button of el.quicknav.querySelectorAll('button')) {
    const selected = button.dataset.id === state.selectedId;
    button.classList.toggle('is-active', selected);
    if (selected) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
};

const renderFacts = (rows) => {
  el.infoFacts.replaceChildren();
  for (const [label, value] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    el.infoFacts.append(dt, dd);
  }
};

const renderInfo = (record) => {
  el.infoName.textContent = record.name;
  el.infoType.textContent = record.type;
  const period = record.periodDays === 0
    ? 'Reference point'
    : record.periodDays < 400
      ? `${record.periodDays.toFixed(1)} days`
      : `${(record.periodDays / 365.25).toFixed(1)} years`;
  renderFacts([
    ['Diameter', `${record.diameterKm.toLocaleString('en-US')} km`],
    ['Distance from Sun', record.orbit === null && record.id !== 'moon' ? '—' : `${record.distanceAU} AU`],
    ['Orbital period', period],
    ['Day length', `${record.dayHours.toLocaleString('en-US')} h`],
    ['Moons', String(record.moons)],
  ]);
  el.infoFact.textContent = record.fact;
};

const selectBody = (id, viaKeyboard = false) => {
  const record = getBody(id);
  if (!record) return;
  state.selectedId = id;
  travel.focus(record);
  renderInfo(record);
  el.infoPanel.classList.add('is-open');
  el.infoPanel.setAttribute('aria-hidden', 'false');
  updateNavSelection();
  updateLandingHint();
  announce(`${record.name} selected`);
  if (viaKeyboard) el.infoPanel.focus({ preventScroll: true });
};

const clearSelection = () => {
  if (!state.selectedId) return;
  state.selectedId = null;
  travel.portrait = null;
  el.infoPanel.classList.remove('is-open');
  el.infoPanel.setAttribute('aria-hidden', 'true');
  updateNavSelection();
  updateLandingHint();
  travel.overview();
  announce('Overview');
};

// ---------------------------------------------------------------- pointer ---

const setHover = (id) => {
  if (state.hoveredId === id) return;
  if (state.hoveredId) {
    const previous = bodies.get(state.hoveredId);
    previous.material.emissiveIntensity = 0;
    previous.core.scale.setScalar(1);
  }
  state.hoveredId = id;
  if (id) {
    const entry = bodies.get(id);
    entry.material.emissiveIntensity = 0.6;
    entry.core.scale.setScalar(1.025);
  }
  el.canvas.style.cursor = id ? 'pointer' : '';
  el.tlabel.classList.toggle('is-visible', Boolean(id));
};

const pickAtCursor = () => {
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(coreMeshes, false);
  return hits.length > 0 ? hits[0].object.userData.bodyId : null;
};

const updatePointerFromEvent = (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  dialPosition.x = event.clientX;
  dialPosition.y = event.clientY;
};

let dragStart = { x: 0, y: 0, time: 0 };
let pointerActive = false;

const onPointerDown = (event) => {
  travel.cancel();
  pointerActive = true;
  dragStart = { x: event.clientX, y: event.clientY, time: performance.now() };
  updatePointerFromEvent(event);
};

const onPointerMove = (event) => {
  pointerActive = true;
  updatePointerFromEvent(event);
  if (event.pointerType !== 'mouse') return;
  setHover(pickAtCursor());
};

const onPointerUp = (event) => {
  const moved = Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y);
  const elapsed = performance.now() - dragStart.time;
  if (moved > CLICK_MOVE_PX || elapsed > CLICK_MS) return;
  updatePointerFromEvent(event);
  const id = pickAtCursor();
  if (id) selectBody(id);
  else clearSelection();
};

const onPointerLeave = () => {
  pointerActive = false;
  setHover(null);
  el.tlabel.classList.remove('is-visible');
};

const onWheel = () => travel.cancel();

const updateHoverLabel = () => {
  const id = state.hoveredId;
  if (!id || !pointerActive) return;
  const record = getBody(id);
  el.tlabel.textContent = record.name;
  const width = el.tlabel.offsetWidth || 90;
  const height = el.tlabel.offsetHeight || 24;
  const left = clamp(dialPosition.x + 18, 8, window.innerWidth - width - 8);
  const top = clamp(dialPosition.y + 16, 8, window.innerHeight - height - 8);
  el.tlabel.style.transform = `translate(${left}px, ${top}px)`;
};

// ---------------------------------------------------------------- keyboard --

const closeHelp = () => {
  el.help.classList.remove('is-open');
  el.help.setAttribute('aria-hidden', 'true');
  el.helpToggle.setAttribute('aria-expanded', 'false');
};

const openHelp = () => {
  el.help.classList.add('is-open');
  el.help.setAttribute('aria-hidden', 'false');
  el.helpToggle.setAttribute('aria-expanded', 'true');
  el.helpClose.focus({ preventScroll: true });
};

const toggleHelp = () => {
  if (el.help.classList.contains('is-open')) closeHelp();
  else openHelp();
};

const syncPlayButton = () => {
  el.playIcon.textContent = state.playing ? 'Pause' : 'Play';
  el.playBtn.setAttribute('aria-label', state.playing ? 'Pause simulation' : 'Play simulation');
};

const setPlaying = (playing) => {
  state.playing = playing;
  syncPlayButton();
};

const setSpeed = (value) => {
  state.speed = value;
  el.speedRange.value = String(value);
  el.speedReadout.textContent = `${value.toFixed(1)}×`;
};

const isTextEntry = (target) =>
  target instanceof HTMLTextAreaElement
  || (target instanceof HTMLInputElement
    && !['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'color'].includes(target.type));

const onKeyDown = (event) => {
  const target = event.target;
  if (isTextEntry(target)) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key >= '1' && event.key <= '9') {
    const record = BODIES[Number(event.key) - 1];
    if (record) selectBody(record.id, true);
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    clearSelection();
    return;
  }
  if (event.key === 'h' || event.key === 'H') {
    toggleHelp();
    return;
  }
  if (event.key === 'Escape') {
    if (el.help.classList.contains('is-open')) closeHelp();
    else clearSelection();
    return;
  }
  if (event.key === ' ' || event.key === 'Spacebar') {
    event.preventDefault();
    if (target instanceof HTMLElement) target.blur();
    setPlaying(!state.playing);
  }
};

// ------------------------------------------------------------------- HUD ----

const buildQuickNav = () => {
  for (const record of BODIES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav-btn';
    button.textContent = record.name;
    button.dataset.id = record.id;
    button.setAttribute('aria-label', `Focus ${record.name}`);
    button.addEventListener('click', () => selectBody(record.id, true));
    el.quicknav.append(button);
  }
};

const wireHud = () => {
  el.playBtn.addEventListener('click', () => setPlaying(!state.playing));
  el.speedRange.addEventListener('input', (event) => {
    setSpeed(Number(event.target.value));
    setPlaying(state.speed > 0);
  });
  el.orbitToggle.addEventListener('change', (event) => {
    state.orbitsVisible = event.target.checked;
    for (const orbit of orbitLines) orbit.visible = state.orbitsVisible;
  });
  el.helpToggle.addEventListener('click', toggleHelp);
  el.helpClose.addEventListener('click', closeHelp);
  el.help.addEventListener('click', (event) => {
    if (event.target === el.help) closeHelp();
  });
  el.infoClose.addEventListener('click', clearSelection);
  el.overviewBtn.addEventListener('click', clearSelection);

  el.canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
  el.canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  el.canvas.addEventListener('pointerup', onPointerUp);
  el.canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
  el.canvas.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('keydown', onKeyDown);
};

// ------------------------------------------------------------------ resize --

let resizeScheduled = false;
const onResize = () => {
  if (resizeScheduled) return;
  resizeScheduled = true;
  window.requestAnimationFrame(() => {
    resizeScheduled = false;
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
  });
};

// -------------------------------------------------------------------- loop --

let booted = false;
let firstFrameDone = false;
let rafHandle = 0;
let framesRendered = 0;
const clockDelta = () => Math.min(clock.getDelta(), MAX_DELTA);

const renderFrame = () => {
  rafHandle = window.requestAnimationFrame(renderFrame);
  const delta = clockDelta();
  if (!booted) return;

  const scaled = state.playing ? delta * state.speed : 0;
  state.simTime += scaled;
  if (!reducedMotion) stars.rotation.y += STAR_DRIFT_RATE * scaled;

  for (const record of PLANETS) {
    const entry = bodies.get(record.id);
    if (scaled > 0) {
      entry.pivot.rotation.y += (TAU / record.period) * YEAR_RATE * scaled;
      entry.core.rotation.y +=
        (TAU / Math.abs(record.spinDays)) * Math.sign(record.spinDays) * scaled;
    }
  }
  const moon = bodies.get('moon');
  if (scaled > 0) {
    moon.pivot.rotation.y += (TAU / moon.record.period) * YEAR_RATE * scaled;
    moon.core.rotation.y += (TAU / Math.abs(moon.record.spinDays)) * scaled;
    sunCore.rotation.y += (TAU / sunRecord.spinDays) * scaled;
  }

  const pulse = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.6) * 0.05;
  const glowScale = 1 + pulse;
  sunSprites[0].material.opacity = sunRecord.glowSprite.opacity * glowScale;
  sunSprites[1].material.opacity = sunRecord.glowSprite.opacity * 1.5 * glowScale;

  controls.update();
  travel.update(delta);
  followSelected(delta);
  if (state.hoveredId) updateHoverLabel();

  renderer.render(scene, camera);
  framesRendered += 1;
  firstFrameDone = true;
};

// -------------------------------------------------------------------- boot --

const boot = async () => {
  const textures = loadTextures(BODIES);
  el.overlayNote.textContent = 'Building textures…';
  await new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
  buildWorld(textures);
  buildQuickNav();
  wireHud();
  window.addEventListener('resize', onResize);
  controls.target.set(0, 0, 0);
  controls.update();
  el.overlayNote.textContent = 'Ready';
  booted = true;
  rafHandle = window.requestAnimationFrame(renderFrame);
  const reveal = () => fadeOverlay();
  window.requestAnimationFrame(() => {
    if (firstFrameDone) reveal();
    else window.requestAnimationFrame(reveal);
  });
};

const fadeOverlay = () => {
  el.overlay.classList.add('is-ready');
  updateLandingHint();
};

window.addEventListener('beforeunload', () => window.cancelAnimationFrame(rafHandle));
boot();
