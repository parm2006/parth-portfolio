const activeOverlays = new Map();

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
