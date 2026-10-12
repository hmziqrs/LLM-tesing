// HUD wiring: quick navigation, time controls, toggles, info panel, help
// overlay, hover label, keyboard shortcuts and the loading state.

export const createHud = ({ bodies, time, handlers }) => {
  const el = {
    loading: document.getElementById('loading'),
    nav: document.getElementById('quicknav'),
    panel: document.getElementById('panel'),
    panelType: document.getElementById('panel-type'),
    panelName: document.getElementById('panel-name'),
    factDiameter: document.getElementById('fact-diameter'),
    factDistance: document.getElementById('fact-distance'),
    factPeriod: document.getElementById('fact-period'),
    factDay: document.getElementById('fact-day'),
    factMoons: document.getElementById('fact-moons'),
    panelNote: document.getElementById('panel-note'),
    play: document.getElementById('play-toggle'),
    playLabel: document.getElementById('play-label'),
    speed: document.getElementById('speed'),
    speedOut: document.getElementById('speed-out'),
    orbitToggle: document.getElementById('orbit-toggle'),
    orbitState: document.getElementById('orbit-state'),
    help: document.getElementById('help'),
    hover: document.getElementById('hover-label'),
  };

  const navButtons = new Map();
  let panelOpen = false;
  let helpOpen = false;
  let orbitVisible = true;

  bodies.forEach((body) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = body.name;
    button.setAttribute('aria-label', `Focus ${body.name}`);
    button.addEventListener('click', () => handlers.focus(body.key));
    el.nav.append(button);
    navButtons.set(body.key, button);
  });

  el.speed.min = String(time.min);
  el.speed.max = String(time.max);
  el.speed.step = String(time.step);
  el.speed.value = String(time.initial);
  el.speed.addEventListener('input', () => handlers.speed(Number(el.speed.value)));

  el.play.addEventListener('click', () => handlers.togglePlay());
  el.orbitToggle.addEventListener('click', () => setOrbits(!orbitVisible));
  document.getElementById('panel-close').addEventListener('click', () => handlers.reset());
  document.getElementById('panel-back').addEventListener('click', () => handlers.reset());
  document.getElementById('help-close').addEventListener('click', () => setHelp(false));

  const updateSheetHeight = () => {
    const height = panelOpen ? el.panel.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty('--sheet-h', `${Math.round(height)}px`);
  };

  const setPlaying = (playing) => {
    el.play.dataset.playing = String(playing);
    el.play.setAttribute('aria-pressed', String(playing));
    el.play.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
    el.playLabel.textContent = playing ? 'Pause' : 'Play';
  };

  const setSpeed = (value) => {
    if (Number(el.speed.value) !== value) el.speed.value = String(value);
    el.speedOut.textContent = `${value.toFixed(1)}\u00d7`;
  };

  const setOrbits = (visible) => {
    orbitVisible = visible;
    el.orbitToggle.setAttribute('aria-pressed', String(visible));
    el.orbitState.textContent = visible ? 'on' : 'off';
    handlers.orbits(visible);
  };

  const setActive = (key) => {
    navButtons.forEach((button, bodyKey) => {
      const active = bodyKey === key;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  };

  // Content is written after the panel becomes visible so the polite live
  // region announces the change.
  const openPanel = (data) => {
    el.panel.classList.add('is-open');
    el.panel.inert = false;
    el.panel.removeAttribute('aria-hidden');
    panelOpen = true;
    el.panelType.textContent = data.type;
    el.panelName.textContent = data.name;
    el.factDiameter.textContent = data.facts.diameter;
    el.factDistance.textContent = data.facts.distance;
    el.factPeriod.textContent = data.facts.period;
    el.factDay.textContent = data.facts.day;
    el.factMoons.textContent = String(data.facts.moons);
    el.panelNote.textContent = data.facts.note;
    el.panel.scrollTop = 0;
    updateSheetHeight();
  };

  const closePanel = () => {
    if (!panelOpen) return;
    panelOpen = false;
    el.panel.classList.remove('is-open');
    el.panel.inert = true;
    el.panel.setAttribute('aria-hidden', 'true');
    updateSheetHeight();
  };

  const setHoverLabel = (name, x = 0, y = 0) => {
    if (!name) {
      el.hover.classList.remove('is-visible');
      return;
    }
    el.hover.textContent = name;
    el.hover.classList.add('is-visible');
    const flip = x > window.innerWidth - 160;
    el.hover.style.transform = `translate3d(${flip ? x - 14 : x + 14}px, ${y + 16}px, 0) translate(${flip ? '-100%' : '0'}, 0)`;
  };

  const setHelp = (open) => {
    helpOpen = open;
    el.help.hidden = !open;
    if (open) document.getElementById('help-close').focus();
  };

  const hideLoading = () => {
    el.loading.classList.add('is-hidden');
    el.loading.addEventListener('transitionend', () => el.loading.remove(), { once: true });
    window.setTimeout(() => el.loading.remove(), 1200);
  };

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

    if (event.key === 'Escape') {
      if (helpOpen) setHelp(false);
      else if (panelOpen) handlers.reset();
      return;
    }
    if (typing) return;

    if (event.key === ' ') {
      if (target instanceof HTMLButtonElement) return;
      event.preventDefault();
      handlers.togglePlay();
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'h') {
      setHelp(!helpOpen);
      return;
    }
    if (key === 'r') {
      handlers.reset();
      return;
    }
    if (event.key >= '1' && event.key <= '9') {
      const body = bodies[Number(event.key) - 1];
      if (body) handlers.focus(body.key);
    }
  });

  return {
    setPlaying,
    setSpeed,
    setOrbits,
    setActive,
    openPanel,
    closePanel,
    setHoverLabel,
    hideLoading,
    handleResize: updateSheetHeight,
  };
};
