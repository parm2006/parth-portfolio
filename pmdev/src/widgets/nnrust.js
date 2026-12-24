import parthDigits from './parth-digits.json';

const PENCIL_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M3 21l3.6-.8L20.2 6.6a1.8 1.8 0 0 0 0-2.5l-.3-.3a1.8 1.8 0 0 0-2.5 0L3.8 17.4 3 21z' fill='%23FF7A3D' stroke='%23F5F2EB' stroke-width='1.5' stroke-linejoin='round'/%3E%3Cpath d='M3 21l1.2-3.2 2 2L3 21z' fill='%23C6F432'/%3E%3C/svg%3E") 2 21, crosshair`;

function renderActivationGrid(ctx, data, cols, rows, accentRgb) {
  let maxV = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] > maxV) maxV = data[i];
  }
  const scale = maxV > 1e-6 ? 1 / maxV : 0;
  const img = ctx.createImageData(cols, rows);
  for (let i = 0; i < cols * rows; i++) {
    const t = Math.min(1, Math.max(0, (data[i] || 0) * scale));
    const k = i * 4;
    img.data[k] = Math.round(14 + accentRgb[0] * t);
    img.data[k + 1] = Math.round(8 + accentRgb[1] * t);
    img.data[k + 2] = Math.round(6 + accentRgb[2] * t);
    img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

export function mount(el) {
  const noteEl = el.querySelector('.w-note');
  const root = document.createElement('div');
  root.className = 'nn-widget';
  root.innerHTML = `
    <style>
      .nn-widget { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .nn-top-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .nn-pred-pill {
        font-family: var(--font-mono);
        font-size: 0.76rem;
        padding: 6px 12px;
        border-radius: 999px;
        border: 1px solid rgba(198,244,50,0.34);
        background: rgba(198,244,50,0.1);
        color: #F5F2EB;
        font-variant-numeric: tabular-nums;
      }
      .nn-pred-pill strong { color: #C6F432; }
      .nn-box {
        padding: 14px;
        border-radius: 14px;
        border: 1px solid rgba(255,122,61,0.38);
        background: #140805;
        overflow: hidden;
      }
      .nn-grid {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 16px;
        align-items: start;
      }
      .nn-pad-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .nn-draw {
        width: 176px;
        height: 176px;
        display: block;
        border-radius: 10px;
        border: 1.5px dashed rgba(255,122,61,0.55);
        background: #090402;
        cursor: ${PENCIL_CURSOR};
        touch-action: none;
      }
      .nn-mini-row {
        display: flex;
        align-items: flex-end;
        justify-content: center;
        gap: 10px;
      }
      .nn-mini-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        font-family: var(--font-mono);
        font-size: 0.65rem;
        color: #C8C4D8;
      }
      .nn-mini-canvas {
        display: block;
        border-radius: 5px;
        border: 1px solid rgba(245,242,235,0.2);
        background: #090402;
        image-rendering: pixelated;
      }
      .nn-probs {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        padding-top: 2px;
      }
      .nn-prob-row {
        display: grid;
        grid-template-columns: 16px minmax(0, 1fr) 48px;
        align-items: center;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.74rem;
        font-variant-numeric: tabular-nums;
      }
      .nn-prob-row.is-top { color: #C6F432; font-weight: 700; }
      .nn-prob-track {
        height: 9px;
        border-radius: 999px;
        background: rgba(255,255,255,0.08);
        overflow: hidden;
      }
      .nn-prob-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: #FF7A3D;
        transition: width .12s ease-out, background-color .12s;
      }
      .nn-prob-row.is-top .nn-prob-fill {
        background: #C6F432;
        box-shadow: 0 0 8px rgba(198,244,50,0.45);
      }
      .nn-prob-pct { text-align: right; color: #C8C4D8; }
      .nn-prob-row.is-top .nn-prob-pct { color: #C6F432; }
      .nn-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        align-items: center;
      }
      .nn-preset-label {
        font-family: var(--font-mono);
        font-size: 0.68rem;
        color: #C8C4D8;
        margin-right: 3px;
      }
      .nn-preset-btn {
        min-width: 28px;
        height: 28px;
        padding: 0 7px;
        border-radius: 7px;
        border: 1px solid rgba(255,122,61,0.34);
        background: rgba(255,122,61,0.1);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color .14s, border-color .14s, color .14s;
      }
      .nn-preset-btn:hover,
      .nn-preset-btn.is-active {
        background: #FF7A3D;
        border-color: #FF7A3D;
        color: #08080D;
      }
      @media (max-width: 900px) {
        .nn-preset-btn {
          min-width: 44px;
          height: 44px;
          font-size: 0.82rem;
        }
      }
      .nn-stats {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        font-variant-numeric: tabular-nums;
      }
      .nn-stat-pill {
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(255,122,61,0.14);
        border: 1px solid rgba(255,122,61,0.34);
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .nn-stat-pill span { color: #C8C4D8; font-size: 0.65rem; }
      .nn-stat-pill strong { color: #F5F2EB; line-height: 1.35; overflow-wrap: anywhere; }
      .nn-stat-pill strong.is-hi { color: #C6F432; }
      @media (max-width: 680px) {
        .nn-grid { grid-template-columns: 1fr; }
        .nn-draw { width: 164px; height: 164px; }
      }
      @media (max-width: 420px) {
        .nn-stats { grid-template-columns: 1fr; }
      }
    </style>

    <div class="nn-top-bar">
      <div class="w-controls">
        <button type="button" class="w-btn" data-action="draw-sample" aria-label="Draw a Number (sample hand-drawn digit WASM inference)">Draw a Number</button>
        <button type="button" class="w-btn" data-action="clear">Clear</button>
      </div>
      <div class="nn-pred-pill" data-out="pred" role="status" aria-live="polite" aria-atomic="true">—</div>
    </div>

    <div class="nn-box">
      <div class="nn-grid">
        <div class="nn-pad-col">
          <canvas class="nn-draw" width="224" height="224" tabindex="0" role="img" aria-label="MNIST digit drawing canvas. Draw with a pointer, press Space or Enter to load a sample digit, or use the 0–9 preset buttons below."></canvas>
          <div class="nn-mini-row">
            <div class="nn-mini-item">
              <canvas class="nn-mini-canvas" data-canvas="in28" width="28" height="28" style="width:42px;height:42px"></canvas>
              <span>28×28 COM</span>
            </div>
            <div class="nn-mini-item">
              <canvas class="nn-mini-canvas" data-canvas="h1" width="16" height="8" style="width:84px;height:42px"></canvas>
              <span>h1 [128]</span>
            </div>
            <div class="nn-mini-item">
              <canvas class="nn-mini-canvas" data-canvas="h2" width="8" height="8" style="width:42px;height:42px"></canvas>
              <span>h2 [64]</span>
            </div>
          </div>
        </div>
        <div class="nn-probs" role="list" aria-label="Digit probabilities"></div>
      </div>
    </div>

    <div class="nn-presets" data-nn-presets role="group" aria-label="Sample digit presets">
      <span class="nn-preset-label">Presets:</span>
    </div>

    <div class="nn-stats" aria-label="Measured MNIST benchmarks">
      <div class="nn-stat-pill"><span>MNIST Accuracy (MLP)</span><strong class="is-hi">96.69%</strong></div>
      <div class="nn-stat-pill"><span>b=1 (i5-9400 x64)</span><strong class="is-hi">37.0 µs MNIST · 141.2 µs dense</strong></div>
      <div class="nn-stat-pill"><span>Node v20 V8 WASM</span><strong>51.8 µs median MNIST (p95 62.7 µs)</strong></div>
      <div class="nn-stat-pill"><span>Dependencies</span><strong>std + rand only</strong></div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const drawCanvas = root.querySelector('.nn-draw');
  const dctx = drawCanvas.getContext('2d', { willReadFrequently: true });
  const c28 = root.querySelector('[data-canvas="in28"]');
  const ctx28 = c28.getContext('2d', { willReadFrequently: true });
  const h1Canvas = root.querySelector('[data-canvas="h1"]');
  const h1Ctx = h1Canvas.getContext('2d');
  const h2Canvas = root.querySelector('[data-canvas="h2"]');
  const h2Ctx = h2Canvas.getContext('2d');

  const probsContainer = root.querySelector('.nn-probs');
  const probRows = [];
  const probFills = [];
  const probPcts = [];
  for (let d = 0; d < 10; d++) {
    const row = document.createElement('div');
    row.className = 'nn-prob-row';
    row.setAttribute('role', 'listitem');
    row.dataset.probRow = String(d);
    row.innerHTML = `<span>${d}</span><div class="nn-prob-track"><div class="nn-prob-fill"></div></div><span class="nn-prob-pct">0.0%</span>`;
    probsContainer.append(row);
    probRows.push(row);
    probFills.push(row.querySelector('.nn-prob-fill'));
    probPcts.push(row.querySelector('.nn-prob-pct'));
  }

  const predOut = root.querySelector('[data-out="pred"]');

  let wasm = null;
  let wasmWarmed = false;
  let mem = null;
  let isDefaultSample = false;
  let userInteracted = false;
  let rafScheduled = false;
  let rafId = 0;
  let sampleAnimRaf = 0;
  let lastSampleKey = null;

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function getAvailableDigitKeys() {
    const raw = parthDigits?.digits && typeof parthDigits.digits === 'object' ? parthDigits.digits : {};
    return Object.keys(raw).filter(
      (k) => Array.isArray(raw[k]) && raw[k].some((stroke) => Array.isArray(stroke) && stroke.length > 0),
    );
  }

  function stopSampleAnimation() {
    if (sampleAnimRaf) {
      cancelAnimationFrame(sampleAnimRaf);
      sampleAnimRaf = 0;
    }
  }

  function clearCanvasSurface() {
    dctx.fillStyle = '#000';
    dctx.fillRect(0, 0, 224, 224);
    ctx28.fillStyle = '#000';
    ctx28.fillRect(0, 0, 28, 28);
    h1Ctx.fillStyle = '#090402';
    h1Ctx.fillRect(0, 0, 16, 8);
    h2Ctx.fillStyle = '#090402';
    h2Ctx.fillRect(0, 0, 8, 8);
  }

  function resetOutputs() {
    for (let d = 0; d < 10; d++) {
      probRows[d].classList.remove('is-top');
      probFills[d].style.width = '0%';
      probPcts[d].textContent = '0.0%';
    }
    predOut.textContent = wasm ? 'Draw a digit — idle' : 'Loading Rust WASM…';
  }

  function normalizeCenterOfMass28() {
    const src = dctx.getImageData(0, 0, 224, 224).data;
    let minX = 224, maxX = -1, minY = 224, maxY = -1;
    let inkPixels = 0;
    for (let y = 0; y < 224; y++) {
      for (let x = 0; x < 224; x++) {
        if (src[(y * 224 + x) * 4] > 20) {
          inkPixels += 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    ctx28.fillStyle = '#000';
    ctx28.fillRect(0, 0, 28, 28);
    if (maxX < minX || inkPixels < 6) return null;

    const bw = Math.max(1, maxX - minX + 1);
    const bh = Math.max(1, maxY - minY + 1);
    const scale = 20 / Math.max(bw, bh);
    const tw = bw * scale;
    const th = bh * scale;
    const ox = (28 - tw) / 2;
    const oy = (28 - th) / 2;

    ctx28.imageSmoothingEnabled = true;
    ctx28.imageSmoothingQuality = 'high';
    ctx28.drawImage(drawCanvas, minX, minY, bw, bh, ox, oy, tw, th);

    const rough = ctx28.getImageData(0, 0, 28, 28);
    let mass = 0;
    let cx = 0;
    let cy = 0;
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < 28; x++) {
        const v = rough.data[(y * 28 + x) * 4];
        mass += v;
        cx += x * v;
        cy += y * v;
      }
    }
    if (mass < 120) {
      ctx28.fillStyle = '#000';
      ctx28.fillRect(0, 0, 28, 28);
      return null;
    }
    if (mass > 0) {
      const shiftX = Math.round(13.5 - cx / mass);
      const shiftY = Math.round(13.5 - cy / mass);
      if (shiftX !== 0 || shiftY !== 0) {
        const tmp = document.createElement('canvas');
        tmp.width = 28;
        tmp.height = 28;
        tmp.getContext('2d').putImageData(rough, 0, 0);
        ctx28.fillStyle = '#000';
        ctx28.fillRect(0, 0, 28, 28);
        ctx28.drawImage(tmp, shiftX, shiftY);
      }
    }

    const centered = ctx28.getImageData(0, 0, 28, 28).data;
    const out = new Float32Array(784);
    for (let i = 0; i < 784; i++) out[i] = centered[i * 4] / 255;
    return out;
  }

  function runInference() {
    rafScheduled = false;
    rafId = 0;
    const x = normalizeCenterOfMass28();
    if (!x) {
      resetOutputs();
      return;
    }
    if (!wasm) return;

    new Float32Array(wasm.memory.buffer, mem.inPtr, 784).set(x);
    if (!wasmWarmed) {
      for (let i = 0; i < 40; i += 1) {
        wasm.nn_infer(mem.inPtr, mem.probsPtr, mem.h1Ptr, mem.h2Ptr);
      }
      wasmWarmed = true;
    }
    const BENCH_RUNS = 20;
    const t0 = performance.now();
    let pred = -1;
    for (let i = 0; i < BENCH_RUNS; i += 1) {
      pred = wasm.nn_infer(mem.inPtr, mem.probsPtr, mem.h1Ptr, mem.h2Ptr);
    }
    const avgUs = ((performance.now() - t0) * 1000) / BENCH_RUNS;
    if (pred < 0) return;

    const probs = new Float32Array(wasm.memory.buffer, mem.probsPtr, 10);
    const h1 = new Float32Array(wasm.memory.buffer, mem.h1Ptr, 128);
    const h2 = new Float32Array(wasm.memory.buffer, mem.h2Ptr, 64);

    const conf = (probs[pred] * 100).toFixed(1);
    const timeLabel = avgUs < 1000 ? `~${Math.max(1, Math.round(avgUs))} µs` : `${(avgUs / 1000).toFixed(2)} ms`;
    predOut.innerHTML = `Pred: <strong>${pred}</strong> (${conf}%) · ${timeLabel} WASM`;

    for (let d = 0; d < 10; d++) {
      const pct = probs[d] * 100;
      probRows[d].classList.toggle('is-top', d === pred);
      probFills[d].style.width = `${pct.toFixed(1)}%`;
      probPcts[d].textContent = `${pct.toFixed(1)}%`;
    }

    renderActivationGrid(h1Ctx, h1, 16, 8, [255, 122, 61]);
    renderActivationGrid(h2Ctx, h2, 8, 8, [198, 244, 50]);
  }

  function scheduleInference() {
    if (rafScheduled) return;
    rafScheduled = true;
    rafId = requestAnimationFrame(runInference);
  }

  function drawStrokesProgress(strokes, progress) {
    clearCanvasSurface();
    dctx.lineCap = 'round';
    dctx.lineJoin = 'round';
    dctx.strokeStyle = '#FFFFFF';
    dctx.lineWidth = 17;

    const segments = [];
    for (const pts of strokes) {
      if (!Array.isArray(pts) || pts.length === 0) continue;
      if (pts.length === 1) {
        segments.push({ single: true, x: pts[0][0] * 224, y: pts[0][1] * 224, len: 1 });
        continue;
      }
      for (let i = 1; i < pts.length; i += 1) {
        const x1 = pts[i - 1][0] * 224;
        const y1 = pts[i - 1][1] * 224;
        const x2 = pts[i][0] * 224;
        const y2 = pts[i][1] * 224;
        segments.push({ x1, y1, x2, y2, len: Math.max(0.5, Math.hypot(x2 - x1, y2 - y1)) });
      }
    }

    const totalLen = segments.reduce((acc, s) => acc + s.len, 0);
    if (totalLen <= 0) return;
    let remaining = totalLen * Math.max(0, Math.min(1, progress));

    for (const seg of segments) {
      if (remaining <= 0) break;
      if (seg.single) {
        dctx.fillStyle = '#FFFFFF';
        dctx.beginPath();
        dctx.arc(seg.x, seg.y, 8.5, 0, Math.PI * 2);
        dctx.fill();
        remaining -= seg.len;
        continue;
      }
      const ratio = Math.min(1, remaining / seg.len);
      dctx.beginPath();
      dctx.moveTo(seg.x1, seg.y1);
      dctx.lineTo(seg.x1 + (seg.x2 - seg.x1) * ratio, seg.y1 + (seg.y2 - seg.y1) * ratio);
      dctx.stroke();
      remaining -= seg.len;
    }
  }

  function updateActivePreset(key) {
    presetsWrap?.querySelectorAll('.nn-preset-btn').forEach((btn) => {
      const active = btn.dataset.digit === String(key);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function drawSampleDigit(digitKey, animate = true) {
    stopSampleAnimation();
    const strokes = parthDigits?.digits?.[digitKey];
    if (!Array.isArray(strokes) || strokes.length === 0) return;
    lastSampleKey = String(digitKey);
    isDefaultSample = true;
    updateActivePreset(lastSampleKey);

    if (!animate || prefersReducedMotion()) {
      drawStrokesProgress(strokes, 1);
      runInference();
      return;
    }

    const startMs = performance.now();
    const durationMs = 220;
    const tick = (now) => {
      const t = Math.min(1, (now - startMs) / durationMs);
      drawStrokesProgress(strokes, t);
      scheduleInference();
      if (t < 1) {
        sampleAnimRaf = requestAnimationFrame(tick);
      } else {
        sampleAnimRaf = 0;
        runInference();
      }
    };
    sampleAnimRaf = requestAnimationFrame(tick);
  }

  function drawNextSample() {
    const keys = getAvailableDigitKeys();
    if (keys.length === 0) return;
    const candidates = keys.length > 1 ? keys.filter((k) => k !== lastSampleKey) : keys;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    drawSampleDigit(pick, true);
  }

  let drawing = false;
  let lastPt = null;

  function canvasCoords(e) {
    const r = drawCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * 224,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * 224,
    };
  }

  drawCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stopSampleAnimation();
    userInteracted = true;
    if (isDefaultSample) {
      isDefaultSample = false;
      clearCanvasSurface();
      resetOutputs();
    }
    drawing = true;
    drawCanvas.setPointerCapture?.(e.pointerId);
    lastPt = canvasCoords(e);
    dctx.fillStyle = '#FFFFFF';
    dctx.beginPath();
    dctx.arc(lastPt.x, lastPt.y, 8.5, 0, Math.PI * 2);
    dctx.fill();
    scheduleInference();
  });

  drawCanvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pt = canvasCoords(e);
    dctx.lineCap = 'round';
    dctx.lineJoin = 'round';
    dctx.strokeStyle = '#FFFFFF';
    dctx.lineWidth = 17;
    dctx.beginPath();
    dctx.moveTo(lastPt.x, lastPt.y);
    dctx.lineTo(pt.x, pt.y);
    dctx.stroke();
    lastPt = pt;
    scheduleInference();
  });

  const endStroke = () => {
    if (!drawing) return;
    drawing = false;
    lastPt = null;
    runInference();
  };
  drawCanvas.addEventListener('pointerup', endStroke);
  drawCanvas.addEventListener('pointercancel', endStroke);
  drawCanvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      userInteracted = true;
      drawNextSample();
    }
  });

  const presetsWrap = root.querySelector('[data-nn-presets]');
  const sortedPresetKeys = getAvailableDigitKeys().sort((a, b) => Number(a) - Number(b));
  sortedPresetKeys.forEach((k) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nn-preset-btn';
    btn.dataset.digit = String(k);
    btn.textContent = String(k);
    btn.setAttribute('aria-label', `Test handwritten digit ${k}`);
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      userInteracted = true;
      drawSampleDigit(k, true);
    });
    presetsWrap?.append(btn);
  });

  root.querySelector('[data-action="draw-sample"]')?.addEventListener('click', () => {
    userInteracted = true;
    drawNextSample();
  });

  root.querySelector('[data-action="clear"]')?.addEventListener('click', () => {
    stopSampleAnimation();
    userInteracted = true;
    isDefaultSample = false;
    updateActivePreset(null);
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    rafScheduled = false;
    clearCanvasSurface();
    resetOutputs();
  });

  clearCanvasSurface();
  resetOutputs();

  (async () => {
    try {
      const wasmRespPromise = fetch('/wasm/nnrust.wasm');
      const binPromise = fetch('/wasm/parm_mnist_model.bin').then((r) => {
        if (!r.ok) throw new Error(`Weights HTTP ${r.status}`);
        return r.arrayBuffer();
      });

      const wasmResp = await wasmRespPromise;
      if (!wasmResp.ok) throw new Error(`WASM HTTP ${wasmResp.status}`);

      let instance;
      if (WebAssembly.instantiateStreaming) {
        try {
          ({ instance } = await WebAssembly.instantiateStreaming(wasmResp.clone()));
        } catch {
          ({ instance } = await WebAssembly.instantiate(await wasmResp.arrayBuffer()));
        }
      } else {
        ({ instance } = await WebAssembly.instantiate(await wasmResp.arrayBuffer()));
      }

      const binBytes = new Uint8Array(await binPromise);
      const ex = instance.exports;
      const uploadPtr = ex.nn_alloc(binBytes.length);
      new Uint8Array(ex.memory.buffer, uploadPtr, binBytes.length).set(binBytes);
      const paramCount = ex.nn_load_model(uploadPtr, binBytes.length);
      ex.nn_dealloc(uploadPtr, binBytes.length);
      if (paramCount <= 0) throw new Error(`Model parse error ${paramCount}`);

      wasm = ex;
      mem = {
        inPtr: ex.nn_alloc(784 * 4),
        probsPtr: ex.nn_alloc(10 * 4),
        h1Ptr: ex.nn_alloc(128 * 4),
        h2Ptr: ex.nn_alloc(64 * 4),
      };
      root.dataset.wasmReady = 'true';
      if (!userInteracted) {
        const keys = getAvailableDigitKeys();
        const initialKey = keys.includes('3') ? '3' : keys[0];
        if (initialKey) drawSampleDigit(initialKey, false);
        else resetOutputs();
      } else {
        resetOutputs();
      }
    } catch (err) {
      predOut.textContent = `WASM error: ${err?.message || 'failed'}`;
    }
  })();
}
