// ORBITAL entry point: renderer, scene, camera rig, HUD and the single loop.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BODIES, SCENE, TIME } from './js/data.js';
import { createLights, createRenderer, createStarfield } from './js/scene.js';
import { createSolarSystem } from './js/solar.js';
import { createCameraRig } from './js/focus.js';
import { createInteraction } from './js/interaction.js';
import { createHud } from './js/hud.js';

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersReducedMotion = () => motionQuery.matches;
const afterNextPaint = () => new Promise((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
});

const start = async () => {
  // Let the loading overlay paint before the (synchronous) texture work.
  await afterNextPaint();

  const canvas = document.getElementById('stage');
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SCENE.background);

  const camera = new THREE.PerspectiveCamera(
    SCENE.camera.fov,
    window.innerWidth / window.innerHeight,
    SCENE.camera.near,
    SCENE.camera.far,
  );
  camera.position
    .set(SCENE.camera.position[0], SCENE.camera.position[1], SCENE.camera.position[2])
    .multiplyScalar(SCENE.camera.introScale);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.85;
  controls.panSpeed = 0.55;
  controls.screenSpacePanning = false;
  controls.minDistance = SCENE.camera.minDistance;
  controls.maxDistance = SCENE.camera.maxDistance;
  controls.target.set(SCENE.camera.target[0], SCENE.camera.target[1], SCENE.camera.target[2]);

  createLights(scene);

  const starfield = createStarfield({ ...SCENE.stars, pixelRatio: renderer.getPixelRatio() });
  scene.add(starfield.points);

  const solar = createSolarSystem({
    scene,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    reducedMotion: prefersReducedMotion,
  });

  const rig = createCameraRig({
    camera,
    controls,
    overviewPosition: new THREE.Vector3(SCENE.camera.position[0], SCENE.camera.position[1], SCENE.camera.position[2]),
    overviewTarget: new THREE.Vector3(SCENE.camera.target[0], SCENE.camera.target[1], SCENE.camera.target[2]),
    reducedMotion: prefersReducedMotion,
  });

  let playing = true;
  let speed = TIME.initial;
  let simTime = 0;

  const selectBody = (key) => {
    const body = solar.getBody(key);
    if (!body) return;
    rig.focus(body);
    hud.setActive(body.key);
    hud.openPanel(body.data);
  };

  const resetView = () => {
    rig.reset();
    hud.setActive(null);
    hud.closePanel();
  };

  const setPlaying = (next) => {
    playing = next;
    hud.setPlaying(playing);
  };

  const setSpeed = (value) => {
    speed = value;
    hud.setSpeed(value);
  };

  const hud = createHud({
    bodies: BODIES,
    time: TIME,
    handlers: {
      focus: selectBody,
      reset: resetView,
      togglePlay: () => setPlaying(!playing),
      speed: setSpeed,
      orbits: (visible) => solar.setOrbitLinesVisible(visible),
    },
  });

  const interaction = createInteraction({
    canvas,
    camera,
    targets: solar.pickables,
    onHover: (body, x, y) => {
      canvas.style.cursor = body ? 'pointer' : '';
      solar.setHovered(body);
      hud.setHoverLabel(body ? body.name : null, x, y);
    },
    onPick: (body) => {
      if (body) selectBody(body.key);
      else resetView();
    },
  });

  hud.setPlaying(playing);
  hud.setSpeed(speed);
  hud.setOrbits(true);

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    starfield.setPixelRatio(renderer.getPixelRatio());
    hud.handleResize();
  };
  window.addEventListener('resize', resize);

  // A manual grab during the intro or a flight hands control back immediately.
  canvas.addEventListener('pointerdown', () => rig.cancel(), { passive: true });
  canvas.addEventListener('wheel', () => rig.cancel(), { passive: true });

  const clock = new THREE.Clock();
  let firstFrame = true;

  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), 0.05);
    if (playing) simTime += delta * speed;
    const timeFlow = playing ? Math.min(1, speed) : 0;
    solar.update(simTime, delta);
    rig.update(delta);
    if (!rig.isFlying()) controls.update();
    if (!prefersReducedMotion()) starfield.points.rotation.y += delta * SCENE.stars.drift * timeFlow;
    interaction.update();
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      hud.hideLoading();
    }
  });

  rig.reset();
};

start();
