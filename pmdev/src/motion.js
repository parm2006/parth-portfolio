import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { runtime, exposeForWebdriver } from './runtime.js';
import { openEmailOrGmail } from './contact.js';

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
  const timelineLists = [...document.querySelectorAll('.timeline-list')];
  const runway = document.getElementById('featured-runway');
  const pin = runway?.querySelector('.featured-pin');
  const featuredSection = document.getElementById('featured');
  const wheelCounterEl = document.getElementById('wheel-counter');
  const wheelProgressFill = document.getElementById('wheel-progress-fill');
  const wheelNav = document.querySelector('.featured-wheel-nav');
  const scenes = [...document.querySelectorAll('.featured-scenes .scene')];
  const pills = [...document.querySelectorAll('.wheel-pill[data-wheel-idx]')];

  const lenis = null;
  runtime.lenis = null;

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
    timelines: [],
  };

  let wheelActive = false;
  let isMobileWheel = window.innerWidth <= 1023;
  let mobileIdx = 0;
  let lastScrolledPillIdx = -1;
  let lastMobileSwitchAt = 0;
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
    const isLight = light >= 0.38;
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
      if (isMobileWheel) {
        if (sy >= metrics.runwayTop - 4 && sy <= metrics.runwayTop + Math.max(0, metrics.runwayHeight - metrics.winHeight) + 24) {
          applyInterpolatedTheme(
            `rgb(${mobileBgRgb[0]}, ${mobileBgRgb[1]}, ${mobileBgRgb[2]})`,
            `rgb(${mobileAccentRgb[0]}, ${mobileAccentRgb[1]}, ${mobileAccentRgb[2]})`,
            0,
          );
          return;
        }
      } else if (sy >= metrics.runwayTop && sy <= metrics.runwayTop + metrics.runwayTravel) {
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

  let mobileBgRgb = sceneColors[0] ? [...sceneColors[0].bg] : [18, 20, 66];
  let mobileAccentRgb = sceneColors[0] ? [...sceneColors[0].accent] : [198, 244, 50];
  let mobileColorTween = null;

  function setMobileBackdropImmediate(bg, accent) {
    mobileBgRgb = [...bg];
    mobileAccentRgb = [...accent];
    const sy = window.scrollY;
    if (wheelActive && isMobileWheel && sy >= metrics.runwayTop - 4 && sy <= metrics.runwayTop + Math.max(0, metrics.runwayHeight - metrics.winHeight) + 24) {
      applyInterpolatedTheme(`rgb(${mobileBgRgb[0]}, ${mobileBgRgb[1]}, ${mobileBgRgb[2]})`, `rgb(${mobileAccentRgb[0]}, ${mobileAccentRgb[1]}, ${mobileAccentRgb[2]})`, 0);
    }
  }

  function tweenMobileBackdropTo(idx, duration = 0.42) {
    const toColor = sceneColors[idx] || sceneColors[0];
    if (!toColor) return;
    mobileColorTween?.kill();
    mobileColorTween = null;
    if (prefersReduced || duration <= 0) {
      setMobileBackdropImmediate(toColor.bg, toColor.accent);
      return;
    }
    const fromBg = [...mobileBgRgb];
    const fromAccent = [...mobileAccentRgb];
    const state = { t: 0 };
    mobileColorTween = gsap.to(state, {
      t: 1,
      duration,
      ease: 'power2.out',
      onUpdate: () => {
        const p = state.t;
        setMobileBackdropImmediate(
          [
            Math.round(fromBg[0] + (toColor.bg[0] - fromBg[0]) * p),
            Math.round(fromBg[1] + (toColor.bg[1] - fromBg[1]) * p),
            Math.round(fromBg[2] + (toColor.bg[2] - fromBg[2]) * p),
          ],
          [
            Math.round(fromAccent[0] + (toColor.accent[0] - fromAccent[0]) * p),
            Math.round(fromAccent[1] + (toColor.accent[1] - fromAccent[1]) * p),
            Math.round(fromAccent[2] + (toColor.accent[2] - fromAccent[2]) * p),
          ],
        );
      },
      onComplete: () => {
        mobileColorTween = null;
        setMobileBackdropImmediate(toColor.bg, toColor.accent);
      },
    });
  }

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

    metrics.timelines = timelineLists.map((el) => {
      const tb = el.getBoundingClientRect();
      return { el, top: tb.top + sy, height: Math.max(1, tb.height) };
    });

    const winH = metrics.winHeight;
    const researchEl = document.getElementById('research') || document.getElementById('now');
    const projectsEl = document.getElementById('projects');
    const timelineEl = document.getElementById('timeline');
    const contactEl = document.getElementById('contact');

    const researchTop = researchEl ? researchEl.getBoundingClientRect().top + sy : winH;
    metrics.termTop = researchTop;
    metrics.runwayEnd = metrics.runwayTop + metrics.runwayHeight;
    const projectsTop = projectsEl ? projectsEl.getBoundingClientRect().top + sy : metrics.runwayEnd;
    const timelineTop = timelineEl ? timelineEl.getBoundingClientRect().top + sy : projectsTop + winH;
    const contactTop = contactEl ? contactEl.getBoundingClientRect().top + sy : timelineTop + winH;

    const resY = Math.max(1, researchTop - winH * 0.42);
    const stops = [
      { y: 0, bg: hexToRgb('#06060B'), accent: hexToRgb('#F5F2EB'), light: 0 },
      { y: resY, bg: hexToRgb('#140F09'), accent: hexToRgb('#FFB84D'), light: 0 },
    ];

    let startLightY = metrics.runwayTop + metrics.runwayTravel;
    if (wheelActive && isMobileWheel && runway && sceneColors.length) {
      const activeColor = sceneColors[mobileIdx] || sceneColors[0];
      const mobileEndY = Math.max(metrics.runwayTop + 1, metrics.runwayTop + metrics.runwayHeight - winH);
      stops.push({ y: Math.max(resY + 40, metrics.runwayTop), bg: activeColor.bg, accent: activeColor.accent, light: 0 });
      stops.push({ y: mobileEndY, bg: activeColor.bg, accent: activeColor.accent, light: 0 });
      startLightY = mobileEndY;
    } else if (wheelActive && runway && sceneColors.length) {
      stops.push({ y: Math.max(resY + 40, metrics.runwayTop), bg: sceneColors[0].bg, accent: sceneColors[0].accent, light: 0 });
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

    const projY = Math.max(startLightY + 80, projectsTop - winH * 0.35);
    const timeY = Math.max(projY + 60, timelineTop - winH * 0.35);
    const conY = Math.max(timeY + 60, contactTop - winH * 0.45);

    stops.push({ y: projY, bg: hexToRgb('#141219'), accent: hexToRgb('#7AB4FF'), light: 0 });
    stops.push({ y: timeY, bg: hexToRgb('#111015'), accent: hexToRgb('#FF5A36'), light: 0 });
    stops.push({ y: conY, bg: hexToRgb('#06060B'), accent: hexToRgb('#C6F432'), light: 0 });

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
      s.inert = false;
      s.removeAttribute('aria-hidden');
      delete s.dataset.peekSide;
    });
    featuredSection?.style.setProperty('--pill-accent', scenes[0]?.dataset.accent || '#6EB5FF');
    pills.forEach((p, idx) => {
      const active = idx === 0;
      p.classList.toggle('is-active', active);
      if (active) p.setAttribute('aria-current', 'location');
      else p.removeAttribute('aria-current');
    });
    if (wheelCounterEl) wheelCounterEl.textContent = `01 / ${String(scenes.length).padStart(2, '0')}`;
    if (wheelProgressFill) wheelProgressFill.style.setProperty('--wheel-progress', '0');
  }

  function getTargetP(sy) {
    if (!runway || !scenes.length) return 0;
    const progress = Math.max(0, Math.min(1, (sy - metrics.runwayTop) / metrics.runwayTravel));
    return progress * (scenes.length - 1);
  }

  function layoutMobileCarousel(dragPx = 0, animate = false) {
    const n = scenes.length;
    if (!n) return;
    const cardW = Math.max(260, scenes[mobileIdx]?.offsetWidth || (window.innerWidth || 390) - 56);
    const stepPx = cardW * 0.9;
    const dragFrac = dragPx / Math.max(1, cardW);

    for (let i = 0; i < n; i++) {
      const scene = scenes[i];
      let d = i - mobileIdx;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;

      const rel = d + dragFrac;
      const absRel = Math.abs(rel);
      if (i === mobileIdx) {
        delete scene.dataset.peekSide;
        scene.inert = false;
        scene.removeAttribute('aria-hidden');
      } else {
        scene.dataset.peekSide = rel < 0 ? 'left' : 'right';
        scene.inert = true;
        scene.setAttribute('aria-hidden', 'true');
      }
      const tx = rel * stepPx;
      const ty = Math.min(26, absRel * 14);
      const scale = Math.max(0.78, 1 - absRel * 0.1);
      const opacity = absRel > 2.35 ? 0 : Math.max(0.28, 1 - absRel * 0.28);

      scene.style.zIndex = String(Math.max(1, Math.round(20 - absRel * 6)));
      scene.style.visibility = absRel > 2.45 ? 'hidden' : 'visible';

      if (animate && !prefersReduced) {
        gsap.to(scene, {
          x: tx,
          y: ty,
          scale,
          opacity,
          duration: 0.36,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      } else {
        gsap.set(scene, { x: tx, y: ty, scale, opacity });
      }
    }
  }

  function renderWheelAt(p, sy) {
    if (!wheelActive || !runway || !scenes.length) return;

    let clampedP = Math.max(0, Math.min(scenes.length - 1, p));
    if (isMobileWheel) {
      clampedP = mobileIdx;
      scenes.forEach((scene, i) => {
        const isActiveMobile = i === mobileIdx;
        scene.style.removeProperty('--wheel-dim');
        scene.classList.toggle('is-wheel-active', isActiveMobile);
        scene.inert = !isActiveMobile;
        if (isActiveMobile) scene.removeAttribute('aria-hidden');
        else scene.setAttribute('aria-hidden', 'true');
      });
      layoutMobileCarousel(0, false);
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
    featuredSection?.style.setProperty('--pill-accent', scenes[currentActiveIdx]?.dataset.accent || '#6EB5FF');
    pills.forEach((pill, i) => {
      const active = i === currentActiveIdx;
      pill.classList.toggle('is-active', active);
      if (active) pill.setAttribute('aria-current', 'location');
      else pill.removeAttribute('aria-current');
    });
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

  const allNavLinks = [...document.querySelectorAll('.nav-links a')];
  const scrollNavLinks = allNavLinks.filter((link) => (link.getAttribute('href') || '').startsWith('#'));
  const scrollNavTargets = scrollNavLinks
    .map((link) => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      return target ? { link, target } : null;
    })
    .filter(Boolean);
  const contactElForSpy = document.getElementById('contact');

  function updateActiveNavLink() {
    if (!scrollNavTargets.length) return;
    const anchorY = Math.min(360, metrics.winHeight * 0.42);
    let winning = null;
    for (const entry of scrollNavTargets) {
      if (entry.target.getBoundingClientRect().top <= anchorY) {
        winning = entry.link;
      }
    }
    if (contactElForSpy && contactElForSpy.getBoundingClientRect().top <= anchorY) {
      winning = null;
    }
    allNavLinks.forEach((a) => {
      const active = a === winning;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  function runScrollTick() {
    scrollRafId = 0;
    const sy = window.scrollY;

    // 1. Auto-hide nav only on desktop (> 900px) inside Featured Builds (so either .site-nav or .featured-intro header is always shown)
    const featuredRect = featuredSection ? featuredSection.getBoundingClientRect() : null;
    const collapsed =
      window.innerWidth > 900 && featuredRect ? featuredRect.top <= 96 && featuredRect.bottom > 110 : false;
    if (collapsed !== lastScrolledCollapsed) {
      lastScrolledCollapsed = collapsed;
      document.body.classList.toggle('nav-collapsed', collapsed);
    }
    updateActiveNavLink();

    // 2. Custom scrollbar
    if (track && thumb) {
      const pct = Math.max(0, Math.min(1, sy / metrics.maxScroll));
      thumb.style.setProperty('--scroll-thumb-y', `${(pct * metrics.thumbTravel).toFixed(1)}px`);
    }

    // 3. Timeline progress
    for (const item of metrics.timelines) {
      const rawStart = item.top - metrics.winHeight * 0.55;
      const rawEnd = item.top + item.height - metrics.winHeight * 0.55;
      const end = Math.min(rawEnd, metrics.maxScroll);
      const start = Math.min(rawStart, end - Math.min(item.height, Math.max(1, end)));
      const prog = Math.max(0, Math.min(1, (sy - start) / Math.max(1, end - start)));
      item.el.style.setProperty('--line-progress', `${(prog * 100).toFixed(1)}%`);
    }

    // 4. Update active pill + continuous Featured progress + page backdrop morph
    if (!wheelActive && scenes.length) {
      const firstTop = scenes[0].getBoundingClientRect().top + sy;
      const lastTop = scenes[scenes.length - 1].getBoundingClientRect().top + sy;
      const span = Math.max(1, lastTop - firstTop);
      const contProg = Math.max(0, Math.min(1, (sy + 140 - firstTop) / span));

      const focusLine = sy + metrics.winHeight * 0.38;
      let activeIdx = 0;
      for (let i = 0; i < scenes.length; i++) {
        const sceneTop = scenes[i].getBoundingClientRect().top + sy;
        if (sceneTop <= focusLine) activeIdx = i;
      }
      if (activeIdx !== currentActiveIdx || wheelCounterEl) {
        currentActiveIdx = activeIdx;
        featuredSection?.style.setProperty('--pill-accent', scenes[activeIdx]?.dataset.accent || '#6EB5FF');
        pills.forEach((pill, i) => {
          const active = i === activeIdx;
          pill.classList.toggle('is-active', active);
          if (active) pill.setAttribute('aria-current', 'location');
          else pill.removeAttribute('aria-current');
        });
        if (wheelCounterEl) {
          wheelCounterEl.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
        }
      }
      if (wheelProgressFill) {
        wheelProgressFill.style.setProperty('--wheel-progress', contProg.toFixed(4));
      }
    } else if (wheelActive && !isMobileWheel) {
      targetP = getTargetP(sy);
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

  function goToMobileCard(nextIdx, { align = false, immediate = false } = {}) {
    if (!wheelActive) return;
    const n = scenes.length;
    if (!n) return;
    mobileIdx = ((nextIdx % n) + n) % n;
    targetP = mobileIdx;
    smoothP = mobileIdx;
    lastMobileSwitchAt = performance.now();

    scenes.forEach((s, i) => {
      const isActiveMobile = i === mobileIdx;
      gsap.killTweensOf(s);
      s.classList.toggle('is-wheel-active', isActiveMobile);
      s.inert = !isActiveMobile;
      if (isActiveMobile) s.removeAttribute('aria-hidden');
      else s.setAttribute('aria-hidden', 'true');
    });

    currentActiveIdx = mobileIdx;
    featuredSection?.style.setProperty('--pill-accent', scenes[mobileIdx]?.dataset.accent || '#6EB5FF');
    pills.forEach((pill, i) => {
      const active = i === mobileIdx;
      pill.classList.toggle('is-active', active);
      if (active) pill.setAttribute('aria-current', 'location');
      else pill.removeAttribute('aria-current');
    });
    if (wheelNav && mobileIdx !== lastScrolledPillIdx) {
      lastScrolledPillIdx = mobileIdx;
      const activePill = pills[mobileIdx];
      if (activePill) {
        const left = Math.max(0, activePill.offsetLeft - (wheelNav.clientWidth - activePill.offsetWidth) / 2);
        wheelNav.scrollTo({ left, behavior: immediate || prefersReduced ? 'auto' : 'smooth' });
      }
    }
    if (wheelCounterEl) {
      wheelCounterEl.textContent = `${String(mobileIdx + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    }
    if (wheelProgressFill) {
      wheelProgressFill.style.setProperty('--wheel-progress', (mobileIdx / Math.max(1, n - 1)).toFixed(4));
    }

    refreshMetrics();
    layoutMobileCarousel(0, !immediate);

    if (align && runway) {
      const targetY = Math.round(metrics.runwayTop);
      if (lenis) {
        lenis.scrollTo(targetY, { duration: immediate ? 0 : 0.35, immediate });
      } else {
        window.scrollTo({ top: targetY, behavior: immediate || prefersReduced ? 'auto' : 'smooth' });
      }
    }

    tweenMobileBackdropTo(mobileIdx, immediate ? 0 : 0.4);
  }

  runtime.resetFeaturedToFirst = () => {
    if (wheelActive && isMobileWheel) {
      goToMobileCard(0, { align: false, immediate: true });
    }
  };

  function syncWheelMode() {
    isMobileWheel = window.innerWidth <= 1023;
    const shouldWheel = false;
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
      const curColor = sceneColors[mobileIdx] || sceneColors[0];
      if (curColor) setMobileBackdropImmediate(curColor.bg, curColor.accent);
    } else {
      mobileColorTween?.kill();
      mobileColorTween = null;
      scenes.forEach((s) => gsap.killTweensOf(s));
      gsap.set(scenes, { clearProps: 'transform,opacity,visibility,zIndex' });
      targetP = getTargetP(window.scrollY);
      smoothP = targetP;
    }
    runScrollTick();
    if (wheelActive) renderWheelAt(smoothP, window.scrollY);
  }

  runtime.getFeaturedScrollTop = (sceneId, immediate = false) => {
    if (!wheelActive) {
      const target = scenes.find((s) => s.id === sceneId);
      if (!target) return null;
      return Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - 120));
    }
    const idx = scenes.findIndex((s) => s.id === sceneId);
    if (idx < 0) return null;
    if (isMobileWheel) {
      goToMobileCard(idx, { align: false, immediate: true });
      return Math.round(metrics.runwayTop);
    }
    const y = getWheelStopY(idx);
    if (immediate) {
      targetP = idx;
      smoothP = idx;
      renderWheelAt(idx, y);
    }
    return y;
  };
  runtime.syncBackdropImmediate = () => {
    runScrollTick();
    if (wheelActive && !isMobileWheel) {
      renderWheelAt(smoothP, window.scrollY);
    }
  };
  exposeForWebdriver('__getFeaturedScrollTop', runtime.getFeaturedScrollTop);

  // Initialize wheel & metrics first so ScrollTriggers see final runway height
  syncWheelMode();

  // Wheel pills click navigation -> smooth native scroll directly to full-height card
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      runtime.sfx?.playTick();
      const idx = Number(pill.dataset.wheelIdx || 0);
      if (!wheelActive) {
        const target = scenes[idx];
        if (!target) return;
        const y = Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY - 120));
        window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' });
        return;
      }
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

    // Mobile/narrow horizontal left/right looped coverflow swipe (vertical scroll stays 100% pure native page scroll)
    scenes.forEach((scene, idx) => {
      scene.addEventListener('click', (e) => {
        if (!wheelActive || !isMobileWheel || idx === mobileIdx) return;
        e.preventDefault();
        runtime.sfx?.playTick();
        goToMobileCard(idx, { align: false });
      });
    });

    if (featuredSection) {
      let swipeLock = 'idle'; // 'idle' | 'undecided' | 'horiz' | 'vert'
      let sStartX = 0;
      let sStartY = 0;
      let sDx = 0;

      featuredSection.addEventListener(
        'touchstart',
        (e) => {
          if (!wheelActive || !isMobileWheel || e.touches.length !== 1) return;
          if (e.target instanceof Element && e.target.closest('.featured-wheel-nav, .conduit-monitors, input, textarea, select')) {
            swipeLock = 'idle';
            return;
          }
          sStartX = e.touches[0].clientX;
          sStartY = e.touches[0].clientY;
          sDx = 0;
          swipeLock = 'undecided';
        },
        { passive: true },
      );

      featuredSection.addEventListener(
        'touchmove',
        (e) => {
          if (!wheelActive || !isMobileWheel || e.touches.length !== 1) return;
          if (swipeLock === 'idle' || swipeLock === 'vert') return;
          const t = e.touches[0];
          const dx = t.clientX - sStartX;
          const dy = t.clientY - sStartY;

          if (swipeLock === 'undecided' && Math.hypot(dx, dy) > 10) {
            if (Math.abs(dx) > Math.abs(dy) * 1.25) {
              swipeLock = 'horiz';
              mobileColorTween?.kill();
              mobileColorTween = null;
              scenes.forEach((s) => gsap.killTweensOf(s));
            } else {
              swipeLock = 'vert';
              return;
            }
          }

          if (swipeLock === 'horiz') {
            e.preventDefault();
            sDx = dx;
            layoutMobileCarousel(dx, false);
            const n = scenes.length;
            const adjIdx = dx < 0 ? (mobileIdx + 1) % n : (mobileIdx - 1 + n) % n;
            if (n > 1 && sceneColors[mobileIdx] && sceneColors[adjIdx]) {
              const cur = sceneColors[mobileIdx];
              const adj = sceneColors[adjIdx];
              const blend = Math.min(0.65, Math.abs(dx) / Math.max(240, window.innerWidth || 390));
              setMobileBackdropImmediate(
                [
                  Math.round(cur.bg[0] + (adj.bg[0] - cur.bg[0]) * blend),
                  Math.round(cur.bg[1] + (adj.bg[1] - cur.bg[1]) * blend),
                  Math.round(cur.bg[2] + (adj.bg[2] - cur.bg[2]) * blend),
                ],
                [
                  Math.round(cur.accent[0] + (adj.accent[0] - cur.accent[0]) * blend),
                  Math.round(cur.accent[1] + (adj.accent[1] - cur.accent[1]) * blend),
                  Math.round(cur.accent[2] + (adj.accent[2] - cur.accent[2]) * blend),
                ],
              );
            }
          }
        },
        { passive: false },
      );

      const endHorizontalSwipe = () => {
        if (swipeLock === 'horiz') {
          const now = performance.now();
          const n = scenes.length;
          if (now - lastMobileSwitchAt > 320 && -sDx >= 40) {
            runtime.sfx?.playTick();
            goToMobileCard((mobileIdx + 1) % n, { align: false });
          } else if (now - lastMobileSwitchAt > 320 && sDx >= 40) {
            runtime.sfx?.playTick();
            goToMobileCard((mobileIdx - 1 + n) % n, { align: false });
          } else {
            layoutMobileCarousel(0, true);
            tweenMobileBackdropTo(mobileIdx, 0.28);
          }
        }
        swipeLock = 'idle';
        sDx = 0;
      };

      featuredSection.addEventListener('touchend', endHorizontalSwipe, { passive: true });
      featuredSection.addEventListener('touchcancel', endHorizontalSwipe, { passive: true });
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
      ScrollTrigger.update();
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

  window.addEventListener('hashchange', updateActiveNavLink);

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
    initPrimitivesBlobs();
  }
}

function initSplitHeadlines() {
  const headings = [...document.querySelectorAll('[data-split]')];
  const sectionTweens = [];

  headings.forEach((heading) => {
    if (heading.closest('.hero') !== null) return;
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
  const pauseBtn = document.getElementById('marquee-pause-btn');
  if (!band || !track) return;

  const originals = [...track.children];
  originals.forEach((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    if (clone.tagName === 'A') clone.setAttribute('tabindex', '-1');
    track.append(clone);
  });

  let halfWidth = Math.max(1, track.scrollWidth / 2);
  const startOffset = Math.round((band.clientWidth || window.innerWidth || 1200) * 0.2);
  let x = startOffset < halfWidth ? startOffset - halfWidth : 0;
  track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
  let dir = -1;
  let hovered = false;
  let userPaused = false;
  let focusPaused = false;
  let wheelVel = 0;
  let inView = true;
  let prevScrollY = window.scrollY;
  let smoothVel = 0;

  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute('aria-label', userPaused ? 'Resume scrolling project marquee' : 'Pause scrolling project marquee');
    pauseBtn.innerHTML = userPaused
      ? 'Resume <span aria-hidden="true">▶</span>'
      : 'Pause <span aria-hidden="true">⏸</span>';
  });

  track.addEventListener('focusin', () => {
    focusPaused = true;
  });
  track.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      focusPaused = track.contains(document.activeElement);
    });
  });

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
    const prevHalf = halfWidth;
    const nextHalf = Math.max(1, track.scrollWidth / 2);
    if (prevHalf > 1 && nextHalf !== prevHalf) {
      x *= nextHalf / prevHalf;
    }
    halfWidth = nextHalf;
    while (x <= -halfWidth) x += halfWidth;
    while (x > 0) x -= halfWidth;
    track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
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
    if (userPaused || focusPaused) {
      prevScrollY = currentScrollY;
      if (Math.abs(wheelVel) > 0.8) {
        x += wheelVel * dt;
        wheelVel *= Math.exp(-5.5 * dt);
        while (x <= -halfWidth) x += halfWidth;
        while (x > 0) x -= halfWidth;
        track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      }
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

function initGalleryParallax(lenis) {
  const section = document.querySelector('.gallery-section');
  const rows = [...document.querySelectorAll('.gallery-row[data-gallery-dir]')];
  const pauseBtn = document.getElementById('gallery-pause-btn');
  if (!section || !rows.length) return;

  let userPaused = false;
  let focusPaused = false;
  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute(
      'aria-label',
      userPaused ? 'Resume scrolling engineering showcase' : 'Pause scrolling engineering showcase',
    );
    pauseBtn.innerHTML = userPaused
      ? 'Resume <span aria-hidden="true">▶</span>'
      : 'Pause <span aria-hidden="true">⏸</span>';
  });
  section.addEventListener('focusin', (e) => {
    if (e.target instanceof Element && e.target.closest('.gallery-row')) {
      focusPaused = true;
    }
  });
  section.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      focusPaused = Boolean(document.activeElement instanceof Element && document.activeElement.closest('.gallery-section .gallery-row'));
    });
  });

  const states = rows.map((row) => {
    const dir = Number(row.dataset.galleryDir || 1) >= 0 ? 1 : -1;
    const originals = [...row.children];
    let copies = 1;

    const appendCopy = () => {
      originals.forEach((node) => {
        const clone = node.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.dataset.galleryClone = '1';
        row.append(clone);
      });
      copies += 1;
    };

    const origCount = originals.length;
    const measurePeriod = () => {
      const first = row.children[0];
      const next = row.children[origCount];
      if (first && next) {
        const diff = next.offsetLeft - first.offsetLeft;
        if (diff > 10) return diff;
      }
      return Math.max(1, row.scrollWidth / copies);
    };

    const singleWidth = Math.max(1, row.scrollWidth);
    const minTotal = Math.max(window.innerWidth * 2.5, singleWidth * 3);
    while ((copies < 2 || row.scrollWidth < minTotal) && copies < 12) {
      appendCopy();
    }

    const loopWidth = measurePeriod();
    return {
      row,
      dir,
      originals,
      copies,
      appendCopy,
      measurePeriod,
      loopWidth,
      x: dir < 0 ? 0 : -loopWidth,
    };
  });

  const updateWidths = () => {
    const minTotal = window.innerWidth * 2.4;
    states.forEach((s) => {
      while (s.row.scrollWidth < minTotal && s.copies < 12) {
        s.appendCopy();
      }
      s.loopWidth = s.measurePeriod();
      while (s.x <= -s.loopWidth) s.x += s.loopWidth;
      while (s.x > 0) s.x -= s.loopWidth;
    });
  };
  window.addEventListener('resize', updateWidths);
  if (document.fonts?.ready) document.fonts.ready.then(updateWidths);

  let inView = true;
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    obs.observe(section);
  }

  let lastTime = gsap.ticker.time;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - lastTime));
    lastTime = time;
    if (!inView || userPaused || focusPaused) return;

    states.forEach((s) => {
      s.x += s.dir * 38 * dt;
      while (s.x <= -s.loopWidth) s.x += s.loopWidth;
      while (s.x > 0) s.x -= s.loopWidth;
      s.row.style.transform = `translate3d(${s.x.toFixed(2)}px, 0, 0)`;
    });
  });
}

function initPrimitivesBlobs() {
  const card = document.querySelector('.primitives-card');
  const blobsWrap = card?.querySelector('.primitives-blobs');
  const orange = card?.querySelector('.primitives-blob.is-orange');
  const blue = card?.querySelector('.primitives-blob.is-blue');
  const amber = card?.querySelector('.primitives-blob.is-amber');
  if (!card || !blobsWrap || !orange || !blue || !amber) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  blobsWrap.classList.add('is-blobs-2d');

  let w = Math.max(240, card.clientWidth);
  let h = Math.max(300, card.clientHeight);
  const margin = 16;

  const blobs = [
    { el: orange, r: 140, x: w * 0.78, y: h * 0.22, vx: 34, vy: 24, baseSpeed: 38, sBase: 1.04, sAmp: 0.24, sFreq: 0.9, sPhase: 0 },
    { el: blue, r: 150, x: w * 0.24, y: h * 0.78, vx: -30, vy: -26, baseSpeed: 36, sBase: 1.02, sAmp: 0.26, sFreq: 0.72, sPhase: 2.1 },
    { el: amber, r: 110, x: w * 0.5, y: h * 0.5, vx: 26, vy: -32, baseSpeed: 34, sBase: 1.05, sAmp: 0.3, sFreq: 1.12, sPhase: 4.2 },
  ];

  let clock = 0;
  const renderBlobs = () => {
    for (const b of blobs) {
      const s = b.sBase + Math.sin(clock * b.sFreq + b.sPhase) * b.sAmp;
      b.el.style.setProperty('--blob-x', `${(b.x - b.r).toFixed(1)}px`);
      b.el.style.setProperty('--blob-y', `${(b.y - b.r).toFixed(1)}px`);
      b.el.style.setProperty('--blob-s', s.toFixed(3));
    }
  };
  renderBlobs();

  const updateBounds = () => {
    const nw = Math.max(240, card.clientWidth);
    const nh = Math.max(300, card.clientHeight);
    if (nw === w && nh === h) return;
    const sx = nw / w;
    const sy = nh / h;
    w = nw;
    h = nh;
    for (const b of blobs) {
      b.x = Math.max(margin, Math.min(w - margin, b.x * sx));
      b.y = Math.max(margin, Math.min(h - margin, b.y * sy));
    }
    renderBlobs();
  };

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(updateBounds);
    ro.observe(card);
  }
  window.addEventListener('resize', updateBounds);

  let inView = true;
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    obs.observe(card);
  }

  let lastTime = gsap.ticker.time;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.05, Math.max(0.001, time - lastTime));
    lastTime = time;
    if (!inView) return;

    clock += dt;

    for (const b of blobs) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < margin) {
        b.x = margin;
        b.vx = Math.abs(b.vx);
      } else if (b.x > w - margin) {
        b.x = w - margin;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < margin) {
        b.y = margin;
        b.vy = Math.abs(b.vy);
      } else if (b.y > h - margin) {
        b.y = h - margin;
        b.vy = -Math.abs(b.vy);
      }
    }

    // Light pairwise repulsion so blobs stay fluidly distinct
    for (let i = 0; i < blobs.length; i++) {
      for (let j = i + 1; j < blobs.length; j++) {
        const a = blobs[i];
        const b = blobs[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < 115) {
          const push = ((115 - dist) / 115) * 20 * dt;
          const nx = dx / dist;
          const ny = dy / dist;
          a.vx -= nx * push;
          a.vy -= ny * push;
          b.vx += nx * push;
          b.vy += ny * push;
        }
      }
    }

    for (const b of blobs) {
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > b.baseSpeed) {
        const damped = Math.max(b.baseSpeed, spd * Math.exp(-2.8 * dt));
        const s = damped / spd;
        b.vx *= s;
        b.vy *= s;
      } else if (spd > 0.01 && spd < b.baseSpeed * 0.6) {
        const boosted = Math.min(b.baseSpeed, spd + b.baseSpeed * 0.8 * dt);
        const s = boosted / spd;
        b.vx *= s;
        b.vy *= s;
      } else if (spd <= 0.01) {
        b.vx = b.baseSpeed * 0.7;
        b.vy = b.baseSpeed * 0.7;
      }
    }

    renderBlobs();
  });
}

function initFooterSlider() {
  const band = document.getElementById('footer-slider-band');
  const orbWrap = document.getElementById('footer-cta-wrap');
  const orb = document.getElementById('footer-cta-orb');
  const ruleFill = document.getElementById('footer-rule-fill');
  const hint = document.getElementById('footer-slide-hint');
  if (!band || !orbWrap || !orb) return;

  const isMobileSlider = () => window.innerWidth <= 959;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = orb.querySelector('.btn-liquid-label');
  const defaultHtml = label ? label.innerHTML : '';

  let dragging = false;
  let dragKind = ''; // 'touch' | 'pointer'
  let pointerId = null;
  let startX = 0;
  let maxTravel = 180;
  let currentDx = 0;
  let readyFired = false;
  let suppressClick = false;
  let suppressTimer = 0;
  let resetLabelTimer = 0;

  // Slide release or tap: try OS/default mail app first, automatically falling back to Gmail Web Compose.
  const openMailFromGesture = () => {
    openEmailOrGmail(orb.href);
  };

  const armClickSuppression = () => {
    suppressClick = true;
    clearTimeout(suppressTimer);
    suppressTimer = window.setTimeout(() => {
      suppressClick = false;
    }, 450);
  };

  const setProgress = (dx) => {
    currentDx = Math.max(0, Math.min(maxTravel, dx));
    const progress = maxTravel > 0 ? currentDx / maxTravel : 0;
    gsap.set(orbWrap, { x: currentDx });
    if (ruleFill) ruleFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    if (hint) hint.style.opacity = String(Math.max(0, 1 - progress * 1.6));
    const isReady = progress >= 0.48;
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

  const finishDrag = () => {
    dragging = false;
    dragKind = '';
    pointerId = null;
    orb.classList.remove('is-dragging');

    const progress = maxTravel > 0 ? currentDx / maxTravel : 0;
    if (progress >= 0.48) {
      openMailFromGesture();
      runtime.sfx?.playPlanet();
      setProgress(maxTravel);
      if (label) label.innerHTML = 'Opening Mail…';
      resetLabelTimer = window.setTimeout(() => {
        if (label) label.innerHTML = defaultHtml;
        currentDx = 0;
        resetSlider(false);
      }, 900);
    } else if (currentDx < 10) {
      // Treated as a tap: let the native <a href="mailto:..."> click open default mail app.
      currentDx = 0;
      resetSlider(true);
      return;
    } else {
      currentDx = 0;
      resetSlider(false);
    }
    armClickSuppression();
  };

  orb.addEventListener('dragstart', (e) => {
    if (isMobileSlider()) e.preventDefault();
  });
  orb.addEventListener('click', (e) => {
    if (!isMobileSlider()) return;
    // Only block the click synthesized right after a slide; taps and keyboard open normally.
    if (suppressClick) {
      e.preventDefault();
      suppressClick = false;
    }
  });

  // Native touch handlers (passive touchstart preserves iOS Safari user activation for window.open on touchend)
  orb.addEventListener(
    'touchstart',
    (e) => {
      if (!isMobileSlider() || e.touches.length !== 1) return;
      clearTimeout(resetLabelTimer);
      gsap.killTweensOf(orbWrap);
      dragging = true;
      dragKind = 'touch';
      maxTravel = Math.max(80, band.clientWidth - orb.offsetWidth);
      startX = e.touches[0].clientX - currentDx;
      orb.classList.add('is-dragging');
    },
    { passive: true },
  );

  orb.addEventListener(
    'touchmove',
    (e) => {
      if (!dragging || dragKind !== 'touch' || e.touches.length !== 1) return;
      e.preventDefault();
      setProgress(e.touches[0].clientX - startX);
    },
    { passive: false },
  );

  orb.addEventListener(
    'touchend',
    () => {
      if (!dragging || dragKind !== 'touch') return;
      finishDrag();
    },
    { passive: true },
  );

  orb.addEventListener(
    'touchcancel',
    () => {
      if (!dragging || dragKind !== 'touch') return;
      finishDrag();
    },
    { passive: true },
  );

  // Mouse/pen fallback in narrow desktop windows (<= 959px)
  orb.addEventListener('pointerdown', (e) => {
    if (!isMobileSlider() || e.pointerType === 'touch') return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    clearTimeout(resetLabelTimer);
    gsap.killTweensOf(orbWrap);
    dragging = true;
    dragKind = 'pointer';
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
    if (!dragging || dragKind !== 'pointer' || (pointerId !== null && e.pointerId !== pointerId)) return;
    setProgress(e.clientX - startX);
  });

  const endPointerSlide = (e) => {
    if (!dragging || dragKind !== 'pointer' || (pointerId !== null && e.pointerId !== pointerId)) return;
    try {
      orb.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture was not active.
    }
    finishDrag();
  };

  window.addEventListener('pointerup', endPointerSlide);
  window.addEventListener('pointercancel', endPointerSlide);
  window.addEventListener('resize', () => {
    if (!isMobileSlider() && !dragging) {
      currentDx = 0;
      resetSlider(true);
    }
  });
}
