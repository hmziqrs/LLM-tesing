import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BODIES, MOON, INFO, FIELD_LABELS, RING_INNER, RING_OUTER, DEG } from './data.js';
import { createTextures } from './textures.js';

const TAU = Math.PI * 2;
const X_AXIS = new THREE.Vector3(1, 0, 0);
const BASE_OVERVIEW = new THREE.Vector3(0, 75, 280);
const STAR_DRIFT_RATE = 0.002;
const STAR_COUNT = 5000;
const HOVER_EMISSIVE = '#1e3a44';
const HOVER_SCALE = 1.06;
const CLICK_SLOP = 5;
const MIN_DISTANCE = 8;
const MAX_DISTANCE = 420;
const FLIGHT_SECONDS = 1.0;
const FLIGHT_SECONDS_REDUCED = 0.2;
const FIT_MARGIN = 0.95;
const SUN_FOCUS_DISTANCE = 30;
const FIT_SAMPLES = 48;

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
motionQuery.addEventListener('change', (event) => {
  reducedMotion = event.matches;
});

const dom = {
  canvas: document.getElementById('scene'),
  loading: document.getElementById('loading'),
  nav: document.getElementById('quick-nav'),
  playPause: document.getElementById('play-pause'),
  speed: document.getElementById('speed'),
  speedReadout: document.getElementById('speed-readout'),
  orbitToggle: document.getElementById('orbit-toggle'),
  hoverLabel: document.getElementById('hover-label'),
  infoPanel: document.getElementById('info-panel'),
  infoName: document.getElementById('info-name'),
  infoFields: document.getElementById('info-fields'),
  infoFact: document.getElementById('info-fact'),
  infoClose: document.getElementById('info-close'),
  infoBack: document.getElementById('info-back'),
  help: document.getElementById('help'),
};

const nodes = new Map();
const hoverTargets = [];
const orbitLines = [];
const fitPoints = [];

let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let clock = null;
let starMaterial = null;
let starGroup = null;
let moonNode = null;
let moonMesh = null;

let simTime = 0;
let speed = 1;
let playing = true;
let focusedKey = null;
let flight = null;
let hoverKey = null;
let pointer = null;
let firstFrame = true;
let overviewPos = BASE_OVERVIEW.clone();

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const lastFollow = new THREE.Vector3();
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const fitCam = new THREE.Vector3();
const fitForward = new THREE.Vector3();
const fitRight = new THREE.Vector3();
const fitUp = new THREE.Vector3();
const fitVec = new THREE.Vector3();

/* ------------------------------------------------------------------ *
 * boot
 * ------------------------------------------------------------------ */

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    init();
    clock = new THREE.Clock();
    clock.start();
    renderer.setAnimationLoop(frame);
  });
});

