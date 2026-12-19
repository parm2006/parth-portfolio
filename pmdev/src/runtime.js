const activeOverlays = new Map();
const inertedEls = new Set();

export function setBackgroundInert(active, modalEl = null) {
  if (!active) {
    for (const el of inertedEls) {
      el.inert = false;
    }
    inertedEls.clear();
    return;
  }
  setBackgroundInert(false);
  if (!modalEl || !document.body.contains(modalEl)) return;

  let cur = modalEl;
  while (cur && cur !== document.body) {
    const parent = cur.parentElement;
    if (!parent) break;
    for (const sib of parent.children) {
      if (sib === cur) continue;
      if (sib.tagName === 'SCRIPT' || sib.id === 'copy-live-region') continue;
      if (!sib.inert) {
        sib.inert = true;
        inertedEls.add(sib);
      }
    }
    cur = parent;
  }
}

/**
 * Module-scoped shared runtime state (keeps `window` clean for normal visitors).
 */
export const runtime = {
  sfx: null,
  lenis: null,
  openPalette: null,
  serRun: null,
  preloaderDone: false,
  getFeaturedScrollTop: null,
  completeHeadings: null,
  disableWheelSnap: false,
  hero3dDebug: null,
  registerOverlay(id, closeFn) {
    activeOverlays.set(id, closeFn);
  },
  openOverlay(id) {
    for (const [otherId, closeFn] of activeOverlays.entries()) {
      if (otherId !== id) {
        try {
          closeFn({ immediate: true });
        } catch {
          // Ignore close cleanup failure
        }
      }
    }
  },
};

/**
 * Expose read/test hooks on `window` ONLY inside automated browser tests (`navigator.webdriver`).
 */
export function exposeForWebdriver(key, value) {
  if (typeof navigator !== 'undefined' && navigator.webdriver) {
    window[key] = value;
  }
}
