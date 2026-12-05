export function readProjectsFromDOM() {
  const tpl = document.getElementById('featured-project-data');
  const featuredEls = tpl ? [...tpl.content.querySelectorAll('[data-project]')] : [];
  const liveEls = [...document.querySelectorAll('[data-project]')];
  return [...featuredEls, ...liveEls].map((el) => {
    const featuredId = el.dataset.featured || '';
    const domId = featuredId || el.id || `project-${el.dataset.project}`;
    return {
      id: el.dataset.project,
      domId,
      name: el.dataset.name || el.querySelector('h3')?.textContent?.trim() || el.dataset.project,
      category: el.dataset.category || 'Other',
      color: el.dataset.color || '#5AC8FA',
      featuredId,
      short: el.dataset.short || '',
      summary: el.querySelector('.project-summary')?.textContent?.trim() || '',
      repoUrl: el.querySelector('a[href*="github.com"]')?.href || '',
      el,
    };
  });
}

export function getNavOffset() {
  const nav = document.querySelector('.site-nav');
  return (nav ? nav.getBoundingClientRect().height : 68) + 14;
}

export function scrollToTarget(hashOrId) {
  const cleanId = hashOrId.replace(/^#/, '');
  const target = document.getElementById(cleanId);
  if (!target) return false;

  const offset = getNavOffset();
  const lenis = window.__lenis;
  const wheelY = typeof window.__getFeaturedScrollTop === 'function' ? window.__getFeaturedScrollTop(cleanId) : null;

  if (wheelY !== null) {
    if (lenis) {
      lenis.scrollTo(wheelY, { duration: 0.9 });
    } else {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: wheelY, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  } else if (lenis) {
    lenis.scrollTo(target, { offset: -offset, duration: 1.0 });
  } else {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  if (history.replaceState) {
    history.replaceState(null, '', `#${cleanId}`);
  } else {
    location.hash = `#${cleanId}`;
  }

  // Briefly pulse highlight if it's a project card
  if (target.hasAttribute('data-project')) {
    target.classList.add('is-highlighted');
    setTimeout(() => {
      if (!document.querySelector('.filter-chip.is-active[data-filter]:not([data-filter="all"])')) {
        target.classList.remove('is-highlighted');
      }
    }, 1800);
  }
  return true;
}

export function initNavigation() {
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    scrollToTarget(href);
  });

  initProjectCategoryHighlight();
}

function initProjectCategoryHighlight() {
  const chips = [...document.querySelectorAll('.filter-chip[data-filter]')];
  const cards = [...document.querySelectorAll('.projects-grid [data-project]')];
  const statusEl = document.getElementById('filter-status');
  if (!chips.length || !cards.length) return;

  function applyFilter(category, shouldScroll) {
    const isClear = !category || category === 'all';
    chips.forEach((chip) => {
      const active = isClear ? chip.dataset.filter === 'all' : chip.dataset.filter === category;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    let matchCount = 0;
    let firstMatch = null;
    cards.forEach((card) => {
      const matches = isClear || card.dataset.category === category;
      card.classList.toggle('is-highlighted', !isClear && matches);
      card.classList.toggle('is-dimmed', !isClear && !matches);
      if (matches) {
        matchCount += 1;
        if (!firstMatch) firstMatch = card;
      }
    });

    if (statusEl) {
      statusEl.textContent = isClear
        ? ''
        : `Highlighting ${matchCount} in ${category}`;
    }

    if (shouldScroll && !isClear && firstMatch) {
      scrollToTarget(firstMatch.id);
    }
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const cat = chip.dataset.filter;
      const alreadyActive = chip.classList.contains('is-active') && cat !== 'all';
      applyFilter(alreadyActive ? 'all' : cat, !alreadyActive);
    });
  });

  applyFilter('all', false);
}
