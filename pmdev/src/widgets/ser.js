const CORPUS = [
  { id: 'sky', title: 'Why the sky is blue', text: 'Air molecules scatter short blue wavelengths of sunlight more strongly than longer red wavelengths via Rayleigh scattering.' },
  { id: 'steam', title: 'Steam engines', text: 'Expanding steam pushes a piston or spins a turbine, converting thermal heat energy into mechanical work.' },
  { id: 'photo', title: 'Photosynthesis', text: 'Plants capture sunlight energy to convert water and carbon dioxide into glucose sugars while releasing oxygen.' },
  { id: 'moon', title: 'Phases of the Moon', text: 'As the Moon orbits Earth, observers see changing illuminated fractions of its sunlit hemisphere.' },
  { id: 'rrf', title: 'Reciprocal Rank Fusion', text: 'RRF merges ranked retrieval lists using 1 divided by k plus rank, combining dense semantic vectors with sparse BM25 keywords.' },
  { id: 'bm25', title: 'BM25 sparse retrieval', text: 'BM25 scores documents by exact term frequency saturation, inverse document frequency, and document length normalization.' },
  { id: 'qdrant', title: 'Vector quantization (INT8)', text: 'Scalar INT8 quantization compresses 32-bit float embeddings by 4x in Qdrant while preserving cosine similarity recall.' },
  { id: 'dxgi', title: 'DXGI Desktop Duplication', text: 'Windows DXGI Desktop Duplication captures GPU framebuffer textures at 60 FPS for low-latency screen streaming.' },
  { id: 'aes', title: 'AES-256-GCM', text: 'Authenticated encryption combines AES-256 CTR confidentiality with Galois message authentication tags to protect UDP packets.' },
  { id: 'rust', title: 'Rust ownership', text: 'Rust tracks memory ownership and borrowing at compile time without garbage collection pauses.' },
  { id: 'autograd', title: 'Reverse-mode autograd', text: 'Automatic differentiation records a computation tape in forward pass and propagates chain-rule gradients backward.' },
  { id: 'cielab', title: 'CIE Lab color space', text: 'CIE Lab separates lightness from color opponent channels so Euclidean distance approximates human perceptual difference.' },
  { id: 'heap', title: 'Binary priority heap', text: 'A binary heap maintains highest-priority item at index zero in O(log n) insert and extract time.' },
  { id: 'sm2', title: 'SM-2 spaced repetition', text: 'Spaced review schedules flashcards with growing intervals based on recall difficulty ratings.' },
  { id: 'whisper', title: 'Whisper speech recognition', text: 'Sequence-to-sequence transformer audio models transcribe microphone speech locally into text commands.' },
  { id: 'treemap', title: 'Squarified treemap', text: 'Treemaps recursively partition rectangles proportional to directory byte size so large folders stand out.' },
  { id: 'mcp', title: 'Model Context Protocol', text: 'MCP exposes structured search tools and local resources to AI clients over a typed JSON-RPC interface.' },
  { id: 'zeroth', title: 'Zeroth-order optimization', text: 'Zeroth-order methods estimate gradients using forward loss perturbations, saving activation memory during on-device training.' },
];

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from',
  'how', 'in', 'into', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'their',
  'this', 'to', 'via', 'was', 'what', 'when', 'where', 'which', 'while', 'who', 'why', 'with',
]);

const VEC_DIM = 1024;