function init() {
  // every texture is generated here, before the first frame is rendered
  const textures = createTextures();

  renderer = new THREE.WebGLRenderer({ canvas: dom.canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 3000);
  camera.position.copy(BASE_OVERVIEW);

  controls = new OrbitControls(camera, dom.canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = MAX_DISTANCE;
  controls.enablePan = false;
  controls.target.set(0, 0, 0);

  buildSystem(textures);
  buildOrbitLines();
  buildStars(textures.star);
  buildGlow(textures.glow);
  buildLights();
  buildFitPoints();

  computeOverview();
  camera.position.copy(overviewPos);
  controls.update();

  bindHud();
  syncSheet();
  window.addEventListener('resize', onResize);
}

/* ------------------------------------------------------------------ *
 * scene construction
 * ------------------------------------------------------------------ */

function buildSystem(textures) {
  for (const data of BODIES) {
    const pivot = new THREE.Group();
    pivot.rotation.x = data.inclination * DEG;
    scene.add(pivot);

    const posNode = new THREE.Group();
    pivot.add(posNode);

    const tiltNode = new THREE.Group();
    tiltNode.rotation.z = data.tilt * DEG;
    posNode.add(tiltNode);

    const material = new THREE.MeshStandardMaterial({
      map: textures[data.key],
      roughness: 0.95,
      metalness: 0,
    });
    if (data.emissive) {
      material.emissive.set(data.emissive);
      material.emissiveMap = textures[data.key];
    }

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 64, 32), material);
    mesh.userData.key = data.key;
    tiltNode.add(mesh);

    if (data.rings) {
      const inner = data.radius * RING_INNER;
      const outer = data.radius * RING_OUTER;
      const geometry = new THREE.RingGeometry(inner, outer, 180, 1);
      const position = geometry.attributes.position;
      const uv = geometry.attributes.uv;
      for (let i = 0; i < position.count; i++) {
        const radius = Math.hypot(position.getX(i), position.getY(i));
        uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
      }
      geometry.rotateX(-Math.PI / 2);
      const ringMaterial = new THREE.MeshStandardMaterial({
        map: textures.ring,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.95,
        metalness: 0,
        depthWrite: false,
      });
      tiltNode.add(new THREE.Mesh(geometry, ringMaterial));
    }

    nodes.set(data.key, {
      data,
      pivot,
      posNode,
      tiltNode,
      mesh,
      material,
      baseEmissive: material.emissive.clone(),
      worldPos: new THREE.Vector3(),
    });
    hoverTargets.push(mesh);
  }

  const earth = nodes.get('earth');
  moonNode = new THREE.Group();
  earth.posNode.add(moonNode);
  const moonMaterial = new THREE.MeshStandardMaterial({
    map: textures.moon,
    roughness: 0.95,
    metalness: 0,
  });
  moonMesh = new THREE.Mesh(new THREE.SphereGeometry(MOON.radius, 48, 24), moonMaterial);
  moonNode.add(moonMesh);
}

