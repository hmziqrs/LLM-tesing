// ORBITAL — application.
// Scene setup, procedural body construction, the time engine, interaction and
// HUD wiring. All facts, colours, sizes and speeds come from ./data.js.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BODIES, BODY_BY_ID, CONFIG, FOCUS_ORDER, HUD, MOON, STAR_COLORS } from './data.js';
import { bodyTextures, glowSprite, ringTexture, starSprite } from './textures.js';

const ORBIT_SEGMENTS = 160;
const MOON_SEGMENTS = 64;
const SPEED_DAMPING = 3.2;
const STOP_DAMPING = 7;
const FOCUS_DURATION = 0.9;
const FOCUS_SCALE = 3.4;
const FOCUS_MARGIN = 1.4;
const CLICK_SLOP = 6;
const TAU = Math.PI * 2;

const sceneRadius = (km) => CONFIG.sizeCoefficient * Math.sqrt(km);
const orbitRadius = (au) =>
  CONFIG.distanceOffset + CONFIG.distanceScale * Math.pow(au, CONFIG.distanceCompression);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- helpers ---------- */

const damp = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const degToRad = (deg) => (deg * Math.PI) / 180;
const turnFraction = (value) => value - Math.floor(value);

const elements = {
  canvas: document.getElementById('scene'),
  quickNav: document.getElementById('quick-nav'),
  playToggle: document.getElementById('play-toggle'),
  speed: document.getElementById('speed'),
  speedValue: document.getElementById('speed-value'),
  toggleOrbits: document.getElementById('toggle-orbits'),
  hoverLabel: document.getElementById('hover-label'),
  panel: document.getElementById('info-panel'),
  panelClose: document.getElementById('panel-close'),
  panelOverview: document.getElementById('panel-overview'),
  ipType: document.getElementById('ip-type'),
  ipName: document.getElementById('ip-name'),
  ipDiameter: document.getElementById('ip-diameter'),
  ipDistance: document.getElementById('ip-distance'),
  ipPeriod: document.getElementById('ip-period'),
  ipDay: document.getElementById('ip-day'),
  ipMoons: document.getElementById('ip-moons'),
  ipFact: document.getElementById('ip-fact'),
  liveRegion: document.getElementById('live-region'),
  helpOverlay: document.getElementById('help-overlay'),
  helpClose: document.getElementById('help-close'),
  loading: document.getElementById('loading'),
};

/* ---------- renderer, scene, camera ---------- */

const renderer = new THREE.WebGLRenderer({ canvas: elements.canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

const webglContext = renderer.getContext();
const webglOk = Boolean(webglContext) && !webglContext.isContextLost();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#05070d');
scene.fog = new THREE.Fog('#05070d', CONFIG.fogNear, CONFIG.fogFar);

const camera = new THREE.PerspectiveCamera(
  CONFIG.camera.fov,
  window.innerWidth / window.innerHeight,
  CONFIG.camera.near,
  CONFIG.camera.far,
);
camera.position.set(...CONFIG.overviewPosition);
scene.add(camera);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = CONFIG.camera.minDistance;
controls.maxDistance = CONFIG.camera.maxDistance;
controls.minPolarAngle = 0.18;
controls.maxPolarAngle = Math.PI - 0.18;
controls.update();

const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: 4,
  }),
);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.5, 0.55, 0.72));
composer.addPass(new OutputPass());

/* ---------- lights (S2) ---------- */

const sunLight = new THREE.PointLight('#fff2dd', CONFIG.sunLightIntensity, 0, CONFIG.sunLightDecay);
scene.add(sunLight);
scene.add(new THREE.AmbientLight('#22334d', CONFIG.ambientIntensity));

const cameraFill = new THREE.DirectionalLight('#bcd4ff', CONFIG.fillIntensity);
cameraFill.position.set(-1, 0.4, -0.7);
camera.add(cameraFill);

/* ---------- temp vectors (no allocation inside the loop) ---------- */

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();
const tmpD = new THREE.Vector3();

/* ---------- state ---------- */

