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
  pilot: () => import('./widgets/pilot.js'),
  conduit: () => import('./widgets/conduit.js'),
  ser: () => import('./widgets/ser.js'),
  nnrust: () => import('./widgets/nnrust.js'),
  windirstat: () => import('./widgets/windirstat.js'),
};

function mountWidgetsLazily() {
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

  // Mount above-the-fold hero immediately; lazy-mount below-the-fold widgets on approach
  const deferred = [];
  for (const el of nodes) {
    if (el.dataset.widget === 'hero3d') mountOne(el);
    else deferred.push(el);
  }

  if (!('IntersectionObserver' in window)) {
    deferred.forEach(mountOne);
    return;
  }

  const obs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        obs.unobserve(entry.target);
        mountOne(entry.target);
      }
    },
    { rootMargin: '300px 0px', threshold: 0.01 },
  );
  deferred.forEach((el) => obs.observe(el));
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
mountWidgetsLazily();
