import { AstroSoundLab } from './sound-engine.js';
import { runtime, exposeForWebdriver } from './runtime.js';

const STORAGE_KEY = 'pmdev_sound_enabled';

/**
 * Web Audio spacey BGM + harmonic-locked SFX engine (defaults muted; synced across pages via localStorage).
 */
export function initAudio() {
  const lab = new AstroSoundLab();
  let enabled = false;
  try {
    const saved = window.localStorage?.getItem(STORAGE_KEY);
    if (saved === '1' || saved === 'true') enabled = true;
  } catch {
    // Default to muted when storage is unavailable
  }
  lab.setUserMuted(!enabled);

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

  const syncToggleButtons = () => {
    document.querySelectorAll('[data-sound-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.classList.toggle('is-muted', !enabled);
      btn.setAttribute(
        'aria-label',
        enabled ? 'Sound is on. Click to mute.' : 'Sound is muted. Click to unmute.',
      );
      btn.setAttribute('title', enabled ? 'Sound: On' : 'Sound: Muted');
    });
  };

  const ensureHumStarted = (fromGesture = false) => {
    if (!enabled || document.hidden || (!fromGesture && !document.hasFocus())) return;
    if (!lab.activeHumId) {
      safeCall(() => {
        lab.setSectionFilter(currentFilterHz);
        lab.playHum('nebula-air-fusion');
      });
    }
    if (fromGesture) {
      safeCall(() => lab.resumeIfSuspended());
    }
  };

  const api = {
    isEnabled: () => enabled,
    setEnabled(next, fromUser = false) {
      const nextBool = Boolean(next);
      enabled = nextBool;
      try {
        window.localStorage?.setItem(STORAGE_KEY, enabled ? '1' : '0');
      } catch {
        // Ignore storage write errors
      }
      safeCall(() => lab.setUserMuted(!enabled));
      syncToggleButtons();
      if (enabled) {
        ensureHumStarted(fromUser);
        if (fromUser) {
          safeCall(() => lab.playTick());
        }
      }
      return enabled;
    },
    toggle(fromUser = true) {
      return api.setEnabled(!enabled, fromUser);
    },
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
      if (!enabled || document.hidden || !document.hasFocus()) return;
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
    if (e?.target instanceof Element && e.target.closest('[data-sound-toggle]')) return;
    ensureHumStarted(true);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('touchstart', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });
  window.addEventListener('click', onFirstGesture, { passive: true });

  const onTabFocus = () => {
    if (enabled && !document.hidden && document.hasFocus()) {
      ensureHumStarted(false);
    }
  };
  window.addEventListener('focus', onTabFocus);
  document.addEventListener('visibilitychange', onTabFocus);

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      api.setEnabled(e.newValue !== '0' && e.newValue !== 'false', false);
    }
  });

  document.addEventListener('click', (e) => {
    const toggleBtn = e.target instanceof Element ? e.target.closest('[data-sound-toggle]') : null;
    if (!toggleBtn) return;
    e.preventDefault();
    api.toggle(true);
  });

  document.addEventListener('pointerover', (e) => {
    if (!enabled || e.pointerType === 'touch' || document.hidden || !document.hasFocus()) return;
    const target =
      e.target instanceof Element
        ? e.target.closest('a, button, [role="button"], .project-row, .wheel-pill, .terminal-chip, .w-btn')
        : null;
    if (!target) {
      lastHoverEl = null;
      return;
    }
    if (target === lastHoverEl) return;
    lastHoverEl = target;
    api.playHover();
  });

  syncToggleButtons();
  if (enabled) {
    ensureHumStarted(false);
  }
  return api;
}
