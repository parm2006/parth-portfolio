const ch = 'BroadcastChannel' in window ? new BroadcastChannel('pmdev-conduit-kvm') : null;
const cur = document.getElementById('portal-cursor');
const clipVal = document.getElementById('clip-val');
const filesEl = document.getElementById('files');
const cursorInfo = document.getElementById('cursor-info');
const boundsInfo = document.getElementById('bounds-info');
const rttInfo = document.getElementById('rtt-info');
const statusBadge = document.getElementById('status-badge');

function sendBounds() {
  const b = {
    type: 'window-bounds',
    x: window.screenX,
    y: window.screenY,
    w: window.outerWidth,
    h: window.outerHeight,
  };
  if (boundsInfo) {
    boundsInfo.textContent = `PC 2 Screen: (${b.x}, ${b.y}) ${b.w}×${b.h}`;
  }
  ch?.postMessage(b);
}

if (!ch && statusBadge) {
  statusBadge.textContent = 'BroadcastChannel UNAVAILABLE';
}

if (ch) {
  ch.onmessage = (ev) => {
    const m = ev.data || {};
    if (m.type === 'ping') {
      ch.postMessage({ type: 'pong', ts: m.ts });
    } else if (m.type === 'rtt') {
      if (rttInfo) rttInfo.textContent = `BroadcastChannel RTT: ${m.rtt} ms`;
    } else if (m.type === 'cursor') {
      if (m.onPc2) {
        if (cur) {
          cur.style.opacity = '1';
          cur.style.left = `${(m.nx * window.innerWidth).toFixed(1)}px`;
          cur.style.top = `${(m.ny * window.innerHeight).toFixed(1)}px`;
        }
        if (cursorInfo) {
          cursorInfo.textContent = `Receiving 1:1 scan-codes · (${Math.round(m.nx * 100)}%, ${Math.round(m.ny * 100)}%)`;
        }
      } else {
        if (cur) cur.style.opacity = '0';
        if (cursorInfo) {
          cursorInfo.textContent = 'Focus on PC 1 (Host) — slide past center edge to project here.';
        }
      }
    } else if (m.type === 'clipboard') {
      if (clipVal) clipVal.textContent = m.text || '(empty)';
    } else if (m.type === 'file-handoff') {
      if (filesEl) {
        const el = document.createElement('div');
        el.className = 'item';
        const strong = document.createElement('strong');
        strong.textContent = String(m.name || 'file');
        const meta = document.createTextNode(` · ${String(m.meta || '')} · received via 256 KiB sliding-window relay`);
        el.append(strong, meta);
        filesEl.prepend(el);
      }
    } else if (m.type === 'net' && statusBadge) {
      statusBadge.textContent = m.stalled
        ? 'LINK STALLED (100% loss)'
        : m.loss > 0
          ? `BroadcastChannel READY (${m.loss}% loss)`
          : 'BroadcastChannel READY';
    }
  };
}

window.addEventListener('resize', sendBounds);
setInterval(sendBounds, 600);
sendBounds();
ch?.postMessage({ type: 'pc2-online' });
