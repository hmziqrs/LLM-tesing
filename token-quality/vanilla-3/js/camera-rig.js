/**
 * Camera behaviour: the default overview framing, the eased flight to a body,
 * and the rigid follow that keeps a focused body centred while still handing
 * control to OrbitControls for drag, pinch and zoom.
 */

import * as THREE from 'three';
import { BODY_BY_ID } from './data.js';

const ORIGIN = new THREE.Vector3(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const OVERVIEW_DISTANCE = 118;
const OVERVIEW_ASPECT = 1.15;
const OVERVIEW_MAX_DISTANCE = 250;
const OVERVIEW_ELEVATION = (34 * Math.PI) / 180;
const FOCUS_FLIGHT = 1.0;
const RESET_FLIGHT = 1.05;
const FOLLOW_RAMP = 4;
const REDUCED_FLIGHT_CAP = 0.2;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createCameraRig({ camera, controls, world, isReducedMotion = () => false }) {
  const _flightPos = new THREE.Vector3();
  const _flightTarget = new THREE.Vector3();
  const _bodyPos = new THREE.Vector3();
  const _outward = new THREE.Vector3();
  const _side = new THREE.Vector3();
  const _offsetDir = new THREE.Vector3();
  const _followDelta = new THREE.Vector3();

  let state = 'overview';
  let selectedId = null;
  let followBlend = 1;
  let flight = null;

  const flightTime = (duration) => (isReducedMotion() ? Math.min(duration, REDUCED_FLIGHT_CAP) : duration);

  /** Wide aspect ratios need less distance; portrait needs a lot more. */
  const homeDistance = () =>
    clamp(OVERVIEW_DISTANCE * Math.max(1, OVERVIEW_ASPECT / camera.aspect), OVERVIEW_DISTANCE, OVERVIEW_MAX_DISTANCE);

  const writeHome = (out) => {
    const distance = homeDistance();
    return out.set(0, Math.sin(OVERVIEW_ELEVATION) * distance, Math.cos(OVERVIEW_ELEVATION) * distance);
  };

  const writeFocusTarget = (id, out) => world.getWorldPosition(id, out);

  /** Sunwards, slightly above and off to one side: a lit, readable vantage point. */
  const writeFocusPosition = (id, out) => {
    const def = BODY_BY_ID.get(id);
    world.getWorldPosition(id, _bodyPos);
    if (def.isStar) {
      // High above the ecliptic: keeps passing planets out of the lens.
      _offsetDir.set(0, 1.15, 1).normalize();
    } else {
      _outward.copy(_bodyPos).normalize();
      _side.crossVectors(_outward, UP).normalize();
      _offsetDir.copy(_outward).multiplyScalar(-0.55).addScaledVector(UP, 0.72).addScaledVector(_side, 0.28).normalize();
    }
    return out.copy(_bodyPos).addScaledVector(_offsetDir, def.viewDistance);
  };

  const startFlight = (duration, getPos, getTarget, onDone) => {
    flight = {
      time: 0,
      duration: flightTime(duration),
      getPos,
      getTarget,
      onDone,
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone()
    };
  };

  return {
    focus(id) {
      selectedId = id;
      followBlend = 0;
      state = 'transition';
      const def = BODY_BY_ID.get(id);
      startFlight(
        def.isStar ? FOCUS_FLIGHT + 0.1 : FOCUS_FLIGHT,
        (out) => writeFocusPosition(id, out),
        (out) => writeFocusTarget(id, out),
        () => {
          state = 'focus';
          followBlend = 1;
        }
      );
    },

    reset() {
      selectedId = null;
      state = 'transition';
      startFlight(
        RESET_FLIGHT,
        writeHome,
        (out) => out.copy(ORIGIN),
        () => {
          state = 'overview';
        }
      );
    },

    /** Used on boot: puts the camera straight at the overview without a flight. */
    snapToOverview() {
      flight = null;
      selectedId = null;
      state = 'overview';
      followBlend = 1;
      writeHome(camera.position);
      controls.target.copy(ORIGIN);
      controls.update();
    },

    /** Hands control back to the user mid-flight without a jump. */
    cancelFlight() {
      if (!flight) return;
      flight = null;
      state = selectedId ? 'focus' : 'overview';
      followBlend = 0;
    },

    /** Keeps the system in frame after a resize, without touching the orientation. */
    refitOverview() {
      if (state !== 'overview' || flight) return;
      const distance = camera.position.distanceTo(controls.target);
      const fit = homeDistance();
      if (distance < fit * 0.98) {
        camera.position.sub(controls.target).multiplyScalar(fit / distance).add(controls.target);
      }
    },

    update(delta) {
      if (flight) {
        flight.time += delta;
        const progress = Math.min(flight.time / flight.duration, 1);
        const eased = easeInOutCubic(progress);
        flight.getTarget(_flightTarget);
        flight.getPos(_flightPos);
        camera.position.lerpVectors(flight.fromPos, _flightPos, eased);
        controls.target.lerpVectors(flight.fromTarget, _flightTarget, eased);
        if (progress >= 1) {
          const done = flight.onDone;
          flight = null;
          done();
        }
        return;
      }

      if (state === 'focus' && selectedId) {
        followBlend = Math.min(1, followBlend + FOLLOW_RAMP * delta);
        world.getWorldPosition(selectedId, _bodyPos);
        _followDelta.subVectors(_bodyPos, controls.target).multiplyScalar(followBlend);
        controls.target.add(_followDelta);
        camera.position.add(_followDelta);
      }
    }
  };
}