function tokenize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function hashFeature(feat) {
  let h = 2166136261;
  for (let c = 0; c < feat.length; c++) {
    h ^= feat.charCodeAt(c);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % VEC_DIM;
}

function hashEmbed(text) {
  const vec = new Float32Array(VEC_DIM);
  const tokens = tokenize(text);
  tokens.forEach((tok) => {
    vec[hashFeature(`w:${tok}`)] += 2.0;
    for (let i = 0; i <= Math.max(0, tok.length - 4); i++) {
      vec[hashFeature(`g:${tok.slice(i, i + 4)}`)] += 0.6;
    }
  });
  let norm = 0;
  for (let i = 0; i < VEC_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < VEC_DIM; i++) vec[i] /= norm;
  return vec;
}

function cosine(a, b) {
  let s = 0;
  for (let i = 0; i < VEC_DIM; i++) s += a[i] * b[i];
  return s;
}

const INDEXED = CORPUS.map((doc) => {
  const full = `${doc.title} ${doc.text}`;
  const tokens = tokenize(full);
  const tf = new Map();
  tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
  return { ...doc, tokens, tf, vec: hashEmbed(full) };
});

export function mount(el) {
  const noteEl = el.querySelector('.w-note');
  const root = document.createElement('div');
  root.className = 'ser-widget';
  root.innerHTML = `
    <style>
      .ser-widget { display: flex; flex-direction: column; gap: 12px; color: #F5F2EB; }
      .ser-form { display: flex; gap: 8px; }
      .ser-input {
        flex: 1;
        min-height: 40px;
        padding: 8px 12px;
        border-radius: 8px;
        border: 1.5px solid rgba(255,90,54,0.45);
        background: rgba(10, 6, 8, 0.72);
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.82rem;
      }
      .ser-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .ser-col {
        padding: 10px;
        border-radius: 10px;
        border: 1px solid rgba(245,242,235,0.14);
        background: rgba(255,255,255,0.035);
      }
      .ser-col h4, .ser-fused h4 {
        margin: 0 0 8px;
        font-family: var(--font-mono);
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #FF785A;
      }
      .ser-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 0.78rem;
      }
      .ser-row {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 9px;
        border-radius: 6px;
        background: rgba(255,255,255,0.045);
        color: #F5F2EB;
      }
      .ser-row.is-empty { color: #A7A3B8; font-style: italic; }
      .ser-row span:last-child { font-family: var(--font-mono); font-size: 0.72rem; color: #C8C4D8; flex: none; }
      .ser-fused {
        padding: 12px;
        border-radius: 10px;
        border: 1.5px solid #FF5A36;
        background: rgba(255,90,54,0.08);
      }
      .ser-guardrail {
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid #FF5A36;
        background: rgba(255,90,54,0.16);
        font-family: var(--font-mono);
        font-size: 0.78rem;
        color: #FFD4CA;
      }
      @media (max-width: 560px) { .ser-cols { grid-template-columns: 1fr; } }
    </style>

    <form class="ser-form">
      <input class="ser-input" type="text" value="why is the sky blue" aria-label="Search toy knowledge corpus">
      <button type="submit" class="w-btn is-active">Search</button>
    </form>

    <div class="w-controls">
      <button type="button" class="w-btn" data-q="why is the sky blue">sky blue</button>
      <button type="button" class="w-btn" data-q="hybrid search rrf embeddings">RRF fusion</button>
      <button type="button" class="w-btn" data-q="zeroth order memory">zeroth-order</button>
      <button type="button" class="w-btn" data-q="quantum unicorn recipe">low confidence test</button>
    </div>

    <div class="ser-cols">
      <div class="ser-col">
        <h4>Dense (Token + 4-gram Cosine)</h4>
        <ol class="ser-list" data-list="dense"></ol>
      </div>
      <div class="ser-col">
        <h4>Sparse (BM25)</h4>
        <ol class="ser-list" data-list="bm25"></ol>
      </div>
    </div>

    <div class="ser-fused">
      <h4>RRF Fused &amp; Reranked (k = 60)</h4>
      <div data-fused-out></div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const form = root.querySelector('.ser-form');
  const input = root.querySelector('.ser-input');
  const denseList = root.querySelector('[data-list="dense"]');
  const bm25List = root.querySelector('[data-list="bm25"]');
  const fusedOut = root.querySelector('[data-fused-out]');

  function run(query) {
    const qTokens = tokenize(query);
    const qVec = hashEmbed(query);
    const N = INDEXED.length;
    const avgLen = INDEXED.reduce((s, d) => s + d.tokens.length, 0) / N;

    const denseRanked = INDEXED
      .map((doc) => ({ doc, score: qTokens.length ? cosine(qVec, doc.vec) : 0 }))
      .sort((a, b) => b.score - a.score);

    const bm25Ranked = INDEXED
      .map((doc) => {
        let s = 0;
        const k1 = 1.2;
        const b = 0.75;
        qTokens.forEach((qt) => {
          const tf = doc.tf.get(qt) || 0;
          if (!tf) return;
          const df = INDEXED.filter((d) => d.tf.has(qt)).length;
          const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
          s += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * doc.tokens.length) / avgLen)));
        });
        return { doc, score: s };
      })
      .sort((a, b) => b.score - a.score);

    const denseHits = denseRanked.filter((r) => r.score >= 0.15).slice(0, 4);
    denseList.innerHTML = denseHits.length
      ? denseHits.map((r, i) => `<li class="ser-row"><span>${i + 1}. ${r.doc.title}</span><span>${r.score.toFixed(2)}</span></li>`).join('')
      : '<li class="ser-row is-empty"><span>No semantic match</span><span>—</span></li>';

    const bm25Hits = bm25Ranked.filter((r) => r.score > 0).slice(0, 4);
    bm25List.innerHTML = bm25Hits.length
      ? bm25Hits.map((r, i) => `<li class="ser-row"><span>${i + 1}. ${r.doc.title}</span><span>${r.score.toFixed(2)}</span></li>`).join('')
      : '<li class="ser-row is-empty"><span>No keyword matches</span><span>—</span></li>';

    const bestBm25 = bm25Ranked[0]?.score || 0;
    const bestDense = denseRanked[0]?.score || 0;

    if (bestBm25 < 0.25 && bestDense < 0.28) {
      fusedOut.innerHTML = `<div class="ser-guardrail">Confidence threshold triggered (BM25 ${bestBm25.toFixed(2)}, Dense ${bestDense.toFixed(2)}). Refusing to answer without grounded citations.</div>`;
      return;
    }

    const rrfScores = new Map();
    const k = 60;
    denseRanked.forEach((r, idx) => {
      if (r.score >= 0.20) rrfScores.set(r.doc.id, (rrfScores.get(r.doc.id) || 0) + 1 / (k + idx + 1));
    });
    bm25Ranked.forEach((r, idx) => {
      if (r.score > 0.10) rrfScores.set(r.doc.id, (rrfScores.get(r.doc.id) || 0) + 1 / (k + idx + 1));
    });

    const fused = INDEXED
      .map((doc) => ({ doc, rrf: rrfScores.get(doc.id) || 0 }))
      .filter((x) => x.rrf > 0)
      .sort((a, b) => b.rrf - a.rrf)
      .slice(0, 3);

    fusedOut.innerHTML = `
      <ol class="ser-list">
        ${fused
          .map(
            (r, i) =>
              `<li class="ser-row"><span><strong>${i + 1}. ${r.doc.title}</strong> — ${r.doc.text}</span><span>RRF ${r.rrf.toFixed(4)}</span></li>`,
          )
          .join('')}
      </ol>
    `;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run(input.value);
  });

  root.querySelectorAll('[data-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.q;
      run(btn.dataset.q);
    });
  });

  run(input.value);
}
