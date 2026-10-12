/**
 * Single source of truth for everything the scene draws: sizes, orbits, spin
 * rates, palettes and the values shown in the info panel. Nothing here touches
 * three.js, and no scene module hard-codes a body value of its own.
 */

export const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** Simulated seconds for one Earth year at 1x speed. */
const EARTH_YEAR_SECONDS = 16;

/** Simulated seconds for one Earth day at 1x speed. */
const EARTH_DAY_SECONDS = 4;

const EARTH_PERIOD_DAYS = 365.256;
const EARTH_ROTATION_DAYS = 0.99727;

/*
 * Real periods span a factor of 684 from Mercury to Neptune, which reads as
 * "frozen" for the outer planets on screen. Compressing the period ratios with
 * a square root keeps the real ordering (Mercury fastest, Neptune slowest)
 * while leaving every planet with visible motion.
 */
const orbitRate = (periodDays) =>
  TAU / (EARTH_YEAR_SECONDS * Math.sqrt(periodDays / EARTH_PERIOD_DAYS));

/*
 * Axial rotation uses a quarter-power compression: Jupiter still whips around
 * a few times per minute, while Mercury and retrograde Venus stay visibly
 * slow instead of perfectly still.
 */
const spinRate = (rotationDays) => {
  const days = Math.abs(rotationDays) / EARTH_ROTATION_DAYS;
  return Math.sign(rotationDays) * (TAU / (EARTH_DAY_SECONDS * days ** 0.25));
};

export const SUN = {
  id: 'sun',
  name: 'Sun',
  isStar: true,
  type: 'Star',
  radius: 6,
  // The star's own turn: not compressed, it is only there for a little life.
  spinRate: 0.035,
  spinPhase: 0.0,
  orbitRadius: 0,
  inclination: 0,
  node: 0,
  phase: 0,
  tilt: 0,
  viewScale: 5.0,
  roughness: 1,
  surface: { kind: 'sun', seed: 5, glow: '#ffd9a0' },
  facts: {
    diameter: '1,392,700 km',
    distance: '0 AU (system centre)',
    period: '~230 million years (galactic orbit)',
    day: '~25 days at the equator',
    moons: '0',
    fact: 'It holds 99.86% of the mass of the solar system and fuses roughly 600 million tonnes of hydrogen every second.'
  }
};

