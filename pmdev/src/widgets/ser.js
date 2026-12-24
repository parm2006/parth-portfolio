const CORPUS = [
  { id: 'scicomp', title: 'Scientific Computing', cat: 'Numerical Methods', text: 'Uses numerical linear algebra, finite-difference solvers, Monte Carlo methods, and high-throughput C++/Rust/GPU arrays to simulate physical and statistical systems.' },
  { id: 'linalg', title: 'Numerical Linear Algebra', cat: 'Applied Math', text: 'Computes matrix decompositions (LU, QR, SVD) and sparse iterative solvers stably in floating-point arithmetic without blowing up rounding error.' },
  { id: 'findiff', title: 'Finite-Difference Gradient Verification', cat: 'Scientific Computing', text: 'Approximates partial derivatives via central perturbations (f(x+ε)−f(x−ε))/(2ε) to verify analytic reverse-mode backpropagation gradients.' },
  { id: 'cuda', title: 'GPU & SIMD Parallelism', cat: 'Systems', text: 'Executes thousands of arithmetic threads across tensor cores or AVX/NEON vector lanes, shifting dense matrix workloads from memory-bound to compute-bound.' },
  { id: 'blackholes', title: 'Black Holes & Event Horizons', cat: 'Astrophysics', text: 'Compact regions of spacetime where gravitational curvature prevents light or matter inside the Schwarzschild radius from escaping.' },
  { id: 'relativity', title: 'General Relativity', cat: 'Physics', text: 'Describes gravity not as an invisible force at a distance, but as four-dimensional spacetime curvature shaped by mass and energy.' },
  { id: 'quantum', title: 'Quantum Mechanics', cat: 'Physics', text: 'Models atomic-scale systems via complex probability wavefunctions governed by the Schrödinger equation and discrete energy eigenstates.' },
  { id: 'gravity', title: 'Orbital Mechanics & Gravity', cat: 'Physics', text: 'Balances tangential orbital velocity against inverse-square gravitational acceleration so satellites and planets trace closed conic ellipses.' },
  { id: 'sky', title: 'Rayleigh Scattering (Why the Sky Is Blue)', cat: 'Optics', text: 'Atmospheric nitrogen and oxygen molecules scatter shorter blue sunlight wavelengths roughly 10× more strongly than longer red wavelengths.' },
  { id: 'moon', title: 'Phases of the Moon', cat: 'Astronomy', text: 'As the Moon orbits Earth every 29.5 days, observers view varying fractions of its sunlit lunar hemisphere.' },
  { id: 'photo', title: 'Photosynthesis', cat: 'Biology', text: 'Chloroplasts absorb photon energy to split water molecules and fix atmospheric carbon dioxide into glucose while releasing oxygen.' },
  { id: 'crispr', title: 'CRISPR-Cas9 Gene Editing', cat: 'Molecular Biology', text: 'Pairs a programmable RNA guide sequence with Cas9 endonuclease to slice and edit targeted genomic DNA loci.' },
  { id: 'thermo', title: 'Thermodynamics & Entropy', cat: 'Physics', text: 'Governs heat transfer, reversible work, and the statistical second law that isolated systems evolve toward higher microstate entropy.' },
  { id: 'em', title: 'Maxwell Equations & Electromagnetism', cat: 'Physics', text: 'Unifies electric fields, magnetic curl, and electromagnetic radiation traveling through vacuum at the speed of light.' },
  { id: 'nn', title: 'Neural Networks & Backpropagation', cat: 'Machine Learning', text: 'Records differentiable forward tensor operations on a computation tape and propagates chain-rule gradients backward to update weights.' },
  { id: 'transformers', title: 'Transformers & Self-Attention', cat: 'Machine Learning', text: 'Computes scaled dot-product attention QKᵀ/√d across all sequence tokens in parallel, replacing sequential recurrence bottlenecks.' },
  { id: 'ptq', title: 'Post-Training Quantization (PTQ)', cat: 'ML Systems', text: 'Maps 16-bit and 32-bit neural network weights to compact INT8 or INT4 formats to reduce memory bandwidth and accelerate inference.' },
  { id: 'rag', title: 'Retrieval-Augmented Generation (RAG)', cat: 'Information Retrieval', text: 'Grounds language models in verified source passages by retrieving top-ranked document chunks before generating cited answers.' },
  { id: 'bm25', title: 'BM25 & Reciprocal Rank Fusion', cat: 'Search', text: 'Fuses exact-term BM25 scores with dense semantic cosine rankings via 1/(k+rank) so keyword precision and semantic recall reinforce each other.' },
  { id: 'qdrant', title: 'Scalar INT8 Vector Quantization', cat: 'Vector Databases', text: 'Compresses 32-bit float embeddings to 8-bit integers, cutting RAM footprints 4× (1,536 B to 384 B/vector) with minimal retrieval loss.' },
  { id: 'rust', title: 'Rust Ownership & Borrow Checker', cat: 'Systems Languages', text: 'Tracks memory lifetimes and exclusive mutability statically at compile time, preventing use-after-free and data races with zero garbage collector.' },
  { id: 'cpp23', title: 'Modern C++ & RAII', cat: 'Systems Languages', text: 'Deterministic resource lifetimes, spans, and zero-overhead abstractions for real-time graphics pipelines and native OS hooks.' },
  { id: 'llvm', title: 'Compilers & LLVM IR Optimization', cat: 'Compilers', text: 'Lowers high-level ASTs into Static Single Assignment form for dead-code elimination, loop unrolling, and target machine vectorization.' },
  { id: 'vmem', title: 'Operating Systems & Virtual Memory', cat: 'Systems', text: 'Maps per-process virtual address spaces onto physical DRAM pages via hardware page tables and TLB translation caches.' },
  { id: 'ntfs', title: 'NTFS Master File Table ($MFT)', cat: 'Storage', text: 'Stores Windows file metadata, B-tree directory indexes, and security ACL descriptors inside structured $MFT records on disk.' },
  { id: 'udp', title: 'TCP vs. UDP & Real-Time Framing', cat: 'Networking', text: 'UDP skips head-of-line blocking and slow-start stalls so 60 FPS video and KVM input stay sub-millisecond with application-level framing.' },
  { id: 'aes', title: 'AES-256-GCM Authenticated Encryption', cat: 'Security', text: 'Pairs 256-bit AES CTR encryption with Galois field authentication tags per packet to prevent tampering or eavesdropping.' },
  { id: 'dxgi', title: 'DXGI Desktop Duplication', cat: 'Graphics', text: 'Reads dirty desktop rectangles directly out of the Windows GPU compositor framebuffer without slow CPU screen scraping.' },
  { id: 'whisper', title: 'Whisper Speech Recognition', cat: 'Speech AI', text: 'Encoder-decoder transformer operating on log-Mel spectrograms for multilingual offline automatic speech transcription.' },
  { id: 'euro', title: '1-Euro Low-Latency Filter', cat: 'Signal Processing', text: 'Dynamically adapts cutoff frequency with pointer velocity so stationary gaze/cursor stays jitter-free while fast motion responds immediately.' },
  { id: 'cielab', title: 'CIE Lab Perceptual Color Space', cat: 'Color Science', text: 'Transforms non-linear sRGB pixels into uniform lightness L* and opponent channels (a*, b*) where Euclidean ΔE matches human vision.' },
  { id: 'heap', title: 'Binary Priority Heap & O(log n) Updates', cat: 'Algorithms', text: 'Maintains max/min ordering in a cache-friendly contiguous array for fast task scheduling and shortest-path frontiers.' },
  { id: 'dijkstra', title: 'Graph Traversal & Shortest Paths', cat: 'Algorithms', text: 'Explores weighted digraph edges using min-heaps to compute minimum-cost network routes without revisiting settled vertices.' },
  { id: 'sm2', title: 'SM-2 Spaced Repetition', cat: 'Cognitive Science', text: 'Schedules flashcard intervals exponentially using ease factors adjusted by active recall quality.' },
  { id: 'btree', title: 'PostgreSQL B-Tree & HNSW Indexes', cat: 'Databases', text: 'Organizes sorted keys on 8 KiB disk pages or navigable small-world graphs for logarithmic lookup latency.' },
  { id: 'consensus', title: 'Distributed Consensus (Raft & Paxos)', cat: 'Distributed Systems', text: 'Ensures replicated state machines agree on a single log order despite node crashes or network partitions.' },
  { id: 'mcp', title: 'Model Context Protocol (MCP)', cat: 'AI Tooling', text: 'Standardizes typed JSON-RPC interfaces connecting external databases, local files, and retrieval engines directly to agents.' },
  { id: 'wasm', title: 'WebAssembly (WASM) Near-Native Execution', cat: 'Web Systems', text: 'Compiles Rust/C++ into portable stack-based binary bytecode verified and JIT-compiled by the browser at native speeds.' },
  { id: 'fft', title: 'Fast Fourier Transform (FFT)', cat: 'Signal Processing', text: 'Factorizes discrete Fourier transforms from O(n²) down to O(n log n) via divide-and-conquer butterfly stages.' },
  { id: 'info', title: 'Shannon Information Theory', cat: 'Math', text: 'Quantifies expected message entropy −∑p log₂p, setting hard fundamental limits on lossless compression and noisy channel capacity.' },
  { id: 'bayes', title: 'Bayesian Inference & Posteriors', cat: 'Statistics', text: 'Updates prior parameter distributions multiplicatively via observed likelihoods to quantify prediction uncertainty.' },
  { id: 'montecarlo', title: 'Monte Carlo Integration', cat: 'Numerical Methods', text: 'Estimates high-dimensional expectations and physics integrals using repeated randomized sampling regardless of dimension count.' },
  { id: 'rl', title: 'Reinforcement Learning & Policy Gradients', cat: 'Machine Learning', text: 'Optimizes sequential action policies against scalar reward signals balancing exploration with value estimation.' },
  { id: 'diffusion', title: 'Denoising Diffusion Models', cat: 'Generative AI', text: 'Learns iterative score matching gradients to reverse Gaussian corruption schedules back into coherent signals and images.' },
  { id: 'lora', title: 'Low-Rank Adaptation (LoRA)', cat: 'ML Systems', text: 'Freezes pretrained transformer weights and trains compact low-rank A·B adapter matrices, slashing optimizer state footprint.' },
  { id: 'flashattn', title: 'Flash Attention (FlashAttention) & SRAM Tiling', cat: 'GPU Systems', text: 'Reorders flash attention softmax passes inside fast GPU on-chip SRAM to avoid materializing quadratic N×N matrices in HBM.' },
  { id: 'kvcache', title: 'Transformer KV Cache Management', cat: 'Inference Systems', text: 'Stores prior key and value tensors across autoregressive decoding steps, trading VRAM bandwidth for linear token latency.' },
  { id: 'fp16', title: 'IEEE-754 & Mixed-Precision Arithmetic', cat: 'Computer Architecture', text: 'Balances exponent dynamic range against mantissa precision across FP32, BF16, FP16, and INT8 tensor formats.' },
  { id: 'cache', title: 'CPU Cache Lines & Strided Locality', cat: 'Computer Architecture', text: 'Sequential strides saturate 64-byte L1 cache lines, whereas transposed row walks suffer cache misses and TLB thrashing.' },
  { id: 'tls', title: 'TLS 1.3 Handshake & Forward Secrecy', cat: 'Security', text: 'Establishes ephemeral Elliptic-Curve Diffie-Hellman session keys in 1 round trip so past traffic stays safe if certs leak.' },
  { id: 'climate', title: 'Radiative Forcing & Greenhouse Gases', cat: 'Earth Science', text: 'Polyatomic trace gases absorb outgoing infrared blackbody bands while transmitting incoming shortwave solar irradiance.' },
  { id: 'plates', title: 'Plate Tectonics & Subduction', cat: 'Geology', text: 'Convective mantle currents drive rigid lithospheric plates across Earth, forming mid-ocean ridges and deep ocean trenches.' },
  { id: 'supercond', title: 'Superconductivity & Cooper Pairs', cat: 'Condensed Matter', text: 'Below critical temperatures, lattice-coupled electron pairs flow with zero DC electrical resistance and expel magnetic flux.' },
  { id: 'fusion', title: 'Nuclear Fusion & Lawson Criterion', cat: 'Physics', text: 'Fuses light hydrogen isotopes under extreme plasma temperature and magnetic confinement to release binding energy Δmc².' },
  { id: 'evolution', title: 'Natural Selection & Population Genetics', cat: 'Biology', text: 'Differential survival shifts allele frequencies across generations, formalized quantitatively by Fisher and Wright-Fisher models.' },
  { id: 'antibiotics', title: 'Antibiotics & Bacterial Resistance', cat: 'Microbiology', text: 'Selective pressure enriches mutated ribosomal targets or beta-lactamase enzymes unless dosing eliminates persistent colonies.' },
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
  const full = `${doc.title} ${doc.title} ${doc.cat} ${doc.text}`;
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
      .ser-widget { display: flex; flex-direction: column; gap: 12px; color: #F5F2EB; min-width: 0; }
      .ser-term-shell {
        border-radius: 12px;
        border: 1px solid rgba(244, 201, 93, 0.34);
        background: rgba(18, 13, 5, 0.90);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .ser-term-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 12px;
        background: rgba(255, 255, 255, 0.04);
        border-bottom: 1px solid rgba(245, 242, 235, 0.1);
        font-family: var(--font-mono);
        font-size: 0.72rem;
        color: #C8C4D8;
      }
      .ser-dots { display: inline-flex; gap: 5px; }
      .ser-dots span { width: 8px; height: 8px; border-radius: 50%; background: rgba(245, 242, 235, 0.25); }
      .ser-dots span:nth-child(1) { background: rgba(244, 201, 93, 0.72); }
      .ser-dots span:nth-child(2) { background: rgba(244, 201, 93, 0.44); }
      .ser-dots span:nth-child(3) { background: rgba(244, 201, 93, 0.24); }
      .ser-term-badge {
        padding: 2px 8px;
        border-radius: 999px;
        border: 1px solid rgba(244, 201, 93, 0.42);
        color: #F4C95D;
        font-size: 0.66rem;
      }
      .ser-term-body {
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ser-form {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px 6px 11px;
        border-radius: 9px;
        border: 1.5px solid rgba(244, 201, 93, 0.44);
        background: rgba(10, 8, 3, 0.82);
      }
      .ser-form:focus-within {
        border-color: rgba(244, 201, 93, 0.88);
      }
      .ser-prompt {
        font-family: var(--font-mono);
        font-size: 0.76rem;
        color: #C6F432;
        white-space: nowrap;
      }
      .ser-input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        color: #F5F2EB;
        font-family: var(--font-mono);
        font-size: 0.8rem;
      }
      .ser-input:focus-visible {
        outline: 2px solid #F4C95D;
        outline-offset: 2px;
        border-radius: 4px;
      }
      .ser-meta-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-family: var(--font-mono);
        font-size: 0.71rem;
        color: #C8C4D8;
      }
      .ser-thresh-wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .ser-thresh-wrap input { width: 96px; height: 28px; cursor: pointer; accent-color: #F4C95D; }
      .ser-out-box {
        padding: 11px 12px;
        border-radius: 9px;
        border: 1px solid rgba(245, 242, 235, 0.14);
        background: rgba(255, 255, 255, 0.03);
        font-family: var(--font-mono);
      }
      .ser-out-hdr {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
        font-size: 0.68rem;
        color: #F4C95D;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .ser-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 0.78rem;
        font-family: var(--font-body, sans-serif);
      }
      .ser-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 7px;
        background: rgba(255, 255, 255, 0.04);
        color: #F5F2EB;
        line-height: 1.45;
      }
      .ser-row-cat {
        display: inline-block;
        margin-left: 6px;
        font-family: var(--font-mono);
        font-size: 0.66rem;
        color: #EED07C;
      }
      .ser-row-score {
        font-family: var(--font-mono);
        font-size: 0.7rem;
        color: #C6F432;
        white-space: nowrap;
        flex: none;
      }
      .ser-guardrail {
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid #FF5A36;
        background: rgba(255, 90, 54, 0.16);
        font-family: var(--font-mono);
        font-size: 0.76rem;
        color: #FFD4CA;
        line-height: 1.45;
      }
    </style>

    <div class="ser-term-shell">
      <div class="ser-term-bar">
        <span class="ser-dots" aria-hidden="true"><span></span><span></span><span></span></span>
        <span>ser@wiki — science &amp; CS</span>
        <span class="ser-term-badge">Precomputed ${CORPUS.length}-topic simulator</span>
      </div>

      <div class="ser-term-body">
        <form class="ser-form">
          <span class="ser-prompt">ser ask</span>
          <input class="ser-input" type="text" value="scientific computing" aria-label="Query SER scientific knowledge base">
          <button type="submit" class="w-btn is-active">Run ↵</button>
        </form>

        <div class="w-controls">
          <button type="button" class="w-btn" data-q="scientific computing">scientific computing</button>
          <button type="button" class="w-btn" data-q="why is the sky blue">why is the sky blue</button>
          <button type="button" class="w-btn" data-q="black holes">black holes</button>
          <button type="button" class="w-btn" data-q="flash attention">flash attention</button>
          <button type="button" class="w-btn" data-q="quantum computer">borderline (slider)</button>
          <button type="button" class="w-btn" data-q="quantum unicorn recipe">low confidence test</button>
        </div>

        <div class="ser-meta-bar">
          <label class="ser-thresh-wrap">
            <span>Confidence guardrail: <strong data-ser-thresh-val>0.65</strong></span>
            <input type="range" min="0.25" max="0.85" step="0.05" value="0.65" data-ser-thresh aria-label="Confidence guardrail threshold">
          </label>
          <span data-ser-timing>0.0 ms</span>
        </div>

        <div class="ser-out-box">
          <div class="ser-out-hdr">
            <span>SER Output</span>
            <span data-ser-hit-count role="status" aria-live="polite" aria-atomic="true">Grounded citations</span>
          </div>
          <div data-fused-out></div>
        </div>
      </div>
    </div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const form = root.querySelector('.ser-form');
  const input = root.querySelector('.ser-input');
  const fusedOut = root.querySelector('[data-fused-out]');
  const threshInp = root.querySelector('[data-ser-thresh]');
  const threshVal = root.querySelector('[data-ser-thresh-val]');
  const timingEl = root.querySelector('[data-ser-timing]');
  const hitCountEl = root.querySelector('[data-ser-hit-count]');

  function run(query) {
    const t0 = performance.now();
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

    const bestBm25 = bm25Ranked[0]?.score || 0;
    const bestDense = denseRanked[0]?.score || 0;
    const threshold = parseFloat(threshInp?.value || '0.65') || 0.65;
    if (threshVal) threshVal.textContent = threshold.toFixed(2);

    const uniqueQ = [...new Set(qTokens)];
    const matchedTokenCount = (doc) => {
      if (!doc || !uniqueQ.length) return 0;
      let count = 0;
      for (const qt of uniqueQ) {
        if (doc.tf.has(qt)) {
          count += 1;
          continue;
        }
        if (qt.length >= 5) {
          const pref = qt.slice(0, 5);
          if (doc.tokens.some((dt) => dt.startsWith(pref) || (dt.length >= 5 && qt.startsWith(dt.slice(0, 5))))) {
            count += 1;
          }
        }
      }
      return count;
    };

    const topDoc = bestBm25 > 0 ? bm25Ranked[0]?.doc : denseRanked[0]?.doc;
    const coverage = uniqueQ.length ? matchedTokenCount(topDoc) / uniqueQ.length : 0;
    const covFactor = uniqueQ.length >= 2 ? 0.12 + 0.88 * coverage * coverage : 1;
    const rawConf = bestDense * 0.95 + Math.min(bestBm25, 4) * 0.14;
    const estConfidence = Math.min(0.99, rawConf * covFactor);

    if ((bestBm25 < 0.25 && bestDense < 0.28) || estConfidence < threshold) {
      const ms = Math.max(0.05, performance.now() - t0).toFixed(2);
      if (timingEl) timingEl.textContent = `${ms} ms`;
      if (hitCountEl) hitCountEl.textContent = 'Guardrail triggered';
      fusedOut.innerHTML = `<div class="ser-guardrail">Confidence threshold triggered (confidence ${estConfidence.toFixed(2)} &lt; ${threshold.toFixed(2)}). Refusing to answer without grounded citations.</div>`;
      return;
    }

    const rrfScores = new Map();
    const k = 60;
    denseRanked.forEach((r, idx) => {
      if (r.score >= 0.18) rrfScores.set(r.doc.id, (rrfScores.get(r.doc.id) || 0) + 1 / (k + idx + 1));
    });
    bm25Ranked.forEach((r, idx) => {
      if (r.score > 0.10) rrfScores.set(r.doc.id, (rrfScores.get(r.doc.id) || 0) + 1 / (k + idx + 1));
    });

    const fused = INDEXED
      .map((doc) => ({ doc, rrf: rrfScores.get(doc.id) || 0 }))
      .filter((x) => x.rrf > 0)
      .sort((a, b) => b.rrf - a.rrf)
      .slice(0, 3);

    const ms = Math.max(0.05, performance.now() - t0).toFixed(2);
    if (timingEl) timingEl.textContent = `${ms} ms`;
    if (hitCountEl) hitCountEl.textContent = `Top ${fused.length} ${fused.length === 1 ? 'citation' : 'citations'}`;

    fusedOut.innerHTML = `
      <ol class="ser-list">
        ${fused
          .map(
            (r, i) =>
              `<li class="ser-row"><span><strong>${i + 1}. ${r.doc.title}</strong><span class="ser-row-cat">· ${r.doc.cat}</span><br>${r.doc.text}</span><span class="ser-row-score">conf ${Math.min(0.99, estConfidence - i * 0.06).toFixed(2)}</span></li>`,
          )
          .join('')}
      </ol>
    `;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run(input.value);
  });

  threshInp?.addEventListener('input', () => run(input.value));

  root.querySelectorAll('[data-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.q;
      run(btn.dataset.q);
    });
  });

  run(input.value);
}
