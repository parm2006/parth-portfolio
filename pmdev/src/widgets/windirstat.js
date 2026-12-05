const FAKE_FILES = [
  { path: 'C:/Windows/System32/ntoskrnl.exe', size: '11.4 MB', weight: 14, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'Kernel image inside C:\\Windows\\System32. Deterministic guard blocks deletion.', llm: 'Core Windows NT kernel executable. Required for OS boot.' },
  { path: 'C:/Windows/System32/nvoglv64.dll', size: '42.8 MB', weight: 16, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'Signed GPU driver binary in System32. Locked by safety allowlist.', llm: 'NVIDIA OpenGL ICD driver library for hardware-accelerated graphics.' },
  { path: 'C:/Windows/WinSxS/amd64_netfx4.dll', size: '128 MB', weight: 12, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'Component store assembly managed solely by DISM.', llm: 'Windows Side-by-Side runtime store copy.' },
  { path: 'C:/Windows/System32/d3d11.dll', size: '2.6 MB', weight: 7, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'Core Direct3D 11 runtime. Protected path rule.', llm: 'Direct3D 11 graphics runtime used by desktop capture and rendering.' },
  { path: 'C:/Windows/System32/drivers/tcpip.sys', size: '3.4 MB', weight: 6, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'Kernel networking driver. Deletion disallowed.', llm: 'Windows TCP/IP protocol stack driver.' },
  { path: 'C:/Windows/Fonts/seguiemj.ttf', size: '2.1 MB', weight: 5, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'System font resource. Protected path.', llm: 'System emoji typeface.' },
  { path: 'C:/Windows/System32/wbem/Repository', size: '74 MB', weight: 8, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'WMI system repository. Protected.', llm: 'Windows Management Instrumentation state store.' },
  { path: 'C:/Windows/System32/OpenCL.dll', size: '1.3 MB', weight: 4, type: 'system', rule: 'PROTECTED SYSTEM', ruleDetail: 'System DLL path.', llm: 'OpenCL ICD loader library.' },

  { path: 'C:/User/AppData/Local/Temp/pip-build-9a2f.tmp', size: '1.8 GB', weight: 17, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Matches AppData\\Local\\Temp + .tmp suffix. Safe to recycle.', llm: 'Leftover Python wheel build directory from an earlier install.' },
  { path: 'C:/User/AppData/Local/Temp/shader_cache.bin', size: '940 MB', weight: 13, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Temp cache path. Rebuilt automatically by apps.', llm: 'Compiled GPU shader cache; safe to clear for scratch space.' },
  { path: 'C:/User/AppData/Local/npm-cache/_cacache', size: '1.4 GB', weight: 15, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Package cache folder. Deterministic rule marks low risk.', llm: 'Cached npm tarballs from prior Vite/Node installs.' },
  { path: 'C:/User/AppData/Local/CrashDumps/app.dmp', size: '620 MB', weight: 10, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Crash dump older than 7 days in CrashDumps.', llm: 'Post-mortem memory snapshot written after an earlier crash.' },
  { path: 'C:/User/AppData/Local/Temp/edge_updater.log', size: '18 MB', weight: 5, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Log file in Temp folder.', llm: 'Plain-text browser update diagnostic log.' },
  { path: 'C:/User/AppData/Local/pip/cache/http', size: '810 MB', weight: 11, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'User pip HTTP cache. Safe to purge.', llm: 'Cached Python wheel downloads.' },
  { path: 'C:/User/AppData/Local/Temp/rust-cgu.tmp', size: '410 MB', weight: 7, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Temp compiler intermediate.', llm: 'Temporary codegen artifact from a build run.' },
  { path: 'C:/User/AppData/Local/Temp/onnx_opt.tmp', size: '290 MB', weight: 6, type: 'temp', rule: 'TEMP / RECLAIMABLE', ruleDetail: 'Temporary ONNX graph file.', llm: 'Scratch optimized ONNX graph generated at startup.' },

  { path: 'C:/User/Models/qwen-int8/weights.safetensors', size: '4.8 GB', weight: 28, type: 'weights', rule: 'USER DATA (CONFIRM)', ruleDetail: 'Outside temp paths; requires explicit user confirmation.', llm: 'Quantized local LLM weights used for offline inference.' },
  { path: 'C:/User/Models/whisper-base/model.bin', size: '145 MB', weight: 12, type: 'weights', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User model directory; no auto-delete.', llm: 'Local Whisper speech-to-text weights for offline dictation.' },
  { path: 'C:/User/Models/fastembed/bge-small.onnx', size: '130 MB', weight: 11, type: 'weights', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User model artifact; confirm before delete.', llm: 'ONNX dense embedding model used by local RAG indexing.' },
  { path: 'C:/User/Models/qdrant/simplewiki_int8.snap', size: '2.3 GB', weight: 20, type: 'weights', rule: 'USER DATA (CONFIRM)', ruleDetail: 'Vector database snapshot in user storage.', llm: 'Quantized Qdrant snapshot holding indexed Wikipedia chunks.' },
  { path: 'C:/User/Models/checkpoints/nnrust_ep40.bin', size: '48 MB', weight: 6, type: 'weights', rule: 'USER DATA (CONFIRM)', ruleDetail: 'Binary training checkpoint in user directory.', llm: 'Saved NeuralNetworksRust parameter checkpoint.' },
  { path: 'C:/User/Models/reranker/cross_enc.onnx', size: '92 MB', weight: 8, type: 'weights', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User ONNX model file.', llm: 'Cross-encoder reranker weights for final search scoring.' },

  { path: 'C:/User/Downloads/ubuntu-24.04.iso', size: '5.9 GB', weight: 24, type: 'archive', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User Downloads folder; never auto-deleted.', llm: 'Installer ISO disk image; safe to delete once flashed to USB.' },
  { path: 'C:/User/Downloads/demo_capture_raw.mp4', size: '1.1 GB', weight: 14, type: 'archive', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User media file in Downloads.', llm: 'Screen recording clip.' },
  { path: 'C:/User/Downloads/dataset_shard_01.zip', size: '860 MB', weight: 12, type: 'archive', rule: 'USER DATA (CONFIRM)', ruleDetail: 'Compressed archive in Downloads.', llm: 'Zipped data archive; verify extracted before removing.' },
  { path: 'C:/User/Downloads/PilotSetup_build.zip', size: '195 MB', weight: 9, type: 'archive', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User build archive in Downloads.', llm: 'Bundled installer zip from a local test build.' },
  { path: 'C:/User/Videos/conduit_60fps_test.mkv', size: '640 MB', weight: 10, type: 'archive', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User video directory.', llm: 'Frame-pacing capture from DXGI streaming tests.' },
  { path: 'C:/User/Downloads/lecture_slides.pdf', size: '24 MB', weight: 5, type: 'archive', rule: 'USER DATA (CONFIRM)', ruleDetail: 'User PDF document.', llm: 'Course PDF downloaded to local storage.' },

  { path: 'C:/User/Workspace/conduit/video_mft.cpp', size: '64 KB', weight: 5, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Inside source tree; rule engine protects active code.', llm: 'C++ hardware H.264 Media Foundation Transform encoder source.' },
  { path: 'C:/User/Workspace/nnrust/tensor.rs', size: '48 KB', weight: 5, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Strided tensor & autograd Rust implementation.' },
  { path: 'C:/User/Workspace/ser/ingest.py', size: '38 KB', weight: 4, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Multi-format document ingestion pipeline.' },
  { path: 'C:/User/Workspace/windirstat/MainFrm.cpp', size: '72 KB', weight: 6, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'MFC native host source.', llm: 'Bridges native scan tree to versioned JSON companion.' },
  { path: 'C:/User/Workspace/pilot/pilot.py', size: '54 KB', weight: 5, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Head/eye tracking & wink gesture controller.' },
  { path: 'C:/User/Workspace/freezlit/study_engine.js', size: '42 KB', weight: 4, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Shared SM-2 spaced review study engine.' },
  { path: 'C:/User/Workspace/ideaqueue/heap.ts', size: '18 KB', weight: 4, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'Client binary priority heap synced with Postgres.' },
  { path: 'C:/User/Workspace/scholarly/search_api.py', size: '29 KB', weight: 4, type: 'code', rule: 'USER SOURCE (PROTECTED)', ruleDetail: 'Source file in project repo.', llm: 'FastAPI scholarly retrieval endpoint.' },
];

const TYPE_COLORS = {
  system: '#FF5A36',
  temp: '#C6F432',
  weights: '#7CA8FF',
  archive: '#F7C948',
  code: '#3DF5C8',
};

function squarifyLayout(items, x, y, w, h) {
  const sorted = [...items].sort((a, b) => b.weight - a.weight);
  const total = sorted.reduce((s, it) => s + it.weight, 0) || 1;
  const rects = [];

  function split(list, rx, ry, rw, rh, listTotal) {
    if (!list.length) return;
    if (list.length === 1) {
      rects.push({ item: list[0], x: rx, y: ry, w: rw, h: rh });
      return;
    }
    const half = listTotal / 2;
    let acc = 0;
    let cut = 1;
    for (let i = 0; i < list.length - 1; i++) {
      acc += list[i].weight;
      cut = i + 1;
      if (acc >= half) break;
    }
    const left = list.slice(0, cut);
    const right = list.slice(cut);
    const leftSum = left.reduce((s, it) => s + it.weight, 0);
    const ratio = leftSum / listTotal;

    if (rw >= rh) {
      const lw = rw * ratio;
      split(left, rx, ry, lw, rh, leftSum);
      split(right, rx + lw, ry, rw - lw, rh, listTotal - leftSum);
    } else {
      const lh = rh * ratio;
      split(left, rx, ry, rw, lh, leftSum);
      split(right, rx, ry + lh, rw, rh - lh, listTotal - leftSum);
    }
  }

  split(sorted, x, y, w, h, total);
  return rects;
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
        height: 225px;
        border-radius: 10px;
        overflow: hidden;
        border: 1px solid rgba(124,168,255,0.35);
        background: #070B14;
      }
      .wds-tile {
        position: absolute;
        border: 1px solid #070B14;
        padding: 0;
        transition: filter .15s, outline .15s;
      }
      .wds-tile:hover, .wds-tile.is-selected {
        filter: brightness(1.18);
        z-index: 2;
        outline: 2px solid #FFFFFF;
        outline-offset: -2px;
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
      @media (max-width: 560px) { .wds-compare { grid-template-columns: 1fr; } }
    </style>

    <div class="wds-legend">
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#FF5A36"></span>System</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#C6F432"></span>Temp/Cache</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#7CA8FF"></span>ML Weights</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#F7C948"></span>Archives/Media</span>
      <span class="wds-leg-item"><span class="wds-leg-dot" style="background:#3DF5C8"></span>Source Code</span>
    </div>

    <div class="wds-map" role="group" aria-label="Squarified disk usage treemap"></div>
    <div class="wds-hover" id="wds-hover">Hover or click any block (${FAKE_FILES.length} simulated files).</div>

    <div class="wds-compare">
      <div class="wds-panel is-det">
        <h4>Deterministic safety check</h4>
        <div class="wds-badge" id="wds-rule-badge"></div>
        <p id="wds-rule-text"></p>
      </div>
      <div class="wds-panel is-llm">
        <h4>Local model explanation (sample text)</h4>
        <p id="wds-llm-text"></p>
      </div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const mapEl = root.querySelector('.wds-map');
  const hoverEl = root.querySelector('#wds-hover');
  const badgeEl = root.querySelector('#wds-rule-badge');
  const ruleText = root.querySelector('#wds-rule-text');
  const llmText = root.querySelector('#wds-llm-text');

  const rects = squarifyLayout(FAKE_FILES, 0, 0, 100, 100);
  let selectedTile = null;

  function selectFile(file, btn) {
    if (selectedTile) selectedTile.classList.remove('is-selected');
    selectedTile = btn;
    btn?.classList.add('is-selected');
    hoverEl.textContent = `${file.path} — ${file.size} (simulated)`;
    badgeEl.textContent = file.rule;
    ruleText.textContent = file.ruleDetail;
    llmText.textContent = file.llm;
  }

  rects.forEach((r, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wds-tile';
    btn.style.left = `${r.x.toFixed(3)}%`;
    btn.style.top = `${r.y.toFixed(3)}%`;
    btn.style.width = `${r.w.toFixed(3)}%`;
    btn.style.height = `${r.h.toFixed(3)}%`;
    btn.style.background = TYPE_COLORS[r.item.type] || '#7CA8FF';
    btn.setAttribute('aria-label', `${r.item.path}, ${r.item.size}`);

    btn.addEventListener('pointerenter', () => {
      hoverEl.textContent = `${r.item.path} — ${r.item.size} (simulated)`;
    });
    btn.addEventListener('click', () => selectFile(r.item, btn));
    mapEl.append(btn);

    if (idx === 1) selectFile(r.item, btn);
  });
}
