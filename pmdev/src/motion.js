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
      duration: 1.2,
      wheelMultiplier: 0.72,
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
    const isLight = section.dataset.theme === 'light';

    document.body.classList.toggle('is-light-chapter', isLight);
    document.documentElement.style.setProperty('--scroll-accent', accent);
    document.body.style.color = fg;

    if (pageBackdrop) {
      pageBackdrop.style.transition = animate && !prefersReduced ? 'background-color 0.55s ease' : 'none';
      pageBackdrop.style.backgroundColor = bg;
    }
  }

  function setWheelColors(bgRgb, accentRgb) {
    document.body.classList.remove('is-light-chapter');
    document.body.style.color = '#F5F2EB';
    if (pageBackdrop && bgRgb !== lastBgRgb) {
      lastBgRgb = bgRgb;
      pageBackdrop.style.transition = 'none';
      pageBackdrop.style.backgroundColor = bgRgb;
    }
    if (accentRgb !== lastAccentRgb) {
      lastAccentRgb = accentRgb;
      document.documentElement.style.setProperty('--scroll-accent', accentRgb);
      if (featuredSection) {
        featuredSection.style.setProperty('--section-accent', accentRgb);
      }
    }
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
  let targetP = 0;
  let smoothP = 0;
  let currentActiveIdx = 0;
  let isPinDragging = false;
  let lastScrolledCollapsed = null;
  let hideScrollTimer = 0;
  let scrollbarDragging = false;
  let scrollRafId = 0;
  let lastBgRgb = '';
  let lastAccentRgb = '';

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

    const clampedP = Math.max(0, Math.min(scenes.length - 1, p));
    const base = Math.min(scenes.length - 1, Math.floor(clampedP));
    const frac = clampedP - base;
    const eased = frac * frac * (3 - 2 * frac);

    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      if (i === base) {
        const scale = 1 - eased * 0.075;
        const yOffsetPx = -eased * 28;
        const isActive = frac < 0.5;
        scene.style.visibility = 'visible';
        scene.style.opacity = '1';
        scene.style.zIndex = '5';
        scene.style.transform = `translate3d(0, calc(-50% + ${yOffsetPx.toFixed(1)}px), 0) scale(${scale.toFixed(4)})`;
        scene.style.setProperty('--wheel-dim', (eased * 0.52).toFixed(3));
        scene.classList.toggle('is-wheel-active', isActive);
      } else if (i === base + 1 && frac > 0.004) {
        const enterVh = (1 - eased) * 108;
        const scale = 0.96 + eased * 0.04;
        const isActive = frac >= 0.5;
        scene.style.visibility = 'visible';
        scene.style.opacity = '1';
        scene.style.zIndex = '10';
        scene.style.transform = `translate3d(0, calc(-50% + ${enterVh.toFixed(2)}vh), 0) scale(${scale.toFixed(4)})`;
        scene.style.setProperty('--wheel-dim', '0');
        scene.classList.toggle('is-wheel-active', isActive);
      } else {
        scene.style.visibility = 'hidden';
        scene.style.zIndex = '0';
        scene.classList.remove('is-wheel-active');
      }
    }

    currentActiveIdx = Math.max(0, Math.min(scenes.length - 1, Math.round(clampedP)));
    pills.forEach((pill, i) => pill.classList.toggle('is-active', i === currentActiveIdx));

    if (wheelCounterEl) {
      wheelCounterEl.textContent = `${String(currentActiveIdx + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    }
    if (wheelProgressFill) {
      const norm = clampedP / Math.max(1, scenes.length - 1);
      wheelProgressFill.style.setProperty('--wheel-progress', norm.toFixed(4));
    }

    // Continuous smoothstep backdrop & accent color interpolation inside Featured runway
    const inRunwayView =
      sy >= metrics.runwayTop - metrics.winHeight * 0.35 &&
      sy <= metrics.runwayTop + metrics.runwayHeight - metrics.winHeight * 0.65;
    if (inRunwayView && sceneColors.length) {
      const i0 = Math.max(0, Math.min(sceneColors.length - 1, base));
      const i1 = Math.max(0, Math.min(sceneColors.length - 1, Math.ceil(clampedP)));
      const bgRgb = lerpRgb(sceneColors[i0].bg, sceneColors[i1].bg, eased);
      const accentRgb = lerpRgb(sceneColors[i0].accent, sceneColors[i1].accent, eased);
      setWheelColors(bgRgb, accentRgb);
    } else {
      lastBgRgb = '';
      lastAccentRgb = '';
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

    // 4. Update momentum target for silky Featured scrubbing
    if (wheelActive) {
      targetP = getTargetP(sy);
    }
  }

  let lastWheelTime = gsap.ticker.time;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - lastWheelTime));
    lastWheelTime = time;
    if (!wheelActive || !runway || !scenes.length) return;
    const diff = targetP - smoothP;
    if (Math.abs(diff) <= 0.0005) return;
    if (Math.abs(diff) < 0.0012) {
      smoothP = targetP;
    } else {
      smoothP += diff * (1 - Math.exp(-18 * dt));
    }
    renderWheelAt(smoothP, window.scrollY);
  });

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
    runScrollTick();
    if (wheelActive) renderWheelAt(smoothP, window.scrollY);
  }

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
      window.__sfx?.playTick();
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
      } else if (pinMoved && !window.__disableWheelSnap) {
        const tp = getTargetP(window.scrollY);
        const nearest = Math.round(tp);
        if (Math.abs(tp - nearest) < 0.28) {
          const snapY = getWheelStopY(nearest);
          if (lenis) {
            lenis.scrollTo(snapY, { duration: 0.35 });
          } else {
            window.scrollTo({ top: snapY, behavior: 'smooth' });
          }
        }
      }
    };
    window.addEventListener('pointerup', endPinDrag);
    window.addEventListener('pointercancel', endPinDrag);

    // Card-zone vs outer-edge wheel bypass in #featured
    const featuredScenesEl = runway?.querySelector('.featured-scenes');
    const featuredIntroEl = runway?.querySelector('.featured-intro');
    let edgeSkipUntil = 0;

    window.addEventListener(
      'wheel',
      (e) => {
        if (!wheelActive || prefersReduced || !runway || !featuredScenesEl || Math.abs(e.deltaY) < 4) return;
        if (
          document.body.classList.contains('drawer-open') ||
          document.getElementById('palette-backdrop')?.classList.contains('is-open') ||
          document.getElementById('project-drawer-backdrop')?.classList.contains('is-open')
        ) {
          return;
        }
        const sy = window.scrollY;
        if (sy < metrics.runwayTop - 40 || sy > metrics.runwayTop + metrics.runwayTravel + 40) return;

        const scenesRect = featuredScenesEl.getBoundingClientRect();
        const activeRect = scenes[currentActiveIdx]?.getBoundingClientRect() || scenesRect;
        const introRect = featuredIntroEl?.getBoundingClientRect() || scenesRect;
        const sideGutter = Math.min(scenesRect.left, window.innerWidth - scenesRect.right);
        const radX = Math.min(28, Math.max(12, sideGutter * 0.28));
        const zoneLeft = scenesRect.left - radX;
        const zoneRight = scenesRect.right + radX;
        const zoneTop = Math.min(introRect.top, activeRect.top) - 18;
        const zoneBottom = Math.max(activeRect.bottom, scenesRect.bottom) + 28;

        if (e.clientX >= zoneLeft && e.clientX <= zoneRight && e.clientY >= zoneTop && e.clientY <= zoneBottom) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();

        const now = performance.now();
        if (now < edgeSkipUntil) return;
        edgeSkipUntil = now + 750;

        let dest = sy;
        if (e.deltaY > 0) {
          const nowEl = document.getElementById('now');
          dest = nowEl
            ? Math.max(metrics.runwayTop + metrics.runwayHeight - 40, nowEl.getBoundingClientRect().top + sy - 24)
            : metrics.runwayTop + metrics.runwayHeight;
        } else {
          const termEl = document.getElementById('terminal');
          dest = termEl
            ? Math.max(0, termEl.getBoundingClientRect().top + sy - 80)
            : Math.max(0, metrics.runwayTop - window.innerHeight);
        }

        if (lenis) {
          lenis.scrollTo(dest, { duration: 0.75 });
        } else {
          window.scrollTo({ top: dest, behavior: 'smooth' });
        }
      },
      { passive: false, capture: true },
    );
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

  window.addEventListener(
    'scroll',
    () => {
      flashScrollbar();
      scheduleScrollTick();
    },
    { passive: true },
  );

  if (lenis) {
    lenis.on('scroll', () => {
      flashScrollbar();
      scheduleScrollTick();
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
    initProjectMarquee(lenis);
    initGalleryParallax();
    initFooterCurve();
  }

  initActiveNavLinks();
}

function initSplitHeadlines() {
  const headings = [...document.querySelectorAll('[data-split]')];
  const sectionTweens = [];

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
        if (node.tagName === 'BR') {
          heading.append(document.createElement('br'));
        } else {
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
      const tw = gsap.fromTo(
        inners,
        { yPercent: 110, opacity: 1 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.62,
          stagger: 0.032,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: heading,
            start: 'top 95%',
            once: true,
          },
        },
      );
      sectionTweens.push(tw);
    }
  });

  window.__completeHeadings = () => {
    sectionTweens.forEach((tw) => {
      if (tw.progress() < 1) tw.progress(1);
    });
  };
}

function initMagneticButtons() {
  const buttons = [...document.querySelectorAll('.btn-magnetic')];
  buttons.forEach((btn) => {
    const inner = btn.querySelector('.btn-liquid-label, .fab-menu-lines');
    const isOrb = btn.classList.contains('footer-cta');
    const strength = isOrb ? 0.34 : 0.24;

    const xTo = gsap.quickTo(btn, 'x', { duration: 0.72, ease: 'elastic.out(1, 0.35)' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.72, ease: 'elastic.out(1, 0.35)' });
    const innerX = inner ? gsap.quickTo(inner, 'x', { duration: 0.72, ease: 'elastic.out(1, 0.35)' }) : null;
    const innerY = inner ? gsap.quickTo(inner, 'y', { duration: 0.72, ease: 'elastic.out(1, 0.35)' }) : null;

    const fill = btn.classList.contains('btn-liquid') ? btn.querySelector('.btn-liquid-fill') : null;

    btn.addEventListener('pointerenter', () => {
      if (fill) {
        gsap.killTweensOf(fill);
        gsap.fromTo(fill, { top: '100%' }, { top: '-35%', duration: 0.42, ease: 'power3.out' });
      }
    });

    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      xTo(dx);
      yTo(dy);
      innerX?.(dx * 0.45);
      innerY?.(dy * 0.45);
    });

    const resetBtn = () => {
      xTo(0);
      yTo(0);
      innerX?.(0);
      innerY?.(0);
      if (fill) {
        gsap.killTweensOf(fill);
        gsap.to(fill, {
          top: '-220%',
          duration: 0.34,
          ease: 'power2.in',
          onComplete: () => gsap.set(fill, { top: '100%' }),
        });
      }
    };

    btn.addEventListener('pointerleave', resetBtn);
    btn.addEventListener('pointercancel', resetBtn);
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
  let hovered = false;
  let wheelVel = 0;
  let inView = true;
  let prevScrollY = window.scrollY;
  let smoothVel = 0;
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
    hovered = true;
  });
  band.addEventListener('pointerleave', () => {
    hovered = false;
  });

  band.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const scale = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? 240 : 1;
      const impulse = delta * scale;
      wheelVel = Math.max(-2400, Math.min(2400, wheelVel - impulse * 5.2));
    },
    { passive: false },
  );

  let lastTime = gsap.ticker.time;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - lastTime));
    lastTime = time;
    if (!inView) return;

    const currentScrollY = window.scrollY;
    if (hovered) {
      x += wheelVel * dt;
      wheelVel *= Math.exp(-5.5 * dt);
      if (Math.abs(wheelVel) < 0.8) wheelVel = 0;
      while (x <= -halfWidth) x += halfWidth;
      while (x > 0) x -= halfWidth;
      prevScrollY = currentScrollY;
      const skew = Math.max(-4.5, Math.min(4.5, wheelVel * 0.0025));
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      return;
    }

    const rawVel = lenis ? lenis.velocity : (currentScrollY - prevScrollY) * 1.4;
    prevScrollY = currentScrollY;

    if (rawVel > 0.25) dir = -1;
    else if (rawVel < -0.25) dir = 1;

    smoothVel += (Math.min(72, Math.abs(rawVel) * 0.7) - smoothVel) * Math.min(1, dt * 8);
    const step = dir * (44 * dt + smoothVel * dt * 4.5);
    x += step + wheelVel * dt;
    wheelVel *= Math.exp(-6 * dt);
    if (Math.abs(wheelVel) < 0.8) wheelVel = 0;
    while (x <= -halfWidth) x += halfWidth;
    while (x > 0) x -= halfWidth;

    const signedVel = Math.max(-4.5, Math.min(4.5, rawVel * 0.16));
    track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${(-signedVel).toFixed(2)}deg)`;
  });
}

function initGalleryParallax() {
  const rows = [...document.querySelectorAll('.gallery-row[data-gallery-dir]')];
  if (!rows.length) return;
  rows.forEach((row) => {
    const dir = Number(row.dataset.galleryDir || 1);
    gsap.fromTo(
      row,
      { x: -dir * 72 },
      {
        x: dir * 72,
        ease: 'none',
        scrollTrigger: {
          trigger: '.gallery-section',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      },
    );
  });
}

function initFooterCurve() {
  const curves = [...document.querySelectorAll('.footer-curve, .chapter-curve')];
  curves.forEach((curve) => {
    const span = curve.querySelector('span');
    if (!span) return;
    gsap.fromTo(
      span,
      { scaleY: 1 },
      {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: curve,
          start: 'top bottom',
          end: 'bottom 30%',
          scrub: true,
        },
      },
    );
  });

  const footer = document.querySelector('.site-footer');
  const orbWrap = document.querySelector('.footer-cta-wrap');
  if (footer && orbWrap) {
    gsap.fromTo(
      orbWrap,
      { x: -100 },
      {
        x: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top 90%',
          end: 'top 25%',
          scrub: true,
        },
      },
    );
  }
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
