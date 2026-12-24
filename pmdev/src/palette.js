import { readProjectsFromDOM, scrollToTarget } from './nav.js';
import { runtime, setBackgroundInert } from './runtime.js';
import { trapFocusKeydown } from './focus-trap.js';

const SVG_SECTION = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="M5 6h6M5 9.5h4"/></svg>';
const SVG_LINK = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6.5 9.5l3-3M7 4.5l1.5-1.5a2.5 2.5 0 013.5 3.5L10.5 8M9 11.5l-1.5 1.5a2.5 2.5 0 01-3.5-3.5L5.5 8"/></svg>';
const SVG_ACTION = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 2L4 9h4l-1 5 5-7H8l1-5z" stroke-linejoin="round"/></svg>';

function fuzzyMatch(query, text) {
  if (!query) return { score: 0, indices: [] };
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  const subIdx = t.indexOf(q);
  if (subIdx !== -1) {
    return {
      score: q.length * 12 + (subIdx === 0 || /[\s\-_/]/.test(t[subIdx - 1]) ? 12 : 0),
      indices: Array.from({ length: q.length }, (_, k) => subIdx + k),
    };
  }
  let qi = 0;
  let score = 0;
  let streak = 0;
  const indices = [];

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      indices.push(ti);
      streak += 1;
      score += 1 + streak * 2;
      if (ti === 0 || /[\s\-_/]/.test(t[ti - 1])) score += 4;
      qi += 1;
    } else {
      streak = 0;
    }
  }
  return qi === q.length ? { score, indices } : null;
}

function renderHighlighted(label, indices) {
  const frag = document.createDocumentFragment();
  const hitSet = new Set(indices);
  let i = 0;
  while (i < label.length) {
    if (hitSet.has(i)) {
      let j = i;
      while (j < label.length && hitSet.has(j)) j += 1;
      const mark = document.createElement('mark');
      mark.className = 'palette-hl';
      mark.textContent = label.slice(i, j);
      frag.append(mark);
      i = j;
    } else {
      let j = i;
      while (j < label.length && !hitSet.has(j)) j += 1;
      frag.append(document.createTextNode(label.slice(i, j)));
      i = j;
    }
  }
  return frag;
}

