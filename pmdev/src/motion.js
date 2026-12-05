import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

function hexToRgb(hex) {
  const clean = (hex || '#06060B').replace('#', '').trim();
  const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [6, 6, 11];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpRgb(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function initMotion() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pageBackdrop = document.getElementById('page-backdrop');
  const track = document.getElementById('custom-scrollbar');
  const thumb = document.getElementById('custom-scrollbar-thumb');
  const timelineList = document.getElementById('timeline-list');
  const runway = document.getElementById('featured-runway');
  const pin = runway?.querySelector('.featured-pin');
  const featuredSection = document.getElementById('featured');
  const wheelCounterEl = document.getElementById('wheel-counter');
  const wheelProgressFill = document.getElementById('wheel-progress-fill');
  const scenes = [...document.querySelectorAll('.featured-scenes .scene')];
  const pills = [...document.querySelectorAll('.wheel-pill[data-wheel-idx]')];

  let lenis = null;
  if (!prefersReduced) {
    lenis = new Lenis({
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
    document.body.style.color = fg;

    if (pageBackdrop) {
      pageBackdrop.style.transition = animate && !prefersReduced ? 'background-color 0.55s ease' : 'none';
      pageBackdrop.style.backgroundColor = bg;
    }
  }

  function setWheelColors(bgRgb, accentRgb) {
    if (pageBackdrop) {
      pageBackdrop.style.transition = 'none';
      pageBackdrop.style.backgroundColor = bgRgb;
    }
    document.documentElement.style.setProperty('--scroll-accent', accentRgb);
  }

  // Cached layout geometry so the scroll tick does ZERO layout reads
  const metrics = {
    winHeight: window.innerHeight || 900,
    docHeight: Math.max(window.innerHeight || 900, document.documentElement.scrollHeight),
    maxScroll: 1,
    trackHeight: 600,
    thumbHeight: 48,
    thumbTravel: 552,
    runwayTop: 0,
    runwayHeight: 1,
    runwayTravel: 1,
    timelineTop: 0,
    timelineHeight: 1,
  };

  let wheelActive = false;
  let wheelInView = true;
  let wheelDirty = true;
  let targetP = 0;
  let smoothP = 0;
  let currentActiveIdx = 0;
  let isPinDragging = false;
  let snapTimer = 0;
  let lastScrolledCollapsed = null;
  let hideScrollTimer = 0;
  let scrollbarDragging = false;
  let scrollRafId = 0;

  const sceneColors = scenes.map((s) => ({
    bg: hexToRgb(s.dataset.bg || '#121442'),
    accent: hexToRgb(s.dataset.accent || '#C6F432'),
  }));

  function refreshMetrics() {
    const sy = window.scrollY;
    metrics.winHeight = window.innerHeight || 900;
    metrics.docHeight = Math.max(metrics.winHeight, document.documentElement.scrollHeight);
    metrics.maxScroll = Math.max(1, metrics.docHeight - metrics.winHeight);

    if (track && thumb) {
      metrics.trackHeight = Math.max(60, track.clientHeight);
      metrics.thumbHeight = Math.max(36, Math.min(metrics.trackHeight * 0.65, (metrics.trackHeight * metrics.winHeight) / metrics.docHeight));
      thumb.style.height = `${metrics.thumbHeight.toFixed(1)}px`;
      metrics.thumbTravel = Math.max(0, metrics.trackHeight - metrics.thumbHeight);
    }

    if (runway) {
      const r = runway.getBoundingClientRect();
      metrics.runwayTop = r.top + sy;
      metrics.runwayHeight = runway.offsetHeight || 1;
      metrics.runwayTravel = Math.max(1, metrics.runwayHeight - metrics.winHeight);
    }

    if (timelineList) {
      const tb = timelineList.getBoundingClientRect();
      metrics.timelineTop = tb.top + sy;
      metrics.timelineHeight = tb.height || 1;
    }
  }

  function clearWheelSceneStyles() {
    scenes.forEach((s) => {
      s.style.transform = '';
      s.style.opacity = '';
      s.style.visibility = '';
      s.style.zIndex = '';
      s.style.removeProperty('--wheel-dim');
      s.style.removeProperty('--wheel-focus');
      s.classList.remove('is-wheel-active');
    });
    pills.forEach((p, idx) => p.classList.toggle('is-active', idx === 0));
    if (wheelCounterEl) wheelCounterEl.textContent = `01 / ${String(scenes.length).padStart(2, '0')}`;
    if (wheelProgressFill) wheelProgressFill.style.setProperty('--wheel-progress', '0');
  }

  function getTargetP(sy) {
    if (!runway || !scenes.length) return 0;
    const progress = Math.max(0, Math.min(1, (sy - metrics.runwayTop) / metrics.runwayTravel));
    return progress * (scenes.length - 1);
  }

  function renderWheelAt(p, sy) {
    if (!wheelActive || !runway || !scenes.length) return;

    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const delta = i - p;
      const absD = Math.abs(delta);

      if (absD > 1.35) {
        scene.style.visibility = 'hidden';
        scene.style.zIndex = '0';
        scene.classList.remove('is-wheel-active');
        continue;
      }

      const theta = delta * 0.72;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const focus = Math.pow(Math.max(0, cosT), 2.4);
      const dy = sinT * 96;
      const tz = (cosT - 1) * 440;
      const rx = -theta * (180 / Math.PI) * 0.85;
      const scale = 0.86 + 0.14 * Math.max(0, cosT);

      scene.style.visibility = 'visible';
      scene.style.opacity = '1';
      scene.style.transform = `translate3d(0, calc(-50% + ${dy.toFixed(2)}%), ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      scene.style.setProperty('--wheel-dim', ((1 - Math.max(0, cosT)) * 0.62).toFixed(3));
      scene.style.setProperty('--wheel-focus', focus.toFixed(3));
      scene.style.zIndex = absD < 0.45 ? '10' : String(Math.max(1, Math.round(8 - absD * 4)));
      scene.classList.toggle('is-wheel-active', absD < 0.45);
    }

    currentActiveIdx = Math.max(0, Math.min(scenes.length - 1, Math.round(p)));
    pills.forEach((pill, i) => pill.classList.toggle('is-active', i === currentActiveIdx));

    if (wheelCounterEl) {
      wheelCounterEl.textContent = `${String(currentActiveIdx + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    }
    if (wheelProgressFill) {
      const norm = p / Math.max(1, scenes.length - 1);
      wheelProgressFill.style.setProperty('--wheel-progress', norm.toFixed(4));
    }

    // Continuous smoothstep backdrop & accent color interpolation inside Featured runway
    const inRunwayView =
      sy >= metrics.runwayTop - metrics.winHeight * 0.35 &&
      sy <= metrics.runwayTop + metrics.runwayHeight - metrics.winHeight * 0.65;
    if (inRunwayView && sceneColors.length) {
      const i0 = Math.max(0, Math.min(sceneColors.length - 1, Math.floor(p)));
      const i1 = Math.max(0, Math.min(sceneColors.length - 1, Math.ceil(p)));
      const fracRaw = p - i0;
      const frac = fracRaw * fracRaw * (3 - 2 * fracRaw);
      const bgRgb = lerpRgb(sceneColors[i0].bg, sceneColors[i1].bg, frac);
      const accentRgb = lerpRgb(sceneColors[i0].accent, sceneColors[i1].accent, frac);
      setWheelColors(bgRgb, accentRgb);
      if (featuredSection) {
        featuredSection.style.setProperty('--section-accent', accentRgb);
      }
    }
  }

  function runScrollTick() {
    scrollRafId = 0;
    const sy = window.scrollY;

    // 1. Auto-hide nav
    const collapsed = sy > 140;
    if (collapsed !== lastScrolledCollapsed) {
      lastScrolledCollapsed = collapsed;
      document.body.classList.toggle('nav-collapsed', collapsed);
    }

    // 2. Custom scrollbar
    if (track && thumb) {
      const pct = Math.max(0, Math.min(1, sy / metrics.maxScroll));
      thumb.style.setProperty('--scroll-thumb-y', `${(pct * metrics.thumbTravel).toFixed(1)}px`);
    }

    // 3. Timeline progress
    if (timelineList) {
      const start = metrics.timelineTop - metrics.winHeight * 0.55;
      const end = Math.min(metrics.timelineTop + metrics.timelineHeight - metrics.winHeight * 0.55, metrics.maxScroll);
      const prog = Math.max(0, Math.min(1, (sy - start) / Math.max(1, end - start)));
      timelineList.style.setProperty('--line-progress', `${(prog * 100).toFixed(1)}%`);
    }

    // 4. Update damped wheel target
    if (wheelActive) {
      targetP = getTargetP(sy);
      wheelDirty = true;
    }
  }

  function scheduleScrollTick() {
    if (!scrollRafId) {
      scrollRafId = requestAnimationFrame(runScrollTick);
    }
  }

  function flashScrollbar() {
    if (!track) return;
    track.classList.add('is-active');
    clearTimeout(hideScrollTimer);
    if (!scrollbarDragging) {
      hideScrollTimer = setTimeout(() => {
        track.classList.remove('is-active');
      }, 900);
    }
  }

  function getWheelStopY(idx) {
    const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
    return Math.round(metrics.runwayTop + (clamped / Math.max(1, scenes.length - 1)) * metrics.runwayTravel);
  }

  function syncWheelMode() {
    const shouldWheel = !prefersReduced && window.innerWidth >= 1024 && !!runway && scenes.length > 0;
    if (shouldWheel !== wheelActive) {
      wheelActive = shouldWheel;
      document.body.classList.toggle('wheel-active', wheelActive);
      if (!wheelActive) {
        clearWheelSceneStyles();
      }
    }
    refreshMetrics();
    targetP = getTargetP(window.scrollY);
    smoothP = targetP;
    wheelDirty = true;
    runScrollTick();
    if (wheelActive) renderWheelAt(smoothP, window.scrollY);
  }

  function cancelMagneticSnap() {
    clearTimeout(snapTimer);
    snapTimer = 0;
  }

  function scheduleMagneticSnap() {
    cancelMagneticSnap();
    if (!wheelActive || isPinDragging || scrollbarDragging || prefersReduced) return;
    snapTimer = window.setTimeout(() => {
      snapTimer = 0;
      if (!wheelActive || isPinDragging || scrollbarDragging || window.__disableWheelSnap) return;
      const sy = window.scrollY;
      if (sy <= metrics.runwayTop + 20 || sy >= metrics.runwayTop + metrics.runwayTravel - 20) return;
      const tp = getTargetP(sy);
      const nearest = Math.round(tp);
      const dist = Math.abs(tp - nearest);
      if (dist > 0.04 && dist < 0.44) {
        const snapY = getWheelStopY(nearest);
        if (lenis) {
          lenis.scrollTo(snapY, { duration: 0.45 });
        } else {
          window.scrollTo({ top: snapY, behavior: 'smooth' });
        }
      }
    }, 650);
  }

  if (runway && 'IntersectionObserver' in window) {
    const wheelObs = new IntersectionObserver(
      (entries) => {
        wheelInView = entries[0]?.isIntersecting ?? true;
        if (wheelInView) wheelDirty = true;
      },
      { rootMargin: '250px 0px' },
    );
    wheelObs.observe(runway);
  }

  let lastWheelTime = gsap.ticker.time;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - lastWheelTime));
    lastWheelTime = time;
    if (!wheelActive || !wheelInView || !runway || !scenes.length) return;

    const diff = targetP - smoothP;
    if (wheelDirty || Math.abs(diff) > 0.00025) {
      if (Math.abs(diff) < 0.0005) {
        smoothP = targetP;
      } else {
        const alpha = 1 - Math.exp(-11 * dt);
        smoothP += diff * alpha;
      }
      wheelDirty = false;
      renderWheelAt(smoothP, window.scrollY);
    }
  });

  window.__getFeaturedScrollTop = (sceneId) => {
    if (!wheelActive) return null;
    const idx = scenes.findIndex((s) => s.id === sceneId);
    return idx >= 0 ? getWheelStopY(idx) : null;
  };

  // Initialize wheel & metrics first so ScrollTriggers see final runway height
  syncWheelMode();

  const themedSections = [...document.querySelectorAll('[data-bg]')];
  if (themedSections.length) {
    applyTheme(themedSections[0], false);
    themedSections.forEach((sec) => {
      if (sec.classList.contains('scene') && !prefersReduced && window.innerWidth >= 1024) return;
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 55%',
        end: 'bottom 55%',
        onEnter: () => {
          if (sec.id === 'featured' && wheelActive && scenes[currentActiveIdx]) {
            applyTheme(scenes[currentActiveIdx], true);
          } else {
            applyTheme(sec, true);
          }
        },
        onEnterBack: () => {
          if (sec.id === 'featured' && wheelActive && scenes[currentActiveIdx]) {
            applyTheme(scenes[currentActiveIdx], true);
          } else {
            applyTheme(sec, true);
          }
        },
      });
    });
  }

  // Wheel pills click navigation
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const idx = Number(pill.dataset.wheelIdx || 0);
      const y = getWheelStopY(idx);
      if (lenis) {
        lenis.scrollTo(y, { duration: 0.9 });
      } else {
        window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    });
  });

  // Mouse click-and-drag scrolling on .featured-pin
  if (pin && !prefersReduced) {
    let pinMoved = false;
    let startY = 0;
    let lastY = 0;
    let dragVel = 0;
    const INTERACTIVE_SEL =
      'a, button, input, textarea, select, label, canvas, svg, .pilot-arena, .wds-map, .conduit-monitors, .ser-form, .nn-controls';

    pin.addEventListener('pointerdown', (e) => {
      cancelMagneticSnap();
      if (!wheelActive || e.button !== 0) return;
      if (e.target instanceof Element && e.target.closest(INTERACTIVE_SEL)) return;
      isPinDragging = true;
      pinMoved = false;
      startY = e.clientY;
      lastY = e.clientY;
      dragVel = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isPinDragging) return;
      if (!pinMoved && Math.abs(e.clientY - startY) > 3) {
        pinMoved = true;
        document.body.classList.add('wheel-dragging');
      }
      if (!pinMoved) return;
      const dy = e.clientY - lastY;
      lastY = e.clientY;
      const deltaScroll = -dy * 1.35;
      dragVel = deltaScroll;
      const minY = metrics.runwayTop;
      const maxY = metrics.runwayTop + metrics.runwayTravel;
      const nextY = Math.max(minY, Math.min(maxY, window.scrollY + deltaScroll));
      if (lenis) {
        lenis.scrollTo(nextY, { immediate: true });
      } else {
        window.scrollTo(0, nextY);
      }
    });

    const endPinDrag = () => {
      if (!isPinDragging) return;
      isPinDragging = false;
      document.body.classList.remove('wheel-dragging');
      if (pinMoved && Math.abs(dragVel) > 2) {
        const minY = metrics.runwayTop;
        const maxY = metrics.runwayTop + metrics.runwayTravel;
        let glideY = Math.max(minY, Math.min(maxY, Math.round(window.scrollY + dragVel * 6)));
        const gp = getTargetP(glideY);
        const nearest = Math.round(gp);
        if (Math.abs(gp - nearest) < 0.28) {
          glideY = getWheelStopY(nearest);
        }
        if (lenis) {
          lenis.scrollTo(glideY, { duration: 0.45 });
        } else {
          window.scrollTo({ top: glideY, behavior: 'smooth' });
        }
      } else if (pinMoved) {
        scheduleMagneticSnap();
      }
    };
    window.addEventListener('pointerup', endPinDrag);
    window.addEventListener('pointercancel', endPinDrag);
  }

  // Custom scrollbar drag & track click
  if (track && thumb) {
    let dragOffset = 0;
    const scrollToRatio = (ratio) => {
      const targetY = Math.max(0, Math.min(1, ratio)) * metrics.maxScroll;
      if (lenis) {
        lenis.scrollTo(targetY, { immediate: true });
      } else {
        window.scrollTo(0, targetY);
      }
    };

    thumb.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      scrollbarDragging = true;
      track.classList.add('is-dragging', 'is-active');
      clearTimeout(hideScrollTimer);
      dragOffset = e.clientY - thumb.getBoundingClientRect().top;
      thumb.setPointerCapture?.(e.pointerId);
    });

    window.addEventListener('pointermove', (e) => {
      if (!scrollbarDragging) return;
      const trackRect = track.getBoundingClientRect();
      const travel = Math.max(1, metrics.thumbTravel);
      const y = e.clientY - trackRect.top - dragOffset;
      scrollToRatio(y / travel);
    });

    const stopThumbDrag = () => {
      if (!scrollbarDragging) return;
      scrollbarDragging = false;
      track.classList.remove('is-dragging');
      flashScrollbar();
    };
    window.addEventListener('pointerup', stopThumbDrag);
    window.addEventListener('pointercancel', stopThumbDrag);

    track.addEventListener('pointerdown', (e) => {
      if (e.target === thumb) return;
      const trackRect = track.getBoundingClientRect();
      const y = e.clientY - trackRect.top - metrics.thumbHeight / 2;
      scrollToRatio(y / Math.max(1, metrics.thumbTravel));
      flashScrollbar();
    });
  }

  window.addEventListener('wheel', cancelMagneticSnap, { passive: true });
  window.addEventListener('touchstart', cancelMagneticSnap, { passive: true });
  window.addEventListener('keydown', cancelMagneticSnap, { passive: true });

  window.addEventListener(
    'scroll',
    () => {
      flashScrollbar();
      scheduleScrollTick();
      scheduleMagneticSnap();
    },
    { passive: true },
  );

  if (lenis) {
    lenis.on('scroll', () => {
      flashScrollbar();
      scheduleScrollTick();
      scheduleMagneticSnap();
    });
  }

  window.addEventListener('resize', () => {
    syncWheelMode();
    ScrollTrigger.refresh();
  });

  if ('ResizeObserver' in window) {
    let roRaf = 0;
    const ro = new ResizeObserver(() => {
      if (!roRaf) {
        roRaf = requestAnimationFrame(() => {
          roRaf = 0;
          refreshMetrics();
          runScrollTick();
        });
      }
    });
    ro.observe(document.documentElement);
  }

  if (!prefersReduced) {
    initSplitHeadlines();
    initMagneticButtons();
    initCardTilt();
    initProjectMarquee(lenis);
    initFooterCurve();
  }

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

