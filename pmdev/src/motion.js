import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function initMotion() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReduced) {
    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    window.__lenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  function applyTheme(section, animate) {
    const bg = section.dataset.bg || '#06060B';
    const fg = section.dataset.fg || '#F5F2EB';
    const accent = section.dataset.accent || '#F5F2EB';
    document.documentElement.style.setProperty('--scroll-accent', accent);

    if (animate && !prefersReduced) {
      gsap.to(document.body, {
        backgroundColor: bg,
        color: fg,
        duration: 0.65,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    } else {
      gsap.set(document.body, {
        backgroundColor: bg,
        color: fg,
      });
    }
  }

  const themedSections = [...document.querySelectorAll('[data-bg]')];
  if (themedSections.length) {
    applyTheme(themedSections[0], false);
    themedSections.forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 55%',
        end: 'bottom 55%',
        onEnter: () => applyTheme(sec, true),
        onEnterBack: () => applyTheme(sec, true),
      });
    });
  }

  if (!prefersReduced) {
    initSplitHeadlines();
    initMagneticButtons();
    initCardTilt();
  }

  initNavAutoHide();
  initScrollPill();
  initTimelineProgress();
  initActiveNavLinks();
}

function initSplitHeadlines() {
  const headings = [...document.querySelectorAll('[data-split]')];
  headings.forEach((heading) => {
    if (heading.dataset.splitDone) return;
    heading.dataset.splitDone = '1';

    const nodes = [...heading.childNodes];
    heading.textContent = '';

    const inners = [];
    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const tokens = node.textContent.split(/(\s+)/);
        tokens.forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) {
            heading.append(document.createTextNode(tok));
          } else {
            const outer = document.createElement('span');
            outer.className = 'split-word';
            const inner = document.createElement('span');
            inner.className = 'split-word-inner';
            inner.textContent = tok;
            outer.append(inner);
            heading.append(outer);
            inners.push(inner);
          }
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const clone = node.cloneNode(true);
        const outer = document.createElement('span');
        outer.className = 'split-word';
        const inner = document.createElement('span');
        inner.className = 'split-word-inner';
        inner.append(clone);
        outer.append(inner);
        heading.append(outer);
        inners.push(inner);
      }
    });

    const isHero = heading.closest('.hero') !== null;
    if (isHero) {
      const runHeroReveal = () => {
        gsap.fromTo(
          inners,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.04,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
        );
      };
      if (window.__preloaderDone) {
        runHeroReveal();
      } else {
        gsap.set(inners, { yPercent: 105, opacity: 0 });
        window.addEventListener('preloader:done', runHeroReveal, { once: true });
      }
    } else {
      gsap.from(inners, {
        yPercent: 100,
        opacity: 0,
        duration: 0.6,
        stagger: 0.035,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: heading,
          start: 'top 86%',
          once: true,
        },
      });
    }
  });
}

function initMagneticButtons() {
  const buttons = [...document.querySelectorAll('.btn-magnetic')];
  buttons.forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
      gsap.to(btn, { x: dx, y: dy, duration: 0.25, ease: 'power2.out' });
    });
    btn.addEventListener('pointerleave', () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.4, ease: 'elastic.out(1, 0.45)' });
    });
  });
}

function initCardTilt() {
  const cards = [...document.querySelectorAll('.project-card')];
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -5;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
      card.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

function initNavAutoHide() {
  let rafId = 0;
  function update() {
    document.body.classList.toggle('nav-collapsed', window.scrollY > 140);
    rafId = 0;
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    },
    { passive: true },
  );
  update();
}

function initScrollPill() {
  const track = document.getElementById('custom-scrollbar');
  const thumb = document.getElementById('custom-scrollbar-thumb');
  if (!track || !thumb) return;

  let rafId = 0;
  let hideTimer = 0;
  let dragging = false;
  let dragOffset = 0;

  function scrollToRatio(ratio) {
    const clamped = Math.max(0, Math.min(1, ratio));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = clamped * maxScroll;
    if (window.__lenis) {
      window.__lenis.scrollTo(targetY, { immediate: true });
    } else {
      window.scrollTo(0, targetY);
    }
  }

  function update() {
    const docH = Math.max(window.innerHeight, document.documentElement.scrollHeight);
    const trackH = Math.max(60, track.clientHeight);
    const thumbH = Math.max(36, Math.min(trackH * 0.65, (trackH * window.innerHeight) / docH));
    thumb.style.height = `${thumbH.toFixed(1)}px`;

    const maxScroll = Math.max(1, docH - window.innerHeight);
    const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    const travel = Math.max(0, trackH - thumbH);
    thumb.style.setProperty('--scroll-thumb-y', `${(pct * travel).toFixed(1)}px`);
    rafId = 0;
  }

  function flashActive() {
    track.classList.add('is-active');
    clearTimeout(hideTimer);
    if (!dragging) {
      hideTimer = setTimeout(() => {
        track.classList.remove('is-active');
      }, 900);
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      flashActive();
      if (!rafId) rafId = requestAnimationFrame(update);
    },
    { passive: true },
  );

  thumb.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    track.classList.add('is-dragging', 'is-active');
    clearTimeout(hideTimer);
    const thumbRect = thumb.getBoundingClientRect();
    dragOffset = e.clientY - thumbRect.top;
    thumb.setPointerCapture?.(e.pointerId);
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const trackRect = track.getBoundingClientRect();
    const travel = Math.max(1, track.clientHeight - thumb.offsetHeight);
    const y = e.clientY - trackRect.top - dragOffset;
    scrollToRatio(y / travel);
  });

  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
    flashActive();
  };
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);

  track.addEventListener('pointerdown', (e) => {
    if (e.target === thumb) return;
    const trackRect = track.getBoundingClientRect();
    const thumbH = thumb.offsetHeight;
    const travel = Math.max(1, track.clientHeight - thumbH);
    const y = e.clientY - trackRect.top - thumbH / 2;
    scrollToRatio(y / travel);
    flashActive();
  });

  window.addEventListener('resize', update);
  update();
}

function initTimelineProgress() {
  const list = document.getElementById('timeline-list');
  if (!list) return;

  let rafId = 0;
  function update() {
    const bounds = list.getBoundingClientRect();
    const listTop = bounds.top + window.scrollY;
    const start = listTop - window.innerHeight * 0.55;
    const pageBottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const end = Math.min(listTop + bounds.height - window.innerHeight * 0.55, pageBottom);
    const progress = Math.max(0, Math.min(1, (window.scrollY - start) / Math.max(1, end - start)));
    list.style.setProperty('--line-progress', `${(progress * 100).toFixed(1)}%`);
    rafId = 0;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    },
    { passive: true },
  );
  window.addEventListener('resize', update);
  update();
}

function initActiveNavLinks() {
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  navLinks.forEach((link) => {
    const id = link.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    ScrollTrigger.create({
      trigger: target,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => {
        if (self.isActive) {
          navLinks.forEach((a) => a.classList.toggle('is-active', a === link));
        }
      },
    });
  });
}
