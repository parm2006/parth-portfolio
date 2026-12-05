import { readProjectsFromDOM, scrollToTarget } from '../nav.js';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

export async function mount(el) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tooltip = el.querySelector('#hero-node-tooltip');
  const projects = readProjectsFromDOM();

  if (prefersReduced || !hasWebGL() || !projects.length) {
    if (tooltip) {
      tooltip.textContent = 'Use the planet pills below to jump to any build.';
    }
    return;
  }

  const THREE = await import('three');

  const container = document.createElement('div');
  container.className = 'hero-stage-canvas';
  el.insertBefore(container, el.firstChild);

  const width = el.clientWidth || 520;
  const height = el.clientHeight || 420;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
  camera.position.set(0, 2.9, 9.2);
  camera.lookAt(0, 0, 0);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    container.remove();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  container.append(renderer.domElement);

  const fallbackSvg = el.querySelector('.hero-stage-fallback');
  if (fallbackSvg) fallbackSvg.style.opacity = '0';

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
    const r = 14 + Math.random() * 28;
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
    opacity: 0.9,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Orbitable solar system root
  const solarSystem = new THREE.Group();
  solarSystem.rotation.x = 0.24;
  solarSystem.rotation.z = -0.08;
  scene.add(solarSystem);

  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  const sunLight = new THREE.PointLight(0xffd27a, 3.2, 40, 1.1);
  const rimLight = new THREE.DirectionalLight(0x5ac8fa, 0.65);
  rimLight.position.set(-5, 4, -5);
  scene.add(ambient, sunLight, rimLight);

  // Central Sun + Glow
  const sunGeo = new THREE.SphereGeometry(0.56, 32, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  solarSystem.add(sunMesh);

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 232, 160, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 136, 62, 0.45)');
  grad.addColorStop(1, 'rgba(255, 90, 54, 0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
  );
  glowSprite.scale.set(3.2, 3.2, 1);
  sunMesh.add(glowSprite);

  // 10 Project Planets on tilted orbital tracks
  const planetMeshes = [];
  const planetOrbits = [];

  projects.forEach((proj, idx) => {
    const isFeatured = !!proj.featuredId;
    const orbitRadius = 1.15 + idx * 0.34;
    const tiltX = ((idx % 3) - 1) * 0.08;
    const tiltZ = (((idx + 1) % 3) - 1) * 0.06;

    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(tiltX, 0, tiltZ);
    solarSystem.add(orbitGroup);

    // Orbital ring path
    const segments = 72;
    const ringPts = [];
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius));
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(proj.color),
      transparent: true,
      opacity: isFeatured ? 0.28 : 0.14,
    });
    orbitGroup.add(new THREE.LineLoop(orbitGeo, orbitMat));

    // Planet sphere
    const radius = isFeatured ? 0.22 : 0.145;
    const planetGeo = new THREE.SphereGeometry(radius, 24, 24);
    const planetMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(proj.color),
      emissive: new THREE.Color(proj.color),
      emissiveIntensity: isFeatured ? 0.38 : 0.22,
      roughness: 0.38,
      metalness: 0.18,
    });
    const planet = new THREE.Mesh(planetGeo, planetMat);
    const angle0 = (idx * 2.39996) % (Math.PI * 2);
    const speed = 0.0028 / (0.65 + idx * 0.22);

    planet.position.set(Math.cos(angle0) * orbitRadius, 0, Math.sin(angle0) * orbitRadius);
    planet.userData = { proj, orbitRadius, angle: angle0, speed };
    orbitGroup.add(planet);
    planetMeshes.push(planet);
    planetOrbits.push(planet);

    // Planetary rings on select featured builds
    if (idx === 1 || idx === 3 || idx === 5) {
      const ringGeo = new THREE.RingGeometry(radius * 1.45, radius * 2.05, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(proj.color),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.4;
      planet.add(ring);
    }
  });

  // Click-and-drag 3D orbit rotation with smooth inertia
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-9, -9);
  let hoveredMesh = null;

  let isDragging = false;
  let dragMoved = 0;
  let lastX = 0;
  let lastY = 0;
  let targetRotY = 0.35;
  let targetRotX = 0.28;
  let velY = 0;
  let velX = 0;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragMoved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture?.(e.pointerId);
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );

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

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    renderer.domElement.releasePointerCapture?.(e.pointerId);
    if (dragMoved <= 5 && hoveredMesh?.userData?.proj) {
      const p = hoveredMesh.userData.proj;
      scrollToTarget(p.featuredId || p.domId);
    }
  }

  renderer.domElement.addEventListener('pointerup', endDrag);
  renderer.domElement.addEventListener('pointercancel', endDrag);
  renderer.domElement.addEventListener('pointerleave', () => {
    if (!isDragging) pointer.set(-9, -9);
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

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isVisible && !rafId) loop();
  });

  const resizeObserver = new ResizeObserver(() => {
    const w = el.clientWidth || 520;
    const h = el.clientHeight || 420;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(el);

  let clock = 0;
  function loop() {
    if (!isVisible || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    clock += 0.016;

    if (!isDragging) {
      targetRotY += velY + 0.0011;
      targetRotX = Math.max(-1.05, Math.min(1.15, targetRotX + velX));
      velY *= 0.92;
      velX *= 0.92;
    }

    solarSystem.rotation.y += (targetRotY - solarSystem.rotation.y) * 0.14;
    solarSystem.rotation.x += (targetRotX - solarSystem.rotation.x) * 0.14;

    stars.rotation.y += 0.00025;
    starMat.opacity = 0.72 + Math.sin(clock * 1.4) * 0.15;

    planetOrbits.forEach((planet) => {
      const d = planet.userData;
      d.angle += d.speed;
      planet.position.set(Math.cos(d.angle) * d.orbitRadius, 0, Math.sin(d.angle) * d.orbitRadius);
    });

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(planetMeshes, false);
    const hit = hits[0]?.object || null;

    if (hit !== hoveredMesh) {
      if (hoveredMesh) hoveredMesh.scale.setScalar(1);
      hoveredMesh = hit;
      if (hoveredMesh) {
        hoveredMesh.scale.setScalar(1.38);
        const p = hoveredMesh.userData.proj;
        renderer.domElement.style.cursor = 'pointer';
        if (tooltip) {
          tooltip.innerHTML = `<strong style="color:${p.color}">${escapeHtml(p.name)}</strong> · ${escapeHtml(p.category)}`;
        }
      } else {
        renderer.domElement.style.cursor = isDragging ? 'grabbing' : 'grab';
        if (tooltip) {
          tooltip.textContent = 'Drag to orbit · click any planet to jump.';
        }
      }
    }

    renderer.render(scene, camera);
  }

  loop();
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
