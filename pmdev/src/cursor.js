export function initCursor() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (prefersReduced || !finePointer) return;

  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');

  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');
  label.className = 'cursor-label';
  ring.append(label);

  document.body.append(dot, ring);

  let targetX = -100;
  let targetY = -100;
  let ringX = -100;
  let ringY = -100;
  let hasMoved = false;
  let hiddenByLeave = true;

  function setState(state, text = '') {
    document.body.classList.toggle('cursor-hover', state === 'hover');
    document.body.classList.toggle('cursor-open', state === 'open');
    document.body.classList.toggle('cursor-drag', state === 'drag');
    document.body.classList.toggle('cursor-hidden', state === 'hidden');
    if (label.textContent !== text) label.textContent = text;
  }

  function evaluateTarget(target) {
    if (!hasMoved || hiddenByLeave) {
      setState('hidden', '');
      return;
    }
    const backdrop = document.getElementById('palette-backdrop');
    if (backdrop?.classList.contains('is-open')) {
      setState('hidden', '');
      return;
    }
    if (!(target instanceof Element)) {
      setState('default', '');
      return;
    }

    if (
      target.closest(
        'input, textarea, .pilot-arena, .wds-map, .terraria canvas, [data-widget="terraria"] canvas, [data-widget="conduit"] [class*="pc-"], [data-widget="conduit"] .conduit-stage',
      )
    ) {
      setState('hidden', '');
      return;
    }

    if (target.closest('.project-card a[target="_blank"], .scene a[target="_blank"]')) {
      setState('open', 'Open ↗');
      return;
    }

    if (target.closest('.hero-stage')) {
      setState('drag', 'Drag');
      return;
    }

    if (target.closest('a, button, .terminal-chip, .palette-item')) {
      setState('hover', '');
      return;
    }

    setState('default', '');
  }

  function handleMove(e) {
    targetX = e.clientX;
    targetY = e.clientY;
    if (!hasMoved) {
      ringX = targetX;
      ringY = targetY;
      hasMoved = true;
    }
    hiddenByLeave = false;
    evaluateTarget(e.target);
  }

  window.addEventListener('pointermove', handleMove, { passive: true });
  window.addEventListener('mousemove', handleMove, { passive: true });

  document.addEventListener('pointerover', (e) => {
    if (hasMoved) {
      hiddenByLeave = false;
      evaluateTarget(e.target);
    }
  });

  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget) {
      hiddenByLeave = true;
      setState('hidden', '');
    }
  });

  document.documentElement.addEventListener('mouseleave', () => {
    hiddenByLeave = true;
    setState('hidden', '');
  });

  function frame() {
    ringX += (targetX - ringX) * 0.18;
    ringY += (targetY - ringY) * 0.18;

    dot.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    ring.style.setProperty('--cx', `${ringX.toFixed(1)}px`);
    ring.style.setProperty('--cy', `${ringY.toFixed(1)}px`);

    requestAnimationFrame(frame);
  }

  setState('hidden', '');
  requestAnimationFrame(frame);
}
