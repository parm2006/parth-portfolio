let landmarkerPromise = null;

async function createLandmarker() {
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

export function warmPilot() {
  if (!landmarkerPromise) {
    landmarkerPromise = createLandmarker().catch((err) => {
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

export function getLandmarker() {
  return warmPilot();
}
