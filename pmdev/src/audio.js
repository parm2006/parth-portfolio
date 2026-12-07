import { AstroSoundLab } from './sound-engine.js';
import { runtime, exposeForWebdriver } from './runtime.js';

/**
 * Web Audio spacey BGM + harmonic-locked SFX engine (ON by default while tab active; auto-unlocks on first gesture).
 */
export function initAudio() {
  const lab = new AstroSoundLab();
  let enabled = true;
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

  const ensureHumStarted = (fromGesture = false) => {
    if (!enabled || document.hidden || (!fromGesture && !document.hasFocus())) return;
    if (!lab.activeHumId) {
      safeCall(() => {
        lab.setSectionFilter(currentFilterHz);
        lab.playHum('nebula-air-fusion');
      });
    }
    safeCall(() => lab.resumeIfSuspended());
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
      ensureHumStarted(true);
      safeCall(() => lab.playTick());
    },
    playPlanet() {
      if (!enabled) return;
      ensureHumStarted(true);
      safeCall(() => lab.playPlanet());
    },
    playTerminal() {
      if (!enabled) return;
      ensureHumStarted(true);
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
      ensureHumStarted(true);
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
    setSpatialOrbit(panBias, doppler) {
      if (!enabled) return;
      safeCall(() => lab.setSpatialOrbit(panBias, doppler));
    },
  };

  runtime.sfx = api;
  exposeForWebdriver('__sfx', api);

  const onFirstGesture = (e) => {
    if (e.target instanceof Element && e.target.closest('[data-sound-toggle]')) return;
    ensureHumStarted(true);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('touchstart', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  window.addEventListener('click', onFirstGesture, { passive: true });

  const onTabActive = () => {
    if (enabled && !document.hidden && document.hasFocus()) {
      ensureHumStarted(false);
    }
  };
  window.addEventListener('focus', onTabActive);
  document.addEventListener('visibilitychange', onTabActive);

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
  ensureHumStarted(false);
  return api;
}
