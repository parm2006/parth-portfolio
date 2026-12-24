import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/notfound.css';
import { initBg3D } from './bg3d.js';
import { initAudio } from './audio.js';
import { runtime, exposeForWebdriver } from './runtime.js';

const KNOWN_ROUTES = [
  { path: '/', label: 'Home' },
  { path: '/resume', label: 'Resume' },
  { path: '/#featured', label: 'Featured Builds' },
  { path: '/#research', label: 'ArchLab Research' },
  { path: '/#projects', label: 'More Projects' },
  { path: '/#timeline', label: 'Timeline' },
  { path: '/Parth_Mohnot_Resume.pdf', label: 'Download PDF' },
];

function routeByPath(targetPath) {
  return KNOWN_ROUTES.find((r) => r.path === targetPath) || KNOWN_ROUTES[0];
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function findClosestRoute(rawPath) {
  const clean = String(rawPath || '/').toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean || clean === '404' || clean.length < 2) return null;

  const aliases = [
    { tokens: ['resume', 'brief', 'cv', 'pdf', 'download'], route: routeByPath('/resume') },
    { tokens: ['featured', 'pilot', 'conduit', 'nnrust', 'ser', 'windirstat'], route: routeByPath('/#featured') },
    { tokens: ['research', 'archlab'], route: routeByPath('/#research') },
    { tokens: ['projects', 'orator', 'oratorai', 'terraria', 'freezlit', 'ideaqueue', 'scholarly'], route: routeByPath('/#projects') },
    { tokens: ['timeline', 'experience', 'stack', 'skills'], route: routeByPath('/#timeline') },
  ];

  let bestAlias = null;
  let bestDist = Infinity;
  for (const al of aliases) {
    for (const tok of al.tokens) {
      if (clean.length >= 3 && (tok.includes(clean) || clean.includes(tok))) return al.route;
      const d = levenshtein(clean, tok);
      if (d <= 2 && d < bestDist) {
        bestDist = d;
        bestAlias = al.route;
      }
    }
  }
  if (bestAlias) return bestAlias;

  let best = null;
  let bestScore = Infinity;
  for (const r of KNOWN_ROUTES) {
    if (r.path === '/') continue;
    const slug = r.path.toLowerCase().replace(/^[/#]+/, '');
    if (!slug) continue;
    const dist = levenshtein(clean, slug);
    const subBonus = clean.length >= 3 && (slug.includes(clean) || clean.includes(slug)) ? -2.5 : 0;
    const score = dist + subBonus;
    if (score < bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return bestScore <= 3 ? best : null;
}

function initRecoveryHud() {
  const matchEl = document.getElementById('nf-recovery-match');
  const matchBtn = document.getElementById('nf-match-btn');
  const rawPath = window.location.pathname || '/404';
  const suggested = findClosestRoute(rawPath);

  if (matchEl) {
    matchEl.innerHTML = '';
    matchEl.append(document.createTextNode('No route for '));
    const code = document.createElement('code');
    code.textContent = rawPath;
    matchEl.append(code);
    if (suggested) {
      matchEl.append(document.createTextNode(' · Did you mean '));
      const strong = document.createElement('strong');
      strong.textContent = suggested.path;
      matchEl.append(strong, document.createTextNode(` (${suggested.label})?`));
    }
  }
  if (matchBtn) {
    if (suggested) {
      matchBtn.hidden = false;
      matchBtn.textContent = `Open ${suggested.path} ↗`;
      matchBtn.setAttribute('href', suggested.path);
    } else {
      matchBtn.hidden = true;
    }
  }
}

function initNotFoundScene() {
  const canvas = document.getElementById('nf-dust-canvas');
  const cardsLayer = document.getElementById('nf-cards-layer');
  if (!canvas || !cardsLayer) return;

  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');
  const offCtx = off.getContext('2d');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Separate pure red palette for the two "4"s and pure white palette for the "0"
  const RED_PALETTE = ['#FF3B30', '#FF5A36', '#E11D48', '#FF453A'];
  const WHITE_PALETTE = ['#FFFFFF', '#F5F2EB', '#EAE6DC'];
  let w = window.innerWidth;
  let h = window.innerHeight;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let particles = [];
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };

  const bgStars = Array.from({ length: 110 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 1.4,
    a: 0.14 + Math.random() * 0.35,
    s: 0.2 + Math.random() * 0.55,
  }));

  function sampleTargets() {
    const sw = Math.max(320, Math.floor(w));
    const sh = Math.max(240, Math.floor(h));
    off.width = sw;
    off.height = sh;

    // Upper-center 404 so structured grid below stays completely clear at initial rest
    const isNarrow = sw < 720;
    const fontSize = isNarrow ? Math.min(sw * 0.34, sh * 0.22, 180) : Math.min(sw * 0.3, sh * 0.34, 280);
    const fontStr = `900 ${Math.round(fontSize)}px "Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif`;
    offCtx.font = fontStr;
    const w4 = offCtx.measureText('4').width;
    const w0 = offCtx.measureText('0').width;
    const glyphGap = fontSize * 0.04;
    const totalW = w4 * 2 + w0 + glyphGap * 2;
    const startX = sw * 0.5 - totalW * 0.5;
    const centerY = isNarrow ? Math.max(155, sh * 0.25) : Math.max(210, sh * 0.33);

    const glyphs = [
      { char: '4', cx: startX + w4 * 0.5, kind: 'red', idx: 0 },
      { char: '0', cx: startX + w4 + glyphGap + w0 * 0.5, kind: 'white', idx: 1 },
      { char: '4', cx: startX + w4 + glyphGap + w0 + glyphGap + w4 * 0.5, kind: 'red', idx: 2 },
    ];

    const step = Math.max(4, Math.round(Math.sqrt((sw * sh) / 28000) * 1.15));
    const targets = [];

    for (const g of glyphs) {
      offCtx.clearRect(0, 0, sw, sh);
      offCtx.fillStyle = '#FFFFFF';
      offCtx.font = fontStr;
      offCtx.textAlign = 'center';
      offCtx.textBaseline = 'middle';
      offCtx.fillText(g.char, g.cx, centerY);

      const data = offCtx.getImageData(0, 0, sw, sh).data;
      for (let y = 0; y < sh; y += step) {
        for (let x = 0; x < sw; x += step) {
          if (data[(y * sw + x) * 4 + 3] > 128) {
            targets.push({
              tx: x + (Math.random() - 0.5) * 2.2,
              ty: y + (Math.random() - 0.5) * 2.2,
              kind: g.kind,
              digitIdx: g.idx,
            });
          }
        }
      }
    }

    const count = Math.min(2400, targets.length);
    const stride = targets.length / Math.max(1, count);
    const next = [];
    for (let i = 0; i < count; i++) {
      const t = targets[Math.floor(i * stride)];
      const prev = particles[i % Math.max(1, particles.length)];
      const col =
        t.kind === 'red'
          ? RED_PALETTE[i % RED_PALETTE.length]
          : WHITE_PALETTE[i % WHITE_PALETTE.length];
      next.push({
        x: prev ? prev.x : t.tx + (Math.random() - 0.5) * 32,
        y: prev ? prev.y : t.ty + (Math.random() - 0.5) * 32,
        vx: prev ? prev.vx : (Math.random() - 0.5) * 0.8,
        vy: prev ? prev.vy : (Math.random() - 0.5) * 0.8,
        tx: t.tx,
        ty: t.ty,
        r: 1.5 + Math.random() * 1.9,
        kind: t.kind,
        digitIdx: t.digitIdx,
        col,
        phase: Math.random() * Math.PI * 2,
        z: 0.75 + Math.random() * 0.55,
      });
    }
    particles = next;
  }

  exposeForWebdriver('__nfDebug', {
    getDigitColorCounts() {
      const counts = {
        digit0Red: 0,
        digit0White: 0,
        digit1Red: 0,
        digit1White: 0,
        digit2Red: 0,
        digit2White: 0,
      };
      for (const p of particles) {
        const key = `digit${p.digitIdx}${p.kind === 'red' ? 'Red' : 'White'}`;
        counts[key] += 1;
      }
      return counts;
    },
  });

  const CARDS_DATA = [
    { tag: 'ME · HOME', title: 'Parth Mohnot', desc: 'UCSB CS + Math · Solar System', accent: '#FF5A36', href: '/' },
    { tag: 'SYSTEMS · EARTH', title: 'Conduit', desc: '0.67 ms loopback · Wireless KVM', accent: '#6EB5FF', href: '/#scene-conduit' },
    { tag: 'ACCESSIBILITY', title: 'Pilot', desc: '79.4 FPS · 12.1 µs 1-Euro', accent: '#C6F432', href: '/#scene-pilot' },
    { tag: 'UCSB ARCHLAB', title: 'ArchLab Research', desc: 'Memory-efficient ML systems', accent: '#5AC8FA', href: '/#research' },
    { tag: 'RUST AUTOGRAD', title: 'Neural Networks in Rust', desc: '37.0 µs MNIST x64 · std-only', accent: '#FF7A3D', href: '/#scene-nnrust' },
    { tag: 'DIRECT OVERVIEW', title: 'Resume', desc: 'View & download PDF', accent: '#C6F432', href: '/resume' },
    { tag: 'WIN32 / .NET 10', title: 'WinDirStat AI', desc: '77 µs JSON IPC · Recycle-Bin guard', accent: '#7CA8FF', href: '/#scene-windirstat' },
  ];

  const getBounds = () => {
    const narrow = w < 720;
    const cw = narrow ? 148 : 184;
    const ch = narrow ? 68 : 114;
    const minY = narrow ? 82 : 90;
    const maxY = Math.max(minY + 60, h - (narrow ? 124 : 96) - ch);
    const maxX = Math.max(32, w - cw - 14);
    return { cw, ch, minY, maxY, maxX, narrow };
  };

  function getStructuredSlots(measuredH) {
    const { cw, ch: defaultCh, narrow, minY, maxY } = getBounds();
    const ch = measuredH || defaultCh;
    const gapX = narrow ? 10 : 14;
    const gapY = narrow ? 10 : 14;

    if (!narrow) {
      // Desktop: clean 4 + 3 centered structured rows below 404
      const row1W = 4 * cw + 3 * gapX;
      const row2W = 3 * cw + 2 * gapX;
      const startX1 = (w - row1W) * 0.5;
      const startX2 = (w - row2W) * 0.5;
      const totalH = ch * 2 + gapY;
      const maxTop = Math.max(minY, h - 98 - totalH);
      const topY = Math.max(minY, Math.min(maxTop, h * 0.53));
      return CARDS_DATA.map((_, i) => {
        if (i < 4) return { x: startX1 + i * (cw + gapX), y: topY };
        return { x: startX2 + (i - 4) * (cw + gapX), y: topY + ch + gapY };
      });
    }

    // Mobile: clean 2 + 2 + 2 + 1 centered structured grid below 404
    const cols = 2;
    const rowW = cols * cw + gapX;
    const startX = (w - rowW) * 0.5;
    const rowsTotal = 4;
    const totalH = rowsTotal * ch + (rowsTotal - 1) * gapY;
    const topY = Math.max(minY + 185, h - 134 - totalH);
    return CARDS_DATA.map((_, i) => {
      const r = Math.floor(i / 2);
      const c = i % 2;
      if (i === 6) {
        return { x: (w - cw) * 0.5, y: topY + r * (ch + gapY) };
      }
      return { x: startX + c * (cw + gapX), y: topY + r * (ch + gapY) };
    });
  }

  let lastBumpSfx = 0;
  const bodies = CARDS_DATA.map((item) => {
    const el = document.createElement('div');
    el.className = 'nf-card';
    el.dataset.href = item.href;
    el.setAttribute('role', 'link');
    el.setAttribute('tabindex', '0');
    el.style.setProperty('--card-accent', item.accent);
    el.innerHTML = `
      <span class="nf-card-tag">${item.tag}</span>
      <h2 class="nf-card-title">${item.title}</h2>
      <p class="nf-card-desc">${item.desc}</p>
    `;
    cardsLayer.append(el);

    return {
      el,
      href: item.href,
      awake: false,
      x: 24,
      y: 360,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      dragging: false,
      moved: false,
      downX: 0,
      downY: 0,
      downTime: 0,
      lastPx: 0,
      lastPy: 0,
      dragDist: 0,
    };
  });

  const snapUnawakenedGrid = () => {
    const measuredH = Math.max(...bodies.map((b) => b.el.offsetHeight || 0));
    const slots = getStructuredSlots(measuredH);
    bodies.forEach((b, idx) => {
      if (!b.awake && slots[idx]) {
        b.x = slots[idx].x;
        b.y = slots[idx].y;
      }
    });
  };
  snapUnawakenedGrid();

  bodies.forEach((body) => {
    const { el } = body;

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      body.dragging = true;
      body.moved = false;
      body.downX = e.clientX;
      body.downY = e.clientY;
      body.downTime = performance.now();
      body.lastPx = e.clientX;
      body.lastPy = e.clientY;
      body.dragDist = 0;
      body.vx = 0;
      body.vy = 0;
      el.classList.add('is-dragging');
      el.setPointerCapture(e.pointerId);
      runtime.sfx?.playHover();
    });

    el.addEventListener('pointermove', (e) => {
      if (!body.dragging) return;
      const dx = e.clientX - body.lastPx;
      const dy = e.clientY - body.lastPy;
      body.dragDist += Math.hypot(dx, dy);
      if (body.dragDist > 5 || Math.hypot(e.clientX - body.downX, e.clientY - body.downY) > 5) {
        body.moved = true;
        body.awake = true;
      }
      if (body.awake) {
        body.x += dx;
        body.y += dy;
        body.vx = dx * 0.74;
        body.vy = dy * 0.74;
        body.vrot = Math.max(-3.5, Math.min(3.5, dx * 0.08));
      }
      body.lastPx = e.clientX;
      body.lastPy = e.clientY;
    });

    const release = (e) => {
      if (!body.dragging) return;
      body.dragging = false;
      el.classList.remove('is-dragging');
      if (e.type !== 'pointercancel' && !body.moved && performance.now() - body.downTime < 350) {
        window.location.assign(body.href);
      }
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        window.location.assign(body.href);
      }
    });
  });

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sampleTargets();
    snapUnawakenedGrid();
  }

  resize();
  window.addEventListener('resize', resize);
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      sampleTargets();
      snapUnawakenedGrid();
    });
  }

  const onMove = (e) => {
    pointer.vx = (e.clientX - (pointer.active ? pointer.x : e.clientX)) * 0.6;
    pointer.vy = (e.clientY - (pointer.active ? pointer.y : e.clientY)) * 0.6;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  };
  const onLeave = () => {
    pointer.active = false;
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerleave', onLeave);

  let t = 0;
  const tick = () => {
    requestAnimationFrame(tick);
    t += 0.018;

    const { cw, ch, minY, maxY, maxX } = getBounds();
    const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);

    // 1. Structured rest until discovered (fast cursor graze, drag/fling, or collision from another card)
    if (!prefersReduced) {
      for (const b of bodies) {
        if (!b.dragging && pointer.active && pointerSpeed > 4.2) {
          const cx = b.x + cw * 0.5;
          const cy = b.y + ch * 0.5;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < (b.awake ? 135 : 88)) {
            b.awake = true;
            const inv = 1 / Math.max(1, dist);
            const push = b.awake ? 0.34 : 1.1;
            b.vx += dx * inv * push + pointer.vx * 0.09;
            b.vy += dy * inv * push + pointer.vy * 0.09;
            b.vrot += (Math.random() - 0.5) * 0.25;
          }
        }
      }

      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (!a.awake && !b.awake) continue;
          const dx = (b.x + cw * 0.5) - (a.x + cw * 0.5);
          const dy = (b.y + ch * 0.5) - (a.y + ch * 0.5);
          const ox = cw * 0.94 - Math.abs(dx);
          const oy = ch * 0.94 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            a.awake = true;
            b.awake = true;
            if (ox < oy) {
              const sign = dx >= 0 ? 1 : -1;
              a.x -= sign * ox * 0.5;
              b.x += sign * ox * 0.5;
              const tv = a.vx;
              a.vx = b.vx * 0.96;
              b.vx = tv * 0.96;
            } else {
              const sign = dy >= 0 ? 1 : -1;
              a.y -= sign * oy * 0.5;
              b.y += sign * oy * 0.5;
              const tv = a.vy;
              a.vy = b.vy * 0.96;
              b.vy = tv * 0.96;
            }
            a.el.classList.add('is-bumped');
            b.el.classList.add('is-bumped');
            window.setTimeout(() => {
              a.el.classList.remove('is-bumped');
              b.el.classList.remove('is-bumped');
            }, 200);
            const now = performance.now();
            if (now - lastBumpSfx > 160) {
              lastBumpSfx = now;
              runtime.sfx?.playTick();
            }
          }
        }
      }

      for (const b of bodies) {
        if (b.awake && !b.dragging) {
          b.vx *= 0.996;
          b.vy *= 0.996;
          if (Math.hypot(b.vx, b.vy) < 0.28) {
            b.vx += (Math.random() - 0.5) * 0.05;
            b.vy += (Math.random() - 0.5) * 0.05;
          }
          b.x += b.vx;
          b.y += b.vy;
          b.rot += b.vrot;
          b.vrot *= 0.985;

          if (b.x < 14) { b.x = 14; b.vx = Math.abs(b.vx) * 0.9; }
          else if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * 0.9; }
          if (b.y < minY) { b.y = minY; b.vy = Math.abs(b.vy) * 0.9; }
          else if (b.y > maxY) { b.y = maxY; b.vy = -Math.abs(b.vy) * 0.9; }
        }
        b.el.style.transform = b.awake
          ? `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.rot.toFixed(2)}deg)`
          : `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
      }
    } else {
      for (const b of bodies) {
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
      }
    }

    // 2. Render & couple Red-and-White Dust Hologram (moving cards carve wakes directly through dust!)
    ctx.clearRect(0, 0, w, h);

    const haloCenterY = w < 720 ? Math.max(155, h * 0.25) : Math.max(210, h * 0.33);
    const halo = ctx.createRadialGradient(w * 0.5, haloCenterY, 18, w * 0.5, haloCenterY, Math.min(w, h) * 0.42);
    halo.addColorStop(0, 'rgba(255, 58, 72, 0.09)');
    halo.addColorStop(0.55, 'rgba(255, 90, 54, 0.04)');
    halo.addColorStop(1, 'rgba(6, 6, 11, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const sy = prefersReduced ? s.y * h : (s.y * h + t * 6 * s.s) % h;
      ctx.fillStyle = `rgba(245, 242, 235, ${s.a})`;
      ctx.fillRect(s.x * w, sy, s.r, s.r);
    }

    const repulseR = Math.min(155, Math.max(95, w * 0.11));
    const cardPushPad = 24;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!prefersReduced) {
        const hx = p.tx + Math.sin(t + p.phase) * 1.9 * p.z;
        const hy = p.ty + Math.cos(t * 1.12 + p.phase) * 1.9 * p.z;
        p.vx += (hx - p.x) * 0.052;
        p.vy += (hy - p.y) * 0.052;

        // Pointer sweep wake
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist < repulseR) {
            const push = (repulseR - dist) / repulseR;
            const nx = dx / dist;
            const ny = dy / dist;
            p.vx += nx * push * 5.2 - ny * push * 2.8 + pointer.vx * push * 0.14;
            p.vy += ny * push * 5.2 + nx * push * 2.8 + pointer.vy * push * 0.14;
          }
        }

        // Physical collision: awakened/thrown cards plow wakes straight through the 404 dust
        for (let bi = 0; bi < bodies.length; bi++) {
          const b = bodies[bi];
          if (!b.awake) continue;
          if (
            p.x < b.x - cardPushPad ||
            p.x > b.x + cw + cardPushPad ||
            p.y < b.y - cardPushPad ||
            p.y > b.y + ch + cardPushPad
          ) {
            continue;
          }
          const nearX = Math.max(b.x, Math.min(b.x + cw, p.x));
          const nearY = Math.max(b.y, Math.min(b.y + ch, p.y));
          let dx = p.x - nearX;
          let dy = p.y - nearY;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.5) {
            dx = p.x - (b.x + cw * 0.5);
            dy = p.y - (b.y + ch * 0.5);
            dist = Math.max(1, Math.hypot(dx, dy));
          }
          if (dist < cardPushPad) {
            const strength = (cardPushPad - dist) / cardPushPad;
            const cardSpeed = Math.min(18, Math.hypot(b.vx, b.vy));
            const impulse = (2.1 + cardSpeed * 0.42) * strength;
            p.vx += (dx / dist) * impulse + b.vx * strength * 0.26;
            p.vy += (dy / dist) * impulse + b.vy * strength * 0.26;
          }
        }

        p.vx *= 0.87;
        p.vy *= 0.87;
        p.x += p.vx;
        p.y += p.vy;
      }

      const spd = Math.hypot(p.vx, p.vy);
      ctx.fillStyle = spd > 2.4 ? (p.kind === 'red' ? '#FF6E4A' : '#FFFFFF') : p.col;
      const sz = p.r + Math.min(2.1, spd * 0.12);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
      ctx.fill();
    }

    pointer.vx *= 0.7;
    pointer.vy *= 0.7;
  };
  tick();
}

initRecoveryHud();
initBg3D();
initAudio();
initNotFoundScene();
