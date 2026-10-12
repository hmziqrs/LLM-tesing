import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------------------------------------------------------------------
   ORBITAL — interactive 3D solar system explorer.

   Sections: 1 configuration/math, 2 procedural textures, 3 body data table,
   4 renderer/scene/camera/lights, 5 scene construction, 6 time and camera,
   7 pointer and keyboard interaction, 8 HUD wiring, 9 resize and render loop.
--------------------------------------------------------------------------- */

/* ------------------------------------------------------------------ */
/* 1. configuration and math helpers                                   */
/* ------------------------------------------------------------------ */

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

const CONFIG = {
  background: 0x05070d,
  highlight: 0x8fd0e0,
  dprMax: 2,
  camera: { fov: 50, near: 0.1, far: 2600 },
  overview: { position: [0, 118, 206], target: [0, 0, 0] },
  zoom: { min: 2.6, max: 460 },
  stars: { shellMin: 420, shellMax: 1150, drift: 0.0035 },
  motion: {
    periodExponent: 0.45,
    earthOrbitSeconds: 20,
    moonPeriodFactor: 0.45,
    maxDelta: 0.05,
  },
  flight: { seconds: 1, reducedSeconds: 0.2, radiusScale: 4.2, minDistance: 7, sunBias: 0.55 },
  hover: { ease: 9, scale: 0.05, emissive: 0.3 },
  orbitLine: { color: 0x3f6f80, opacity: 0.4 },
  sun: { lightColor: 0xffe4bc, lightIntensity: 3.4, emissiveIntensity: 1.15, glow: 0xffc98a },
  ambient: { color: 0x2c4055, intensity: 0.34 },
};

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

/** Writes `a` mixed toward `b` into `out` (out may alias a or b). */
const mixColor = (out, a, b, t) => {
  out[0] = mix(a[0], b[0], t);
  out[1] = mix(a[1], b[1], t);
  out[2] = mix(a[2], b[2], t);
  return out;
};

const mulberry32 = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* ------------------------------------------------------------------ */
/* 2. procedural textures                                              */
/* ------------------------------------------------------------------ */

/** Integer hash, stable across runs. */
const hash2 = (x, y, seed) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Value noise, tileable every `period` units along x (for seamless spheres). */
const valueNoise = (seed, period, x, y) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const top = mix(hash2(x0, yi, seed), hash2(x1, yi, seed), u);
  const bottom = mix(hash2(x0, yi + 1, seed), hash2(x1, yi + 1, seed), u);
  return mix(top, bottom, v);
};

/** Fractal sum of value noise. `period` must stay an integer. */
const fbm = (seed, period, x, y, octaves, gain = 0.5) => {
  let sum = 0;
  let amplitude = 1;
  let norm = 0;
  let freq = 1;
  let span = period;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * valueNoise(seed + i * 131, span, x * freq, y * freq);
    norm += amplitude;
    amplitude *= gain;
    freq *= 2;
    span *= 2;
  }
  return sum / norm;
};

const scratchA = [0, 0, 0];
const scratchB = [0, 0, 0];

const paintSun = (u, v, out) => {
  const granule = fbm(7, 16, u * 16, v * 8, 5);
  const cells = fbm(53, 32, u * 32, v * 16, 4);
  const t = clamp01(granule * 0.6 + cells * 0.4);
  mixColor(out, [0.94, 0.55, 0.14], [1, 0.94, 0.68], clamp01(t * 0.85 + 0.15));
  mixColor(out, out, [1, 1, 0.92], clamp01((cells - 0.68) * 3) * 0.5);
};

const decorateSun = (ctx, width, height, rng) => {
  for (let i = 0; i < 14; i++) {
    const radius = (0.012 + rng() * 0.03) * width;
    const x = rng() * width;
    const y = height * (0.12 + rng() * 0.76);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(120, 44, 6, 0.55)');
    gradient.addColorStop(0.6, 'rgba(180, 88, 18, 0.22)');
    gradient.addColorStop(1, 'rgba(200, 120, 40, 0)');
    ctx.fillStyle = gradient;
    for (const dx of [-width, 0, width]) {
      ctx.beginPath();
      ctx.arc(x + dx, y, radius, 0, TAU);
      ctx.fill();
    }
  }
};

