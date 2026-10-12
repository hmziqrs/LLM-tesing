// Pointer handling: raycast hover, click-vs-drag detection, touch taps.

import * as THREE from 'three';

const DRAG_TOLERANCE = 8;
const TAP_DURATION = 700;

export const createInteraction = ({ canvas, camera, targets, onHover, onPick }) => {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hits = [];
  let pointerInside = false;
  let pointerX = 0;
  let pointerY = 0;
  let hovered = null;
  let down = null;

  const pickAt = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    hits.length = 0;
    raycaster.intersectObjects(targets, false, hits);
    return hits.length > 0 ? hits[0].object.userData.body : null;
  };

  const setHovered = (body) => {
    if (hovered === body) return;
    hovered = body;
    onHover(body, pointerX, pointerY);
  };

  const handlePointerMove = (event) => {
    if (event.pointerType === 'touch') return;
    pointerInside = true;
    pointerX = event.clientX;
    pointerY = event.clientY;
    setHovered(pickAt(pointerX, pointerY));
  };

  const handlePointerLeave = () => {
    pointerInside = false;
    setHovered(null);
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;
    down = { x: event.clientX, y: event.clientY, time: performance.now(), id: event.pointerId };
  };

  const handlePointerUp = (event) => {
    if (!down || event.pointerId !== down.id) return;
    const travelled = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    const held = performance.now() - down.time;
    down = null;
    if (travelled > DRAG_TOLERANCE || held > TAP_DURATION) return;
    onPick(pickAt(event.clientX, event.clientY));
  };

  const handlePointerCancel = () => {
    down = null;
  };

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerCancel);

  // Bodies keep moving under a still cursor, so re-test while hovering.
  const update = () => {
    if (pointerInside && hovered) setHovered(pickAt(pointerX, pointerY));
  };

  return { update };
};
