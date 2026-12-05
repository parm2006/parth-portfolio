import { readProjectsFromDOM, scrollToTarget } from './nav.js';

export function initCommandPalette() {
  const backdrop = document.getElementById('palette-backdrop');
  const input = document.getElementById('palette-input');
  const list = document.getElementById('palette-list');
  const openBtn = document.getElementById('open-palette');
  if (!backdrop || !input || !list) return;

  const sections = [
    { label: 'Top / Hero', target: 'top', meta: 'section' },
    { label: 'SER Site Search', target: 'terminal', meta: 'section' },
    { label: 'Featured Builds', target: 'featured', meta: 'section' },
    { label: 'Working On', target: 'now', meta: 'section' },
    { label: 'Projects', target: 'projects', meta: 'section' },
    { label: 'Experience', target: 'timeline', meta: 'section' },
    { label: 'Contact & Links', target: 'contact', meta: 'section' },
  ];

  let activeItems = [];
  let selectedIdx = 0;

  function getAllItems() {
    const projects = readProjectsFromDOM().map((p) => ({
      label: p.name,
      target: p.featuredId || p.domId,
      meta: p.featuredId ? `featured · ${p.category}` : p.category,
    }));
    return [...sections, ...projects];
  }

  function render(query) {
    const q = query.trim().toLowerCase();
    const all = getAllItems();
    activeItems = q
      ? all.filter((item) => item.label.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q))
      : all;
    selectedIdx = 0;

    list.innerHTML = '';
    if (!activeItems.length) {
      const empty = document.createElement('li');
      empty.className = 'palette-item';
      empty.textContent = 'No matching section or project.';
      list.append(empty);
      return;
    }

    activeItems.forEach((item, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `palette-item${idx === 0 ? ' is-selected' : ''}`;
      btn.innerHTML = `<span>${escapeHtml(item.label)}</span><span class="palette-item-meta">${escapeHtml(item.meta)}</span>`;
      btn.addEventListener('click', () => {
        close();
        scrollToTarget(item.target);
      });
      li.append(btn);
      list.append(li);
    });
  }

  function updateSelection() {
    const items = [...list.querySelectorAll('.palette-item')];
    items.forEach((el, i) => el.classList.toggle('is-selected', i === selectedIdx));
    items[selectedIdx]?.scrollIntoView({ block: 'nearest' });
  }

  function open() {
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    window.__lenis?.stop();
    input.value = '';
    render('');
    requestAnimationFrame(() => input.focus());
  }

  function close() {
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    window.__lenis?.start();
  }

  openBtn?.addEventListener('click', open);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  // Prevent wheel scroll from leaking through backdrop to document
  backdrop.addEventListener(
    'wheel',
    (e) => {
      if (!e.target.closest('.palette-list')) {
        e.preventDefault();
      }
    },
    { passive: false },
  );

  input.addEventListener('input', () => render(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (activeItems.length) {
        selectedIdx = (selectedIdx + 1) % activeItems.length;
        updateSelection();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (activeItems.length) {
        selectedIdx = (selectedIdx - 1 + activeItems.length) % activeItems.length;
        updateSelection();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = activeItems[selectedIdx];
      if (item) {
        close();
        scrollToTarget(item.target);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop.classList.contains('is-open')) close();
      else open();
    } else if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
      close();
    }
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