const state = {
  playing: true,
  slider: 1,
  effectiveSpeed: 1,
  hoverId: null,
  focusId: null,
  orbitsVisible: true,
  helpOpen: false,
};

const bodies = new Map();
const orbitLines = [];
const pickables = [];
const hoverEmissive = new THREE.Color(HUD.accent);

const flight = {
  active: false,
  t: 0,
  duration: FOCUS_DURATION,
  body: null,
  offset: new THREE.Vector3(),
  from: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  to: new THREE.Vector3(),
  toTarget: new THREE.Vector3(),
};

const pointer = { id: null, x: 0, y: 0, startX: 0, startY: 0, dragged: false, dirty: false };

/* ---------- starfield (S1) ---------- */

const starfieldGroup = new THREE.Group();
let starRotation = 0;

// Three point clusters give the field genuinely varied star sizes, since one
// PointsMaterial can only carry a single size.
const STAR_CLUSTERS = [
  { share: 0.6, size: 1.5, dim: 0.45 },
  { share: 0.3, size: 2.6, dim: 0.6 },
  { share: 0.1, size: 4.2, dim: 0.8 },
];

const buildStarfield = () => {
  const sprite = starSprite();
  const tint = new THREE.Color();
  let seed = 7717;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (const cluster of STAR_CLUSTERS) {
    const count = Math.round(CONFIG.starCount * cluster.share);
    const positions = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const radius =
        CONFIG.starInnerRadius + rnd() * (CONFIG.starOuterRadius - CONFIG.starInnerRadius);
      const theta = rnd() * TAU;
      const phi = Math.acos(2 * rnd() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.62;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      const pick = rnd();
      const colour =
        STAR_COLORS[pick < 0.52 ? 0 : pick < 0.72 ? 1 : pick < 0.84 ? 2 : pick < 0.95 ? 3 : 4];
      const brightness = cluster.dim + rnd() * (1 - cluster.dim);
      tint.setRGB(colour[0], colour[1], colour[2]).multiplyScalar(brightness).convertSRGBToLinear();
      colours[i * 3] = tint.r;
      colours[i * 3 + 1] = tint.g;
      colours[i * 3 + 2] = tint.b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const material = new THREE.PointsMaterial({
      size: cluster.size,
      sizeAttenuation: true,
      map: sprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    starfieldGroup.add(points);
  }
  scene.add(starfieldGroup);
};

/* ---------- Sun (S2) ---------- */

const buildSun = () => {
  const { map } = bodyTextures('sun', BODY_BY_ID.get('sun').palette);
  const material = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.02,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: map,
    emissiveIntensity: 2,
    roughness: 1,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), material);
  mesh.scale.setScalar(CONFIG.sunRadius);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  const texture = glowSprite();
  const layers = [
    { scale: CONFIG.sunRadius * 2.2, opacity: 0.5 },
    { scale: CONFIG.sunRadius * 3.8, opacity: 0.2 },
    { scale: CONFIG.sunRadius * 6.4, opacity: 0.09 },
  ];
  for (const layer of layers) {
    const glowMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: layer.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const sprite = new THREE.Sprite(glowMaterial);
    sprite.scale.setScalar(layer.scale);
    group.add(sprite);
  }

  const body = {
    id: 'sun',
    data: BODY_BY_ID.get('sun'),
    group,
    mesh,
    radius: CONFIG.sunRadius,
    scaleRef: CONFIG.sunRadius,
    baseEmissive: material.emissive.clone(),
    baseEmissiveIntensity: material.emissiveIntensity,
    isSun: true,
  };
  mesh.userData.body = body;
  pickables.push(mesh);
  bodies.set(body.id, body);
  return body;
};

/* ---------- orbit paths (S6) ---------- */

const buildOrbitLine = (radius, inclination, segments) => {
  const positions = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * TAU;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: HUD.orbitLine,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    fog: false,
  });
  const line = new THREE.Line(geometry, material);
  line.rotation.x = inclination;
  line.rotation.z = inclination * 0.5;
  return line;
};

/* ---------- Saturn's rings (S4) ---------- */

