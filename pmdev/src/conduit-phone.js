import { Peer } from 'peerjs';

const DEFAULT_RECIPIENT = ['hello', 'parthmohnot.dev'].join('@');
const DEFAULT_SUBJECT = 'Reaching out via Conduit';

const params = new URLSearchParams(window.location.search);
const room = (params.get('room') || 'demo').replace(/[^a-zA-Z0-9_-]/g, '') || 'demo';

const cur = document.getElementById('phone-cursor');
const statusBadge = document.getElementById('status');
const files = document.getElementById('files');
const gmailBtn = document.getElementById('open-gmail-btn');
const siteBtn = document.getElementById('open-site-btn');

const bc = 'BroadcastChannel' in window ? new BroadcastChannel(`pmdev-conduit-phone-${room}`) : null;
const seenIds = new Set();
let activeConn = null;
let hoveredEl = null;
let connected = false;
let fallbackTimer = 0;

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function sendBack(payload) {
  const msg = { ...payload, from: 'phone', _id: payload._id || makeId() };
  if (bc) bc.postMessage(msg);
  if (activeConn && activeConn.open) {
    try {
      activeConn.send(msg);
    } catch {
      // Ignore closed connection errors
    }
  }
}

function markConnected(label) {
  connected = true;
  if (statusBadge && !statusBadge.textContent.startsWith('AIM')) {
    statusBadge.textContent = label || `CONNECTED · ${room}`;
  }
}

function buildGmailUrls(opts = {}) {
  const to = String(opts.to || DEFAULT_RECIPIENT).trim() || DEFAULT_RECIPIENT;
  const subject = String(opts.subject || DEFAULT_SUBJECT);
  const iosUrl = `googlegmail:///co?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}`;
  const webQuery = new URLSearchParams({ view: 'cm', fs: '1', to, su: subject });
  const webUrl = `https://mail.google.com/mail/?${webQuery.toString()}`;
  return { to, subject, iosUrl, webUrl };
}

function openGmailApp(opts = {}) {
  const { to, subject, iosUrl, webUrl } = buildGmailUrls(opts);
  if (navigator.webdriver) {
    window.__conduitGmailAttempt = { to, subject, iosUrl, webUrl };
    return;
  }

  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isMobile =
    isIos ||
    /Android|Mobile/i.test(ua) ||
    Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);

  if (isIos) {
    clearTimeout(fallbackTimer);
    const cancelFallback = () => clearTimeout(fallbackTimer);
    window.addEventListener('pagehide', cancelFallback, { once: true });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) cancelFallback();
      },
      { once: true },
    );
    window.location.href = iosUrl;
    fallbackTimer = window.setTimeout(() => {
      window.location.assign(webUrl);
    }, 750);
    return;
  }

  if (isMobile) {
    window.location.assign(webUrl);
    return;
  }

  window.open(webUrl, '_blank', 'noopener,noreferrer');
}

function addGmailCard(opts = {}) {
  const { to, subject } = buildGmailUrls(opts);
  const existing = files?.querySelector('[data-gmail-card]');
  if (existing) existing.remove();

  const card = document.createElement('div');
  card.className = 'file-card is-gmail';
  card.setAttribute('data-gmail-card', '1');
  card.innerHTML = `<span><strong>Gmail Compose</strong><br>${to}</span><button type="button" data-open-gmail data-remote-label="Open Gmail">Open Gmail</button>`;
  card.querySelector('[data-open-gmail]')?.addEventListener('click', () => {
    sendBack({ type: 'remote-click-ack', target: 'Gmail Compose' });
    openGmailApp({ to, subject });
  });
  files?.prepend(card);
}

function setHoverAt(vx, vy) {
  const hit = document.elementFromPoint(vx, vy);
  const target = hit ? hit.closest('button, a, [data-open-pdf], [data-open-gmail]') : null;
  if (hoveredEl && hoveredEl !== target) hoveredEl.classList.remove('is-remote-hover');
  hoveredEl = target;
  if (hoveredEl) hoveredEl.classList.add('is-remote-hover');
  return hoveredEl;
}

function spawnRipple(vx, vy) {
  const r = document.createElement('div');
  r.className = 'click-ripple';
  r.style.left = `${vx}px`;
  r.style.top = `${vy}px`;
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 450);
  cur.classList.add('is-click');
  setTimeout(() => cur.classList.remove('is-click'), 130);
}

function openPdfPage(url = '/Parth_Mohnot_Resume.pdf') {
  sendBack({ type: 'remote-click-ack', target: 'Open PDF' });
  if (navigator.webdriver) {
    window.__conduitPdfAttempt = url;
    return;
  }
  window.location.href = url;
}

