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
  const clean = String(rawPath || '/').toLowerCase().replace(/^\/+/, '');
  if (!clean) return KNOWN_ROUTES[1];

  const aliases = [
    { tokens: ['resume', 'brief', 'cv', 'pdf', 'download'], route: KNOWN_ROUTES[1] },
    { tokens: ['featured', 'pilot', 'conduit', 'nnrust', 'ser', 'windirstat', 'terraria'], route: KNOWN_ROUTES[2] },
    { tokens: ['research', 'archlab', 'paper', 'mezo'], route: KNOWN_ROUTES[3] },
    { tokens: ['projects', 'freezlit', 'ideaqueue', 'scholarly', 'clash'], route: KNOWN_ROUTES[4] },
    { tokens: ['timeline', 'experience', 'stack', 'skills'], route: KNOWN_ROUTES[5] },
  ];

  let bestAlias = null;
  let bestDist = Infinity;
  for (const al of aliases) {
    for (const tok of al.tokens) {
      if (tok.includes(clean) || clean.includes(tok)) return al.route;
      const d = levenshtein(clean, tok);
      if (d <= 2 && d < bestDist) {
        bestDist = d;
        bestAlias = al.route;
      }
    }
  }
  if (bestAlias) return bestAlias;

  let best = KNOWN_ROUTES[1];
  let bestScore = Infinity;
  for (const r of KNOWN_ROUTES) {
    const slug = r.path.toLowerCase().replace(/^[/#]+/, '');
    if (!slug) continue;
    const dist = levenshtein(clean, slug);
    const subBonus = slug.includes(clean) || clean.includes(slug) ? -2.5 : 0;
    const score = dist + subBonus;
    if (score < bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return bestScore <= 5 ? best : KNOWN_ROUTES[0];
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
    matchEl.append(code, document.createTextNode(' · Did you mean '));
    const strong = document.createElement('strong');
    strong.textContent = suggested.path;
    matchEl.append(strong, document.createTextNode(` (${suggested.label})?`));
  }
  if (matchBtn) {
    matchBtn.textContent = `Open ${suggested.path} ↗`;
    matchBtn.setAttribute('href', suggested.path);
  }
}

function initNotFoundScene() {
  const canvas = document.getElementById('nf-dust-canvas');
  const cardsLayer = document.getElementById('nf-cards-layer');
  const pulseBtn = document.getElementById('nf-pulse-btn');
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
  const shockwaves = [];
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

    const fontSize = Math.min(sw * 0.36, sh * 0.44, 340);
    const fontStr = `900 ${Math.round(fontSize)}px "Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif`;
    offCtx.font = fontStr;
    const w4 = offCtx.measureText('4').width;
    const w0 = offCtx.measureText('0').width;
    const glyphGap = fontSize * 0.04;
    const totalW = w4 * 2 + w0 + glyphGap * 2;
    const startX = sw * 0.5 - totalW * 0.5;
    const centerY = sh * 0.47;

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
        x: prev ? prev.x : t.tx + (Math.random() - 0.5) * 90,
        y: prev ? prev.y : t.ty + (Math.random() - 0.5) * 90,
        vx: prev ? prev.vx : (Math.random() - 0.5) * 1.6,
        vy: prev ? prev.vy : (Math.random() - 0.5) * 1.6,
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
    { tag: 'SYSTEMS · SUN', title: 'Pilot', desc: 'Eye-gaze control · 83.6 µs', accent: '#C6F432', href: '/#scene-pilot' },
    { tag: 'NETWORKING', title: 'Conduit', desc: '60 FPS DXGI · Wireless KVM', accent: '#3DF5C8', href: '/#scene-conduit' },
    { tag: 'UCSB ARCHLAB', title: 'Top-K MeZO', desc: 'Zero-backprop LLM adaptation', accent: '#5AC8FA', href: '/#research' },
    { tag: 'RUST AUTOGRAD', title: 'NN-Rust', desc: '3.87× vs NumPy · std-only', accent: '#FF7A3D', href: '/#scene-nnrust' },
    { tag: 'DIRECT OVERVIEW', title: 'Resume', desc: 'View & download PDF', accent: '#C6F432', href: '/resume' },
    { tag: 'WIN32 / OLLAMA', title: 'WinDirStat AI', desc: '2.0 ms JSON IPC companion', accent: '#7CA8FF', href: '/#scene-windirstat' },
  ];

  const getBounds = () => {
    const narrow = w < 720;
    const cw = narrow ? 140 : 184;
    const ch = narrow ? 56 : 90;
    const minY = narrow ? 118 : 134;
    const maxY = Math.max(minY + 60, h - (narrow ? 128 : 108) - ch);
    const maxX = Math.max(32, w - cw - 14);
    return { cw, ch, minY, maxY, maxX };
  };

  let lastBumpSfx = 0;
  const bodies = CARDS_DATA.map((item, i) => {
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

    const { cw, ch, minY, maxY, maxX } = getBounds();
    const spawnFracs = [
      [0.06, 0.45],
      [0.14, 0.19],
      [0.43, 0.72],
      [0.74, 0.19],
      [0.16, 0.72],
      [0.72, 0.72],
      [0.82, 0.45],
    ];
    const [fx, fy] = spawnFracs[i % spawnFracs.length];
    const x = Math.max(16, Math.min(maxX, w * fx));
    const y = Math.max(minY, Math.min(maxY, minY + (maxY - minY) * fy));

    const body = {
      el,
      href: item.href,
      x,
      y,
      vx: prefersReduced ? 0 : (Math.random() - 0.5) * 1.4,
      vy: prefersReduced ? 0 : (Math.random() - 0.5) * 1.2,
      rot: prefersReduced ? 0 : (Math.random() - 0.5) * 6,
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
      }
      body.x += dx;
      body.y += dy;
      body.vx = dx * 0.74;
      body.vy = dy * 0.74;
      body.vrot = Math.max(-3.5, Math.min(3.5, dx * 0.08));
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

    return body;
  });

  function fireShockwave(sx, sy, power = 20, playSound = true) {
    shockwaves.push({ x: sx, y: sy, r: 8, alpha: 0.92, col: Math.random() > 0.35 ? '#FF5A36' : '#FFFFFF' });
    const radius = Math.min(320, Math.max(220, w * 0.22));
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dx = p.x - sx;
      const dy = p.y - sy;
      const dist = Math.hypot(dx, dy);
      if (dist < radius) {
        const strength = ((radius - dist) / radius) * power;
        const ang = Math.atan2(dy, dx);
        p.vx += Math.cos(ang) * strength + (Math.random() - 0.5) * 4;
        p.vy += Math.sin(ang) * strength + (Math.random() - 0.5) * 4;
      }
    }
    if (playSound) runtime.sfx?.playPlanet();
  }

  function triggerPulse(withSound = true) {
    fireShockwave(w * 0.5, h * 0.47, 24, withSound);
    if (prefersReduced) return;
    const cx = w * 0.5;
    const cy = h * 0.47;
    bodies.forEach((b, idx) => {
      const { cw, ch } = getBounds();
      const bx = b.x + cw * 0.5;
      const by = b.y + ch * 0.5;
      // Direct 2 cards across the 404 dust hologram immediately, push others into lively orbits
      const ang = idx < 2 ? Math.atan2(cy - by, cx - bx) : Math.atan2(by - cy, bx - cx) + 0.9;
      const speed = idx < 2 ? 7.2 : 4.2 + Math.random() * 2.5;
      b.vx = Math.cos(ang) * speed;
      b.vy = Math.sin(ang) * speed;
      b.vrot = (idx % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.65);
    });
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sampleTargets();
  }

  resize();
  window.addEventListener('resize', resize);
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      sampleTargets();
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
  const onStageClick = (e) => {
    if (e.target.closest('.nf-card, .nf-top-bar, .nf-recovery-hud, .site-nav')) return;
    fireShockwave(e.clientX, e.clientY, 21, true);
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerleave', onLeave);
  document.getElementById('nf-stage')?.addEventListener('click', onStageClick);
  pulseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerPulse(true);
  });

  // Fire immediate non-stationary pulse on load (silent to respect autoplay policies)
  if (!prefersReduced) {
    window.setTimeout(() => {
      triggerPulse(false);
    }, 90);
  }

  let t = 0;
  const tick = () => {
    requestAnimationFrame(tick);
    t += 0.018;

    const { cw, ch, minY, maxY, maxX } = getBounds();

    // 1. Update zero-gravity project cards (dragged & bouncing)
    if (!prefersReduced) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = (b.x + cw * 0.5) - (a.x + cw * 0.5);
          const dy = (b.y + ch * 0.5) - (a.y + ch * 0.5);
          const ox = cw * 0.94 - Math.abs(dx);
          const oy = ch * 0.94 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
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
        if (!b.dragging) {
          if (pointer.active) {
            const cx = b.x + cw * 0.5;
            const cy = b.y + ch * 0.5;
            const dx = cx - pointer.x;
            const dy = cy - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < 140) {
              const f = ((140 - dist) / 140) * 0.24;
              b.vx += (dx / dist) * f;
              b.vy += (dy / dist) * f;
            }
          }
          b.vx *= 0.996;
          b.vy *= 0.996;
          if (Math.hypot(b.vx, b.vy) < 0.32) {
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
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.rot.toFixed(2)}deg)`;
      }
    } else {
      for (const b of bodies) {
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
      }
    }

    // 2. Render & couple Red-and-White Dust Hologram (cards carve wakes directly through dust!)
    ctx.clearRect(0, 0, w, h);

    const halo = ctx.createRadialGradient(w * 0.5, h * 0.47, 18, w * 0.5, h * 0.47, Math.min(w, h) * 0.46);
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

        // Physical collision: any card flying/dragged through the 404 hologram blasts & swirls dust!
        for (let bi = 0; bi < bodies.length; bi++) {
          const b = bodies[bi];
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

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += 14;
      sw.alpha *= 0.93;
      ctx.strokeStyle = sw.col === '#FFFFFF'
        ? `rgba(255, 255, 255, ${sw.alpha.toFixed(3)})`
        : `rgba(255, 90, 54, ${sw.alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      if (sw.alpha < 0.03) shockwaves.splice(i, 1);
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
