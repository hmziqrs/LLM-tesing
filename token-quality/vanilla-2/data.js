// ORBITAL — data layer.
// Every fact, colour, size and speed in the app lives here; renderers and the
// HUD read from these tables and add no numbers of their own.

export const CONFIG = {
  // Distances: orbitRadius = distanceOffset + distanceScale * AU ^ compression.
  // The offset gives the inner system room around a dominant Sun, the power
  // compression tames the huge outer gap; the panel always shows the true AU.
  distanceOffset: 4,
  distanceScale: 6.6,
  distanceCompression: 0.72,
  // Sizes: sceneRadius = sizeCoefficient * sqrt(realRadiusKm). Sqrt compresses
  // the real 109:1 Sun-to-Earth ratio to ~3:1 so planets stay visible from the
  // overview while the real size ordering is preserved. The Sun is set by hand
  // so it stays dominant but clear of Mercury's orbit.
  sizeCoefficient: 0.0125,
  sunRadius: 3.2,
  // Camera.
  maxPixelRatio: 2,
  camera: { fov: 52, near: 0.1, far: 2600, minDistance: 4.5, maxDistance: 300 },
  overviewPosition: [72, 40, 88],
  // Depth fade for the planet bodies (stars, glow and lines opt out).
  fogNear: 210,
  fogFar: 900,
  // Starfield.
  starCount: 6000,
  starInnerRadius: 330,
  starOuterRadius: 520,
  starDriftSpeed: 0.0045,
  // Saturn's ring geometry, as a multiple of the planet's radius.
  saturnRingInner: 1.34,
  saturnRingOuter: 2.28,
  // Moon.
  moonOrbitRadius: 1.8,
  moonOrbitSeconds: 4.4,
  moonInclination: 0.1,
  // Lighting: a warm, mildly decaying point light at the origin plus a cool
  // ambient and a faint camera-side fill so night sides stay readable.
  sunLightIntensity: 78,
  sunLightDecay: 1.2,
  ambientIntensity: 0.3,
  fillIntensity: 0.3,
};

// Star tints: mostly white, some blue-white, some warm.
export const STAR_COLORS = [
  [1.00, 1.00, 1.00],
  [0.80, 0.88, 1.00],
  [0.66, 0.79, 1.00],
  [1.00, 0.88, 0.72],
  [1.00, 0.96, 0.86],
];

export const GLOW_COLORS = {
  inner: '#fff7e8',
  mid: '#ffbf6e',
  dim: '#ff8a3d',
};

// Art direction for the HUD.
export const HUD = {
  accent: 0x67e8f9,
  orbitLine: 0x7fcfff,
};

