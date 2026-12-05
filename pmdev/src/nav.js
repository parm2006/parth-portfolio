import gsap from 'gsap';
import { runtime } from './runtime.js';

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

export function scrollToTarget(hashOrId) {
  const cleanId = hashOrId.replace(/^#/, '');
  const target = document.getElementById(cleanId);
  if (!target) return false;

  if (typeof runtime.completeHeadings === 'function') {
    runtime.completeHeadings();
  }

  const offset = getNavOffset();
  const lenis = runtime.lenis;
  const wheelY = typeof runtime.getFeaturedScrollTop === 'function' ? runtime.getFeaturedScrollTop(cleanId) : null;

  if (wheelY !== null) {
    if (lenis) {
      lenis.scrollTo(wheelY, { duration: 0.9 });
    } else {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: wheelY, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  } else if (lenis) {
    lenis.scrollTo(target, { offset: -offset, duration: 1.0 });
  } else {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  if (history.replaceState) {
    history.replaceState(null, '', `#${cleanId}`);
  } else {
    location.hash = `#${cleanId}`;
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

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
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
      gsap.fromTo(drawer, { xPercent: 100 }, { xPercent: 0, duration: 0.65, ease: 'power3.out' });
      if (curvePath) {
        gsap.killTweensOf(curvePath);
        curvePath.setAttribute('d', INITIAL_PATH);
        gsap.to(curvePath, { attr: { d: FLAT_PATH }, duration: 0.78, ease: 'power3.out' });
      }
    }
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    fab.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');
    runtime.sfx?.playTransition();

    const finish = () => {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      runtime.lenis?.start();
      runtime.lenis?.scrollTo(window.scrollY, { immediate: true });
    };

    if (prefersReduced) {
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
        duration: 0.46,
        ease: 'power3.in',
        onComplete: finish,
      });
    }
  };

  fab.addEventListener('click', () => {
    if (isOpen) close();
    else open();
  });

  closeBtn?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  drawer.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    if (link) {
      close();
    }
  });

  searchBtn?.addEventListener('click', () => {
    close();
    setTimeout(() => {
      runtime.openPalette?.();
    }, prefersReduced ? 10 : 220);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      close();
    }
  });
}
