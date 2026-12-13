const CONTACT_ADDR = ['hello', 'parthmohnot.dev'].join('@');

export function buildMailtoUrl(mailtoHref) {
  const raw = String(mailtoHref || 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev');
  const qIdx = raw.indexOf('?');
  const addrPart = (qIdx === -1 ? raw : raw.slice(0, qIdx)).replace(/^mailto:/i, '').trim();
  const query = qIdx === -1 ? '?subject=Reaching%20out%20from%20parthmohnot.dev' : raw.slice(qIdx);
  return `mailto:${addrPart || CONTACT_ADDR}${query}`;
}

export function buildGmailComposeUrl(mailtoHref) {
  const raw = String(mailtoHref || 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev');
  const qIdx = raw.indexOf('?');
  const addrPart = (qIdx === -1 ? raw : raw.slice(0, qIdx)).replace(/^mailto:/i, '').trim();
  const params = new URLSearchParams(qIdx === -1 ? '' : raw.slice(qIdx + 1));

  const gmail = new URLSearchParams({ view: 'cm', fs: '1', to: addrPart || CONTACT_ADDR });
  if (params.get('subject')) gmail.set('su', params.get('subject'));
  if (params.get('body')) gmail.set('body', params.get('body'));
  return `https://mail.google.com/mail/?${gmail.toString()}`;
}

export function isMobileDevice() {
  return (
    Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
  );
}

export function openEmailOrGmail(mailtoHref = 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev') {
  if (navigator.webdriver) return;
  if (isMobileDevice()) {
    window.location.assign(buildMailtoUrl(mailtoHref));
    return;
  }
  window.open(buildGmailComposeUrl(mailtoHref), '_blank', 'noopener,noreferrer');
}

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

async function copyEmailAddress(btn) {
  const defaultLabel = btn.dataset.copyDefault || btn.textContent.trim();
  btn.dataset.copyDefault = defaultLabel;
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(CONTACT_ADDR);
      copied = true;
    } catch {
      copied = copyTextFallback(CONTACT_ADDR);
    }
  } else {
    copied = copyTextFallback(CONTACT_ADDR);
  }
  if (copied) {
    const prevTimer = Number(btn.dataset.copyTimer || 0);
    if (prevTimer) clearTimeout(prevTimer);
    btn.textContent = `Copied ${CONTACT_ADDR} ✓`;
    const timer = window.setTimeout(() => {
      btn.textContent = defaultLabel;
    }, 1800);
    btn.dataset.copyTimer = String(timer);
  }
}

export function bindMailLinks(root = document) {
  root.querySelectorAll('a[data-mail-smart]').forEach((link) => {
    const hydrated = buildMailtoUrl(link.getAttribute('href'));
    link.setAttribute('href', hydrated);
  });

  if (navigator.webdriver) {
    window.__contactDebug = { buildMailtoUrl, buildGmailComposeUrl };
  }
  root.addEventListener('click', (e) => {
    const copyBtn = e.target instanceof Element ? e.target.closest('[data-copy-email]') : null;
    if (copyBtn && !e.defaultPrevented) {
      e.preventDefault();
      copyEmailAddress(copyBtn);
      return;
    }

    const link = e.target instanceof Element ? e.target.closest('a[data-mail-smart]') : null;
    if (!link || e.defaultPrevented) return;
    if (navigator.webdriver) return;
    e.preventDefault();
    const href = link.getAttribute('href') || 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev';
    openEmailOrGmail(href);
  });
}
