// Camera rig: eased flights to a body, then a follow mode that keeps the
// camera locked to the moving body while OrbitControls stays in charge.

import * as THREE from 'three';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const createCameraRig = ({ camera, controls, overviewPosition, overviewTarget, reducedMotion }) => {
  let mode = 'overview';
  let focusBody = null;
  let elapsed = 0;
  let duration = 1;

  const fromPosition = new THREE.Vector3();
  const fromTarget = new THREE.Vector3();
  const goalPosition = new THREE.Vector3();
  const goalTarget = new THREE.Vector3();
  const goalOffset = new THREE.Vector3();
  const bodyPosition = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  const beginFlight = () => {
    elapsed = 0;
    duration = reducedMotion() ? 0.28 : 1;
    controls.enabled = false;
  };

  const applyGoal = () => {
    if (focusBody) {
      focusBody.worldPosition(bodyPosition);
      goalPosition.copy(bodyPosition).add(goalOffset);
      goalTarget.copy(bodyPosition);
    } else {
      goalPosition.copy(overviewPosition);
      goalTarget.copy(overviewTarget);
    }
  };

  const settle = () => {
    mode = focusBody ? 'follow' : 'overview';
    controls.enabled = true;
    controls.enablePan = !focusBody;
  };

  const focus = (body) => {
    focusBody = body;
    mode = 'flight';
    fromPosition.copy(camera.position);
    fromTarget.copy(controls.target);
    body.worldPosition(bodyPosition);
    direction.copy(camera.position).sub(bodyPosition);
    if (direction.lengthSq() < 1e-4) direction.set(0.7, 0.42, 0.58);
    direction.normalize().lerp(worldUp, 0.22).normalize();
    goalOffset.copy(direction).multiplyScalar(body.data.scene.focusDistance);
    controls.enablePan = false;
    beginFlight();
  };

  const reset = () => {
    if (!focusBody && mode === 'overview' && camera.position.distanceToSquared(overviewPosition) < 0.01) return;
    focusBody = null;
    mode = 'flight';
    fromPosition.copy(camera.position);
    fromTarget.copy(controls.target);
    beginFlight();
  };

  // Used when the user grabs the canvas mid-flight: land on the goal at once.
  const cancel = () => {
    if (mode !== 'flight') return;
    applyGoal();
    camera.position.copy(goalPosition);
    controls.target.copy(goalTarget);
    camera.lookAt(controls.target);
    settle();
  };

  const update = (delta) => {
    if (mode === 'flight') {
      elapsed += Math.max(0, delta);
      const t = Math.min(1, elapsed / duration);
      applyGoal();
      const e = easeInOutCubic(t);
      camera.position.lerpVectors(fromPosition, goalPosition, e);
      controls.target.lerpVectors(fromTarget, goalTarget, e);
      camera.lookAt(controls.target);
      if (t >= 1) settle();
      return;
    }
    if (mode === 'follow' && focusBody) {
      focusBody.worldPosition(bodyPosition);
      direction.copy(bodyPosition).sub(controls.target);
      camera.position.add(direction);
      controls.target.copy(bodyPosition);
    }
  };

  return {
    focus,
    reset,
    cancel,
    update,
    isFlying: () => mode === 'flight',
    isFollowing: () => mode === 'follow',
    getFocus: () => focusBody,
  };
};
