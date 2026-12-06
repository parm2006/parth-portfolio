import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { runtime, exposeForWebdriver } from './runtime.js';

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

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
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
  const wheelNav = document.querySelector('.featured-wheel-nav');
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
    runtime.lenis = lenis;
    exposeForWebdriver('__lenis', lenis);

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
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
    runwayEnd: 1,
    termTop: 900,
    timelineTop: 0,
    timelineHeight: 1,
  };

  let wheelActive = false;
  let isMobileWheel = window.innerWidth <= 1023;
  let mobileIdx = 0;
  let lastScrolledPillIdx = -1;
  let lastMobileSwitchAt = 0;
  let prevMobileSy = window.scrollY;
  let wasInsideFeatured = false;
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
  let lastIsLight = null;
  let bgStops = [];

  function applyInterpolatedTheme(bgRgb, accentRgb, light) {
    const isLight = light >= 0.46;
    if (bgRgb === lastBgRgb && accentRgb === lastAccentRgb && isLight === lastIsLight) return;

    const rootStyle = document.documentElement.style;
    if (bgRgb !== lastBgRgb) {
      lastBgRgb = bgRgb;
      if (pageBackdrop) {
        pageBackdrop.style.transition = 'none';
        pageBackdrop.style.backgroundColor = bgRgb;
      }
      rootStyle.setProperty('--page-bg', bgRgb);
    }

    if (accentRgb !== lastAccentRgb) {
      lastAccentRgb = accentRgb;
      rootStyle.setProperty('--scroll-accent', accentRgb);
      if (featuredSection) {
        featuredSection.style.setProperty('--section-accent', accentRgb);
      }
    }

    if (isLight !== lastIsLight) {
      lastIsLight = isLight;
      const inkHex = isLight ? '#14151A' : '#F5F2EB';
      rootStyle.setProperty('--page-ink', inkHex);
      rootStyle.setProperty('--page-muted', isLight ? '#3D404B' : '#D2CEE0');
      rootStyle.setProperty('--page-border', isLight ? 'rgba(20, 21, 26, 0.16)' : 'rgba(245, 242, 235, 0.16)');
      rootStyle.setProperty('--page-accent-blue', isLight ? '#2541FF' : '#7AB4FF');
      document.body.style.color = inkHex;
      document.body.classList.toggle('is-light-chapter', isLight);
    }
  }

  function updateBackdropForScroll(sy, wheelP = 0) {
    const cutoffHz =
      sy < metrics.termTop - metrics.winHeight * 0.35
        ? 1100
        : sy <= metrics.runwayEnd - metrics.winHeight * 0.2
          ? 480
          : 850;
    runtime.sfx?.setSectionFilter(cutoffHz);

    if (wheelActive && sceneColors.length) {
      const inFeaturedBand = isMobileWheel
        ? sy >= metrics.runwayTop - 4 && sy <= metrics.runwayTop + Math.max(0, metrics.runwayHeight - metrics.winHeight) + 24
        : sy >= metrics.runwayTop && sy <= metrics.runwayTop + metrics.runwayTravel;
      if (inFeaturedBand) {
        const clampedP = Math.max(0, Math.min(sceneColors.length - 1, wheelP));
        const base = Math.min(sceneColors.length - 1, Math.floor(clampedP));
        const next = Math.min(sceneColors.length - 1, Math.ceil(clampedP));
        const eased = smoothstep(clampedP - base);
        const bgRgb = lerpRgb(sceneColors[base].bg, sceneColors[next].bg, eased);
        const accentRgb = lerpRgb(sceneColors[base].accent, sceneColors[next].accent, eased);
        applyInterpolatedTheme(bgRgb, accentRgb, 0);
        return;
      }
    }

    if (!bgStops.length) return;
    if (sy <= bgStops[0].y) {
      const s = bgStops[0];
      applyInterpolatedTheme(`rgb(${s.bg[0]}, ${s.bg[1]}, ${s.bg[2]})`, `rgb(${s.accent[0]}, ${s.accent[1]}, ${s.accent[2]})`, s.light);
      return;
    }
    const lastStop = bgStops[bgStops.length - 1];
    if (sy >= lastStop.y) {
      applyInterpolatedTheme(
        `rgb(${lastStop.bg[0]}, ${lastStop.bg[1]}, ${lastStop.bg[2]})`,
        `rgb(${lastStop.accent[0]}, ${lastStop.accent[1]}, ${lastStop.accent[2]})`,
        lastStop.light,
      );
      return;
    }

    let i = 0;
    while (i < bgStops.length - 2 && sy > bgStops[i + 1].y) {
      i += 1;
    }
    const a = bgStops[i];
    const b = bgStops[i + 1];
    const span = Math.max(1, b.y - a.y);
    const t = smoothstep((sy - a.y) / span);
    const bgRgb = lerpRgb(a.bg, b.bg, t);
    const accentRgb = lerpRgb(a.accent, b.accent, t);
    const light = a.light + (b.light - a.light) * t;
    applyInterpolatedTheme(bgRgb, accentRgb, light);
  }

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

    const winH = metrics.winHeight;
    const termEl = document.getElementById('terminal');
    const nowEl = document.getElementById('now');
    const timelineEl = document.getElementById('timeline');
    const galleryEl = document.getElementById('gallery');
    const contactEl = document.getElementById('contact');

    const termTop = termEl ? termEl.getBoundingClientRect().top + sy : winH;
    metrics.termTop = termTop;
    metrics.runwayEnd = metrics.runwayTop + metrics.runwayHeight;
    const nowTop = nowEl ? nowEl.getBoundingClientRect().top + sy : metrics.runwayEnd;
    const timelineTop = timelineEl ? timelineEl.getBoundingClientRect().top + sy : nowTop + winH;
    const galleryTop = galleryEl ? galleryEl.getBoundingClientRect().top + sy : timelineTop + winH;
    const contactTop = contactEl ? contactEl.getBoundingClientRect().top + sy : galleryTop + winH;

    const stops = [
      { y: 0, bg: hexToRgb('#06060B'), accent: hexToRgb('#F5F2EB'), light: 0 },
      { y: Math.max(1, termTop - winH * 0.45), bg: hexToRgb('#0B0B14'), accent: hexToRgb('#5AC8FA'), light: 0 },
    ];

    let startLightY = metrics.runwayTop + metrics.runwayTravel;
    if (wheelActive && isMobileWheel && runway && sceneColors.length) {
      const activeColor = sceneColors[mobileIdx] || sceneColors[0];
      const mobileEndY = Math.max(metrics.runwayTop + 1, metrics.runwayTop + metrics.runwayHeight - winH);
      stops.push({ y: metrics.runwayTop, bg: activeColor.bg, accent: activeColor.accent, light: 0 });
      stops.push({ y: mobileEndY, bg: activeColor.bg, accent: activeColor.accent, light: 0 });
      startLightY = mobileEndY;
    } else if (wheelActive && runway && sceneColors.length) {
      stops.push({ y: metrics.runwayTop, bg: sceneColors[0].bg, accent: sceneColors[0].accent, light: 0 });
      stops.push({
        y: metrics.runwayTop + metrics.runwayTravel,
        bg: sceneColors[sceneColors.length - 1].bg,
        accent: sceneColors[sceneColors.length - 1].accent,
        light: 0,
      });
      startLightY = metrics.runwayTop + metrics.runwayTravel;
    } else if (scenes.length) {
      scenes.forEach((s, idx) => {
        const sr = s.getBoundingClientRect();
        stops.push({
          y: Math.max(stops[stops.length - 1].y + 1, sr.top + sy - winH * 0.35),
          bg: sceneColors[idx].bg,
          accent: sceneColors[idx].accent,
          light: 0,
        });
      });
      const lastRect = scenes[scenes.length - 1].getBoundingClientRect();
      startLightY = Math.max(stops[stops.length - 1].y, lastRect.bottom + sy - winH * 0.65);
    }

    const endLightY = Math.max(startLightY + 120, nowTop - winH * 0.12);
    const startDarkY = Math.max(endLightY + 60, timelineTop - winH * 0.72);
    const endDarkY = Math.max(startDarkY + 120, timelineTop - winH * 0.08);
    const galY = Math.max(endDarkY + 60, galleryTop - winH * 0.45);
    const conY = Math.max(galY + 60, contactTop - winH * 0.45);

    stops.push({ y: endLightY, bg: hexToRgb('#EAE9E4'), accent: hexToRgb('#2541FF'), light: 1 });
    stops.push({ y: startDarkY, bg: hexToRgb('#EAE9E4'), accent: hexToRgb('#2541FF'), light: 1 });
    stops.push({ y: endDarkY, bg: hexToRgb('#141219'), accent: hexToRgb('#FF5A36'), light: 0 });
    stops.push({ y: galY, bg: hexToRgb('#0F0F16'), accent: hexToRgb('#C6F432'), light: 0 });
    stops.push({ y: conY, bg: hexToRgb('#08080D'), accent: hexToRgb('#C6F432'), light: 0 });

    bgStops = stops;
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

    let clampedP = Math.max(0, Math.min(scenes.length - 1, p));
    if (isMobileWheel) {
      clampedP = mobileIdx;
      scenes.forEach((scene, i) => {
        scene.style.transform = '';
        scene.style.opacity = '';
        scene.style.visibility = '';
        scene.style.zIndex = '';
        scene.style.removeProperty('--wheel-dim');
        scene.classList.toggle('is-wheel-active', i === mobileIdx);
      });
    } else {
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
    }

    currentActiveIdx = Math.max(0, Math.min(scenes.length - 1, Math.round(clampedP)));
    pills.forEach((pill, i) => pill.classList.toggle('is-active', i === currentActiveIdx));
    if (isMobileWheel && wheelNav && currentActiveIdx !== lastScrolledPillIdx) {
      lastScrolledPillIdx = currentActiveIdx;
      const activePill = pills[currentActiveIdx];
      if (activePill) {
        const left = Math.max(0, activePill.offsetLeft - (wheelNav.clientWidth - activePill.offsetWidth) / 2);
        wheelNav.scrollTo({ left, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    }

    if (wheelCounterEl) {
      wheelCounterEl.textContent = `${String(currentActiveIdx + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    }
    if (wheelProgressFill) {
      const norm = clampedP / Math.max(1, scenes.length - 1);
      wheelProgressFill.style.setProperty('--wheel-progress', norm.toFixed(4));
    }

    updateBackdropForScroll(sy, clampedP);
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

    // 4. Update momentum target for silky Featured scrubbing & continuous page backdrop morph
    if (wheelActive && !isMobileWheel) {
      targetP = getTargetP(sy);
    } else if (wheelActive && isMobileWheel && featuredSection && scenes.length > 1) {
      const rect = featuredSection.getBoundingClientRect();
      const vh = window.innerHeight || metrics.winHeight || 844;
      const now = performance.now();
      const canCatch = now > (runtime.suppressFeaturedCatchUntil || 0) && now - lastMobileSwitchAt > 650;
      if (canCatch && wasInsideFeatured) {
        if (sy > prevMobileSy && mobileIdx < scenes.length - 1 && rect.bottom < vh - 56) {
          goToMobileCard(mobileIdx + 1, { direction: 1, align: true });
          return;
        }
        if (sy < prevMobileSy && mobileIdx > 0 && rect.top > 56) {
          goToMobileCard(mobileIdx - 1, { direction: -1, align: true });
          return;
        }
      }
      wasInsideFeatured = rect.top <= vh * 0.25 && rect.bottom >= vh * 0.75;
      prevMobileSy = sy;
    }
    updateBackdropForScroll(sy, smoothP);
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

  function goToMobileCard(nextIdx, { direction = 0, align = true, immediate = false } = {}) {
    if (!scenes.length) return;
    const clamped = Math.max(0, Math.min(scenes.length - 1, nextIdx));
    mobileIdx = clamped;
    targetP = mobileIdx;
    smoothP = mobileIdx;
    lastMobileSwitchAt = performance.now();

    renderWheelAt(mobileIdx, window.scrollY);
    refreshMetrics();

    if (align && runway) {
      const targetY = Math.round(metrics.runwayTop);
      if (lenis) {
        lenis.scrollTo(targetY, { immediate: true });
      } else {
        window.scrollTo(0, targetY);
      }
      prevMobileSy = window.scrollY;
      wasInsideFeatured = true;
    }

    if (!immediate && !prefersReduced && direction !== 0) {
      const activeScene = scenes[mobileIdx];
      gsap.killTweensOf(activeScene);
      gsap.fromTo(
        activeScene,
        { y: direction > 0 ? 44 : -44, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.36, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
    }

    updateBackdropForScroll(window.scrollY, mobileIdx);
  }

  runtime.resetFeaturedToFirst = () => {
    if (isMobileWheel) {
      goToMobileCard(0, { align: false, immediate: true });
    }
  };

  function syncWheelMode() {
    isMobileWheel = window.innerWidth <= 1023;
    const shouldWheel = !prefersReduced && !!runway && scenes.length > 0;
    if (shouldWheel !== wheelActive) {
      wheelActive = shouldWheel;
      document.body.classList.toggle('wheel-active', wheelActive);
      if (!wheelActive) {
        clearWheelSceneStyles();
      }
    }
    if (!isMobileWheel) lastScrolledPillIdx = -1;
    refreshMetrics();
    if (isMobileWheel) {
      mobileIdx = Math.max(0, Math.min(scenes.length - 1, mobileIdx));
      targetP = mobileIdx;
      smoothP = mobileIdx;
    } else {
      targetP = getTargetP(window.scrollY);
      smoothP = targetP;
    }
    runScrollTick();
    if (wheelActive) renderWheelAt(smoothP, window.scrollY);
  }

  runtime.getFeaturedScrollTop = (sceneId) => {
    if (!wheelActive) return null;
    const idx = scenes.findIndex((s) => s.id === sceneId);
    if (idx < 0) return null;
    if (isMobileWheel) {
      goToMobileCard(idx, { align: false, immediate: true });
      return Math.round(metrics.runwayTop);
    }
    return getWheelStopY(idx);
  };
  exposeForWebdriver('__getFeaturedScrollTop', runtime.getFeaturedScrollTop);

  // Initialize wheel & metrics first so ScrollTriggers see final runway height
  syncWheelMode();

  // Wheel pills click navigation
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      runtime.sfx?.playTick();
      const idx = Number(pill.dataset.wheelIdx || 0);
      if (isMobileWheel) {
        const dir = idx > mobileIdx ? 1 : idx < mobileIdx ? -1 : 0;
        goToMobileCard(idx, { direction: dir, align: true });
        return;
      }
      const y = getWheelStopY(idx);
      if (lenis) {
        lenis.scrollTo(y, { duration: 0.9 });
      } else {
        window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    });
  });

  // Mouse click-and-drag scrolling on .featured-pin (desktop only)
  if (pin && !prefersReduced) {
    let pinMoved = false;
    let startY = 0;
    let lastY = 0;
    let dragVel = 0;
    const INTERACTIVE_SEL =
      'a, button, input, textarea, select, label, canvas, svg, .pilot-arena, .wds-map, .conduit-monitors, .ser-form, .nn-controls';

    pin.addEventListener('pointerdown', (e) => {
      if (!wheelActive || isMobileWheel || e.pointerType === 'touch' || e.button !== 0) return;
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
      } else if (pinMoved && !(runtime.disableWheelSnap || (navigator.webdriver && window.__disableWheelSnap))) {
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

    // Mobile/narrow discrete boundary-aware card swipe + scroll-past single-card controller
    if (featuredSection) {
      let tLock = 'idle'; // 'idle' | 'undecided' | 'native' | 'card-next' | 'card-prev'
      let tStartX = 0;
      let tStartY = 0;
      let tDy = 0;
      let tStartedAtTop = false;
      let tStartedAtBottom = false;

      featuredSection.addEventListener(
        'touchstart',
        (e) => {
          if (!wheelActive || !isMobileWheel || e.touches.length !== 1) return;
          if (e.target instanceof Element && e.target.closest('.featured-wheel-nav, .conduit-monitors, input, textarea, select')) {
            tLock = 'idle';
            return;
          }
          const rect = featuredSection.getBoundingClientRect();
          const vh = window.innerHeight || metrics.winHeight || 844;
          tStartedAtBottom = rect.bottom <= vh + 24 && rect.top <= 40;
          tStartedAtTop = rect.top >= -24 && rect.bottom >= vh - 40;
          tStartX = e.touches[0].clientX;
          tStartY = e.touches[0].clientY;
          tDy = 0;
          tLock = 'undecided';
        },
        { passive: true },
      );

      featuredSection.addEventListener(
        'touchmove',
        (e) => {
          if (!wheelActive || !isMobileWheel || e.touches.length !== 1) return;
          if (tLock === 'idle' || tLock === 'native') return;
          const t = e.touches[0];
          const dx = t.clientX - tStartX;
          const dy = t.clientY - tStartY;

          if (tLock === 'undecided' && Math.hypot(dx, dy) > 8) {
            if (Math.abs(dx) >= Math.abs(dy)) {
              tLock = 'native';
              return;
            }
            if (dy < 0 && tStartedAtBottom && mobileIdx < scenes.length - 1) {
              tLock = 'card-next';
            } else if (dy > 0 && tStartedAtTop && mobileIdx > 0) {
              tLock = 'card-prev';
            } else {
              tLock = 'native';
              return;
            }
          }

          if (tLock === 'card-next' || tLock === 'card-prev') {
            e.preventDefault();
            tDy = dy;
          }
        },
        { passive: false },
      );

      const endMobileTouch = () => {
        const now = performance.now();
        if (now - lastMobileSwitchAt > 520) {
          if (tLock === 'card-next' && -tDy >= 34 && mobileIdx < scenes.length - 1) {
            runtime.sfx?.playTick();
            goToMobileCard(mobileIdx + 1, { direction: 1, align: true });
          } else if (tLock === 'card-prev' && tDy >= 34 && mobileIdx > 0) {
            runtime.sfx?.playTick();
            goToMobileCard(mobileIdx - 1, { direction: -1, align: true });
          }
        }
        tLock = 'idle';
        tDy = 0;
      };

      featuredSection.addEventListener('touchend', endMobileTouch, { passive: true });
      featuredSection.addEventListener('touchcancel', endMobileTouch, { passive: true });

      let lastMobileWheelAt = 0;
      featuredSection.addEventListener(
        'wheel',
        (e) => {
          if (!wheelActive || !isMobileWheel) return;
          if (e.target instanceof Element && e.target.closest('.featured-wheel-nav')) return;
          const rect = featuredSection.getBoundingClientRect();
          const vh = window.innerHeight || metrics.winHeight || 844;
          const atBottom = rect.bottom <= vh + 24 && rect.top <= 40;
          const atTop = rect.top >= -24 && rect.bottom >= vh - 40;
          const now = performance.now();

          if (e.deltaY > 12 && atBottom && mobileIdx < scenes.length - 1) {
            e.preventDefault();
            if (now - lastMobileWheelAt > 500) {
              lastMobileWheelAt = now;
              runtime.sfx?.playTick();
              goToMobileCard(mobileIdx + 1, { direction: 1, align: true });
            }
          } else if (e.deltaY < -12 && atTop && mobileIdx > 0) {
            e.preventDefault();
            if (now - lastMobileWheelAt > 500) {
              lastMobileWheelAt = now;
              runtime.sfx?.playTick();
              goToMobileCard(mobileIdx - 1, { direction: -1, align: true });
            }
          }
        },
        { passive: false },
      );
    }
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

  initFooterSlider();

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
      if (runtime.preloaderDone) {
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

  runtime.completeHeadings = () => {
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

  band.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = true;
  });
  band.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = false;
  });

  let dragging = false;
  let dragLocked = 'idle'; // 'idle' | 'undecided' | 'horiz' | 'vert'
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let dragVel = 0;
  let suppressClickUntil = 0;

  band.addEventListener(
    'click',
    (e) => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );

  band.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) {
        dragLocked = 'idle';
        dragging = false;
        band.classList.remove('is-dragging');
        return;
      }
      const t = e.touches[0];
      startX = lastX = t.clientX;
      startY = t.clientY;
      lastMoveTime = performance.now();
      dragVel = 0;
      dragLocked = 'undecided';
    },
    { passive: true },
  );

  band.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 1 || dragLocked === 'idle' || dragLocked === 'vert') return;
      const t = e.touches[0];
      const totalDx = t.clientX - startX;
      const totalDy = t.clientY - startY;

      if (dragLocked === 'undecided' && Math.hypot(totalDx, totalDy) > 6) {
        if (Math.abs(totalDx) > Math.abs(totalDy) * 1.1) {
          dragLocked = 'horiz';
          dragging = true;
          band.classList.add('is-dragging');
          lastX = t.clientX;
          lastMoveTime = performance.now();
        } else {
          dragLocked = 'vert';
          return;
        }
      }

      if (dragLocked === 'horiz') {
        e.preventDefault();
        const now = performance.now();
        const dtMs = Math.max(8, now - lastMoveTime);
        const dx = t.clientX - lastX;
        x += dx;
        while (x <= -halfWidth) x += halfWidth;
        while (x > 0) x -= halfWidth;
        dragVel = Math.max(-2400, Math.min(2400, (dx / dtMs) * 1000));
        if (Math.abs(dx) > 0.5) dir = dx > 0 ? 1 : -1;
        lastX = t.clientX;
        lastMoveTime = now;
      }
    },
    { passive: false },
  );

  const endMarqueeTouch = () => {
    if (dragging) {
      dragging = false;
      band.classList.remove('is-dragging');
      wheelVel = dragVel * 0.9;
      suppressClickUntil = performance.now() + 260;
    }
    dragLocked = 'idle';
  };
  band.addEventListener('touchend', endMarqueeTouch, { passive: true });
  band.addEventListener('touchcancel', endMarqueeTouch, { passive: true });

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
    if (dragging) {
      prevScrollY = currentScrollY;
      const skew = Math.max(-4.5, Math.min(4.5, dragVel * 0.002));
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      return;
    }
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

function initFooterSlider() {
  const band = document.getElementById('footer-slider-band');
  const orbWrap = document.getElementById('footer-cta-wrap');
  const orb = document.getElementById('footer-cta-orb');
  const ruleFill = document.getElementById('footer-rule-fill');
  const hint = document.getElementById('footer-slide-hint');
  if (!band || !orbWrap || !orb) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = orb.querySelector('.btn-liquid-label');
  const defaultHtml = label ? label.innerHTML : '';

  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let maxTravel = 180;
  let currentDx = 0;
  let readyFired = false;
  let keyboardOpen = false;
  let resetLabelTimer = 0;

  const setProgress = (dx) => {
    currentDx = Math.max(0, Math.min(maxTravel, dx));
    const progress = maxTravel > 0 ? currentDx / maxTravel : 0;
    gsap.set(orbWrap, { x: currentDx });
    if (ruleFill) ruleFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    if (hint) hint.style.opacity = String(Math.max(0, 1 - progress * 1.6));
    const isReady = progress >= 0.72;
    orb.classList.toggle('is-ready', isReady);
    if (isReady && !readyFired) {
      readyFired = true;
      runtime.sfx?.playTick();
    } else if (!isReady) {
      readyFired = false;
    }
    return progress;
  };

  const resetSlider = (immediate = false) => {
    readyFired = false;
    orb.classList.remove('is-dragging', 'is-ready');
    if (immediate || prefersReduced) {
      gsap.set(orbWrap, { x: 0 });
      if (ruleFill) ruleFill.style.transform = 'scaleX(0)';
      if (hint) hint.style.opacity = '1';
      return;
    }
    gsap.to(orbWrap, { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.55)' });
    if (ruleFill) {
      gsap.to(ruleFill, { scaleX: 0, duration: 0.3, ease: 'power2.out' });
    }
    if (hint) hint.style.opacity = '1';
  };

  orb.addEventListener('dragstart', (e) => e.preventDefault());
  orb.addEventListener('click', (e) => {
    if (keyboardOpen) {
      keyboardOpen = false;
      return;
    }
    e.preventDefault();
  });
  orb.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      keyboardOpen = true;
    }
  });

  orb.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    clearTimeout(resetLabelTimer);
    gsap.killTweensOf(orbWrap);
    dragging = true;
    pointerId = e.pointerId;
    maxTravel = Math.max(80, band.clientWidth - orb.offsetWidth);
    startX = e.clientX - currentDx;
    orb.classList.add('is-dragging');
    try {
      orb.setPointerCapture?.(e.pointerId);
    } catch {
      // Synthetic PointerEvents do not register an active pointer id for capture.
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
    setProgress(e.clientX - startX);
  });

  const endSlide = (e) => {
    if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
    dragging = false;
    try {
      orb.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture was not active.
    }
    pointerId = null;
    orb.classList.remove('is-dragging');

    const progress = maxTravel > 0 ? currentDx / maxTravel : 0;
    if (progress >= 0.72) {
      window.open(orb.href, '_blank', 'noopener,noreferrer');
      runtime.sfx?.playPlanet();
      setProgress(maxTravel);
      if (label) label.innerHTML = 'Opened ↗<span class="footer-cta-sub">LinkedIn</span>';
      resetLabelTimer = window.setTimeout(() => {
        if (label) label.innerHTML = defaultHtml;
        currentDx = 0;
        resetSlider(false);
      }, 900);
    } else if (currentDx < 10) {
      currentDx = 0;
      if (prefersReduced) {
        resetSlider(true);
      } else {
        gsap.to(orbWrap, {
          x: 26,
          duration: 0.16,
          ease: 'power2.out',
          onComplete: () => resetSlider(false),
        });
      }
    } else {
      currentDx = 0;
      resetSlider(false);
    }
  };

  window.addEventListener('pointerup', endSlide);
  window.addEventListener('pointercancel', endSlide);
}

function initFooterCurve() {
  const curves = [...document.querySelectorAll('.footer-curve')];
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