const buildRings = (planetRadius, planetMesh) => {
  const inner = planetRadius * CONFIG.saturnRingInner;
  const span = planetRadius * (CONFIG.saturnRingOuter - CONFIG.saturnRingInner);
  const geometry = new THREE.RingGeometry(inner, inner + span, 96, 1);
  const positions = geometry.attributes.position;
  const uvs = geometry.attributes.uv;
  for (let i = 0; i < positions.count; i += 1) {
    const t = (Math.hypot(positions.getX(i), positions.getY(i)) - inner) / span;
    uvs.setXY(i, t, i % 2);
  }
  uvs.needsUpdate = true;
  const ringMaterial = new THREE.MeshBasicMaterial({
    map: ringTexture(),
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const ring = new THREE.Mesh(geometry, ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.name = 'rings';
  planetMesh.add(ring);
  return ring;
};

/* ---------- planets (S3) ---------- */

const buildPlanets = () => {
  for (const data of BODIES) {
    if (data.id === 'sun') continue;
    const radius = sceneRadius(data.radius);
    const { map } = bodyTextures(data.id, data.palette);
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness: 1,
      metalness: 0,
      emissive: new THREE.Color('#000000'),
    });
    if (data.bumpScale) {
      material.bumpMap = map;
      material.bumpScale = data.bumpScale;
    }
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), material);
    mesh.scale.setScalar(radius);

    const tilt = new THREE.Group();
    tilt.rotation.z = degToRad(data.axialTilt);
    tilt.add(mesh);

    const group = new THREE.Group();
    group.rotation.x = degToRad(data.inclination);
    group.add(tilt);
    scene.add(group);

    const distance = orbitRadius(data.distanceAu);
    const line = buildOrbitLine(distance, group.rotation.x, ORBIT_SEGMENTS);
    scene.add(line);
    orbitLines.push(line);

    const body = {
      id: data.id,
      data,
      group,
      mesh,
      radius,
      scaleRef: radius,
      distance,
      angle: turnFraction(Math.random()),
      spin: Math.random() * TAU,
      baseEmissive: material.emissive.clone(),
      baseEmissiveIntensity: material.emissiveIntensity,
      isSun: false,
    };
    mesh.userData.body = body;
    pickables.push(mesh);
    if (data.ring) {
      const ring = buildRings(radius, mesh);
      ring.userData.body = body;
      pickables.push(ring);
    }
    bodies.set(body.id, body);
  }
};

/* ---------- Earth's moon (S5) ---------- */

const buildMoon = () => {
  const { map } = bodyTextures('moon', MOON.palette);
  const material = new THREE.MeshStandardMaterial({
    map,
    roughness: 1,
    metalness: 0,
    emissive: new THREE.Color('#000000'),
  });
  const radius = sceneRadius(MOON.radius);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), material);
  mesh.scale.setScalar(radius);
  const group = new THREE.Group();
  group.rotation.x = CONFIG.moonInclination;
  group.add(mesh);
  scene.add(group);

  const line = buildOrbitLine(CONFIG.moonOrbitRadius, 0, MOON_SEGMENTS);
  line.material.opacity = 0.16;
  group.add(line);
  orbitLines.push(line);

  return {
    id: 'moon',
    data: MOON,
    group,
    mesh,
    radius,
    scaleRef: radius,
    angle: turnFraction(Math.random()),
    spin: 0,
    baseEmissive: material.emissive.clone(),
    baseEmissiveIntensity: material.emissiveIntensity,
    isSun: false,
  };
};

buildStarfield();
const sun = buildSun();
buildPlanets();
const moon = buildMoon();

/* ---------- time engine (M4) ---------- */

const clock = new THREE.Clock();
const targetSpeed = () => (state.playing ? state.slider : 0);

const updateTime = (dt) => {
  const rate = reducedMotion.matches ? Infinity : state.playing ? SPEED_DAMPING : STOP_DAMPING;
  state.effectiveSpeed = damp(state.effectiveSpeed, targetSpeed(), rate, dt);
};

/* ---------- motion (M1, M2, M3) ---------- */

