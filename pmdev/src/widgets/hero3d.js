import { readProjectsFromDOM, scrollToTarget } from '../nav.js';
import { runtime, exposeForWebdriver } from '../runtime.js';

const ATMO_THEMES = {
  'archlab-research': {
    tint: '#140F09',
    glow: 'rgba(255, 184, 62, 0.88)',
    cloud1: 'rgba(255, 234, 164, 0.88)',
    cloud2: 'rgba(255, 126, 36, 0.78)',
  },
  pilot: {
    tint: '#171922',
    glow: 'rgba(196, 204, 224, 0.86)',
    cloud1: 'rgba(232, 236, 246, 0.92)',
    cloud2: 'rgba(134, 142, 164, 0.80)',
  },
  simpleenglishrag: {
    tint: '#2A1D06',
    glow: 'rgba(244, 204, 102, 0.88)',
    cloud1: 'rgba(255, 242, 192, 0.92)',
    cloud2: 'rgba(218, 166, 62, 0.82)',
  },
  conduit: {
    tint: '#0A1D42',
    glow: 'rgba(84, 174, 255, 0.88)',
    cloud1: 'rgba(224, 244, 255, 0.92)',
    cloud2: 'rgba(56, 152, 236, 0.82)',
  },
  neuralnetworksrust: {
    tint: '#2E100B',
    glow: 'rgba(236, 98, 66, 0.88)',
    cloud1: 'rgba(255, 208, 186, 0.90)',
    cloud2: 'rgba(198, 72, 42, 0.82)',
  },
  oratorai: {
    tint: '#141219',
    glow: 'rgba(232, 172, 110, 0.86)',
    cloud1: 'rgba(248, 228, 198, 0.92)',
    cloud2: 'rgba(194, 122, 74, 0.82)',
  },
  'windirstat-companion': {
    tint: '#281D0A',
    glow: 'rgba(235, 206, 132, 0.86)',
    cloud1: 'rgba(252, 240, 202, 0.92)',
    cloud2: 'rgba(208, 174, 96, 0.80)',
  },
  'terraria-pixel-converter': {
    tint: '#141219',
    glow: 'rgba(124, 224, 230, 0.88)',
    cloud1: 'rgba(216, 250, 252, 0.92)',
    cloud2: 'rgba(92, 196, 212, 0.82)',
  },
  freezlit: {
    tint: '#141219',
    glow: 'rgba(66, 122, 245, 0.88)',
    cloud1: 'rgba(186, 214, 255, 0.92)',
    cloud2: 'rgba(42, 88, 212, 0.84)',
  },
  'scholarly-search-engine': {
    tint: '#141219',
    glow: 'rgba(210, 194, 176, 0.84)',
    cloud1: 'rgba(240, 232, 222, 0.90)',
    cloud2: 'rgba(166, 148, 130, 0.78)',
  },
};

const SONAR_TAGS = {
  pilot: 'Pilot',
  simpleenglishrag: 'Simple English RAG',
  conduit: 'Conduit',
  neuralnetworksrust: 'Neural Networks in Rust',
  oratorai: 'OratorAI',
  'windirstat-companion': 'WinDirStat AI',
  'terraria-pixel-converter': 'Terraria Pixel Art',
  freezlit: 'Freezlit',
  'scholarly-search-engine': 'Scholarly Search',
};

const PLANET_SPEC = [
  { id: 'pilot', planet: 'Mercury', radius: 0.135, orbit: 1.05, kind: 'mercury', color: '#A8A6AE', speed: 0.0048 },
  { id: 'simpleenglishrag', planet: 'Venus', radius: 0.17, orbit: 1.44, kind: 'venus', color: '#EED68A', speed: 0.0038 },
  { id: 'conduit', planet: 'Earth', radius: 0.185, orbit: 1.86, kind: 'earth', color: '#4A90E2', speed: 0.0031 },
  { id: 'neuralnetworksrust', planet: 'Mars', radius: 0.155, orbit: 2.22, kind: 'mars', color: '#E26346', speed: 0.0026 },
  { id: 'oratorai', planet: 'Jupiter', radius: 0.29, orbit: 2.98, kind: 'jupiter', color: '#D8A373', speed: 0.0019 },
  { id: 'windirstat-companion', planet: 'Saturn', radius: 0.25, orbit: 3.60, kind: 'saturn', color: '#E7C77A', speed: 0.0015, ring: 'prominent' },
  { id: 'terraria-pixel-converter', planet: 'Uranus', radius: 0.18, orbit: 4.18, kind: 'uranus', color: '#7CE0E6', speed: 0.0011, ring: 'thin' },
  { id: 'freezlit', planet: 'Neptune', radius: 0.17, orbit: 4.68, kind: 'neptune', color: '#3B6EE8', speed: 0.00085 },
  { id: 'scholarly-search-engine', planet: 'Pluto', radius: 0.07, orbit: 5.14, kind: 'pluto', color: '#D2C2B0', speed: 0.00065 },
];

