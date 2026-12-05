let warmPromise = null;
let landmarkerPromise = null;

export function warmPilot() {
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