const updateSystem = (dt) => {
  const scaled = dt * state.effectiveSpeed;
  if (scaled > 0 && !reducedMotion.matches) {
    starRotation += scaled * CONFIG.starDriftSpeed;
    starfieldGroup.rotation.y = starRotation;
    starfieldGroup.rotation.x = starRotation * 0.35;
  }
  sun.mesh.rotation.y = (sun.mesh.rotation.y + scaled * 0.02) % TAU;

  for (const body of bodies.values()) {
    if (body.isSun) continue;
    body.angle = turnFraction(body.angle + scaled / body.data.orbitSeconds);
    const theta = body.angle * TAU;
    body.group.position.set(Math.cos(theta) * body.distance, 0, Math.sin(theta) * body.distance);
    body.spin = (body.spin + (scaled / body.data.rotationSeconds) * TAU) % TAU;
    body.mesh.rotation.y = body.spin;
  }

  const earth = bodies.get('earth');
  moon.angle = turnFraction(moon.angle + scaled / CONFIG.moonOrbitSeconds);
  const moonTheta = moon.angle * TAU;
  moon.group.position.copy(earth.group.position);
  moon.mesh.position.set(
    Math.cos(moonTheta) * CONFIG.moonOrbitRadius,
    0,
    Math.sin(moonTheta) * CONFIG.moonOrbitRadius,
  );
  moon.spin = (moon.spin + scaled * 0.4) % TAU;
  moon.mesh.rotation.y = moon.spin;
};

/* ---------- camera work: flights and follow (I3) ---------- */

const focusDir = new THREE.Vector3();
const focusTangent = new THREE.Vector3();
const focusUp = new THREE.Vector3(0, 1, 0);

// Park the camera above and to one side of the body's sunlit hemisphere, so the
// surface is lit and the terminator stays in frame.
const computeFocusOffset = (radius, target, out) => {
  if (target.lengthSq() < 1e-6) {
    out.copy(camera.position).sub(target);
    if (out.lengthSq() < 1e-6) out.set(0.62, 0.42, 0.66);
  } else {
    focusDir.copy(target).negate().normalize();
    focusTangent.crossVectors(focusUp, focusDir).normalize();
    out
      .copy(focusDir)
      .multiplyScalar(0.72)
      .addScaledVector(focusTangent, 0.34)
      .addScaledVector(focusUp, 0.42);
  }
  out.normalize();
  return out.multiplyScalar(Math.max(radius * FOCUS_SCALE + FOCUS_MARGIN, CONFIG.camera.minDistance));
};

const upAxis = new THREE.Vector3(0, 1, 0);
const prevSunward = new THREE.Vector3();
const sunwardNow = new THREE.Vector3();
const phaseRotation = new THREE.Quaternion();

// Rotates a camera offset by however far the body has travelled around the Sun,
// so the view keeps the same sunlit phase instead of sliding into night.
const rotateOffsetWithBody = (bodyPosition, offset) => {
  if (bodyPosition.lengthSq() < 1e-6) return;
  sunwardNow.copy(bodyPosition).negate().normalize();
  if (prevSunward.lengthSq() > 1e-6) {
    const dot = Math.min(1, Math.max(-1, prevSunward.dot(sunwardNow)));
    const crossY = prevSunward.z * sunwardNow.x - prevSunward.x * sunwardNow.z;
    phaseRotation.setFromAxisAngle(upAxis, Math.atan2(crossY, dot));
    offset.applyQuaternion(phaseRotation);
  }
  prevSunward.copy(sunwardNow);
};

const startFlight = (destination, target, followBody) => {
  flight.from.copy(camera.position);
  flight.fromTarget.copy(controls.target);
  flight.to.copy(destination);
  flight.toTarget.copy(target);
  flight.offset.copy(destination).sub(followBody ? followBody.group.position : target);
  flight.body = followBody;
  flight.duration = reducedMotion.matches ? 0 : FOCUS_DURATION;
  flight.t = 0;
  flight.active = true;
  prevSunward.set(0, 0, 0);
  controls.enabled = false;
  controls.enableDamping = false;
};

