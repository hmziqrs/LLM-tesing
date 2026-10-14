/**
 * ORBITAL entry point: renderer and scene setup, input handling (hover, click,
 * keyboard) and the single animation loop that drives motion, camera and HUD.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { NAV_BODIES, BODY_BY_ID } from './js/data.js';
import { createTextureSet } from './js/textures.js';
import { createWorld } from './js/world.js';
import { createCameraRig } from './js/camera-rig.js';
import { createHud } from './js/hud.js';

const MAX_PIXEL_RATIO = 2;
const MAX_FRAME_DELTA = 0.1;
const POINTER_SLOP = 6;
const CLICK_MS = 500;

const canvas = document.getElementById('viewport');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  renderer = null;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2200);
camera.position.set(0, 74, 110);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.8;
controls.enablePan = false;
controls.minDistance = 1.6;
controls.maxDistance = 340;

const time = { playing: true, speed: 1, simTime: 0 };
const pointer = { x: 0, y: 0, inside: false, down: false, moved: false, downX: 0, downY: 0, downTime: 0, id: -1 };
const ndc = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const clock = new THREE.Clock();

let world = null;
let rig = null;
let hoveredId = null;
let firstFrame = true;

const hud = createHud({
  onFocus: (id) => focusBody(id),
  onReset: () => resetView(),
  onTogglePlay: () => togglePlay(),
  onSpeedChange: (value) => {
    time.speed = value;
  },
  onToggleOrbits: (visible) => world?.setOrbitsVisible(visible)
});

function focusBody(id) {
  const def = world ? BODY_BY_ID.get(id) : null;
  if (!def) return;
  world.setSelected(id);
  hud.setSelection(id);
  hud.showInfo(def);
  rig.focus(id);
}

function resetView() {
  if (!world) return;
  world.setSelected(null);
  hud.setSelection(null);
  hud.hideInfo();
  rig.reset();
}

function togglePlay() {
  time.playing = !time.playing;
  hud.setPlaying(time.playing);
}

function toggleHelp() {
  hud.setHelpVisible(!hud.isHelpVisible());
}

function updateNdc(event) {
  const rect = canvas.getBoundingClientRect();
  ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function pickBody(event) {
  if (!world) return null;
  updateNdc(event);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(world.pickTargets, false);
  return hits.length ? hits[0].object.userData.bodyId : null;
}

function setHovered(id) {
  if (hoveredId === id) return;
  hoveredId = id;
  world.setHovered(id);
  canvas.classList.toggle('is-pointer', Boolean(id));
  hud.setHover(id ? BODY_BY_ID.get(id).name : null);
  if (id) hud.moveHoverLabel(pointer.x, pointer.y);
}

function updateHover() {
  if (!world) return;
  let id = null;
  if (pointer.inside) {
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(world.pickTargets, false);
    if (hits.length) id = hits[0].object.userData.bodyId;
  }
  setHovered(id);
}

function onPointerMove(event) {
  pointer.inside = true;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  updateNdc(event);
  if (pointer.down && !pointer.moved) {
    const dx = event.clientX - pointer.downX;
    const dy = event.clientY - pointer.downY;
    if (dx * dx + dy * dy > POINTER_SLOP * POINTER_SLOP) pointer.moved = true;
  }
  if (hoveredId) hud.moveHoverLabel(pointer.x, pointer.y);
}

function onPointerDown(event) {
  pointer.down = true;
  pointer.id = event.pointerId;
  pointer.downX = event.clientX;
  pointer.downY = event.clientY;
  pointer.downTime = performance.now();
  pointer.moved = false;
  canvas.classList.add('is-dragging');
}

function onPointerUp(event) {
  if (!pointer.down) return;
  pointer.down = false;
  canvas.classList.remove('is-dragging');
  if (event.pointerId !== pointer.id) return;
  if (pointer.moved || performance.now() - pointer.downTime > CLICK_MS) return;
  const bodyId = pickBody(event);
  if (bodyId) focusBody(bodyId);
  else resetView();
}

function onPointerLeave() {
  pointer.inside = false;
  setHovered(null);
}

function onKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey || !world) return;
  const target = event.target;
  const tag = target instanceof HTMLElement ? target.tagName : '';

  if (event.key === 'Escape') {
    if (hud.isHelpVisible()) hud.setHelpVisible(false);
    else resetView();
    return;
  }
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (event.key === ' ') {
    if (tag === 'BUTTON') return;
    event.preventDefault();
    togglePlay();
    return;
  }
  if (event.key.length === 1 && event.key >= '1' && event.key <= '9') {
    const body = NAV_BODIES[Number(event.key) - 1];
    if (body) focusBody(body.id);
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'r') resetView();
  else if (key === 'h') toggleHelp();
}

function resize() {
  if (!renderer) return;
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  rig?.refitOverview();
}

function frame() {
  const delta = Math.min(clock.getDelta(), MAX_FRAME_DELTA);
  if (time.playing) time.simTime += delta * time.speed;

  world.advance(time.simTime, delta, motionQuery.matches, camera.position.length());
  scene.updateMatrixWorld();
  rig.update(delta);
  controls.update();
  camera.updateMatrixWorld();
  updateHover();
  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    hud.hideLoading();
  }
  window.requestAnimationFrame(frame);
}

function showUnsupported() {
  const message = document.querySelector('#loading p');
  if (message) message.textContent = 'WebGL is not available in this browser';
}

async function boot() {
  if (!renderer) {
    showUnsupported();
    return;
  }

  const textures = await createTextureSet({
    anisotropy: renderer.capabilities.getMaxAnisotropy(),
    onProgress: (fraction) => hud.setLoadingProgress(fraction),
    yieldFrame: () => new Promise((resolve) => window.requestAnimationFrame(() => resolve()))
  });

  world = createWorld(scene, textures);
  resize();
  rig = createCameraRig({ camera, controls, world, isReducedMotion: () => motionQuery.matches });
  rig.snapToOverview();

  window.addEventListener('resize', resize);
  document.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  controls.addEventListener('start', () => rig.cancelFlight());

  clock.start();
  window.requestAnimationFrame(frame);
}

boot();
