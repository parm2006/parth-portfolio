import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';

import gsap from 'gsap';
import { initNavigation } from './nav.js';
import { initMotion } from './motion.js';
import { initCommandPalette } from './palette.js';
import { initHeroAmbient, initProjectPreviews, initLiveClock, initProjectDrawer } from './previews.js';
import { initBg3D } from './bg3d.js';
import { initAudio } from './audio.js';
import { bindMailLinks } from './contact.js';
import { runtime } from './runtime.js';

const widgetLoaders = {
  hero3d: () => import('./widgets/hero3d.js'),
  terminal: () => import('./widgets/terminal.js'),
  pilot: () => import('./widgets/pilot.js'),
  conduit: () => import('./widgets/conduit.js'),
  ser: () => import('./widgets/ser.js'),
  nnrust: () => import('./widgets/nnrust.js'),
  windirstat: () => import('./widgets/windirstat.js'),
  terraria: () => import('./widgets/terraria.js'),
  archlab: () => import('./widgets/archlab.js'),
};

function scheduleIdle(cb, timeout = 2000) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(cb, { timeout });
  } else {
    setTimeout(cb, Math.min(timeout, 1200));
  }
}

function mountAllWidgetsEagerly() {
  const nodes = [...document.querySelectorAll('[data-widget]')];
  runtime.preloaderDone = true;
  window.dispatchEvent(new CustomEvent('preloader:done'));

  const mountOne = async (el) => {
    if (el.dataset.mounted) return;
    const key = el.dataset.widget;
    const loader = widgetLoaders[key];
    if (!loader) {
      el.removeAttribute('data-loading');
      return;
    }
    el.dataset.mounted = '1';
    try {
      const mod = await loader();
      if (typeof mod.mount === 'function') {
        await mod.mount(el);
      }
    } catch (err) {
      console.error(`Failed to mount widget "${key}":`, err);
    } finally {
      el.removeAttribute('data-loading');
    }
  };

  Promise.allSettled(nodes.map(mountOne));
}

// Background-warm MediaPipe vision WASM + face_landmarker.task on idle without delaying first paint
function warmPilotAssetsOnIdle() {
  if (navigator.webdriver) return; // keep headless verification deterministic
  window.addEventListener(
    'load',
    () => {
      scheduleIdle(async () => {
        try {
          const mod = await import('./pilot-engine.js');
          await mod.warmPilot();
        } catch (err) {
          console.warn('Pilot background preload deferred:', err?.message || err);
        }
      }, 2500);
    },
    { once: true },
  );
}

initAudio();
initNavigation();
initMotion();
initHeroAmbient();
initBg3D();
initProjectPreviews();
initProjectDrawer();
initLiveClock();
initCommandPalette();
bindMailLinks();
mountAllWidgetsEagerly();
warmPilotAssetsOnIdle();