// radius: real radius in km (the Sun's scene size lives in CONFIG.sunRadius).
// distanceAu: mean distance from the Sun.
// orbitalPeriodDays / dayLengthHours / moons: real values for the info panel.
// orbitSeconds / rotationSeconds: seconds per revolution at 1x speed (artistic,
// order-preserving). axialTilt: degrees.
export const BODIES = [
  {
    id: 'sun',
    name: 'Sun',
    type: 'Star',
    // The Sun's scene size and light come from CONFIG.sunRadius / sunLight*.
    distanceAu: 0,
    orbitalPeriodDays: 0,
    dayLengthHours: 609.12,
    diameterKm: 1392700,
    moons: 0,
    palette: { base: '#ff7a1f', bright: '#ffcf5c', pale: '#fff0c4', dark: '#c33f08', hot: '#ffe9b0' },
    fact: 'A G-type main-sequence star that holds 99.86% of the mass of the solar system.',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    type: 'Terrestrial',
    radius: 2440,
    distanceAu: 0.387,
    orbitalPeriodDays: 88,
    dayLengthHours: 4222.6,
    diameterKm: 4879,
    moons: 0,
    palette: { base: '#8c8880', bright: '#cbc6bc', pale: '#e8e3d8', dark: '#3b3733', accent: '#635e57' },
    orbitSeconds: 12,
    rotationSeconds: 120,
    axialTilt: 0.03,
    inclination: 5.2,
    bumpScale: 0.05,
    fact: 'Its surface swings from about 430 °C in daylight to −180 °C at night.',
  },
  {
    id: 'venus',
    name: 'Venus',
    type: 'Terrestrial',
    radius: 6052,
    distanceAu: 0.723,
    orbitalPeriodDays: 224.7,
    dayLengthHours: 2802,
    diameterKm: 12104,
    moons: 0,
    palette: { base: '#cfa96b', bands: ['#f6e3ba', '#e6c98d', '#cfa96b', '#dcb87a', '#b98d55', '#f0dcb4'], dark: '#8a5f2c' },
    orbitSeconds: 19.5,
    rotationSeconds: 210,
    axialTilt: 177.4,
    inclination: 3.4,
    fact: 'A runaway greenhouse effect keeps the surface near 465 °C, hotter than Mercury.',
  },
  {
    id: 'earth',
    name: 'Earth',
    type: 'Terrestrial',
    radius: 6371,
    distanceAu: 1,
    orbitalPeriodDays: 365.25,
    dayLengthHours: 23.9,
    diameterKm: 12742,
    moons: 1,
    palette: {
      oceanDeep: '#082b52',
      ocean: '#0e4a7b',
      land: '#2f6e3c',
      landDry: '#8e8a4a',
      rock: '#6f5a3b',
      ice: '#edf5f8',
      cloud: '#ffffff',
    },
    orbitSeconds: 29,
    rotationSeconds: 26,
    axialTilt: 23.4,
    inclination: 0,
    fact: 'The only place in the universe where liquid water, and life, is confirmed.',
  },
  {
    id: 'mars',
    name: 'Mars',
    type: 'Terrestrial',
    radius: 3390,
    distanceAu: 1.524,
    orbitalPeriodDays: 687,
    dayLengthHours: 24.6,
    diameterKm: 6779,
    moons: 2,
    palette: { base: '#b0603a', bright: '#d98a5d', pale: '#f0c6a4', dark: '#6d3820', cap: '#e8ded2' },
    orbitSeconds: 45,
    rotationSeconds: 27,
    axialTilt: 25.2,
    inclination: 1.9,
    bumpScale: 0.04,
    fact: 'Home to Olympus Mons, a volcano about two and a half times the height of Everest.',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    type: 'Gas giant',
    radius: 69911,
    distanceAu: 5.204,
    orbitalPeriodDays: 4332.6,
    dayLengthHours: 9.9,
    diameterKm: 139820,
    moons: 95,
    palette: { base: '#c8a06a', bands: ['#f2e3c8', '#d8b184', '#b07a4c', '#8a5a3b', '#efe0c4', '#a86c40'], spot: '#b34a35' },
    orbitSeconds: 72,
    rotationSeconds: 18,
    axialTilt: 3.1,
    inclination: 1.3,
    fact: 'The Great Red Spot is a storm wider than Earth that has run for centuries.',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    type: 'Gas giant',
    radius: 58232,
    distanceAu: 9.583,
    orbitalPeriodDays: 10759,
    dayLengthHours: 10.7,
    diameterKm: 116460,
    moons: 146,
    palette: { base: '#dcc08a', bands: ['#f4e9cd', '#e8d3a6', '#cfa96e', '#f0e0bb', '#b98d55', '#e6d6ae'] },
    orbitSeconds: 96,
    rotationSeconds: 20,
    axialTilt: 26.7,
    inclination: 2.5,
    ring: true,
    fact: 'Less dense than water, and ringed by ice grains from a few centimetres to metres wide.',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    type: 'Ice giant',
    radius: 25362,
    distanceAu: 19.19,
    orbitalPeriodDays: 30687,
    dayLengthHours: 17.2,
    diameterKm: 50724,
    moons: 28,
    palette: { base: '#9fd9dd', bands: ['#c6ecee', '#a9dee1', '#8fcbd2'] },
    orbitSeconds: 118,
    rotationSeconds: 32,
    axialTilt: 97.8,
    inclination: 0.8,
    fact: 'It orbits on its side at a 98° tilt, so each pole spends 42 years in darkness.',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    type: 'Ice giant',
    radius: 24622,
    distanceAu: 30.07,
    orbitalPeriodDays: 60190,
    dayLengthHours: 16.1,
    diameterKm: 49244,
    moons: 16,
    palette: { base: '#2f56c6', bands: ['#5b83e0', '#3a63cf', '#2748ab', '#6f94e8'], dark: '#1b3285' },
    orbitSeconds: 140,
    rotationSeconds: 30,
    axialTilt: 28.3,
    inclination: 1.8,
    fact: 'Winds here reach about 2,100 km/h, the fastest measured in the solar system.',
  },
];

export const MOON = {
  id: 'moon',
  name: 'Moon',
  radius: 1737,
  palette: { base: '#8f8f96', bright: '#d6d6da', pale: '#eeedf0', dark: '#3a3a41' },
};

export const BODY_BY_ID = new Map(BODIES.map((body) => [body.id, body]));

// Focus order for the 1-9 shortcuts and the quick-nav: Sun, then outward.
export const FOCUS_ORDER = BODIES.map((body) => body.id);
