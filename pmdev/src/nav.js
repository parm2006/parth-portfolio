import gsap from 'gsap';
import { runtime, setBackgroundInert } from './runtime.js';
import { trapFocusKeydown } from './focus-trap.js';

export function readProjectsFromDOM() {
  const tpl = document.getElementById('featured-project-data');
  const featuredEls = tpl ? [...tpl.content.querySelectorAll('[data-project]')] : [];
  const liveEls = [...document.querySelectorAll('[data-project]')];
  return [...featuredEls, ...liveEls].map((el) => {
    const featuredId = el.dataset.featured || '';
    const domId = featuredId || el.id || `project-${el.dataset.project}`;
    return {
      id: el.dataset.project,
      domId,
      name: el.dataset.name || el.querySelector('h3')?.textContent?.trim() || el.dataset.project,
      category: el.dataset.category || 'Other',
      color: el.dataset.color || '#5AC8FA',
      featuredId,
      short: el.dataset.short || '',
      summary: el.dataset.detail || el.querySelector('.project-summary')?.textContent?.trim() || '',
      repoUrl: el.querySelector('a[href*="github.com"]')?.href || '',
      el,
    };
  });
}

export function getNavOffset() {
  const nav = document.querySelector('.site-nav');
  return (nav ? nav.getBoundingClientRect().height : 68) + 14;
}

export function scrollToTarget(hashOrId, { immediate = false } = {}) {
  const cleanId = hashOrId.replace(/^#/, '');
  const target = document.getElementById(cleanId);
  if (!target) return false;

  if (typeof runtime.completeHeadings === 'function') {
    runtime.completeHeadings();
  }

  const lenis = runtime.lenis;
  runtime.suppressFeaturedCatchUntil = performance.now() + 1800;
  if (cleanId === 'top') {
    runtime.resetFeaturedToFirst?.();
    if (lenis) {
      lenis.scrollTo(0, immediate ? { immediate: true, force: true } : { duration: 0.9 });
    } else {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: immediate ? 'instant' : prefersReduced ? 'auto' : 'smooth' });
    }
    if (immediate) {
      runtime.syncBackdropImmediate?.();
    }
    if (history.replaceState) {
      history.replaceState(null, '', '#top');
    } else {
      location.hash = '#top';
    }
    return true;
  }

  const offset = getNavOffset();
  const wheelY =
    typeof runtime.getFeaturedScrollTop === 'function' ? runtime.getFeaturedScrollTop(cleanId, immediate) : null;

  if (wheelY !== null) {
    if (lenis) {
      lenis.scrollTo(wheelY, immediate ? { immediate: true, force: true } : { duration: 0.9 });
    } else {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: wheelY, behavior: immediate ? 'instant' : prefersReduced ? 'auto' : 'smooth' });
    }
  } else if (lenis) {
    lenis.scrollTo(target, immediate ? { offset: -offset, immediate: true, force: true } : { offset: -offset, duration: 1.0 });
  } else {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, behavior: immediate ? 'instant' : prefersReduced ? 'auto' : 'smooth' });
  }

  if (immediate) {
    runtime.syncBackdropImmediate?.();
  }

  if (history.replaceState) {
    history.replaceState(null, '', `#${cleanId}`);
  } else {
    location.hash = `#${cleanId}`;
  }

  // Re-align after lazy-mounted #featured widgets settle if scroll shifted mid-flight
  if (!immediate && wheelY === null) {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    const cancelEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const timers = [];
    const cleanup = () => {
      cancelled = true;
      timers.forEach((id) => clearTimeout(id));
      cancelEvents.forEach((evt) => window.removeEventListener(evt, cleanup));
    };
    cancelEvents.forEach((evt) => window.addEventListener(evt, cleanup, { once: true, passive: true }));
    [550, 950].forEach((delay, idx) => {
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          const diff = target.getBoundingClientRect().top - getNavOffset();
          if (Math.abs(diff) > 16) {
            const top = Math.max(0, window.scrollY + diff);
            window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
          }
          if (idx === 1) cleanup();
        }, delay),
      );
    });
  }

  if (target.hasAttribute('data-project')) {
    target.classList.add('is-highlighted');
    setTimeout(() => {
      target.classList.remove('is-highlighted');
    }, 1800);
  }
  return true;
}

export function initNavigation() {
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    scrollToTarget(href);
  });

  initNavDrawer();
}

