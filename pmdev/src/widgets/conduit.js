import { runtime } from '../runtime.js';

export function mount(el) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const noteEl = el.querySelector('.w-note');

  const root = document.createElement('div');
  root.className = 'conduit-widget';
  root.innerHTML = `
    <style>
      .conduit-widget { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .conduit-monitors {
        position: relative;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        height: 174px;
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
      .conduit-pc.is-stalled {
        border-color: #FF5A36;
        background: rgba(255,90,54,0.12);
      }
      .conduit-pc-label { font-weight: 700; color: #3DF5C8; }
      .conduit-pc.is-stalled .conduit-pc-label { color: #FF785A; }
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
      .conduit-cursor.is-remote {
        width: 11px;
        height: 11px;
        margin: -5.5px 0 0 -5.5px;
        background: #C6F432;
        box-shadow: 0 0 10px rgba(198,244,50,0.7);
      }
      .conduit-pipe {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .conduit-stage {
        padding: 8px 8px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.03);
        text-align: center;
        font-family: var(--font-mono);
        font-size: 0.71rem;
        white-space: nowrap;
        transition: border-color .16s, background-color .16s, transform .16s;
      }
      .conduit-stage.is-lit {
        border-color: #3DF5C8;
        background: rgba(61,245,200,0.2);
        color: #3DF5C8;
        transform: translateY(-2px);
      }
      .conduit-stage.is-drop {
        border-color: #FF5A36;
        background: rgba(255,90,54,0.22);
        color: #FFD4CA;
      }
      .conduit-wire {
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid rgba(61,245,200,0.28);
        background: rgba(6, 17, 20, 0.9);
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .conduit-wire-top {
        display: grid;
        grid-template-columns: 1fr 1fr auto;
        gap: 10px;
        align-items: center;
      }
      .conduit-slider {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .conduit-slider input { width: 100%; max-width: 96px; accent-color: #3DF5C8; }
      .conduit-pkt-btn {
        padding: 5px 10px;
        border-radius: 7px;
        border: 1px solid rgba(61,245,200,0.45);
        background: rgba(61,245,200,0.1);
        color: #3DF5C8;
        font-family: var(--font-mono);
        font-size: 0.69rem;
        cursor: pointer;
        white-space: nowrap;
      }
      .conduit-pkt-btn.is-open { background: rgba(61,245,200,0.22); }
      .conduit-wire-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 14px;
        color: #C8C4D8;
        font-size: 0.69rem;
        font-variant-numeric: tabular-nums;
      }
      .conduit-wire-stats strong { color: #3DF5C8; }
      .conduit-wire-stats strong.is-warn { color: #FF785A; }
      .conduit-pkt-read {
        display: none;
        padding: 8px 10px;
        border-radius: 7px;
        border: 1px solid rgba(61,245,200,0.34);
        background: rgba(0,0,0,0.42);
        color: #E2FBF4;
        font-size: 0.69rem;
        line-height: 1.5;
      }
      .conduit-pkt-read.is-open { display: block; }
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
        min-height: 36px;
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.2);
        background: rgba(0,0,0,0.35);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.75rem;
      }
      .conduit-clip-out { display: flex; align-items: center; border-style: dashed; border-color: #3DF5C8; }
      @media (max-width: 640px) {
        .conduit-wire-top { grid-template-columns: 1fr; }
        .conduit-pipe { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .conduit-clip { grid-template-columns: 1fr; }
      }
    </style>

    <div class="conduit-monitors" aria-label="Dual PC KVM edge crossing stage">
      <div class="conduit-pc is-active" data-pc="1">
        <span class="conduit-pc-label">PC 1 · Host</span>
        <span class="conduit-pc-state">Input focus: LOCAL</span>
      </div>
      <div class="conduit-pc" data-pc="2">
        <span class="conduit-pc-label">PC 2 · Client</span>
        <span class="conduit-pc-state">Waiting on LAN</span>
      </div>
      <div class="conduit-edge" aria-hidden="true"></div>
      <div class="conduit-cursor" data-cur-local style="left:25%;top:50%" aria-hidden="true"></div>
      <div class="conduit-cursor is-remote" data-cur-remote style="left:75%;top:50%;opacity:0" aria-hidden="true"></div>
    </div>

    <div class="w-controls">
      <button type="button" class="w-btn is-active" data-spawn-portal>Open PC 2 Window ↗</button>
      <button type="button" class="w-btn" data-send-file>Send Resume.pdf →</button>
    </div>

    <div class="conduit-pipe" aria-label="Six-step frame and input delivery pipeline">
      <div class="conduit-stage is-lit">1. Screen Capture</div>
      <div class="conduit-stage">2. Video Compress</div>
      <div class="conduit-stage">3. Encrypt Packet</div>
      <div class="conduit-stage">4. Send over Wi-Fi</div>
      <div class="conduit-stage">5. Verify &amp; Decrypt</div>
      <div class="conduit-stage">6. Draw on PC 2</div>
    </div>

    <div class="conduit-wire">
      <div class="conduit-wire-top">
        <label class="conduit-slider">
          <span>Loss <strong data-conduit-loss-val>0%</strong></span>
          <input type="range" min="0" max="100" step="5" value="0" data-conduit-loss aria-label="Simulated UDP packet loss percentage">
        </label>
        <label class="conduit-slider">
          <span>Jitter <strong data-conduit-jitter-val>2 ms</strong></span>
          <input type="range" min="0" max="100" step="2" value="2" data-conduit-jitter aria-label="Simulated network jitter ms">
        </label>
        <button type="button" class="conduit-pkt-btn" data-inspect-pkt>Inspect Packet ▾</button>
      </div>
      <div class="conduit-wire-stats" data-conduit-metrics></div>
      <div class="conduit-pkt-read" data-pkt-read></div>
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
  const localCur = root.querySelector('[data-cur-local]');
  const remoteCur = root.querySelector('[data-cur-remote]');
  const stages = [...root.querySelectorAll('.conduit-stage')];
  const clipIn = root.querySelector('.conduit-clip-box input');
  const clipOut = root.querySelector('.conduit-clip-out');
  const spawnBtn = root.querySelector('[data-spawn-portal]');
  const sendFileBtn = root.querySelector('[data-send-file]');
  const lossInp = root.querySelector('[data-conduit-loss]');
  const jitterInp = root.querySelector('[data-conduit-jitter]');
  const lossVal = root.querySelector('[data-conduit-loss-val]');
  const jitterVal = root.querySelector('[data-conduit-jitter-val]');
  const pktBtn = root.querySelector('[data-inspect-pkt]');
  const pktRead = root.querySelector('[data-pkt-read]');
  const metricsEl = root.querySelector('[data-conduit-metrics]');

  let onPc2 = false;
  let seqNum = 1186;
  let droppedPackets = 0;
  let lastDeliveryState = 'Delivered';
  let portalWin = null;
  let pipState = null;
  let portalOnline = false;
  let clipTimer = 0;
  let fileTimer = 0;
  let pipeTimer = 0;
  let pipeStep = 0;

  const ch = 'BroadcastChannel' in window ? new BroadcastChannel('pmdev-conduit-kvm') : null;

  function getNet() {
    return {
      loss: parseInt(lossInp.value, 10) || 0,
      jitter: parseInt(jitterInp.value, 10) || 0,
    };
  }

  function sendToPortal(msg) {
    if (pipState && !pipState.win.closed) {
      pipState.handleMessage(msg);
    }
    if (ch) ch.postMessage(msg);
  }

  function renderWireMetrics() {
    const { loss, jitter } = getNet();
    lossVal.textContent = `${loss}%`;
    jitterVal.textContent = `${jitter} ms`;
    const effFps = loss >= 100 ? 0 : Math.round(Math.max(8, 60 * (1 - loss / 140) - jitter * 0.22));
    const delayMs = loss >= 100 ? 'STALLED' : `${(16.7 + jitter * 1.15 + loss * 0.6).toFixed(1)} ms`;
    metricsEl.innerHTML = `
      <span>Video: <strong class="${loss >= 80 ? 'is-warn' : ''}">${effFps} FPS</strong></span>
      <span>Latency: <strong class="${loss >= 100 || jitter >= 40 ? 'is-warn' : ''}">${delayMs}</strong></span>
      <span>Dropped: <strong class="${droppedPackets > 0 ? 'is-warn' : ''}">${droppedPackets}</strong></span>
    `;
  }

  function updatePacketInspector() {
    const { loss, jitter } = getNet();
    const open = pktRead.classList.contains('is-open');
    pktBtn.textContent = `Inspect Packet ${open ? '▴' : '▾'}`;
    const actionLabel = onPc2 ? 'Mouse Input + Screen Frame' : 'Heartbeat + Screen Frame';
    pktRead.textContent = `Packet #${seqNum} · ${actionLabel} · Encryption: AES-256-GCM (5.0 µs) · Size: 1,424 B total (header + video slice + 16 B integrity tag) · Queue delay: ~${jitter} ms · Status: ${lastDeliveryState}${
      loss >= 100 ? ' (all UDP packets blocked)' : loss > 0 ? ` (${loss}% loss)` : ''
    }`;
  }

  function updatePc2VisualState() {
    const { loss } = getNet();
    pc2.classList.toggle('is-stalled', loss >= 100);
    if (loss >= 100) {
      pc2.classList.remove('is-active');
      pc2.querySelector('.conduit-pc-state').textContent = 'LINK STALLED · 100% loss';
    } else {
      pc2.classList.toggle('is-active', onPc2);
      if (!onPc2) pc2.querySelector('.conduit-pc-state').textContent = 'Waiting on LAN';
    }
    sendToPortal({ type: 'net', loss, stalled: loss >= 100 });
  }

  function setCursor(pctX, pctY) {
    const clampedX = Math.max(4, Math.min(96, pctX));
    const clampedY = Math.max(10, Math.min(90, pctY));
    localCur.style.left = `${clampedX.toFixed(1)}%`;
    localCur.style.top = `${clampedY.toFixed(1)}%`;
    const nextPc2 = clampedX > 50;
    if (nextPc2 !== onPc2) {
      onPc2 = nextPc2;
      runtime.sfx?.playTick();
    } else {
      onPc2 = nextPc2;
    }

    pc1.classList.toggle('is-active', !onPc2);
    pc1.querySelector('.conduit-pc-state').textContent = onPc2 ? 'Streaming to PC 2' : 'Input focus: LOCAL';

    const { loss, jitter } = getNet();
    seqNum += 1;

    if (!onPc2) {
      remoteCur.style.opacity = '0';
      updatePc2VisualState();
      sendToPortal({ type: 'cursor', onPc2: false, nx: 0, ny: 0.5 });
      updatePacketInspector();
      return;
    }

    remoteCur.style.opacity = '1';
    const isDropped = loss >= 100 || Math.random() * 100 < loss;
    if (isDropped) {
      droppedPackets += 1;
      lastDeliveryState = loss >= 100 ? 'Dropped (Stalled)' : 'Dropped → Retrying';
      pc2.classList.toggle('is-stalled', loss >= 100);
      pc2.querySelector('.conduit-pc-state').textContent =
        loss >= 100 ? 'LINK STALLED · 100% loss' : `Packet #${seqNum} dropped · retrying`;
      renderWireMetrics();
      updatePacketInspector();
      return;
    }

    const waitMs = jitter > 0 ? Math.round(jitter * (0.65 + Math.random() * 0.7)) : 0;
    const deliver = () => {
      const { loss: curLoss } = getNet();
      if (curLoss >= 100 || !onPc2) return;
      lastDeliveryState = 'Delivered';
      remoteCur.style.left = `${clampedX.toFixed(1)}%`;
      remoteCur.style.top = `${clampedY.toFixed(1)}%`;
      pc2.classList.remove('is-stalled');
      pc2.classList.add('is-active');
      pc2.querySelector('.conduit-pc-state').textContent = `Receiving cursor (${waitMs} ms lag)`;
      sendToPortal({
        type: 'cursor',
        onPc2: true,
        nx: Math.min(1, Math.max(0, (clampedX - 50) / 50)),
        ny: clampedY / 100,
      });
      renderWireMetrics();
      updatePacketInspector();
    };

    if (waitMs > 4) setTimeout(deliver, waitMs);
    else deliver();
  }

  function setupDocumentPip() {
    if (!('documentPictureInPicture' in window)) return false;
    window.documentPictureInPicture
      .requestWindow({ width: 420, height: 340 })
      .then((pipWin) => {
        portalOnline = true;
        pipWin.document.title = 'Conduit PC 2 · Floating Display';
        pipWin.document.body.innerHTML = `
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0; height: 100vh; padding: 16px;
              background: radial-gradient(circle at 20% 20%, #093533, #061114);
              color: #F5F2EB; font-family: ui-monospace, Menlo, monospace;
              display: flex; flex-direction: column; justify-content: space-between; gap: 10px;
              border-left: 4px solid #3DF5C8; overflow: hidden;
            }
            .hdr { display: flex; justify-content: space-between; font-size: 11px; color: #3DF5C8; }
            .box { padding: 9px 11px; border-radius: 8px; border: 1px solid rgba(61,245,200,0.3); background: rgba(0,0,0,0.35); font-size: 11.5px; }
            .item { padding: 7px 10px; border-radius: 7px; border: 1px solid #C6F432; background: rgba(198,244,50,0.12); font-size: 11.5px; margin-top: 6px; }
            .cur { position: fixed; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #C6F432; border: 2px solid #fff; pointer-events: none; opacity: 0; }
          </style>
          <div class="hdr"><strong>CONDUIT PC 2 · ALWAYS ON TOP</strong><span id="p-st">CONNECTED</span></div>
          <div style="flex:1;border:1.5px dashed rgba(61,245,200,0.35);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;justify-content:center">
            <div id="p-cur-txt" style="font-size:11.5px;color:#C8C4D8">Slide into PC 2 on the portfolio page to project here.</div>
            <div class="box"><span style="color:#9FA4B8;font-size:10px;display:block">CLIPBOARD</span><strong id="p-clip">cargo test --release</strong></div>
            <div id="p-files"></div>
          </div>
          <div class="hdr" style="color:#9FA4B8"><span>Stay visible while clicking PC 1</span><span>AES-256-GCM</span></div>
          <div class="cur" id="p-cur"></div>
        `;
        const pCur = pipWin.document.getElementById('p-cur');
        const pCurTxt = pipWin.document.getElementById('p-cur-txt');
        const pClip = pipWin.document.getElementById('p-clip');
        const pFiles = pipWin.document.getElementById('p-files');
        const pSt = pipWin.document.getElementById('p-st');

        pipState = {
          win: pipWin,
          handleMessage(m) {
            if (!pipWin || pipWin.closed) return;
            if (m.type === 'net') {
              pSt.textContent = m.stalled ? 'STALLED (100% LOSS)' : m.loss > 0 ? `${m.loss}% LOSS` : 'CONNECTED';
              pSt.style.color = m.stalled ? '#FF5A36' : '#3DF5C8';
            } else if (m.type === 'cursor') {
              pCur.style.opacity = m.onPc2 ? '1' : '0';
              if (m.onPc2) {
                pCur.style.left = `${(m.nx * pipWin.innerWidth).toFixed(1)}px`;
                pCur.style.top = `${(m.ny * pipWin.innerHeight).toFixed(1)}px`;
                pCurTxt.textContent = `Receiving cursor (${Math.round(m.nx * 100)}%, ${Math.round(m.ny * 100)}%)`;
              } else {
                pCurTxt.textContent = 'Focus on PC 1 — slide into PC 2 to project here.';
              }
            } else if (m.type === 'clipboard') {
              pClip.textContent = m.text || '(empty)';
            } else if (m.type === 'file-handoff') {
              const row = pipWin.document.createElement('div');
              row.className = 'item';
              row.textContent = `Received ${m.name} (${m.meta})`;
              pFiles.prepend(row);
            }
          },
        };
        let blurTimer = 0;
        const maybeCloseOnAppSwitch = () => {
          clearTimeout(blurTimer);
          blurTimer = setTimeout(() => {
            if (!pipWin || pipWin.closed) return;
            if (document.hidden || (!document.hasFocus() && !pipWin.document.hasFocus())) {
              pipWin.close();
            }
          }, 120);
        };
        const onVisChange = () => {
          if (document.hidden && pipWin && !pipWin.closed) pipWin.close();
        };
        window.addEventListener('blur', maybeCloseOnAppSwitch);
        pipWin.addEventListener('blur', maybeCloseOnAppSwitch);
        document.addEventListener('visibilitychange', onVisChange);

        pipWin.addEventListener('pagehide', () => {
          clearTimeout(blurTimer);
          window.removeEventListener('blur', maybeCloseOnAppSwitch);
          document.removeEventListener('visibilitychange', onVisChange);
          pipState = null;
          portalOnline = !!(portalWin && !portalWin.closed);
          renderWireMetrics();
        });
        pipState.handleMessage({ type: 'clipboard', text: clipIn?.value || '' });
        updatePc2VisualState();
        renderWireMetrics();
      })
      .catch(() => {
        openFallbackPopup();
      });
    return true;
  }

  function openFallbackPopup() {
    const left = Math.round((window.screenX || 80) + (window.outerWidth || 900) - 440);
    const top = Math.round((window.screenY || 80) + 60);
    portalWin = window.open(
      '/conduit-portal.html',
      'pmdev_conduit_pc2',
      `width=440,height=380,left=${Math.max(40, left)},top=${Math.max(40, top)}`,
    );
    if (!portalWin) {
      return;
    }
    setTimeout(() => sendToPortal({ type: 'clipboard', text: clipIn?.value || '' }), 350);
  }

  if (ch) {
    ch.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.type === 'pc2-online' || m.type === 'window-bounds') {
        portalOnline = true;
        renderWireMetrics();
      }
    };
  }

  area.addEventListener('pointermove', (e) => {
    const r = area.getBoundingClientRect();
    setCursor(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  });

  spawnBtn?.addEventListener('click', () => {
    if (!setupDocumentPip()) openFallbackPopup();
  });

  sendFileBtn?.addEventListener('click', () => {
    clearTimeout(fileTimer);
    setCursor(76, 52);
    const { loss, jitter } = getNet();
    if (loss >= 100) {
      lastDeliveryState = 'File Blocked (100% loss)';
      pc2.classList.add('is-stalled');
      pc2.querySelector('.conduit-pc-state').textContent = 'Transfer stalled · 100% loss';
      updatePacketInspector();
      return;
    }
    const extraRetry = loss > 0 ? jitter * 1.5 + 140 : 0;
    const totalDelay = Math.round(jitter + extraRetry);
    if (totalDelay > 20) {
      pc2.querySelector('.conduit-pc-state').textContent =
        loss > 0 ? 'Packet dropped · retrying transfer...' : `Transferring (${totalDelay} ms)...`;
    }
    fileTimer = setTimeout(() => {
      if (getNet().loss >= 100) return;
      const meta = '42 KB · ~5.5 MiB/s LAN relay';
      sendToPortal({ type: 'file-handoff', name: 'Parth_Mohnot_Resume.pdf', meta });
      pc2.querySelector('.conduit-pc-state').textContent = 'Received Parth_Mohnot_Resume.pdf';
      lastDeliveryState = loss > 0 ? 'Delivered after retry' : 'Delivered';
      updatePacketInspector();
    }, totalDelay);
  });

  pktBtn?.addEventListener('click', () => {
    pktRead.classList.toggle('is-open');
    pktBtn.classList.toggle('is-open', pktRead.classList.contains('is-open'));
    updatePacketInspector();
  });

  function startPipelineLoop() {
    clearInterval(pipeTimer);
    if (prefersReduced) return;
    const { jitter } = getNet();
    const stepMs = Math.max(180, 420 + jitter * 4);
    pipeTimer = window.setInterval(() => {
      const { loss } = getNet();
      const droppedTick = loss >= 100 || (loss > 0 && Math.random() * 100 < loss);
      if (droppedTick && pipeStep >= 3) {
        droppedPackets += 1;
        stages.forEach((s, i) => {
          s.classList.toggle('is-lit', false);
          s.classList.toggle('is-drop', i === 3);
        });
        renderWireMetrics();
        if (loss >= 100) return;
      } else {
        pipeStep = (pipeStep + 1) % stages.length;
        stages.forEach((s, i) => {
          s.classList.remove('is-drop');
          s.classList.toggle('is-lit', i === pipeStep);
        });
      }
    }, stepMs);
  }

  [lossInp, jitterInp].forEach((inp) =>
    inp?.addEventListener('input', () => {
      updatePc2VisualState();
      renderWireMetrics();
      updatePacketInspector();
      startPipelineLoop();
    }),
  );

  clipIn?.addEventListener('input', () => {
    clearTimeout(clipTimer);
    const val = clipIn.value || '(empty)';
    const { loss, jitter } = getNet();
    if (loss >= 100) {
      clipOut.textContent = '[Stalled — 100% packet loss]';
      return;
    }
    const wait = Math.round(jitter + (loss > 0 ? 120 : 0));
    const applyClip = () => {
      if (getNet().loss >= 100) {
        clipOut.textContent = '[Stalled — 100% packet loss]';
        return;
      }
      clipOut.textContent = val;
      sendToPortal({ type: 'clipboard', text: val });
    };
    if (wait > 20) {
      clipOut.textContent = loss > 0 ? 'Retrying packet...' : 'Syncing...';
      clipTimer = setTimeout(applyClip, wait);
    } else {
      applyClip();
    }
  });

  renderWireMetrics();
  updatePacketInspector();

  if (!prefersReduced) {
    const obs = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) startPipelineLoop();
      else clearInterval(pipeTimer);
    });
    obs.observe(root);
  }
}
