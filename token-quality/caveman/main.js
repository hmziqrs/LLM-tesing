import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWorld } from './js/scene.js';
import { createInteraction } from './js/interaction.js';
import { initHud } from './js/hud.js';

const HOME_POSITION = new THREE.Vector3(0, 66, 122);
const HOME_TARGET = new THREE.Vector3(0, 0, 0);
const MAX_PIXEL_RATIO = 2;
const MAX_FRAME_DELTA = 0.1;

const pixelRatio = () => Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(pixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 4000);
camera.position.copy(HOME_POSITION);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.6;
controls.maxDistance = 420;
controls.target.copy(HOME_TARGET);

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const world = createWorld({ anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), pixelRatio: pixelRatio() });
scene.add(world.root);

const state = { playing: true, speed: 1, orbits: true };
let interaction = null;

const hud = initHud({
  onFocusBody: (id) => interaction.focusById(id),
  onReset: () => interaction.reset(),
  onTogglePlay: () => setPlaying(!state.playing),
  onSpeed: (speed) => setSpeed(speed),
  onToggleOrbits: () => setOrbits(!state.orbits),
  onEscape: () => interaction.reset(),
});

const setPlaying = (playing) => {
  state.playing = playing;
  hud.setPlaying(playing);
};

const setSpeed = (speed) => {
  state.speed = speed;
  hud.setSpeed(speed);
};

const setOrbits = (visible) => {
  state.orbits = visible;
  world.setOrbitLinesVisible(visible);
  hud.setOrbits(visible);
};

interaction = createInteraction({
  camera,
  controls,
  domElement: canvas,
  world,
  homePosition: HOME_POSITION,
  homeTarget: HOME_TARGET,
  onSelect: (entry) => {
    hud.setSelection(entry ? entry.def.id : null);
    if (entry) hud.showBody(entry.def);
    else hud.hideBody();
  },
  onHover: (entry, x, y) => hud.setHover(entry, x, y),
});

world.setReducedMotion(motionQuery.matches);
interaction.setReducedMotion(motionQuery.matches);
motionQuery.addEventListener('change', (event) => {
  world.setReducedMotion(event.matches);
  interaction.setReducedMotion(event.matches);
});

const handleResize = () => {
  const ratio = pixelRatio();
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  world.setPixelRatio(ratio);
  hud.relayout();
};

window.addEventListener('resize', handleResize);

const clock = new THREE.Clock();
let simTime = 0;
let firstFrame = true;

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), MAX_FRAME_DELTA);
  simTime += delta * (state.playing ? state.speed : 0);
  world.advance(simTime);
  interaction.update(delta);
  controls.update();
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    hud.finishLoading();
  }
});