const updateFlight = (dt) => {
  if (!flight.active) return;
  if (flight.body) {
    rotateOffsetWithBody(flight.body.group.position, flight.offset);
    flight.to.copy(flight.body.group.position).add(flight.offset);
    flight.toTarget.copy(flight.body.group.position);
  }
  flight.t = flight.duration > 0 ? Math.min(1, flight.t + dt / flight.duration) : 1;
  const k = easeInOutCubic(flight.t);
  camera.position.lerpVectors(flight.from, flight.to, k);
  controls.target.lerpVectors(flight.fromTarget, flight.toTarget, k);
  if (flight.t >= 1) {
    flight.active = false;
    flight.body = null;
    controls.enabled = true;
    controls.enableDamping = true;
  }
};

// Keeps the camera offset locked to the body's sunlit side. Without this the
// offset stays fixed in world space, so the phase drifts as the body orbits and
// the view slides into darkness within seconds on the inner planets.
const updateFollow = () => {
  if (!state.focusId || flight.active) return;
  const body = bodies.get(state.focusId);
  if (!body) return;
  const position = body.group.position;
  tmpD.copy(camera.position).sub(controls.target);
  rotateOffsetWithBody(position, tmpD);
  controls.target.copy(position);
  camera.position.copy(position).add(tmpD);
};

const goToOverview = (animate) => {
  const target = tmpB.set(0, 0, 0);
  const destination = tmpC.set(...CONFIG.overviewPosition);
  if (animate) {
    startFlight(destination, target, null);
  } else {
    camera.position.copy(destination);
    controls.target.copy(target);
  }
};

/* ---------- focus and selection (I3, I5, U2) ---------- */

