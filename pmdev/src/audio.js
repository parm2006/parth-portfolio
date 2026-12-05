import { AstroSoundLab } from './sound-engine.js';
import { runtime, exposeForWebdriver } from './runtime.js';

/**
 * Opt-in Web Audio spacey BGM + harmonic-locked SFX engine (starts OFF until user clicks toggle).
 */
export function initAudio() {
  const lab = new AstroSoundLab();
  let enabled = false;
  let currentFilterHz = 1100;
  let lastHoverTime = 0;
  let lastHoverEl = null;

  const safeCall = (fn) => {
    try {
      fn();
    } catch {
      // Ignore AudioContext blocks in restricted or headless contexts
    }
  };

  const syncButtons = () => {
    const btns = [...document.querySelectorAll('[data-sound-toggle]')];
    btns.forEach((btn) => {
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.classList.toggle('is-on', enabled);
      const labelEl = btn.querySelector('.sound-toggle-label');
      if (labelEl) {
        labelEl.textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
      }
    });
  };

  const api = {
    isEnabled: () => enabled,
    isHumPlaying: () => Boolean(lab.activeHumId),
    getFilterCutoff: () => currentFilterHz,
    toggle() {
      enabled = !enabled;
      if (enabled) {
        safeCall(() => {
          lab.setSectionFilter(currentFilterHz);
          lab.playHum('nebula-air-fusion');
          lab.playTick();
        });
      } else {
        safeCall(() => lab.stopHum());
      }
      syncButtons();
      return enabled;
    },
    playTick() {
      if (!enabled) return;
      safeCall(() => lab.playTick());
    },
    playPlanet() {
      if (!enabled) return;
      safeCall(() => lab.playPlanet());
    },
    playTerminal() {
      if (!enabled) return;
      safeCall(() => lab.playTerminal());
    },
    playHover() {
      if (!enabled) return;
      const now = performance.now();
      if (now - lastHoverTime < 85) return;
      lastHoverTime = now;
      safeCall(() => lab.playHover());
    },
    playTransition() {
      if (!enabled) return;
      safeCall(() => lab.playTransition());
    },
    setSectionFilter(hz) {
      const next = Number(hz);
      if (!Number.isFinite(next) || next === currentFilterHz) return;
      currentFilterHz = next;
      if (enabled) {
        safeCall(() => lab.setSectionFilter(next));
      }
    },
  };

  runtime.sfx = api;
  exposeForWebdriver('__sfx', api);

  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-sound-toggle]') : null;
    if (btn) {
      api.toggle();
    }
  });

  document.addEventListener('pointerover', (e) => {
    if (!enabled || e.pointerType === 'touch') return;
    const target =
      e.target instanceof Element
        ? e.target.closest('.btn-liquid, .wheel-pill, .project-row, .nav-links a, .nav-drawer-links a')
        : null;
    if (!target) {
      lastHoverEl = null;
      return;
    }
    if (target === lastHoverEl) return;
    lastHoverEl = target;
    api.playHover();
  });

  syncButtons();
  return api;
}
