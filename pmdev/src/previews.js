import gsap from 'gsap';
import { runtime, setBackgroundInert } from './runtime.js';
import { trapFocusKeydown } from './focus-trap.js';

export function initHeroAmbient() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.querySelector('.hero');
  const orb = document.querySelector('.hero-ambient-orb');
  const ringA = document.querySelector('.hero-ambient-ring-a');
  const ringB = document.querySelector('.hero-ambient-ring-b');
  if (!hero || !orb) return;

  const orbX = gsap.quickTo(orb, 'x', { duration: 0.75, ease: 'power3.out' });
  const orbY = gsap.quickTo(orb, 'y', { duration: 0.75, ease: 'power3.out' });
  const ringAX = ringA ? gsap.quickTo(ringA, 'x', { duration: 0.9, ease: 'power3.out' }) : null;
  const ringAY = ringA ? gsap.quickTo(ringA, 'y', { duration: 0.9, ease: 'power3.out' }) : null;
  const ringBX = ringB ? gsap.quickTo(ringB, 'x', { duration: 1.05, ease: 'power3.out' }) : null;
  const ringBY = ringB ? gsap.quickTo(ringB, 'y', { duration: 1.05, ease: 'power3.out' }) : null;

  hero.addEventListener('pointermove', (e) => {
    const rect = hero.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    orbX(nx * rect.width * 0.42);
    orbY(ny * rect.height * 0.42);
    ringAX?.(nx * 24);
    ringAY?.(ny * 18);
    ringBX?.(-nx * 18);
    ringBY?.(-ny * 14);
  });

  hero.addEventListener('pointerleave', () => {
    orbX(0);
    orbY(0);
    ringAX?.(0);
    ringAY?.(0);
    ringBX?.(0);
    ringBY?.(0);
  });
}

export function initProjectPreviews() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const grid = document.querySelector('.projects-grid');
  const modal = document.getElementById('project-hover-preview');
  const rows = [...document.querySelectorAll('.project-row[data-preview-idx]')];
  if (!grid || !modal || !rows.length) return;

  const moveX = gsap.quickTo(modal, 'x', { duration: 0.36, ease: 'power3.out' });
  const moveY = gsap.quickTo(modal, 'y', { duration: 0.36, ease: 'power3.out' });

  const MODAL_W = 360;
  const MODAL_H = 240;
  const PAD = 18;

  const positionModal = (clientX, clientY) => {
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;
    // Offset toward the open center-right gap so row titles remain completely legible
    const minX = Math.max(vw * 0.45, clientX + 44);
    const maxX = vw - MODAL_W - 210;
    const targetX =
      maxX > minX
        ? Math.min(maxX, minX)
        : Math.max(PAD, Math.min(vw - MODAL_W - PAD, vw * 0.52 - MODAL_W * 0.5));

    let targetY = clientY - MODAL_H * 0.52;
    targetY = Math.max(PAD, Math.min(vh - MODAL_H - PAD, targetY));

    moveX(targetX);
    moveY(targetY);
  };

  let isShowing = false;
  let lastX = -1;
  let lastY = -1;
  let hasPointer = false;
  let scrollRaf = 0;

  const showRow = (row, clientX, clientY) => {
    modal.style.setProperty('--preview-idx', row.dataset.previewIdx || '0');
    positionModal(clientX, clientY);
    if (!isShowing) {
      isShowing = true;
      modal.classList.add('is-visible');
    }
  };

  const hide = () => {
    if (!isShowing) return;
    isShowing = false;
    modal.classList.remove('is-visible');
  };

  const syncRowUnderPointer = () => {
    scrollRaf = 0;
    if (!hasPointer || window.innerWidth < 1024) {
      hide();
      return;
    }
    const hit = document.elementFromPoint(lastX, lastY);
    const row = hit instanceof Element ? hit.closest('.project-row[data-preview-idx]') : null;
    if (row) showRow(row, lastX, lastY);
    else hide();
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      hasPointer = true;
      lastX = e.clientX;
      lastY = e.clientY;
    },
    { passive: true },
  );

  rows.forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
      hasPointer = true;
      lastX = e.clientX;
      lastY = e.clientY;
      showRow(row, e.clientX, e.clientY);
    });
  });

  grid.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
    hasPointer = true;
    lastX = e.clientX;
    lastY = e.clientY;
    const row = e.target instanceof Element ? e.target.closest('.project-row[data-preview-idx]') : null;
    if (!row) return;
    showRow(row, e.clientX, e.clientY);
  });

  grid.addEventListener('pointerleave', hide);
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(syncRowUnderPointer);
    },
    { passive: true },
  );
}

export function initLiveClock() {
  const el = document.getElementById('footer-local-time');
  const footer = document.getElementById('contact');
  if (!el) return;

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const update = () => {
    el.textContent = `Santa Barbara · ${formatter.format(new Date())} PT`;
  };

  update();

  let timer = 0;
  const start = () => {
    if (timer) return;
    update();
    timer = window.setInterval(update, 1000);
  };
  const stop = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
  };

  if (footer && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) start();
        else stop();
      },
      { threshold: 0.01 },
    );
    obs.observe(footer);
  } else {
    start();
  }
}