function buildOrbitLines() {
  for (const data of BODIES) {
    if (data.orbitRadius <= 0) continue;
    const points = [];
    for (let i = 0; i < 256; i++) {
      const a = (i / 256) * TAU;
      points.push(new THREE.Vector3(Math.cos(a) * data.orbitRadius, 0, -Math.sin(a) * data.orbitRadius));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: 0x6f8fb0,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const line = new THREE.LineLoop(geometry, material);
    nodes.get(data.key).pivot.add(line);
    orbitLines.push(line);
  }
}

function buildStars(texture) {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const next = seededRandom(0x51a7c0de);
  const white = new THREE.Color('#ffffff');
  const blue = new THREE.Color('#cfe3ff');
  const warm = new THREE.Color('#ffd9a0');
  const minR = 300;
  const maxR = 900;
  const minR3 = minR * minR * minR;
  const maxR3 = maxR * maxR * maxR;

  for (let i = 0; i < STAR_COUNT; i++) {
    const z = next() * 2 - 1;
    const phi = next() * TAU;
    const ring = Math.sqrt(1 - z * z);
    const radius = Math.cbrt(minR3 + next() * (maxR3 - minR3));
    positions[i * 3] = Math.cos(phi) * ring * radius;
    positions[i * 3 + 1] = z * radius;
    positions[i * 3 + 2] = Math.sin(phi) * ring * radius;

    const tint = next();
    const color = tint < 0.7 ? white : tint < 0.9 ? blue : warm;
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;

    const bucket = next();
    if (bucket < 0.6) sizes[i] = 0.6 + next() * 0.3;
    else if (bucket < 0.9) sizes[i] = 1.0 + next() * 0.4;
    else sizes[i] = 1.6 + next() * 0.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('starColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('starSize', new THREE.BufferAttribute(sizes, 1));

  starMaterial = new THREE.ShaderMaterial({
    // per-star size attribute with sizeAttenuation: gl_PointSize falls off with 1/distance
    uniforms: {
      uMap: { value: texture },
      uScale: { value: window.innerHeight / 2 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uSizeScale: { value: 2.2 },
    },
    vertexShader: [
      'attribute float starSize;',
      'attribute vec3 starColor;',
      'uniform float uScale;',
      'uniform float uPixelRatio;',
      'uniform float uSizeScale;',
      'varying vec3 vColor;',
      'void main() {',
      '  vColor = starColor;',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_PointSize = starSize * uSizeScale * uPixelRatio * (uScale / max(0.001, -mv.z));',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D uMap;',
      'varying vec3 vColor;',
      'void main() {',
      '  vec4 sprite = texture2D(uMap, gl_PointCoord);',
      '  if (sprite.a < 0.01) discard;',
      '  gl_FragColor = vec4(vColor * sprite.rgb, sprite.a);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  starGroup = new THREE.Group();
  starGroup.add(new THREE.Points(geometry, starMaterial));
  scene.add(starGroup);
}

function buildGlow(texture) {
  const warm = new THREE.Color('#ffcf8a');
  const specs = [
    { size: 30, opacity: 0.35 },
    { size: 21, opacity: 0.5 },
  ];
  for (const spec of specs) {
    const material = new THREE.SpriteMaterial({
      map: texture,
      color: warm,
      transparent: true,
      opacity: spec.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(spec.size, spec.size, 1);
    scene.add(sprite);
  }
}

function buildLights() {
  const sunLight = new THREE.PointLight(new THREE.Color('#fff2dc'), 2.0, 0, 0);
  scene.add(sunLight);
  scene.add(new THREE.AmbientLight(new THREE.Color('#223344'), 0.35));
}

function buildFitPoints() {
  for (const data of BODIES) {
    if (data.orbitRadius <= 0) continue;
    const radius = data.orbitRadius + data.radius;
    for (let i = 0; i < FIT_SAMPLES; i++) {
      const a = (i / FIT_SAMPLES) * TAU;
      fitPoints.push(
        new THREE.Vector3(Math.cos(a) * radius, 0, -Math.sin(a) * radius)
          .applyAxisAngle(X_AXIS, data.inclination * DEG)
      );
    }
  }
}

function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state ^ (state << 13)) >>> 0;
    state = (state ^ (state >>> 17)) >>> 0;
    state = (state ^ (state << 5)) >>> 0;
    return state / 4294967296;
  };
}

/* ------------------------------------------------------------------ *
 * camera framing
 * ------------------------------------------------------------------ */

function computeOverview() {
  const vHalf = (camera.fov * DEG) / 2;
  const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
  const limit = Math.tan(Math.min(vHalf, hHalf)) * FIT_MARGIN;
  let scale = 1;
  for (let iter = 0; iter < 20; iter++) {
    fitCam.copy(BASE_OVERVIEW).multiplyScalar(scale);
    fitForward.copy(fitCam).multiplyScalar(-1).normalize();
    fitRight.crossVectors(fitForward, camera.up).normalize();
    fitUp.crossVectors(fitRight, fitForward).normalize();
    let worst = 0;
    for (let i = 0; i < fitPoints.length; i++) {
      fitVec.subVectors(fitPoints[i], fitCam);
      const depth = fitVec.dot(fitForward);
      if (depth < 1) { worst = Infinity; break; }
      const x = Math.abs(fitVec.dot(fitRight)) / depth;
      const y = Math.abs(fitVec.dot(fitUp)) / depth;
      if (x > worst) worst = x;
      if (y > worst) worst = y;
    }
    if (worst <= limit) break;
    scale *= worst / limit;
    if (scale > 8) break;
  }
  overviewPos.copy(BASE_OVERVIEW).multiplyScalar(scale);
}

function focusDistance(data) {
  if (data.key === 'sun') return SUN_FOCUS_DISTANCE;
  return Math.max(6 * data.radius, 6);
}

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  starMaterial.uniforms.uScale.value = height / 2;
  starMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();

  const atOverview = !focusedKey && !flight && camera.position.distanceTo(overviewPos) < 0.5;
  computeOverview();
  if (atOverview) {
    camera.position.copy(overviewPos);
    controls.target.set(0, 0, 0);
    controls.update();
  }
  syncSheet();
}

/* ------------------------------------------------------------------ *
 * simulation
 * ------------------------------------------------------------------ */

function frame() {
  const delta = clock.getDelta();
  if (playing && speed > 0) simTime += delta * speed;

  updateBodies(simTime);
  updateCamera(delta);
  controls.update();
  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    window.setTimeout(revealScene, 300);
  }
}

function revealScene() {
  dom.loading.classList.add('is-hidden');
  window.setTimeout(() => { dom.loading.hidden = true; }, 500);
}

function updateBodies(t) {
  for (const data of BODIES) {
    const node = nodes.get(data.key);
    if (data.orbitRadius > 0) {
      const angle = data.initialAngle * DEG + (TAU * t) / data.period;
      const x = Math.cos(angle) * data.orbitRadius;
      const z = -Math.sin(angle) * data.orbitRadius;
      node.posNode.position.set(x, 0, z);
      node.worldPos.set(x, 0, z).applyAxisAngle(X_AXIS, data.inclination * DEG);
    } else {
      node.posNode.position.set(0, 0, 0);
      node.worldPos.set(0, 0, 0);
    }
    const spin = (TAU * t) / data.spinPeriod;
    node.mesh.rotation.y = data.retrograde ? -spin : spin;
  }

  const moonAngle = MOON.initialAngle * DEG + (TAU * t) / MOON.period;
  moonNode.position.set(Math.cos(moonAngle) * MOON.orbitRadius, 0, -Math.sin(moonAngle) * MOON.orbitRadius);
  moonMesh.rotation.y = moonAngle;

  if (!reducedMotion) {
    starGroup.rotation.y = STAR_DRIFT_RATE * t;
  }
}

function updateCamera(delta) {
  if (flight) {
    flight.elapsed += delta;
    const k = Math.min(flight.elapsed / flight.duration, 1);
    const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    let endPos;
    let endTarget;
    if (flight.key) {
      const node = nodes.get(flight.key);
      endTarget = tmpB.copy(node.worldPos);
      endPos = tmpA.copy(node.worldPos).addScaledVector(flight.direction, flight.distance);
    } else {
      endTarget = tmpB.set(0, 0, 0);
      endPos = tmpA.copy(overviewPos);
    }
    camera.position.lerpVectors(flight.fromPos, endPos, eased);
    controls.target.lerpVectors(flight.fromTarget, endTarget, eased);
    if (k >= 1) {
      const key = flight.key;
      flight = null;
      if (key) lastFollow.copy(nodes.get(key).worldPos);
    }
    return;
  }

  if (focusedKey) {
    const node = nodes.get(focusedKey);
    tmpA.copy(node.worldPos).sub(lastFollow);
    controls.target.add(tmpA);
    camera.position.add(tmpA);
    lastFollow.copy(node.worldPos);
  }
}

/* ------------------------------------------------------------------ *
 * selection, flights, info panel
 * ------------------------------------------------------------------ */

function selectBody(key) {
  const node = nodes.get(key);
  if (!node) return;
  focusedKey = key;
  startFlight(key);
  openInfo(key);
  markNav(key);
}

function startFlight(key) {
  let direction = null;
  let distance = 0;
  if (key) {
    const node = nodes.get(key);
    distance = focusDistance(node.data);
    direction = camera.position.clone().sub(node.worldPos);
    if (direction.lengthSq() < 1e-4) direction.set(0, 0.35, 1);
    direction.normalize();
    if (direction.y < 0.18) {
      direction.y = 0.18;
      direction.normalize();
    }
    controls.minDistance = Math.min(MIN_DISTANCE, distance);
  } else {
    controls.minDistance = MIN_DISTANCE;
  }
  flight = {
    key,
    direction,
    distance,
    elapsed: 0,
    duration: reducedMotion ? FLIGHT_SECONDS_REDUCED : FLIGHT_SECONDS,
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
  };
}

function resetView() {
  focusedKey = null;
  closeInfo();
  markNav(null);
  startFlight(null);
}

function openInfo(key) {
  const info = INFO[key];
  dom.infoName.textContent = info.name;
  dom.infoFields.textContent = '';
  for (let i = 0; i < FIELD_LABELS.length; i++) {
    const label = document.createElement('dt');
    label.textContent = FIELD_LABELS[i];
    const value = document.createElement('dd');
    value.textContent = info.values[i];
    dom.infoFields.append(label, value);
  }
  dom.infoFact.textContent = info.fact;
  dom.infoPanel.hidden = false;
  syncSheet();
}

function closeInfo() {
  if (dom.infoPanel.hidden) return;
  dom.infoPanel.hidden = true;
  syncSheet();
}

function syncSheet() {
  const height = dom.infoPanel.hidden ? 0 : dom.infoPanel.offsetHeight;
  document.documentElement.style.setProperty('--sheet-h', `${height}px`);
}

function markNav(key) {
  const buttons = dom.nav.querySelectorAll('button[data-body]');
  for (const button of buttons) {
    const selected = button.dataset.body === key;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  }
}

/* ------------------------------------------------------------------ *
 * hover
 * ------------------------------------------------------------------ */

function setHover(key) {
  if (hoverKey === key) return;
  if (hoverKey) {
    const node = nodes.get(hoverKey);
    node.mesh.scale.setScalar(1);
    node.material.emissive.copy(node.baseEmissive);
  }
  hoverKey = key;
  if (key) {
    const node = nodes.get(key);
    node.mesh.scale.setScalar(HOVER_SCALE);
    node.material.emissive.set(HOVER_EMISSIVE);
    dom.hoverLabel.textContent = node.data.name;
    dom.hoverLabel.hidden = false;
    dom.canvas.style.cursor = 'pointer';
  } else {
    dom.hoverLabel.hidden = true;
    dom.canvas.style.cursor = '';
  }
}

function pickBody(clientX, clientY) {
  const rect = dom.canvas.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(hoverTargets, false);
  return hits.length > 0 ? hits[0].object.userData.key : null;
}

function updateHover(clientX, clientY) {
  const key = pickBody(clientX, clientY);
  setHover(key);
  if (key) {
    dom.hoverLabel.style.transform = `translate(${clientX + 12}px, ${clientY + 12}px)`;
  }
}

/* ------------------------------------------------------------------ *
 * input
 * ------------------------------------------------------------------ */

function bindHud() {
  dom.playPause.addEventListener('click', () => setPlaying(!playing));
  dom.speed.addEventListener('input', () => {
    speed = Number(dom.speed.value);
    dom.speedReadout.textContent = `${speed.toFixed(1)}×`;
  });
  dom.orbitToggle.addEventListener('change', () => {
    const visible = dom.orbitToggle.checked;
    for (const line of orbitLines) line.visible = visible;
  });
  for (const button of dom.nav.querySelectorAll('button[data-body]')) {
    button.addEventListener('click', () => selectBody(button.dataset.body));
  }
  dom.infoClose.addEventListener('click', closeInfo);
  dom.infoBack.addEventListener('click', resetView);

  window.addEventListener('keydown', onKeyDown);
  dom.canvas.addEventListener('pointerdown', onPointerDown);
  dom.canvas.addEventListener('pointermove', onPointerMove);
  dom.canvas.addEventListener('pointerleave', () => setHover(null));
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', () => { pointer = null; });
}

function setPlaying(value) {
  playing = value;
  dom.playPause.textContent = playing ? 'Pause' : 'Play';
  dom.playPause.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

function onKeyDown(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;

  if (key === ' ' || event.code === 'Space') {
    event.preventDefault();
    setPlaying(!playing);
    return;
  }
  if (key === 'Escape') {
    if (!dom.help.hidden) closeHelp();
    else if (focusedKey) resetView();
    return;
  }
  if (key === 'h' || key === 'H') {
    toggleHelp();
    return;
  }
  if (key === 'r' || key === 'R') {
    resetView();
    return;
  }
  if (key >= '1' && key <= '9') {
    const data = BODIES[Number(key) - 1];
    if (data) selectBody(data.key);
  }
}

function toggleHelp() {
  dom.help.hidden = !dom.help.hidden;
}

function closeHelp() {
  dom.help.hidden = true;
}

function onPointerDown(event) {
  if (event.button !== 0) return;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
}

function onPointerMove(event) {
  if (pointer && pointer.id === event.pointerId) {
    const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    if (moved > pointer.moved) pointer.moved = moved;
    return;
  }
  updateHover(event.clientX, event.clientY);
}

function onPointerUp(event) {
  if (!pointer || pointer.id !== event.pointerId) return;
  const state = pointer;
  pointer = null;

  if (state.moved >= CLICK_SLOP) {
    updateHover(event.clientX, event.clientY);
    return;
  }

  const key = pickBody(event.clientX, event.clientY);
  if (key) selectBody(key);
  else if (focusedKey) resetView();
}
