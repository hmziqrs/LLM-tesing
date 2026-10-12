/**
 * Scene contents: lights, starfield, the Sun with its layered corona shader,
 * the eight planets with rings and clouds, the Moon, and the orbit lines.
 * Bodies expose their state so the motion, camera and interaction layers never
 * need to reach into raw three.js objects.
 */

import * as THREE from 'three';
import { SUN, PLANETS, MOON, TAU } from './data.js';
import { makeRandom } from './textures.js';

const ACCENT = new THREE.Color(0x5ad6e6);
const STAR_RADIUS_MIN = 740;
const STAR_RADIUS_SPAN = 150;
const STAR_DRIFT = 0.006;
const HIGHLIGHT_EASE = 12;
const SUN_CORE_SEGMENTS = [72, 48];

const STAR_TINTS = [
  [0.78, 0.86, 1.0, 0.28],
  [1.0, 1.0, 1.0, 0.34],
  [1.0, 0.95, 0.86, 0.18],
  [0.9, 0.94, 1.0, 0.12],
  [1.0, 0.87, 0.7, 0.08]
];

const GLOW_SHELLS = [
  { scale: 1.14, power: 1.5, intensity: 0.7, color: 0xffe0ad },
  { scale: 1.58, power: 2.2, intensity: 0.4, color: 0xffb964 },
  { scale: 2.45, power: 3.0, intensity: 0.17, color: 0xff8f38 },
  { scale: 4.3, power: 3.6, intensity: 0.06, color: 0xff7a22 }
];

/* Shells fade out as the camera approaches the Sun, otherwise flying to an
 * inner planet would put the camera inside the halo and wash out the sky. */
const GLOW_FADE_START = 0.85;
const GLOW_FADE_SPAN = 0.6;
const HIGHLIGHT_GAIN = 0.3;

const smooth01 = (t) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

const GLOW_VERTEX = `
varying vec3 vNormalView;
varying vec3 vViewDirection;
void main() {
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  vNormalView = normalize(normalMatrix * normal);
  vViewDirection = -viewPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`;

const GLOW_FRAGMENT = `
uniform vec3 uColor;
uniform float uPower;
uniform float uIntensity;
uniform float uInner;
varying vec3 vNormalView;
varying vec3 vViewDirection;
void main() {
  float alignment = abs(dot(normalize(vNormalView), normalize(vViewDirection)));
  float impact = sqrt(max(0.0, 1.0 - alignment * alignment));
  float band = clamp((impact - uInner) / max(1e-4, 1.0 - uInner), 0.0, 1.0);
  float glow = pow(1.0 - band, uPower) * uIntensity;
  gl_FragColor = vec4(uColor, clamp(glow, 0.0, 1.0));
}
`;

const createGlowShell = (radius, shell, sunRadius) => {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(shell.color) },
      uPower: { value: shell.power },
      uIntensity: { value: shell.intensity },
      uInner: { value: sunRadius / radius }
    },
    vertexShader: GLOW_VERTEX,
    fragmentShader: GLOW_FRAGMENT,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), material);
  mesh.renderOrder = 2;
  return mesh;
};

const pickTint = (rng) => {
  let roll = rng();
  for (const tint of STAR_TINTS) {
    roll -= tint[3];
    if (roll <= 0) return tint;
  }
  return STAR_TINTS[0];
};

const buildStarfield = (texture) => {
  const drift = new THREE.Group();
  const tilted = new THREE.Group();
  tilted.rotation.z = 0.36;
  drift.add(tilted);

  const layers = [
    { count: 3400, size: 2.4 },
    { count: 1650, size: 4.3 },
    { count: 700, size: 7.2 }
  ];
  const rng = makeRandom(0x51a2f3);

  for (const layer of layers) {
    const positions = new Float32Array(layer.count * 3);
    const colors = new Float32Array(layer.count * 3);
    for (let i = 0; i < layer.count; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      let length = 0;
      do {
        x = rng() * 2 - 1;
        y = rng() * 2 - 1;
        z = rng() * 2 - 1;
        length = Math.sqrt(x * x + y * y + z * z);
      } while (length < 0.2 || length > 1);
      x /= length;
      y /= length;
      z /= length;
      // Part of the sky is pulled towards a great circle so the field reads as a galaxy band.
      if (rng() < 0.42) {
        y *= 0.26;
        const squashed = Math.sqrt(x * x + y * y + z * z);
        x /= squashed;
        y /= squashed;
        z /= squashed;
      }
      const radius = STAR_RADIUS_MIN + rng() * STAR_RADIUS_SPAN;
      const tint = pickTint(rng);
      const brightness = 0.52 + rng() * 0.48;
      const index = i * 3;
      positions[index] = x * radius;
      positions[index + 1] = y * radius;
      positions[index + 2] = z * radius;
      colors[index] = tint[0] * brightness;
      colors[index + 1] = tint[1] * brightness;
      colors[index + 2] = tint[2] * brightness;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: layer.size,
      map: texture,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      alphaTest: 0.01
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    tilted.add(points);
  }

  return { group: drift, drift };
};

const sphereSegments = (radius) => {
  const vertical = Math.round(Math.min(64, Math.max(32, 24 + radius * 10)));
  return [vertical * 2, vertical];
};

/** Radial UVs so the ring texture runs from the inner to the outer edge. */
const remapRingUvs = (geometry, inner, outer) => {
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const radius = Math.sqrt(x * x + y * y);
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5);
  }
  uv.needsUpdate = true;
};

