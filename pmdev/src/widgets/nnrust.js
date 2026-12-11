const PRESET_STROKES = {
  '3': [
    [
      [0.26, 0.22],
      [0.45, 0.16],
      [0.68, 0.18],
      [0.74, 0.30],
      [0.64, 0.43],
      [0.42, 0.48],
      [0.68, 0.54],
      [0.75, 0.70],
      [0.64, 0.83],
      [0.40, 0.85],
      [0.24, 0.78],
    ],
  ],
  '7': [
    [
      [0.22, 0.20],
      [0.76, 0.20],
      [0.64, 0.42],
      [0.52, 0.64],
      [0.42, 0.84],
    ],
  ],
  '8': [
    [
      [0.50, 0.48],
      [0.32, 0.40],
      [0.30, 0.24],
      [0.50, 0.16],
      [0.70, 0.24],
      [0.68, 0.40],
      [0.50, 0.48],
      [0.28, 0.58],
      [0.26, 0.76],
      [0.50, 0.85],
      [0.72, 0.76],
      [0.70, 0.58],
      [0.50, 0.48],
    ],
  ],
  '4': [
    [
      [0.36, 0.18],
      [0.28, 0.54],
      [0.74, 0.54],
    ],
    [
      [0.66, 0.18],
      [0.62, 0.84],
    ],
  ],
};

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
        padding: 6px 10px;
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
        cursor: crosshair;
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
      .nn-eps-wrap {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 999px;
        border: 1px solid rgba(245,242,235,0.2);
        background: rgba(255,255,255,0.04);
        font-family: var(--font-mono);
        font-size: 0.74rem;
        color: #F5F2EB;
      }
      .nn-eps-wrap select {
        background: transparent;
        border: 0;
        color: #FF8F5C;
        font-family: var(--font-mono);
        font-size: 0.74rem;
        font-weight: 700;
        outline: none;
        cursor: pointer;
      }
      .nn-eps-wrap option { background: #140805; color: #F5F2EB; }
      .nn-grads {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.73rem;
        font-variant-numeric: tabular-nums;
      }
      .nn-grad-pill {
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(255,122,61,0.14);
        border: 1px solid rgba(255,122,61,0.34);
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .nn-grad-pill span { color: #C8C4D8; font-size: 0.66rem; }
      .nn-grad-pill strong { color: #F5F2EB; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .nn-grad-pill strong.is-pass { color: #C6F432; }
      .nn-grad-pill strong.is-fail { color: #FF5A36; }
      @media (max-width: 680px) {
        .nn-grid { grid-template-columns: 1fr; }
        .nn-draw { width: 164px; height: 164px; }
        .nn-grads { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
    </style>

    <div class="nn-top-bar">
      <div class="w-controls">
        <button type="button" class="w-btn is-active" data-preset="3">Draw 3</button>
        <button type="button" class="w-btn" data-preset="7">Draw 7</button>
        <button type="button" class="w-btn" data-preset="8">Draw 8</button>
        <button type="button" class="w-btn" data-preset="4">Draw 4</button>
        <button type="button" class="w-btn" data-action="clear">Clear</button>
      </div>
      <div class="nn-pred-pill" data-out="pred">Loading Rust WASM...</div>
    </div>

    <div class="nn-box">
      <div class="nn-grid">
        <div class="nn-pad-col">
          <canvas class="nn-draw" width="224" height="224" aria-label="Draw a handwritten MNIST digit"></canvas>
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

    <div class="w-controls">
      <button type="button" class="w-btn is-active" data-action="gradcheck">Run Rust Grad Check (loss.backward)</button>
      <label class="nn-eps-wrap">ε =
        <select data-param="eps" aria-label="Finite difference step size">
          <option value="1e-2">1e-2</option>
          <option value="1e-3" selected>1e-3</option>
          <option value="1e-4">1e-4</option>
        </select>
      </label>
    </div>

    <div class="nn-grads">
      <div class="nn-grad-pill"><span>Grad Check</span><strong data-out="gc-status">Ready</strong></div>
      <div class="nn-grad-pill"><span>max |Δg|</span><strong data-out="gc-max">—</strong></div>
      <div class="nn-grad-pill"><span>∂L/∂W₃ (Rust / Num)</span><strong data-out="gc-sample">—</strong></div>
      <div class="nn-grad-pill"><span>CE Loss · Runtime</span><strong data-out="gc-meta">—</strong></div>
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
  const gcStatusOut = root.querySelector('[data-out="gc-status"]');
  const gcMaxOut = root.querySelector('[data-out="gc-max"]');
  const gcSampleOut = root.querySelector('[data-out="gc-sample"]');
  const gcMetaOut = root.querySelector('[data-out="gc-meta"]');
  const epsSelect = root.querySelector('[data-param="eps"]');
  const presetBtns = [...root.querySelectorAll('[data-preset]')];

  let wasm = null;
  let mem = null;
  let lastInput = null;
  let lastPred = 3;
  let rafScheduled = false;
  let activePreset = '3';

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
    lastInput = null;
    for (let d = 0; d < 10; d++) {
      probRows[d].classList.remove('is-top');
      probFills[d].style.width = '0%';
      probPcts[d].textContent = '0.0%';
    }
    predOut.innerHTML = wasm ? 'Draw a digit (0–9)' : 'Loading Rust WASM...';
    gcStatusOut.textContent = 'Ready';
    gcStatusOut.className = '';
    gcMaxOut.textContent = '—';
    gcSampleOut.textContent = '—';
    gcMetaOut.textContent = '—';
  }

  function normalizeCenterOfMass28() {
    const src = dctx.getImageData(0, 0, 224, 224).data;
    let minX = 224, maxX = -1, minY = 224, maxY = -1;
    for (let y = 0; y < 224; y++) {
      for (let x = 0; x < 224; x++) {
        if (src[(y * 224 + x) * 4] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    ctx28.fillStyle = '#000';
    ctx28.fillRect(0, 0, 28, 28);
    if (maxX < minX) return null;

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
    const x = normalizeCenterOfMass28();
    if (!x) {
      resetOutputs();
      return;
    }
    lastInput = x;
    if (!wasm) return;

    new Float32Array(wasm.memory.buffer, mem.inPtr, 784).set(x);
    const t0 = performance.now();
    const pred = wasm.nn_infer(mem.inPtr, mem.probsPtr, mem.h1Ptr, mem.h2Ptr);
    const elapsedMs = performance.now() - t0;
    if (pred < 0) return;

    const probs = new Float32Array(wasm.memory.buffer, mem.probsPtr, 10);
    const h1 = new Float32Array(wasm.memory.buffer, mem.h1Ptr, 128);
    const h2 = new Float32Array(wasm.memory.buffer, mem.h2Ptr, 64);

    lastPred = pred;
    const conf = (probs[pred] * 100).toFixed(1);
    const timeLabel = elapsedMs < 1 ? `${Math.round(elapsedMs * 1000)} µs` : `${elapsedMs.toFixed(2)} ms`;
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
    requestAnimationFrame(runInference);
  }

  function drawPreset(digit) {
    activePreset = digit;
    presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === digit));
    clearCanvasSurface();
    const strokes = PRESET_STROKES[digit];
    if (!strokes) return;
    dctx.lineCap = 'round';
    dctx.lineJoin = 'round';
    dctx.strokeStyle = '#FFFFFF';
    dctx.lineWidth = 17;
    strokes.forEach((pts) => {
      dctx.beginPath();
      pts.forEach(([nx, ny], idx) => {
        const px = nx * 224;
        const py = ny * 224;
        if (idx === 0) dctx.moveTo(px, py);
        else dctx.lineTo(px, py);
      });
      dctx.stroke();
    });
    runInference();
  }

  function runGradCheck() {
    if (!wasm || !lastInput) {
      drawPreset(activePreset || '3');
      if (!wasm || !lastInput) return;
    }
    const eps = parseFloat(epsSelect?.value || '1e-3') || 1e-3;
    new Float32Array(wasm.memory.buffer, mem.inPtr, 784).set(lastInput);
    const t0 = performance.now();
    const checked = wasm.nn_grad_check(mem.inPtr, lastPred >>> 0, eps, mem.metricsPtr);
    const elapsedMs = performance.now() - t0;
    if (checked <= 0) {
      gcStatusOut.textContent = 'Err';
      gcStatusOut.className = 'is-fail';
      return;
    }
    const m = new Float32Array(wasm.memory.buffer, mem.metricsPtr, 7);
    const baseLoss = m[0];
    const maxErr = m[1];
    const gAna = m[3];
    const gNum = m[4];
    const passed = m[6] >= 0.5;

    gcStatusOut.textContent = passed ? 'PASS (tol ≤ 1e-3)' : 'HIGH ERR (try ε=1e-3)';
    gcStatusOut.className = passed ? 'is-pass' : 'is-fail';
    gcMaxOut.textContent = maxErr.toExponential(2);
    gcSampleOut.textContent = `${gAna.toExponential(2)} / ${gNum.toExponential(2)}`;
    gcMetaOut.textContent = `${baseLoss.toFixed(4)} · ${elapsedMs.toFixed(1)} ms`;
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
    drawing = true;
    presetBtns.forEach((b) => b.classList.remove('is-active'));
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

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => drawPreset(btn.dataset.preset));
  });

  root.querySelector('[data-action="clear"]')?.addEventListener('click', () => {
    presetBtns.forEach((b) => b.classList.remove('is-active'));
    clearCanvasSurface();
    resetOutputs();
  });

  root.querySelector('[data-action="gradcheck"]')?.addEventListener('click', runGradCheck);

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
        metricsPtr: ex.nn_alloc(7 * 4),
      };
      root.dataset.wasmReady = 'true';
      drawPreset('3');
    } catch (err) {
      predOut.textContent = `WASM load error: ${err?.message || 'failed'}`;
    }
  })();
}
