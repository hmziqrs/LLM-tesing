/**
 * HUD: quick-nav, time controls, toggles, info panel, help overlay, hover
 * label and the loading state. The HUD owns its own DOM state; the app only
 * hears about user intent through the handler callbacks.
 */

const FIELDS = ['diameter', 'distance', 'period', 'day', 'moons', 'fact'];
const LABEL_OFFSET = 14;
const LABEL_MARGIN = 8;

export function createHud({ onFocus, onReset, onTogglePlay, onSpeedChange, onToggleOrbits }) {
  const navButtons = [...document.querySelectorAll('.nav-btn')];
  const playToggle = document.getElementById('play-toggle');
  const speed = document.getElementById('speed');
  const speedReadout = document.getElementById('speed-readout');
  const orbitsToggle = document.getElementById('orbits-toggle');
  const info = document.getElementById('info');
  const infoType = document.getElementById('info-type');
  const infoName = document.getElementById('info-name');
  const infoBack = document.getElementById('info-back');
  const help = document.getElementById('help');
  const helpClose = document.getElementById('help-close');
  const hoverLabel = document.getElementById('hover-label');
  const loading = document.getElementById('loading');
  const loadingBar = document.getElementById('loading-bar');

  const fieldNodes = new Map();
  for (const field of FIELDS) {
    const node = info.querySelector(`[data-field="${field}"]`);
    if (node) fieldNodes.set(field, node);
  }

  let helpOpen = false;
  let helpReturnFocus = null;
  let labelWidth = 0;
  let labelHeight = 0;

  for (const button of navButtons) {
    button.addEventListener('click', () => onFocus(button.dataset.body));
  }

  playToggle.addEventListener('click', () => onTogglePlay());

  speed.addEventListener('input', () => {
    const value = Number(speed.value);
    speedReadout.textContent = `${value.toFixed(1)}\u00d7`;
    onSpeedChange(value);
  });

  orbitsToggle.addEventListener('click', () => {
    const visible = orbitsToggle.getAttribute('aria-pressed') !== 'true';
    orbitsToggle.setAttribute('aria-pressed', String(visible));
    onToggleOrbits(visible);
  });

  infoBack.addEventListener('click', () => onReset());
  helpClose.addEventListener('click', () => setHelpVisible(false));

  function setHelpVisible(visible) {
    if (helpOpen === visible) return;
    helpOpen = visible;
    help.classList.toggle('is-open', visible);
    if (visible) {
      helpReturnFocus = document.activeElement;
      helpClose.focus();
    } else if (helpReturnFocus instanceof HTMLElement) {
      helpReturnFocus.focus();
      helpReturnFocus = null;
    }
  }

  return {
    setSelection(id) {
      for (const button of navButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.body === id));
      }
    },

    setPlaying(playing) {
      playToggle.setAttribute('aria-pressed', String(playing));
      playToggle.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
    },

    setHover(name) {
      if (name) {
        hoverLabel.textContent = name;
        hoverLabel.classList.add('is-visible');
        labelWidth = hoverLabel.offsetWidth;
        labelHeight = hoverLabel.offsetHeight;
      } else {
        hoverLabel.classList.remove('is-visible');
      }
    },

    moveHoverLabel(clientX, clientY) {
      const x = Math.min(clientX + LABEL_OFFSET, window.innerWidth - labelWidth - LABEL_MARGIN);
      const y = Math.min(clientY + LABEL_OFFSET, window.innerHeight - labelHeight - LABEL_MARGIN);
      hoverLabel.style.transform = `translate3d(${Math.max(LABEL_MARGIN, x)}px, ${Math.max(LABEL_MARGIN, y)}px, 0)`;
    },

    showInfo(def) {
      infoType.textContent = def.type;
      infoName.textContent = def.name;
      for (const [field, node] of fieldNodes) node.textContent = def.facts[field] ?? '';
      info.classList.add('is-open');
      info.setAttribute('aria-hidden', 'false');
      document.body.classList.add('info-open');
    },

    hideInfo() {
      info.classList.remove('is-open');
      info.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('info-open');
    },

    setHelpVisible,
    isHelpVisible: () => helpOpen,

    setLoadingProgress(fraction) {
      loadingBar.style.width = `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`;
    },

    hideLoading() {
      loading.classList.add('is-done');
      window.setTimeout(() => loading.remove(), 700);
    }
  };
}
