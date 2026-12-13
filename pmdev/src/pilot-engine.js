let warmPromise = null;
let landmarkerPromise = null;
let telemetryGuardInstalled = false;

const MP_TELEMETRY_RE = /^https:\/\/odml\.pa\.googleapis\.com\//i;

function installMediaPipeTelemetryGuard() {
  if (telemetryGuardInstalled || typeof window === 'undefined') return;
  telemetryGuardInstalled = true;

  if (typeof window.fetch === 'function') {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (MP_TELEMETRY_RE.test(url)) {
        return Promise.resolve(new Response('', { status: 204, statusText: 'No Content' }));
      }
      return nativeFetch(input, init);
    };
  }

  if (typeof window.XMLHttpRequest === 'function') {
    const origOpen = window.XMLHttpRequest.prototype.open;
    const origSend = window.XMLHttpRequest.prototype.send;
    window.XMLHttpRequest.prototype.open = function patchedOpen(method, url, ...rest) {
      this.__pmBlockedTelemetry = typeof url === 'string' && MP_TELEMETRY_RE.test(url);
      if (this.__pmBlockedTelemetry) return undefined;
      return origOpen.call(this, method, url, ...rest);
    };
    window.XMLHttpRequest.prototype.send = function patchedSend(...args) {
      if (this.__pmBlockedTelemetry) {
        queueMicrotask(() => {
          try {
            Object.defineProperty(this, 'readyState', { configurable: true, value: 4 });
            Object.defineProperty(this, 'status', { configurable: true, value: 204 });
            this.dispatchEvent(new Event('load'));
            this.dispatchEvent(new Event('loadend'));
          } catch {
            // Ignore synthetic XHR event errors
          }
        });
        return undefined;
      }
      return origSend.apply(this, args);
    };
  }
}

export function warmPilot() {
  installMediaPipeTelemetryGuard();
  if (!warmPromise) {
    warmPromise = Promise.allSettled([
      import('@mediapipe/tasks-vision'),
      fetch('/mediapipe/face_landmarker.task', { cache: 'force-cache' }),
      fetch('/mediapipe/wasm/vision_wasm_internal.js', { cache: 'force-cache' }),
      fetch('/mediapipe/wasm/vision_wasm_internal.wasm', { cache: 'force-cache' }),
    ]);
  }
  return warmPromise;
}

async function createLandmarker() {
  await warmPilot();
  const vision = await import('@mediapipe/tasks-vision');
  const fileset = await vision.FilesetResolver.forVisionTasks('/mediapipe/wasm');
  const baseConfig = {
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  };

  try {
    return await vision.FaceLandmarker.createFromOptions(fileset, {
      ...baseConfig,
      baseOptions: {
        modelAssetPath: '/mediapipe/face_landmarker.task',
        delegate: 'GPU',
      },
    });
  } catch {
    return await vision.FaceLandmarker.createFromOptions(fileset, {
      ...baseConfig,
      baseOptions: {
        modelAssetPath: '/mediapipe/face_landmarker.task',
        delegate: 'CPU',
      },
    });
  }
}

export function getLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = createLandmarker().catch((err) => {
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}