export function initProjectDrawer() {
  const backdrop = document.getElementById('project-drawer-backdrop');
  const drawer = document.getElementById('project-drawer');
  const closeBtn = document.getElementById('project-drawer-close');
  const titleEl = document.getElementById('project-drawer-title');
  const catEl = document.getElementById('project-drawer-cat');
  const detailEl = document.getElementById('project-drawer-detail');
  const visualEl = document.getElementById('project-drawer-visual');
  const linksEl = document.getElementById('project-drawer-links');
  const rows = [...document.querySelectorAll('.project-row[data-project]')];
  const slides = [...document.querySelectorAll('#project-hover-strip .hover-slide')];
  if (!backdrop || !drawer || !rows.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isOpen = false;
  let sMode = 'idle'; // 'idle' | 'undecided' | 'swipe' | 'vertical'
  let sStartX = 0;
  let sStartY = 0;
  let sDx = 0;
  let clearSwipeTimer = 0;
  let lastFocused = null;
  let terrariaModPromise = null;

  const resetSwipeStyle = () => {
    clearTimeout(clearSwipeTimer);
    drawer.style.transform = '';
    drawer.style.transition = '';
  };

  const openForRow = (row) => {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : row;
    runtime.openOverlay?.('project-drawer');
    resetSwipeStyle();
    sMode = 'idle';
    sDx = 0;
    const name = row.dataset.name || row.querySelector('h3')?.textContent?.trim() || '';
    const category = row.dataset.category || '';
    const color = row.dataset.color || '#2541FF';
    const detail = row.dataset.detail || row.querySelector('.project-summary')?.textContent?.trim() || '';
    const idx = Number(row.dataset.previewIdx || 0);
    const hasDemo = row.dataset.hasDemo || '';

    if (titleEl) titleEl.textContent = name;
    if (catEl) {
      catEl.textContent = category;
      catEl.style.setProperty('--drawer-accent', color);
    }
    if (detailEl) detailEl.textContent = detail;

    drawer.classList.toggle('has-demo', Boolean(hasDemo));

    if (visualEl) {
      visualEl.innerHTML = '';
      if (hasDemo === 'terraria') {
        visualEl.classList.add('is-interactive-demo');
        visualEl.removeAttribute('aria-hidden');
        const demoBox = document.createElement('div');
        demoBox.className = 'project-drawer-demo';
        demoBox.innerHTML = `
          <div class="widget-header">
            <span class="widget-title">PIXEL-TO-BLOCK QUANTIZER</span>
            <span class="widget-disclaimer">Runs locally · 16×16 CIE Lab palette</span>
          </div>
        `;
        visualEl.append(demoBox);
        terrariaModPromise = terrariaModPromise || import('./widgets/terraria.js');
        terrariaModPromise
          .then((mod) => {
            if (demoBox.isConnected && typeof mod.mount === 'function') {
              mod.mount(demoBox);
            }
          })
          .catch((err) => {
            console.error('Failed to mount Terraria demo in drawer:', err);
          });
      } else {
        visualEl.classList.remove('is-interactive-demo');
        visualEl.setAttribute('aria-hidden', 'true');
        const slide = slides[idx];
        if (slide) {
          const clone = slide.cloneNode(true);
          clone.querySelector('.hover-slide-label')?.remove();
          visualEl.append(clone);
        }
      }
    }

    if (linksEl) {
      linksEl.innerHTML = '';
      const anchors = [...row.querySelectorAll('.project-card-links a[href]')];
      anchors.forEach((a, i) => {
        const clone = document.createElement('a');
        clone.className = i === 0 ? 'btn btn-primary btn-magnetic' : 'btn btn-magnetic';
        clone.href = a.href;
        clone.target = '_blank';
        clone.rel = 'noopener noreferrer';
        clone.innerHTML = a.innerHTML;
        linksEl.append(clone);
      });
    }

    isOpen = true;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true, backdrop);
    runtime.lenis?.stop();
    runtime.sfx?.playTransition();
    requestAnimationFrame(() => closeBtn?.focus({ preventScroll: true }));
  };

  const close = ({ immediate = false, restoreFocus = false } = {}) => {
    if (!isOpen) return;
    isOpen = false;
    sMode = 'idle';
    sDx = 0;
    resetSwipeStyle();
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    setBackgroundInert(false);
    drawer.classList.remove('has-demo');
    runtime.lenis?.start();
    if (!immediate) runtime.sfx?.playTransition();
    if (restoreFocus && lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  };

  runtime.registerOverlay?.('project-drawer', close);

  drawer.addEventListener(
    'touchstart',
    (e) => {
      if (!isOpen || e.touches.length !== 1) return;
      clearTimeout(clearSwipeTimer);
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
        drawer.style.transition = 'none';
        drawer.style.transform = `translate3d(${sDx}px, 0, 0)`;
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
      if (prefersReduced) {
        close();
      } else {
        drawer.style.transition = 'transform 0.2s cubic-bezier(0.32, 0, 0.2, 1)';
        drawer.style.transform = 'translate3d(100%, 0, 0)';
        clearSwipeTimer = window.setTimeout(close, 200);
      }
    } else {
      drawer.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
      drawer.style.transform = 'translate3d(0, 0, 0)';
      clearSwipeTimer = window.setTimeout(resetSwipeStyle, 230);
    }
  };

  drawer.addEventListener('touchend', endSwipe, { passive: true });
  drawer.addEventListener('touchcancel', endSwipe, { passive: true });

  rows.forEach((row) => {
    row.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('a')) return;
      openForRow(row);
    });
    row.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof Element && e.target.closest('a, button'))) {
        e.preventDefault();
        openForRow(row);
      }
    });
  });

  closeBtn?.addEventListener('click', () => close({ restoreFocus: true }));
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close({ restoreFocus: true });
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close({ restoreFocus: true });
    } else if (e.key === 'Tab') {
      trapFocusKeydown(e, drawer);
    }
  });
}
