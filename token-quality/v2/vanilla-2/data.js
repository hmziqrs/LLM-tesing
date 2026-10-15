export const DEG = Math.PI / 180;

// radius: scene units. orbitRadius: scene units. inclination/initialAngle: degrees.
// period/spinPeriod: seconds of simTime per full revolution at 1x. seed: texture seed.
export const BODIES = [
  {
    key: 'sun', name: 'Sun', radius: 9.0, orbitRadius: 0, inclination: 0, initialAngle: 0,
    period: 0, spinPeriod: 60, seed: 101, tilt: 0, emissive: '#ffb84d',
  },
  {
    key: 'mercury', name: 'Mercury', radius: 0.8, orbitRadius: 18, inclination: 5.5, initialAngle: 20,
    period: 9, spinPeriod: 40, seed: 102, tilt: 0,
  },
  {
    key: 'venus', name: 'Venus', radius: 1.5, orbitRadius: 24, inclination: 3.0, initialAngle: 65,
    period: 14, spinPeriod: 55, retrograde: true, seed: 103, tilt: 177.4,
  },
  {
    key: 'earth', name: 'Earth', radius: 1.6, orbitRadius: 31, inclination: 1.5, initialAngle: 110,
    period: 18, spinPeriod: 12, seed: 104, tilt: 23.4,
  },
  {
    key: 'mars', name: 'Mars', radius: 1.1, orbitRadius: 38, inclination: 2.5, initialAngle: 155,
    period: 24, spinPeriod: 12.5, seed: 105, tilt: 25.2,
  },
  {
    key: 'jupiter', name: 'Jupiter', radius: 4.2, orbitRadius: 55, inclination: 2.0, initialAngle: 205,
    period: 42, spinPeriod: 6, seed: 106, tilt: 3.1,
  },
  {
    key: 'saturn', name: 'Saturn', radius: 3.6, orbitRadius: 72, inclination: 2.5, initialAngle: 255,
    period: 60, spinPeriod: 7, seed: 107, tilt: 26.7, rings: true,
  },
  {
    key: 'uranus', name: 'Uranus', radius: 2.4, orbitRadius: 90, inclination: 1.5, initialAngle: 300,
    period: 84, spinPeriod: 8, retrograde: true, seed: 108, tilt: 97.8,
  },
  {
    key: 'neptune', name: 'Neptune', radius: 2.3, orbitRadius: 108, inclination: 2.0, initialAngle: 340,
    period: 105, spinPeriod: 8, seed: 109, tilt: 28.3,
  },
];

export const MOON = {
  key: 'moon', name: 'Moon', radius: 0.45, orbitRadius: 3.2, inclination: 0, initialAngle: 90,
  period: 10, seed: 110, tilt: 0,
};

export const RING_INNER = 1.35;
export const RING_OUTER = 2.30;

export const FIELD_LABELS = [
  'TYPE',
  'DIAMETER',
  'DISTANCE FROM SUN',
  'ORBITAL PERIOD',
  'DAY LENGTH',
  'MOONS',
];

export const INFO = {
  sun: {
    name: 'Sun',
    values: ['Star', '1,392,700 km', '—', '—', '25.4 days', '—'],
    fact: "Contains 99.86% of the Solar System's mass.",
  },
  mercury: {
    name: 'Mercury',
    values: ['Terrestrial', '4,879 km', '0.39 AU', '88 days', '58.6 days', '0'],
    fact: 'A day on Mercury (176 Earth days, sunrise to sunrise) is longer than its year.',
  },
  venus: {
    name: 'Venus',
    values: ['Terrestrial', '12,104 km', '0.72 AU', '224.7 days', '243 days (retrograde)', '0'],
    fact: 'The runaway greenhouse effect makes it the hottest planet, at 465 °C.',
  },
  earth: {
    name: 'Earth',
    values: ['Terrestrial', '12,756 km', '1.00 AU', '365.25 days', '23.9 hours', '1'],
    fact: 'The only world known to host life.',
  },
  mars: {
    name: 'Mars',
    values: ['Terrestrial', '6,792 km', '1.52 AU', '687 days', '24.6 hours', '2'],
    fact: 'Olympus Mons is the tallest volcano in the Solar System, about 22 km high.',
  },
  jupiter: {
    name: 'Jupiter',
    values: ['Gas giant', '142,984 km', '5.20 AU', '11.86 years', '9.9 hours', '95'],
    fact: 'The Great Red Spot is a storm wider than Earth.',
  },
  saturn: {
    name: 'Saturn',
    values: ['Gas giant', '120,536 km', '9.58 AU', '29.4 years', '10.7 hours', '274'],
    fact: 'Its rings span about 280,000 km but average only tens of metres thick.',
  },
  uranus: {
    name: 'Uranus',
    values: ['Ice giant', '51,118 km', '19.2 AU', '84 years', '17.2 hours (retrograde)', '28'],
    fact: 'It rotates on its side, probably after an ancient collision.',
  },
  neptune: {
    name: 'Neptune',
    values: ['Ice giant', '49,528 km', '30.05 AU', '164.8 years', '16.1 hours', '16'],
    fact: 'The windiest planet — gusts reach about 2,000 km/h.',
  },
};
