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
};

function scheduleIdle(cb, timeout = 2000) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(cb, { timeout });
  } else {
    setTimeout(cb, Math.min(timeout, 1200));
  }
}

function finishPreloader(preloaderEl, counterEl, fillEl, startLenis = true) {
  if (runtime.preloaderDone) return;
  runtime.preloaderDone = true;
  if (counterEl) counterEl.textContent = '100';
  if (fillEl) fillEl.style.transform = 'scaleX(1)';
  window.dispatchEvent(new CustomEvent('preloader:done'));
  if (startLenis) runtime.lenis?.start();

  if (!preloaderEl) return;
  const curvePath = document.getElementById('preloader-curve-path');
  if (curvePath) {
    gsap.to(curvePath, {
      attr: { d: 'M0 0 L1440 0 L1440 0 Q720 0 0 0 Z' },
      duration: 0.68,
      ease: 'power3.inOut',
    });
  }
  preloaderEl.classList.add('is-leaving');
  setTimeout(() => {
    preloaderEl.remove();
  }, 760);
}

function mountAllWidgetsEagerly() {
  const nodes = [...document.querySelectorAll('[data-widget]')];
  const preloaderEl = document.getElementById('preloader');
  const counterEl = document.getElementById('preloader-counter');
  const fillEl = document.getElementById('preloader-bar-fill');

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skipCurtain = prefersReduced || (navigator.webdriver && !window.__forcePreloader);

  let targetPct = 8;
  let displayPct = 0;

  const setTarget = (pct) => {
    targetPct = Math.max(targetPct, Math.min(100, pct));
  };

  if (skipCurtain) {
    preloaderEl?.remove();
    runtime.preloaderDone = true;
    window.dispatchEvent(new CustomEvent('preloader:done'));
  } else {
    runtime.lenis?.stop();
    const tick = () => {
      if (runtime.preloaderDone) return;
      displayPct += (targetPct - displayPct) * 0.22;
      const shown = Math.min(99, Math.round(displayPct));
      if (counterEl) counterEl.textContent = String(shown).padStart(3, '0');
      if (fillEl) fillEl.style.transform = `scaleX(${(shown / 100).toFixed(3)})`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  let doneCount = 0;
  const totalWidgets = Math.max(1, nodes.length);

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
      doneCount += 1;
      setTarget(15 + (doneCount / totalWidgets) * 70);
    }
  };

  const widgetsDone = Promise.allSettled(nodes.map(mountOne));
  const fontsDone = (document.fonts?.ready || Promise.resolve()).then(() => setTarget(targetPct + 10));
  const pageLoaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', resolve, { once: true });
  }).then(() => setTarget(targetPct + 15));

  if (!skipCurtain) {
    const hardCap = setTimeout(() => {
      finishPreloader(preloaderEl, counterEl, fillEl, true);
    }, 2500);

    Promise.all([widgetsDone, fontsDone, pageLoaded]).then(() => {
      clearTimeout(hardCap);
      finishPreloader(preloaderEl, counterEl, fillEl, true);
    });
  }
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
mountAllWidgetsEagerly();
warmPilotAssetsOnIdle();