export const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    type: 'Terrestrial',
    radius: 0.42,
    orbitRadius: 11.0,
    inclination: 7.0,
    node: 48,
    phase: 0.35,
    periodDays: 87.969,
    rotationDays: 58.646,
    tilt: 0.03,
    viewScale: 4.6,
    roughness: 0.95,
    surface: {
      kind: 'rock',
      seed: 11,
      ramp: [[0, '#332f2a'], [0.35, '#6a6157'], [0.62, '#8d8378'], [0.82, '#aaa092'], [1, '#c9c0af']],
      glow: '#9d9484',
      relief: 0.42,
      craters: 210,
      contrast: 1.05
    },
    facts: {
      diameter: '4,879 km',
      distance: '0.39 AU',
      period: '88 days',
      day: '59 Earth days',
      moons: '0',
      fact: 'With almost no atmosphere, its surface swings from about 430 °C in sunlight to -180 °C at night.'
    }
  },
  {
    id: 'venus',
    name: 'Venus',
    type: 'Terrestrial',
    radius: 0.72,
    orbitRadius: 14.6,
    inclination: 3.39,
    node: 77,
    phase: 2.15,
    periodDays: 224.701,
    rotationDays: -243.025,
    tilt: 177.4,
    viewScale: 4.6,
    roughness: 0.86,
    surface: {
      kind: 'rock',
      seed: 22,
      ramp: [[0, '#6b5228'], [0.38, '#ad8a4c'], [0.66, '#d6b87c'], [0.86, '#ecd8a4'], [1, '#f7ecc8']],
      glow: '#dcc084',
      relief: 0.12,
      warp: 0.62,
      craters: 0,
      contrast: 1.25
    },
    facts: {
      diameter: '12,104 km',
      distance: '0.72 AU',
      period: '225 days',
      day: '243 Earth days (retrograde)',
      moons: '0',
      fact: 'A runaway greenhouse effect keeps the surface near 465 °C, hotter than Mercury despite being farther from the Sun.'
    }
  },
  {
    id: 'earth',
    name: 'Earth',
    type: 'Terrestrial',
    radius: 0.76,
    orbitRadius: 18.4,
    inclination: 0,
    node: 0,
    phase: 5.05,
    periodDays: 365.256,
    rotationDays: 0.99727,
    tilt: 23.44,
    viewScale: 4.6,
    roughness: 0.78,
    surface: { kind: 'earth', seed: 33, glow: '#79b4e8' },
    facts: {
      diameter: '12,756 km',
      distance: '1.00 AU',
      period: '365.25 days',
      day: '23 h 56 min',
      moons: '1',
      fact: 'The only world known to carry liquid water oceans and life; oceans cover about 71% of its surface.'
    }
  },
  {
    id: 'mars',
    name: 'Mars',
    type: 'Terrestrial',
    radius: 0.54,
    orbitRadius: 22.6,
    inclination: 1.85,
    node: 49,
    phase: 3.4,
    periodDays: 686.98,
    rotationDays: 1.025957,
    tilt: 25.19,
    viewScale: 4.6,
    roughness: 0.92,
    surface: {
      kind: 'rock',
      seed: 44,
      ramp: [[0, '#3d1c0e'], [0.34, '#8a3a1b'], [0.6, '#b65c2c'], [0.82, '#d08652'], [1, '#e6b183']],
      glow: '#c0703f',
      relief: 0.36,
      maria: 0.45,
      craters: 120,
      capStart: 0.9,
      capColor: '#f2f6f8',
      contrast: 1.1
    },
    facts: {
      diameter: '6,779 km',
      distance: '1.52 AU',
      period: '687 days',
      day: '24 h 37 min',
      moons: '2',
      fact: 'Olympus Mons rises about 22 km above the surrounding plains, roughly two and a half times the height of Everest.'
    }
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    type: 'Gas giant',
    radius: 2.9,
    orbitRadius: 31.5,
    inclination: 1.3,
    node: 100,
    phase: 1.1,
    periodDays: 4332.589,
    rotationDays: 0.41354,
    tilt: 3.13,
    viewScale: 4.4,
    roughness: 0.9,
    surface: {
      kind: 'banded',
      seed: 55,
      glow: '#c9a97a',
      bandFreq: 11.5,
      bandContrast: 1.0,
      warp: 0.055,
      streak: 0.55,
      bands: [
        [0, '#5f4227'], [0.1, '#c2a274'], [0.19, '#7c5030'], [0.3, '#e4d2ad'],
        [0.42, '#a3622f'], [0.52, '#f0e2c6'], [0.63, '#96562c'], [0.75, '#dbc099'],
        [0.86, '#7f5636'], [0.94, '#c8ab7e'], [1, '#5d4028']
      ],
      spot: { u: 0.63, v: 0.63, ru: 0.1, rv: 0.042, color: '#b8471f' }
    },
    facts: {
      diameter: '139,820 km',
      distance: '5.20 AU',
      period: '11.9 years',
      day: '9 h 56 min',
      moons: '95',
      fact: 'The Great Red Spot is a storm that has been watched for at least 190 years and is wide enough to swallow Earth.'
    }
  },
  {
    id: 'saturn',
    name: 'Saturn',
    type: 'Gas giant',
    radius: 2.35,
    orbitRadius: 40.0,
    inclination: 2.49,
    node: 113,
    phase: 4.35,
    periodDays: 10759.22,
    rotationDays: 0.44401,
    tilt: 26.73,
    viewScale: 5.6,
    roughness: 0.9,
    rings: { inner: 1.32, outer: 1.95, opacity: 0.92 },
    surface: {
      kind: 'banded',
      seed: 66,
      glow: '#c9ad78',
      bandFreq: 13.0,
      bandContrast: 0.72,
      warp: 0.035,
      streak: 0.3,
      bands: [
        [0, '#a08455'], [0.14, '#e0cca2'], [0.3, '#c6a976'], [0.46, '#f0e4c8'],
        [0.62, '#d6bc8a'], [0.78, '#ecdcb6'], [0.9, '#c0a473'], [1, '#9c8256']
      ]
    },
    facts: {
      diameter: '116,460 km',
      distance: '9.58 AU',
      period: '29.4 years',
      day: '10 h 42 min',
      moons: '146',
      fact: 'Its rings span about 280,000 km but are mostly water ice and in places less than a kilometre thick.'
    }
  },
  {
    id: 'uranus',
    name: 'Uranus',
    type: 'Ice giant',
    radius: 1.55,
    orbitRadius: 47.5,
    inclination: 0.77,
    node: 74,
    phase: 0.75,
    periodDays: 30688.5,
    rotationDays: -0.71833,
    tilt: 97.77,
    viewScale: 4.6,
    roughness: 0.88,
    surface: {
      kind: 'banded',
      seed: 77,
      glow: '#9ed2dc',
      bandFreq: 7.5,
      bandContrast: 0.62,
      warp: 0.03,
      streak: 0.34,
      bands: [
        [0, '#6fb2c2'], [0.24, '#9ed2dc'], [0.42, '#c6ecf1'], [0.58, '#b0e0e8'],
        [0.78, '#8ecad6'], [1, '#78b8c6']
      ]
    },
    facts: {
      diameter: '50,724 km',
      distance: '19.2 AU',
      period: '84 years',
      day: '17 h 14 min (retrograde)',
      moons: '28',
      fact: 'Its axis is tilted about 98°, so it effectively rolls around the Sun on its side; each pole gets 42 years of daylight.'
    }
  },
  {
    id: 'neptune',
    name: 'Neptune',
    type: 'Ice giant',
    radius: 1.5,
    orbitRadius: 54.0,
    inclination: 1.77,
    node: 131,
    phase: 2.8,
    periodDays: 60182,
    rotationDays: 0.67125,
    tilt: 28.32,
    viewScale: 4.6,
    roughness: 0.86,
    surface: {
      kind: 'banded',
      seed: 88,
      glow: '#3f7fd0',
      bandFreq: 9.5,
      bandContrast: 0.8,
      warp: 0.045,
      streak: 0.5,
      bands: [
        [0, '#1f3a86'], [0.26, '#2d5bbd'], [0.44, '#4182dd'], [0.62, '#335fb4'],
        [0.82, '#254a9c'], [1, '#1c3374']
      ],
      spot: { u: 0.34, v: 0.66, ru: 0.075, rv: 0.03, color: '#152a5e' }
    },
    facts: {
      diameter: '49,244 km',
      distance: '30.1 AU',
      period: '164.8 years',
      day: '16 h 6 min',
      moons: '16',
      fact: 'Winds there reach about 2,100 km/h, the fastest measured anywhere in the solar system.'
    }
  }
];

