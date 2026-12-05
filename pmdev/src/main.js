import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';

import { initNavigation } from './nav.js';
import { initMotion } from './motion.js';
import { initCommandPalette } from './palette.js';

const widgetLoaders = {
  hero3d: () => import('./widgets/hero3d.js'),
  terminal: () => import('./widgets/terminal.js'),
  pilot: () => import('./widgets/pilot.js'),
  conduit: () => import('./widgets/conduit.js'),
  ser: () => import('./widgets/ser.js'),
  nnrust: () => import('./widgets/nnrust.js'),
  windirstat: () => import('./widgets/windirstat.js'),
  terraria: () => import('./widgets/terraria.js'),
};

function scheduleIdle(cb, timeout = 2000) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(cb, { timeout });
  } else {
    setTimeout(cb, Math.min(timeout, 1200));
  }
}

function mountWidgetsLazily() {
  const nodes = [...document.querySelectorAll('[data-widget]')];
  if (!nodes.length) return;

  const mountOne = async (el) => {
    if (el.dataset.mounted) return;
    const key = el.dataset.widget;
    const loader = widgetLoaders[key];
    if (!loader) return;
    el.dataset.mounted = '1';
    try {
      const mod = await loader();
      if (typeof mod.mount === 'function') {
        mod.mount(el);
      }
    } catch (err) {
      console.error(`Failed to mount widget "${key}":`, err);
    }
  };

  // Mount hero3d immediately so above-the-fold solar system renders right away
  const heroStage = nodes.find((el) => el.dataset.widget === 'hero3d');
  if (heroStage) mountOne(heroStage);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            observer.unobserve(entry.target);
            mountOne(entry.target);
          }
        });
      },
      { rootMargin: '250px 0px' },
    );
    nodes.forEach((el) => observer.observe(el));

    // Pre-mount remaining lightweight widgets during idle so jumps render immediately
    scheduleIdle(() => {
      nodes.forEach((el) => {
        if (!el.dataset.mounted && el.dataset.widget !== 'hero3d') {
          observer.unobserve(el);
          mountOne(el);
        }
      });
    }, 1800);
  } else {
    nodes.forEach(mountOne);
  }
}

// Background-warm MediaPipe vision WASM + model on idle without delaying first paint
function warmPilotAssetsOnIdle() {
  if (navigator.webdriver) return; // keep headless verification deterministic
  window.addEventListener(
    'load',
    () => {
      scheduleIdle(async () => {
        try {
          await import('@mediapipe/tasks-vision');
          fetch('/mediapipe/wasm/vision_wasm_internal.js', { cache: 'force-cache' }).catch(() => {});
          fetch(
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            { mode: 'cors', cache: 'force-cache' },
          ).catch(() => {});
        } catch {
          // Ignore background prefetch errors
        }
      }, 2500);
    },
    { once: true },
  );
}

initNavigation();
initMotion();
initCommandPalette();
mountWidgetsLazily();
warmPilotAssetsOnIdle();