function makePlanetTexture(THREE, kind) {
  const c = document.createElement('canvas');
  const isSun = kind === 'sun';
  const w = isSun ? 256 : 128;
  const h = isSun ? 128 : 64;
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  switch (kind) {
    case 'sun': {
      // Polar-to-equatorial photosphere gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#D9540E');
      bg.addColorStop(0.22, '#F48B1F');
      bg.addColorStop(0.5, '#FFBC38');
      bg.addColorStop(0.78, '#F48B1F');
      bg.addColorStop(1, '#D9540E');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const drawWrappedEllipse = (cx, cy, rx, ry, rot, color) => {
        ctx.fillStyle = color;
        for (const ox of [-w, 0, w]) {
          ctx.beginPath();
          ctx.ellipse(cx + ox, cy, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // Convective plasma cells
      for (let i = 0; i < 55; i++) {
        const cx = rand() * w;
        const cy = 8 + rand() * (h - 16);
        const rx = 8 + rand() * 14;
        const ry = 4 + rand() * 8;
        const rot = rand() * Math.PI;
        const col = i % 2 === 0 ? 'rgba(206, 62, 12, 0.34)' : 'rgba(232, 92, 18, 0.38)';
        drawWrappedEllipse(cx, cy, rx, ry, rot, col);
      }

      // Bright photosphere granules
      for (let i = 0; i < 65; i++) {
        const cx = rand() * w;
        const cy = 6 + rand() * (h - 12);
        const rx = 3.5 + rand() * 7;
        const ry = 2.5 + rand() * 5;
        const rot = rand() * Math.PI;
        const col = i % 3 === 0 ? 'rgba(255, 246, 186, 0.58)' : 'rgba(255, 226, 108, 0.55)';
        drawWrappedEllipse(cx, cy, rx, ry, rot, col);
      }

      // Flowing magnetic plasma filaments across the sphere
      for (let i = 0; i < 6; i++) {
        const y0 = 18 + ((i * 17) % (h - 36));
        const amp = (i % 2 === 0 ? 1 : -1) * (8 + (i % 3) * 4);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 245, 196, 0.42)' : 'rgba(210, 58, 12, 0.36)';
        ctx.lineWidth = 2.2 + (i % 2) * 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.quadraticCurveTo(w * 0.25, y0 + amp, w * 0.5, y0);
        ctx.quadraticCurveTo(w * 0.75, y0 - amp, w, y0);
        ctx.stroke();
      }

      // Subtle active-region sunspot clusters with bright faculae halos, penumbra & umbra
      [
        [52, 44, 4.2],
        [136, 78, 4.8],
        [204, 48, 3.8],
        [232, 82, 4.0],
      ].forEach(([sx, sy, sr], idx) => {
        drawWrappedEllipse(sx, sy, sr * 2.2, sr * 1.5, 0.2, 'rgba(255, 248, 200, 0.52)');
        drawWrappedEllipse(sx, sy, sr * 1.25, sr * 0.85, -0.15, 'rgba(184, 54, 10, 0.72)');
        drawWrappedEllipse(sx, sy, sr * 0.58, sr * 0.42, 0.1, 'rgba(104, 24, 5, 0.78)');
        drawWrappedEllipse(sx + sr * 1.25, sy + (idx % 2 === 0 ? 2.5 : -2.5), sr * 0.34, sr * 0.26, 0, 'rgba(128, 32, 6, 0.7)');
      });
      break;
    }
    case 'earth': {
      ctx.fillStyle = '#1E5BB8';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#48A95A';
      [
        [24, 24, 16, 10],
        [58, 18, 22, 13],
        [92, 34, 18, 12],
        [40, 44, 12, 8],
      ].forEach(([x, y, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fillRect(0, 0, 128, 5);
      ctx.fillRect(0, 59, 128, 5);
      break;
    }
    case 'mars': {
      ctx.fillStyle = '#C94D30';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#9E331B';
      ctx.beginPath();
      ctx.ellipse(46, 30, 22, 11, -0.2, 0, Math.PI * 2);
      ctx.ellipse(98, 42, 16, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,235,220,0.5)';
      ctx.fillRect(0, 0, 128, 4);
      break;
    }
    case 'jupiter': {
      const bands = ['#D8AE84', '#F0DEC4', '#B9784F', '#E6C9A5', '#C88B5E', '#EDD9BE', '#B6754B'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * 9.5, 128, 10);
      });
      ctx.fillStyle = '#C64830';
      ctx.beginPath();
      ctx.ellipse(82, 40, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'saturn': {
      const bands = ['#DFC484', '#F1DFB4', '#CBB06E', '#EAD49D', '#D8BC7A'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * 13, 128, 14);
      });
      break;
    }
    case 'uranus': {
      ctx.fillStyle = '#89E5EC';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, 22, 128, 8);
      ctx.fillRect(0, 40, 128, 6);
      break;
    }
    case 'neptune': {
      ctx.fillStyle = '#2B57D4';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#1D3FA8';
      ctx.fillRect(0, 16, 128, 10);
      ctx.fillStyle = 'rgba(180,215,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(54, 38, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'venus': {
      ctx.fillStyle = '#E8CC7D';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#F5E4AE';
      ctx.fillRect(0, 14, 128, 14);
      ctx.fillRect(0, 42, 128, 10);
      break;
    }
    case 'mercury': {
      ctx.fillStyle = '#9C9BA3';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#75747C';
      [[22, 20, 6], [64, 34, 8], [96, 18, 5], [44, 48, 7], [110, 44, 5]].forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    default: {
      // Pluto
      ctx.fillStyle = '#C9B8A6';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#E6D8C8';
      ctx.beginPath();
      ctx.ellipse(68, 34, 18, 13, 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export async function mount(el, options = {}) {
  const variant = options.variant || el.dataset.heroVariant || 'toned';
  const isToned = variant !== 'original';
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tooltip = el.querySelector('#hero-node-tooltip, .hero-node-tooltip');
  if (tooltip && window.matchMedia('(hover: none), (pointer: coarse)').matches) {
    tooltip.textContent = 'Drag to orbit · tap any planet to jump.';
  }
  const cursorTip = el.querySelector('#hero-cursor-tooltip, .hero-cursor-tooltip');
  const rawProjects = Array.isArray(options.projects) ? options.projects : readProjectsFromDOM();
  const projects = rawProjects.length ? rawProjects : [];

  const SYNTHETIC_TARGETS = [
    {
      id: 'archlab-research',
      name: 'UCSB ArchLab Research',
      category: 'ML Systems · Mar 2026–Present',
      domId: 'research',
      featuredId: 'research',
    },
  ];
  const allTargets = [...projects, ...SYNTHETIC_TARGETS];

  const fallbackSvgEl = el.querySelector('.hero-stage-fallback');
  if (prefersReduced || (!allTargets.length && !projects.length)) {
    if (fallbackSvgEl) fallbackSvgEl.style.opacity = '1';
    if (tooltip) {
      tooltip.textContent = 'Scroll down or open Search (Ctrl K) to jump to any build.';
    }
    return () => {};
  }

  const THREE = await import('three');
  if (!el.isConnected) return () => {};
  const projectMap = new Map(allTargets.map((p) => [p.id, p]));

  const container = document.createElement('div');
  container.className = 'hero-stage-canvas';
  el.insertBefore(container, el.firstChild);

  const width = el.clientWidth || 520;
  const height = el.clientHeight || 420;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
  } catch {
    container.remove();
    if (fallbackSvgEl) fallbackSvgEl.style.opacity = '1';
    if (tooltip) {
      tooltip.textContent = 'Scroll down or open Search (Ctrl K) to jump to any build.';
    }
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
  let baseCamZ = width >= 960 ? 12.6 : 13.8;
  camera.position.set(0, 3.4, baseCamZ);
  camera.lookAt(0, 0, 0);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  container.append(renderer.domElement);

  const fallbackSvg = el.querySelector('.hero-stage-fallback');
  let contextLost = false;

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    diveState = null;
    renderer.domElement.style.visibility = 'hidden';
    if (fallbackSvg) fallbackSvg.style.opacity = '1';
    if (tooltip) {
      tooltip.textContent = 'WebGL context lost — showing static diagram.';
    }
  };

  const onContextRestored = () => {
    contextLost = false;
    renderer.domElement.style.visibility = '';
    if (fallbackSvg) fallbackSvg.style.opacity = '0';
    if (tooltip) {
      tooltip.textContent = 'Drag to orbit · click any planet to jump.';
    }
    if (!disposed) {
      renderer.render(scene, camera);
      if (isVisible && !document.hidden && !rafId) loop();
    }
  };

  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

  // Background twinkling starfield
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#F5F2EB'),
    new THREE.Color('#9ED8FF'),
    new THREE.Color('#FFE0A3'),
    new THREE.Color('#FFB8A3'),
  ];

  for (let i = 0; i < starCount; i++) {
    const r = 16 + Math.random() * 28;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi);
    const c = palette[i % palette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }

  const starTexCanvas = document.createElement('canvas');
  starTexCanvas.width = 32;
  starTexCanvas.height = 32;
  const stctx = starTexCanvas.getContext('2d');
  const sgrad = stctx.createRadialGradient(16, 16, 1, 16, 16, 16);
  sgrad.addColorStop(0, 'rgba(255,255,255,1)');
  sgrad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  sgrad.addColorStop(1, 'rgba(255,255,255,0)');
  stctx.fillStyle = sgrad;
  stctx.fillRect(0, 0, 32, 32);

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.24,
    map: new THREE.CanvasTexture(starTexCanvas),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    opacity: isToned ? 0.76 : 0.88,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Atmospheric nebula backdrop glow behind orbits (1 sprite, zero heavy shader cost)
  const nebCanvas = document.createElement('canvas');
  nebCanvas.width = 256;
  nebCanvas.height = 256;
  const nctx = nebCanvas.getContext('2d');
  const ngrad = nctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  ngrad.addColorStop(0, 'rgba(255, 198, 92, 0.26)');
  ngrad.addColorStop(0.32, 'rgba(37, 65, 255, 0.22)');
  ngrad.addColorStop(0.66, 'rgba(90, 200, 250, 0.10)');
  ngrad.addColorStop(1, 'rgba(6, 6, 11, 0)');
  nctx.fillStyle = ngrad;
  nctx.fillRect(0, 0, 256, 256);
  const nebTex = new THREE.CanvasTexture(nebCanvas);
  const nebSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nebTex,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: isToned ? 0.40 : 0.55,
    }),
  );
  const getDesktopOffsetX = (w) => (w >= 1200 ? 4.35 : w >= 960 ? 3.85 : 0);
  const getDesktopOffsetY = (w) => (w >= 960 ? 0.35 : 0);
  nebSprite.scale.set(16, 11, 1);
  nebSprite.position.set(getDesktopOffsetX(width), width >= 960 ? 0.15 : -0.2, -5);
  scene.add(nebSprite);

  // Orbitable solar system root
  const solarSystem = new THREE.Group();
  solarSystem.position.x = getDesktopOffsetX(width);
  solarSystem.position.y = getDesktopOffsetY(width);
  solarSystem.rotation.x = 0.26;
  solarSystem.rotation.z = -0.07;
  scene.add(solarSystem);

  const ambient = new THREE.AmbientLight(0xffffff, isToned ? 0.56 : 0.52);
  const sunLight = new THREE.PointLight(0xffd27a, isToned ? 3.05 : 3.6, 45, 1.0);
  const rimLight = new THREE.DirectionalLight(0x5ac8fa, 0.55);
  rimLight.position.set(-5, 4, -5);
  scene.add(ambient, sunLight, rimLight);

  // Central Sun = UCSB ArchLab Research
  const sunProj = {
    id: 'archlab-research',
    name: 'UCSB ArchLab Research',
    category: 'ML Systems · Mar 2026–Present',
    domId: 'research',
    featuredId: 'research',
  };
  const SUN_SCALE = Math.cbrt(0.9);
  const SUN_RADIUS = 0.48 * SUN_SCALE;
  const sunGeo = new THREE.SphereGeometry(SUN_RADIUS, 32, 32);
  const sunTex = makePlanetTexture(THREE, 'sun');
  sunTex.wrapS = THREE.RepeatWrapping;
  const sunMat = new THREE.MeshBasicMaterial({
    map: sunTex,
    color: isToned ? new THREE.Color('#F2D8AE') : 0xffffff,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.userData = {
    isSun: true,
    planetName: 'Sun',
    radius: SUN_RADIUS,
    proj: sunProj,
    tooltipHtml: `<strong style="color:#FFC857">${escapeHtml(sunProj.name)}</strong> · ${escapeHtml(sunProj.category)}`,
    target: sunProj.featuredId || 'research',
  };
  solarSystem.add(sunMesh);

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 200, 88, 0.14)');
  grad.addColorStop(0.26, 'rgba(255, 184, 72, 0.22)');
  grad.addColorStop(0.38, 'rgba(255, 148, 50, 0.54)');
  grad.addColorStop(0.62, 'rgba(255, 86, 36, 0.22)');
  grad.addColorStop(1, 'rgba(255, 70, 28, 0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glowBaseScale = (isToned ? 2.82 : 3.1) * SUN_SCALE;
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: isToned ? 0.72 : 1.0,
    }),
  );
  glowSprite.scale.set(glowBaseScale, glowBaseScale, 1);
  sunMesh.add(glowSprite);

  // 9 Planets (Mercury -> Pluto) with dotted neutral orbital lines and procedural CanvasTextures
  const planetMeshes = [];
  const planetOrbits = [];
  const orbitDashMat = new THREE.LineDashedMaterial({
    color: 0xf5f2eb,
    dashSize: 0.06,
    gapSize: 0.1,
    transparent: true,
    opacity: isToned ? 0.115 : 0.13,
  });

  PLANET_SPEC.forEach((spec, idx) => {
    const proj = projectMap.get(spec.id);
    if (!proj) return;

    const tiltX = ((idx % 3) - 1) * 0.05;
    const tiltZ = (((idx + 1) % 3) - 1) * 0.04;

    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(tiltX, 0, tiltZ);
    solarSystem.add(orbitGroup);

    // Dotted orbital path
    const segments = 96;
    const ringPts = [];
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * spec.orbit, 0, Math.sin(a) * spec.orbit));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
    const orbitLine = new THREE.Line(orbitGeo, orbitDashMat);
    orbitLine.computeLineDistances();
    orbitGroup.add(orbitLine);

    // Planet sphere with procedural texture
    const planetGeo = new THREE.SphereGeometry(spec.radius, 24, 24);
    const planetMat = new THREE.MeshStandardMaterial({
      map: makePlanetTexture(THREE, spec.kind),
      roughness: 0.58,
      metalness: 0.08,
      emissive: new THREE.Color(spec.color),
      emissiveIntensity: 0.12,
    });
    const planet = new THREE.Mesh(planetGeo, planetMat);
    const angle0 = (idx * 2.39996) % (Math.PI * 2);

    planet.position.set(Math.cos(angle0) * spec.orbit, 0, Math.sin(angle0) * spec.orbit);
    planet.userData = {
      proj,
      planetName: spec.planet,
      orbitRadius: spec.orbit,
      radius: spec.radius,
      safeR: spec.ring === 'prominent' ? spec.radius * 2.25 : spec.radius + 0.07,
      angle: angle0,
      speed: spec.speed,
      tooltipHtml: `<strong style="color:${spec.color}">${escapeHtml(proj.name)}</strong> · ${escapeHtml(proj.category)}`,
      target: proj.featuredId || proj.domId,
      baseEmissive: 0.12,
      sonarFlare: 0,
      accentColor: spec.color,
    };
    orbitGroup.add(planet);
    planetMeshes.push(planet);
    planetOrbits.push(planet);

    if (spec.ring === 'prominent') {
      const ringGeo = new THREE.RingGeometry(spec.radius * 1.4, spec.radius * 2.15, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xebd399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.68,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.3;
      planet.add(ring);
    } else if (spec.ring === 'thin') {
      const ringGeo = new THREE.RingGeometry(spec.radius * 1.45, spec.radius * 1.72, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x8be4ea,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 1.9;
      planet.add(ring);
    }
  });

  const pickables = [sunMesh, ...planetMeshes];

  // Asteroid belt between Mars (orbit 2.16) and Jupiter (orbit 2.94) with calm gravity recapture & sphere exclusion
  const beltCount = 280;
  const rockGeo = new THREE.DodecahedronGeometry(0.021, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.08,
    flatShading: true,
  });
  const beltMesh = new THREE.InstancedMesh(rockGeo, rockMat, beltCount);
  beltMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beltMesh.frustumCulled = false;

  const beltPalette = [
    new THREE.Color('#B8ADA0'),
    new THREE.Color('#9C9186'),
    new THREE.Color('#C7B69E'),
    new THREE.Color('#8B827A'),
  ];
  const LAUNCH_CHANCE = 0.05;
  const MAX_LAUNCHED = 14;
  let launchedCount = 0;
  let totalLaunched = 0;
  const asteroids = [];
  const beltDummy = new THREE.Object3D();
  let beltSeed = 4242;
  const beltRand = () => {
    beltSeed = (beltSeed * 16807) % 2147483647;
    return (beltSeed - 1) / 2147483646;
  };

  for (let i = 0; i < beltCount; i++) {
    const r0 = 2.46 + beltRand() * 0.16;
    const angle = (i / beltCount) * Math.PI * 2 + (beltRand() - 0.5) * 0.14;
    const y0 = (beltRand() - 0.5) * 0.13;
    const baseOmega = (0.0082 / Math.pow(r0, 1.5)) * (0.85 + beltRand() * 0.3);
    const baseS = 0.55 + beltRand() * 0.9;
    const sx = baseS * (0.8 + beltRand() * 0.5);
    const sy = baseS * (0.6 + beltRand() * 0.55);
    const sz = baseS * (0.8 + beltRand() * 0.5);
    const rotX = beltRand() * Math.PI * 2;
    const rotY = beltRand() * Math.PI * 2;
    const spinX = (beltRand() - 0.5) * 0.036;
    const spinY = (beltRand() - 0.5) * 0.036;
    asteroids.push({
      r0,
      r: r0,
      angle,
      y0,
      y: y0,
      baseOmega,
      omega: baseOmega,
      vr: 0,
      vy: 0,
      spinBoost: 0,
      sx,
      sy,
      sz,
      rotX,
      rotY,
      spinX,
      spinY,
      wasInHand: false,
      launched: false,
      lx: 0,
      ly: 0,
      lz: 0,
      lvx: 0,
      lvy: 0,
      lvz: 0,
      launchAge: 0,
      respawnScale: 1,
    });
    beltMesh.setColorAt(i, beltPalette[i % beltPalette.length]);
    beltDummy.position.set(Math.cos(angle) * r0, y0, Math.sin(angle) * r0);
    beltDummy.rotation.set(rotX, rotY, 0);
    beltDummy.scale.set(sx, sy, sz);
    beltDummy.updateMatrix();
    beltMesh.setMatrixAt(i, beltDummy.matrix);
  }
  beltMesh.instanceMatrix.needsUpdate = true;
  if (beltMesh.instanceColor) beltMesh.instanceColor.needsUpdate = true;
  solarSystem.add(beltMesh);

  const launchAsteroid = (a, ax, ay, az, nx, nz, hvx, hvz) => {
    const radialMag = Math.max(0.001, Math.hypot(ax, az));
    const rx = ax / radialMag;
    const rz = az / radialMag;
    let dx = nx * 0.65 + rx * 0.6 + hvx * 0.14;
    let dz = nz * 0.65 + rz * 0.6 + hvz * 0.14;
    const dMag = Math.hypot(dx, dz);
    if (dMag < 0.001) {
      dx = rx;
      dz = rz;
    } else {
      dx /= dMag;
      dz /= dMag;
    }
    const speed = 3.2 + Math.random() * 2.0;
    a.launched = true;
    a.wasInHand = true;
    a.lx = ax;
    a.ly = ay;
    a.lz = az;
    a.lvx = dx * speed;
    a.lvy = (Math.random() - 0.5) * 1.45;
    a.lvz = dz * speed;
    a.launchAge = 0;
    a.spinBoost = 0.22;
    launchedCount += 1;
    totalLaunched += 1;
  };

  const beltColliders = [
    { x: 0, y: 0, z: 0, safeR: 0.60 * SUN_SCALE, planet: null },
    ...planetOrbits.map((p) => ({ x: 0, y: 0, z: 0, safeR: p.userData.safeR, planet: p })),
  ];

  // Fiery Red Solar Flare CME: pool of 4 turbulent plasma waves + 140 coronal ember particles + 9 non-overwriting HUD labels
  const FLARE_TAG_DURATION = {
    pilot: 4.4,
    simpleenglishrag: 4.4,
    conduit: 4.4,
    neuralnetworksrust: 4.4,
    oratorai: 4.0,
    'windirstat-companion': 4.4,
    'terraria-pixel-converter': 3.6,
    freezlit: 3.4,
    'scholarly-search-engine': 3.4,
  };

  const sonarGeo = new THREE.RingGeometry(0.76, 1.0, 128, 1);
  const sonarVert = `
    varying vec2 vPos;
    void main() {
      vPos = position.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const sonarFrag = `
    uniform float uTime;
    uniform float uOpacity;
    varying vec2 vPos;
    void main() {
      float r = length(vPos);
      float a = atan(vPos.y, vPos.x);
      float turb = 0.032 * sin(a * 7.0 + uTime * 3.8)
                 + 0.022 * cos(a * 13.0 - uTime * 5.2)
                 + 0.015 * sin(a * 23.0 + uTime * 8.1);
      float front = 0.945 + turb;
      float band = smoothstep(0.76, front - 0.015, r) * (1.0 - smoothstep(front - 0.005, 1.0, r));
      float wisps = 0.65 + 0.35 * sin(a * 9.0 - uTime * 4.5);
      float ridge = exp(-pow((r - front) * 30.0, 2.0));
      vec3 deepRed = vec3(0.82, 0.08, 0.07);
      vec3 flareOrange = vec3(1.0, 0.34, 0.09);
      vec3 coreGold = vec3(1.0, 0.78, 0.34);
      vec3 col = mix(deepRed, flareOrange, smoothstep(0.78, 0.94, r));
      col = mix(col, coreGold, ridge * 0.75);
      float alpha = (band * 0.58 * wisps + ridge * 0.88) * uOpacity;
      gl_FragColor = vec4(col, alpha);
    }
  `;
  const sonarPool = Array.from({ length: 4 }, () => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
      vertexShader: sonarVert,
      fragmentShader: sonarFrag,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(sonarGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    solarSystem.add(mesh);
    return {
      mesh,
      mat,
      active: false,
      r: SUN_RADIUS,
      maxR: 5.75,
      speed: 1.05,
      hitMask: 0,
      peakAlpha: 0.92,
    };
  });

  // Radial coronal particle burst synchronized with each fiery red flare
  const CME_SPARK_COUNT = 140;
  const cmePos = new Float32Array(CME_SPARK_COUNT * 3);
  const cmeCol = new Float32Array(CME_SPARK_COUNT * 3);
  const cmeSparks = Array.from({ length: CME_SPARK_COUNT }, (_, idx) => {
    const c = idx % 3 === 0 ? new THREE.Color('#FF2A1F') : idx % 3 === 1 ? new THREE.Color('#FF6422') : new THREE.Color('#FFC054');
    cmeCol[idx * 3] = c.r;
    cmeCol[idx * 3 + 1] = c.g;
    cmeCol[idx * 3 + 2] = c.b;
    return { active: false, vx: 0, vy: 0, vz: 0, age: 0, life: 1.8 };
  });
  const cmeGeo = new THREE.BufferGeometry();
  cmeGeo.setAttribute('position', new THREE.BufferAttribute(cmePos, 3));
  cmeGeo.setAttribute('color', new THREE.BufferAttribute(cmeCol, 3));
  const cmeMat = new THREE.PointsMaterial({
    size: 0.14,
    map: starMat.map,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cmePoints = new THREE.Points(cmeGeo, cmeMat);
  cmePoints.visible = false;
  cmePoints.frustumCulled = false;
  solarSystem.add(cmePoints);

  let sonarPoolCursor = 0;
  let totalSonarPings = 0;
  let pingSetsSinceFlare = 0;
  let nextFlareThreshold = 3 + Math.floor(Math.random() * 3); // Trigger every 3-5 radar ping sets
  let sunFlarePulse = 0;

  const sonarHud = document.createElement('div');
  sonarHud.className = 'hero-sonar-hud';
  sonarHud.setAttribute('aria-hidden', 'true');
  // Dedicated slot per planet (never overwrites or swaps mid-read)
  const sonarTags = planetOrbits.map((planet) => {
    const span = document.createElement('span');
    span.className = 'hero-sonar-tag';
    const pid = planet.userData.proj?.id || '';
    span.textContent = SONAR_TAGS[pid] || planet.userData.proj?.name || 'Project';
    span.style.borderColor = '#FF5424';
    sonarHud.append(span);
    return {
      el: span,
      planet,
      age: 99,
      maxAge: FLARE_TAG_DURATION[pid] ?? 2.2,
      sx: 0,
      sy: 0,
      yBias: 0,
    };
  });
  el.append(sonarHud);

  const tmpSonarVec = new THREE.Vector3();
  const spawnSolarFlare = (force = false) => {
    if (diveState || (!isVisible && !force)) return;
    const ring = sonarPool[sonarPoolCursor];
    sonarPoolCursor = (sonarPoolCursor + 1) % sonarPool.length;
    totalSonarPings += 1;

    ring.active = true;
    ring.r = SUN_RADIUS * 1.05;
    ring.maxR = 5.75;
    ring.speed = 1.05;
    ring.hitMask = 0;
    ring.peakAlpha = 0.92;
    ring.mesh.scale.setScalar(ring.r);
    ring.mesh.visible = true;

    sunFlarePulse = 1.0;

    // Emit fiery coronal plasma embers outward from the solar surface
    cmePoints.visible = true;
    for (let i = 0; i < CME_SPARK_COUNT; i++) {
      const sp = cmeSparks[i];
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.95 + Math.random() * 0.95;
      const r0 = SUN_RADIUS * (0.95 + Math.random() * 0.2);
      cmePos[i * 3] = Math.cos(ang) * r0;
      cmePos[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      cmePos[i * 3 + 2] = Math.sin(ang) * r0;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = (Math.random() - 0.5) * 0.28;
      sp.vz = Math.sin(ang) * spd;
      sp.age = 0;
      sp.life = 2.8 + Math.random() * 1.5;
      sp.active = true;
    }
    cmeGeo.attributes.position.needsUpdate = true;
  };

  const onRadarPing = (e) => {
    if (diveState || !isVisible) return;
    const detail = e.detail || {};
    if (detail.isDouble) return; // Double pings belong to the same set
    pingSetsSinceFlare += 1;
    if (pingSetsSinceFlare >= nextFlareThreshold) {
      pingSetsSinceFlare = 0;
      nextFlareThreshold = 3 + Math.floor(Math.random() * 3);
      spawnSolarFlare(false);
    }
  };
  window.addEventListener('astro:radar-ping', onRadarPing);
  const tmpColliderPos = new THREE.Vector3();
  const updateBeltColliders = () => {
    for (let c = 1; c < beltColliders.length; c++) {
      const col = beltColliders[c];
      const p = col.planet;
      p.parent.updateMatrix();
      tmpColliderPos.copy(p.position).applyMatrix4(p.parent.matrix);
      col.x = tmpColliderPos.x;
      col.y = tmpColliderPos.y;
      col.z = tmpColliderPos.z;
    }
  };
  updateBeltColliders();

  const localPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const invSolarMatrix = new THREE.Matrix4();
  const localRay = new THREE.Ray();
  const localHit = new THREE.Vector3();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-9, -9);
  let pointerInside = false;
  let pointerStageX = 0;
  let pointerStageY = 0;
  let hoveredMesh = null;

  function positionCursorTip() {
    if (!cursorTip) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const tipW = cursorTip.offsetWidth || 180;
    const tipH = cursorTip.offsetHeight || 34;
    const x = Math.max(12, Math.min(rect.width - tipW - 12, pointerStageX + 16));
    const y = pointerStageY - tipH - 14 >= 12 ? pointerStageY - tipH - 14 : Math.min(rect.height - tipH - 12, pointerStageY + 18);
    cursorTip.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  let isDragging = false;
  let dragMoved = 0;
  let lastX = 0;
  let lastY = 0;
  let targetRotY = 0.28;
  let targetRotX = 0.28;
  let velY = 0;
  let velX = 0;
  let camTargetX = 0;
  let camTargetY = 3.4;

  const onWindowPointerMove = (e) => {
    if (hoveredMesh && !hoveredMesh.userData.isSun && !isDragging) return;
    const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
    const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    camTargetX = nx * 0.85;
    camTargetY = 3.4 - ny * 0.65;
  };
  window.addEventListener('pointermove', onWindowPointerMove, { passive: true });

  // Mobile/touch: single-finger touches inside the solar system ALWAYS orbit only (never scroll page)
  renderer.domElement.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 1) e.preventDefault();
    },
    { passive: false },
  );

  renderer.domElement.addEventListener('pointerenter', () => {
    pointerInside = true;
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    isDragging = true;
    pointerInside = true;
    dragMoved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerStageX = e.clientX - rect.left;
    pointerStageY = e.clientY - rect.top;
    pointer.set(
      (pointerStageX / Math.max(1, rect.width)) * 2 - 1,
      -(pointerStageY / Math.max(1, rect.height)) * 2 + 1,
    );
    if (e.pointerType !== 'touch') {
      renderer.domElement.setPointerCapture?.(e.pointerId);
    }
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    pointerInside = true;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerStageX = e.clientX - rect.left;
    pointerStageY = e.clientY - rect.top;
    pointer.set(
      (pointerStageX / Math.max(1, rect.width)) * 2 - 1,
      -(pointerStageY / Math.max(1, rect.height)) * 2 + 1,
    );

    if (hoveredMesh && cursorTip) {
      positionCursorTip();
    }

    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragMoved += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.008;
      velX = dy * 0.006;
      targetRotY += velY;
      targetRotX = Math.max(-1.05, Math.min(1.15, targetRotX + velX));
    }
  });

  let diveState = null;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  function focusLandedTarget(targetId) {
    const dest = document.getElementById(targetId);
    if (!dest) return;
    const focusable = dest.querySelector('.project-row-trigger, h2, h3, a, button') || dest;
    if (!focusable.matches('a, button, input, select, textarea, [tabindex]') && !focusable.hasAttribute('tabindex')) {
      focusable.setAttribute('tabindex', '-1');
    }
    focusable.focus({ preventScroll: true });
  }

  function startPlanetDive(mesh, { focusOnLand = false } = {}) {
    if (!mesh?.userData?.target || diveState) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = document.getElementById('atmo-dive-overlay');
    const washEl = document.getElementById('atmo-wash');
    const streaksEl = document.getElementById('atmo-streaks');
    const flashEl = document.getElementById('atmo-ring-flash');
    const cloudsWrap = document.getElementById('atmo-clouds');
    const cloudFar = document.getElementById('atmo-cloud-far');
    const cloudMid = document.getElementById('atmo-cloud-mid');
    const cloudNear = document.getElementById('atmo-cloud-near');
    const statusEl = document.getElementById('atmo-status');

    if (
      prefersReduced ||
      !overlay ||
      !washEl ||
      !streaksEl ||
      !flashEl ||
      !cloudsWrap ||
      !cloudFar ||
      !cloudMid ||
      !cloudNear ||
      !statusEl
    ) {
      runtime.sfx?.playPlanet();
      scrollToTarget(mesh.userData.target);
      if (focusOnLand) focusLandedTarget(mesh.userData.target);
      return;
    }

    cursorTip?.classList.remove('is-visible');
    if (hoveredMesh) {
      hoveredMesh.scale.setScalar(1);
      hoveredMesh = null;
    }
    renderer.domElement.style.cursor = 'grab';
    runtime.sfx?.playPlanet();
    runtime.lenis?.stop();

    solarSystem.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const targetWorldPos = mesh.getWorldPosition(new THREE.Vector3());

    const startCamPos = camera.position.clone();
    const startQuat = camera.quaternion.clone();
    const dirToCam = startCamPos.clone().sub(targetWorldPos);
    const startDist = Math.max(0.5, dirToCam.length());
    if (dirToCam.lengthSq() < 1e-6) {
      dirToCam.set(0, 0, 1);
    } else {
      dirToCam.normalize();
    }

    const aimCam = camera.clone();
    aimCam.position.copy(startCamPos);
    aimCam.lookAt(targetWorldPos);
    const endQuat = aimCam.quaternion.clone();
    const endDist = (mesh.userData.radius || 0.14) * 1.35;

    camera.near = 0.01;
    camera.updateProjectionMatrix();

    const updateFlashOrigin = () => {
      const projVec = targetWorldPos.clone().project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      const screenX = rect.left + (projVec.x * 0.5 + 0.5) * rect.width;
      const screenY = rect.top + (-projVec.y * 0.5 + 0.5) * rect.height;
      const vxPct = Math.max(5, Math.min(95, (screenX / Math.max(1, window.innerWidth)) * 100));
      const vyPct = Math.max(5, Math.min(95, (screenY / Math.max(1, window.innerHeight)) * 100));
      flashEl.style.left = `${vxPct.toFixed(1)}%`;
      flashEl.style.top = `${vyPct.toFixed(1)}%`;
    };
    updateFlashOrigin();

    const proj = mesh.userData.proj || {};
    const theme = ATMO_THEMES[proj.id] || ATMO_THEMES['archlab-research'];
    overlay.style.setProperty('--atmo-tint', theme.tint);
    overlay.style.setProperty('--atmo-glow', theme.glow);
    overlay.style.setProperty('--atmo-cloud-1', theme.cloud1);
    overlay.style.setProperty('--atmo-cloud-2', theme.cloud2);

    statusEl.textContent = mesh.userData.isSun
      ? `Entering ${proj.name || 'Sun'} corona...`
      : `Entering ${proj.name || 'planet'} atmosphere...`;
    cloudsWrap.style.opacity = '1';
    overlay.classList.add('is-active');
    overlay.style.opacity = '1';

    diveState = {
      t0: performance.now(),
      duration: 1250,
      switched: false,
      targetId: mesh.userData.target,
      targetWorldPos,
      dirToCam,
      startDist,
      endDist,
      startQuat,
      endQuat,
      landedEl: null,
      focusOnLand,
    };

    const tickDive = (now) => {
      if (!diveState) return;
      const p = clamp01((now - diveState.t0) / diveState.duration);
      const zoomT = clamp01(p / 0.54);

      if (p < 0.54 && !diveState.switched) {
        const u = easeInOutQuad(zoomT);
        const dist = diveState.startDist * Math.pow(diveState.endDist / diveState.startDist, u);
        camera.position.copy(diveState.targetWorldPos).addScaledVector(diveState.dirToCam, dist);
        const centerT = easeInOutQuad(clamp01(zoomT * 1.25));
        camera.quaternion.slerpQuaternions(diveState.startQuat, diveState.endQuat, centerT);
        camera.fov = lerp(42, 36, u);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        updateFlashOrigin();
      }

      const flashIn = clamp01((p - 0.22) / 0.30);
      const flashOut = clamp01((p - 0.54) / 0.24);
      flashEl.style.transform = `translate(-50%, -50%) scale(${lerp(0.15, 11, easeInOutCubic(flashIn)).toFixed(2)})`;
      flashEl.style.opacity = (Math.sin(clamp01((p - 0.22) / 0.48) * Math.PI) * 0.9 * (1 - flashOut)).toFixed(3);

      const streakEnv = Math.sin(clamp01((p - 0.10) / 0.46) * Math.PI);
      streaksEl.style.opacity = (streakEnv * 0.52).toFixed(3);
      streaksEl.style.transform = `scale(${lerp(0.85, 2.2, zoomT).toFixed(3)})`;

      const washOp =
        p < 0.54
          ? easeInOutCubic(clamp01((p - 0.32) / 0.22))
          : 1 - easeOutCubic(clamp01((p - 0.58) / 0.36));
      washEl.style.opacity = washOp.toFixed(3);
      statusEl.style.opacity = Math.sin(clamp01((p - 0.20) / 0.60) * Math.PI).toFixed(3);

      const cf = clamp01((p - 0.30) / 0.64);
      const cm = clamp01((p - 0.35) / 0.62);
      const cn = clamp01((p - 0.40) / 0.60);
      cloudFar.style.transform = `scale(${lerp(0.65, 2.2, cf).toFixed(3)}) rotate(${lerp(-4, 6, cf).toFixed(1)}deg)`;
      cloudFar.style.opacity = (Math.sin(cf * Math.PI) * 0.9).toFixed(3);
      cloudMid.style.transform = `scale(${lerp(0.55, 2.7, cm).toFixed(3)}) rotate(${lerp(4, -7, cm).toFixed(1)}deg)`;
      cloudMid.style.opacity = (Math.sin(cm * Math.PI) * 0.95).toFixed(3);
      cloudNear.style.transform = `scale(${lerp(0.5, 3.3, cn).toFixed(3)})`;
      cloudNear.style.opacity = (Math.sin(cn * Math.PI) * 0.92).toFixed(3);

      if (p >= 0.54 && !diveState.switched) {
        diveState.switched = true;
        scrollToTarget(diveState.targetId, { immediate: true });
        runtime.syncBackdropImmediate?.();
        runtime.sfx?.playTransition?.();

        camera.near = 0.1;
        camera.fov = 42;
        camera.position.set(camTargetX, camTargetY, baseCamZ);
        camera.lookAt(solarSystem.position.x * 0.2, 0, 0);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);

        runtime.lenis?.start();
        diveState.landedEl = document.getElementById(diveState.targetId);
      }

      if (p >= 0.54 && p < 1 && diveState.landedEl) {
        const emergeT = easeOutCubic(clamp01((p - 0.54) / 0.44));
        diveState.landedEl.style.filter = `blur(${((1 - emergeT) * 5).toFixed(2)}px)`;
      }

      if (p >= 1) {
        if (diveState.landedEl) {
          diveState.landedEl.style.filter = '';
        }
        overlay.classList.remove('is-active');
        overlay.style.opacity = '';
        washEl.style.opacity = '';
        flashEl.style.opacity = '';
        flashEl.style.transform = '';
        streaksEl.style.opacity = '';
        streaksEl.style.transform = '';
        statusEl.style.opacity = '';
        cloudFar.style.opacity = '';
        cloudFar.style.transform = '';
        cloudMid.style.opacity = '';
        cloudMid.style.transform = '';
        cloudNear.style.opacity = '';
        cloudNear.style.transform = '';
        const landedTargetId = diveState.targetId;
        const shouldFocus = diveState.focusOnLand;
        diveState = null;
        if (shouldFocus) focusLandedTarget(landedTargetId);
        if (isVisible && !document.hidden && !rafId) loop();
        return;
      }

      requestAnimationFrame(tickDive);
    };

    requestAnimationFrame(tickDive);
  }

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    if (e.pointerType !== 'touch') {
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    }
    if (dragMoved <= 5 && !diveState) {
      let targetMesh = hoveredMesh;
      if (!targetMesh) {
        const rect = renderer.domElement.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        pointer.set(
          (sx / Math.max(1, rect.width)) * 2 - 1,
          -(sy / Math.max(1, rect.height)) * 2 + 1,
        );
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickables, false);
        targetMesh = hits[0]?.object || null;
      }
      if (targetMesh?.userData?.target) {
        startPlanetDive(targetMesh);
      }
    }
  }

  renderer.domElement.addEventListener('pointerup', endDrag);
  renderer.domElement.addEventListener('pointercancel', endDrag);
  renderer.domElement.addEventListener('pointerleave', () => {
    pointerInside = false;
    if (!isDragging) {
      pointer.set(-9, -9);
      cursorTip?.classList.remove('is-visible');
      if (hoveredMesh) {
        hoveredMesh.scale.setScalar(1);
        hoveredMesh = null;
      }
      renderer.domElement.style.cursor = 'grab';
    }
  });

  let isVisible = true;
  let rafId = 0;

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible && !document.hidden && !rafId) loop();
    },
    { threshold: 0.05 },
  );
  observer.observe(el);

  const onVisChange = () => {
    if (!document.hidden && isVisible && !rafId && !disposed && !contextLost) loop();
  };
  document.addEventListener('visibilitychange', onVisChange);

  const resizeObserver = new ResizeObserver(() => {
    const w = el.clientWidth || 520;
    const h = el.clientHeight || 420;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    baseCamZ = w >= 960 ? 12.6 : 13.8;
    const offsetX = getDesktopOffsetX(w);
    solarSystem.position.x = offsetX;
    solarSystem.position.y = getDesktopOffsetY(w);
    nebSprite.position.x = offsetX;
    nebSprite.position.y = w >= 960 ? 0.15 : -0.2;
    if (!diveState && !contextLost) renderer.render(scene, camera);
  });
  resizeObserver.observe(el);

  let disposed = false;
  let clock = 0;
  let lastNow = 0;
  let hasPrevBeltHit = false;
  let prevHitX = 0;
  let prevHitZ = 0;
  function loop() {
    if (disposed || contextLost || !isVisible || document.hidden || diveState) {
      rafId = 0;
      lastNow = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = lastNow ? Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    clock += dt;

    const freezeOnPlanet = Boolean(hoveredMesh && !hoveredMesh.userData.isSun && !isDragging);

    if (freezeOnPlanet) {
      velY = 0;
      velX = 0;
      targetRotY = solarSystem.rotation.y;
      targetRotX = solarSystem.rotation.x;
    } else if (!isDragging) {
      targetRotY += velY + 0.0009;
      targetRotX = Math.max(-1.05, Math.min(1.15, targetRotX + velX));
      velY *= 0.92;
      velX *= 0.92;
    }

    const heroH = Math.max(400, el.offsetHeight || 720);
    const scrollP = Math.max(0, Math.min(1, window.scrollY / heroH));
    const disperse = 1 + scrollP * 0.42;
    const safeDisperse = Math.max(1, disperse);

    if (!freezeOnPlanet) {
      camera.position.x += (camTargetX - camera.position.x) * 0.06;
      camera.position.y += (camTargetY - camera.position.y) * 0.06;
    }
    camera.position.z += (baseCamZ - scrollP * 2.6 - camera.position.z) * 0.08;
    camera.lookAt(solarSystem.position.x * 0.2, 0, 0);

    const prevRotY = solarSystem.rotation.y;
    if (!freezeOnPlanet) {
      solarSystem.rotation.y += (targetRotY - solarSystem.rotation.y) * 0.14;
      solarSystem.rotation.x += (targetRotX - solarSystem.rotation.x) * 0.14;
      stars.rotation.y += 0.0002;
    }
    const rotVelY = (solarSystem.rotation.y - prevRotY) / Math.max(0.004, dt);
    runtime.sfx?.setSpatialOrbit(
      Math.sin(solarSystem.rotation.y) * 0.42,
      Math.max(-0.03, Math.min(0.03, rotVelY * 0.045)),
    );
    starMat.opacity = isToned ? 0.64 + Math.sin(clock * 1.4) * 0.12 : 0.72 + Math.sin(clock * 1.4) * 0.15;

    if (!freezeOnPlanet) {
      sunMesh.rotation.y += 0.0022;
      planetOrbits.forEach((planet) => {
        const d = planet.userData;
        d.angle += d.speed;
        const r = d.orbitRadius * disperse;
        planet.position.set(Math.cos(d.angle) * r, 0, Math.sin(d.angle) * r);
        planet.rotation.y += 0.006;
      });
    }

    // Update Fiery Red Solar Flare CME wave, coronal sparks, Sun corona pulse, and non-swapping HUD tags
    const stageW = renderer.domElement.clientWidth || width;
    const stageH = renderer.domElement.clientHeight || height;
    const minTagX = stageW >= 960 ? Math.min(stageW * 0.46, 590) : 56;

    if (sunFlarePulse > 0) {
      sunFlarePulse = Math.max(0, sunFlarePulse - dt * 1.15);
      const s = glowBaseScale * (1 + sunFlarePulse * (isToned ? 0.22 : 0.28));
      glowSprite.scale.set(s, s, 1);
      glowSprite.material.color.setRGB(1.0, 1.0 - sunFlarePulse * 0.62, 1.0 - sunFlarePulse * 0.82);
    } else {
      glowSprite.scale.set(glowBaseScale, glowBaseScale, 1);
      glowSprite.material.color.setRGB(1, 1, 1);
    }

    if (cmePoints.visible) {
      let anySpark = false;
      let maxLifeAlpha = 0;
      for (let i = 0; i < CME_SPARK_COUNT; i++) {
        const sp = cmeSparks[i];
        if (!sp.active) continue;
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.active = false;
          cmePos[i * 3] = 0;
          cmePos[i * 3 + 1] = -999;
          cmePos[i * 3 + 2] = 0;
          continue;
        }
        anySpark = true;
        cmePos[i * 3] += sp.vx * dt;
        cmePos[i * 3 + 1] += sp.vy * dt;
        cmePos[i * 3 + 2] += sp.vz * dt;
        const remain = 1 - sp.age / sp.life;
        if (remain > maxLifeAlpha) maxLifeAlpha = remain;
      }
      cmeGeo.attributes.position.needsUpdate = true;
      cmeMat.opacity = maxLifeAlpha * 0.88;
      if (!anySpark) cmePoints.visible = false;
    }

    sonarPool.forEach((ring) => {
      if (!ring.active) return;
      ring.r += ring.speed * dt;
      ring.mat.uniforms.uTime.value = clock;
      if (ring.r >= ring.maxR * safeDisperse) {
        ring.active = false;
        ring.mesh.visible = false;
        ring.mat.uniforms.uOpacity.value = 0;
        return;
      }
      const prog = (ring.r - SUN_RADIUS) / Math.max(0.1, ring.maxR * safeDisperse - SUN_RADIUS);
      const fadeIn = Math.min(1, prog * 7.0);
      const fadeOut = Math.pow(Math.max(0, 1 - prog), 1.25);
      ring.mat.uniforms.uOpacity.value = ring.peakAlpha * fadeIn * fadeOut;
      ring.mesh.scale.setScalar(ring.r);

      for (let pIdx = 0; pIdx < planetOrbits.length; pIdx++) {
        const bit = 1 << pIdx;
        if (ring.hitMask & bit) continue;
        const p = planetOrbits[pIdx];
        const pOrb = p.userData.orbitRadius * safeDisperse;
        if (ring.r >= pOrb) {
          ring.hitMask |= bit;
          p.userData.sonarFlare = 1.0;

          if (!hoveredMesh && !diveState) {
            p.getWorldPosition(tmpSonarVec).project(camera);
            const sx = (tmpSonarVec.x * 0.5 + 0.5) * stageW;
            const sy = (-tmpSonarVec.y * 0.5 + 0.5) * stageH;
            if (sx > minTagX && sx < stageW - 86 && sy > 68 && sy < stageH - 58) {
              const slot = sonarTags[pIdx];
              if (slot && slot.age >= slot.maxAge) {
                let yBias = 0;
                const conflicts = (bias) =>
                  sonarTags.some(
                    (o, oi) =>
                      oi !== pIdx &&
                      o.age < o.maxAge &&
                      Math.abs(sx - o.sx) < 165 &&
                      Math.abs(sy + bias - (o.sy + o.yBias)) < 38,
                  );
                if (conflicts(0)) {
                  if (!conflicts(-38)) yBias = -38;
                  else if (!conflicts(38)) yBias = 38;
                  else if (!conflicts(-76)) yBias = -76;
                }
                slot.sx = sx;
                slot.sy = sy;
                slot.yBias = yBias;
                slot.age = 0;
              }
            }
          }
        }
      }
    });

    planetOrbits.forEach((planet) => {
      const d = planet.userData;
      if (d.sonarFlare > 0) {
        d.sonarFlare = Math.max(0, d.sonarFlare - dt * 0.95);
      }
      if (planet.material) {
        planet.material.emissiveIntensity = d.baseEmissive + d.sonarFlare * 1.05;
      }
    });

    sonarTags.forEach((slot) => {
      if (slot.age >= slot.maxAge || hoveredMesh || diveState) {
        slot.el.style.opacity = '0';
        return;
      }
      slot.age += dt;
      if (slot.age >= slot.maxAge) {
        slot.el.style.opacity = '0';
        return;
      }
      slot.planet.getWorldPosition(tmpSonarVec).project(camera);
      const sx = (tmpSonarVec.x * 0.5 + 0.5) * stageW;
      const sy = (-tmpSonarVec.y * 0.5 + 0.5) * stageH;
      slot.sx = sx;
      slot.sy = sy;
      const inBounds = sx > minTagX && sx < stageW - 76 && sy > 52 && sy < stageH - 44;
      if (!inBounds) {
        slot.el.style.opacity = '0';
        return;
      }
      const pNorm = slot.age / slot.maxAge;
      const fadeEnd = Math.min(0.86, 1 - 0.55 / Math.max(0.8, slot.maxAge));
      const alpha = pNorm < 0.08 ? pNorm / 0.08 : pNorm > fadeEnd ? Math.max(0, 1 - (pNorm - fadeEnd) / (1 - fadeEnd)) : 1;
      slot.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + slot.yBias).toFixed(1)}px, 0) translate(-50%, -145%)`;
      slot.el.style.opacity = alpha.toFixed(2);
    });

    let hit = null;
    let hasBeltHit = false;
    if (pointerInside) {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      hit = hits[0]?.object || null;

      if (!isDragging) {
        solarSystem.updateMatrixWorld();
        invSolarMatrix.copy(solarSystem.matrixWorld).invert();
        localRay.copy(raycaster.ray).applyMatrix4(invSolarMatrix);
        if (localRay.intersectPlane(localPlane, localHit)) {
          hasBeltHit = true;
        }
      }
    }

    updateBeltColliders();

    let handVx = 0;
    let handVz = 0;
    if (hasBeltHit) {
      if (hasPrevBeltHit) {
        handVx = Math.max(-8, Math.min(8, (localHit.x - prevHitX) / dt));
        handVz = Math.max(-8, Math.min(8, (localHit.z - prevHitZ) / dt));
      }
      prevHitX = localHit.x;
      prevHitZ = localHit.z;
      hasPrevBeltHit = true;
    } else {
      hasPrevBeltHit = false;
    }

    const handRadius = 0.34;
    const handRadiusSq = handRadius * handRadius;
    const radialDrag = Math.exp(-4.0 * dt);
    const omegaSettle = 1 - Math.exp(-1.1 * dt);
    const rSettle = 1 - Math.exp(-0.34 * dt);
    const ySettle = 1 - Math.exp(-0.42 * dt);
    const spinDrag = Math.exp(-2.2 * dt);

    for (let i = 0; i < beltCount; i++) {
      const a = asteroids[i];

      if (a.launched) {
        if (!freezeOnPlanet) {
          a.launchAge += dt;
          a.lx += a.lvx * dt;
          a.ly += a.lvy * dt;
          a.lz += a.lvz * dt;
          a.rotX += a.spinX * 6.5;
          a.rotY += a.spinY * 6.5;
        }
        for (let c = 0; c < beltColliders.length; c++) {
          const col = beltColliders[c];
          const cx = a.lx - col.x;
          const cy = a.ly - col.y;
          const cz = a.lz - col.z;
          const d2 = cx * cx + cy * cy + cz * cz;
          const minR = col.safeR;
          if (d2 < minR * minR) {
            const d = Math.sqrt(d2);
            const nx = d > 0.0001 ? cx / d : 1;
            const ny = d > 0.0001 ? cy / d : 0;
            const nz = d > 0.0001 ? cz / d : 0;
            const targetD = minR + 0.015;
            a.lx = col.x + nx * targetD;
            a.ly = col.y + ny * targetD;
            a.lz = col.z + nz * targetD;
            const vn = a.lvx * nx + a.lvy * ny + a.lvz * nz;
            if (vn < 0) {
              a.lvx -= 1.6 * vn * nx;
              a.lvy -= 1.6 * vn * ny;
              a.lvz -= 1.6 * vn * nz;
            }
          }
        }
        const outDist = Math.hypot(a.lx, a.ly, a.lz);
        if (outDist >= 10.5 || a.launchAge >= 4.2) {
          a.launched = false;
          launchedCount = Math.max(0, launchedCount - 1);
          a.r = a.r0;
          a.y = a.y0;
          a.vr = 0;
          a.vy = 0;
          a.omega = a.baseOmega;
          a.spinBoost = 0;
          a.wasInHand = false;
          a.respawnScale = 0.01;
          a.angle = (a.angle + Math.PI * (0.6 + Math.random() * 0.8)) % (Math.PI * 2);
        } else {
          const flyScale = outDist > 7.5 ? Math.max(0, 1 - (outDist - 7.5) / 3.0) : 1;
          beltDummy.position.set(a.lx, a.ly, a.lz);
          beltDummy.rotation.set(a.rotX, a.rotY, 0);
          beltDummy.scale.set(a.sx * flyScale, a.sy * flyScale, a.sz * flyScale);
          beltDummy.updateMatrix();
          beltMesh.setMatrixAt(i, beltDummy.matrix);
          continue;
        }
      }

      const rScaled = a.r * safeDisperse;
      let cosA = Math.cos(a.angle);
      let sinA = Math.sin(a.angle);
      let ax = cosA * rScaled;
      let az = sinA * rScaled;

      let inHand = false;
      if (hasBeltHit) {
        const dx = ax - localHit.x;
        const dz = az - localHit.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < handRadiusSq) {
          inHand = true;
          const dist = Math.sqrt(dSq);
          const nx = dist > 0.001 ? dx / dist : cosA;
          const nz = dist > 0.001 ? dz / dist : sinA;

          if (!a.wasInHand && launchedCount < MAX_LAUNCHED && Math.random() < LAUNCH_CHANCE) {
            launchAsteroid(a, ax, a.y, az, nx, nz, handVx, handVz);
            beltDummy.position.set(a.lx, a.ly, a.lz);
            beltDummy.rotation.set(a.rotX, a.rotY, 0);
            beltDummy.scale.set(a.sx, a.sy, a.sz);
            beltDummy.updateMatrix();
            beltMesh.setMatrixAt(i, beltDummy.matrix);
            continue;
          }

          const pen = handRadius - dist;

          // Celestial hand contact: push rock directly out toward the hand rim + transfer sweep wake
          const pushStep = pen * 0.55;
          ax += nx * pushStep;
          az += nz * pushStep;
          a.r = Math.max(1.85, Math.min(2.9, Math.hypot(ax, az) / safeDisperse));
          a.angle = Math.atan2(az, ax);
          cosA = Math.cos(a.angle);
          sinA = Math.sin(a.angle);

          const wakeX = handVx * 0.22 + nx * (0.65 + pen * 1.4);
          const wakeZ = handVz * 0.22 + nz * (0.65 + pen * 1.4);
          const radialPush = wakeX * cosA + wakeZ * sinA;
          const tangentialPush = wakeX * -sinA + wakeZ * cosA;
          a.vr = Math.max(-1.45, Math.min(1.45, a.vr + radialPush * 0.55));
          a.omega += (tangentialPush * 0.014) / Math.max(1.5, a.r);
          a.vy = Math.max(-0.45, Math.min(0.45, a.vy + (a.y0 >= 0 ? 1 : -1) * (0.18 + pen * 0.6)));
          a.spinBoost = Math.min(0.08, a.spinBoost + 0.03);
        }
      }
      a.wasInHand = inHand;
      if (a.respawnScale < 1) {
        a.respawnScale = Math.min(1, a.respawnScale + dt * 1.4);
      }

      // Non-oscillatory settling back into orbit once swept past
      a.omega += (a.baseOmega - a.omega) * omegaSettle;
      a.vr *= radialDrag;
      a.vy *= radialDrag;
      a.spinBoost *= spinDrag;
      a.r += a.vr * dt;
      a.y += a.vy * dt;
      a.r += (a.r0 - a.r) * rSettle;
      a.y += (a.y0 - a.y) * ySettle;
      a.r = Math.max(1.95, Math.min(2.82, a.r));
      a.y = Math.max(-0.2, Math.min(0.2, a.y));

      if (!freezeOnPlanet) {
        a.angle += a.omega * (dt * 60);
        const spinMult = 1 + a.spinBoost * 25;
        a.rotX += a.spinX * spinMult;
        a.rotY += a.spinY * spinMult;
      }

      let ay = a.y;
      ax = Math.cos(a.angle) * a.r * safeDisperse;
      az = Math.sin(a.angle) * a.r * safeDisperse;

      // Sphere exclusion so rocks never clip through the Sun, planets, or Saturn's rings
      let collided = false;
      for (let c = 0; c < beltColliders.length; c++) {
        const col = beltColliders[c];
        const cx = ax - col.x;
        const cy = ay - col.y;
        const cz = az - col.z;
        const d2 = cx * cx + cy * cy + cz * cz;
        const minR = col.safeR;
        if (d2 < minR * minR) {
          collided = true;
          const d = Math.sqrt(d2);
          const nx = d > 0.0001 ? cx / d : 1;
          const ny = d > 0.0001 ? cy / d : 0;
          const nz = d > 0.0001 ? cz / d : 0;
          const targetD = minR + 0.01;
          ax = col.x + nx * targetD;
          ay = col.y + ny * targetD;
          az = col.z + nz * targetD;
          if (ny * a.vy < 0) a.vy = 0;
        }
      }
      if (collided) {
        a.r = Math.max(1.85, Math.min(2.9, Math.hypot(ax, az) / safeDisperse));
        a.angle = Math.atan2(az, ax);
        a.y = Math.max(-0.2, Math.min(0.2, ay));
        a.vr = 0;
      }

      beltDummy.position.set(ax, ay, az);
      beltDummy.rotation.set(a.rotX, a.rotY, 0);
      beltDummy.scale.set(a.sx * a.respawnScale, a.sy * a.respawnScale, a.sz * a.respawnScale);
      beltDummy.updateMatrix();
      beltMesh.setMatrixAt(i, beltDummy.matrix);
    }
    beltMesh.instanceMatrix.needsUpdate = true;

    if (hit !== hoveredMesh) {
      if (hoveredMesh) hoveredMesh.scale.setScalar(1);
      hoveredMesh = hit;
      if (hoveredMesh) {
        hoveredMesh.scale.setScalar(hoveredMesh.userData.isSun ? 1.14 : 1.35);
        renderer.domElement.style.cursor = 'pointer';
        runtime.sfx?.playHover();
        if (cursorTip && hoveredMesh.userData.tooltipHtml) {
          cursorTip.innerHTML = hoveredMesh.userData.tooltipHtml;
          cursorTip.classList.add('is-visible');
          positionCursorTip();
        }
      } else {
        renderer.domElement.style.cursor = isDragging ? 'grabbing' : 'grab';
        cursorTip?.classList.remove('is-visible');
      }
    }

    renderer.render(scene, camera);
  }

  // Focus-revealed keyboard planet jump controls (zero visual clutter for mouse users)
  let planetNav = null;
  if (!options.disableKeyboardNav) {
    planetNav = document.createElement('nav');
    planetNav.className = 'hero-planet-nav';
    planetNav.setAttribute('aria-label', 'Jump to solar system destinations');
    pickables.forEach((mesh) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hero-planet-jump-btn';
      const pName = mesh.userData.planetName || (mesh.userData.isSun ? 'Sun' : 'Planet');
      const dName = mesh.userData.proj?.name || 'Project';
      btn.textContent = `${pName}: ${dName}`;
      btn.addEventListener('click', () => {
        if (options.onBodySelect) {
          options.onBodySelect(mesh.userData);
          return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          scrollToTarget(mesh.userData.target);
          focusLandedTarget(mesh.userData.target);
        } else {
          startPlanetDive(mesh, { focusOnLand: true });
        }
      });
      planetNav.append(btn);
    });
    el.append(planetNav);
  }

  const debugApi = {
    isDiving: () => Boolean(diveState),
    getVariant: () => variant,
    getBodies: () =>
      pickables.map((m) => ({
        planet: m.userData.planetName || (m.userData.isSun ? 'Sun' : ''),
        id: m.userData.proj?.id || '',
        name: m.userData.proj?.name || '',
        target: m.userData.target || '',
      })),
    getAtmoThemeCount: () => Object.keys(ATMO_THEMES).length,
    getSunRadius: () => SUN_RADIUS,
    getAngles: () => planetOrbits.map((p) => p.userData.angle),
    hasSunTexture: () => !!sunMat.map,
    getLaunchConfig: () => ({ chance: LAUNCH_CHANCE, maxConcurrent: MAX_LAUNCHED }),
    triggerSonarForTest: () => {
      spawnSolarFlare(true);
      return true;
    },
    getSonarStats: () => ({
      activeRings: sonarPool.filter((r) => r.active).length,
      totalPings: totalSonarPings,
      maxFlare: planetOrbits.reduce((m, p) => Math.max(m, p.userData.sonarFlare || 0), 0),
      visibleTags: sonarTags.filter((t) => Number(t.el.style.opacity || 0) > 0.1).length,
      nextFlareThreshold,
    }),
    launchAsteroidForTest: (idx = 0) => {
      const a = asteroids[Math.max(0, Math.min(beltCount - 1, idx))];
      if (!a || a.launched) return false;
      const heroH = Math.max(400, el.offsetHeight || 720);
      const scrollP = Math.max(0, Math.min(1, window.scrollY / heroH));
      const disperse = 1 + scrollP * 0.42;
      const cosA = Math.cos(a.angle);
      const sinA = Math.sin(a.angle);
      const rScaled = a.r * disperse;
      launchAsteroid(a, cosA * rScaled, a.y, sinA * rScaled, cosA, sinA, 1.5, 0);
      return true;
    },
    getBeltStats: () => {
      updateBeltColliders();
      const heroH = Math.max(400, el.offsetHeight || 720);
      const scrollP = Math.max(0, Math.min(1, window.scrollY / heroH));
      const disperse = 1 + scrollP * 0.42;
      let maxDisp = 0;
      let minClearance = Infinity;
      for (let i = 0; i < beltCount; i++) {
        const a = asteroids[i];
        let ax;
        let ay;
        let az;
        if (a.launched) {
          ax = a.lx;
          ay = a.ly;
          az = a.lz;
        } else {
          maxDisp = Math.max(maxDisp, Math.hypot(a.r - a.r0, a.y - a.y0));
          const rScaled = a.r * disperse;
          ax = Math.cos(a.angle) * rScaled;
          ay = a.y;
          az = Math.sin(a.angle) * rScaled;
        }
        for (let c = 0; c < beltColliders.length; c++) {
          const col = beltColliders[c];
          const clear = Math.hypot(ax - col.x, ay - col.y, az - col.z) - col.safeR;
          if (clear < minClearance) minClearance = clear;
        }
      }
      return { count: beltCount, maxDisp, minClearance, launchedCount, totalLaunched };
    },
    projectAsteroid: (idx = 0) => {
      const a = asteroids[Math.max(0, Math.min(beltCount - 1, idx))];
      if (!a) return null;
      solarSystem.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const heroH = Math.max(400, el.offsetHeight || 720);
      const scrollP = Math.max(0, Math.min(1, window.scrollY / heroH));
      const disperse = 1 + scrollP * 0.42;
      const rScaled = a.r * disperse;
      const worldPos = new THREE.Vector3(
        Math.cos(a.angle) * rScaled,
        a.y,
        Math.sin(a.angle) * rScaled,
      ).applyMatrix4(solarSystem.matrixWorld);
      const v = worldPos.project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
      };
    },
    getHovered: () =>
      hoveredMesh ? { isSun: !!hoveredMesh.userData.isSun, name: hoveredMesh.userData.proj?.name || '' } : null,
    projectBody: (which) => {
      const targetMesh = which === 'sun' ? sunMesh : planetOrbits[Number(which)];
      if (!targetMesh) return null;
      solarSystem.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const v = targetMesh.getWorldPosition(new THREE.Vector3()).project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
        name: targetMesh.userData.proj?.name || '',
      };
    },
  };
  if (!options.skipGlobalDebug) {
    runtime.hero3dDebug = debugApi;
    exposeForWebdriver('__hero3dDebug', runtime.hero3dDebug);
  }

  renderer.render(scene, camera);
  if (fallbackSvg) fallbackSvg.style.opacity = '0';
  loop();

  return () => {
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    diveState = null;
    observer.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('astro:radar-ping', onRadarPing);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored, false);
    sonarHud.remove();
    planetNav?.remove();
    container.remove();
    try {
      renderer.dispose();
    } catch {
      // Ignore WebGL disposal errors
    }
  };
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
