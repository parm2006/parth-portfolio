const MODELS = {
  whisper: {
    name: 'Whisper-Tiny 39M',
    weightsGb: 0.08,
    backpropActGb: 2.35,
    optimStateGb: 0.32,
    mezoActGb: 0.16,
    note: '2,703 LibriSpeech utterances evaluated with deterministic replay + FP16 guards.',
  },
  llama1b: {
    name: 'Llama-3.2-1B',
    weightsGb: 2.1,
    backpropActGb: 5.4,
    optimStateGb: 6.2,
    mezoActGb: 0.42,
    note: '65.6% SST-2 accuracy measured at 95.2% activation sparsity across 12 Top-K MeZO runs.',
  },
  llama3b: {
    name: 'Llama-3.2-3B',
    weightsGb: 6.0,
    backpropActGb: 9.8,
    optimStateGb: 18.0,
    mezoActGb: 0.78,
    note: 'Forward-only updates avoid 33.8 GB optimizer & activation memory footprint.',
  },
};

const MAX_LOG_GB = 36;
const LOG_K = 0.16;
const pctForGb = (gb) =>
  (Math.log1p(Math.max(0, Math.min(MAX_LOG_GB, gb)) * LOG_K) / Math.log1p(MAX_LOG_GB * LOG_K)) * 100;

