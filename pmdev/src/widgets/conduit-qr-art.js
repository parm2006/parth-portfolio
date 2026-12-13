/**
 * Kinetic Obsidian-Teal QR Artwork
 *
 * Self-contained browser ES module rendering an optically scannable QR matrix
 * that dissolves along an aerodynamic vector into glowing cyan and mint
 * particles streaming across deep obsidian-teal space.
 */

const FLOW_ANGLE = -0.36; // ~ -20.6 deg: effortless upward-right laminar flow
const FLOW_COS = Math.cos(FLOW_ANGLE);
const FLOW_SIN = Math.sin(FLOW_ANGLE);

const QUIET_MODULES = 4.0;
const PROTECTED_QUIET_MODULES = 2.55; // Optically pure quiet-zone radius around matrix

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixRgb(c0, c1, t) {
  const r = Math.round(lerp(c0[0], c1[0], t));
  const g = Math.round(lerp(c0[1], c1[1], t));
  const b = Math.round(lerp(c0[2], c1[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

// High-luminance palette for active QR modules (maintains >12:1 contrast against #030709)
const WARM_WHITE = [248, 246, 239];
const ICE_MINT = [194, 255, 242];
const LUMINOUS_MINT = [118, 252, 224];
const CYAN_ICE = [108, 232, 255];

/**
 * Deterministic 32-bit hash for stable per-module micro-variation.
 */
function hash2D(r, c) {
  let n = (r * 374761393 + c * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function isInFinder(r, c, size) {
  return (
    (r < 7 && c < 7) ||
    (r < 7 && c >= size - 7) ||
    (r >= size - 7 && c < 7)
  );
}

function isInAlignment(r, c, size) {
  if (size < 25) return false;
  const min = size - 9;
  const max = size - 5;
  return r >= min && r <= max && c >= min && c <= max;
}

function verifyFinderBlock(bits, size, r0, c0) {
  for (let dr = 0; dr < 7; dr++) {
    for (let dc = 0; dc < 7; dc++) {
      const bit = bits[(r0 + dr) * size + (c0 + dc)] ? 1 : 0;
      const isOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      const expected = isOuter || isInner ? 1 : 0;
      if (bit !== expected) return false;
    }
  }
  return true;
}

function verifyAlignmentBlock(bits, size, r0, c0) {
  for (let dr = 0; dr < 5; dr++) {
    for (let dc = 0; dc < 5; dc++) {
      const bit = bits[(r0 + dr) * size + (c0 + dc)] ? 1 : 0;
      const isOuter = dr === 0 || dr === 4 || dc === 0 || dc === 4;
      const isCenter = dr === 2 && dc === 2;
      const expected = isOuter || isCenter ? 1 : 0;
      if (bit !== expected) return false;
    }
  }
  return true;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function traceChamferedRect(ctx, x, y, w, h, cut, counterClockwise = false) {
  const c = Math.min(cut, w * 0.35, h * 0.35);
  if (!counterClockwise) {
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  } else {
    ctx.moveTo(x + c, y);
    ctx.lineTo(x, y + c);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w - c, y);
    ctx.closePath();
  }
}

function moduleFlowCoord(r, c, size) {
  const nx = size > 1 ? c / (size - 1) : 0.5;
  const ny = size > 1 ? 1 - r / (size - 1) : 0.5;
  return clamp(nx * 0.7 + ny * 0.3, 0, 1);
}

function moduleColorAt(u) {
  if (u < 0.14) return mixRgb(WARM_WHITE, WARM_WHITE, 0);
  if (u < 0.44) {
    return mixRgb(WARM_WHITE, ICE_MINT, smoothstep(0.14, 0.44, u));
  }
  if (u < 0.72) {
    return mixRgb(ICE_MINT, LUMINOUS_MINT, smoothstep(0.44, 0.72, u));
  }
  return mixRgb(LUMINOUS_MINT, CYAN_ICE, smoothstep(0.72, 1.0, u));
}

/**
 * Signed distance from a point (px, py) to the QR matrix axis-aligned rectangle.
 * Negative inside, 0 on border, positive outside.
 */
function distToMatrixBox(px, py, qrLeft, qrTop, qrSize) {
  const dx = Math.max(qrLeft - px, 0, px - (qrLeft + qrSize));
  const dy = Math.max(qrTop - py, 0, py - (qrTop + qrSize));
  return Math.hypot(dx, dy);
}

/**
 * Mounts interactive generative QR artwork onto a canvas.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {{ size: number, bits: number[] }} matrix
 * @returns {() => void} cleanup function
 */
export function mountQrArt(canvas, matrix) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return () => {};
  }
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    return () => {};
  }

  const size = matrix && Number.isFinite(matrix.size) ? matrix.size : 21;
  const rawBits = matrix && matrix.bits ? matrix.bits : [];
  const bits = new Uint8Array(size * size);
  for (let i = 0; i < bits.length; i++) {
    bits[i] = rawBits[i] ? 1 : 0;
  }

  const reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;

  // Layout state in CSS pixels
  let cssWidth = 440;
  let cssHeight = 440;
  let dpr = 1;
  let cell = 10;
  let qrSize = 210;
  let qrLeft = 0;
  let qrTop = 0;
  let protectedDist = 25;

  // Cached crisp QR matrix offscreen layer
  const matrixCanvas = document.createElement('canvas');
  const matrixCtx = matrixCanvas.getContext('2d');

  // Precompute active module emitters for coherent dissolve trajectories
  const dissolveEmitters = [];
  const activeDataCenters = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!bits[r * size + c]) continue;
      const u = moduleFlowCoord(r, c, size);
      const isSpecial = isInFinder(r, c, size) || isInAlignment(r, c, size);
      if (!isSpecial) {
        activeDataCenters.push({ r, c, u, rand: hash2D(r, c) });
      }
      // Prefer modules near the outer frontier or downstream edge for particle emission
      const rightEmpty = c === size - 1 || !bits[r * size + (c + 1)];
      const topEmpty = r === 0 || !bits[(r - 1) * size + c];
      const leftEmpty = c === 0 || !bits[r * size + (c - 1)];
      const bottomEmpty = r === size - 1 || !bits[(r + 1) * size + c];
      const onOuterRim = r <= 2 || c >= size - 3 || r >= size - 3 || c <= 2;

      if ((rightEmpty || topEmpty) && (u > 0.42 || onOuterRim)) {
        dissolveEmitters.push({
          r,
          c,
          u,
          weight: (c === size - 1 || r === 0 ? 2.2 : 1.0) * (0.4 + u),
        });
      } else if ((leftEmpty || bottomEmpty) && onOuterRim && hash2D(r + 19, c + 7) > 0.55) {
        dissolveEmitters.push({
          r,
          c,
          u,
          weight: 0.45,
        });
      }
    }
  }

  if (dissolveEmitters.length === 0) {
    dissolveEmitters.push({ r: 0, c: size - 1, u: 1, weight: 1 });
  }

  // Pointer state (normalized -1..1 from center)
  const pointer = {
    active: false,
    x: 0.5,
    y: 0.5,
    nx: 0,
    ny: 0,
    smoothX: 0.5,
    smoothY: 0.5,
    smoothNx: 0,
    smoothNy: 0,
    energy: 0,
  };

  // Particle system (normalized to matrix geometry so resizes stay seamless)
  const STREAM_COUNT = 150;
  const MOTE_COUNT = 64;
  const streamParticles = [];
  const ambientMotes = [];

  function pickEmitter(seed) {
    const idx = Math.floor(seed * dissolveEmitters.length) % dissolveEmitters.length;
    return dissolveEmitters[idx];
  }

  function resetStreamParticle(p, initial = false) {
    const em = pickEmitter(Math.random());
    // Ray starts at the chosen outer edge module and jumps cleanly outside the protected quiet zone
    const startModuleX = (em.c + 0.5) / size;
    const startModuleY = (em.r + 0.5) / size;

    // Determine minimum travel along flow vector to clear the protected quiet zone
    // Convert module center into QR-relative coords (0..1)
    p.originX = startModuleX;
    p.originY = startModuleY;
    p.u = em.u;
    p.age = initial ? Math.random() : 0;
    p.life = 0.75 + Math.random() * 1.15;
    p.speed = 0.24 + Math.random() * 0.34 + em.u * 0.14;
    p.lateralAmp = (Math.random() - 0.5) * 0.045;
    p.lateralFreq = 1.6 + Math.random() * 2.2;
    p.phase = Math.random() * Math.PI * 2;
    p.size = 0.85 + Math.random() * 1.25;
    p.hueMix = Math.random(); // 0 = cyan, 1 = mint
    p.tailScale = 0.032 + Math.random() * 0.055;
    // Slight angular spread around main laminar direction
    const spread = (Math.random() - 0.5) * 0.22;
    p.dirX = Math.cos(FLOW_ANGLE + spread);
    p.dirY = Math.sin(FLOW_ANGLE + spread);
    // Offset distance outside quiet zone so particles emerge smoothly right beyond 2.65 modules
    p.launchOffsetModules = PROTECTED_QUIET_MODULES + 0.22 + Math.random() * 0.85;
  }

  for (let i = 0; i < STREAM_COUNT; i++) {
    const p = {};
    resetStreamParticle(p, true);
    streamParticles.push(p);
  }

  for (let i = 0; i < MOTE_COUNT; i++) {
    // Distribute weightless micro-motes across the canvas perimeter
    const angle = Math.random() * Math.PI * 2;
    ambientMotes.push({
      nx: Math.random(),
      ny: Math.random(),
      vx: FLOW_COS * (0.012 + Math.random() * 0.022),
      vy: FLOW_SIN * (0.012 + Math.random() * 0.022),
      r: 0.7 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      freq: 0.7 + Math.random() * 1.1,
      hueMix: Math.random(),
      driftAngle: angle,
    });
  }

  // Laminar flow lines passing around the monolith in the outer void
  const flowRibbons = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    flowRibbons.push({
      offsetFrac: -0.52 + t * 1.04,
      phase: i * 0.73,
      speed: 0.14 + (i % 4) * 0.04,
      alpha: 0.035 + (i % 3) * 0.018,
      hueMix: (i * 0.37) % 1,
      curveAmp: 0.03 + (i % 5) * 0.012,
    });
  }

  function renderMatrixToCache() {
    matrixCanvas.width = Math.max(1, Math.round(cssWidth * dpr));
    matrixCanvas.height = Math.max(1, Math.round(cssHeight * dpr));
    const mctx = matrixCtx;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.clearRect(0, 0, cssWidth, cssHeight);

    const hasTopLeftFinder = verifyFinderBlock(bits, size, 0, 0);
    const hasTopRightFinder = verifyFinderBlock(bits, size, 0, size - 7);
    const hasBottomLeftFinder = verifyFinderBlock(bits, size, size - 7, 0);
    const hasAlignment =
      size >= 25 && verifyAlignmentBlock(bits, size, size - 9, size - 9);

    const isHandledSpecial = (r, c) => {
      if (hasTopLeftFinder && r < 7 && c < 7) return true;
      if (hasTopRightFinder && r < 7 && c >= size - 7) return true;
      if (hasBottomLeftFinder && r >= size - 7 && c < 7) return true;
      if (
        hasAlignment &&
        r >= size - 9 &&
        r <= size - 5 &&
        c >= size - 9 &&
        c <= size - 5
      ) {
        return true;
      }
      return false;
    };

    // 1. Subtle micro-aura around active data modules (kept tight so 0-cell centers remain obsidian-dark)
    mctx.save();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!bits[r * size + c] || isHandledSpecial(r, c)) continue;
        const u = moduleFlowCoord(r, c, size);
        if (u < 0.22) continue;
        const cx = qrLeft + (c + 0.5) * cell;
        const cy = qrTop + (r + 0.5) * cell;
        const glowAlpha = smoothstep(0.22, 1.0, u) * 0.14;
        const rad = cell * 0.85;
        const grad = mctx.createRadialGradient(cx, cy, cell * 0.15, cx, cy, rad);
        grad.addColorStop(0, `rgba(56, 232, 255, ${glowAlpha})`);
        grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
        mctx.fillStyle = grad;
        mctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
    }
    mctx.restore();

    // 2. Data & timing modules: connected aerodynamic fluid-precision geometry
    const inset = cell * 0.068;
    const modSpan = cell - inset * 2;
    const cornerR = cell * 0.27;
    const bridgeOverlap = Math.max(0.75, cell * 0.09);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!bits[r * size + c] || isHandledSpecial(r, c)) continue;

        const x = qrLeft + c * cell;
        const y = qrTop + r * cell;
        const u = moduleFlowCoord(r, c, size);
        const fill = moduleColorAt(u);
        mctx.fillStyle = fill;

        const up =
          r > 0 && bits[(r - 1) * size + c] && !isHandledSpecial(r - 1, c);
        const down =
          r < size - 1 &&
          bits[(r + 1) * size + c] &&
          !isHandledSpecial(r + 1, c);
        const left =
          c > 0 && bits[r * size + (c - 1)] && !isHandledSpecial(r, c - 1);
        const right =
          c < size - 1 &&
          bits[r * size + (c + 1)] &&
          !isHandledSpecial(r, c + 1);

        // Draw primary centered rounded body (ensures center sample point is 100% solid)
        roundedRectPath(
          mctx,
          x + inset,
          y + inset,
          modSpan,
          modSpan,
          cornerR
        );
        mctx.fill();

        // Seamless horizontal & vertical trace bridges across shared 1-1 edges
        if (right) {
          mctx.fillRect(
            x + cell * 0.5,
            y + inset,
            cell * 0.5 + bridgeOverlap,
            modSpan
          );
        }
        if (left) {
          mctx.fillRect(
            x - bridgeOverlap,
            y + inset,
            cell * 0.5 + bridgeOverlap,
            modSpan
          );
        }
        if (down) {
          mctx.fillRect(
            x + inset,
            y + cell * 0.5,
            modSpan,
            cell * 0.5 + bridgeOverlap
          );
        }
        if (up) {
          mctx.fillRect(
            x + inset,
            y - bridgeOverlap,
            modSpan,
            cell * 0.5 + bridgeOverlap
          );
        }

        // Subtle aerodynamic chamfer fin on outer-right dissolving active modules
        if (!right && !up && u > 0.72) {
          const finLen = cell * 0.14 * smoothstep(0.72, 1.0, u);
          mctx.beginPath();
          mctx.moveTo(x + cell - inset - cornerR * 0.4, y + inset);
          mctx.lineTo(x + cell - inset + finLen, y + inset - finLen * 0.36);
          mctx.lineTo(x + cell - inset, y + inset + cornerR * 0.6);
          mctx.closePath();
          mctx.fill();
        }
      }
    }

    // 3. Precision machined top-left micro-highlight on solid data cells (gives engineered crispness)
    mctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    const edgeThick = Math.max(0.7, cell * 0.06);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!bits[r * size + c] || isHandledSpecial(r, c)) continue;
        const up = r > 0 && bits[(r - 1) * size + c];
        if (!up) {
          mctx.fillRect(
            qrLeft + c * cell + inset + cornerR * 0.65,
            qrTop + r * cell + inset,
            Math.max(1, modSpan - cornerR * 1.3),
            edgeThick
          );
        }
      }
    }

    // 4. Precision 7x7 Finder Patterns (gradient-tinted across the flow direction)
    const drawFinder = (r0, c0, ringFill = '#faf8f2', coreFill = '#fcfaf4') => {
      const fx = qrLeft + c0 * cell;
      const fy = qrTop + r0 * cell;
      const outerSpan = 7 * cell;
      const holeInset = cell;
      const holeSpan = 5 * cell;
      const coreInset = 2 * cell;
      const coreSpan = 3 * cell;

      // Whisper-soft teal rim glow strictly around outer perimeter
      mctx.save();
      mctx.shadowColor = 'rgba(56, 232, 255, 0.25)';
      mctx.shadowBlur = cell * 0.45;

      // Outer 7x7 ring via evenodd fill (zero subpixel seams)
      mctx.beginPath();
      traceChamferedRect(mctx, fx, fy, outerSpan, outerSpan, cell * 0.38, false);
      traceChamferedRect(
        mctx,
        fx + holeInset,
        fy + holeInset,
        holeSpan,
        holeSpan,
        cell * 0.22,
        true
      );
      mctx.fillStyle = ringFill;
      mctx.fill('evenodd');

      // Inner 3x3 precision core
      mctx.beginPath();
      traceChamferedRect(
        mctx,
        fx + coreInset,
        fy + coreInset,
        coreSpan,
        coreSpan,
        cell * 0.28,
        false
      );
      mctx.fillStyle = coreFill;
      mctx.fill();
      mctx.restore();

      // Subtle machined inner bevel line on finder core
      mctx.save();
      mctx.beginPath();
      traceChamferedRect(
        mctx,
        fx + coreInset + cell * 0.22,
        fy + coreInset + cell * 0.22,
        coreSpan - cell * 0.44,
        coreSpan - cell * 0.44,
        cell * 0.16,
        false
      );
      mctx.strokeStyle = 'rgba(20, 184, 166, 0.16)';
      mctx.lineWidth = Math.max(0.75, cell * 0.06);
      mctx.stroke();
      mctx.restore();
    };

    if (hasTopLeftFinder) drawFinder(0, 0, '#faf8f2', '#fcfaf4');
    if (hasTopRightFinder) drawFinder(0, size - 7, '#8ff0ff', '#a8f8ff');
    if (hasBottomLeftFinder) drawFinder(size - 7, 0, '#ebfcf8', '#f2fdfb');

    // 5. Precision 5x5 Alignment Pattern
    if (hasAlignment) {
      const ax = qrLeft + (size - 9) * cell;
      const ay = qrTop + (size - 9) * cell;
      const outerSpan = 5 * cell;
      const holeInset = cell;
      const holeSpan = 3 * cell;

      mctx.save();
      mctx.beginPath();
      traceChamferedRect(mctx, ax, ay, outerSpan, outerSpan, cell * 0.28, false);
      traceChamferedRect(
        mctx,
        ax + holeInset,
        ay + holeInset,
        holeSpan,
        holeSpan,
        cell * 0.16,
        true
      );
      mctx.fillStyle = '#92fce5';
      mctx.fill('evenodd');

      // Center 1x1 alignment dot
      roundedRectPath(
        mctx,
        ax + 2 * cell + cell * 0.04,
        ay + 2 * cell + cell * 0.04,
        cell * 0.92,
        cell * 0.92,
        cell * 0.22
      );
      mctx.fillStyle = '#a8fdf0';
      mctx.fill();
      mctx.restore();
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width > 8 ? rect.width : canvas.clientWidth || 440;
    const h = rect.height > 8 ? rect.height : canvas.clientHeight || w;
    cssWidth = w;
    cssHeight = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetW = Math.max(1, Math.round(cssWidth * dpr));
    const targetH = Math.max(1, Math.round(cssHeight * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const minDim = Math.min(cssWidth, cssHeight);
    const totalModules = size + QUIET_MODULES * 2;
    cell = minDim / totalModules;
    qrSize = size * cell;
    qrLeft = (cssWidth - qrSize) * 0.5;
    qrTop = (cssHeight - qrSize) * 0.5;
    protectedDist = PROTECTED_QUIET_MODULES * cell;

    renderMatrixToCache();
  }

  function getBloomLobes(time) {
    const breath1 = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(time * 0.92));
    const breath2 = 0.18 + 0.82 * (0.5 + 0.5 * Math.sin(time * 0.74 + 2.35));
    return [
      {
        nx: 0.5 + 0.34 * Math.cos(time * 0.58 + 0.4) + pointer.smoothNx * 0.08,
        ny: 0.48 + 0.3 * Math.sin(time * 0.43) + pointer.smoothNy * 0.08,
        intensity: breath1,
        radNorm: 0.38,
      },
      {
        nx: 0.52 + 0.32 * Math.sin(time * 0.47 + 2.1),
        ny: 0.48 + 0.31 * Math.cos(time * 0.62 + 1.0),
        intensity: breath2,
        radNorm: 0.34,
      },
    ];
  }

  function drawBackground(time) {
    // Deep obsidian base
    ctx.fillStyle = '#030709';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Moving, breathing dark-teal/cyan atmospheric fields behind matrix (strictly dark for 0-cell contrast)
    const lobes = getBloomLobes(time);
    for (let i = 0; i < lobes.length; i++) {
      const lb = lobes[i];
      const cx = qrLeft + lb.nx * qrSize;
      const cy = qrTop + lb.ny * qrSize;
      const bgRad = Math.max(cssWidth, cssHeight) * 0.58;
      const a0 = (i === 0 ? 0.32 : 0.24) * (0.35 + 0.65 * lb.intensity);
      const atmos = ctx.createRadialGradient(cx, cy, cell * 1.5, cx, cy, bgRad);
      atmos.addColorStop(0, `rgba(14, 72, 82, ${a0.toFixed(3)})`);
      atmos.addColorStop(0.42, `rgba(7, 34, 42, ${(a0 * 0.65).toFixed(3)})`);
      atmos.addColorStop(1, 'rgba(3, 7, 9, 0)');
      ctx.fillStyle = atmos;
      ctx.fillRect(0, 0, cssWidth, cssHeight);
    }

    // Quiet pointer atmospheric aura (deep dark-teal, strictly low luminance)
    if (pointer.energy > 0.01) {
      const px = pointer.smoothX * cssWidth;
      const py = pointer.smoothY * cssHeight;
      const pRad = cssWidth * 0.34;
      const pGrad = ctx.createRadialGradient(px, py, 0, px, py, pRad);
      pGrad.addColorStop(0, `rgba(20, 128, 136, ${0.11 * pointer.energy})`);
      pGrad.addColorStop(0.5, `rgba(10, 62, 72, ${0.045 * pointer.energy})`);
      pGrad.addColorStop(1, 'rgba(10, 62, 72, 0)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(0, 0, cssWidth, cssHeight);
    }
  }

  function drawOuterFlowLines(time) {
    // Gossamer aerodynamic streamlines sweeping past the QR monolith, masked out of quiet zone
    const cx = cssWidth * 0.5;
    const cy = cssHeight * 0.5;
    const diag = Math.hypot(cssWidth, cssHeight) * 0.62;
    const perpX = -FLOW_SIN;
    const perpY = FLOW_COS;

    ctx.save();
    ctx.lineWidth = Math.max(0.75, cell * 0.065);
    const fadeStart = protectedDist + cell * 0.25;
    const fadeFull = protectedDist + cell * 1.1;

    for (let i = 0; i < flowRibbons.length; i++) {
      const rb = flowRibbons[i];
      const lat = rb.offsetFrac * cssWidth * 0.82;
      const ox = cx + perpX * lat;
      const oy = cy + perpY * lat;

      const segments = 22;
      let prevX = 0;
      let prevY = 0;
      let prevAlpha = 0;

      for (let s = 0; s <= segments; s++) {
        const u = s / segments; // 0..1 along flow axis
        const along = (u - 0.5) * diag * 1.7;
        const wave =
          Math.sin(u * 5.2 - time * rb.speed * 4.5 + rb.phase) *
          cssWidth *
          rb.curveAmp;
        const px = ox + FLOW_COS * along + perpX * wave;
        const py = oy + FLOW_SIN * along + perpY * wave;

        const dBox = distToMatrixBox(px, py, qrLeft, qrTop, qrSize);
        const mask = smoothstep(fadeStart, fadeFull, dBox);
        const edgeFade = Math.sin(u * Math.PI);
        const alpha = rb.alpha * mask * edgeFade;

        if (s > 0 && (alpha > 0.003 || prevAlpha > 0.003)) {
          const segAlpha = (alpha + prevAlpha) * 0.5;
          const color =
            rb.hueMix < 0.5
              ? `rgba(45, 212, 235, ${segAlpha})`
              : `rgba(94, 252, 224, ${segAlpha})`;
          ctx.strokeStyle = color;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
        prevX = px;
        prevY = py;
        prevAlpha = alpha;
      }
    }
    ctx.restore();
  }

  function drawCornerPrecisionTicks(time) {
    // Minimalist hairline registration brackets positioned cleanly outside the quiet zone
    const pad = protectedDist + cell * 0.48;
    const left = qrLeft - pad;
    const top = qrTop - pad;
    const right = qrLeft + qrSize + pad;
    const bottom = qrTop + qrSize + pad;
    const arm = cell * 1.55;
    const pulse = 0.78 + 0.22 * Math.sin(time * 1.4);

    ctx.save();
    ctx.lineWidth = Math.max(0.8, cell * 0.065);
    ctx.lineCap = 'round';

    const drawBracket = (bx, by, dx, dy, isDissolveCorner) => {
      const gradX = ctx.createLinearGradient(bx, by, bx + dx * arm, by);
      gradX.addColorStop(0, `rgba(94, 252, 224, ${0.26 * pulse})`);
      gradX.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.strokeStyle = gradX;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dx * (isDissolveCorner ? arm * 0.62 : arm), by);
      ctx.stroke();

      const gradY = ctx.createLinearGradient(bx, by, bx, by + dy * arm);
      gradY.addColorStop(0, `rgba(56, 232, 255, ${0.26 * pulse})`);
      gradY.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.strokeStyle = gradY;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + dy * (isDissolveCorner ? arm * 0.62 : arm));
      ctx.stroke();

      // Tiny corner micro-node
      ctx.fillStyle = `rgba(140, 252, 240, ${0.42 * pulse})`;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.0, cell * 0.08), 0, Math.PI * 2);
      ctx.fill();
    };

    drawBracket(left, top, 1, 1, false);
    drawBracket(right, bottom, -1, -1, false);
    drawBracket(left, bottom, 1, -1, false);
    // Upper-right bracket subtly dissolves along the kinetic flow
    drawBracket(right, top, -1, 1, true);
    ctx.restore();
  }

  function updateAndDrawParticles(dt, time) {
    const px = pointer.smoothX * cssWidth;
    const py = pointer.smoothY * cssHeight;
    const pointerActive = pointer.energy > 0.01;
    const pointerRadius = cssWidth * 0.22;

    // 1. Ambient weightless micro-motes in outer obsidian space
    ctx.save();
    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i];
      if (!reducedMotion) {
        m.nx += m.vx * dt;
        m.ny += m.vy * dt;
        if (m.nx > 1.06) m.nx = -0.06;
        if (m.nx < -0.06) m.nx = 1.06;
        if (m.ny > 1.06) m.ny = -0.06;
        if (m.ny < -0.06) m.ny = 1.06;
      }

      const x = m.nx * cssWidth;
      const y = m.ny * cssHeight;
      const dBox = distToMatrixBox(x, y, qrLeft, qrTop, qrSize);
      const safeMask = smoothstep(protectedDist + cell * 0.1, protectedDist + cell * 0.9, dBox);
      if (safeMask <= 0.01) continue;

      const edgeMask =
        smoothstep(0, cssWidth * 0.08, x) *
        smoothstep(cssWidth, cssWidth * 0.92, x) *
        smoothstep(0, cssHeight * 0.08, y) *
        smoothstep(cssHeight, cssHeight * 0.92, y);

      const twinkle = 0.45 + 0.55 * Math.sin(time * m.freq + m.phase);
      const alpha = 0.55 * safeMask * edgeMask * twinkle;
      if (alpha <= 0.01) continue;

      const color =
        m.hueMix < 0.5
          ? `rgba(56, 232, 255, ${alpha})`
          : `rgba(94, 252, 224, ${alpha})`;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Kinetic laminar stream particles emerging cleanly beyond the protected quiet zone
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < streamParticles.length; i++) {
      const p = streamParticles[i];
      if (!reducedMotion) {
        p.age += dt;
        if (p.age >= p.life) {
          resetStreamParticle(p, false);
        }
      }

      const lifeProgress = clamp(p.age / p.life, 0, 1);
      // Base position starts at emitter inside matrix, then projects past protectedDist
      const startX = qrLeft + p.originX * qrSize;
      const startY = qrTop + p.originY * qrSize;

      // Compute ray exit from matrix box so every stream particle launches at the quiet-zone perimeter
      const maxEdgeDist =
        p.dirX >= 0
          ? (qrLeft + qrSize - startX) / Math.max(0.12, p.dirX)
          : (qrLeft - startX) / Math.min(-0.12, p.dirX);
      const vertEdgeDist =
        p.dirY <= 0
          ? (qrTop - startY) / Math.min(-0.12, p.dirY)
          : (qrTop + qrSize - startY) / Math.max(0.12, p.dirY);
      const exitToBorder = Math.max(0, Math.min(maxEdgeDist, vertEdgeDist));

      const launchDist = exitToBorder + p.launchOffsetModules * cell;
      const travelDist = launchDist + p.age * p.speed * cssWidth * 0.42;

      const perpX = -p.dirY;
      const perpY = p.dirX;
      const curl =
        Math.sin(p.age * p.lateralFreq + p.phase) *
        p.lateralAmp *
        cssWidth *
        (0.35 + lifeProgress);

      let hx = startX + p.dirX * travelDist + perpX * curl;
      let hy = startY + p.dirY * travelDist + perpY * curl;

      // Subtle tactile aerodynamic deflection near pointer
      if (pointerActive) {
        const dx = hx - px;
        const dy = hy - py;
        const distP = Math.hypot(dx, dy);
        if (distP > 1 && distP < pointerRadius) {
          const push = (1 - distP / pointerRadius) * cell * 1.15 * pointer.energy;
          hx += (dx / distP) * push;
          hy += (dy / distP) * push;
        }
      }

      const dBoxHead = distToMatrixBox(hx, hy, qrLeft, qrTop, qrSize);
      const quietMask = smoothstep(
        protectedDist + cell * 0.05,
        protectedDist + cell * 0.75,
        dBoxHead
      );
      if (quietMask <= 0.01) continue;

      // Fade smoothly in as it emerges, and vanish cleanly before canvas edge
      const lifeEnv =
        smoothstep(0, 0.16, lifeProgress) * (1 - smoothstep(0.48, 1.0, lifeProgress));
      const canvasEdgeMask =
        smoothstep(0, cssWidth * 0.05, hx) *
        smoothstep(cssWidth, cssWidth * 0.94, hx) *
        smoothstep(0, cssHeight * 0.05, hy) *
        smoothstep(cssHeight, cssHeight * 0.94, hy);

      const alpha = 0.85 * quietMask * lifeEnv * canvasEdgeMask;
      if (alpha <= 0.015) continue;

      const tailLen = p.tailScale * cssWidth * (0.45 + p.speed * 1.1);
      const tx = hx - p.dirX * tailLen;
      const ty = hy - p.dirY * tailLen;

      // Clamp tail end so streak never visually enters protected quiet zone
      const dBoxTail = distToMatrixBox(tx, ty, qrLeft, qrTop, qrSize);
      const tailSafe = smoothstep(protectedDist, protectedDist + cell * 0.5, dBoxTail);

      const rCol = Math.round(lerp(48, 96, p.hueMix));
      const gCol = Math.round(lerp(232, 252, p.hueMix));
      const bCol = Math.round(lerp(255, 224, p.hueMix));

      const grad = ctx.createLinearGradient(tx, ty, hx, hy);
      grad.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, 0)`);
      grad.addColorStop(0.55, `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha * 0.35 * tailSafe})`);
      grad.addColorStop(1, `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Crisp luminous head glint
      ctx.fillStyle = `rgba(210, 255, 252, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(hx, hy, p.size * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMatrixKineticSheen(time) {
    if (reducedMotion) return;

    // Moving, breathing luminous bloom sweeping strictly across active 1-modules
    const lobes = getBloomLobes(time);
    const px = pointer.smoothX * cssWidth;
    const py = pointer.smoothY * cssHeight;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < activeDataCenters.length; i++) {
      const m = activeDataCenters[i];
      const mx = (m.c + 0.5) / size;
      const my = (m.r + 0.5) / size;

      let bloom = 0;
      for (let l = 0; l < lobes.length; l++) {
        const lb = lobes[l];
        const d = Math.hypot(mx - lb.nx, my - lb.ny);
        if (d < lb.radNorm) {
          const w = 1 - d / lb.radNorm;
          bloom += w * w * lb.intensity;
        }
      }

      const cx = qrLeft + mx * qrSize;
      const cy = qrTop + my * qrSize;
      if (pointer.energy > 0.01) {
        const pd = Math.hypot(cx - px, cy - py);
        if (pd < cell * 4.8) {
          bloom += (1 - pd / (cell * 4.8)) * 0.45 * pointer.energy;
        }
      }

      if (bloom <= 0.04) continue;
      const b = Math.min(1, bloom);

      // Soft bloom halo strictly centered on active module
      const haloR = cell * (0.85 + b * 0.65);
      const hg = ctx.createRadialGradient(cx, cy, cell * 0.1, cx, cy, haloR);
      hg.addColorStop(0, `rgba(110, 255, 238, ${(0.34 * b).toFixed(3)})`);
      hg.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = hg;
      ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);

      // Bright core lift
      const r = cell * 0.39;
      ctx.fillStyle = `rgba(185, 255, 250, ${(0.42 * b).toFixed(3)})`;
      roundedRectPath(ctx, cx - r, cy - r, r * 2, r * 2, r * 0.52);
      ctx.fill();
    }
    ctx.restore();
  }

  // Animation loop
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;
  let destroyed = false;

  function frame(ts) {
    if (destroyed) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    elapsed += dt;

    // Smooth pointer damping
    const damp = 1 - Math.exp(-dt * 8);
    pointer.smoothX = lerp(pointer.smoothX, pointer.x, damp);
    pointer.smoothY = lerp(pointer.smoothY, pointer.y, damp);
    pointer.smoothNx = lerp(pointer.smoothNx, pointer.nx, damp);
    pointer.smoothNy = lerp(pointer.smoothNy, pointer.ny, damp);
    pointer.energy = lerp(pointer.energy, pointer.active ? 1 : 0, 1 - Math.exp(-dt * 5));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawBackground(elapsed);
    drawOuterFlowLines(elapsed);
    drawCornerPrecisionTicks(elapsed);
    updateAndDrawParticles(dt, elapsed);

    // Composite cached razor-sharp QR matrix
    ctx.drawImage(matrixCanvas, 0, 0, cssWidth, cssHeight);

    // Subtle light sweep strictly over active modules
    drawMatrixKineticSheen(elapsed);

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function handlePointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    pointer.x = x;
    pointer.y = y;
    pointer.nx = (x - 0.5) * 2;
    pointer.ny = (y - 0.5) * 2;
    pointer.active = true;
  }

  function handlePointerLeave() {
    pointer.active = false;
    pointer.nx = 0;
    pointer.ny = 0;
  }

  function handleReducedMotionChange(e) {
    reducedMotion = Boolean(e.matches);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (reducedMotion) {
      frame(performance.now());
    } else {
      lastTs = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  let resizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) {
        frame(performance.now());
      }
    });
    resizeObserver.observe(canvas);
  }

  window.addEventListener('resize', resize);
  canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
  canvas.addEventListener('pointerleave', handlePointerLeave);
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
  }

  resize();
  rafId = window.requestAnimationFrame(frame);

  return () => {
    destroyed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerleave', handlePointerLeave);
    if (reducedMotionQuery && typeof reducedMotionQuery.removeEventListener === 'function') {
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
    }
  };
}
