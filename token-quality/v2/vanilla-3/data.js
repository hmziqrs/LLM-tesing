export const DEG = Math.PI / 180;

export const SUN = {
  name: 'Sun',
  radius: 9.0,
  spin: 60,
  seed: 101,
};

export const MOON = {
  name: 'Moon',
  radius: 0.448, // 0.28 × Earth radius (fixed ratio)
  orbitRadius: 3.2, // 2.0 × Earth radius
  inclination: 0,
  initialAngle: 90,
  period: 10,
  seed: 110,
};

export const PLANETS = [
  { name: 'Mercury', radius: 0.8, orbitRadius: 18, inclination: 5.5, initialAngle: 20, period: 9, spin: 40, seed: 102, tilt: 0, retrograde: false },
  { name: 'Venus', radius: 1.5, orbitRadius: 24, inclination: 3.0, initialAngle: 65, period: 14, spin: 55, seed: 103, tilt: 177.4, retrograde: true },
  { name: 'Earth', radius: 1.6, orbitRadius: 31, inclination: 1.5, initialAngle: 110, period: 18, spin: 12, seed: 104, tilt: 23.4, retrograde: false },
  { name: 'Mars', radius: 1.1, orbitRadius: 38, inclination: 2.5, initialAngle: 155, period: 24, spin: 12.5, seed: 105, tilt: 25.2, retrograde: false },
  { name: 'Jupiter', radius: 4.2, orbitRadius: 55, inclination: 2.0, initialAngle: 205, period: 42, spin: 6, seed: 106, tilt: 3.1, retrograde: false },
  { name: 'Saturn', radius: 3.6, orbitRadius: 72, inclination: 2.5, initialAngle: 255, period: 60, spin: 7, seed: 107, tilt: 26.7, retrograde: false },
  { name: 'Uranus', radius: 2.4, orbitRadius: 90, inclination: 1.5, initialAngle: 300, period: 84, spin: 8, seed: 108, tilt: 97.8, retrograde: true },
  { name: 'Neptune', radius: 2.3, orbitRadius: 108, inclination: 2.0, initialAngle: 340, period: 105, spin: 8, seed: 109, tilt: 28.3, retrograde: false },
];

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

export const INFO_ROWS = [
  ['TYPE', 'type'],
  ['DIAMETER', 'diameter'],
  ['DISTANCE FROM SUN', 'distance'],
  ['ORBITAL PERIOD', 'period'],
  ['DAY LENGTH', 'day'],
  ['MOONS', 'moons'],
];
