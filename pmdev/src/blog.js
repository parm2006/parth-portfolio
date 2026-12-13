import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/blog.css';
import { initBg3D } from './bg3d.js';
import { initAudio } from './audio.js';
import { bindMailLinks } from './contact.js';
import { runtime } from './runtime.js';

function initDraftCanvas() {
  const card = document.querySelector('.blog-construction');
  const canvas = document.getElementById('blog-draft-canvas');
  if (!card || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nodes = Array.from({ length: 42 }, (_, i) => ({
    bx: ((i % 7) + 0.5) / 7,
    by: (Math.floor(i / 7) + 0.5) / 6,
    x: 0,
    y: 0,
    vx: (Math.random() - 0.5) * 0.22,
    vy: (Math.random() - 0.5) * 0.22,
    phase: Math.random() * Math.PI * 2,
  }));
  const ripples = [];
  const pointer = { x: -999, y: -999, active: false };
  let w = 600;
  let h = 320;
  let raf = 0;

  function resize() {
    const rect = card.getBoundingClientRect();
    w = Math.max(240, Math.round(rect.width));
    h = Math.max(200, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nodes.forEach((n) => {
      n.x = n.bx * w;
      n.y = n.by * h;
    });
  }

  function step(t = 0) {
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) {
      const tx = n.bx * w + (prefersReduced ? 0 : Math.sin(t * 0.0007 + n.phase) * 8);
      const ty = n.by * h + (prefersReduced ? 0 : Math.cos(t * 0.0006 + n.phase) * 7);
      n.vx = (n.vx + (tx - n.x) * 0.03) * 0.85;
      n.vy = (n.vy + (ty - n.y) * 0.03) * 0.85;
      if (pointer.active && !prefersReduced) {
        const dx = pointer.x - n.x;
        const dy = pointer.y - n.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && dist < 140) {
          const pull = (1 - dist / 140) * 0.65;
          n.vx += (dx / dist) * pull;
          n.vy += (dy / dist) * pull;
        }
      }
      n.x += n.vx;
      n.y += n.vy;
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 115) {
          ctx.strokeStyle = `rgba(247, 201, 72, ${((1 - d / 115) * 0.2).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(247, 201, 72, 0.36)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.rad += 4.2;
      r.alpha *= 0.94;
      if (r.alpha < 0.02) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(61, 245, 200, ${r.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function loop(t) {
    if (document.hidden) {
      raf = 0;
      return;
    }
    step(t);
    raf = window.requestAnimationFrame(loop);
  }

  resize();
  step(0);
  if (!prefersReduced) {
    raf = window.requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !raf) raf = window.requestAnimationFrame(loop);
    });
  }
  window.addEventListener('resize', resize, { passive: true });
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  }, { passive: true });
  card.addEventListener('pointerleave', () => {
    pointer.active = false;
  }, { passive: true });
  card.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const rect = card.getBoundingClientRect();
    ripples.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, rad: 6, alpha: 0.55 });
    runtime.sfx?.playTick();
    if (prefersReduced) step(0);
  });
}

initBg3D();
initAudio();
bindMailLinks();
initDraftCanvas();
