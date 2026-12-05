import gsap from 'gsap';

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
  const viewBadge = document.getElementById('project-view-badge');
  const rows = [...document.querySelectorAll('.project-row[data-preview-idx]')];
  if (!grid || !modal || !rows.length) return;

  const moveX = gsap.quickTo(modal, 'x', { duration: 0.36, ease: 'power3.out' });
  const moveY = gsap.quickTo(modal, 'y', { duration: 0.36, ease: 'power3.out' });
  const badgeX = viewBadge ? gsap.quickTo(viewBadge, 'x', { duration: 0.26, ease: 'power3.out' }) : null;
  const badgeY = viewBadge ? gsap.quickTo(viewBadge, 'y', { duration: 0.26, ease: 'power3.out' }) : null;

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
    badgeX?.(clientX);
    badgeY?.(clientY);
  };

  let isShowing = false;

  const showRow = (row, clientX, clientY) => {
    modal.style.setProperty('--preview-idx', row.dataset.previewIdx || '0');
    positionModal(clientX, clientY);
    if (!isShowing) {
      isShowing = true;
      modal.classList.add('is-visible');
      viewBadge?.classList.add('is-visible');
    }
  };

  rows.forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
      showRow(row, e.clientX, e.clientY);
    });
  });

  grid.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || window.innerWidth < 1024) return;
    const row = e.target instanceof Element ? e.target.closest('.project-row[data-preview-idx]') : null;
    if (!row) return;
    showRow(row, e.clientX, e.clientY);
  });

  const hide = () => {
    if (!isShowing) return;
    isShowing = false;
    modal.classList.remove('is-visible');
    viewBadge?.classList.remove('is-visible');
  };

  grid.addEventListener('pointerleave', hide);
  window.addEventListener('scroll', hide, { passive: true });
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

  let isOpen = false;

  const openForRow = (row) => {
    const name = row.dataset.name || row.querySelector('h3')?.textContent?.trim() || '';
    const category = row.dataset.category || '';
    const color = row.dataset.color || '#2541FF';
    const detail = row.dataset.detail || row.querySelector('.project-summary')?.textContent?.trim() || '';
    const idx = Number(row.dataset.previewIdx || 0);

    if (titleEl) titleEl.textContent = name;
    if (catEl) {
      catEl.textContent = category;
      catEl.style.setProperty('--drawer-accent', color);
    }
    if (detailEl) detailEl.textContent = detail;

    if (visualEl) {
      visualEl.innerHTML = '';
      const slide = slides[idx];
      if (slide) {
        const clone = slide.cloneNode(true);
        clone.querySelector('.hover-slide-label')?.remove();
        visualEl.append(clone);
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
        clone.textContent = a.textContent;
        linksEl.append(clone);
      });
    }

    isOpen = true;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    window.__lenis?.stop();
    window.__sfx?.playTick();
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    window.__lenis?.start();
  };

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

  closeBtn?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
  });
}
