import { runtime } from '../runtime.js';

export function mount(el) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const noteEl = el.querySelector('.w-note');

  const root = document.createElement('div');
  root.className = 'conduit-widget';
  root.innerHTML = `
    <style>
      .conduit-widget { display: flex; flex-direction: column; gap: 14px; }
      .conduit-monitors {
        position: relative;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        height: 190px;
        padding: 10px;
        border-radius: 12px;
        background: #061114;
        border: 1px solid rgba(61,245,200,0.3);
        user-select: none;
        touch-action: none;
      }
      .conduit-pc {
        position: relative;
        border-radius: 8px;
        border: 1.5px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.03);
        padding: 10px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        font-family: var(--font-mono);
        font-size: 0.74rem;
        transition: border-color .2s, background-color .2s;
      }
      .conduit-pc.is-active {
        border-color: #3DF5C8;
        background: rgba(61,245,200,0.1);
      }
      .conduit-pc-label { font-weight: 700; color: #3DF5C8; }
      .conduit-edge {
        position: absolute;
        left: 50%;
        top: 14px;
        bottom: 14px;
        width: 2px;
        margin-left: -1px;
        background: repeating-linear-gradient(to bottom, #3DF5C8 0 6px, transparent 6px 12px);
        pointer-events: none;
      }
      .conduit-cursor {
        position: absolute;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #3DF5C8;
        box-shadow: 0 0 12px #3DF5C8;
        margin: -7px 0 0 -7px;
        pointer-events: none;
      }
      .conduit-pipe {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .conduit-stage {
        padding: 9px 8px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.03);
        text-align: center;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        white-space: nowrap;
        transition: border-color .2s, background-color .2s, transform .2s;
      }
      .conduit-stage.is-lit {
        border-color: #3DF5C8;
        background: rgba(61,245,200,0.2);
        color: #3DF5C8;
        transform: translateY(-2px);
      }
      .conduit-clip {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .conduit-clip-box {
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .conduit-clip-box input,
      .conduit-clip-out {
        width: 100%;
        min-height: 38px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.2);
        background: rgba(0,0,0,0.35);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.76rem;
      }
      .conduit-clip-out { display: flex; align-items: center; border-style: dashed; border-color: #3DF5C8; }
      @media (max-width: 560px) {
        .conduit-pipe { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .conduit-clip { grid-template-columns: 1fr; }
      }
    </style>

    <div class="conduit-monitors" aria-label="Dual PC KVM edge crossing simulation">
      <div class="conduit-pc is-active" data-pc="1">
        <span class="conduit-pc-label">PC 1 · Host</span>
        <span class="conduit-pc-state">Input focus: LOCAL</span>
      </div>
      <div class="conduit-pc" data-pc="2">
        <span class="conduit-pc-label">PC 2 · Client</span>
        <span class="conduit-pc-state">Waiting on LAN</span>
      </div>
      <div class="conduit-edge" aria-hidden="true"></div>
      <div class="conduit-cursor" style="left:25%;top:50%" aria-hidden="true"></div>
    </div>

    <div class="w-controls">
      <button type="button" class="w-btn" data-cross-edge>Cross shared edge ↔</button>
      <span class="w-note" style="margin:0;" id="conduit-route-status">Active target: PC 1 (Host)</span>
    </div>

    <div class="conduit-pipe" aria-label="Hardware video pipeline stages">
      <div class="conduit-stage is-lit">1. DXGI Capture</div>
      <div class="conduit-stage">2. H.264 Encode</div>
      <div class="conduit-stage">3. AES Encrypt</div>
      <div class="conduit-stage">4. UDP Stream</div>
      <div class="conduit-stage">5. GPU Decode</div>
      <div class="conduit-stage">6. Frame Render</div>
    </div>

    <div class="conduit-clip">
      <label class="conduit-clip-box">
        <span>PC 1 Clipboard (type to sync)</span>
        <input type="text" value="cargo test --release" aria-label="PC 1 clipboard input">
      </label>
      <div class="conduit-clip-box">
        <span>PC 2 Clipboard (encrypted relay)</span>
        <div class="conduit-clip-out">cargo test --release</div>
      </div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const area = root.querySelector('.conduit-monitors');
  const pc1 = root.querySelector('[data-pc="1"]');
  const pc2 = root.querySelector('[data-pc="2"]');
  const cursor = root.querySelector('.conduit-cursor');
  const routeStatus = root.querySelector('#conduit-route-status');
  const stages = [...root.querySelectorAll('.conduit-stage')];
  const clipIn = root.querySelector('.conduit-clip-box input');
  const clipOut = root.querySelector('.conduit-clip-out');
  const crossBtn = root.querySelector('[data-cross-edge]');

  let onPc2 = false;

  function setCursor(pctX, pctY) {
    const clampedX = Math.max(4, Math.min(96, pctX));
    const clampedY = Math.max(10, Math.min(90, pctY));
    cursor.style.left = `${clampedX.toFixed(1)}%`;
    cursor.style.top = `${clampedY.toFixed(1)}%`;
    const nextPc2 = clampedX > 50;
    if (nextPc2 !== onPc2) {
      onPc2 = nextPc2;
      runtime.sfx?.playTick();
    } else {
      onPc2 = nextPc2;
    }
    pc1.classList.toggle('is-active', !onPc2);
    pc2.classList.toggle('is-active', onPc2);
    pc1.querySelector('.conduit-pc-state').textContent = onPc2 ? 'Projecting to PC 2' : 'Input focus: LOCAL';
    pc2.querySelector('.conduit-pc-state').textContent = onPc2 ? 'Receiving scan-codes (1:1)' : 'Waiting on LAN';
    routeStatus.textContent = onPc2 ? 'Active target: PC 2 (via LAN KVM)' : 'Active target: PC 1 (Host)';
  }

  area.addEventListener('pointermove', (e) => {
    const r = area.getBoundingClientRect();
    setCursor(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  });

  crossBtn?.addEventListener('click', () => {
    setCursor(onPc2 ? 25 : 75, 50);
  });

  clipIn?.addEventListener('input', () => {
    clipOut.textContent = clipIn.value || '(empty)';
  });

  if (!prefersReduced) {
    let step = 0;
    let timer = 0;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        if (!timer) {
          timer = window.setInterval(() => {
            step = (step + 1) % stages.length;
            stages.forEach((s, i) => s.classList.toggle('is-lit', i === step));
          }, 520);
        }
      } else if (timer) {
        clearInterval(timer);
        timer = 0;
      }
    });
    obs.observe(root);
  }
}