const orbitPoint = (out, radius, angle) => out.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);

const buildOrbitLine = (radius, inclinationRad, nodeRad) => {
  const segments = 360;
  const positions = new Float32Array((segments + 1) * 3);
  const point = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    orbitPoint(point, radius, (i / segments) * TAU);
    positions[i * 3] = point.x;
    positions[i * 3 + 1] = point.y;
    positions[i * 3 + 2] = point.z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: 0x6d8fa6,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const line = new THREE.LineLoop(geometry, material);
  line.rotation.order = 'YXZ';
  line.rotation.y = nodeRad;
  line.rotation.x = inclinationRad;
  return line;
};

export function createWorld(scene, textures) {
  const _world = new THREE.Vector3();

  scene.add(new THREE.AmbientLight(0x2c4056, 4));

  const sunLight = new THREE.PointLight(0xfff0d4, 3.4, 0, 0);
  sunLight.name = 'sunLight';
  scene.add(sunLight);

  const starfield = buildStarfield(textures.star);
  scene.add(starfield.group);

  /* ---------------------------------------------------------------- the Sun */

  const sunMaterial = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: textures.sun,
    emissiveIntensity: 1.12,
    roughness: 1,
    metalness: 0
  });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, ...SUN_CORE_SEGMENTS), sunMaterial);
  sunCore.userData.bodyId = SUN.id;
  scene.add(sunCore);

  const glowShells = GLOW_SHELLS.map((shell) => {
    const radius = SUN.radius * shell.scale;
    const mesh = createGlowShell(radius, shell, SUN.radius);
    scene.add(mesh);
    return { mesh, base: shell.intensity, radius, fade: 1 };
  });

  const nodes = new Map();
  const pickTargets = [sunCore];

  nodes.set(SUN.id, {
    def: SUN,
    mesh: sunCore,
    material: sunMaterial,
    glowShells,
    glow: new THREE.Color(SUN.surface.glow),
    highlight: 0,
    selected: false
  });

  /* ---------------------------------------------------------------- planets */

  for (const def of PLANETS) {
    const plane = new THREE.Group();
    plane.rotation.order = 'YXZ';
    plane.rotation.y = def.nodeRad;
    plane.rotation.x = def.inclinationRad;
    scene.add(plane);

    const orbitLine = buildOrbitLine(def.orbitRadius, def.inclinationRad, def.nodeRad);
    orbitLine.userData.bodyId = def.id;
    scene.add(orbitLine);

    const anchor = new THREE.Object3D();
    plane.add(anchor);

    const tiltGroup = new THREE.Object3D();
    tiltGroup.rotation.z = def.tiltRad;
    anchor.add(tiltGroup);

    const material = new THREE.MeshStandardMaterial({
      map: textures[def.id],
      roughness: def.roughness,
      metalness: 0.02,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 1
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, ...sphereSegments(def.radius)), material);
    mesh.userData.bodyId = def.id;
    tiltGroup.add(mesh);
    pickTargets.push(mesh);

    const node = {
      def,
      anchor,
      mesh,
      material,
      orbitLine,
      clouds: null,
      moon: null,
      glow: new THREE.Color(def.surface.glow),
      highlight: 0,
      selected: false
    };

    if (def.id === 'earth') {
      const cloudMaterial = new THREE.MeshStandardMaterial({
        map: textures.clouds,
        transparent: true,
        depthWrite: false,
        roughness: 1,
        metalness: 0,
        opacity: 0.78
      });
      const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius * 1.015, ...sphereSegments(def.radius)), cloudMaterial);
      cloudMesh.renderOrder = 1;
      tiltGroup.add(cloudMesh);
      node.clouds = cloudMesh;

      const moonPlane = new THREE.Group();
      moonPlane.rotation.order = 'YXZ';
      moonPlane.rotation.y = MOON.nodeRad;
      moonPlane.rotation.x = MOON.inclinationRad;
      anchor.add(moonPlane);

      const moonAnchor = new THREE.Object3D();
      moonPlane.add(moonAnchor);

      const moonTilt = new THREE.Object3D();
      moonTilt.rotation.z = MOON.tiltRad;
      moonAnchor.add(moonTilt);

      const moonMaterial = new THREE.MeshStandardMaterial({
        map: textures.moon,
        roughness: MOON.roughness,
        metalness: 0.01,
        emissive: new THREE.Color(0x000000)
      });
      const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(MOON.radius, 32, 24), moonMaterial);
      moonMesh.userData.bodyId = MOON.id;
      moonTilt.add(moonMesh);
      pickTargets.push(moonMesh);

      const moonNode = {
        def: MOON,
        anchor: moonAnchor,
        mesh: moonMesh,
        material: moonMaterial,
        orbitLine: null,
        clouds: null,
        moon: null,
        glow: new THREE.Color(MOON.surface.glow),
        highlight: 0,
        selected: false
      };
      nodes.set(MOON.id, moonNode);
      node.moon = moonNode;
    }

    if (def.rings) {
      const inner = def.radius * def.rings.inner;
      const outer = def.radius * def.rings.outer;
      const geometry = new THREE.RingGeometry(inner, outer, 160, 1);
      remapRingUvs(geometry, inner, outer);
      const ringMaterial = new THREE.MeshBasicMaterial({
        map: textures.ring,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        opacity: def.rings.opacity
      });
      const ringMesh = new THREE.Mesh(geometry, ringMaterial);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.userData.bodyId = def.id;
      tiltGroup.add(ringMesh);
      node.rings = ringMesh;
      pickTargets.push(ringMesh);
    }

    nodes.set(def.id, node);
  }

  const sunNode = nodes.get(SUN.id);

  const applyHighlight = (node, value) => {
    if (node.glowShells) {
      for (const shell of node.glowShells) {
        shell.mesh.material.uniforms.uIntensity.value = shell.base * shell.fade * (1 + 0.45 * value);
      }
      node.mesh.scale.setScalar(1 + 0.02 * value);
      return;
    }
    node.material.emissive.copy(node.glow).multiplyScalar(HIGHLIGHT_GAIN * value);
    node.mesh.scale.setScalar(1 + 0.035 * value);
    if (node.orbitLine) {
      node.orbitLine.material.opacity = 0.22 + 0.42 * value;
      node.orbitLine.material.color.setHex(0x6d8fa6).lerp(ACCENT, value);
    }
  };

  return {
    pickTargets,

    advance(simTime, delta, reducedMotion, cameraDistance) {
      if (!reducedMotion) starfield.drift.rotation.y += STAR_DRIFT * delta;

      sunCore.rotation.y = SUN.spinPhase + SUN.spinRate * simTime;

      for (const shell of sunNode.glowShells) {
        shell.fade = smooth01((cameraDistance / shell.radius - GLOW_FADE_START) / GLOW_FADE_SPAN);
      }

      for (const node of nodes.values()) {
        const target = node.hovered ? 1 : node.selected ? 0.45 : 0;
        node.highlight += (target - node.highlight) * (1 - Math.exp(-HIGHLIGHT_EASE * delta));
        applyHighlight(node, node.highlight);

        if (node.def.isStar) continue;

        const angle = node.def.phase + node.def.orbitRate * simTime;
        orbitPoint(node.anchor.position, node.def.orbitRadius, angle);

        if (node.def.parent) {
          // Tidally locked: the same face keeps pointing at the parent.
          node.mesh.rotation.y = -angle + Math.PI;
          continue;
        }

        node.mesh.rotation.y = node.def.spinPhase + node.def.spinRate * simTime;
        if (node.clouds) node.clouds.rotation.y = node.def.spinPhase + node.def.spinRate * 1.12 * simTime;
      }
    },

    getWorldPosition(id, out) {
      const node = nodes.get(id);
      if (!node) return out.set(0, 0, 0);
      node.mesh.updateWorldMatrix(true, false);
      return out.setFromMatrixPosition(node.mesh.matrixWorld);
    },

    setHovered(id) {
      for (const [key, node] of nodes) node.hovered = key === id;
    },

    setSelected(id) {
      for (const [key, node] of nodes) node.selected = key === id;
    },

    setOrbitsVisible(visible) {
      for (const node of nodes.values()) {
        if (node.orbitLine) node.orbitLine.visible = visible;
      }
    }
  };
}
