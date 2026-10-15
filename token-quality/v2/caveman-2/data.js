// Body constants and the fixed info-panel table.
// Angles are degrees, distances are scene units, periods/spins are seconds at 1x.

const EARTH_RADIUS = 1.6;

export const SUN = {
  name: 'Sun',
  kind: 'sun',
  radius: 9.0,
  orbit: null,
  inclination: 0,
  initialAngle: 0,
  period: null,
  spin: 60,
  spinDir: 1,
  tilt: 0,
  seed: 101,
};

export const PLANETS = [
  { name: 'Mercury', kind: 'mercury', radius: 0.8, orbit: 18, inclination: 5.5, initialAngle: 20, period: 9, spin: 40, spinDir: 1, tilt: 0, seed: 102 },
  { name: 'Venus', kind: 'venus', radius: 1.5, orbit: 24, inclination: 3.0, initialAngle: 65, period: 14, spin: 55, spinDir: -1, tilt: 177.4, seed: 103 },
  { name: 'Earth', kind: 'earth', radius: EARTH_RADIUS, orbit: 31, inclination: 1.5, initialAngle: 110, period: 18, spin: 12, spinDir: 1, tilt: 23.4, seed: 104 },
  { name: 'Mars', kind: 'mars', radius: 1.1, orbit: 38, inclination: 2.5, initialAngle: 155, period: 24, spin: 12.5, spinDir: 1, tilt: 25.2, seed: 105 },
  { name: 'Jupiter', kind: 'jupiter', radius: 4.2, orbit: 55, inclination: 2.0, initialAngle: 205, period: 42, spin: 6, spinDir: 1, tilt: 3.1, seed: 106 },
  { name: 'Saturn', kind: 'saturn', radius: 3.6, orbit: 72, inclination: 2.5, initialAngle: 255, period: 60, spin: 7, spinDir: 1, tilt: 26.7, seed: 107, rings: { innerFactor: 1.35, outerFactor: 2.30 } },
  { name: 'Uranus', kind: 'uranus', radius: 2.4, orbit: 90, inclination: 1.5, initialAngle: 300, period: 84, spin: 8, spinDir: -1, tilt: 97.8, seed: 108 },
  { name: 'Neptune', kind: 'neptune', radius: 2.3, orbit: 108, inclination: 2.0, initialAngle: 340, period: 105, spin: 8, spinDir: 1, tilt: 28.3, seed: 109 },
];

// Fixed ratios: Moon radius = 0.28 x Earth radius, Moon orbit radius = 2.0 x Earth radius.
export const MOON = {
  name: 'Moon',
  kind: 'moon',
  radius: 0.28 * EARTH_RADIUS,
  orbit: 2.0 * EARTH_RADIUS,
  inclination: 0,
  initialAngle: 90,
  period: 10,
  spin: 10,
  spinDir: 1,
  tilt: 0,
  seed: 110,
  selectable: false,
};

export const INFO = {
  Sun: {
    type: 'Star',
    diameter: '1,392,700 km',
    distance: '—',
    period: '—',
    day: '25.4 days',
    moons: '—',
    fact: "Contains 99.86% of the Solar System's mass.",
  },
  Mercury: {
    type: 'Terrestrial',
    diameter: '4,879 km',
    distance: '0.39 AU',
    period: '88 days',
    day: '58.6 days',
    moons: '0',
    fact: 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.',
  },
  Venus: {
    type: 'Terrestrial',
    diameter: '12,104 km',
    distance: '0.72 AU',
    period: '224.7 days',
    day: '243 days (retrograde)',
    moons: '0',
    fact: 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.',
  },
  Earth: {
    type: 'Terrestrial',
    diameter: '12,756 km',
    distance: '1.00 AU',
    period: '365.25 days',
    day: '23.9 hours',
    moons: '1',
    fact: 'The only world known to host life.',
  },
  Mars: {
    type: 'Terrestrial',
    diameter: '6,792 km',
    distance: '1.52 AU',
    period: '687 days',
    day: '24.6 hours',
    moons: '2',
    fact: 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.',
  },
  Jupiter: {
    type: 'Gas giant',
    diameter: '142,984 km',
    distance: '5.20 AU',
    period: '11.86 years',
    day: '9.9 hours',
    moons: '95',
    fact: 'The Great Red Spot is a storm wider than Earth.',
  },
  Saturn: {
    type: 'Gas giant',
    diameter: '120,536 km',
    distance: '9.58 AU',
    period: '29.4 years',
    day: '10.7 hours',
    moons: '274',
    fact: 'Its rings span about 280,000 km but average only tens of metres thick.',
  },
  Uranus: {
    type: 'Ice giant',
    diameter: '51,118 km',
    distance: '19.2 AU',
    period: '84 years',
    day: '17.2 hours (retrograde)',
    moons: '28',
    fact: 'It rotates on its side, probably after an ancient collision.',
  },
  Neptune: {
    type: 'Ice giant',
    diameter: '49,528 km',
    distance: '30.05 AU',
    period: '164.8 years',
    day: '16.1 hours',
    moons: '16',
    fact: 'The windiest planet — gusts reach about 2,000 km/h.',
  },
};
