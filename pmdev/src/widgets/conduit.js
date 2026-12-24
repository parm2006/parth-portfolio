import { runtime, setBackgroundInert } from '../runtime.js';
import { copyTextWithFeedback } from '../contact.js';
import { trapFocusKeydown } from '../focus-trap.js';

export function mount(el) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const noteEl = el.querySelector('.w-note');

  const root = document.createElement('div');
  root.className = 'conduit-widget';
  root.innerHTML = `
    <style>
      .conduit-widget { position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .conduit-monitors {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 6px;
        height: 174px;
        padding: 10px;
        border-radius: 12px;
        background: #07132A;
        border: 1px solid rgba(110, 181, 255, 0.36);
        user-select: none;
        touch-action: none;
      }
      .conduit-pc {
        position: relative;
        min-width: 0;
        overflow: hidden;
        border-radius: 8px;
        border: 1.5px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.03);
        padding: 10px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 4px;
        font-family: var(--font-mono);
        font-size: 0.74rem;
        transition: border-color .2s, background-color .2s;
      }
      .conduit-pc-state {
        overflow-wrap: anywhere;
        word-break: break-word;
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
      .conduit-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .conduit-actions .w-btn {
        border: 1px solid rgba(61, 245, 200, 0.48);
        background: rgba(61, 245, 200, 0.11);
        color: #E6FFF8;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        cursor: pointer;
        transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s ease, color 0.16s ease;
      }
      .conduit-actions .w-btn:hover {
        border-color: #3DF5C8;
        background: rgba(61, 245, 200, 0.22);
        color: #FFFFFF;
        transform: translateY(-1px);
      }
      .conduit-actions .w-btn.is-active {
        border-color: #3DF5C8;
        background: rgba(61, 245, 200, 0.24);
        color: #3DF5C8;
      }
      .conduit-popup-fallback {
        display: none;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 193, 7, 0.48);
        background: rgba(255, 193, 7, 0.12);
        color: #FFE39A;
        font-family: var(--font-mono);
        font-size: 0.7rem;
      }
      .conduit-popup-fallback.is-open {
        display: flex;
      }
      .conduit-popup-fallback a {
        color: #3DF5C8;
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 2px;
        white-space: nowrap;
      }
      .conduit-pipe {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px 10px;
        padding: 8px 10px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.02);
        border: 1px dashed rgba(245, 242, 235, 0.10);
        pointer-events: none;
        user-select: none;
        cursor: default;
      }
      .conduit-stage {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 3px 4px;
        border: none;
        border-radius: 0;
        background: transparent;
        text-align: left;
        font-family: var(--font-mono);
        font-size: 0.69rem;
        color: rgba(220, 218, 232, 0.78);
        white-space: nowrap;
        pointer-events: none;
        user-select: none;
        cursor: default;
        transition: color .16s;
      }
      .conduit-stage::before {
        content: "";
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: rgba(245, 242, 235, 0.22);
        flex: none;
        transition: background-color .16s, box-shadow .16s;
      }
      .conduit-stage.is-lit {
        border: none;
        background: transparent;
        color: #3DF5C8;
        transform: none;
      }
      .conduit-stage.is-lit::before {
        background: #3DF5C8;
        box-shadow: 0 0 8px #3DF5C8;
      }
      .conduit-stage.is-drop {
        border: none;
        background: transparent;
        color: #FF8B70;
      }
      .conduit-stage.is-drop::before {
        background: #FF5A36;
        box-shadow: 0 0 8px #FF5A36;
      }
      .conduit-wire {
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid rgba(110, 181, 255, 0.32);
        background: rgba(7, 19, 42, 0.90);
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
      .conduit-slider input { width: 100%; max-width: 96px; height: 28px; cursor: pointer; accent-color: #3DF5C8; }
      .conduit-pkt-btn {
        padding: 5px 11px;
        border-radius: 7px;
        border: 1px solid rgba(61,245,200,0.52);
        background: rgba(61,245,200,0.13);
        color: #E6FFF8;
        font-family: var(--font-mono);
        font-size: 0.69rem;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.26);
        transition: border-color .16s, background-color .16s, transform .16s;
      }
      .conduit-pkt-btn:hover {
        border-color: #3DF5C8;
        background: rgba(61,245,200,0.24);
        transform: translateY(-1px);
      }
      .conduit-pkt-btn.is-open { background: rgba(61,245,200,0.24); color: #3DF5C8; }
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
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        min-width: 0;
      }
      .conduit-clip-box {
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        min-width: 0;
        max-width: 100%;
      }
      .conduit-clip-box input,
      .conduit-clip-out {
        width: 100%;
        min-width: 0;
        max-width: 100%;
        min-height: 36px;
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.2);
        background: rgba(0,0,0,0.35);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.75rem;
      }
      .conduit-clip-out {
        display: flex;
        align-items: flex-start;
        border-style: dashed;
        border-color: #3DF5C8;
        overflow-wrap: anywhere;
        word-break: break-word;
        max-height: 76px;
        overflow-y: auto;
      }
      .conduit-qr-backdrop {
        position: fixed;
        inset: 0;
        z-index: 92;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(5, 6, 12, 0.78);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
      }
      .conduit-qr-backdrop.is-open { display: flex; }
      .conduit-qr-overlay {
        position: relative;
        width: min(480px, calc(100vw - 32px));
        max-height: calc(100vh - 36px);
        overflow: auto;
        display: none;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        gap: 14px;
        padding: 18px 20px;
        box-sizing: border-box;
        border-radius: 14px;
        background: #081630;
        border: 1px solid rgba(110, 181, 255, 0.46);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
      }
      .conduit-qr-overlay.is-open { display: flex; }
      .conduit-qr-hdr {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        color: #3DF5C8;
        flex: none;
      }
      .conduit-qr-hdr strong { white-space: nowrap; }
      .conduit-qr-hdr-right { display: flex; align-items: center; gap: 6px; flex: none; }
      .conduit-phone-pill {
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(245,242,235,0.22);
        background: rgba(255,255,255,0.06);
        color: #C8C4D8;
        font-size: 0.66rem;
        white-space: nowrap;
      }
      .conduit-phone-pill.is-live {
        border-color: rgba(61,245,200,0.75);
        background: rgba(61,245,200,0.16);
        color: #3DF5C8;
      }
      .conduit-qr-close,
      .conduit-qr-copy {
        padding: 5px 11px;
        border-radius: 7px;
        border: 1px solid rgba(61,245,200,0.4);
        background: rgba(61,245,200,0.1);
        color: #3DF5C8;
        font-family: var(--font-mono);
        font-size: 0.67rem;
        white-space: nowrap;
        flex: none;
        cursor: pointer;
      }
      .conduit-qr-frame {
        flex: none;
        width: min(260px, 65vw, calc(100% - 8px));
        max-height: min(260px, calc(100% - 88px));
        aspect-ratio: 1;
        height: auto;
        margin: auto;
        border-radius: 10px;
        border: 1px solid rgba(61,245,200,0.28);
        background: #030C10;
        overflow: hidden;
        position: relative;
      }
      .conduit-qr-frame canvas {
        width: 100%;
        height: 100%;
        display: block;
      }
      .conduit-qr-ftr {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-family: var(--font-mono);
        font-size: 0.68rem;
        flex: none;
      }
      .conduit-qr-hint {
        color: #C8C4D8;
        font-size: 0.66rem;
        line-height: 1.35;
      }
      @media (max-width: 640px) {
        .conduit-wire-top { grid-template-columns: 1fr; }
        .conduit-pipe { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .conduit-clip { grid-template-columns: 1fr; }
      }
      @media (max-width: 520px) {
        .conduit-stage {
          white-space: normal;
          font-size: 0.66rem;
          padding: 3px 2px;
        }
        .conduit-monitors {
          grid-template-columns: 1fr;
          grid-template-rows: 1fr 1fr;
          height: 210px !important;
          gap: 8px;
        }
        .conduit-edge {
          left: 14px;
          right: 14px;
          top: 50%;
          bottom: auto;
          width: auto;
          height: 2px;
          margin-left: 0;
          margin-top: -1px;
          background: repeating-linear-gradient(to right, #3DF5C8 0 6px, transparent 6px 12px);
        }
      }
    </style>

    <div class="conduit-monitors" aria-label="Dual PC KVM edge crossing stage">
      <div class="conduit-pc is-active" data-pc="1">
        <span class="conduit-pc-label">PC 1 · Host</span>
        <span class="conduit-pc-state">Input focus: LOCAL</span>
      </div>
      <div class="conduit-pc" data-pc="2">
        <span class="conduit-pc-label">PC 2 · Client</span>
        <span class="conduit-pc-state" role="status" aria-live="polite" aria-atomic="true">Waiting on LAN</span>
      </div>
      <div class="conduit-edge" aria-hidden="true"></div>
      <div class="conduit-cursor" data-cur-local style="left:25%;top:50%" aria-hidden="true"></div>
      <div class="conduit-cursor is-remote" data-cur-remote style="left:75%;top:50%;opacity:0" aria-hidden="true"></div>
    </div>

    <div class="w-controls conduit-actions">
      <button type="button" class="w-btn is-active" data-spawn-portal>Open PC 2 Window <span aria-hidden="true">↗</span></button>
      <button type="button" class="w-btn" data-pair-phone>Pair Phone (QR)</button>
      <button type="button" class="w-btn" data-send-file>Transfer Resume</button>
    </div>

    <div class="conduit-popup-fallback" data-popup-fallback role="status" aria-live="polite" hidden>
      <span>Browser blocked the PC 2 pop-up window.</span>
      <a href="/conduit-portal" target="_blank" rel="noopener noreferrer">Open PC 2 tab <span aria-hidden="true">↗</span></a>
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

    <div class="conduit-qr-overlay" data-qr-overlay role="dialog" aria-modal="true" aria-labelledby="conduit-qr-title" aria-hidden="true">
      <div class="conduit-qr-hdr">
        <strong id="conduit-qr-title">CONDUIT · PAIR PHONE</strong>
        <div class="conduit-qr-hdr-right">
          <span class="conduit-phone-pill" data-phone-pill role="status" aria-live="polite" aria-atomic="true">Waiting for scan…</span>
          <button type="button" class="conduit-qr-close" data-qr-close>Close <span aria-hidden="true">×</span></button>
        </div>
      </div>
      <div class="conduit-qr-frame">
        <canvas data-conduit-qr-canvas></canvas>
      </div>
      <div class="conduit-qr-ftr">
        <span class="conduit-qr-hint" data-qr-hint>Scan with your phone camera</span>
        <button type="button" class="conduit-qr-copy" data-copy-phone-url>Copy link</button>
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
  const popupFallback = root.querySelector('[data-popup-fallback]');
  const pairPhoneBtn = root.querySelector('[data-pair-phone]');
  const sendFileBtn = root.querySelector('[data-send-file]');
  const qrOverlay = root.querySelector('[data-qr-overlay]');
  // Portal QR modal to document.body so setBackgroundInert cleanly inerts <header>, <main>, <footer>, and #fab-menu
  const qrBackdrop = document.createElement('div');
  qrBackdrop.className = 'conduit-qr-backdrop';
  qrBackdrop.setAttribute('aria-hidden', 'true');
  qrBackdrop.setAttribute('data-lenis-prevent', '');
  if (qrOverlay) {
    qrBackdrop.appendChild(qrOverlay);
    document.body.appendChild(qrBackdrop);
  }
  const qrCloseBtn = qrBackdrop.querySelector('[data-qr-close]');
  const qrCanvas = qrBackdrop.querySelector('[data-conduit-qr-canvas]');
  const phonePill = qrBackdrop.querySelector('[data-phone-pill]');
  const qrHint = qrBackdrop.querySelector('[data-qr-hint]');
  const copyPhoneUrlBtn = qrBackdrop.querySelector('[data-copy-phone-url]');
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

  // Phone pairing state (BroadcastChannel + WebRTC PeerJS)
  const isLocalhostOrigin = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(window.location.hostname);
  let phoneRoom = '';
  let phoneUrl = '';
  let phoneMatrix = null;
  let phoneBc = null;
  let hostPeer = null;
  const phoneConns = new Set();
  const seenPhoneMsgIds = new Set();
  let phoneConnected = false;
  let phoneHeartbeatTimer = 0;
  let lastPhonePongAt = 0;
  let qrDestroy = null;
  let qrModuleCache = null;

  const ch = 'BroadcastChannel' in window ? new BroadcastChannel('pmdev-conduit-kvm') : null;

  function makeMsgId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function updatePortalButtonLabel() {
    if (!spawnBtn) return;
    const isOpen =
      Boolean(pipState?.win && !pipState.win.closed) || Boolean(portalWin && !portalWin.closed);
    spawnBtn.innerHTML = isOpen
      ? 'Close PC 2 Window <span aria-hidden="true">×</span>'
      : 'Open PC 2 Window <span aria-hidden="true">↗</span>';
  }

  function setPopupFallback(show) {
    if (!popupFallback) return;
    popupFallback.hidden = !show;
    popupFallback.classList.toggle('is-open', Boolean(show));
  }

  popupFallback?.querySelector('a')?.addEventListener('click', () => {
    setPopupFallback(false);
  });

  function closePortalWindows() {
    if (pipState?.win && !pipState.win.closed) {
      try {
        pipState.win.close();
      } catch {}
    }
    if (portalWin && !portalWin.closed) {
      try {
        portalWin.close();
      } catch {}
    }
    pipState = null;
    portalWin = null;
    portalOnline = false;
    setPopupFallback(false);
    updatePortalButtonLabel();
  }

  function closeQrOverlay({ restoreFocus = true } = {}) {
    const shouldRestore =
      restoreFocus &&
      Boolean(qrOverlay && document.activeElement && qrOverlay.contains(document.activeElement));
    if (qrDestroy) {
      qrDestroy();
      qrDestroy = null;
    }
    qrBackdrop.classList.remove('is-open');
    qrBackdrop.setAttribute('aria-hidden', 'true');
    if (qrOverlay) {
      qrOverlay.classList.remove('is-open');
      qrOverlay.setAttribute('aria-hidden', 'true');
    }
    setBackgroundInert(false);
    runtime.lenis?.start();
    if (shouldRestore) {
      const targetFocus = qrLastFocused && document.contains(qrLastFocused) ? qrLastFocused : pairPhoneBtn;
      targetFocus?.focus({ preventScroll: true });
    }
    qrLastFocused = null;
  }

  function sendToPhone(payload) {
    if (!phoneConnected && payload?.type !== 'ping' && payload?.type !== 'host-hello') return;
    if (!phoneBc && phoneConns.size === 0) return;
    const msg = { ...payload, from: 'host', _id: payload._id || makeMsgId() };
    if (phoneBc) phoneBc.postMessage(msg);
    for (const conn of phoneConns) {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // Ignore transient send error
        }
      }
    }
  }

  function setPhoneDisconnected(pillMsg) {
    phoneConnected = false;
    clearInterval(phoneHeartbeatTimer);
    phoneHeartbeatTimer = 0;
    if (phonePill) {
      phonePill.classList.remove('is-live');
      phonePill.textContent =
        pillMsg || (isLocalhostOrigin ? 'Localhost — needs live site' : 'Waiting for phone scan…');
    }
    if (pairPhoneBtn) {
      pairPhoneBtn.textContent = 'Pair Phone (QR)';
      pairPhoneBtn.classList.remove('is-active');
    }
    const pc2Label = pc2.querySelector('.conduit-pc-label');
    if (pc2Label) pc2Label.textContent = 'PC 2 · Client';
    updatePc2VisualState();
  }

  function startPhoneHeartbeat() {
    clearInterval(phoneHeartbeatTimer);
    lastPhonePongAt = Date.now();
    phoneHeartbeatTimer = window.setInterval(() => {
      if (!phoneConnected) {
        clearInterval(phoneHeartbeatTimer);
        phoneHeartbeatTimer = 0;
        return;
      }
      if (Date.now() - lastPhonePongAt > 12000) {
        setPhoneDisconnected('Phone disconnected');
        return;
      }
      sendToPhone({ type: 'ping', ts: Date.now() });
    }, 5000);
  }

  function handlePhoneMessage(m) {
    if (!m || typeof m !== 'object' || m.from !== 'phone') return;
    if (m._id) {
      if (seenPhoneMsgIds.has(m._id)) return;
      seenPhoneMsgIds.add(m._id);
      if (seenPhoneMsgIds.size > 160) {
        const oldest = seenPhoneMsgIds.values().next().value;
        if (oldest) seenPhoneMsgIds.delete(oldest);
      }
    }
    if (m.type === 'peer-join' && m.role === 'phone') {
      phoneConnected = true;
      startPhoneHeartbeat();
      sendToPhone({ type: 'host-hello', room: phoneRoom });
      if (phonePill) {
        phonePill.textContent = 'Phone Connected · Live';
        phonePill.classList.add('is-live');
      }
      if (pairPhoneBtn) {
        pairPhoneBtn.textContent = 'Phone Live ✓';
        pairPhoneBtn.classList.add('is-active');
      }
      const pc2Label = pc2.querySelector('.conduit-pc-label');
      if (pc2Label) pc2Label.textContent = 'PC 2 / PHONE · LIVE';
      pc2.querySelector('.conduit-pc-state').textContent = 'Phone linked · slide cursor here';
      setTimeout(() => closeQrOverlay(), 650);
    } else if (m.type === 'pong') {
      lastPhonePongAt = Date.now();
    } else if (m.type === 'peer-leave') {
      setPhoneDisconnected('Phone disconnected');
    } else if (m.type === 'remote-click-ack') {
      lastPhonePongAt = Date.now();
      pc2.querySelector('.conduit-pc-state').textContent = `Phone: ${m.target}`;
    }
  }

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
    const delayMs = loss >= 100 ? 'STALLED' : `${(1.17 + jitter * 1.15 + loss * 0.6).toFixed(1)} ms`;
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
    pktRead.textContent = `Packet #${seqNum} · ${actionLabel} · Encryption: AES-256-GCM (0.8 µs p50) · Wi-Fi rx→present p50: 1.17 ms (0.74 ms loopback) · Size: 1,330 B max (34 B header + 1,280 B slice + 16 B tag) · Queue delay: ~${jitter} ms · Status: ${lastDeliveryState}${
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
    const clampedY = Math.max(8, Math.min(92, pctY));
    localCur.style.left = `${clampedX.toFixed(1)}%`;
    localCur.style.top = `${clampedY.toFixed(1)}%`;
    const stacked = window.matchMedia('(max-width: 520px)').matches;
    const nextPc2 = stacked ? clampedY > 50 : clampedX > 50;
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
      if (phoneConnected) sendToPhone({ type: 'cursor', onPhone: false, nx: 0, ny: 0.5 });
      updatePacketInspector();
      return;
    }

    remoteCur.style.opacity = '1';
    const isDropped = loss >= 100 || Math.random() * 100 < loss;
    if (isDropped) {
      droppedPackets += 1;
      lastDeliveryState = loss >= 100 ? 'Dropped (Stalled)' : 'Dropped → XOR FEC / IDR refresh';
      pc2.classList.toggle('is-stalled', loss >= 100);
      pc2.querySelector('.conduit-pc-state').textContent =
        loss >= 100 ? 'LINK STALLED · 100% loss' : `Packet #${seqNum} dropped · XOR FEC / IDR refresh`;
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
      if (!phoneConnected) {
        pc2.querySelector('.conduit-pc-state').textContent = `Receiving cursor (${waitMs} ms lag)`;
      }
      const nx = stacked ? Math.min(1, Math.max(0, clampedX / 100)) : Math.min(1, Math.max(0, (clampedX - 50) / 50));
      const ny = stacked ? Math.min(1, Math.max(0, (clampedY - 50) / 50)) : clampedY / 100;
      sendToPortal({ type: 'cursor', onPc2: true, nx, ny });
      if (phoneConnected) sendToPhone({ type: 'cursor', onPhone: true, nx, ny });
      renderWireMetrics();
      updatePacketInspector();
    };

    if (waitMs > 4) setTimeout(deliver, waitMs);
    else deliver();
  }

  function setupDocumentPip() {
    if (navigator.webdriver || !('documentPictureInPicture' in window)) return false;
    const pipW = Math.min(390, Math.max(280, Math.round(window.innerWidth - 48)));
    const pipH = Math.min(320, Math.max(240, Math.round(window.innerHeight - 120)));
    try {
      const pipReq = window.documentPictureInPicture?.requestWindow?.({ width: pipW, height: pipH });
      if (!pipReq || typeof pipReq.then !== 'function') return false;
      pipReq
        .then((pipWin) => {
        portalOnline = true;
        setPopupFallback(false);
        pipWin.document.title = 'Conduit PC 2 · Floating Display';
        pipWin.document.body.innerHTML = `
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0; height: 100vh; padding: 14px;
              background: radial-gradient(circle at 20% 20%, #093533, #061114);
              color: #F5F2EB; font-family: ui-monospace, Menlo, monospace;
              display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
              border-left: 4px solid #3DF5C8; overflow: hidden;
            }
            .hdr { display: flex; justify-content: space-between; font-size: 11px; color: #3DF5C8; flex: none; }
            .box { padding: 8px 10px; border-radius: 8px; border: 1px solid rgba(61,245,200,0.3); background: rgba(0,0,0,0.35); font-size: 11px; }
            #p-files { max-height: 92px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
            .item { padding: 7px 10px; border-radius: 7px; border: 1px solid #C6F432; background: rgba(198,244,50,0.12); font-size: 11px; }
            .cur { position: fixed; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #C6F432; border: 2px solid #fff; pointer-events: none; opacity: 0; }
          </style>
          <div class="hdr"><strong>CONDUIT PC 2 · ALWAYS ON TOP</strong><span id="p-st">CONNECTED</span></div>
          <div style="flex:1;min-height:0;border:1.5px dashed rgba(61,245,200,0.35);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px;justify-content:center;overflow:hidden">
            <div id="p-cur-txt" style="font-size:11px;color:#C8C4D8">Slide into PC 2 on the portfolio page to project here.</div>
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
            } else if (m.type === 'open-gmail') {
              const row = pipWin.document.createElement('div');
              row.className = 'item';
              row.textContent = `Gmail handoff → ${m.to}`;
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
        const sceneEl = el.closest('#scene-conduit');
        const sceneVisObs = new IntersectionObserver(
          (entries) => {
            if (entries[0] && !entries[0].isIntersecting && pipWin && !pipWin.closed) {
              pipWin.close();
            }
          },
          { threshold: 0.05 },
        );
        if (sceneEl) sceneVisObs.observe(sceneEl);
        const wheelMutObs = sceneEl
          ? new MutationObserver(() => {
              if (
                document.body.classList.contains('wheel-active') &&
                !sceneEl.classList.contains('is-wheel-active') &&
                pipWin &&
                !pipWin.closed
              ) {
                pipWin.close();
              }
            })
          : null;
        if (wheelMutObs && sceneEl) wheelMutObs.observe(sceneEl, { attributes: true, attributeFilter: ['class'] });

        window.addEventListener('blur', maybeCloseOnAppSwitch);
        pipWin.addEventListener('blur', maybeCloseOnAppSwitch);
        document.addEventListener('visibilitychange', onVisChange);

        pipWin.addEventListener('pagehide', () => {
          clearTimeout(blurTimer);
          sceneVisObs.disconnect();
          wheelMutObs?.disconnect();
          window.removeEventListener('blur', maybeCloseOnAppSwitch);
          document.removeEventListener('visibilitychange', onVisChange);
          pipState = null;
          portalOnline = !!(portalWin && !portalWin.closed);
          updatePortalButtonLabel();
          renderWireMetrics();
        });
        updatePortalButtonLabel();
        pipState.handleMessage({ type: 'clipboard', text: clipIn?.value || '' });
        updatePc2VisualState();
        renderWireMetrics();
      })
      .catch(() => {
        openFallbackPopup();
      });
      return true;
    } catch {
      return false;
    }
  }

  function openFallbackPopup() {
    const fallbackLink = popupFallback?.querySelector('a');
    if (fallbackLink) fallbackLink.setAttribute('href', '/conduit-portal');
    const availLeft = window.screen?.availLeft || 0;
    const availTop = window.screen?.availTop || 0;
    const availW = window.screen?.availWidth || 1280;
    const availH = window.screen?.availHeight || 720;
    const w = Math.max(280, Math.min(400, Math.round(window.innerWidth - 48), availW - 24));
    const h = Math.max(240, Math.min(340, Math.round(window.innerHeight - 120), availH - 24));
    const minLeft = availLeft + 12;
    const maxLeft = Math.max(minLeft, availLeft + availW - w - 12);
    const minTop = availTop + 12;
    const maxTop = Math.max(minTop, availTop + availH - h - 12);
    const rawLeft = Math.round((window.screenX || 0) + (window.outerWidth || window.innerWidth) - w - 20);
    const rawTop = Math.round((window.screenY || 0) + 64);
    const left = Math.max(minLeft, Math.min(maxLeft, rawLeft));
    const top = Math.max(minTop, Math.min(maxTop, rawTop));
    portalWin = window.open(
      '/conduit-portal',
      'pmdev_conduit_pc2',
      `width=${w},height=${h},left=${left},top=${top}`,
    );
    if (!portalWin || portalWin.closed) {
      setPopupFallback(true);
      const stEl = pc2.querySelector('.conduit-pc-state');
      if (stEl) stEl.textContent = 'Pop-up blocked — use link above';
      return;
    }
    // Sever opener reference without passing 'noopener' (which forces window.open to return null and breaks popup-block detection / close())
    try {
      portalWin.opener = null;
    } catch {
      // Ignore cross-context opener guard errors
    }
    setPopupFallback(false);
    updatePortalButtonLabel();
    setTimeout(() => sendToPortal({ type: 'clipboard', text: clipIn?.value || '' }), 350);
  }

  let peerModPromise = null;
  let qrLastFocused = null;

  async function ensurePhoneBridgeAndOpenQr() {
    if (qrOverlay?.classList.contains('is-open')) {
      closeQrOverlay();
      return;
    }
    qrLastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : pairPhoneBtn;
    runtime.openOverlay?.('conduit-qr');
    qrBackdrop.classList.add('is-open');
    qrBackdrop.setAttribute('aria-hidden', 'false');
    qrOverlay?.classList.add('is-open');
    qrOverlay?.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true, qrBackdrop);
    runtime.lenis?.stop();
    qrCloseBtn?.focus();
    if (phonePill && !phoneConnected) phonePill.textContent = 'Generating QR…';

    try {
      if (!qrModuleCache) {
        const [qrMod, artMod] = await Promise.all([
          import('qrcode'),
          import('./conduit-qr-art.js'),
        ]);
        qrModuleCache = {
          QRCode: qrMod.default || qrMod,
          mountQrArt: artMod.mountQrArt,
          PeerCtor: null,
        };
      }

      if (!phoneRoom) {
        const bytes = new Uint8Array(3);
        crypto.getRandomValues(bytes);
        phoneRoom = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
        phoneUrl = `${window.location.origin}/conduit-phone?room=${phoneRoom}`;
        const qr = qrModuleCache.QRCode.create(phoneUrl, { errorCorrectionLevel: 'M' });
        const size = qr.modules.size;
        const bits = new Array(size * size);
        for (let r = 0; r < size; r += 1) {
          for (let c = 0; c < size; c += 1) {
            bits[r * size + c] = qr.modules.get(r, c) ? 1 : 0;
          }
        }
        phoneMatrix = { size, bits };

        if ('BroadcastChannel' in window) {
          phoneBc = new BroadcastChannel(`pmdev-conduit-phone-${phoneRoom}`);
          phoneBc.onmessage = (ev) => handlePhoneMessage(ev.data);
        }
      }

      if (qrCanvas && phoneMatrix) {
        if (qrDestroy) qrDestroy();
        qrDestroy = qrModuleCache.mountQrArt(qrCanvas, phoneMatrix);
      }
      if (qrHint) {
        qrHint.textContent = isLocalhostOrigin
          ? 'Phones cannot reach localhost — test QR on parthmohnot.dev'
          : 'Scan with your phone camera';
      }
      if (phonePill && !phoneConnected) {
        phonePill.classList.remove('is-live');
        phonePill.textContent = isLocalhostOrigin ? 'Localhost — needs live site' : 'Waiting for phone scan…';
      }

      if (!hostPeer && !peerModPromise) {
        peerModPromise = import('peerjs')
          .then((peerMod) => {
            const PeerCtor = peerMod.Peer || peerMod.default?.Peer || peerMod.default;
            if (!PeerCtor || !phoneRoom) return;
            hostPeer = new PeerCtor(`pmdev-conduit-${phoneRoom}`, {
              config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
            });
            hostPeer.on('open', () => {
              if (!phoneConnected && phonePill) {
                phonePill.textContent = isLocalhostOrigin
                  ? 'Localhost — needs live site'
                  : 'Ready · Waiting for scan…';
              }
            });
            hostPeer.on('connection', (conn) => {
              phoneConns.add(conn);
              conn.on('open', () => {
                try {
                  conn.send({ type: 'host-hello', room: phoneRoom, from: 'host', _id: makeMsgId() });
                } catch {
                  // Ignore send error on just-opened connection
                }
              });
              conn.on('data', (data) => handlePhoneMessage(data));
              const handleConnDrop = () => {
                phoneConns.delete(conn);
                if (phoneConns.size === 0 && phoneConnected) {
                  setPhoneDisconnected('Phone disconnected');
                }
              };
              conn.on('close', handleConnDrop);
              conn.on('error', handleConnDrop);
            });
            hostPeer.on('error', () => {
              if (!phoneConnected && phonePill) phonePill.textContent = 'Signaling offline';
            });
          })
          .catch(() => {
            if (!phoneConnected && phonePill && !isLocalhostOrigin) {
              phonePill.textContent = 'Signaling unavailable';
            }
          });
      }
    } catch {
      if (phonePill) phonePill.textContent = 'QR init failed';
    }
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

  area.addEventListener('pointerdown', (e) => {
    const r = area.getBoundingClientRect();
    const pctX = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
    const pctY = Math.max(8, Math.min(92, ((e.clientY - r.top) / r.height) * 100));
    const stacked = window.matchMedia('(max-width: 520px)').matches;
    const hitPc2 = stacked ? pctY > 50 : pctX > 50;
    if (!hitPc2 || !phoneConnected) return;
    localCur.style.transform = 'scale(0.68)';
    setTimeout(() => {
      localCur.style.transform = '';
    }, 140);
    sendToPhone({
      type: 'click',
      nx: stacked ? Math.min(1, Math.max(0, pctX / 100)) : Math.min(1, Math.max(0, (pctX - 50) / 50)),
      ny: stacked ? Math.min(1, Math.max(0, (pctY - 50) / 50)) : pctY / 100,
    });
  });

  spawnBtn?.addEventListener('click', () => {
    const isOpen =
      Boolean(pipState?.win && !pipState.win.closed) || Boolean(portalWin && !portalWin.closed);
    if (isOpen) {
      closePortalWindows();
      return;
    }
    if (!setupDocumentPip()) openFallbackPopup();
  });

  pairPhoneBtn?.addEventListener('click', () => {
    ensurePhoneBridgeAndOpenQr();
  });

  qrCloseBtn?.addEventListener('click', () => {
    closeQrOverlay();
  });
  qrBackdrop.addEventListener('click', (e) => {
    if (e.target === qrBackdrop) closeQrOverlay();
  });

  runtime.registerOverlay?.('conduit-qr', () => closeQrOverlay({ restoreFocus: false }));
  document.addEventListener('keydown', (e) => {
    if (!qrOverlay?.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeQrOverlay({ restoreFocus: true });
    } else if (e.key === 'Tab') {
      trapFocusKeydown(e, qrOverlay);
    }
  });

  copyPhoneUrlBtn?.addEventListener('click', () => {
    if (!phoneUrl) return;
    copyTextWithFeedback(copyPhoneUrlBtn, phoneUrl, {
      copiedLabel: 'Copied ✓',
      failedLabel: 'Copy blocked',
    });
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
      const meta = '42 KB · 13.2 MiB/s LAN';
      sendToPortal({ type: 'file-handoff', name: 'Parth_Mohnot_Resume.pdf', meta });
      if (phoneConnected) {
        sendToPhone({ type: 'file', name: 'Parth_Mohnot_Resume.pdf', url: '/Parth_Mohnot_Resume.pdf' });
      }
      pc2.querySelector('.conduit-pc-state').textContent = 'Transferred Parth_Mohnot_Resume.pdf';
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