const decorateCraters = (ctx, width, height, rng, count, strength) => {
  for (let i = 0; i < count; i++) {
    const radius = (0.004 + rng() * 0.022) * width;
    const x = rng() * width;
    const y = height * (0.06 + rng() * 0.88);
    const shade = 0.45 + rng() * 0.55;
    const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.08, x, y, radius);
    gradient.addColorStop(0, `rgba(0, 0, 0, ${0.26 * strength * shade})`);
    gradient.addColorStop(0.62, `rgba(255, 255, 255, ${0.09 * strength * shade})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    for (const dx of [-width, 0, width]) {
      ctx.beginPath();
      ctx.arc(x + dx, y, radius, 0, TAU);
      ctx.fill();
    }
  }
};

const paintMercury = (u, v, out) => {
  const broad = fbm(11, 8, u * 8, v * 4, 5);
  const fine = fbm(29, 24, u * 24, v * 12, 4);
  const t = clamp01(broad * 0.72 + fine * 0.28 + 0.06);
  mixColor(out, [0.3, 0.28, 0.27], [0.78, 0.75, 0.71], t);
  mixColor(out, out, [0.5, 0.43, 0.37], clamp01((fine - 0.6) * 1.4) * 0.4);
};

const decorateMercury = (ctx, width, height, rng) => decorateCraters(ctx, width, height, rng, 160, 1);

const paintVenus = (u, v, out) => {
  const streak = fbm(5, 6, u * 4, v * 3, 4);
  const bands = Math.sin((v * 7 + (streak - 0.5) * 0.4) * TAU) * 0.5 + 0.5;
  const haze = fbm(17, 12, u * 12 + streak * 3, v * 6, 5);
  const t = clamp01(bands * 0.45 + haze * 0.55);
  mixColor(out, [0.66, 0.53, 0.28], [0.97, 0.92, 0.74], clamp01(t * 0.85 + 0.15));
  mixColor(out, out, [0.99, 0.96, 0.86], clamp01((haze - 0.62) * 2) * 0.5);
};

const paintEarth = (u, v, out) => {
  const lat = Math.abs((0.5 - v) * Math.PI);
  const height = fbm(101, 6, u * 6, v * 3, 6);
  const grain = fbm(211, 20, u * 20, v * 10, 4);
  const land = height * 0.82 + grain * 0.18;
  const ice = smoothstep(1.16, 1.4, lat);
  if (land > 0.52) {
    const elevation = clamp01((land - 0.52) / 0.26);
    mixColor(scratchA, [0.11, 0.28, 0.11], [0.36, 0.37, 0.16], grain);
    mixColor(scratchB, scratchA, [0.63, 0.54, 0.33], clamp01((grain - 0.48) * 2.4));
    mixColor(out, scratchB, [0.46, 0.42, 0.39], elevation * elevation);
  } else {
    mixColor(out, [0.1, 0.34, 0.53], [0.02, 0.09, 0.26], clamp01((0.52 - land) / 0.36));
  }
  mixColor(out, out, [0.9, 0.94, 0.97], ice * 0.92);
};

const paintClouds = (u, v, out) => {
  const broad = fbm(307, 8, u * 8, v * 4, 6);
  const fine = fbm(401, 24, u * 24, v * 12, 4);
  const cover = clamp01((broad * 0.6 + fine * 0.4 - 0.48) * 3);
  out[0] = 0.98;
  out[1] = 0.99;
  out[2] = 1;
  out[3] = smoothstep(0.05, 0.8, cover) * 0.88;
};

const paintMoon = (u, v, out) => {
  const broad = fbm(191, 6, u * 6, v * 3, 5);
  const fine = fbm(223, 26, u * 26, v * 13, 4);
  mixColor(out, [0.22, 0.22, 0.23], [0.72, 0.71, 0.69], clamp01(broad * 0.65 + fine * 0.35));
  mixColor(out, out, [0.4, 0.4, 0.43], clamp01((broad - 0.55) * 2) * 0.5);
};

const decorateMoon = (ctx, width, height, rng) => decorateCraters(ctx, width, height, rng, 220, 1.15);

const paintMars = (u, v, out) => {
  const lat = Math.abs((0.5 - v) * Math.PI);
  const broad = fbm(23, 8, u * 8, v * 4, 5);
  const fine = fbm(47, 22, u * 22, v * 11, 4);
  mixColor(out, [0.32, 0.13, 0.07], [0.78, 0.44, 0.23], clamp01(broad * 0.7 + fine * 0.3));
  mixColor(out, out, [0.5, 0.28, 0.17], clamp01((fine - 0.55) * 1.8) * 0.7);
  mixColor(out, out, [0.94, 0.93, 0.9], smoothstep(1.24, 1.45, lat) * 0.85);
};

const decorateMars = (ctx, width, height, rng) => decorateCraters(ctx, width, height, rng, 120, 0.8);

const paintJupiter = (u, v, out) => {
  const warp = (fbm(61, 6, u * 6, v * 3, 5) - 0.5) * 0.075;
  const band = v + warp;
  const fine = fbm(83, 16, u * 16, band * 26, 4);
  const belts = Math.sin(band * Math.PI * 13) * 0.5 + 0.5;
  const zones = Math.sin(band * Math.PI * 5.5 + 1.1) * 0.5 + 0.5;
  mixColor(out, [0.33, 0.21, 0.15], [0.9, 0.83, 0.68], clamp01(belts * 0.62 + 0.2));
  mixColor(out, out, [0.55, 0.36, 0.25], clamp01(zones - 0.45) * 0.8);
  mixColor(out, out, [0.96, 0.94, 0.87], clamp01((fine - 0.62) * 2.4) * 0.55);
  mixColor(out, out, [0.28, 0.22, 0.2], smoothstep(0.78, 1, Math.abs(v - 0.5) * 2) * 0.6);
};

const decorateJupiter = (ctx, width, height) => {
  const x = width * 0.63;
  const y = height * 0.64;
  const radius = width * 0.075;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, 'rgba(172, 74, 44, 0.92)');
  gradient.addColorStop(0.55, 'rgba(150, 78, 52, 0.68)');
  gradient.addColorStop(1, 'rgba(140, 90, 70, 0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.62);
  ctx.translate(-x, -y);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
};

const paintSaturn = (u, v, out) => {
  const warp = (fbm(3, 6, u * 6, v * 3, 4) - 0.5) * 0.06;
  const band = v + warp;
  const fine = fbm(37, 14, u * 14, band * 20, 4);
  const belts = Math.sin(band * Math.PI * 9) * 0.5 + 0.5;
  const zones = Math.sin(band * Math.PI * 4.2 + 0.7) * 0.5 + 0.5;
  mixColor(out, [0.64, 0.53, 0.35], [0.93, 0.87, 0.68], clamp01(belts * 0.6 + 0.3));
  mixColor(out, out, [0.73, 0.62, 0.44], clamp01(zones - 0.42) * 0.55);
  mixColor(out, out, [0.97, 0.95, 0.86], clamp01((fine - 0.66) * 2.4) * 0.4);
  mixColor(out, out, [0.52, 0.43, 0.3], smoothstep(0.72, 1, Math.abs(v - 0.5) * 2) * 0.65);
};

const paintUranus = (u, v, out) => {
  const warp = (fbm(131, 6, u * 6, v * 3, 4) - 0.5) * 0.05;
  const band = v + warp;
  const belts = Math.sin(band * Math.PI * 9) * 0.5 + 0.5;
  const haze = fbm(149, 14, u * 14, v * 7, 4);
  mixColor(out, [0.4, 0.67, 0.73], [0.72, 0.9, 0.92], clamp01(belts * 0.32 + haze * 0.36 + 0.24));
  mixColor(out, out, [0.56, 0.79, 0.83], smoothstep(0.8, 1, Math.abs(v - 0.5) * 2) * 0.5);
};

const paintNeptune = (u, v, out) => {
  const warp = (fbm(163, 6, u * 6, v * 3, 4) - 0.5) * 0.06;
  const band = v + warp;
  const belts = Math.sin(band * Math.PI * 8) * 0.5 + 0.5;
  const clouds = fbm(181, 18, u * 18, band * 20, 5);
  mixColor(out, [0.09, 0.2, 0.56], [0.3, 0.5, 0.88], clamp01(belts * 0.45 + 0.3));
  mixColor(out, out, [0.82, 0.9, 0.99], clamp01((clouds - 0.6) * 2.2) * 0.6);
  mixColor(out, out, [0.16, 0.3, 0.62], smoothstep(0.82, 1, Math.abs(v - 0.5) * 2) * 0.5);
};

const decorateNeptune = (ctx, width, height) => {
  const x = width * 0.34;
  const y = height * 0.58;
  const radius = width * 0.06;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, 'rgba(12, 30, 78, 0.85)');
  gradient.addColorStop(0.6, 'rgba(20, 44, 96, 0.45)');
  gradient.addColorStop(1, 'rgba(30, 60, 110, 0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.66);
  ctx.translate(-x, -y);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
};

const paintRings = (u, v, out) => {
  const ringlet = fbm(97, 32, u * 32, 0.5, 4);
  const bands = Math.sin(u * Math.PI * 26) * 0.5 + 0.5;
  let alpha = 0.58 + bands * 0.18 + ringlet * 0.26;
  alpha *= 1 - Math.exp(-((u - 0.46) ** 2) / (2 * 0.014 ** 2));
  alpha *= 1 - 0.82 * Math.exp(-((u - 0.72) ** 2) / (2 * 0.009 ** 2));
  alpha *= 1 - 0.5 * Math.exp(-((u - 0.16) ** 2) / (2 * 0.02 ** 2));
  alpha *= smoothstep(0, 0.05, u) * smoothstep(0, 0.06, 1 - u);
  mixColor(out, [0.54, 0.48, 0.39], [0.93, 0.87, 0.73], clamp01(0.45 + ringlet * 0.6));
  out[3] = clamp01(alpha) * 0.95;
};

/* ------------------------------------------------------------------ */
/* 3. body data table                                                  */
/* ------------------------------------------------------------------ */

const SUN = {
  id: 'sun',
  name: 'Sun',
  type: 'Star',
  radius: 7,
  pickRadius: 9.6,
  spin: 0.05,
  periodDays: null,
  dayHours: 609.1,
  distanceAU: 0,
  diameterKm: 1392700,
  moons: 0,
  fact: 'The Sun holds 99.8% of the mass of the solar system.',
  surface: { paint: paintSun, decorate: decorateSun, width: 1024, height: 512 },
};

const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    type: 'Terrestrial',
    radius: 0.78,
    orbitRadius: 18,
    periodDays: 88,
    dayHours: 1407.6,
    distanceAU: 0.39,
    diameterKm: 4879,
    moons: 0,
    inclineDeg: 7,
    nodeDeg: 14,
    phaseDeg: 40,
    spin: 0.32,
    tiltDeg: 0.03,
    fact: 'One day on Mercury lasts about two of its years.',
    surface: { paint: paintMercury, decorate: decorateMercury, width: 512, height: 256, bump: 0.02 },
  },
  {
    id: 'venus',
    name: 'Venus',
    type: 'Terrestrial',
    radius: 1.5,
    orbitRadius: 25,
    periodDays: 224.7,
    dayHours: 5832.5,
    distanceAU: 0.72,
    diameterKm: 12104,
    moons: 0,
    inclineDeg: 3.4,
    nodeDeg: 76,
    phaseDeg: 120,
    spin: 0.22,
    tiltDeg: 177.4,
    fact: 'Its clouds trap enough heat to hold the surface near 465 °C.',
    surface: { paint: paintVenus, decorate: null, width: 512, height: 256 },
  },
  {
    id: 'earth',
    name: 'Earth',
    type: 'Terrestrial',
    radius: 1.6,
    orbitRadius: 33,
    periodDays: 365.2,
    dayHours: 24,
    distanceAU: 1,
    diameterKm: 12756,
    moons: 1,
    inclineDeg: 0,
    nodeDeg: 0,
    phaseDeg: 220,
    spin: 1,
    tiltDeg: 23.4,
    fact: 'The only place in the universe known to host life.',
    surface: {
      paint: paintEarth,
      decorate: null,
      width: 1024,
      height: 512,
      bump: 0.02,
      clouds: { paint: paintClouds, width: 1024, height: 512, scale: 1.02, spinFactor: 1.15 },
    },
  },
  {
    id: 'mars',
    name: 'Mars',
    type: 'Terrestrial',
    radius: 1.05,
    orbitRadius: 42,
    periodDays: 687,
    dayHours: 24.6,
    distanceAU: 1.52,
    diameterKm: 6792,
    moons: 2,
    inclineDeg: 1.85,
    nodeDeg: 49,
    phaseDeg: 300,
    spin: 0.95,
    tiltDeg: 25.2,
    fact: 'Home to Olympus Mons, the tallest volcano in the solar system.',
    surface: { paint: paintMars, decorate: decorateMars, width: 512, height: 256, bump: 0.02 },
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    type: 'Gas giant',
    radius: 3.4,
    orbitRadius: 62,
    periodDays: 4331,
    dayHours: 9.9,
    distanceAU: 5.2,
    diameterKm: 142984,
    moons: 95,
    inclineDeg: 1.3,
    nodeDeg: 100,
    phaseDeg: 20,
    spin: 1.3,
    tiltDeg: 3.1,
    fact: 'Its Great Red Spot is a storm wider than Earth.',
    surface: { paint: paintJupiter, decorate: decorateJupiter, width: 1024, height: 512 },
  },
  {
    id: 'saturn',
    name: 'Saturn',
    type: 'Gas giant',
    radius: 3,
    orbitRadius: 82,
    periodDays: 10747,
    dayHours: 10.7,
    distanceAU: 9.58,
    diameterKm: 120536,
    moons: 274,
    inclineDeg: 2.49,
    nodeDeg: 113,
    phaseDeg: 160,
    spin: 1.1,
    tiltDeg: 26.7,
    fact: 'Its rings are mostly water ice, with grains as fine as dust.',
    ring: { inner: 3.7, outer: 7 },
    surface: { paint: paintSaturn, decorate: null, width: 1024, height: 512 },
  },
  {
    id: 'uranus',
    name: 'Uranus',
    type: 'Ice giant',
    radius: 2.15,
    orbitRadius: 104,
    periodDays: 30589,
    dayHours: 17.2,
    distanceAU: 19.2,
    diameterKm: 51118,
    moons: 28,
    inclineDeg: 0.77,
    nodeDeg: 74,
    phaseDeg: 250,
    spin: 0.6,
    tiltDeg: 97.8,
    fact: 'It rotates on its side, likely after a massive impact.',
    surface: { paint: paintUranus, decorate: null, width: 512, height: 256 },
  },
  {
    id: 'neptune',
    name: 'Neptune',
    type: 'Ice giant',
    radius: 2.1,
    orbitRadius: 126,
    periodDays: 59800,
    dayHours: 16.1,
    distanceAU: 30.1,
    diameterKm: 49528,
    moons: 16,
    inclineDeg: 1.77,
    nodeDeg: 131,
    phaseDeg: 80,
    spin: 0.65,
    tiltDeg: 28.3,
    fact: 'Winds there reach 2,100 km/h, the fastest measured in the solar system.',
    surface: { paint: paintNeptune, decorate: decorateNeptune, width: 512, height: 256 },
  },
];

const EARTH_MOON = {
  radius: 0.42,
  orbitRadius: 3.1,
  inclineDeg: 5.1,
  surface: { paint: paintMoon, decorate: decorateMoon, width: 512, height: 256, bump: 0.02 },
};

const BODIES = [SUN, ...PLANETS];

/* ------------------------------------------------------------------ */
/* 4. renderer, scene, camera, controls, lights                        */
/* ------------------------------------------------------------------ */

const dom = {
  scene: document.getElementById('scene'),
  quickNav: document.getElementById('quick-nav'),
  playToggle: document.getElementById('play-toggle'),
  speedSlider: document.getElementById('speed-slider'),
  speedValue: document.getElementById('speed-value'),
  orbitsToggle: document.getElementById('orbits-toggle'),
  infoPanel: document.getElementById('info-panel'),
  infoType: document.getElementById('info-type'),
  infoName: document.getElementById('info-name'),
  infoStats: document.getElementById('info-stats'),
  infoFact: document.getElementById('info-fact'),
  overviewButton: document.getElementById('overview-btn'),
  infoClose: document.getElementById('info-close'),
  hoverLabel: document.getElementById('hover-label'),
  help: document.getElementById('help'),
  helpClose: document.getElementById('help-close'),
  loading: document.getElementById('loading'),
};

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.dprMax));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
dom.scene.appendChild(renderer.domElement);

const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.background);

const camera = new THREE.PerspectiveCamera(
  CONFIG.camera.fov,
  window.innerWidth / window.innerHeight,
  CONFIG.camera.near,
  CONFIG.camera.far,
);

const OVERVIEW_POSITION = new THREE.Vector3(...CONFIG.overview.position);
const OVERVIEW_TARGET = new THREE.Vector3(...CONFIG.overview.target);
camera.position.copy(OVERVIEW_POSITION);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.75;
controls.minDistance = CONFIG.zoom.min;
controls.maxDistance = CONFIG.zoom.max;
controls.target.copy(OVERVIEW_TARGET);
controls.update();

scene.add(new THREE.PointLight(CONFIG.sun.lightColor, CONFIG.sun.lightIntensity, 0, 0));
scene.add(new THREE.AmbientLight(CONFIG.ambient.color, CONFIG.ambient.intensity));

/* ------------------------------------------------------------------ */
/* 5. scene construction                                               */
/* ------------------------------------------------------------------ */

const UNIT_SPHERE = new THREE.SphereGeometry(1, 48, 32);
const PICK_MATERIAL = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const pickables = [];
const orbitLines = [];

const createCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const finishTexture = (canvas) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
};

/** Paints `surface.paint` per pixel, then runs `surface.decorate` for blobs and craters. */
const paintSurface = (surface, seed) => {
  const { width, height } = surface;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const out = [0, 0, 0, 1];
  let index = 0;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      out[3] = 1;
      surface.paint((x + 0.5) / width, v, out);
      data[index++] = out[0] * 255;
      data[index++] = out[1] * 255;
      data[index++] = out[2] * 255;
      data[index++] = out[3] * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  if (surface.decorate) surface.decorate(ctx, width, height, mulberry32(seed));
  return finishTexture(canvas);
};

const makeGlowTexture = (size = 256) => {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255, 242, 216, 1)');
  gradient.addColorStop(0.18, 'rgba(255, 224, 170, 0.7)');
  gradient.addColorStop(0.42, 'rgba(255, 196, 120, 0.25)');
  gradient.addColorStop(0.72, 'rgba(255, 168, 88, 0.07)');
  gradient.addColorStop(1, 'rgba(255, 150, 70, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return finishTexture(canvas);
};

const makeStarSprite = (size = 64) => {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.16)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return finishTexture(canvas);
};

/** Ring geometry in the XZ plane; texture u runs from the inner to the outer edge. */
const makeRingGeometry = (inner, outer, segments) => {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * TAU;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    positions.push(cos * inner, 0, sin * inner, cos * outer, 0, sin * outer);
    uvs.push(0, i / segments, 1, i / segments);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
};

const buildPickProxy = (body, radius) => {
  const proxy = new THREE.Mesh(UNIT_SPHERE, PICK_MATERIAL);
  proxy.scale.setScalar(radius);
  proxy.userData.body = body;
  pickables.push(proxy);
  return proxy;
};

/* starfield */

const STAR_TINTS = [
  { color: [1, 1, 1], weight: 0.62 },
  { color: [0.72, 0.83, 1], weight: 0.22 },
  { color: [1, 0.87, 0.7], weight: 0.16 },
];

const STAR_LAYERS = [
  { count: 3500, size: 1.5 },
  { count: 1300, size: 2.6 },
  { count: 420, size: 4.6 },
];

const starLayers = [];
const starfield = new THREE.Group();

const pickStarTint = (rng) => {
  let roll = rng();
  for (const tint of STAR_TINTS) {
    if (roll < tint.weight) return tint.color;
    roll -= tint.weight;
  }
  return STAR_TINTS[0].color;
};

const buildStarfield = () => {
  const rng = mulberry32(0x51a2);
  const sprite = makeStarSprite();
  const ratio = renderer.getPixelRatio();
  for (const layer of STAR_LAYERS) {
    const positions = new Float32Array(layer.count * 3);
    const colors = new Float32Array(layer.count * 3);
    for (let i = 0; i < layer.count; i++) {
      const z = rng() * 2 - 1;
      const phi = rng() * TAU;
      const planar = Math.sqrt(Math.max(0, 1 - z * z));
      const radius = CONFIG.stars.shellMin + rng() * (CONFIG.stars.shellMax - CONFIG.stars.shellMin);
      positions[i * 3] = planar * Math.cos(phi) * radius;
      positions[i * 3 + 1] = z * radius;
      positions[i * 3 + 2] = planar * Math.sin(phi) * radius;
      const tint = pickStarTint(rng);
      const brightness = 0.42 + rng() * 0.58;
      colors[i * 3] = tint[0] * brightness;
      colors[i * 3 + 1] = tint[1] * brightness;
      colors[i * 3 + 2] = tint[2] * brightness;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: layer.size * ratio,
      map: sprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: false,
      toneMapped: false,
    });
    const points = new THREE.Points(geometry, material);
    points.userData.baseSize = layer.size;
    points.frustumCulled = false;
    starLayers.push(points);
    starfield.add(points);
  }
  scene.add(starfield);
};

/* sun */

const buildSun = () => {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  const texture = paintSurface(SUN.surface, 907);
  const material = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: CONFIG.sun.emissiveIntensity,
    roughness: 1,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(UNIT_SPHERE, material);
  mesh.scale.setScalar(SUN.radius);
  pivot.add(mesh);

  const glowTexture = makeGlowTexture();
  const glowInner = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: CONFIG.sun.glow,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  glowInner.scale.setScalar(SUN.radius * 4.1);
  const glowOuter = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xff9d4d,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  glowOuter.scale.setScalar(SUN.radius * 7.4);

  group.add(pivot, glowInner, glowOuter, buildPickProxy(SUN, SUN.pickRadius));
  scene.add(group);

  Object.assign(SUN, {
    group,
    pivot,
    mesh,
    material,
    highlight: 0,
    baseEmissive: CONFIG.sun.emissiveIntensity,
    spinSpeed: SUN.spin,
  });
};

/* planets */

const circleGeometry = (radius, segments) => {
  const points = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * TAU;
    points[i * 3] = Math.cos(angle) * radius;
    points[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
  return geometry;
};

const buildMoon = () => {
  const orbit = new THREE.Group();
  orbit.rotation.x = EARTH_MOON.inclineDeg * DEG;
  const texture = paintSurface(EARTH_MOON.surface, 733);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.95,
    metalness: 0,
  });
  if (EARTH_MOON.surface.bump) {
    material.bumpMap = texture;
    material.bumpScale = EARTH_MOON.surface.bump;
  }
  const mesh = new THREE.Mesh(UNIT_SPHERE, material);
  mesh.scale.setScalar(EARTH_MOON.radius);
  mesh.position.x = EARTH_MOON.orbitRadius;
  orbit.add(mesh);
  return {
    orbit,
    mesh,
    angle: 0.6,
    omega: TAU / (CONFIG.motion.earthOrbitSeconds * CONFIG.motion.moonPeriodFactor),
  };
};

const buildPlanet = (body) => {
  const orbitGroup = new THREE.Group();
  orbitGroup.rotation.x = body.inclineDeg * DEG;
  orbitGroup.rotation.y = body.nodeDeg * DEG;

  const group = new THREE.Group();
  const pivot = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.z = body.tiltDeg * DEG;

  const texture = paintSurface(body.surface, body.orbitRadius * 977);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.92,
    metalness: 0,
    emissive: new THREE.Color(CONFIG.highlight),
    emissiveIntensity: 0,
  });
  if (body.surface.bump) {
    material.bumpMap = texture;
    material.bumpScale = body.surface.bump;
  }
  const mesh = new THREE.Mesh(UNIT_SPHERE, material);
  mesh.scale.setScalar(body.radius);
  tilt.add(mesh);

  let clouds = null;
  if (body.surface.clouds) {
    const cloudTexture = paintSurface(body.surface.clouds, body.orbitRadius * 613);
    clouds = new THREE.Mesh(
      UNIT_SPHERE,
      new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        depthWrite: false,
        roughness: 1,
        metalness: 0,
      }),
    );
    clouds.scale.setScalar(body.radius * body.surface.clouds.scale);
    tilt.add(clouds);
  }

  if (body.ring) {
    const rings = new THREE.Mesh(
      makeRingGeometry(body.ring.inner, body.ring.outer, 180),
      new THREE.MeshBasicMaterial({
        map: paintSurface(
          { paint: paintRings, decorate: null, width: 1024, height: 16 },
          body.orbitRadius * 331,
        ),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    tilt.add(rings);
  }

  pivot.add(tilt);
  group.add(pivot);
  orbitGroup.add(group);

  let moon = null;
  if (body.id === 'earth') {
    moon = buildMoon();
    group.add(moon.orbit);
  }

  const line = new THREE.Line(
    circleGeometry(body.orbitRadius, 200),
    new THREE.LineBasicMaterial({
      color: CONFIG.orbitLine.color,
      transparent: true,
      opacity: CONFIG.orbitLine.opacity,
      depthWrite: false,
    }),
  );
  orbitLines.push(line);
  orbitGroup.add(line);
  scene.add(orbitGroup);

  Object.assign(body, {
    orbitGroup,
    group,
    pivot,
    mesh,
    material,
    clouds,
    moon,
    highlight: 0,
    baseEmissive: 0,
    angle: body.phaseDeg * DEG,
    omega: TAU / (CONFIG.motion.earthOrbitSeconds * (body.periodDays / 365.25) ** CONFIG.motion.periodExponent),
  });

  const proxy = buildPickProxy(body, Math.max(body.radius * 1.9, 1.7));
  group.add(proxy);
};

const buildScene = () => {
  buildStarfield();
  buildSun();
  for (const planet of PLANETS) buildPlanet(planet);
};

/* ------------------------------------------------------------------ */
/* 6. time engine, motion, camera flight and follow                    */
/* ------------------------------------------------------------------ */

const clock = new THREE.Clock();
const followWorld = new THREE.Vector3();
const sunward = new THREE.Vector3();
const followDelta = new THREE.Vector3();
const followLast = new THREE.Vector3();

let playing = true;
let speed = 1;
let prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let selectedBody = null;
let hoveredBody = null;

const flight = {
  active: false,
  elapsed: 0,
  duration: CONFIG.flight.seconds,
  body: null,
  offset: new THREE.Vector3(),
  fromPosition: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  destPosition: new THREE.Vector3(),
  destTarget: new THREE.Vector3(),
};

const updateMotion = (delta) => {
  SUN.mesh.rotation.y += SUN.spinSpeed * delta;
  for (const body of PLANETS) {
    body.angle += body.omega * delta;
    body.group.position.set(Math.cos(body.angle) * body.orbitRadius, 0, Math.sin(body.angle) * body.orbitRadius);
    body.mesh.rotation.y += body.spin * delta;
    if (body.clouds) body.clouds.rotation.y += body.spin * body.surface.clouds.spinFactor * delta;
    if (body.moon) {
      body.moon.angle += body.moon.omega * delta;
      body.moon.mesh.position.set(
        Math.cos(body.moon.angle) * EARTH_MOON.orbitRadius,
        0,
        Math.sin(body.moon.angle) * EARTH_MOON.orbitRadius,
      );
      body.moon.mesh.rotation.y = body.moon.angle;
    }
  }
};

const updateHighlights = (delta) => {
  const step = Math.min(1, delta * CONFIG.hover.ease);
  for (const body of BODIES) {
    const target = body === hoveredBody ? 1 : 0;
    if (body.highlight === target) continue;
    body.highlight += (target - body.highlight) * step;
    if (Math.abs(body.highlight - target) < 0.003) body.highlight = target;
    body.pivot.scale.setScalar(1 + CONFIG.hover.scale * body.highlight);
    body.material.emissiveIntensity = body.baseEmissive + CONFIG.hover.emissive * body.highlight;
  }
};

const focusDistance = (body) => {
  const framed = body.ring ? body.ring.outer : body.radius;
  return Math.max(framed * CONFIG.flight.radiusScale + 3.5, CONFIG.flight.minDistance);
};

const startFlight = (body) => {
  flight.active = true;
  flight.elapsed = 0;
  flight.duration = prefersReducedMotion ? CONFIG.flight.reducedSeconds : CONFIG.flight.seconds;
  flight.body = body;
  flight.fromPosition.copy(camera.position);
  flight.fromTarget.copy(controls.target);
  if (body) {
    body.group.getWorldPosition(flight.destTarget);
    flight.offset.subVectors(camera.position, flight.destTarget);
    if (flight.offset.lengthSq() < 1e-6) flight.offset.set(0.35, 0.3, 1);
    flight.offset.normalize();
    if (body !== SUN) {
      sunward.copy(flight.destTarget).negate().normalize();
      flight.offset.lerp(sunward, CONFIG.flight.sunBias).normalize();
    }
    flight.offset.y = Math.max(flight.offset.y, 0.3);
    flight.offset.normalize().multiplyScalar(focusDistance(body));
    controls.minDistance = Math.max(body.radius * 1.9, CONFIG.zoom.min);
  } else {
    controls.minDistance = CONFIG.zoom.min;
  }
  controls.enabled = false;
};

const updateFlight = (delta) => {
  if (!flight.active) return;
  flight.elapsed += delta;
  const progress = clamp01(flight.elapsed / flight.duration);
  const eased = easeInOutCubic(progress);
  if (flight.body) {
    flight.body.group.getWorldPosition(flight.destTarget);
    flight.destPosition.copy(flight.destTarget).add(flight.offset);
  } else {
    flight.destPosition.copy(OVERVIEW_POSITION);
    flight.destTarget.copy(OVERVIEW_TARGET);
  }
  camera.position.lerpVectors(flight.fromPosition, flight.destPosition, eased);
  controls.target.lerpVectors(flight.fromTarget, flight.destTarget, eased);
  if (progress >= 1) {
    flight.active = false;
    controls.enabled = true;
    if (flight.body) followLast.copy(flight.destTarget);
  }
};

const updateFollow = () => {
  if (!selectedBody || flight.active) return;
  selectedBody.group.getWorldPosition(followWorld);
  followDelta.subVectors(followWorld, followLast);
  camera.position.add(followDelta);
  controls.target.copy(followWorld);
  followLast.copy(followWorld);
};

/* ------------------------------------------------------------------ */
/* 7. pointer interaction and keyboard shortcuts                       */
/* ------------------------------------------------------------------ */

const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const pointerState = { downX: 0, downY: 0, downTime: 0, dragging: false };

const setHovered = (body) => {
  if (hoveredBody === body) return;
  hoveredBody = body;
  renderer.domElement.style.cursor = body ? 'pointer' : '';
  dom.hoverLabel.classList.toggle('is-visible', Boolean(body));
  if (body) dom.hoverLabel.textContent = body.name;
};

const placeLabel = (clientX, clientY) => {
  const x = Math.min(Math.max(clientX, 72), window.innerWidth - 72);
  const y = Math.max(clientY, 46);
  dom.hoverLabel.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -165%)`;
};

const pickAt = (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  return hits.length ? hits[0].object.userData.body : null;
};

const openInfo = (body) => {
  dom.infoType.textContent = body.type;
  dom.infoName.textContent = body.name;
  dom.infoFact.textContent = body.fact;
  dom.infoStats.replaceChildren(
    statRow('Diameter', `${body.diameterKm.toLocaleString('en-US')} km`),
    statRow('Distance from Sun', `${body.distanceAU.toFixed(2)} AU`),
    statRow('Orbital period', formatPeriod(body.periodDays)),
    statRow('Day length', formatDay(body.dayHours)),
    statRow('Moons', `${body.moons}`),
  );
  dom.infoPanel.classList.add('is-open');
  dom.infoPanel.setAttribute('aria-hidden', 'false');
};

const closeInfo = () => {
  dom.infoPanel.classList.remove('is-open');
  dom.infoPanel.setAttribute('aria-hidden', 'true');
};

const markNav = (id) => {
  for (const button of dom.quickNav.querySelectorAll('button')) {
    const active = button.dataset.bodyId === id;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
};

const focusBody = (body) => {
  selectedBody = body;
  setHovered(null);
  startFlight(body);
  openInfo(body);
  markNav(body.id);
};

const showOverview = () => {
  selectedBody = null;
  startFlight(null);
  closeInfo();
  markNav(null);
};

const atOverview = () =>
  !selectedBody &&
  camera.position.distanceToSquared(OVERVIEW_POSITION) < 0.5 &&
  controls.target.lengthSq() < 0.5;

const statRow = (label, value) => {
  const row = document.createElement('div');
  row.className = 'stat';
  const term = document.createElement('dt');
  term.textContent = label;
  const detail = document.createElement('dd');
  detail.textContent = value;
  row.append(term, detail);
  return row;
};

const formatPeriod = (days) => {
  if (days === null) return '—';
  if (days < 900) return `${Number(days.toFixed(1))} days`;
  return `${(days / 365.25).toFixed(1)} years`;
};

const formatDay = (hours) => {
  if (hours < 48) return `${Number(hours.toFixed(1))} hours`;
  return `${(hours / 24).toFixed(1)} days`;
};

const onPointerDown = (event) => {
  pointerState.downX = event.clientX;
  pointerState.downY = event.clientY;
  pointerState.downTime = performance.now();
  pointerState.dragging = false;
};

const onPointerMove = (event) => {
  if (pointerState.downTime && Math.abs(event.clientX - pointerState.downX) + Math.abs(event.clientY - pointerState.downY) > 6) {
    pointerState.dragging = true;
  }
  if (event.pointerType !== 'mouse') return;
  const body = pickAt(event);
  setHovered(body);
  if (body) placeLabel(event.clientX, event.clientY);
};

const onPointerUp = (event) => {
  const quick = performance.now() - pointerState.downTime < 600;
  if (pointerState.dragging || !quick) {
    pointerState.dragging = false;
    return;
  }
  const body = pickAt(event);
  if (body) focusBody(body);
  else if (!atOverview()) showOverview();
};

const onPointerLeave = () => setHovered(null);

/* ------------------------------------------------------------------ */
/* 8. HUD wiring                                                       */
/* ------------------------------------------------------------------ */

const buildNav = () => {
  const fragment = document.createDocumentFragment();
  BODIES.forEach((body, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-nav';
    button.dataset.bodyId = body.id;
    button.textContent = body.name;
    button.title = `${body.name} — key ${index + 1}`;
    button.setAttribute('aria-label', `Focus ${body.name}, shortcut ${index + 1}`);
    button.addEventListener('click', () => focusBody(body));
    item.append(button);
    fragment.append(item);
  });
  dom.quickNav.append(fragment);
};

const setPlaying = (value) => {
  playing = value;
  dom.playToggle.textContent = value ? 'Pause' : 'Play';
  dom.playToggle.setAttribute('aria-label', value ? 'Pause simulation' : 'Resume simulation');
};

const setSpeed = (value) => {
  speed = value;
  dom.speedSlider.value = `${value}`;
  dom.speedValue.textContent = `${value.toFixed(1)}×`;
};

const setOrbitLinesVisible = (visible) => {
  for (const line of orbitLines) line.visible = visible;
  dom.orbitsToggle.setAttribute('aria-pressed', String(visible));
};

let helpOpen = false;

const setHelpOpen = (open) => {
  helpOpen = open;
  dom.help.classList.toggle('is-open', open);
  dom.help.setAttribute('aria-hidden', String(!open));
  if (open) dom.helpClose.focus();
};

const onKeyDown = (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  const isFormControl =
    target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;

  if (event.key === 'Escape') {
    if (helpOpen) setHelpOpen(false);
    else if (selectedBody) showOverview();
    return;
  }
  if (event.key === ' ' || event.code === 'Space') {
    if (target === dom.playToggle || isFormControl) return;
    event.preventDefault();
    setPlaying(!playing);
    return;
  }
  if (event.key === 'h' || event.key === 'H') {
    setHelpOpen(!helpOpen);
    return;
  }
  if (event.key === 'r' || event.key === 'R') {
    showOverview();
    return;
  }
  if (event.key >= '1' && event.key <= '9') {
    const body = BODIES[Number(event.key) - 1];
    if (body) focusBody(body);
  }
};

/* ------------------------------------------------------------------ */
/* 9. resize, reduced motion, render loop                              */
/* ------------------------------------------------------------------ */

const onResize = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.dprMax));
  renderer.setSize(width, height);
  const ratio = renderer.getPixelRatio();
  for (const points of starLayers) points.material.size = points.userData.baseSize * ratio;
};

