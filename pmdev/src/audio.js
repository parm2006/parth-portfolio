/**
 * Opt-in Web Audio tactile micro-SFX engine (starts OFF until user clicks toggle).
 */
export function initAudio() {
  let enabled = false;
  let ctx = null;

  const ensureCtx = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (startHz, endHz, durationSec, peakGain, type = 'triangle') => {
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + durationSec);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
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
    toggle() {
      enabled = !enabled;
      if (enabled) {
        ensureCtx();
        playTone(620, 880, 0.045, 0.04, 'sine');
      }
      syncButtons();
      return enabled;
    },
    playTick() {
      playTone(720, 420, 0.018, 0.045, 'triangle');
    },
    playPlanet() {
      playTone(520, 780, 0.065, 0.055, 'sine');
    },
    playTerminal() {
      playTone(980, 640, 0.014, 0.035, 'triangle');
    },
  };

  window.__sfx = api;

  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-sound-toggle]') : null;
    if (btn) {
      api.toggle();
    }
  });

  syncButtons();
  return api;
}
