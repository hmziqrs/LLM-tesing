// Builds the Sun, the eight planets, Saturn's rings and Earth's moon from the
// data table, then drives every orbit and axial spin from simulation time.

import * as THREE from 'three';
import { BODIES, MOON, SCENE } from './data.js';
import { canvasTexture, createCloudTexture, createGlowTexture, createRingTexture, createSurfaceTexture } from './textures.js';
import { createGlowShellMaterial, createRimGlowMaterial } from './scene.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

export const createSolarSystem = ({ scene, maxAnisotropy, reducedMotion }) => {
  const root = new THREE.Group();
  scene.add(root);

  const bodies = [];
  const pickables = [];
  const orbitLines = [];
  const updaters = [];
  const byKey = new Map();
  let hovered = null;

  const register = ({ data, mesh, anchor, applyHighlight }) => {
    const record = {
      key: data.key,
      name: data.name,
      data,
      radius: data.scene.radius,
      mesh,
      anchor,
      highlight: 0,
      highlightTarget: 0,
      applyHighlight,
      worldPosition: (out) => anchor.getWorldPosition(out),
    };
    bodies.push(record);
    byKey.set(record.key, record);
    mesh.userData.body = record;
    pickables.push(mesh);
  };

  // ---------- Sun ----------

  const sunData = BODIES[0];
  const sunRadius = sunData.scene.radius;
  const sunMaterial = new THREE.MeshBasicMaterial({ map: canvasTexture(createSurfaceTexture(sunData.texture, sunData.palette), { anisotropy: maxAnisotropy }) });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(sunRadius, 64, 48), sunMaterial);

  const corona = new THREE.Mesh(
    new THREE.SphereGeometry(sunRadius * 1.8, 64, 40),
    createGlowShellMaterial({ color: sunData.palette.glow, intensity: 1.5, power: 1.9, inner: sunRadius, outer: sunRadius * 1.8 }),
  );

  const glowTexture = canvasTexture(createGlowTexture(sunData.palette), { anisotropy: 1 });
  const glowLayer = new THREE.Group();
  const glowSprites = [
    { scale: sunRadius * 3.4, opacity: 0.34 },
    { scale: sunRadius * 7.5, opacity: 0.15 },
  ].map(({ scale, opacity }) => {
    const material = new THREE.SpriteMaterial({
      map: glowTexture,
      color: new THREE.Color(sunData.palette.ramp[2]),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(scale, scale, 1);
    glowLayer.add(sprite);
    return sprite;
  });

  const sunAnchor = new THREE.Group();
  sunAnchor.add(sunMesh, corona, glowLayer);
  root.add(sunAnchor);
  updaters.push((time) => {
    sunMesh.rotation.y = (time / sunData.scene.spinSeconds) * TAU;
  });

  register({
    data: sunData,
    mesh: sunMesh,
    anchor: sunAnchor,
    applyHighlight: (value) => {
      sunMaterial.color.setRGB(1 + 0.5 * value, 1 + 0.42 * value, 1 + 0.2 * value);
      const scale = 1 + 0.03 * value;
      corona.scale.setScalar(scale);
      glowLayer.scale.setScalar(scale);
      glowSprites[0].material.opacity = 0.34 * (1 + 0.6 * value);
      glowSprites[1].material.opacity = 0.15 * (1 + 0.7 * value);
    },
  });

  // ---------- planet helpers ----------

  const createOrbitLine = (radius) => {
    const points = [];
    for (let i = 0; i < SCENE.orbit.segments; i++) {
      const angle = (i / SCENE.orbit.segments) * TAU;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    return new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({
        color: SCENE.orbit.color,
        transparent: true,
        opacity: SCENE.orbit.opacity,
        depthWrite: false,
      }),
    );
  };

  const buildRings = (tilt, radius, palette) => {
    const inner = radius * 1.32;
    const outer = radius * 2.32;
    const geometry = new THREE.RingGeometry(inner, outer, 192, 1);
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i);
      const radial = (vertex.length() - inner) / (outer - inner);
      const angular = (Math.atan2(vertex.y, vertex.x) + Math.PI) / TAU;
      uv.setXY(i, radial, angular);
    }
    uv.needsUpdate = true;
    const material = new THREE.MeshStandardMaterial({
      map: canvasTexture(createRingTexture(palette), { anisotropy: maxAnisotropy, wrapT: THREE.RepeatWrapping }),
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 1,
      metalness: 0,
      emissive: new THREE.Color(palette.ramp[0]),
      emissiveIntensity: 0.18,
    });
    const rings = new THREE.Mesh(geometry, material);
    rings.rotation.x = -Math.PI / 2;
    tilt.add(rings);
  };

  const buildEarthExtras = (anchor, tilt, radius, spinSeconds, palette) => {
    const cloudMaterial = new THREE.MeshStandardMaterial({
      map: canvasTexture(createCloudTexture(), { anisotropy: maxAnisotropy }),
      transparent: true,
      depthWrite: false,
      roughness: 1,
      metalness: 0,
    });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.014, 48, 32), cloudMaterial);
    tilt.add(clouds);
    updaters.push((time) => {
      clouds.rotation.y = (time / (spinSeconds * 0.85)) * TAU;
    });

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.06, 48, 32),
      createRimGlowMaterial({ color: palette.glow, intensity: 1.2, power: 1.6 }),
    );
    tilt.add(atmosphere);

    const moonMaterial = new THREE.MeshStandardMaterial({
      map: canvasTexture(createSurfaceTexture('moon', MOON.palette), { anisotropy: maxAnisotropy }),
      roughness: 1,
      metalness: 0,
    });
    const moonPivot = new THREE.Group();
    moonPivot.rotation.z = MOON.inclinationDeg * DEG;
    anchor.add(moonPivot);
    const moonAnchor = new THREE.Group();
    moonPivot.add(moonAnchor);
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(MOON.radius, 40, 28), moonMaterial);
    moonAnchor.add(moonMesh);
    updaters.push((time) => {
      const angle = MOON.startAngle + (time / MOON.orbitSeconds) * TAU;
      moonAnchor.position.set(Math.cos(angle) * MOON.orbitRadius, 0, Math.sin(angle) * MOON.orbitRadius);
      moonMesh.rotation.y = angle + Math.PI;
    });
  };

  // ---------- planets ----------

  for (const data of BODIES.slice(1)) {
    const node = new THREE.Group();
    node.rotation.y = data.scene.nodeDeg * DEG;
    const incline = new THREE.Group();
    incline.rotation.z = data.scene.inclinationDeg * DEG;
    node.add(incline);
    root.add(node);

    const anchor = new THREE.Group();
    incline.add(anchor);

    const tilt = new THREE.Group();
    tilt.rotation.z = data.scene.tiltDeg * DEG;
    anchor.add(tilt);

    const material = new THREE.MeshStandardMaterial({
      map: canvasTexture(createSurfaceTexture(data.texture, data.palette), { anisotropy: maxAnisotropy }),
      roughness: 0.95,
      metalness: 0,
      emissive: new THREE.Color(data.palette.glow),
      emissiveIntensity: 0,
    });
    const segments = data.scene.radius > 3 ? 64 : 48;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.scene.radius, segments, Math.round(segments * 0.667)), material);
    tilt.add(mesh);

    const line = createOrbitLine(data.scene.orbitRadius);
    incline.add(line);
    orbitLines.push(line);

    updaters.push((time) => {
      const angle = data.scene.startAngle + (time / data.scene.orbitSeconds) * TAU;
      anchor.position.set(Math.cos(angle) * data.scene.orbitRadius, 0, Math.sin(angle) * data.scene.orbitRadius);
      mesh.rotation.y = (time / data.scene.spinSeconds) * TAU;
    });

    register({
      data,
      mesh,
      anchor,
      applyHighlight: (value) => {
        material.emissiveIntensity = 0.45 * value;
        mesh.scale.setScalar(1 + 0.03 * value);
      },
    });

    if (data.key === 'earth') buildEarthExtras(anchor, tilt, data.scene.radius, data.scene.spinSeconds, data.palette);
    if (data.key === 'saturn') buildRings(tilt, data.scene.radius, data.palette);
  }

  // ---------- per-frame ----------

  const update = (time, delta) => {
    for (let i = 0; i < updaters.length; i++) updaters[i](time);
    const blend = reducedMotion() ? 1 : Math.min(1, delta * 9);
    for (let i = 0; i < bodies.length; i++) {
      const body = bodies[i];
      if (body.highlight === body.highlightTarget) continue;
      body.highlight += (body.highlightTarget - body.highlight) * blend;
      if (Math.abs(body.highlightTarget - body.highlight) < 0.003) body.highlight = body.highlightTarget;
      body.applyHighlight(body.highlight);
    }
  };

  const setHovered = (body) => {
    const next = body ?? null;
    if (hovered === next) return;
    if (hovered) hovered.highlightTarget = 0;
    hovered = next;
    if (hovered) hovered.highlightTarget = 1;
  };

  const setOrbitLinesVisible = (visible) => {
    for (let i = 0; i < orbitLines.length; i++) orbitLines[i].visible = visible;
  };

  return {
    pickables,
    update,
    setHovered,
    setOrbitLinesVisible,
    getBody: (key) => byKey.get(key) ?? null,
  };
};
