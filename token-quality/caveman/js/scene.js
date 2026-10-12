import * as THREE from 'three';
import { BODIES } from './data.js';
import { createBodyTexture, createGlowTexture, createRingTexture } from './textures.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const STAR_COUNT = 5200;
const STAR_DRIFT_RATE = 0.0045;
const STAR_INNER_RADIUS = 700;
const STAR_RADIUS_SPREAD = 900;
const ORBIT_SEGMENTS = 220;
const ORBIT_OPACITY = 0.3;
const HIGHLIGHT_COLOR = 0x86d9e6;
const SUN_LIGHT_INTENSITY = 60;

const STAR_TINTS = [
  [new THREE.Color('#ffffff'), 0.6],
  [new THREE.Color('#bcd4ff'), 0.24],
  [new THREE.Color('#ffd9b0'), 0.16],
];

const createStarfield = (pixelRatio) => {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const direction = new THREE.Vector3();

  for (let i = 0; i < STAR_COUNT; i += 1) {
    direction.randomDirection();
    const radius = STAR_INNER_RADIUS + Math.random() ** 1.5 * STAR_RADIUS_SPREAD;
    positions[i * 3] = direction.x * radius;
    positions[i * 3 + 1] = direction.y * radius;
    positions[i * 3 + 2] = direction.z * radius;

    const roll = Math.random();
    let tint = STAR_TINTS[STAR_TINTS.length - 1][0];
    let accumulated = 0;
    for (let t = 0; t < STAR_TINTS.length; t += 1) {
      accumulated += STAR_TINTS[t][1];
      if (roll <= accumulated) {
        tint = STAR_TINTS[t][0];
        break;
      }
    }
    const brightness = 0.75 + Math.random() * 0.25;
    colors[i * 3] = tint.r * brightness;
    colors[i * 3 + 1] = tint.g * brightness;
    colors[i * 3 + 2] = tint.b * brightness;

    sizes[i] = Math.random() < 0.05 ? 4 + Math.random() * 3 : 1.3 + Math.random() * 2.1;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio } },
    vertexShader: `
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (300.0 / -viewPosition.z) * uPixelRatio;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float distanceToCenter = length(gl_PointCoord - vec2(0.5));
        if (distanceToCenter > 0.5) discard;
        float alpha = smoothstep(0.5, 0.08, distanceToCenter);
        gl_FragColor = vec4(vColor, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geometry, material);
};

const createOrbitLine = (distance) => {
  const positions = new Float32Array(ORBIT_SEGMENTS * 3);
  for (let i = 0; i < ORBIT_SEGMENTS; i += 1) {
    const angle = (i / ORBIT_SEGMENTS) * TAU;
    positions[i * 3] = Math.cos(angle) * distance;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = Math.sin(angle) * distance;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({ color: 0x4fd3dc, transparent: true, opacity: ORBIT_OPACITY });
  return new THREE.LineLoop(geometry, material);
};

const createRingMesh = (def, texture) => {
  const inner = def.radius * def.rings.inner;
  const outer = def.radius * def.rings.outer;
  const geometry = new THREE.RingGeometry(inner, outer, 180, 1);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < positions.count; i += 1) {
    vertex.fromBufferAttribute(positions, i);
    uv.setXY(i, (vertex.length() - inner) / (outer - inner), 0.5);
  }
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    opacity: 0.95,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

export const createWorld = ({ anisotropy, pixelRatio }) => {
  const root = new THREE.Group();
  const entries = [];
  const byId = new Map();
  const orbitLines = [];
  const unitSphere = new THREE.SphereGeometry(1, 48, 32);
  const ringTexture = createRingTexture();
  const glowTexture = createGlowTexture();
  let reducedMotion = false;
  let lastTime = 0;
  let glowInner = null;
  let glowOuter = null;

  const stars = createStarfield(pixelRatio);
  root.add(stars);

  root.add(new THREE.AmbientLight(0x334a68, 0.6));
  root.add(new THREE.PointLight(0xffd9a6, SUN_LIGHT_INTENSITY, 0, 1));

  const makeGlow = (size, opacity) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffd9a0,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    sprite.scale.setScalar(size);
    root.add(sprite);
    return sprite;
  };

  const makeSurfaceMaterial = (def) => new THREE.MeshStandardMaterial({
    map: createBodyTexture(def, anisotropy),
    roughness: 1,
    metalness: 0,
    emissive: new THREE.Color(HIGHLIGHT_COLOR),
    emissiveIntensity: 0,
  });

  const register = (def, kind, mesh) => {
    const entry = { def, kind, mesh, anchor: null, pivot: null, hoverT: 0 };
    mesh.userData.entry = entry;
    entries.push(entry);
    byId.set(def.id, entry);
    return entry;
  };

  for (const def of BODIES) {
    if (def.id === 'sun') {
      const mesh = new THREE.Mesh(unitSphere, new THREE.MeshBasicMaterial({ map: createBodyTexture(def, anisotropy) }));
      mesh.scale.setScalar(def.radius);
      root.add(mesh);
      const entry = register(def, 'sun', mesh);
      entry.anchor = mesh;
      glowInner = makeGlow(def.radius * 3.4, 0.5);
      glowOuter = makeGlow(def.radius * 6.4, 0.18);
    } else if (!def.parent) {
      const orbitFrame = new THREE.Group();
      orbitFrame.rotation.order = 'YXZ';
      orbitFrame.rotation.y = def.nodeDeg * DEG;
      orbitFrame.rotation.x = def.inclinationDeg * DEG;
      root.add(orbitFrame);

      const carrier = new THREE.Group();
      orbitFrame.add(carrier);

      const tilt = new THREE.Group();
      tilt.rotation.z = def.tiltDeg * DEG;
      carrier.add(tilt);

      const mesh = new THREE.Mesh(unitSphere, makeSurfaceMaterial(def));
      mesh.scale.setScalar(def.radius);
      tilt.add(mesh);

      if (def.rings) tilt.add(createRingMesh(def, ringTexture));

      const line = createOrbitLine(def.orbitDistance);
      orbitFrame.add(line);
      orbitLines.push(line);

      const entry = register(def, 'planet', mesh);
      entry.anchor = carrier;
    }
  }

  for (const def of BODIES) {
    if (!def.parent) continue;
    const parent = byId.get(def.parent);
    const pivot = new THREE.Group();
    pivot.rotation.z = def.parentOrbitTiltDeg * DEG;
    parent.anchor.add(pivot);

    const mesh = new THREE.Mesh(unitSphere, makeSurfaceMaterial(def));
    mesh.scale.setScalar(def.radius);
    mesh.position.set(def.orbitDistance, 0, 0);
    pivot.add(mesh);

    const entry = register(def, 'moon', mesh);
    entry.anchor = mesh;
    entry.pivot = pivot;
  }

  const advance = (simTime) => {
    const delta = simTime - lastTime;
    lastTime = simTime;
    if (delta !== 0 && !reducedMotion) stars.rotation.y += delta * STAR_DRIFT_RATE;

    for (const entry of entries) {
      const def = entry.def;
      if (entry.kind === 'sun') {
        entry.mesh.rotation.y = (simTime / def.spinSeconds) * TAU;
      } else if (entry.kind === 'planet') {
        const angle = def.phase + (simTime / def.orbitSeconds) * TAU;
        entry.anchor.position.set(Math.cos(angle) * def.orbitDistance, 0, Math.sin(angle) * def.orbitDistance);
        entry.mesh.rotation.y = (simTime / def.spinSeconds) * TAU * (def.retrograde ? -1 : 1);
      } else {
        const angle = def.phase + (simTime / def.orbitSeconds) * TAU;
        entry.pivot.rotation.y = angle;
        entry.mesh.rotation.y = angle;
      }
    }
  };

  const setHighlight = (entry, amount) => {
    if (entry.kind === 'sun') {
      entry.mesh.scale.setScalar(entry.def.radius * (1 + amount * 0.03));
      glowInner.material.opacity = 0.5 + amount * 0.24;
      glowOuter.material.opacity = 0.18 + amount * 0.12;
    } else {
      entry.mesh.material.emissiveIntensity = amount * 0.42;
      entry.mesh.scale.setScalar(entry.def.radius * (1 + amount * 0.04));
    }
  };

  const setOrbitLinesVisible = (visible) => {
    for (const line of orbitLines) line.visible = visible;
  };

  const setPixelRatio = (value) => {
    stars.material.uniforms.uPixelRatio.value = value;
  };

  return {
    root,
    entries,
    byId,
    advance,
    setHighlight,
    setOrbitLinesVisible,
    setPixelRatio,
    setReducedMotion: (value) => {
      reducedMotion = value;
    },
  };
};
