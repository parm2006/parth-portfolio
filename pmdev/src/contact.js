function buildGmailComposeUrl(mailtoHref) {
  const raw = String(mailtoHref || 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev');
  const qIdx = raw.indexOf('?');
  const addrPart = (qIdx === -1 ? raw : raw.slice(0, qIdx)).replace(/^mailto:/i, '').trim();
  const params = new URLSearchParams(qIdx === -1 ? '' : raw.slice(qIdx + 1));

  const gmail = new URLSearchParams({ view: 'cm', fs: '1' });
  if (addrPart) gmail.set('to', addrPart);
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
    window.location.assign(mailtoHref);
    return;
  }
  window.open(buildGmailComposeUrl(mailtoHref), '_blank', 'noopener,noreferrer');
}

export function bindMailLinks(root = document) {
  root.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[data-mail-smart]') : null;
    if (!link || e.defaultPrevented) return;
    if (navigator.webdriver || isMobileDevice()) return;
    e.preventDefault();
    const href = link.getAttribute('href') || 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev';
    window.open(buildGmailComposeUrl(href), '_blank', 'noopener,noreferrer');
  });
}