function initProjectMarquee(lenis) {
  const band = document.querySelector('.project-marquee');
  const track = document.getElementById('project-marquee-track');
  if (!band || !track) return;

  const originals = [...track.children];
  originals.forEach((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    if (clone.tagName === 'A') clone.setAttribute('tabindex', '-1');
    track.append(clone);
  });

  let x = 0;
  let dir = -1;
  let paused = false;
  let inView = true;
  let prevScrollY = window.scrollY;
  let halfWidth = Math.max(1, track.scrollWidth / 2);

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    obs.observe(band);
  }

  const updateHalf = () => {
    halfWidth = Math.max(1, track.scrollWidth / 2);
  };
  window.addEventListener('resize', updateHalf);
  if (document.fonts?.ready) document.fonts.ready.then(updateHalf);

  band.addEventListener('pointerenter', () => {
    paused = true;
  });
  band.addEventListener('pointerleave', () => {
    paused = false;
  });

  let lastTime = gsap.ticker.time;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - lastTime));
    lastTime = time;
    if (paused || !inView) return;

    const currentScrollY = window.scrollY;
    const rawVel = lenis ? lenis.velocity : (currentScrollY - prevScrollY) * 1.4;
    prevScrollY = currentScrollY;

    if (rawVel > 0.25) dir = -1;
    else if (rawVel < -0.25) dir = 1;

    const step = dir * (40 * dt + Math.min(60, Math.abs(rawVel) * 0.6));
    x += step;
    if (x <= -halfWidth) x += halfWidth;
    else if (x > 0) x -= halfWidth;

    track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
  });
}

function initFooterCurve() {
  const curveSpan = document.querySelector('.footer-curve span');
  const footer = document.querySelector('.site-footer');
  if (!curveSpan || !footer) return;

  gsap.fromTo(
    curveSpan,
    { height: '200%' },
    {
      height: '0%',
      ease: 'none',
      scrollTrigger: {
        trigger: '.footer-curve',
        start: 'top bottom',
        endTrigger: footer,
        end: 'top 40%',
        scrub: true,
      },
    },
  );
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
