export function mount(el) {
  const noteEl = el.querySelector('.w-note');
  const root = document.createElement('div');
  root.className = 'nn-widget';
  root.innerHTML = `
    <style>
      .nn-widget { display: flex; flex-direction: column; gap: 14px; }
      .nn-sliders {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 8px;
      }
      .nn-slider {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.04);
        font-family: var(--font-mono);
        font-size: 0.74rem;
      }
      .nn-slider input { width: 100%; accent-color: #FF7A3D; }
      .nn-graph {
        position: relative;
        padding: 16px;
        border-radius: 14px;
        border: 1px solid rgba(255,122,61,0.38);
        background: #140805;
        overflow: hidden;
      }
      .nn-svg { width: 100%; height: auto; display: block; }
      .nn-edge {
        stroke: rgba(245,242,235,0.34);
        stroke-width: 2.5;
        fill: none;
        transition: stroke .25s, stroke-width .25s;
      }
      .nn-edge.is-backward {
        stroke: #FF7A3D;
        stroke-width: 4;
        stroke-dasharray: 8 5;
      }
      .nn-node rect {
        fill: #26110B;
        stroke: rgba(245,242,235,0.28);
        stroke-width: 1.8;
      }
      .nn-node.is-active rect { stroke: #C6F432; stroke-width: 2.2; }
      .nn-node text {
        fill: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 14px;
        font-weight: 600;
      }
      .nn-op-label {
        fill: #C8C4D8 !important;
        font-size: 12px !important;
        font-weight: 500 !important;
      }
      .nn-grad-text { fill: #FF8F5C !important; font-size: 12.5px !important; font-weight: 700 !important; }
      .nn-grads {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.78rem;
      }
      .nn-grad-pill {
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(255,122,61,0.14);
        border: 1px solid rgba(255,122,61,0.34);
      }
      @media (max-width: 680px) {
        .nn-sliders { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .nn-grads { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
    </style>

    <div class="nn-sliders">
      <label class="nn-slider"><span>w = <strong data-val="w">0.60</strong></span><input type="range" min="-2" max="2" step="0.05" value="0.6" data-param="w"></label>
      <label class="nn-slider"><span>x = <strong data-val="x">1.20</strong></span><input type="range" min="-2" max="2" step="0.05" value="1.2" data-param="x"></label>
      <label class="nn-slider"><span>b = <strong data-val="b">-0.30</strong></span><input type="range" min="-2" max="2" step="0.05" value="-0.3" data-param="b"></label>
      <label class="nn-slider"><span>t = <strong data-val="t">0.85</strong></span><input type="range" min="0" max="1" step="0.05" value="0.85" data-param="t"></label>
      <label class="nn-slider"><span>lr = <strong data-val="lr">0.50</strong></span><input type="range" min="0.05" max="1.5" step="0.05" value="0.5" data-param="lr"></label>
    </div>

    <div class="nn-graph">
      <svg class="nn-svg" viewBox="0 0 660 250" aria-label="Autograd computation graph">
        <defs>
          <marker id="nn-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(245,242,235,0.45)" />
          </marker>
        </defs>

        <path class="nn-edge" data-edge="1" d="M124 44 L182 115" marker-end="url(#nn-arrow)" />
        <path class="nn-edge" data-edge="1" d="M124 125 L182 125" marker-end="url(#nn-arrow)" />
        <path class="nn-edge" data-edge="2" d="M124 206 L182 135" marker-end="url(#nn-arrow)" />
        <path class="nn-edge" data-edge="3" d="M324 125 L356 125" marker-end="url(#nn-arrow)" />
        <path class="nn-edge" data-edge="4" d="M494 125 L524 125" marker-end="url(#nn-arrow)" />

        <g class="nn-node" transform="translate(14,12)">
          <rect width="110" height="62" rx="10"/>
          <text class="nn-op-label" x="14" y="24">weight w</text>
          <text x="14" y="48" data-node="w">1.50</text>
        </g>
        <g class="nn-node" transform="translate(14,94)">
          <rect width="110" height="62" rx="10"/>
          <text class="nn-op-label" x="14" y="24">input x</text>
          <text x="14" y="48" data-node="x">1.20</text>
        </g>
        <g class="nn-node" transform="translate(14,176)">
          <rect width="110" height="62" rx="10"/>
          <text class="nn-op-label" x="14" y="24">bias b</text>
          <text x="14" y="48" data-node="b">-0.30</text>
        </g>

        <g class="nn-node" transform="translate(184,86)">
          <rect width="140" height="78" rx="10"/>
          <text class="nn-op-label" x="14" y="23">z = w·x + b</text>
          <text x="14" y="46" data-node="z">1.50</text>
          <text class="nn-grad-text" x="14" y="67" data-grad="dz">∂z: -1.80</text>
        </g>

        <g class="nn-node" transform="translate(358,86)">
          <rect width="136" height="78" rx="10"/>
          <text class="nn-op-label" x="14" y="23">y = sigmoid(z)</text>
          <text x="14" y="46" data-node="y">0.60</text>
          <text class="nn-grad-text" x="14" y="67" data-grad="dy">∂y: -0.49</text>
        </g>

        <g class="nn-node is-active" transform="translate(526,86)">
          <rect width="122" height="78" rx="10"/>
          <text class="nn-op-label" x="14" y="23">L = (y - t)²</text>
          <text x="14" y="46" data-node="loss">0.810</text>
          <text class="nn-grad-text" x="14" y="67">∂L: 1.00</text>
        </g>
      </svg>
    </div>

    <div class="w-controls">
      <button type="button" class="w-btn" data-action="backward">Backward Pass ←</button>
      <button type="button" class="w-btn is-active" data-action="step">Step SGD (update w, b)</button>
      <button type="button" class="w-btn" data-action="reset">Reset</button>
    </div>

    <div class="nn-grads">
      <div class="nn-grad-pill">∂L/∂w: <strong data-out="dw">0.000</strong></div>
      <div class="nn-grad-pill">∂L/∂x: <strong data-out="dx">0.000</strong></div>
      <div class="nn-grad-pill">∂L/∂b: <strong data-out="db">0.000</strong></div>
      <div class="nn-grad-pill">Step #: <strong data-out="steps">0</strong></div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const DEFAULT_STATE = { w: 0.6, x: 1.2, b: -0.3, t: 0.85, lr: 0.5, steps: 0 };
  const state = { ...DEFAULT_STATE };

  function compute() {
    const z = state.w * state.x + state.b;
    const y = 1 / (1 + Math.exp(-z));
    const diff = y - state.t;
    const loss = diff * diff;
    const dy = 2 * diff;
    const dz = dy * y * (1 - y);
    const dw = state.x * dz;
    const dx = state.w * dz;
    const db = dz;
    return { z, y, loss, dy, dz, dw, dx, db };
  }

  function render(showGradFlash = false) {
    const g = compute();
    ['w', 'x', 'b', 't', 'lr'].forEach((k) => {
      root.querySelector(`[data-val="${k}"]`).textContent = state[k].toFixed(2);
      const inp = root.querySelector(`[data-param="${k}"]`);
      if (inp) inp.value = String(state[k]);
    });

    root.querySelector('[data-node="w"]').textContent = state.w.toFixed(2);
    root.querySelector('[data-node="x"]').textContent = state.x.toFixed(2);
    root.querySelector('[data-node="b"]').textContent = state.b.toFixed(2);
    root.querySelector('[data-node="z"]').textContent = g.z.toFixed(2);
    root.querySelector('[data-node="y"]').textContent = g.y.toFixed(2);
    root.querySelector('[data-node="loss"]').textContent = g.loss.toFixed(3);

    root.querySelector('[data-grad="dz"]').textContent = `∂z: ${g.dz.toFixed(2)}`;
    root.querySelector('[data-grad="dy"]').textContent = `∂y: ${g.dy.toFixed(2)}`;
    root.querySelector('[data-out="dw"]').textContent = g.dw.toFixed(3);
    root.querySelector('[data-out="dx"]').textContent = g.dx.toFixed(3);
    root.querySelector('[data-out="db"]').textContent = g.db.toFixed(3);
    root.querySelector('[data-out="steps"]').textContent = String(state.steps);

    if (showGradFlash) {
      const edges = [...root.querySelectorAll('.nn-edge')];
      edges.forEach((edge) => edge.classList.add('is-backward'));
      setTimeout(() => edges.forEach((edge) => edge.classList.remove('is-backward')), 700);
    }
  }

  root.querySelectorAll('[data-param]').forEach((input) => {
    input.addEventListener('input', () => {
      state[input.dataset.param] = parseFloat(input.value);
      render(false);
    });
  });

  root.querySelector('[data-action="backward"]')?.addEventListener('click', () => render(true));
  root.querySelector('[data-action="step"]')?.addEventListener('click', () => {
    const g = compute();
    state.w = Math.max(-2, Math.min(2, state.w - state.lr * g.dw));
    state.b = Math.max(-2, Math.min(2, state.b - state.lr * g.db));
    state.steps += 1;
    render(true);
  });
  root.querySelector('[data-action="reset"]')?.addEventListener('click', () => {
    Object.assign(state, DEFAULT_STATE);
    render(false);
  });

  render(false);
}
