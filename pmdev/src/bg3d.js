/**
 * Lightweight Canvas2D 3D perspective rigid-body background field.
 * Uses zero WebGL contexts so it never competes with the Hero solar system or MediaPipe.
 */
function parseColorToRgb(raw) {
  if (!raw) return [198, 244, 50];
  const s = raw.trim();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    const full = hex.length === 3 ? hex.replace(/(.)/g, '$1$1') : hex;
    const n = parseInt(full, 16);
    if (!Number.isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = s.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return [198, 244, 50];
}

function rotatePoint(x, y, z, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;

  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;

  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
}

// Unit octahedron vertices & triangular faces
const OCT_VERTS = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
  [0, 0, -1],
  [0, -1, 0],
];
const OCT_FACES = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 1],
  [5, 2, 1],
  [5, 3, 2],
  [5, 4, 3],
  [5, 1, 4],
];

// Unit cube vertices & edges
const CUBE_VERTS = [
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
  [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
];
const CUBE_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

// 3D orthogonal cross (+) arm endpoint pairs
const CROSS_AXES = [
  [[-1, 0, 0], [1, 0, 0]],
  [[0, -1, 0], [0, 1, 0]],
  [[0, 0, -1], [0, 0, 1]],
];

export function initBg3D() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('bg-3d-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = window.innerWidth || 1440;
  let h = window.innerHeight || 900;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const resize = () => {
    w = window.innerWidth || 1440;
    h = window.innerHeight || 900;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Peripheral anchor distribution (keeps center text uncluttered)
  const anchors = [
    [-0.43, -0.36, -90],
    [0.44, -0.32, 60],
    [-0.46, 0.04, 110],
    [0.46, 0.08, -140],
    [-0.41, 0.39, -30],
    [0.42, 0.38, 95],
    [-0.22, -0.44, -180],
    [0.24, -0.42, -160],
    [-0.24, 0.44, -150],
    [0.22, 0.43, -120],
    [0.02, -0.45, 45],
    [-0.04, 0.45, -75],
  ];

  const kinds = ['cross', 'oct', 'ring', 'cube'];
  const bodies = anchors.map(([nx, ny, hz], i) => ({
    kind: kinds[i % kinds.length],
    nx,
    ny,
    hx: nx * w,
    hy: ny * h,
    hz,
    x: nx * w,
    y: ny * h,
    z: hz,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: i * 0.52,
    ry: i * 0.81,
    rz: i * 0.37,
    vrx: (i % 2 === 0 ? 1 : -1) * (0.004 + (i % 3) * 0.002),
    vry: (i % 3 === 0 ? -1 : 1) * (0.005 + (i % 4) * 0.0018),
    vrz: (i % 2 === 0 ? 0.0025 : -0.003),
    radius: 26 + (i % 4) * 8,
    phase: i * 0.9,
    accentMix: i % 3 !== 2,
  }));

  const updateHomes = () => {
    bodies.forEach((b) => {
      b.hx = b.nx * w;
      b.hy = b.ny * h;
    });
  };
  window.addEventListener('resize', updateHomes, { passive: true });

  // Mouse interaction & camera parallax
  let ptrX = 0;
  let ptrY = 0;
  let ptrActive = false;
  let camX = 0;
  let camY = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      ptrX = e.clientX - w * 0.5;
      ptrY = e.clientY - h * 0.5;
      ptrActive = true;
    },
    { passive: true },
  );

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target instanceof Element && e.target.closest('a, button, input, textarea, select, canvas')) return;
      const cx = e.clientX - w * 0.5;
      const cy = e.clientY - h * 0.5;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 420) {
          const force = ((420 - dist) / 420) * 9.5;
          b.vx += (dx / dist) * force;
          b.vy += (dy / dist) * force;
          b.vz += (Math.random() - 0.5) * 6;
          b.vrx += (Math.random() - 0.5) * 0.09;
          b.vry += (Math.random() - 0.5) * 0.09;
        }
      }
    },
    { passive: true },
  );

  // Sync accent color and dark/light chapter smoothly without per-frame style recalculation
  let accentRgb = parseColorToRgb(getComputedStyle(document.documentElement).getPropertyValue('--scroll-accent'));
  let isLightChapter = document.body.classList.contains('is-light-chapter');
  let smoothR = accentRgb[0];
  let smoothG = accentRgb[1];
  let smoothB = accentRgb[2];
  let frameTick = 0;

  const FOV = 560;
  const project = (vx, vy, vz, bx, by, bz) => {
    const px = vx + bx - camX;
    const py = vy + by - camY;
    const pz = vz + bz;
    const scale = FOV / Math.max(140, FOV - pz);
    return [w * 0.5 + px * scale, h * 0.5 + py * scale, pz, scale];
  };

  let rafId = 0;
  let t = 0;
  let disposed = false;

  const drawFrame = () => {
    ctx.clearRect(0, 0, w, h);

    // Keep hero solar system clean by fading wireframes in only after scrolling past the hero
    const hasHero = Boolean(document.querySelector('.hero'));
    const heroFade = hasHero
      ? Math.max(0, Math.min(1, ((window.scrollY || 0) - h * 0.35) / (h * 0.45)))
      : 1;
    if (heroFade <= 0.01) {
      frameTick += 1;
      return;
    }
    ctx.save();
    ctx.globalAlpha = heroFade * 0.8;

    if (frameTick % 16 === 0) {
      accentRgb = parseColorToRgb(getComputedStyle(document.documentElement).getPropertyValue('--scroll-accent'));
      isLightChapter = document.body.classList.contains('is-light-chapter');
    }
    frameTick += 1;
    smoothR += (accentRgb[0] - smoothR) * 0.08;
    smoothG += (accentRgb[1] - smoothG) * 0.08;
    smoothB += (accentRgb[2] - smoothB) * 0.08;
    const ar = Math.round(smoothR);
    const ag = Math.round(smoothG);
    const ab = Math.round(smoothB);

    const targetCamX = ptrActive ? (ptrX / Math.max(1, w)) * 28 : 0;
    const targetCamY = ptrActive ? (ptrY / Math.max(1, h)) * 20 : 0;
    camX += (targetCamX - camX) * 0.06;
    camY += (targetCamY - camY) * 0.06;

    t += 0.014;

    // Physics step
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const floatX = Math.sin(t + b.phase) * 14;
      const floatY = Math.cos(t * 0.85 + b.phase) * 14;
      const floatZ = Math.sin(t * 0.7 + b.phase * 1.3) * 18;

      b.vx += (b.hx + floatX - b.x) * 0.012;
      b.vy += (b.hy + floatY - b.y) * 0.012;
      b.vz += (b.hz + floatZ - b.z) * 0.012;

      if (ptrActive) {
        const dx = b.x - ptrX;
        const dy = b.y - ptrY;
        const dist = Math.hypot(dx, dy);
        const repulseR = 210;
        if (dist > 1 && dist < repulseR) {
          const push = ((repulseR - dist) / repulseR) * 1.15;
          b.vx += (dx / dist) * push;
          b.vy += (dy / dist) * push;
          b.vrx += (dy / repulseR) * 0.008;
          b.vry -= (dx / repulseR) * 0.008;
        }
      }

      b.vx *= 0.91;
      b.vy *= 0.91;
      b.vz *= 0.91;
      b.x += b.vx;
      b.y += b.vy;
      b.z += b.vz;

      b.rx += b.vrx;
      b.ry += b.vry;
      b.rz += b.vrz;
      b.vrx = b.vrx * 0.975 + 0.0045 * 0.025;
      b.vry = b.vry * 0.975 + 0.0055 * 0.025;
      b.vrz = b.vrz * 0.975;
    }

    // Painter's depth order (back to front)
    const order = bodies.map((b, idx) => idx).sort((ia, ib) => bodies[ia].z - bodies[ib].z);

    for (let k = 0; k < order.length; k++) {
      const b = bodies[order[k]];
      const depthAlpha = Math.max(0.11, Math.min(0.28, 0.2 + (b.z / 380) * 0.1));
      const baseNeutral = isLightChapter ? '17, 19, 24' : '245, 242, 235';
      const strokeAlpha = isLightChapter ? depthAlpha * 0.65 : depthAlpha * 1.05;
      const strokeCol = b.accentMix
        ? `rgba(${ar}, ${ag}, ${ab}, ${strokeAlpha.toFixed(3)})`
        : `rgba(${baseNeutral}, ${(isLightChapter ? depthAlpha * 0.55 : depthAlpha).toFixed(3)})`;
      const fillCol = b.accentMix
        ? `rgba(${ar}, ${ag}, ${ab}, ${(depthAlpha * (isLightChapter ? 0.12 : 0.22)).toFixed(3)})`
        : `rgba(${baseNeutral}, ${(depthAlpha * (isLightChapter ? 0.08 : 0.16)).toFixed(3)})`;

      ctx.strokeStyle = strokeCol;
      ctx.fillStyle = fillCol;

      if (b.kind === 'oct') {
        const pts = OCT_VERTS.map(([vx, vy, vz]) => {
          const [rx, ry, rz] = rotatePoint(vx * b.radius, vy * b.radius, vz * b.radius, b.rx, b.ry, b.rz);
          return project(rx, ry, rz, b.x, b.y, b.z);
        });
        ctx.lineWidth = 1.1;
        for (let f = 0; f < OCT_FACES.length; f++) {
          const [aIdx, bIdx, cIdx] = OCT_FACES[f];
          const pa = pts[aIdx], pb = pts[bIdx], pc = pts[cIdx];
          // Backface check in 2D screen space
          const cross2d = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
          if (cross2d < 0) continue;
          ctx.beginPath();
          ctx.moveTo(pa[0], pa[1]);
          ctx.lineTo(pb[0], pb[1]);
          ctx.lineTo(pc[0], pc[1]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (b.kind === 'cube') {
        const s = b.radius * 0.68;
        const pts = CUBE_VERTS.map(([vx, vy, vz]) => {
          const [rx, ry, rz] = rotatePoint(vx * s, vy * s, vz * s, b.rx, b.ry, b.rz);
          return project(rx, ry, rz, b.x, b.y, b.z);
        });
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let e = 0; e < CUBE_EDGES.length; e++) {
          const [i0, i1] = CUBE_EDGES[e];
          ctx.moveTo(pts[i0][0], pts[i0][1]);
          ctx.lineTo(pts[i1][0], pts[i1][1]);
        }
        ctx.stroke();
      } else if (b.kind === 'cross') {
        ctx.lineWidth = Math.max(2.5, b.radius * 0.18);
        ctx.lineCap = 'round';
        for (let a = 0; a < CROSS_AXES.length; a++) {
          const [p0, p1] = CROSS_AXES[a];
          const [rx0, ry0, rz0] = rotatePoint(p0[0] * b.radius, p0[1] * b.radius, p0[2] * b.radius, b.rx, b.ry, b.rz);
          const [rx1, ry1, rz1] = rotatePoint(p1[0] * b.radius, p1[1] * b.radius, p1[2] * b.radius, b.rx, b.ry, b.rz);
          const a2 = project(rx0, ry0, rz0, b.x, b.y, b.z);
          const b2 = project(rx1, ry1, rz1, b.x, b.y, b.z);
          ctx.beginPath();
          ctx.moveTo(a2[0], a2[1]);
          ctx.lineTo(b2[0], b2[1]);
          ctx.stroke();
        }
        ctx.lineCap = 'butt';
      } else {
        // 3D tilted torus/gyro ring approximated smoothly with 24 segments
        const segs = 24;
        const r = b.radius * 0.95;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const ang = (s / segs) * Math.PI * 2;
          const [rx, ry, rz] = rotatePoint(Math.cos(ang) * r, Math.sin(ang) * r, 0, b.rx, b.ry, b.rz);
          const p = project(rx, ry, rz, b.x, b.y, b.z);
          if (s === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // Paint initial frame synchronously so canvas is immediately populated
  drawFrame();

  const loop = () => {
    if (disposed || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    drawFrame();
  };
  const onVisibilityChange = () => {
    if (!document.hidden && !disposed && !rafId) {
      rafId = requestAnimationFrame(loop);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  rafId = requestAnimationFrame(loop);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    rafId = 0;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', resize);
    window.removeEventListener('resize', updateHomes);
  };
}