export function mount(el) {
  const root = document.createElement('div');
  root.className = 'archlab-widget';
  root.innerHTML = `
    <style>
      .archlab-widget {
        border-radius: var(--radius-md, 14px);
        border: 1px solid rgba(122, 180, 255, 0.32);
        background: rgba(7, 8, 15, 0.72);
        padding: clamp(14px, 2vw, 20px);
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
      }
      .arch-hdr {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .arch-title {
        font-family: var(--font-mono);
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: #7AB4FF;
      }
      .arch-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 14px;
        align-items: center;
        justify-content: space-between;
      }
      .arch-slider-wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.73rem;
        color: #F5F2EB;
      }
      .arch-slider-wrap input { width: 108px; accent-color: #7AB4FF; }
      .arch-bars {
        position: relative;
        padding: 12px;
        border-radius: 10px;
        border: 1px solid rgba(245,242,235,0.14);
        background: rgba(255,255,255,0.025);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .arch-row {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .arch-row-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.74rem;
        font-variant-numeric: tabular-nums;
      }
      .arch-badge {
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 0.68rem;
        font-weight: 700;
      }
      .arch-badge.is-oom {
        border: 1px solid rgba(255,90,54,0.6);
        background: rgba(255,90,54,0.16);
        color: #FF8E74;
      }
      .arch-badge.is-fits {
        border: 1px solid rgba(198,244,50,0.55);
        background: rgba(198,244,50,0.14);
        color: #C6F432;
      }
      .arch-track {
        position: relative;
        height: 16px;
        border-radius: 7px;
        background: rgba(255,255,255,0.07);
        overflow: visible;
      }
      .arch-fill {
        height: 100%;
        border-radius: 7px;
        transition: width .22s ease-out;
      }
      .arch-fill.is-bp { background: linear-gradient(90deg, #FF7A3D, #FF5A36); }
      .arch-fill.is-mezo { background: linear-gradient(90deg, #7AB4FF, #C6F432); }
      .arch-ceil-line {
        position: absolute;
        top: -3px;
        bottom: -3px;
        width: 2px;
        background: #F5F2EB;
        box-shadow: 0 0 8px rgba(245,242,235,0.65);
        pointer-events: none;
        transition: left .2s ease-out;
      }
      .arch-ruler {
        position: relative;
        height: 14px;
        font-family: var(--font-mono);
        font-size: 0.64rem;
        color: #8E95AE;
      }
      .arch-ruler span {
        position: absolute;
        transform: translateX(-50%);
        white-space: nowrap;
      }
      .arch-ruler span:first-child { transform: none; left: 0 !important; }
      .arch-ruler span:last-child { transform: translateX(-100%); left: 100% !important; }
      .arch-stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .arch-stat-chip {
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid rgba(122,180,255,0.24);
        background: rgba(122,180,255,0.08);
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .arch-stat-chip span { color: #A7A3B8; font-size: 0.66rem; }
      .arch-stat-chip strong { color: #F5F2EB; }
      @media (max-width: 620px) {
        .arch-stats { grid-template-columns: 1fr; }
      }
    </style>

    <div class="arch-hdr">
      <span class="arch-title">VRAM FOOTPRINT · BACKPROP VS. TOP-K MEZO (LOG SCALE)</span>
    </div>

    <div class="arch-controls">
      <div class="w-controls">
        <button type="button" class="w-btn" data-arch-model="whisper">Whisper-Tiny 39M</button>
        <button type="button" class="w-btn is-active" data-arch-model="llama1b">Llama-3.2-1B</button>
        <button type="button" class="w-btn" data-arch-model="llama3b">Llama-3B</button>
      </div>
      <div class="w-controls">
        <label class="arch-slider-wrap">
          <span>Sparsity <strong data-arch-sparsity-val>95.2%</strong></span>
          <input type="range" min="0" max="95.2" step="0.2" value="95.2" data-arch-sparsity aria-label="Top-K MeZO activation sparsity">
        </label>
        <button type="button" class="w-btn" data-arch-ceil="2">2 GB</button>
        <button type="button" class="w-btn is-active" data-arch-ceil="4">4 GB Edge</button>
        <button type="button" class="w-btn" data-arch-ceil="8">8 GB</button>
      </div>
    </div>

    <div class="arch-bars">
      <div class="arch-row">
        <div class="arch-row-head">
          <span>First-Order Backprop (Weights + AdamW + Activations): <strong data-bp-gb>13.70 GB</strong></span>
          <span class="arch-badge is-oom" data-bp-badge>OOM — EXCEEDS 4 GB</span>
        </div>
        <div class="arch-track">
          <div class="arch-fill is-bp" data-bp-fill style="width:60%"></div>
          <div class="arch-ceil-line" data-ceil-line style="left:25.9%"></div>
        </div>
      </div>

      <div class="arch-row">
        <div class="arch-row-head">
          <span>Top-K MeZO (Weights + Forward Only): <strong data-mezo-gb>2.15 GB</strong></span>
          <span class="arch-badge is-fits" data-mezo-badge>FITS EDGE VRAM</span>
        </div>
        <div class="arch-track">
          <div class="arch-fill is-mezo" data-mezo-fill style="width:15%"></div>
          <div class="arch-ceil-line" data-ceil-line style="left:25.9%"></div>
        </div>
      </div>

      <div class="arch-ruler" aria-hidden="true">
        <span style="left:0%">0</span>
        <span style="left:${pctForGb(4).toFixed(1)}%">4 GB</span>
        <span style="left:${pctForGb(16).toFixed(1)}%">16 GB</span>
        <span style="left:100%">36 GB</span>
      </div>
    </div>

    <div class="arch-stats">
      <div class="arch-stat-chip"><span>Measured Llama-3.2-1B</span><strong>65.6% SST-2 @ 95.2%</strong></div>
      <div class="arch-stat-chip"><span>Measured Whisper-Tiny</span><strong>2,703 LibriSpeech utts</strong></div>
      <div class="arch-stat-chip"><span>Eval Harness Note</span><strong data-arch-note>No backward activation graph</strong></div>
    </div>
  `;

  el.append(root);

  let modelKey = 'llama1b';
  let ceilGb = 4;
  const modelBtns = [...root.querySelectorAll('[data-arch-model]')];
  const ceilBtns = [...root.querySelectorAll('[data-arch-ceil]')];
  const sparsityInp = root.querySelector('[data-arch-sparsity]');
  const sparsityVal = root.querySelector('[data-arch-sparsity-val]');
  const bpGbEl = root.querySelector('[data-bp-gb]');
  const mezoGbEl = root.querySelector('[data-mezo-gb]');
  const bpBadge = root.querySelector('[data-bp-badge]');
  const mezoBadge = root.querySelector('[data-mezo-badge]');
  const bpFill = root.querySelector('[data-bp-fill]');
  const mezoFill = root.querySelector('[data-mezo-fill]');
  const ceilLines = [...root.querySelectorAll('[data-ceil-line]')];
  const noteEl = root.querySelector('[data-arch-note]');

  function render() {
    const m = MODELS[modelKey];
    const sp = parseFloat(sparsityInp.value) || 0;
    sparsityVal.textContent = `${sp.toFixed(1)}%`;

    const bpTotal = m.weightsGb + m.optimStateGb + m.backpropActGb;
    const sparseFactor = 1 - (sp / 100) * 0.92;
    const mezoTotal = m.weightsGb + m.mezoActGb * sparseFactor;

    const bpPct = pctForGb(bpTotal);
    const mezoPct = pctForGb(mezoTotal);
    const ceilPct = pctForGb(ceilGb);

    bpGbEl.textContent = `${bpTotal.toFixed(2)} GB`;
    mezoGbEl.textContent = `${mezoTotal.toFixed(2)} GB`;
    bpFill.style.width = `${bpPct.toFixed(1)}%`;
    mezoFill.style.width = `${mezoPct.toFixed(1)}%`;
    ceilLines.forEach((line) => {
      line.style.left = `${ceilPct.toFixed(1)}%`;
    });

    const bpOom = bpTotal > ceilGb;
    const mezoFits = mezoTotal <= ceilGb;
    bpBadge.textContent = bpOom ? `OOM — EXCEEDS ${ceilGb} GB` : `FITS ${ceilGb} GB`;
    bpBadge.className = `arch-badge ${bpOom ? 'is-oom' : 'is-fits'}`;
    mezoBadge.textContent = mezoFits ? `FITS IN ${ceilGb} GB VRAM` : `EXCEEDS ${ceilGb} GB`;
    mezoBadge.className = `arch-badge ${mezoFits ? 'is-fits' : 'is-oom'}`;
    noteEl.textContent = m.note;
  }

  modelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modelKey = btn.dataset.archModel;
      modelBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  ceilBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      ceilGb = parseInt(btn.dataset.archCeil, 10) || 4;
      ceilBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  sparsityInp?.addEventListener('input', render);
  render();
}
