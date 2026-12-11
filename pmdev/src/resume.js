import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/resume.css';
import { initBg3D } from './bg3d.js';
import { initAudio } from './audio.js';
import { bindMailLinks } from './contact.js';

function initResumeBlobs() {
  const wrap = document.getElementById('resume-blobs');
  if (!wrap) return;

  const els = {
    orange: wrap.querySelector('.resume-blob.is-orange'),
    blue: wrap.querySelector('.resume-blob.is-blue'),
    amber: wrap.querySelector('.resume-blob.is-amber'),
    lime: wrap.querySelector('.resume-blob.is-lime'),
    mint: wrap.querySelector('.resume-blob.is-mint'),
  };
  if (!els.orange || !els.blue || !els.amber || !els.lime || !els.mint) return;

  let w = Math.max(320, window.innerWidth);
  let h = Math.max(480, window.innerHeight);
  const margin = 24;

  const blobs = [
    { el: els.orange, r: 170, x: w * 0.16, y: h * 0.18, vx: 38, vy: 28, baseSpeed: 42, sBase: 1.05, sAmp: 0.22, sFreq: 0.85, sPhase: 0.0 },
    { el: els.blue, r: 180, x: w * 0.82, y: h * 0.24, vx: -34, vy: 30, baseSpeed: 40, sBase: 1.03, sAmp: 0.24, sFreq: 0.72, sPhase: 1.8 },
    { el: els.amber, r: 140, x: w * 0.52, y: h * 0.5, vx: 30, vy: -34, baseSpeed: 38, sBase: 1.04, sAmp: 0.26, sFreq: 1.05, sPhase: 3.1 },
    { el: els.lime, r: 150, x: w * 0.22, y: h * 0.78, vx: 32, vy: -26, baseSpeed: 36, sBase: 1.02, sAmp: 0.2, sFreq: 0.92, sPhase: 4.5 },
    { el: els.mint, r: 155, x: w * 0.76, y: h * 0.76, vx: -36, vy: -28, baseSpeed: 39, sBase: 1.04, sAmp: 0.22, sFreq: 0.78, sPhase: 5.7 },
  ];

  let clock = 0;
  const renderBlobs = () => {
    for (const b of blobs) {
      const s = b.sBase + Math.sin(clock * b.sFreq + b.sPhase) * b.sAmp;
      b.el.style.setProperty('--blob-x', `${(b.x - b.r).toFixed(1)}px`);
      b.el.style.setProperty('--blob-y', `${(b.y - b.r).toFixed(1)}px`);
      b.el.style.setProperty('--blob-s', s.toFixed(3));
    }
  };
  renderBlobs();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  window.addEventListener('resize', () => {
    const nw = Math.max(320, window.innerWidth);
    const nh = Math.max(480, window.innerHeight);
    if (nw === w && nh === h) return;
    const sx = nw / w;
    const sy = nh / h;
    w = nw;
    h = nh;
    for (const b of blobs) {
      b.x = Math.max(margin, Math.min(w - margin, b.x * sx));
      b.y = Math.max(margin, Math.min(h - margin, b.y * sy));
    }
    renderBlobs();
  });

  let last = performance.now() * 0.001;
  const tick = (nowMs) => {
    requestAnimationFrame(tick);
    if (document.hidden) {
      last = nowMs * 0.001;
      return;
    }
    const now = nowMs * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - last));
    last = now;
    clock += dt;

    for (const b of blobs) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < margin) {
        b.x = margin;
        b.vx = Math.abs(b.vx);
      } else if (b.x > w - margin) {
        b.x = w - margin;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < margin) {
        b.y = margin;
        b.vy = Math.abs(b.vy);
      } else if (b.y > h - margin) {
        b.y = h - margin;
        b.vy = -Math.abs(b.vy);
      }
    }

    for (let i = 0; i < blobs.length; i++) {
      for (let j = i + 1; j < blobs.length; j++) {
        const a = blobs[i];
        const b = blobs[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < 210) {
          const push = ((210 - dist) / 210) * 28 * dt;
          const nx = dx / dist;
          const ny = dy / dist;
          a.vx -= nx * push;
          a.vy -= ny * push;
          b.vx += nx * push;
          b.vy += ny * push;
        }
      }
    }

    for (const b of blobs) {
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > b.baseSpeed) {
        const damped = Math.max(b.baseSpeed, spd * Math.exp(-2.8 * dt));
        const s = damped / spd;
        b.vx *= s;
        b.vy *= s;
      } else if (spd > 0.01 && spd < b.baseSpeed * 0.6) {
        const boosted = Math.min(b.baseSpeed, spd + b.baseSpeed * 0.8 * dt);
        const s = boosted / spd;
        b.vx *= s;
        b.vy *= s;
      } else if (spd <= 0.01) {
        b.vx = b.baseSpeed * 0.7;
        b.vy = b.baseSpeed * 0.7;
      }
    }

    renderBlobs();
  };
  requestAnimationFrame(tick);
}

initResumeBlobs();
initBg3D();
initAudio();
bindMailLinks();