export function initNavDrawer() {
  const fab = document.getElementById('fab-menu');
  const backdrop = document.getElementById('nav-drawer-backdrop');
  const drawer = document.getElementById('nav-drawer');
  const closeBtn = document.getElementById('nav-drawer-close');
  const searchBtn = document.getElementById('drawer-search-btn');
  const curvePath = document.getElementById('nav-drawer-curve-path');
  if (!fab || !backdrop || !drawer) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INITIAL_PATH = 'M100 0 L100 1000 L100 1000 Q-100 500 100 0 Z';
  const FLAT_PATH = 'M100 0 L100 1000 L100 1000 Q100 500 100 0 Z';
  let isOpen = false;
  let animGen = 0;
  let sMode = 'idle'; // 'idle' | 'undecided' | 'swipe' | 'vertical'
  let lastFocused = null;
  let sStartX = 0;
  let sStartY = 0;
  let sDx = 0;
  backdrop.inert = true;

  const open = () => {
    if (isOpen) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    runtime.openOverlay?.('nav-drawer');
    const gen = ++animGen;
    isOpen = true;
    sMode = 'idle';
    sDx = 0;
    backdrop.inert = false;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true, backdrop);
    fab.classList.add('is-open');
    fab.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    runtime.lenis?.stop();
    runtime.sfx?.playTransition();

    if (prefersReduced) {
      drawer.style.transform = 'translate3d(0, 0, 0)';
      if (curvePath) curvePath.setAttribute('d', FLAT_PATH);
    } else {
      gsap.killTweensOf(drawer);
      gsap.fromTo(drawer, { xPercent: 100, x: 0 }, { xPercent: 0, x: 0, duration: 0.65, ease: 'power3.out' });
      if (curvePath) {
        gsap.killTweensOf(curvePath);
        curvePath.setAttribute('d', INITIAL_PATH);
        gsap.to(curvePath, { attr: { d: FLAT_PATH }, duration: 0.78, ease: 'power3.out' });
      }
    }
    requestAnimationFrame(() => closeBtn?.focus({ preventScroll: true }));
    return gen;
  };

  const close = ({ immediate = false, restoreFocus = false } = {}) => {
    if (!isOpen && !immediate) return;
    const gen = ++animGen;
    isOpen = false;
    sMode = 'idle';
    sDx = 0;
    fab.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');
    backdrop.inert = true;
    setBackgroundInert(false);
    if (restoreFocus) {
      const targetFocus = fab || lastFocused;
      targetFocus?.focus({ preventScroll: true });
    }
    if (!immediate) runtime.sfx?.playTransition();

    const finish = () => {
      if (gen !== animGen) return;
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      runtime.lenis?.start();
      runtime.lenis?.scrollTo(window.scrollY, { immediate: true });
      lastFocused = null;
    };

    if (prefersReduced || immediate) {
      gsap.killTweensOf(drawer);
      if (curvePath) gsap.killTweensOf(curvePath);
      drawer.style.transform = '';
      finish();
    } else {
      gsap.killTweensOf(drawer);
      if (curvePath) {
        gsap.killTweensOf(curvePath);
        gsap.to(curvePath, { attr: { d: INITIAL_PATH }, duration: 0.45, ease: 'power2.in' });
      }
      gsap.to(drawer, {
        xPercent: 100,
        x: 0,
        duration: 0.46,
        ease: 'power3.in',
        onComplete: finish,
      });
    }
  };

  runtime.registerOverlay?.('nav-drawer', close);

  drawer.addEventListener(
    'touchstart',
    (e) => {
      if (!isOpen || e.touches.length !== 1) return;
      sStartX = e.touches[0].clientX;
      sStartY = e.touches[0].clientY;
      sMode = 'undecided';
      sDx = 0;
    },
    { passive: true },
  );

  drawer.addEventListener(
    'touchmove',
    (e) => {
      if (!isOpen || e.touches.length !== 1 || sMode === 'idle' || sMode === 'vertical') return;
      const t = e.touches[0];
      const dx = t.clientX - sStartX;
      const dy = t.clientY - sStartY;

      if (sMode === 'undecided' && Math.hypot(dx, dy) > 10) {
        if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          sMode = 'swipe';
        } else {
          sMode = 'vertical';
          return;
        }
      }

      if (sMode === 'swipe') {
        e.preventDefault();
        sDx = Math.max(0, dx);
        gsap.killTweensOf(drawer);
        gsap.set(drawer, { x: sDx, xPercent: 0 });
      }
    },
    { passive: false },
  );

  const endSwipe = () => {
    if (sMode !== 'swipe') {
      sMode = 'idle';
      sDx = 0;
      return;
    }
    const threshold = Math.min(76, (drawer.offsetWidth || 360) * 0.22);
    const dx = sDx;
    sMode = 'idle';
    sDx = 0;

    if (dx >= threshold) {
      close();
    } else if (prefersReduced) {
      drawer.style.transform = 'translate3d(0, 0, 0)';
    } else {
      gsap.to(drawer, { x: 0, duration: 0.22, ease: 'power3.out' });
    }
  };

  drawer.addEventListener('touchend', endSwipe, { passive: true });
  drawer.addEventListener('touchcancel', endSwipe, { passive: true });

  fab.addEventListener('click', () => {
    if (isOpen) close();
    else open();
  });

  closeBtn?.addEventListener('click', () => close({ restoreFocus: true }));
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close({ restoreFocus: true });
  });

  drawer.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    if (link) {
      close();
    }
  });

  searchBtn?.addEventListener('click', () => {
    close({ immediate: true });
    runtime.openPalette?.();
  });

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        close({ restoreFocus: true });
      } else if (e.key === 'Tab' && isOpen) {
        trapFocusKeydown(e, drawer);
      }
    },
    true,
  );
}