export function initCommandPalette() {
  const backdrop = document.getElementById('palette-backdrop');
  const input = document.getElementById('palette-input');
  const list = document.getElementById('palette-list');
  const preview = document.getElementById('palette-preview');
  const openBtn = document.getElementById('open-palette');
  if (!backdrop || !input || !list || !preview) return;

  // Platform shortcut hint
  const plat = navigator.userAgentData?.platform || navigator.platform || '';
  const isMac = /mac/i.test(plat);
  const navKbd = document.getElementById('palette-nav-kbd');
  const dlgKbd = document.getElementById('palette-dialog-kbd');
  const openKbd = document.getElementById('palette-open-kbd');
  if (navKbd) navKbd.textContent = isMac ? '⌘K' : 'Ctrl K';
  if (dlgKbd) dlgKbd.textContent = isMac ? '⌘K' : 'Ctrl K';
  if (openKbd) openKbd.textContent = isMac ? '⌘↵' : 'Ctrl+↵';

  const sections = [
    { group: 'Sections', kind: 'section', label: 'Top / Hero Solar System', target: 'top', meta: 'section', desc: 'Interactive 3D solar system with ArchLab Research, Conduit, NNRust, and more.' },
    { group: 'Sections', kind: 'section', label: 'UCSB ArchLab Research', target: 'research', meta: 'section', desc: 'Undergraduate research in UCSB ArchLab on memory-efficient machine learning systems.' },
    { group: 'Sections', kind: 'section', label: 'Featured Builds', target: 'featured', meta: 'section', desc: 'Five interactive ML & systems explainers led by Conduit, Neural Networks in Rust, Pilot, WinDirStat AI, and Simple English RAG.' },
    { group: 'Sections', kind: 'section', label: 'Projects', target: 'projects', meta: 'section', desc: 'Other open-source projects beyond the featured builds.' },
    { group: 'Sections', kind: 'section', label: 'Timeline', target: 'timeline', meta: 'section', desc: 'UCSB ArchLab, The Coder School, and UC Santa Barbara.' },
  ];

  const externalLinks = [
    { group: 'Links', kind: 'link', label: 'Resume', url: '/resume', meta: 'resume', desc: 'Direct engineering & research overview with downloadable PDF.' },
    { group: 'Links', kind: 'link', label: 'Download PDF ↓', url: '/Parth_Mohnot_Resume.pdf', meta: 'pdf', desc: 'Open or download resume PDF.' },
    { group: 'Links', kind: 'link', label: 'Open GitHub profile ↗', url: 'https://github.com/parm2006', meta: 'github.com', desc: 'Browse all public repositories and releases by Parth Mohnot.' },
    { group: 'Links', kind: 'link', label: 'Open LinkedIn ↗', url: 'https://www.linkedin.com/in/parthmohnot/', meta: 'linkedin.com', desc: 'View Parth Mohnot\'s LinkedIn profile and background.' },
    { group: 'Links', kind: 'link', label: 'Portfolio Repository ↗', url: 'https://github.com/parm2006/parth-portfolio', meta: 'github.com', desc: 'Source repository and project index for parthmohnot.dev.' },
  ];

  let activeItems = [];
  let selectedIdx = 0;
  let lastPointerX = null;
  let lastPointerY = null;

  function buildItems(query) {
    const domProjects = readProjectsFromDOM().map((p) => {
      const liveAnchor = [...p.el.querySelectorAll('a[href^="http"]')].find((a) => !(a.getAttribute('href') || '').includes('github.com'));
      return {
        group: p.featuredId ? 'Featured Builds' : 'Projects',
        kind: 'project',
        label: p.name,
        target: p.featuredId || p.domId,
        cardTarget: p.domId,
        color: p.color,
        category: p.category,
        meta: p.featuredId ? `featured · ${p.category}` : p.category,
        short: p.short,
        summary: p.summary,
        githubUrl: p.repoUrl,
        liveUrl: liveAnchor?.getAttribute('href') || '',
      };
    });

    const featuredItems = domProjects.filter((p) => p.group === 'Featured Builds');
    const otherItems = domProjects.filter((p) => p.group === 'Projects');

    const actions = [
      {
        group: 'Actions',
        kind: 'action-pilot',
        label: 'Go to Pilot demo',
        meta: 'focus start',
        desc: 'Scrolls directly to the Pilot browser demo and focuses Start Camera Demo without turning on your camera.',
      },
    ];

    const basePool = [...featuredItems, ...otherItems, ...sections, ...externalLinks, ...actions];
    const q = query.trim();

    let matched;
    if (!q) {
      matched = [
        ...sections.map((it) => ({ ...it, matchIndices: [], score: 0 })),
        ...featuredItems.map((it) => ({ ...it, matchIndices: [], score: 0 })),
        ...otherItems.map((it) => ({ ...it, matchIndices: [], score: 0 })),
        ...externalLinks.map((it) => ({ ...it, matchIndices: [], score: 0 })),
        ...actions.map((it) => ({ ...it, matchIndices: [], score: 0 })),
      ];
    } else {
      matched = basePool
        .map((it) => {
          const m = fuzzyMatch(q, it.label);
          if (!m) {
            const catMatch = fuzzyMatch(q, it.meta || '');
            return catMatch ? { ...it, matchIndices: [], score: catMatch.score * 0.4 } : null;
          }
          return { ...it, matchIndices: m.indices, score: m.score + (it.kind === 'project' ? 5 : 0) };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);
    }

    return matched;
  }

  function executeItem(item) {
    if (!item) return;
    close({ restoreFocus: false });
    if (item.kind === 'link' && item.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else if (item.kind === 'action-pilot') {
      scrollToTarget('scene-pilot');
      setTimeout(() => {
        document.querySelector('[data-pilot-toggle]')?.focus();
      }, 450);
    } else if (item.target) {
      scrollToTarget(item.target);
    }
  }

  function renderPreview(item) {
    preview.innerHTML = '';
    if (!item) {
      const p = document.createElement('p');
      p.textContent = 'Type to search projects, sections, or run a SER query.';
      preview.append(p);
      return;
    }

    const badge = document.createElement('span');
    badge.className = 'palette-preview-badge';
    if (item.color) {
      const dot = document.createElement('span');
      dot.className = 'palette-item-dot';
      dot.style.background = item.color;
      badge.append(dot);
    }
    badge.append(document.createTextNode(item.category || item.group));

    const title = document.createElement('h4');
    title.textContent = item.label.replace(/\s*↗$/, '');

    const body = document.createElement('p');
    if (item.kind === 'project') {
      body.textContent = item.short || item.summary || '';
    } else {
      body.textContent = item.desc || '';
    }

    const actionsRow = document.createElement('div');
    actionsRow.className = 'palette-preview-actions';

    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'w-btn is-active';
    jumpBtn.textContent = item.kind === 'link' ? 'Open ↗' : 'Jump';
    jumpBtn.addEventListener('click', () => executeItem(item));
    actionsRow.append(jumpBtn);

    if (item.githubUrl) {
      const gh = document.createElement('a');
      gh.className = 'w-btn';
      gh.href = item.githubUrl;
      gh.target = '_blank';
      gh.rel = 'noopener noreferrer';
      gh.textContent = 'GitHub ↗';
      actionsRow.append(gh);
    }

    if (item.liveUrl) {
      const live = document.createElement('a');
      live.className = 'w-btn';
      live.href = item.liveUrl;
      live.target = '_blank';
      live.rel = 'noopener noreferrer';
      live.textContent = 'Live site ↗';
      actionsRow.append(live);
    }

    preview.append(badge, title, body, actionsRow);
  }

  function render(query) {
    activeItems = buildItems(query);
    selectedIdx = 0;
    list.innerHTML = '';

    if (!activeItems.length) {
      const empty = document.createElement('li');
      empty.className = 'palette-group-header';
      empty.textContent = 'No matches.';
      list.append(empty);
      input.removeAttribute('aria-activedescendant');
      renderPreview(null);
      return;
    }

    const showHeaders = !query.trim();
    let lastGroup = '';

    activeItems.forEach((item, idx) => {
      if (showHeaders && item.group !== lastGroup) {
        lastGroup = item.group;
        const hdr = document.createElement('li');
        hdr.className = 'palette-group-header';
        hdr.setAttribute('role', 'presentation');
        hdr.textContent = lastGroup;
        list.append(hdr);
      } else if (!showHeaders && item.kind === 'action-ser') {
        const hdr = document.createElement('li');
        hdr.className = 'palette-group-header';
        hdr.setAttribute('role', 'presentation');
        hdr.textContent = 'Actions';
        list.append(hdr);
      }

      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `palette-opt-${idx}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      btn.className = `palette-item${idx === 0 ? ' is-selected' : ''}`;
      btn.dataset.idx = String(idx);

      const left = document.createElement('span');
      left.className = 'palette-item-left';

      if (item.color) {
        const dot = document.createElement('span');
        dot.className = 'palette-item-dot';
        dot.style.background = item.color;
        left.append(dot);
      } else {
        const icon = document.createElement('span');
        icon.className = 'palette-item-icon';
        icon.innerHTML = item.kind === 'link' ? SVG_LINK : item.kind.startsWith('action') ? SVG_ACTION : SVG_SECTION;
        left.append(icon);
      }

      const labelSpan = document.createElement('span');
      labelSpan.className = 'palette-item-label';
      labelSpan.append(renderHighlighted(item.label, item.matchIndices || []));
      left.append(labelSpan);

      const meta = document.createElement('span');
      meta.className = 'palette-item-meta';
      meta.textContent = item.meta || '';

      btn.append(left, meta);
      btn.addEventListener('mousemove', (e) => {
        if (lastPointerX === e.clientX && lastPointerY === e.clientY) return;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        if (selectedIdx !== idx) {
          selectedIdx = idx;
          updateSelection(false);
        }
      });
      btn.addEventListener('click', () => executeItem(item));

      li.append(btn);
      list.append(li);
    });

    input.setAttribute('aria-activedescendant', activeItems.length ? 'palette-opt-0' : '');
    renderPreview(activeItems[0]);
  }

  function updateSelection(scrollInto = true) {
    const btns = [...list.querySelectorAll('.palette-item[data-idx]')];
    btns.forEach((b) => {
      const sel = Number(b.dataset.idx) === selectedIdx;
      b.classList.toggle('is-selected', sel);
      b.setAttribute('aria-selected', sel ? 'true' : 'false');
    });
    const current = btns.find((b) => Number(b.dataset.idx) === selectedIdx);
    if (current?.id) input.setAttribute('aria-activedescendant', current.id);
    else input.removeAttribute('aria-activedescendant');
    if (scrollInto) current?.scrollIntoView({ block: 'nearest' });
    renderPreview(activeItems[selectedIdx]);
  }

  const dialog = backdrop.querySelector('.palette-dialog');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sMode = 'idle'; // 'idle' | 'undecided' | 'swipe' | 'vertical'
  let sStartX = 0;
  let sStartY = 0;
  let sDx = 0;
  let clearSwipeTimer = 0;
  let lastFocused = null;

  const resetSwipeStyle = () => {
    clearTimeout(clearSwipeTimer);
    if (!dialog) return;
    dialog.style.transform = '';
    dialog.style.transition = '';
  };

  function open() {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : openBtn;
    runtime.openOverlay?.('palette');
    resetSwipeStyle();
    sMode = 'idle';
    sDx = 0;
    lastPointerX = null;
    lastPointerY = null;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true, backdrop);
    runtime.lenis?.stop();
    runtime.sfx?.playTransition();
    input.value = '';
    render('');
    requestAnimationFrame(() => input.focus());
  }

  function close({ immediate = false, restoreFocus = false } = {}) {
    if (!backdrop.classList.contains('is-open')) return;
    sMode = 'idle';
    sDx = 0;
    resetSwipeStyle();
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    setBackgroundInert(false);
    runtime.lenis?.start();
    if (!immediate) runtime.sfx?.playTransition();
    if (restoreFocus && lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  }

  runtime.registerOverlay?.('palette', close);

  if (dialog) {
    dialog.addEventListener(
      'touchstart',
      (e) => {
        if (!backdrop.classList.contains('is-open') || e.touches.length !== 1) return;
        clearTimeout(clearSwipeTimer);
        sStartX = e.touches[0].clientX;
        sStartY = e.touches[0].clientY;
        sMode = 'undecided';
        sDx = 0;
      },
      { passive: true },
    );

    dialog.addEventListener(
      'touchmove',
      (e) => {
        if (!backdrop.classList.contains('is-open') || e.touches.length !== 1 || sMode === 'idle' || sMode === 'vertical') return;
        const t = e.touches[0];
        const dx = t.clientX - sStartX;
        const dy = t.clientY - sStartY;

        if (sMode === 'undecided' && Math.hypot(dx, dy) > 10) {
          if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.35) {
            sMode = 'swipe';
          } else {
            sMode = 'vertical';
            return;
          }
        }

        if (sMode === 'swipe') {
          e.preventDefault();
          sDx = Math.max(0, dx);
          dialog.style.transition = 'none';
          dialog.style.transform = `translate3d(${sDx}px, 0, 0)`;
        }
      },
      { passive: false },
    );

    const endSwipe = () => {
      if (sMode !== 'swipe') {
        sMode = 'idle';
        sDx = 0;
        return;
      }
      const threshold = Math.min(76, (dialog.offsetWidth || 360) * 0.22);
      const dx = sDx;
      sMode = 'idle';
      sDx = 0;

      if (dx >= threshold) {
        if (prefersReduced) {
          close();
        } else {
          dialog.style.transition = 'transform 0.2s cubic-bezier(0.32, 0, 0.2, 1)';
          dialog.style.transform = 'translate3d(100%, 0, 0)';
          clearSwipeTimer = window.setTimeout(close, 200);
        }
      } else {
        dialog.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
        dialog.style.transform = 'translate3d(0, 0, 0)';
        clearSwipeTimer = window.setTimeout(resetSwipeStyle, 230);
      }
    };

    dialog.addEventListener('touchend', endSwipe, { passive: true });
    dialog.addEventListener('touchcancel', endSwipe, { passive: true });
  }

  openBtn?.addEventListener('click', open);
  runtime.openPalette = open;
  document.getElementById('fab-search')?.addEventListener('click', open);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close({ restoreFocus: true });
  });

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
      close({ restoreFocus: true });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (activeItems.length) {
        selectedIdx = (selectedIdx + 1) % activeItems.length;
        updateSelection(true);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (activeItems.length) {
        selectedIdx = (selectedIdx - 1 + activeItems.length) % activeItems.length;
        updateSelection(true);
      }
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      const item = activeItems[selectedIdx];
      if (item?.githubUrl) {
        close();
        window.open(item.githubUrl, '_blank', 'noopener,noreferrer');
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(activeItems[selectedIdx]);
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop.classList.contains('is-open')) close({ restoreFocus: true });
      else open();
    } else if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
      e.preventDefault();
      close({ restoreFocus: true });
    } else if (e.key === 'Tab' && backdrop.classList.contains('is-open')) {
      trapFocusKeydown(e, dialog);
    }
  });
}