const onMotionPreferenceChange = (event) => {
  prefersReducedMotion = event.matches;
};

const hideLoading = () => {
  dom.loading.classList.add('is-hidden');
  window.setTimeout(() => dom.loading.remove(), 900);
};

let firstFrameRendered = false;

const animate = () => {
  const rawDelta = Math.min(clock.getDelta(), CONFIG.motion.maxDelta);
  const simDelta = playing ? rawDelta * speed : 0;

  if (simDelta > 0) {
    updateMotion(simDelta);
    if (!prefersReducedMotion) starfield.rotation.y += simDelta * CONFIG.stars.drift;
  }

  updateHighlights(rawDelta);
  updateFlight(rawDelta);
  updateFollow();

  if (!flight.active) controls.update();
  renderer.render(scene, camera);

  if (!firstFrameRendered) {
    firstFrameRendered = true;
    hideLoading();
  }
};

const init = () => {
  buildScene();

  buildNav();
  setPlaying(true);
  setSpeed(1);
  setOrbitLinesVisible(true);
  dom.infoPanel.setAttribute('aria-hidden', 'true');
  setHelpOpen(false);

  dom.playToggle.addEventListener('click', () => setPlaying(!playing));
  dom.speedSlider.addEventListener('input', () => setSpeed(Number(dom.speedSlider.value)));
  dom.orbitsToggle.addEventListener('click', () => setOrbitLinesVisible(dom.orbitsToggle.getAttribute('aria-pressed') !== 'true'));
  dom.overviewButton.addEventListener('click', showOverview);
  dom.infoClose.addEventListener('click', showOverview);
  dom.helpClose.addEventListener('click', () => setHelpOpen(false));
  dom.help.addEventListener('click', (event) => {
    if (event.target === dom.help) setHelpOpen(false);
  });

  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', onMotionPreferenceChange);

  renderer.setAnimationLoop(animate);
};

init();
