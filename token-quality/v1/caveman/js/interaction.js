import * as THREE from 'three';

const FLIGHT_SECONDS = 1;
const RETURN_SECONDS = 0.9;
const REDUCED_DURATION_FACTOR = 0.55;
const CLICK_SLOP_PX = 6;
const HOVER_EASE_PER_SECOND = 9;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export const createInteraction = ({ camera, controls, domElement, world, homePosition, homeTarget, onSelect, onHover }) => {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickTargets = world.entries.map((entry) => entry.mesh);
  const direction = new THREE.Vector3();
  const sunDirection = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const targetPosition = new THREE.Vector3();
  const bodyPosition = new THREE.Vector3();
  const moveDelta = new THREE.Vector3();
  const startPosition = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const followPosition = new THREE.Vector3();

  let mode = 'overview';
  let focused = null;
  let hovered = null;
  let progress = 0;
  let reducedMotion = false;
  let screenX = 0;
  let screenY = 0;
  let press = null;

  const flightSeconds = () => (reducedMotion ? FLIGHT_SECONDS * REDUCED_DURATION_FACTOR : FLIGHT_SECONDS);
  const returnSeconds = () => (reducedMotion ? RETURN_SECONDS * REDUCED_DURATION_FACTOR : RETURN_SECONDS);

  const setPointerFromEvent = (event) => {
    screenX = event.clientX;
    screenY = event.clientY;
    pointer.x = (screenX / window.innerWidth) * 2 - 1;
    pointer.y = -(screenY / window.innerHeight) * 2 + 1;
  };

  const pick = () => {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    return hits.length > 0 ? hits[0].object.userData.entry : null;
  };

  const setHovered = (entry) => {
    if (hovered === entry) return;
    hovered = entry;
    domElement.style.cursor = entry ? 'pointer' : '';
    if (!entry) onHover(null, screenX, screenY);
  };

  const focusEntry = (entry) => {
    if (!entry) return;
    focused = entry;
    mode = 'flying';
    progress = 0;
    controls.enabled = false;
    startPosition.copy(camera.position);
    startTarget.copy(controls.target);
    entry.anchor.getWorldPosition(bodyPosition);
    direction.subVectors(camera.position, bodyPosition);
    if (direction.lengthSq() < 1e-6) direction.set(0.3, 0.35, 1);
    direction.normalize();
    // Bias the vantage toward the sunlit hemisphere so the body is well lit.
    sunDirection.copy(bodyPosition).negate();
    if (sunDirection.lengthSq() > 1e-6) {
      sunDirection.normalize();
      direction.multiplyScalar(0.45).addScaledVector(sunDirection, 0.55).normalize();
    }
    if (direction.y < 0.16) {
      direction.y = 0.16;
      direction.normalize();
    }
    offset.copy(direction).multiplyScalar(entry.def.focusDistance);
    onSelect(entry);
  };

  const reset = () => {
    if (!focused && mode === 'overview') return;
    focused = null;
    mode = 'returning';
    progress = 0;
    controls.enabled = false;
    startPosition.copy(camera.position);
    startTarget.copy(controls.target);
    onSelect(null);
  };

  const update = (delta) => {
    for (const entry of world.entries) {
      const target = entry === hovered ? 1 : 0;
      entry.hoverT += (target - entry.hoverT) * Math.min(1, delta * HOVER_EASE_PER_SECOND);
      if (Math.abs(target - entry.hoverT) < 0.002) entry.hoverT = target;
      world.setHighlight(entry, entry.hoverT);
    }

    if (mode === 'flying') {
      progress = Math.min(1, progress + delta / flightSeconds());
      const eased = easeInOutCubic(progress);
      focused.anchor.getWorldPosition(bodyPosition);
      targetPosition.copy(bodyPosition).add(offset);
      camera.position.lerpVectors(startPosition, targetPosition, eased);
      controls.target.lerpVectors(startTarget, bodyPosition, eased);
      if (progress >= 1) {
        mode = 'follow';
        followPosition.copy(bodyPosition);
        controls.enabled = true;
      }
    } else if (mode === 'follow') {
      focused.anchor.getWorldPosition(bodyPosition);
      moveDelta.subVectors(bodyPosition, followPosition);
      camera.position.add(moveDelta);
      controls.target.add(moveDelta);
      followPosition.copy(bodyPosition);
    } else if (mode === 'returning') {
      progress = Math.min(1, progress + delta / returnSeconds());
      const eased = easeInOutCubic(progress);
      camera.position.lerpVectors(startPosition, homePosition, eased);
      controls.target.lerpVectors(startTarget, homeTarget, eased);
      if (progress >= 1) {
        mode = 'overview';
        controls.enabled = true;
      }
    }
  };

  const handlePointerMove = (event) => {
    setPointerFromEvent(event);
    setHovered(pick());
    if (hovered) onHover(hovered, screenX, screenY);
  };

  const handlePointerDown = (event) => {
    press = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event) => {
    if (!press) return;
    const dragged = Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK_SLOP_PX;
    press = null;
    if (dragged) return;
    setPointerFromEvent(event);
    const entry = pick();
    if (entry) focusEntry(entry);
    else if (focused || mode !== 'overview') reset();
    if (event.pointerType !== 'mouse') setHovered(null);
  };

  const handlePointerLeave = () => setHovered(null);
  const handlePointerCancel = () => {
    press = null;
  };

  domElement.addEventListener('pointermove', handlePointerMove);
  domElement.addEventListener('pointerdown', handlePointerDown);
  domElement.addEventListener('pointerup', handlePointerUp);
  domElement.addEventListener('pointerleave', handlePointerLeave);
  domElement.addEventListener('pointercancel', handlePointerCancel);

  return {
    update,
    focusById: (id) => focusEntry(world.byId.get(id) ?? null),
    reset,
    setReducedMotion: (value) => {
      reducedMotion = value;
    },
  };
};