const setFocusMark = (id) => {
  state.focusId = id;
  for (const button of elements.quickNav.querySelectorAll('button')) {
    if (button.dataset.body === id) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
};

const focusBody = (id) => {
  const body = bodies.get(id);
  if (!body) return;
  const position = body.group.position;
  computeFocusOffset(body.radius, position, tmpA);
  startFlight(tmpB.copy(position).add(tmpA), tmpC.copy(position), body);
  openPanel(body);
  setFocusMark(id);
  if (state.hoverId === id) setHover(null);
};

const clearFocus = () => {
  if (!state.focusId) return;
  setFocusMark(null);
  closePanel();
  goToOverview(true);
};

/* ---------- hover (I2) ---------- */

const applyHighlight = (body, active) => {
  if (body.isSun) {
    body.mesh.material.emissiveIntensity = active
      ? body.baseEmissiveIntensity * 1.25
      : body.baseEmissiveIntensity;
    body.mesh.scale.setScalar(body.scaleRef * (active ? 1.01 : 1));
    return;
  }
  body.mesh.material.emissive.copy(active ? hoverEmissive : body.baseEmissive);
  body.mesh.material.emissiveIntensity = active ? 0.2 : body.baseEmissiveIntensity;
  body.mesh.scale.setScalar(active ? body.scaleRef * 1.04 : body.scaleRef);
};

const setHover = (id) => {
  if (state.hoverId === id) return;
  if (state.hoverId) {
    const previous = bodies.get(state.hoverId);
    if (previous) applyHighlight(previous, false);
  }
  state.hoverId = id;
  if (id) {
    const next = bodies.get(id);
    applyHighlight(next, true);
    elements.hoverLabel.textContent = next.data.name;
    elements.hoverLabel.hidden = false;
    document.body.classList.add('body-hover');
  } else {
    elements.hoverLabel.hidden = true;
    document.body.classList.remove('body-hover');
  }
};

const updateHoverLabel = () => {
  if (!state.hoverId) return;
  elements.hoverLabel.style.transform = `translate(${pointer.x}px, ${pointer.y}px) translate(12px, -50%)`;
};

/* ---------- picking ---------- */

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();

const pickAt = (clientX, clientY) => {
  const rect = elements.canvas.getBoundingClientRect();
  pointerNdc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    (-(clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  return hits.length > 0 ? hits[0].object.userData.body : null;
};

const refreshHover = () => {
  const body = pickAt(pointer.x, pointer.y);
  setHover(body ? body.id : null);
};

/* ---------- info panel (I4, I5, U7) ---------- */

const formatNumber = (value) => value.toLocaleString('en-US');
const formatDistance = (au) => (au === 0 ? '—' : `${au.toFixed(2)} AU`);
const formatPeriod = (days) =>
  days === 0 ? '—' : days < 1000 ? `${Math.round(days)} days` : `${(days / 365.25).toFixed(1)} yr`;
const formatDayLength = (hours) => (hours >= 48 ? `${(hours / 24).toFixed(1)} days` : `${hours} h`);

const openPanel = (body) => {
  const data = body.data;
  elements.panel.hidden = false;
  elements.panel.setAttribute('aria-hidden', 'false');
  elements.ipType.textContent = data.type;
  elements.ipName.textContent = data.name;
  elements.ipDiameter.textContent = `${formatNumber(data.diameterKm)} km`;
  elements.ipDistance.textContent = formatDistance(data.distanceAu);
  elements.ipPeriod.textContent = formatPeriod(data.orbitalPeriodDays);
  elements.ipDay.textContent = formatDayLength(data.dayLengthHours);
  elements.ipMoons.textContent = `${data.moons}`;
  elements.ipFact.textContent = data.fact;
  requestAnimationFrame(() => elements.panel.classList.add('open'));
  document.body.classList.add('sheet-open');
};

const closePanel = () => {
  if (elements.panel.hidden) return;
  elements.panel.classList.remove('open');
  elements.panel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('sheet-open');
  window.setTimeout(
    () => {
      if (!elements.panel.classList.contains('open')) elements.panel.hidden = true;
    },
    reducedMotion.matches ? 140 : 380,
  );
};

/* ---------- help overlay (U5) ---------- */

let helpReturnFocus = null;

const setHelp = (open) => {
  if (state.helpOpen === open) return;
  state.helpOpen = open;
  if (open) {
    helpReturnFocus = document.activeElement;
    elements.helpOverlay.hidden = false;
    elements.helpClose.focus({ preventScroll: true });
  } else {
    elements.helpOverlay.hidden = true;
    if (helpReturnFocus instanceof HTMLElement) helpReturnFocus.focus({ preventScroll: true });
  }
};

/* ---------- HUD (U1-U4) ---------- */

const buildQuickNav = () => {
  for (const id of FOCUS_ORDER) {
    const data = BODY_BY_ID.get(id);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = data.name;
    button.dataset.body = id;
    button.setAttribute('aria-label', `Fly to ${data.name}`);
    button.addEventListener('click', () => {
      if (state.focusId === id) clearFocus();
      else focusBody(id);
    });
    elements.quickNav.appendChild(button);
  }
};

// The info panel is anchored under the quick-nav, so keep that offset current.
const updatePanelOffset = () => {
  const bottom = elements.quickNav.getBoundingClientRect().bottom;
  document.documentElement.style.setProperty('--nav-bottom', `${Math.ceil(bottom)}px`);
};

const updateTimeReadout = () => {
  elements.speedValue.textContent = `${state.slider.toFixed(1)}×`;
  if (Number(elements.speed.value) !== state.slider) elements.speed.value = `${state.slider}`;
  elements.playToggle.dataset.playing = `${state.playing}`;
  elements.playToggle.setAttribute('aria-pressed', `${state.playing}`);
  elements.playToggle.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
};

const setPlaying = (playing) => {
  state.playing = playing;
  updateTimeReadout();
};

const setOrbitsVisible = (visible) => {
  state.orbitsVisible = visible;
  for (const line of orbitLines) line.visible = visible;
  elements.toggleOrbits.setAttribute('aria-pressed', `${visible}`);
  elements.liveRegion.textContent = visible ? 'Orbit lines shown.' : 'Orbit lines hidden.';
};

const wireHud = () => {
  buildQuickNav();
  updatePanelOffset();
  updateTimeReadout();
  elements.playToggle.addEventListener('click', () => setPlaying(!state.playing));
  elements.speed.addEventListener('input', () => {
    state.slider = Number(elements.speed.value);
    if (state.slider > 0 && !state.playing) state.playing = true;
    updateTimeReadout();
  });
  elements.toggleOrbits.addEventListener('click', () => setOrbitsVisible(!state.orbitsVisible));
  elements.panelClose.addEventListener('click', clearFocus);
  elements.panelOverview.addEventListener('click', () => {
    clearFocus();
    const current = elements.quickNav.querySelector('[aria-current="true"]');
    if (current) current.focus({ preventScroll: true });
  });
  elements.helpClose.addEventListener('click', () => setHelp(false));
  elements.helpOverlay.addEventListener('click', (event) => {
    if (event.target === elements.helpOverlay) setHelp(false);
  });
};

/* ---------- pointer interaction (I2, I3) ---------- */

const onPointerDown = (event) => {
  if (!event.isPrimary) return;
  pointer.id = event.pointerId;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.startX = event.clientX;
  pointer.startY = event.clientY;
  pointer.dragged = false;
};

const onPointerMove = (event) => {
  if (!event.isPrimary) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  const dx = event.clientX - pointer.startX;
  const dy = event.clientY - pointer.startY;
  if (dx * dx + dy * dy > CLICK_SLOP * CLICK_SLOP) pointer.dragged = true;
  pointer.dirty = true;
};

const onPointerUp = (event) => {
  if (!event.isPrimary || pointer.id !== event.pointerId) return;
  const dragged = pointer.dragged;
  pointer.id = null;
  pointer.dragged = false;
  if (dragged || state.helpOpen) return;
  const body = pickAt(event.clientX, event.clientY);
  if (!body) {
    clearFocus();
    return;
  }
  if (state.focusId !== body.id) focusBody(body.id);
};

const onPointerLeave = () => {
  pointer.id = null;
  setHover(null);
};

/* ---------- keyboard (U5) ---------- */

const onKeyDown = (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  const insideOverlay = elements.panel.contains(target) || elements.helpOverlay.contains(target);
  if (event.code === 'Space') {
    if (insideOverlay) return;
    event.preventDefault();
    setPlaying(!state.playing);
    return;
  }
  if (event.key === 'Escape') {
    if (state.helpOpen) setHelp(false);
    else if (state.focusId) clearFocus();
    return;
  }
  if (event.key === 'h' || event.key === 'H') {
    setHelp(!state.helpOpen);
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    clearFocus();
    return;
  }
  const index = Number(event.key) - 1;
  if (Number.isInteger(index) && index >= 0 && index < FOCUS_ORDER.length) {
    focusBody(FOCUS_ORDER[index]);
  }
};

const wireInteraction = () => {
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointercancel', onPointerLeave);
  window.addEventListener('keydown', onKeyDown);
};

/* ---------- resize (A2) ---------- */

const onResize = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.maxPixelRatio));
  renderer.setSize(width, height);
  composer.setSize(width, height);
  updatePanelOffset();
};

/* ---------- loading (U6) ---------- */

let loadingVisible = true;

const dismissLoading = () => {
  if (!loadingVisible) return;
  loadingVisible = false;
  elements.loading.classList.add('done');
  window.setTimeout(() => elements.loading.remove(), 700);
};

/* ---------- frame loop ---------- */

const animate = () => {
  const dt = Math.min(clock.getDelta(), 0.1);
  updateTime(dt);
  updateSystem(dt);
  updateFlight(dt);
  updateFollow();
  if (pointer.dirty) {
    pointer.dirty = false;
    refreshHover();
  }
  updateHoverLabel();
  controls.update();
  composer.render();
  if (loadingVisible) dismissLoading();
};

const boot = () => {
  if (!webglOk) {
    elements.loading.remove();
    return;
  }
  wireHud();
  wireInteraction();
  goToOverview(false);
  window.addEventListener('resize', onResize);
  renderer.setAnimationLoop(animate);
};

boot();
