import { BODIES, NAV_ORDER } from './data.js';

const MOBILE_SHEET_MAX_WIDTH = 700;

const trimZero = (value) => value.toFixed(1).replace(/\.0$/, '');

const formatKm = (value) => `${value.toLocaleString('en-US')} km`;

const formatAu = (value) => (value === null || value === undefined ? '—' : `${value.toFixed(2)} AU`);

const formatPeriod = (days) => {
  if (!days) return '—';
  if (days >= 700) return `${trimZero(days / 365.25)} years`;
  if (days >= 100) return `${Math.round(days)} days`;
  return `${trimZero(days)} days`;
};

const formatDay = (hours) => (hours >= 48 ? `${trimZero(hours / 24)} days` : `${trimZero(hours)} hours`);

const formatMoons = (count) => `${count} ${count === 1 ? 'moon' : 'moons'}`;

export const initHud = (callbacks) => {
  const quicknav = document.getElementById('quicknav');
  const playButton = document.getElementById('play');
  const playLabel = document.getElementById('play-label');
  const speedInput = document.getElementById('speed');
  const speedValue = document.getElementById('speed-value');
  const orbitsButton = document.getElementById('orbits');
  const tooltip = document.getElementById('tooltip');
  const info = document.getElementById('info');
  const infoDot = document.getElementById('info-dot');
  const infoName = document.getElementById('info-name');
  const infoType = document.getElementById('info-type');
  const factDiameter = document.getElementById('fact-diameter');
  const factDistance = document.getElementById('fact-distance');
  const factPeriod = document.getElementById('fact-period');
  const factDay = document.getElementById('fact-day');
  const factMoons = document.getElementById('fact-moons');
  const factText = document.getElementById('fact-text');
  const backButton = document.getElementById('back');
  const help = document.getElementById('help');
  const helpClose = document.getElementById('help-close');
  const loading = document.getElementById('loading');

  const navButtons = new Map();
  for (const id of NAV_ORDER) {
    const def = BODIES.find((entry) => entry.id === id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav-button';
    button.dataset.id = id;
    button.setAttribute('aria-label', `Focus ${def.name}`);
    button.setAttribute('aria-current', 'false');
    const dot = document.createElement('span');
    dot.className = 'nav-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.setProperty('--dot', def.accent);
    button.append(dot, def.name);
    button.addEventListener('click', () => callbacks.onFocusBody(id));
    quicknav.append(button);
    navButtons.set(id, button);
  }

  let helpOpen = false;

  const syncSheetHeight = () => {
    if (!info.classList.contains('open') || window.innerWidth > MOBILE_SHEET_MAX_WIDTH) {
      document.documentElement.style.removeProperty('--sheet-h');
      return;
    }
    document.documentElement.style.setProperty('--sheet-h', `${info.offsetHeight}px`);
  };

  const setHelpOpen = (open) => {
    helpOpen = open;
    help.classList.toggle('open', open);
    help.setAttribute('aria-hidden', String(!open));
    if (open) requestAnimationFrame(() => { if (helpOpen) helpClose.focus(); });
    else if (document.activeElement === helpClose) helpClose.blur();
  };

  const setSelection = (id) => {
    for (const [buttonId, button] of navButtons) {
      const active = buttonId === id;
      button.classList.toggle('active', active);
      button.setAttribute('aria-current', String(active));
    }
  };

  const showBody = (def) => {
    infoName.textContent = def.name;
    infoType.textContent = def.type;
    infoDot.style.setProperty('--dot', def.accent);
    factDiameter.textContent = formatKm(def.diameterKm);
    factDistance.textContent = formatAu(def.distanceAu);
    factPeriod.textContent = formatPeriod(def.periodDays);
    factDay.textContent = def.retrograde ? `${formatDay(def.dayHours)} (retrograde)` : formatDay(def.dayHours);
    factMoons.textContent = formatMoons(def.moons);
    factText.textContent = def.fact;
    info.classList.add('open');
    info.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sheet-open');
    syncSheetHeight();
  };

  const hideBody = () => {
    info.classList.remove('open');
    info.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('sheet-open');
  };

  const setHover = (entry, x, y) => {
    if (!entry) {
      tooltip.classList.remove('show');
      return;
    }
    if (tooltip.textContent !== entry.def.name) tooltip.textContent = entry.def.name;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const left = x + 18 + width > window.innerWidth - 10 ? x - width - 14 : x + 18;
    const top = y + 16 + height > window.innerHeight - 10 ? y - height - 12 : y + 16;
    tooltip.style.transform = `translate(${left}px, ${top}px)`;
    tooltip.classList.add('show');
  };

  playButton.addEventListener('click', () => callbacks.onTogglePlay());
  speedInput.addEventListener('input', () => callbacks.onSpeed(Number.parseFloat(speedInput.value)));
  orbitsButton.addEventListener('click', () => callbacks.onToggleOrbits());
  backButton.addEventListener('click', () => callbacks.onReset());
  helpClose.addEventListener('click', () => setHelpOpen(false));

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (helpOpen) setHelpOpen(false);
      else callbacks.onEscape();
      return;
    }
    const isFormControl = event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement;
    if (event.key === ' ') {
      if (isFormControl) return;
      event.preventDefault();
      callbacks.onTogglePlay();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      callbacks.onReset();
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      setHelpOpen(!helpOpen);
      return;
    }
    if (event.key >= '1' && event.key <= '9') {
      callbacks.onFocusBody(NAV_ORDER[Number(event.key) - 1]);
    }
  });

  return {
    setSelection,
    showBody,
    hideBody,
    setHover,
    setPlaying: (playing) => {
      playLabel.textContent = playing ? 'Pause' : 'Play';
      playButton.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
    },
    setSpeed: (speed) => {
      speedValue.textContent = `${speed.toFixed(1)}×`;
    },
    setOrbits: (visible) => {
      orbitsButton.setAttribute('aria-pressed', String(visible));
    },
    relayout: syncSheetHeight,
    finishLoading: () => {
      loading.classList.add('hidden');
      loading.addEventListener('transitionend', () => loading.remove(), { once: true });
    },
  };
};