export const MOON = {
  id: 'moon',
  name: 'Moon',
  type: 'Moon of Earth',
  parent: 'earth',
  radius: 0.2,
  orbitRadius: 2.2,
  inclination: 5.14,
  node: 125,
  phase: 1.9,
  periodDays: 27.322,
  rotationDays: 27.322,
  tilt: 6.68,
  viewScale: 5.2,
  roughness: 0.95,
  surface: {
    kind: 'rock',
    seed: 99,
    ramp: [[0, '#33333a'], [0.38, '#6b6b71'], [0.66, '#96969b'], [0.86, '#b4b4b8'], [1, '#cfcfd2']],
    glow: '#a8a8ae',
    relief: 0.5,
    maria: 0.55,
    craters: 260,
    contrast: 1.15
  },
  facts: {
    diameter: '3,475 km',
    distance: '1.00 AU (with Earth)',
    period: '27.3 days',
    day: '27.3 days (tidally locked)',
    moons: '0',
    fact: 'The same face always points at Earth, and its gravity drives the ocean tides.'
  }
};

/** Nav order for the quick-nav buttons and the 1-9 shortcuts. */
export const NAV_BODIES = [SUN, ...PLANETS];

export const BODY_BY_ID = new Map([...NAV_BODIES, MOON].map((body) => [body.id, body]));

/** Derived motion constants, resolved once from the table above. */
for (const body of [...NAV_BODIES, MOON]) {
  body.orbitRate = body.periodDays ? orbitRate(body.periodDays) : 0;
  body.spinRate = body.rotationDays ? spinRate(body.rotationDays) : body.spinRate ?? 0;
  body.spinPhase = body.spinPhase ?? 0;
  body.inclinationRad = body.inclination * DEG;
  body.nodeRad = body.node * DEG;
  body.tiltRad = body.tilt * DEG;
  body.viewDistance = body.radius * (body.viewScale ?? 4.6) + 2.2;
}
