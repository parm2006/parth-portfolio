import { AstroSoundLab } from './sound-engine.js';
import { runtime, exposeForWebdriver } from './runtime.js';

/**
 * Web Audio spacey BGM + harmonic-locked SFX engine (always enabled while browser tab is active & focused).
 */
export function initAudio() {
  const lab = new AstroSoundLab();
  const enabled = true;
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

  const api = {
    isEnabled: () => enabled,
    isHumPlaying: () => Boolean(lab.activeHumId),
    getFilterCutoff: () => currentFilterHz,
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

  const onFirstGesture = () => {
    ensureHumStarted(true);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('touchstart', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  window.addEventListener('click', onFirstGesture, { passive: true });

  const onTabActive = () => {
    if (!document.hidden && document.hasFocus()) {
      ensureHumStarted(false);
    } else {
      safeCall(() => lab.ctx?.suspend());
    }
  };
  window.addEventListener('focus', onTabActive);
  window.addEventListener('blur', onTabActive);
  document.addEventListener('visibilitychange', onTabActive);
  window.addEventListener('pagehide', () => safeCall(() => lab.ctx?.suspend()), { passive: true });

  document.addEventListener('pointerover', (e) => {
    if (!enabled || e.pointerType === 'touch') return;
    const target =
      e.target instanceof Element
        ? e.target.closest('.btn-liquid, .wheel-pill, .project-row, .nav-links a, .nav-drawer-links a, .nav-resume-btn')
        : null;
    if (!target) {
      lastHoverEl = null;
      return;
    }
    if (target === lastHoverEl) return;
    lastHoverEl = target;
    api.playHover();
  });

  ensureHumStarted(false);
  return api;
}
