import { getLandmarker, warmPilot } from '../pilot-engine.js';

const MIRROR_X = -1;

export function mount(el) {
  const noteEl = el.querySelector('.w-note');

  const root = document.createElement('div');
  root.className = 'pilot-widget';
  root.innerHTML = `
    <style>
      .pilot-widget { display: flex; flex-direction: column; gap: 12px; }
      .pilot-arena {
        position: relative;
        height: 400px;
        border-radius: 12px;
        border: 1px solid rgba(198,244,50,0.3);
        background: radial-gradient(circle at 20% 20%, rgba(198,244,50,0.12), transparent 55%), #090C18;
        overflow: hidden;
        user-select: none;
        touch-action: none;
      }
      .pilot-target {
        position: absolute;
        padding: 10px 15px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.24);
        background: rgba(255,255,255,0.06);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.8rem;
        font-weight: 600;
        transition: border-color .15s, background-color .15s, transform .15s;
      }
      .pilot-target.is-hit {
        border-color: #C6F432;
        background: rgba(198,244,50,0.25);
        transform: scale(1.04);
      }
      .pilot-drag-card {
        position: absolute;
        width: 196px;
        padding: 13px 15px;
        border-radius: 10px;
        border: 1.5px dashed #5AC8FA;
        background: rgba(90,200,250,0.12);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.78rem;
        line-height: 1.45;
      }
      .pilot-drag-card.is-dragging {
        border-style: solid;
        border-color: #C6F432;
        background: rgba(198,244,50,0.22);
      }
      .pilot-pip {
        position: absolute;
        right: 14px;
        bottom: 14px;
        width: 150px;
        height: 112px;
        border-radius: 10px;
        border: 1px solid rgba(245,242,235,0.24);
        background: #05060C;
        overflow: hidden;
        display: none;
      }
      .pilot-pip.is-live { display: block; }
      .pilot-pip video {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transform: scaleX(-1);
      }
      .pilot-cursor {
        position: absolute;
        width: 24px;
        height: 24px;
        margin: -12px 0 0 -12px;
        border-radius: 50%;
        border: 2px solid #C6F432;
        background: rgba(198,244,50,0.22);
        box-shadow: 0 0 12px rgba(198,244,50,0.75);
        pointer-events: none;
        transition: transform .08s, border-color .12s;
      }
      .pilot-cursor.is-wink {
        transform: scale(0.65);
        border-color: #FF5A36;
        background: rgba(255,90,54,0.45);
      }
      .pilot-cursor.is-drag {
        border-color: #5AC8FA;
        background: rgba(90,200,250,0.35);
      }
      .pilot-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 8px;
        background: rgba(255,255,255,0.05);
        font-family: var(--font-mono);
        font-size: 0.75rem;
      }
      .pilot-voice-badge {
        color: #C8C4D8;
        font-size: 0.72rem;
      }
      .pilot-fallback-recenter { display: none; }
      .pilot-fallback-recenter.is-shown { display: inline-flex; }
      @media (max-width: 560px) {
        .pilot-arena { height: 300px; }
        .pilot-pip { width: 112px; height: 84px; }
      }
    </style>

    <div class="pilot-arena" role="application" aria-label="Pilot in-browser head-tracking and wink demo">
      <button type="button" class="pilot-target" data-role="a" style="left:22px;top:24px;">Target A (0)</button>
      <button type="button" class="pilot-target" data-role="b" style="left:22px;top:42%;">Target B (0)</button>
      <button type="button" class="pilot-target" data-role="c" style="left:22px;bottom:24px;">Target C (0)</button>
      <div class="pilot-drag-card" style="right:28px;top:36px;">Hold right eye closed (~0.5s) over me &amp; move head to drag</div>
      <div class="pilot-pip">
        <video playsinline muted autoplay></video>
      </div>
      <div class="pilot-cursor" style="left:50%;top:50%;" aria-hidden="true"></div>
    </div>

    <div class="pilot-bar">
      <div class="w-controls">
        <button type="button" class="w-btn is-active" data-pilot-toggle>Start Camera Demo</button>
        <button type="button" class="w-btn pilot-fallback-recenter" data-pilot-recenter>Recenter</button>
      </div>
      <span class="pilot-voice-badge" data-pilot-status role="status" aria-live="polite" aria-atomic="true">Loading tracker…</span>
    </div>
  `;

  if (noteEl) noteEl.after(root);
  else el.append(root);

  const arena = root.querySelector('.pilot-arena');
  const pip = root.querySelector('.pilot-pip');
  const video = root.querySelector('video');
  const cursorEl = root.querySelector('.pilot-cursor');
  const toggleBtn = root.querySelector('[data-pilot-toggle]');
  const recenterFallbackBtn = root.querySelector('[data-pilot-recenter]');
  const statusEl = root.querySelector('[data-pilot-status]');
  const dragCard = root.querySelector('.pilot-drag-card');
  const targets = [...root.querySelectorAll('.pilot-target')];
  const counts = { a: 0, b: 0, c: 0 };

  let running = false;
  let stream = null;
  let landmarker = null;
  let recognition = null;
  let speechBlocked = false;
  let rafId = 0;
  let isVisible = true;
  let trackerReady = false;

  let centerYaw = 0;
  let centerPitch = 0;
  let lastRawYaw = 0;
  let lastRawPitch = 0;
  let curX = 0.5;
  let curY = 0.5;
  let freezeUntil = 0;

  let leftClosedFrames = 0;
  let leftReopened = true;

  let rightClosedSince = null;
  let rightOpenFrames = 0;
  let dragging = false;
  let dragCardOffsetX = 0;
  let dragCardOffsetY = 0;
  let dragPoseBiasX = 0;
  let dragPoseBiasY = 0;

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  // Track background warm-up status without touching camera/mic
  if (!navigator.webdriver) {
    warmPilot()
      .then(() => {
        trackerReady = true;
        if (!running) setStatus('Tracker ready — click Start Camera Demo');
      })
      .catch(() => {
        if (!running) setStatus('Camera off — click Start Camera Demo');
      });
  } else {
    setStatus('Camera off — click Start Camera Demo');
  }

  function clickTargetAt(normX, normY) {
    const ar = arena.getBoundingClientRect();
    const cx = ar.left + normX * ar.width;
    const cy = ar.top + normY * ar.height;
    for (const btn of targets) {
      const r = btn.getBoundingClientRect();
      if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
        const key = btn.dataset.role;
        counts[key] += 1;
        btn.textContent = `Target ${key.toUpperCase()} (${counts[key]})`;
        btn.classList.add('is-hit');
        setTimeout(() => btn.classList.remove('is-hit'), 260);
        setStatus(`Left wink clicked Target ${key.toUpperCase()}`);
        return true;
      }
    }
    return false;
  }

  targets.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.role;
      counts[key] += 1;
      btn.textContent = `Target ${key.toUpperCase()} (${counts[key]})`;
      btn.classList.add('is-hit');
      setTimeout(() => btn.classList.remove('is-hit'), 240);
    });
  });

  function recenter() {
    centerYaw = lastRawYaw;
    centerPitch = lastRawPitch;
    curX = 0.5;
    curY = 0.5;
    dragPoseBiasX = 0;
    dragPoseBiasY = 0;
    cursorEl.style.left = '50%';
    cursorEl.style.top = '50%';
    setStatus('Recentered to center · Say "recenter" or "stop" anytime');
  }

  recenterFallbackBtn?.addEventListener('click', recenter);

  function startSpeechRecenterOnly() {
    speechBlocked = false;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      recenterFallbackBtn?.classList.add('is-shown');
      return false;
    }
    try {
      recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript?.toLowerCase() || '';
          if (/\bstop\b/i.test(transcript)) {
            if (running) {
              stopDemo('Stopped via voice command — click Start Camera Demo');
            }
            return;
          }
          if (transcript.includes('recenter') || transcript.includes('re-center')) {
            recenter();
          }
        }
      };
      recognition.onerror = (event) => {
        if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event?.error)) {
          speechBlocked = true;
          if (recognition) {
            try { recognition.stop(); } catch { /* ignore */ }
            recognition = null;
          }
        }
        recenterFallbackBtn?.classList.add('is-shown');
      };
      recognition.onend = () => {
        if (running && !speechBlocked && recognition) {
          try { recognition.start(); } catch { /* ignore */ }
        }
      };
      recognition.start();
      return true;
    } catch {
      recenterFallbackBtn?.classList.add('is-shown');
      return false;
    }
  }

  function extractHeadAngles(res) {
    const mat = res.facialTransformationMatrixes?.[0]?.data;
    if (mat && mat.length >= 16) {
      const yaw = Math.atan2(mat[8], mat[10]);
      const pitch = Math.asin(-Math.max(-1, Math.min(1, mat[9])));
      return { yaw, pitch };
    }
    const lm = res.faceLandmarks?.[0];
    if (!lm) return null;
    const nose = lm[1];
    const leftEye = lm[33];
    const rightEye = lm[263];
    const eyeMidX = (leftEye.x + rightEye.x) * 0.5;
    const eyeMidY = (leftEye.y + rightEye.y) * 0.5;
    return {
      yaw: (nose.x - eyeMidX) * -3.5,
      pitch: (nose.y - eyeMidY) * 2.8,
    };
  }

  function processFrame(now) {
    if (!running || !isVisible || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(processFrame);
    if (!landmarker || video.readyState < 2) return;

    const res = landmarker.detectForVideo(video, now);
    const angles = extractHeadAngles(res);
    const cats = res.faceBlendshapes?.[0]?.categories;
    if (!angles || !cats) return;

    lastRawYaw = angles.yaw;
    lastRawPitch = angles.pitch;

    const bs = {};
    for (const c of cats) bs[c.categoryName] = c.score;
    const bl = bs.eyeBlinkLeft ?? 0;
    const br = bs.eyeBlinkRight ?? 0;

    if (dragging) {
      if (br < 0.32) {
        rightOpenFrames += 1;
        if (rightOpenFrames >= 3) {
          dragging = false;
          rightClosedSince = null;
          dragPoseBiasX = 0;
          dragPoseBiasY = 0;
          dragCard.classList.remove('is-dragging');
          cursorEl.classList.remove('is-drag');
          setStatus('Dropped card · Tracking active');
        }
      } else {
        rightOpenFrames = 0;
      }
    } else {
      const rightCond = br >= 0.50 && bl <= 0.40 && (br - bl) >= 0.20;
      if (rightCond) {
        if (rightClosedSince === null) rightClosedSince = now;
        if (now - rightClosedSince >= 500) {
          const ar = arena.getBoundingClientRect();
          const dr = dragCard.getBoundingClientRect();
          const cx = ar.left + curX * ar.width;
          const cy = ar.top + curY * ar.height;
          if (cx >= dr.left && cx <= dr.right && cy >= dr.top && cy <= dr.bottom) {
            dragging = true;
            rightOpenFrames = 0;
            dragCardOffsetX = cx - dr.left;
            dragCardOffsetY = cy - dr.top;
            const rawTargetX = Math.max(0.03, Math.min(0.97, 0.5 + MIRROR_X * (lastRawYaw - centerYaw) * 2.2));
            const rawTargetY = Math.max(0.05, Math.min(0.95, 0.5 + (lastRawPitch - centerPitch) * 2.4));
            dragPoseBiasX = curX - rawTargetX;
            dragPoseBiasY = curY - rawTargetY;
            dragCard.classList.add('is-dragging');
            cursorEl.classList.add('is-drag');
            setStatus('Right-eye drag active — move head, open right eye to drop');
          }
        }
      } else {
        rightClosedSince = null;
      }
    }

    if (!dragging) {
      const leftCond = bl >= 0.50 && br <= 0.40 && (bl - br) >= 0.20;
      if (leftCond) {
        freezeUntil = now + 110;
        leftClosedFrames += 1;
        cursorEl.classList.add('is-wink');
        if (leftReopened && leftClosedFrames >= 3) {
          leftReopened = false;
          clickTargetAt(curX, curY);
        }
      } else {
        leftClosedFrames = 0;
        leftReopened = true;
        cursorEl.classList.remove('is-wink');
      }
    }

    if (dragging || now >= freezeUntil) {
      const targetX = Math.max(
        0.03,
        Math.min(0.97, 0.5 + MIRROR_X * (lastRawYaw - centerYaw) * 2.2 + (dragging ? dragPoseBiasX : 0)),
      );
      const targetY = Math.max(
        0.05,
        Math.min(0.95, 0.5 + (lastRawPitch - centerPitch) * 2.4 + (dragging ? dragPoseBiasY : 0)),
      );
      curX += (targetX - curX) * 0.24;
      curY += (targetY - curY) * 0.24;
      cursorEl.style.left = `${(curX * 100).toFixed(1)}%`;
      cursorEl.style.top = `${(curY * 100).toFixed(1)}%`;

      if (dragging) {
        const ar = arena.getBoundingClientRect();
        const nextLeft = Math.max(8, Math.min(ar.width - dragCard.offsetWidth - 8, curX * ar.width - dragCardOffsetX));
        const nextTop = Math.max(8, Math.min(ar.height - dragCard.offsetHeight - 8, curY * ar.height - dragCardOffsetY));
        dragCard.style.left = `${nextLeft.toFixed(1)}px`;
        dragCard.style.top = `${nextTop.toFixed(1)}px`;
      }
    }
  }

  async function startDemo() {
    toggleBtn.disabled = true;
    toggleBtn.setAttribute('aria-busy', 'true');
    setStatus(trackerReady ? 'Starting camera…' : 'Loading face tracker…');
    try {
      landmarker = await getLandmarker();
      trackerReady = true;
      setStatus('Starting camera…');

      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: 'user' },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();

      running = true;
      pip.classList.add('is-live');
      toggleBtn.textContent = 'Stop Camera';

      const voiceActive = startSpeechRecenterOnly();
      setStatus(voiceActive ? 'Tracking live · Say "recenter" or "stop" anytime (or click Recenter)' : 'Tracking live · Click Recenter if needed');
      rafId = requestAnimationFrame(processFrame);
    } catch (err) {
      running = false;
      toggleBtn.textContent = 'Start Camera Demo';
      setStatus(`Camera unavailable: ${err?.message || 'permission denied'}`);
    } finally {
      toggleBtn.disabled = false;
      toggleBtn.removeAttribute('aria-busy');
    }
  }

  function stopDemo(customStatus) {
    running = false;
    dragging = false;
    speechBlocked = true;
    dragCard.classList.remove('is-dragging');
    cursorEl.classList.remove('is-drag', 'is-wink');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    try { video.pause(); } catch { /* ignore */ }
    video.srcObject = null;
    if (recognition) {
      try { recognition.stop(); } catch { /* ignore */ }
      recognition = null;
    }
    pip.classList.remove('is-live');
    recenterFallbackBtn?.classList.remove('is-shown');
    toggleBtn.textContent = 'Start Camera Demo';
    setStatus(customStatus || (trackerReady ? 'Tracker ready — click Start Camera Demo' : 'Camera off — click Start Camera Demo'));
  }

  toggleBtn?.addEventListener('click', () => {
    if (running) stopDemo();
    else startDemo();
  });

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0]?.isIntersecting ?? true;
    if (isVisible && running && !document.hidden && !rafId) {
      rafId = requestAnimationFrame(processFrame);
    }
  });
  observer.observe(arena);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isVisible && running && !rafId) {
      rafId = requestAnimationFrame(processFrame);
    }
  });
}
