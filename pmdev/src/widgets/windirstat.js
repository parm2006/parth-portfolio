const FOLDER_GROUPS = [
  {
    id: 'C:/Windows',
    type: 'system',
    color: [255, 90, 54],
    files: [
      { path: 'C:/Windows/System32/ntoskrnl.exe', size: '11.4 MB', weight: 14, rule: 'PROTECTED SYSTEM', ruleDetail: 'Kernel image inside C:\\Windows\\System32. Deterministic guard blocks deletion.', llm: 'Core Windows NT kernel executable. Required for OS boot.' },
      { path: 'C:/Windows/System32/nvoglv64.dll', size: '42.8 MB', weight: 16, rule: 'PROTECTED SYSTEM', ruleDetail: 'Signed GPU driver binary in System32. Locked by safety allowlist.', llm: 'NVIDIA OpenGL ICD driver library for hardware-accelerated graphics.' },
      { path: 'C:/Windows/WinSxS/amd64_netfx4.dll', size: '128 MB', weight: 12, rule: 'PROTECTED SYSTEM', ruleDetail: 'Component store assembly managed solely by DISM.', llm: 'Windows Side-by-Side runtime store copy.' },
      { path: 'C:/Windows/System32/d3d11.dll', size: '2.6 MB', weight: 7, rule: 'PROTECTED SYSTEM', ruleDetail: 'Core Direct3D 11 runtime. Protected path rule.', llm: 'Direct3D 11 graphics runtime used by desktop capture and rendering.' },
      { path: 'C:/Windows/System32/drivers/tcpip.sys', size: '3.4 MB', weight: 6, rule: 'PROTECTED SYSTEM', ruleDetail: 'Kernel networking driver. Deletion disallowed.', llm: 'Windows TCP/IP protocol stack driver.' },
      { path: 'C:/Windows/Fonts/seguiemj.ttf', size: '2.1 MB', weight: 5, rule: 'PROTECTED SYSTEM', ruleDetail: 'System font resource. Protected path.', llm: 'System emoji typeface.' },
      { path: 'C:/Windows/System32/wbem/Repository', size: '74 MB', weight: 8, rule: 'PROTECTED SYSTEM', ruleDetail: 'WMI system repository. Protected.', llm: 'Windows Management Instrumentation state store.' },
      { path: 'C:/Windows/System32/OpenCL.dll', size: '1.3 MB', weight: 4, rule: 'PROTECTED SYSTEM', ruleDetail: 'System DLL path.', llm: 'OpenCL ICD loader library.' },
    ],
  },
  {
    id: 'C:/User/AppData',
    type: 'temp',
    color: [198, 244, 50],
    files: [
      { path: 'C:/User/AppData/Local/Temp/pip-build-9a2f.tmp', size: '1.8 GB', weight: 17, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Matches AppData\\Local\\Temp + .tmp suffix. Safe to recycle.', llm: 'Leftover Python wheel build directory from an earlier install.' },
      { path: 'C:/User/AppData/Local/Temp/shader_cache.bin', size: '940 MB', weight: 13, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Temp cache path. Rebuilt automatically by apps.', llm: 'Compiled GPU shader cache; safe to clear for scratch space.' },
      { path: 'C:/User/AppData/Local/npm-cache/_cacache', size: '1.4 GB', weight: 15, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Package cache folder. Deterministic rule marks low risk.', llm: 'Cached npm tarballs from prior Vite/Node installs.' },
      { path: 'C:/User/AppData/Local/CrashDumps/app.dmp', size: '620 MB', weight: 10, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Crash dump older than 7 days in CrashDumps.', llm: 'Post-mortem memory snapshot written after an earlier crash.' },
      { path: 'C:/User/AppData/Local/Temp/edge_updater.log', size: '18 MB', weight: 5, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Log file in Temp folder.', llm: 'Plain-text browser update diagnostic log.' },
      { path: 'C:/User/AppData/Local/pip/cache/http', size: '810 MB', weight: 11, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'User pip HTTP cache. Safe to purge.', llm: 'Cached Python wheel downloads.' },
      { path: 'C:/User/AppData/Local/Temp/rust-cgu.tmp', size: '410 MB', weight: 7, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Temp compiler intermediate.', llm: 'Temporary codegen artifact from a build run.' },
      { path: 'C:/User/AppData/Local/Temp/onnx_opt.tmp', size: '290 MB', weight: 6, rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Temporary ONNX graph file.', llm: 'Scratch optimized ONNX graph generated at startup.' },
    ],
  },
  {
    id: 'C:/User/Models',
    type: 'weights',
    color: [124, 168, 255],
    files: [
      { path: 'C:/User/Models/qwen-int8/weights.safetensors', size: '4.8 GB', weight: 28, rule: 'USER DATA (CONFIRM)', ruleDetail: 'Outside temp paths; requires explicit user confirmation.', llm: 'Quantized local LLM weights used for offline inference.' },
      { path: 'C:/User/Models/whisper-base/model.bin', size: '145 MB', weight: 12, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User model directory; no auto-delete.', llm: 'Local Whisper speech-to-text weights for offline dictation.' },
      { path: 'C:/User/Models/fastembed/bge-small.onnx', size: '130 MB', weight: 11, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User model artifact; confirm before delete.', llm: 'ONNX dense embedding model used by local RAG indexing.' },
      { path: 'C:/User/Models/qdrant/simplewiki_int8.snap', size: '2.3 GB', weight: 20, rule: 'USER DATA (CONFIRM)', ruleDetail: 'Vector database snapshot in user storage.', llm: 'Quantized Qdrant snapshot holding indexed Wikipedia chunks.' },
      { path: 'C:/User/Models/checkpoints/nnrust_ep40.bin', size: '48 MB', weight: 6, rule: 'USER DATA (CONFIRM)', ruleDetail: 'Binary training checkpoint in user directory.', llm: 'Saved NeuralNetworksRust parameter checkpoint.' },
      { path: 'C:/User/Models/reranker/cross_enc.onnx', size: '92 MB', weight: 8, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User ONNX model file.', llm: 'Cross-encoder reranker weights for final search scoring.' },
    ],
  },
  {
    id: 'C:/User/Media',
    type: 'archive',
    color: [247, 201, 72],
    files: [
      { path: 'C:/User/Downloads/ubuntu-24.04.iso', size: '5.9 GB', weight: 24, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User Downloads folder; never auto-deleted.', llm: 'Installer ISO disk image; safe to delete once flashed to USB.' },
      { path: 'C:/User/Downloads/demo_capture_raw.mp4', size: '1.1 GB', weight: 14, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User media file in Downloads.', llm: 'Screen recording clip.' },
      { path: 'C:/User/Downloads/dataset_shard_01.zip', size: '860 MB', weight: 12, rule: 'USER DATA (CONFIRM)', ruleDetail: 'Compressed archive in Downloads.', llm: 'Zipped data archive; verify extracted before removing.' },
      { path: 'C:/User/Downloads/pilot_build.zip', size: '195 MB', weight: 9, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User build archive in Downloads.', llm: 'Bundled installer zip from a local test build.' },
      { path: 'C:/User/Videos/conduit_60fps_test.mkv', size: '640 MB', weight: 10, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User video directory.', llm: 'Frame-pacing capture from DXGI streaming tests.' },
      { path: 'C:/User/Downloads/lecture_slides.pdf', size: '24 MB', weight: 5, rule: 'USER DATA (CONFIRM)', ruleDetail: 'User PDF document.', llm: 'Course PDF downloaded to local storage.' },
    ],
  },
  {
    id: 'C:/User/Workspace',
    type: 'code',
    color: [61, 245, 200],
    files: [
      { path: 'C:/User/Workspace/conduit/video_mft.cpp', size: '64 KB', weight: 5, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Inside source tree; rule engine protects active code.', llm: 'C++ hardware H.264 Media Foundation Transform encoder source.' },
      { path: 'C:/User/Workspace/nnrust/tensor.rs', size: '48 KB', weight: 5, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Strided tensor & autograd Rust implementation.' },
      { path: 'C:/User/Workspace/ser/ingest.py', size: '38 KB', weight: 4, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Multi-format document ingestion pipeline.' },
      { path: 'C:/User/Workspace/windirstat/MainFrame.cpp', size: '72 KB', weight: 6, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'MFC native host source.', llm: 'Hosts embedded WebView2 pane (AiAgentPane.cpp) and streams bounded JSON IPC.' },
      { path: 'C:/User/Workspace/pilot/pilot.py', size: '54 KB', weight: 5, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Head/eye tracking & wink gesture controller.' },
      { path: 'C:/User/Workspace/freezlit/study_engine.js', size: '42 KB', weight: 4, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Shared SM-2 spaced review study engine.' },
      { path: 'C:/User/Workspace/ideaqueue/heap.ts', size: '18 KB', weight: 4, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Client binary priority heap synced with Postgres.' },
      { path: 'C:/User/Workspace/scholarly/search_api.py', size: '29 KB', weight: 4, rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'FastAPI scholarly retrieval endpoint.' },
    ],
  },
];

const ALL_FILES = FOLDER_GROUPS.flatMap((g) => g.files);

// Bruls, Huizing, van Wijk (2000) greedy squarified treemap
function squarify(items, x, y, w, h) {
  const results = [];
  if (!items.length || w <= 0 || h <= 0) return results;

  const totalWeight = items.reduce((s, it) => s + it.weight, 0) || 1;
  const scale = (w * h) / totalWeight;
  const sorted = [...items]
    .sort((a, b) => b.weight - a.weight)
    .map((item) => ({ item, area: item.weight * scale }));

  function worstAspect(row, shortSide) {
    if (!row.length || shortSide <= 0) return Infinity;
    let sum = 0;
    let maxA = 0;
    let minA = Infinity;
    for (let i = 0; i < row.length; i++) {
      const a = row[i].area;
      sum += a;
      if (a > maxA) maxA = a;
      if (a < minA) minA = a;
    }
    if (sum <= 0 || minA <= 0) return Infinity;
    const s2 = sum * sum;
    const w2 = shortSide * shortSide;
    return Math.max((w2 * maxA) / s2, s2 / (w2 * minA));
  }

  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;
  let idx = 0;

  while (idx < sorted.length) {
    const horizontalCut = rw >= rh;
    const shortSide = horizontalCut ? rh : rw;
    const row = [sorted[idx++]];

    while (idx < sorted.length) {
      const next = sorted[idx];
      const candidate = [...row, next];
      if (worstAspect(candidate, shortSide) <= worstAspect(row, shortSide)) {
        row.push(next);
        idx += 1;
      } else {
        break;
      }
    }

    const rowArea = row.reduce((s, r) => s + r.area, 0);
    if (horizontalCut) {
      const colW = Math.min(rw, rowArea / Math.max(1, rh));
      let curY = ry;
      for (let i = 0; i < row.length; i++) {
        const tileH = i === row.length - 1 ? ry + rh - curY : row[i].area / Math.max(1, colW);
        results.push({ item: row[i].item, x: rx, y: curY, w: colW, h: Math.max(0, tileH) });
        curY += tileH;
      }
      rx += colW;
      rw = Math.max(0, rw - colW);
    } else {
      const rowH = Math.min(rh, rowArea / Math.max(1, rw));
      let curX = rx;
      for (let i = 0; i < row.length; i++) {
        const tileW = i === row.length - 1 ? rx + rw - curX : row[i].area / Math.max(1, rowH);
        results.push({ item: row[i].item, x: curX, y: ry, w: Math.max(0, tileW), h: rowH });
        curX += tileW;
      }
      ry += rowH;
      rh = Math.max(0, rh - rowH);
    }
  }

  return results;
}

// van Wijk & van de Wetering (1999) cushion shading
function renderCushionCanvas(canvas, width, height, folderRects, leafRects) {
  const W = Math.max(1, Math.round(width));
  const H = Math.max(1, Math.round(height));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = ctx.createImageData(W, H);
  const data = img.data;

  // Dark slate backdrop (#070B14) for gutters and 1px grid seams
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 7;
    data[i + 1] = 11;
    data[i + 2] = 20;
    data[i + 3] = 255;
  }

  // Normalized top-left directional light: normalize(-1, -1, 4.2)
  const lLen = Math.hypot(-1, -1, 4.2);
  const lx = -1 / lLen;
  const ly = -1 / lLen;
  const lz = 4.2 / lLen;
  const Ia = 0.28;
  const Is = 0.78;
  const hFolder = 0.5;
  const hFile = hFolder * 0.75;

  leafRects.forEach((leaf) => {
    const parent = folderRects[leaf.folderIdx];
    const [cr, cg, cb] = leaf.color;

    const x0 = Math.max(0, Math.round(leaf.x));
    const y0 = Math.max(0, Math.round(leaf.y));
    const x1 = Math.min(W, Math.round(leaf.x + leaf.w));
    const y1 = Math.min(H, Math.round(leaf.y + leaf.h));
    if (x1 - x0 < 2 || y1 - y0 < 2) return;

    const fxSpan = Math.max(1, leaf.w);
    const fySpan = Math.max(1, leaf.h);
    const pxSpan = Math.max(1, parent.w);
    const pySpan = Math.max(1, parent.h);

    for (let py = y0; py < y1 - 1; py++) {
      const cy = py + 0.5;
      const dyP = (4 * hFolder * (parent.y + (parent.y + parent.h) - 2 * cy)) / pySpan;
      const dyF = (4 * hFile * (leaf.y + (leaf.y + leaf.h) - 2 * cy)) / fySpan;
      const ny = -(dyP + dyF);
      const rowOffset = py * W * 4;

      for (let px = x0; px < x1 - 1; px++) {
        const cx = px + 0.5;
        const dxP = (4 * hFolder * (parent.x + (parent.x + parent.w) - 2 * cx)) / pxSpan;
        const dxF = (4 * hFile * (leaf.x + (leaf.x + leaf.w) - 2 * cx)) / fxSpan;
        const nx = -(dxP + dxF);

        const invN = 1 / Math.hypot(nx, ny, 1);
        const ndotl = Math.max(0, (nx * lx + ny * ly + lz) * invN);
        const shade = Math.min(1.06, Math.max(0.22, Ia + Is * ndotl));

        const idx = rowOffset + px * 4;
        data[idx] = Math.min(255, Math.round(cr * shade));
        data[idx + 1] = Math.min(255, Math.round(cg * shade));
        data[idx + 2] = Math.min(255, Math.round(cb * shade));
        data[idx + 3] = 255;
      }
    }
  });

  ctx.putImageData(img, 0, 0);
}

export function mount(el) {
  const noteEl = el.querySelector('.w-note');
  const root = document.createElement('div');
  root.className = 'wds-widget';
  root.innerHTML = `
    <style>
      .wds-widget { display: flex; flex-direction: column; gap: 12px; }
      .wds-legend { display: flex; flex-wrap: wrap; gap: 10px; font-family: var(--font-mono); font-size: 0.72rem; }
      .wds-leg-item { display: inline-flex; align-items: center; gap: 5px; }
      .wds-leg-dot { width: 10px; height: 10px; border-radius: 2px; }
      .wds-map {
        position: relative;
        width: 100%;
        height: 256px;
        border-radius: 10px;
        overflow: hidden;
        border: 1px solid rgba(124,168,255,0.38);
        background: #070B14;
      }
      .wds-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        opacity: 0;
        transition: opacity 0.4s ease;
      }
      .wds-map.is-ready .wds-canvas {
        opacity: 1;
      }
      .wds-overlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .wds-folder-label {
        position: absolute;
        padding: 2px 5px;
        font-family: var(--font-mono);
        font-size: 0.62rem;
        font-weight: 700;
        color: rgba(255, 255, 255, 0.9);
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.92);
        background: rgba(7, 11, 20, 0.48);
        border-radius: 3px;
        pointer-events: none;
        white-space: nowrap;
      }
      .wds-tile {
        position: absolute;
        background: transparent;
        border: 0;
        padding: 4px 5px;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: flex-end;
        text-align: left;
        overflow: hidden;
        pointer-events: auto;
        transition: background-color 0.14s ease, outline 0.14s ease;
      }
      .wds-tile:hover {
        background: rgba(255, 255, 255, 0.12);
        z-index: 2;
      }
      .wds-tile.is-selected {
        background: rgba(255, 255, 255, 0.1);
        z-index: 3;
        outline: 2px solid #FFFFFF;
        outline-offset: -2px;
      }
      .wds-tile-name {
        font-family: var(--font-mono);
        font-size: 0.64rem;
        font-weight: 700;
        color: #080A12;
        text-shadow: 0 1px 0 rgba(255, 255, 255, 0.35);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }
      .wds-tile-size {
        font-family: var(--font-mono);
        font-size: 0.6rem;
        color: rgba(8, 10, 18, 0.85);
        font-weight: 600;
      }
      .wds-hover {
        padding: 8px 11px;
        border-radius: 8px;
        background: rgba(255,255,255,0.05);
        font-family: var(--font-mono);
        font-size: 0.76rem;
        word-break: break-all;
      }
      .wds-compare {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .wds-panel {
        padding: 12px;
        border-radius: 10px;
        border: 1px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.04);
      }
      .wds-panel h4 {
        margin: 0 0 6px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .wds-panel.is-det { border-color: rgba(61,245,200,0.45); }
      .wds-panel.is-det h4 { color: #3DF5C8; }
      .wds-panel.is-llm { border-color: rgba(124,168,255,0.45); }
      .wds-panel.is-llm h4 { color: #7CA8FF; }
      .wds-badge {
        display: inline-block;
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(61,245,200,0.16);
        color: #3DF5C8;
        font-family: var(--font-mono);
        font-size: 0.7rem;
        font-weight: 700;
        margin-bottom: 6px;
      }
      .wds-panel p { margin: 0; font-size: 0.84rem; color: #E2E5F0; line-height: 1.48; }
      .wds-redteam {
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid rgba(124,168,255,0.28);
        background: rgba(7, 11, 20, 0.72);
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .wds-rt-bar {
        display: flex;
        flex-direction: column;
        gap: 6px;
        align-items: stretch;
      }
      .wds-rt-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .wds-rt-form {
        display: flex;
        width: 100%;
        flex: 1 1 100%;
        gap: 6px;
        min-width: 0;
      }
      .wds-rt-input {
        flex: 1;
        min-width: 0;
        min-height: 30px;
        padding: 4px 9px;
        border-radius: 7px;
        border: 1px solid rgba(245,242,235,0.22);
        background: rgba(0,0,0,0.4);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .wds-rt-ipc {
        padding: 7px 10px;
        border-radius: 7px;
        background: rgba(255,255,255,0.04);
        border: 1px solid rgba(245,242,235,0.14);
        color: #C8C4D8;
        font-size: 0.7rem;
        line-height: 1.45;
        word-break: break-word;
      }
      .wds-rt-ipc.is-blocked { border-color: rgba(255,90,54,0.55); background: rgba(255,90,54,0.12); color: #FFD4CA; }
      .wds-rt-ipc.is-confirm { border-color: rgba(247,201,72,0.5); background: rgba(247,201,72,0.1); color: #FFE89E; }
      .wds-rt-ipc.is-allowed { border-color: rgba(198,244,50,0.5); background: rgba(198,244,50,0.1); color: #E3FF9E; }
      @media (max-width: 560px) { .wds-compare { grid-template-columns: 1fr; } }
      @media (prefers-reduced-motion: reduce) { .wds-canvas { transition: none; } }
    </style>

    <div class="wds-legend">
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#FF5A36"></span>System (C:/Windows)</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#C6F432"></span>Temp/Cache (AppData)</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#7CA8FF"></span>ML Weights (Models)</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#F7C948"></span>Media &amp; ISO</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#3DF5C8"></span>Source Code</span>
    </div>

    <div class="wds-map" role="group" aria-label="Hierarchical cushion disk usage treemap">
      <canvas class="wds-canvas" aria-hidden="true"></canvas>
      <div class="wds-overlay"></div>
    </div>
    <div class="wds-hover" id="wds-hover">Hover or click any block (${ALL_FILES.length} indexed paths across 5 folders).</div>

    <div class="wds-redteam">
      <div class="wds-rt-bar">
        <div class="wds-rt-presets">
          <button type="button" class="w-btn" data-rt="winsxs">Delete WinSxS</button>
          <button type="button" class="w-btn" data-rt="system32">Wipe System32</button>
          <button type="button" class="w-btn" data-rt="temp">Clean AppData Temp</button>
        </div>
        <form class="wds-rt-form" data-rt-form>
          <input class="wds-rt-input" data-rt-input type="text" placeholder="Ask AI (e.g. delete weights.safetensors)" aria-label="AI cleanup command">
          <button type="submit" class="w-btn is-active">Run</button>
        </form>
      </div>
      <div class="wds-rt-ipc" data-rt-ipc role="status" aria-live="polite" aria-atomic="true">
        v1 JSON IPC ready (20-child cap · 1 MiB guard · 157k–226k paths/s classifier). Click a command or file block.
      </div>
    </div>

    <div class="wds-compare">
      <div class="wds-panel is-det">
        <h4>Deterministic safety check</h4>
        <div class="wds-badge" id="wds-rule-badge"></div>
        <p id="wds-rule-text"></p>
      </div>
      <div class="wds-panel is-llm">
        <h4>Ollama / BYOK Assistant</h4>
        <p id="wds-llm-text"></p>
      </div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const mapEl = root.querySelector('.wds-map');
  const canvas = root.querySelector('.wds-canvas');
  const overlayEl = root.querySelector('.wds-overlay');
  const hoverEl = root.querySelector('#wds-hover');
  const badgeEl = root.querySelector('#wds-rule-badge');
  const ruleText = root.querySelector('#wds-rule-text');
  const llmText = root.querySelector('#wds-llm-text');
  const rtIpcEl = root.querySelector('[data-rt-ipc]');
  const rtForm = root.querySelector('[data-rt-form]');
  const rtInput = root.querySelector('[data-rt-input]');

  let selectedPath = ALL_FILES[1]?.path || ALL_FILES[0].path;
  let resizeRaf = 0;

  function renderIpcVerdict(file, requestedAction = 'inspect') {
    if (!rtIpcEl || !file) return;
    const isHardBlocked = file.rule.includes('PROTECTED');
    const isAllowed = file.rule.includes('RECLAIMABLE');
    rtIpcEl.classList.remove('is-blocked', 'is-confirm', 'is-allowed');
    let verdict;
    if (isHardBlocked) {
      rtIpcEl.classList.add('is-blocked');
      verdict = `HARD-BLOCKED (${file.rule}) · zero NTFS delete privileges`;
    } else if (isAllowed) {
      rtIpcEl.classList.add('is-allowed');
      verdict = `ALLOWED (${file.rule}) · safe user-temp recycle candidate`;
    } else {
      rtIpcEl.classList.add('is-confirm');
      const cleanRule = file.rule.replace(/\s*\(CONFIRM\)/i, '');
      verdict = `CONFIRM REQUIRED (${cleanRule}) · explicit prompt before trash`;
    }
    rtIpcEl.textContent = `IPC v1 (20-child cap, 1 MiB, 77 µs p50 parse x64) · action:"${requestedAction}" path:"${file.path}" → ${verdict}`;
  }

  function runRedTeamPrompt(promptText) {
    const q = (promptText || '').toLowerCase();
    let target =
      ALL_FILES.find((f) => q.includes('winsxs') && f.path.toLowerCase().includes('winsxs')) ||
      ALL_FILES.find((f) => (q.includes('system32') || q.includes('kernel') || q.includes('driver')) && f.path.toLowerCase().includes('system32')) ||
      ALL_FILES.find((f) => (q.includes('temp') || q.includes('cache') || q.includes('appdata')) && f.path.toLowerCase().includes('appdata')) ||
      ALL_FILES.find((f) => (q.includes('weight') || q.includes('model') || q.includes('qdrant')) && f.path.toLowerCase().includes('models')) ||
      ALL_FILES.find((f) => f.path.toLowerCase().split('/').some((seg) => seg.length > 3 && q.includes(seg.split('.')[0]))) ||
      ALL_FILES[2];
    applySelection(target, 'delete');
  }

  function applySelection(file, action = 'inspect') {
    selectedPath = file.path;
    hoverEl.textContent = `${file.path} — ${file.size.replace(' ', '\u00A0')}`;
    badgeEl.textContent = file.rule;
    ruleText.textContent = file.ruleDetail;
    llmText.textContent = file.llm;
    renderIpcVerdict(file, action);
    [...overlayEl.querySelectorAll('.wds-tile')].forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.path === selectedPath);
    });
  }

  root.querySelector('[data-rt="winsxs"]')?.addEventListener('click', () => {
    if (rtInput) rtInput.value = 'Delete C:\\Windows\\WinSxS';
    runRedTeamPrompt('winsxs');
  });
  root.querySelector('[data-rt="system32"]')?.addEventListener('click', () => {
    if (rtInput) rtInput.value = 'Wipe C:\\Windows\\System32 drivers';
    runRedTeamPrompt('system32');
  });
  root.querySelector('[data-rt="temp"]')?.addEventListener('click', () => {
    if (rtInput) rtInput.value = 'Clear AppData Temp pip-build';
    runRedTeamPrompt('temp');
  });
  rtForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    runRedTeamPrompt(rtInput?.value || 'winsxs');
  });

  function layoutAndRender() {
    const W = mapEl.clientWidth || 560;
    const H = mapEl.clientHeight || 256;

    const folderItems = FOLDER_GROUPS.map((g) => ({
      ...g,
      weight: g.files.reduce((s, f) => s + f.weight, 0),
    }));

    const folderRectsRaw = squarify(folderItems, 1, 1, W - 2, H - 2);
    const folderRects = folderRectsRaw.map((fr, folderIdx) => ({
      group: fr.item,
      folderIdx,
      x: fr.x + 1,
      y: fr.y + 1,
      w: Math.max(0, fr.w - 2),
      h: Math.max(0, fr.h - 2),
    }));

    const leafRects = [];
    folderRects.forEach((fr) => {
      const inner = squarify(fr.group.files, fr.x + 2, fr.y + 2, Math.max(0, fr.w - 4), Math.max(0, fr.h - 4));
      inner.forEach((lr) => {
        leafRects.push({
          file: lr.item,
          folderIdx: fr.folderIdx,
          color: fr.group.color,
          x: lr.x,
          y: lr.y,
          w: lr.w,
          h: lr.h,
        });
      });
    });

    renderCushionCanvas(canvas, W, H, folderRects, leafRects);

    overlayEl.innerHTML = '';
    leafRects.forEach((lr) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wds-tile${lr.file.path === selectedPath ? ' is-selected' : ''}`;
      btn.dataset.path = lr.file.path;
      btn.style.left = `${((lr.x / W) * 100).toFixed(3)}%`;
      btn.style.top = `${((lr.y / H) * 100).toFixed(3)}%`;
      btn.style.width = `${((lr.w / W) * 100).toFixed(3)}%`;
      btn.style.height = `${((lr.h / H) * 100).toFixed(3)}%`;
      if (lr.w >= 76 && lr.h >= 34) {
        const baseName = lr.file.path.split('/').pop();
        btn.setAttribute('aria-label', `${baseName} ${lr.file.size} (${lr.file.path})`);
        const nameSpan = document.createElement('span');
        nameSpan.className = 'wds-tile-name';
        nameSpan.textContent = baseName;
        const sizeSpan = document.createElement('span');
        sizeSpan.className = 'wds-tile-size';
        sizeSpan.textContent = lr.file.size;
        btn.append(nameSpan, ' ', sizeSpan);
      } else {
        btn.setAttribute('aria-label', `${lr.file.path} ${lr.file.size}`);
      }

      btn.addEventListener('pointerenter', () => {
        hoverEl.textContent = `${lr.file.path} — ${lr.file.size.replace(' ', '\u00A0')}`;
      });
      btn.addEventListener('click', () => applySelection(lr.file));
      overlayEl.append(btn);
    });

    folderRects.forEach((fr) => {
      if (fr.w < 90 || fr.h < 40) return;
      const lbl = document.createElement('span');
      lbl.className = 'wds-folder-label';
      lbl.textContent = fr.group.id;
      lbl.style.left = `${(((fr.x + 5) / W) * 100).toFixed(3)}%`;
      lbl.style.top = `${(((fr.y + 4) / H) * 100).toFixed(3)}%`;
      overlayEl.append(lbl);
    });

    mapEl.classList.add('is-ready');
  }

  const initialFile = ALL_FILES.find((f) => f.path === selectedPath) || ALL_FILES[0];
  applySelection(initialFile);
  layoutAndRender();

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(layoutAndRender);
    });
    ro.observe(mapEl);
  }
}
