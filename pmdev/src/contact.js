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

export function armGmailFallback(mailtoHref) {
  if (navigator.webdriver) return;
  const gmailUrl = buildGmailComposeUrl(mailtoHref);
  let handled = false;
  const markHandled = () => {
    handled = true;
  };
  window.addEventListener('blur', markHandled, { once: true });
  document.addEventListener('visibilitychange', markHandled, { once: true });

  window.setTimeout(() => {
    window.removeEventListener('blur', markHandled);
    document.removeEventListener('visibilitychange', markHandled);
    if (!handled && !document.hidden) {
      window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    }
  }, 550);
}

export function openEmailOrGmail(mailtoHref = 'mailto:?subject=Reaching%20out%20from%20parthmohnot.dev') {
  armGmailFallback(mailtoHref);
  window.location.assign(mailtoHref);
}

export function bindMailLinks(root = document) {
  root.addEventListener('click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[data-mail-smart]') : null;
    if (!link) return;
    const href = link.getAttribute('href') || '';
    window.setTimeout(() => {
      if (e.defaultPrevented) return;
      armGmailFallback(href);
    }, 0);
  });
}