function handleMessage(m) {
  if (!m || typeof m !== 'object' || m.from === 'phone') return;
  if (m._id) {
    if (seenIds.has(m._id)) return;
    seenIds.add(m._id);
    if (seenIds.size > 160) {
      const oldest = seenIds.values().next().value;
      if (oldest) seenIds.delete(oldest);
    }
  }

  if (m.type === 'ping') {
    sendBack({ type: 'pong', ts: m.ts });
    return;
  }

  markConnected();

  if (m.type === 'host-hello') {
    return;
  } else if (m.type === 'cursor') {
    cur.style.opacity = m.onPhone ? '1' : '0';
    if (m.onPhone) {
      const vx = m.nx * window.innerWidth;
      const vy = m.ny * window.innerHeight;
      cur.style.left = `${vx.toFixed(1)}px`;
      cur.style.top = `${vy.toFixed(1)}px`;
      const hit = setHoverAt(vx, vy);
      statusBadge.textContent = hit
        ? `AIM · ${hit.dataset.remoteLabel || hit.textContent.trim()}`
        : `LIVE · ${room}`;
    } else {
      if (hoveredEl) hoveredEl.classList.remove('is-remote-hover');
      hoveredEl = null;
      statusBadge.textContent = `CONNECTED · ${room}`;
    }
  } else if (m.type === 'click') {
    const vx = m.nx * window.innerWidth;
    const vy = m.ny * window.innerHeight;
    cur.style.opacity = '1';
    cur.style.left = `${vx.toFixed(1)}px`;
    cur.style.top = `${vy.toFixed(1)}px`;
    spawnRipple(vx, vy);
    const target = setHoverAt(vx, vy);
    if (target) {
      const label = target.dataset.remoteLabel || target.textContent.trim();
      if (target.hasAttribute('data-open-pdf')) {
        openPdfPage(target.getAttribute('data-open-pdf') || '/Parth_Mohnot_Resume.pdf');
      } else if (target.hasAttribute('data-open-gmail')) {
        sendBack({ type: 'remote-click-ack', target: label });
        openGmailApp();
      } else if (target.id === 'open-site-btn') {
        sendBack({ type: 'remote-click-ack', target: label });
        if (!navigator.webdriver) window.location.href = '/';
      } else {
        target.click();
        sendBack({ type: 'remote-click-ack', target: label });
      }
    }
  } else if (m.type === 'file') {
    const fileUrl = m.url || '/Parth_Mohnot_Resume.pdf';
    const fileName = m.name || 'Parth_Mohnot_Resume.pdf';
    const card = document.createElement('div');
    card.className = 'file-card';
    card.innerHTML = `<span><strong>${fileName}</strong></span><button type="button" data-open-pdf="${fileUrl}" data-remote-label="Open PDF">Open PDF</button>`;
    card.querySelector('[data-open-pdf]')?.addEventListener('click', () => openPdfPage(fileUrl));
    files?.prepend(card);
    sendBack({ type: 'remote-click-ack', target: `${fileName} ready` });
  } else if (m.type === 'open-gmail') {
    addGmailCard({ to: m.to, subject: m.subject });
    sendBack({ type: 'remote-click-ack', target: 'Gmail Compose' });
    openGmailApp({ to: m.to, subject: m.subject });
  }
}

if (statusBadge) statusBadge.textContent = 'CONNECTING…';

if (bc) {
  bc.onmessage = (ev) => handleMessage(ev.data);
  sendBack({ type: 'peer-join', role: 'phone' });
}

try {
  const peer = new Peer(undefined, {
    config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
  });
  let retried = false;

  const connectToHost = () => {
    const conn = peer.connect(`pmdev-conduit-${room}`, { reliable: true });
    conn.on('open', () => {
      activeConn = conn;
      markConnected(`CONNECTED · ${room}`);
      sendBack({ type: 'peer-join', role: 'phone' });
    });
    conn.on('data', (data) => handleMessage(data));
    const onDrop = () => {
      if (activeConn === conn) activeConn = null;
      connected = false;
      if (statusBadge) statusBadge.textContent = 'DISCONNECTED';
    };
    conn.on('close', onDrop);
    conn.on('error', onDrop);
  };

  peer.on('open', connectToHost);
  peer.on('error', () => {
    if (!retried) {
      retried = true;
      setTimeout(() => {
        if (!peer.destroyed && peer.open) connectToHost();
      }, 1200);
    }
  });
} catch {
  // Fallback safely to BroadcastChannel if PeerJS fails to init
}

gmailBtn?.addEventListener('click', () => {
  sendBack({ type: 'remote-click-ack', target: 'Email Parth (Gmail)' });
  openGmailApp();
});

siteBtn?.addEventListener('click', () => {
  sendBack({ type: 'remote-click-ack', target: 'Open Portfolio' });
  if (!navigator.webdriver) window.location.href = '/';
});

const notifyLeave = () => {
  sendBack({ type: 'peer-leave', role: 'phone' });
};
window.addEventListener('pagehide', notifyLeave);
window.addEventListener('beforeunload', notifyLeave);
