import { readProjectsFromDOM, scrollToTarget } from '../nav.js';
import { runtime } from '../runtime.js';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'do', 'does', 'for', 'from',
  'how', 'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to',
  'was', 'what', 'when', 'where', 'which', 'who', 'why', 'with',
]);

const SER_COMMAND_DOCS = [
  { cmd: 'ser <question> [--hybrid|--dense]', desc: 'Ask/search using SER retrieval over project index', web: true },
  { cmd: 'ser bench | /bench', desc: 'Print recorded system & ML benchmark table', web: true },
  { cmd: 'ser ask <question> | /ask', desc: 'Project index retrieval (local Ollama RAG on desktop)', web: true },
  { cmd: 'ser search <query> | /search', desc: 'Keyword BM25 search over indexed items', web: true },
  { cmd: 'ser projects | /projects', desc: 'List all indexed projects with short descriptions', web: true },
  { cmd: 'ser research | /research', desc: 'UCSB ArchLab research overview', web: true },
  { cmd: 'ser stats | /stats', desc: 'Show live BM25 index & SER telemetry', web: true },
  { cmd: 'ser help | --help | -h | /help', desc: 'Show this SER command table', web: true },
  { cmd: '/exit, /quit', desc: 'Exit REPL (stays open in web terminal)', web: true },
  { cmd: 'ser add <target> | /add', desc: 'Ingest file, folder, PDF, URL, or Wikipedia title', web: false },
  { cmd: 'ser ingest-wiki <title> | /ingest-wiki', desc: 'Crawl and index a live Wikipedia article by title', web: false },
  { cmd: 'ser download-dump | /download-dump', desc: 'Download Simple Wikipedia compressed dump (345.5 MiB)', web: false },
  { cmd: 'ser ingest-dump [N] | /ingest-dump', desc: 'Stream-ingest N articles from downloaded dump', web: false },
  { cmd: 'ser transfer [c2l|l2c] [-y] [--keep-source]', desc: 'Transfer Qdrant database between Cloud & Local SSD', web: false },
  { cmd: 'ser eval [k] | benchmark | /eval', desc: 'Run Hit Rate & latency evaluation benchmark', web: false },
];

const DESKTOP_ONLY_SER = new Set([
  'add',
  'ingest-wiki',
  'download-dump',
  'ingest-dump',
  'transfer',
  'eval',
  'benchmark',
]);

const SER_FLAG_SET = new Set(['--hybrid', '-h', '--hyb', '--dense', '-d']);

const PROJECT_ALIASES = {
  conduit:
    'wireless kvm wifi screen share mouse keyboard h264 video dxgi udp aes fec qsv blake3 clipboard file transfer phone qr multi-pc lan latency',
  neuralnetworksrust:
    'rust nnrust nn-rust autograd tensor mlp mnist wasm deep learning framework backprop optimizer sgd adamw zero-dep numpy pytorch',
  pilot:
    'gaze webcam eye hands-free accessibility voice whisper mediapipe wink drag smoothing 1-euro ridge ir night vision uia snap moonshine sherpa',
  'windirstat-companion':
    'windirstat disk storage ntfs mfc c++ c# dotnet ollama llm treemap safety ipc guard',
  simpleenglishrag:
    'ser rag wikipedia wiki search qdrant bm25 rrf onnx mcp pdf int8 embeddings citation guardrail',
  oratorai:
    'orator oratorai speaking coach presentation debate arena gemini tts voice prosody teleprompter roleplay curriculum drills rubric react typescript vercel supabase postgres rls 18+',
  'terraria-pixel-converter':
    'terraria pixel art converter cie lab color blocks walls blueprint web app frontend quantizer',
  freezlit:
    'freezlit flashcard study spaced repetition sm-2 sqlite desktop offline',
  'scholarly-search-engine':
    'particle scholarly papers academic arxiv openalex crossref fastapi postgres researcher youtube',
  ideaqueue:
    'idea queue notebook spiral priority queue heap react supabase oauth iphone shortcut notes',
  clashofclanker:
    'clash clanker clash of clans bot adb autohotkey ocr automation game',
};

const SITE_DOCS = [
  {
    id: 'site-research',
    name: 'UCSB ArchLab Research',
    category: 'Research · Mar 2026–Present',
    href: '#research',
    summary:
      'Undergraduate researcher in UCSB ArchLab building memory-efficient ML training/evaluation systems and numerical safeguards (under peer review).',
    aliases: 'research archlab lab ml systems pytorch evaluation memory peer review ucsb hugging face profiling',
  },
  {
    id: 'site-education',
    name: 'UC Santa Barbara Education',
    category: 'B.S. CS + Applied Math',
    href: '#timeline',
    summary:
      "B.S. Computer Science & Applied Mathematics (2024–2028 expected), 3.96/4.00 GPA, Dean's Honors (Fall 2024–Spring 2026).",
    aliases: 'ucsb education gpa 3.96 degree major computer science applied math dean honors 2028 santa barbara',
  },
  {
    id: 'site-internships',
    name: 'Internships & Availability',
    category: 'Summer 2027',
    href: '#contact',
    summary:
      'Seeking Summer 2027 ML Systems / Infrastructure internships and research. Based in Santa Barbara, CA — reach out at hello@parthmohnot.dev.',
    aliases: 'internship internships summer 2027 hiring availability santa barbara location infrastructure roles work',
  },
  {
    id: 'site-timeline',
    name: 'Timeline & Experience',
    category: 'Experience',
    href: '#timeline',
    summary:
      'The Coder School coding instructor (May 2026–present), UCSB ArchLab undergraduate researcher (Mar 2026–present), UC Santa Barbara CS + Applied Math.',
    aliases: 'timeline experience coder school instructor teaching scratch python work history jobs',
  },
  {
    id: 'site-skills',
    name: 'Tools & Primitives',
    category: 'Technical Stack',
    href: '#timeline',
    summary:
      'C++/MFC, C#/.NET, Rust, Python, TypeScript, SQL, PyTorch, Hugging Face, ONNX, Qdrant, MediaPipe, Whisper, DXGI/D3D11, H.264 MFT, FastAPI, React, PostgreSQL.',
    aliases: 'skills stack languages c++ python rust c# dotnet typescript sql pytorch react fastapi postgres docker tools',
  },
  {
    id: 'site-resume',
    name: 'Resume & PDF Download',
    category: 'Overview & CV',
    href: '/resume',
    extraLink: { href: '/Parth_Mohnot_Resume.pdf', label: 'Download PDF ↓', download: 'Parth_Mohnot_Resume.pdf' },
    summary:
      'Interactive web resume (/resume) and downloadable Parth_Mohnot_Resume.pdf covering ArchLab research, flagship builds, experience, and skills.',
    aliases: 'resume cv pdf download experience skills overview',
  },
  {
    id: 'site-contact',
    name: 'Contact & Profiles',
    category: 'Direct Links',
    href: '#contact',
    summary:
      'Email: hello@parthmohnot.dev · GitHub: github.com/parm2006 · LinkedIn: linkedin.com/in/parthmohnot',
    aliases: 'contact email hello@parthmohnot.dev github linkedin reach out mail message',
  },
  {
    id: 'site-benchmarks',
    name: 'Verified System Benchmarks',
    category: 'Featured Builds',
    href: '#featured',
    summary:
      'Run "ser bench" for measured latency, throughput, and accuracy across Conduit, NNRust, Pilot, WinDirStat AI, SER, and Terraria.',
    aliases: 'bench benchmarks latency fps speed performance metrics throughput p50 p95',
  },
];

function formatConciseSummary(summary) {
  const clean = (summary || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const sentences = clean.split(/(?<=[.!?])\s+/);
  return sentences[0] || clean;
}

export function mount(el) {
  const log = el.querySelector('#terminal-log');
  const form = el.querySelector('#terminal-form');
  const input = el.querySelector('#terminal-input');
  const wrap = el.querySelector('#terminal-input-wrap');
  const mirror = el.querySelector('#terminal-input-mirror');
  const mirrorBefore = mirror?.querySelector('.terminal-mirror-before');
  const mirrorAfter = mirror?.querySelector('.terminal-mirror-after');
  const chips = [...el.querySelectorAll('.terminal-chip[data-cmd]')];
  if (!log || !form || !input) return;

  function syncBlockCursor() {
    if (!wrap || !mirror || !mirrorBefore || !mirrorAfter) return;
    const val = input.value || '';
    const pos = typeof input.selectionStart === 'number' ? input.selectionStart : val.length;
    mirrorBefore.textContent = val.slice(0, pos);
    mirrorAfter.textContent = val.slice(pos);
    wrap.classList.toggle('has-value', val.length > 0);
    mirror.style.transform = `translate3d(${-input.scrollLeft}px, 0, 0)`;
  }

  const projects = readProjectsFromDOM();
  const serProj = projects.find((p) => p.id === 'simpleenglishrag');
  const serRepoUrl = serProj?.repoUrl || 'https://github.com/parm2006/SimpleEnglishRag';
  const history = [];
  let historyIdx = -1;
  let userInteracted = false;

  const commands = [
    'help',
    'ls',
    'open',
    'bench',
    'whoami',
    'research',
    'timeline',
    'featured',
    'contact',
    'clear',
    'ser help',
    'ser bench',
    'ser projects',
    'ser search',
    'ser ask',
    'ser stats',
    'ser research',
    'ser',
  ];

  function appendLine(text, cls = 'term-entry-out', isHtml = false) {
    const div = document.createElement('div');
    div.className = cls;
    if (isHtml) div.innerHTML = text;
    else div.textContent = text;
    log.append(div);
    log.scrollTop = log.scrollHeight;
  }

  function tokenize(str) {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1 && !STOPWORDS.has(t));
  }

  const rawCorpus = [
    ...projects.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      href: `#${p.featuredId || p.domId}`,
      summary: p.short || formatConciseSummary(p.summary),
      text: `${p.name} ${p.name} ${p.category} ${PROJECT_ALIASES[p.id] || ''} ${p.summary}`,
      extraLink: null,
    })),
    ...SITE_DOCS.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      href: s.href,
      summary: s.summary,
      text: `${s.name} ${s.name} ${s.category} ${s.aliases || ''} ${s.summary}`,
      extraLink: s.extraLink || null,
    })),
  ];

  const docs = rawCorpus.map((item) => {
    const tokens = tokenize(item.text);
    const counts = new Map();
    tokens.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    return { item, tokens, counts };
  });

  const vocab = new Set();
  docs.forEach((d) => d.tokens.forEach((t) => vocab.add(t)));

  function stripSerFlags(tokens) {
    let hadFlags = false;
    const kept = [];
    tokens.forEach((t) => {
      const low = t.toLowerCase();
      if (SER_FLAG_SET.has(low) || t === '-H') {
        hadFlags = true;
      } else {
        kept.push(t);
      }
    });
    return { kept, hadFlags };
  }

  function runSerSearch(query, prefixLine = '') {
    const t0 = performance.now();
    const qTokens = tokenize(query);
    if (!qTokens.length) {
      appendLine('Usage: ser <keywords> — example: ser rust autograd. Type "ser help" for all commands.');
      return false;
    }

    const N = docs.length;
    const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / Math.max(1, N);
    const df = new Map();
    qTokens.forEach((qt) => {
      let c = 0;
      docs.forEach((d) => {
        if (d.counts.has(qt) || d.tokens.some((t) => t.includes(qt))) c += 1;
      });
      df.set(qt, c);
    });

    const scored = docs
      .map((d) => {
        let score = 0;
        const k1 = 1.2;
        const b = 0.75;
        qTokens.forEach((qt) => {
          let tf = d.counts.get(qt) || 0;
          if (!tf) {
            for (const [tok, cnt] of d.counts.entries()) {
              if (tok.includes(qt)) tf += cnt * 0.6;
            }
          }
          if (tf > 0) {
            const idf = Math.log(1 + (N - (df.get(qt) || 0) + 0.5) / ((df.get(qt) || 0) + 0.5));
            score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.tokens.length) / avgLen)));
          }
        });
        return { item: d.item, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);

    if (!scored.length) {
      appendLine(`No matching project or topic found for "${query}". Try "ser bench", "ser projects", or "ser help".`);
      return false;
    }

    const top = scored.slice(0, 3);
    const blocks = top.map(({ item }) => {
      const extra = item.extraLink
        ? ` · <a href="${escapeHtml(item.extraLink.href)}"${item.extraLink.download ? ` download="${escapeHtml(item.extraLink.download)}"` : ''}>${escapeHtml(item.extraLink.label)}</a>`
        : '';
      return `<a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a> <span class="term-entry-note">· ${escapeHtml(item.category)}${extra}</span>\n${escapeHtml(item.summary)}`;
    });

    const elapsedMs = Math.max(0.01, performance.now() - t0).toFixed(2);
    const telemetryLine = `<span class="term-entry-note">BM25 index · ${docs.length} entries · ${vocab.size} terms · ${elapsedMs} ms</span>`;
    const body = `${blocks.join('\n')}\n${telemetryLine}`;
    const outputHtml = prefixLine
      ? `<span class="term-entry-note">${escapeHtml(prefixLine)}</span>\n${body}`
      : body;
    appendLine(outputHtml, 'term-entry-out', true);
    return true;
  }

  function printBenchmarks() {
    const rows = [
      ['Conduit', '0.67/1.48/2.95 ms loopback first_rx→present (Snapdragon 7a1ff3c, 229 f, 0 drops; 0.74 ms i5-9400 QSV) · 65s 2-PC Wi-Fi soak: sender 2b5ce6b 2,684 f (41.3 FPS), 0 drops/errs, 13.68/20.59/23.54 ms QSV enc, 0.50/2.01/8.23 ms send; rx 0.41/1.17/3.06 ms decode, 0.32/0.69/1.75 ms present, 35,973/35,973 auth, 1,004 frags / 302 f live XOR FEC recovered · 36k-frame burst+uniform FEC (0 corrupt): 3% burst L=3 IDR 49.7%→93.3%, uniform P 74.4%→97.2% · 0.8/1.3/1.4 µs AES-256-GCM · 791→65 ms startup'],
      ['NNRust', '96.69% MNIST accuracy · e675631 (native i5-9400 x64 idle): 37.0 µs MNIST / 141.2 µs dense b=1 · -98.5% b=1 fb heap & 5.1×–5.9× faster dense backward · -29% no_grad allocs · 0-alloc SGD (18.0/18.1/20.9 µs) · 3.9×–4.1× zero-skip speedup · Node v20 V8 WASM: 51.8/62.7/225.9 µs MNIST'],
      ['Pilot', 'Live RGB & Active IR: 100% face det, 10/10 left-wink, 5/5 right-eye drag (0 x-talk), 100% blink aim-freeze · 11.05/26.60/33.20 ms RGB (29.7 FPS) & 14.55/22.64/31.25 ms IR (29.9 FPS, -53.4% jitter) · 5-target aiming 3.25% diag RGB (5.64% IR) · ALS IR→RGB auto-return · 79.4 FPS offline CPU ceiling (145.7 MB RSS)'],
      ['WinDirStat AI', '77/100/205 µs x64 parse / 159/344/3,233 µs idle ARM64 (20-child, 1 MiB cap) · 157k–226k paths/s idle classifier · 50k/50k lossless PII round-trips · 500-path cross-PC guard (250/250 vital, 0/250 FP) + NTFS junction/reparse resolution · 13/13 cmd guards · 401/200 X-Wds-Token loopback (0.29/0.80/5.58 ms) · Recycle-Bin only'],
      ['SER', '96.9% Hit@5 · 114 ms p50 Hybrid (476,536 cloud chunks; cross-encoder removed) · post-fix 465-ch subset (N=32): Hybrid FP32 100%/100% Hit@1/5, 39.4/76.6/89.0 ms p50/p95/p99; BM25 1.13/3.35/45.10 ms · 242,710 articles → 776,617 chunks (66.4% breadcrumbs, 0 heading leaks) · LiteParse + OCRia-nano-1 PDF (2-pg mixed: 47/47 & 48/48 tokens, 664.5 ms warm p50) · 4× INT8 · ≥0.65 pure-dense guard'],
      ['Terraria', '544 CIE Lab blocks & walls · consensus grid reconstruction & exported material lists'],
    ]
      .map(
        ([name, metric]) =>
          `<span class="term-help-cmd">${escapeHtml(name)}</span><span class="term-help-desc">${escapeHtml(metric)}</span>`,
      )
      .join('');
    appendLine(
      `Measured project benchmarks (from local hardware & repo suites):<div class="term-help-grid">${rows}</div>`,
      'term-entry-out',
      true,
    );
  }

  function printSerHelp() {
    const webDocs = SER_COMMAND_DOCS.filter((c) => c.web);
    const rows = webDocs
      .map(
        (c) =>
          `<span class="term-help-cmd">${escapeHtml(c.cmd)}</span><span class="term-help-desc">${escapeHtml(c.desc)}</span>`,
      )
      .join('');
    const html = `SER website commands:<div class="term-help-grid">${rows}</div><span class="term-entry-note">Desktop-only CLI commands (add, ingest-wiki, dump, transfer, eval) are available in <a href="${escapeHtml(serRepoUrl)}" target="_blank" rel="noopener noreferrer">Simple English RAG on GitHub ↗</a>.</span>`;
    appendLine(html, 'term-entry-out', true);
  }

  function handleSerSubcommand(tokens) {
    if (!tokens.length) {
      appendLine('Usage: ser <query> — example: ser rust autograd. Type "ser help" for all commands.');
      return;
    }

    const firstRaw = tokens[0].toLowerCase();
    const firstNorm = firstRaw.replace(/^--?/, '');

    if (firstRaw === 'help' || firstRaw === '--help' || firstRaw === '-h') {
      printSerHelp();
      return;
    }

    if (firstNorm === 'projects') {
      const blocks = projects.map((p, idx) => {
        const target = p.featuredId || p.domId;
        const summaryLine = p.short || formatConciseSummary(p.summary);
        const num = String(idx + 1).padStart(2, '0');
        return `<span class="term-entry-note">${num}.</span> <a href="#${escapeHtml(target)}">${escapeHtml(p.name)}</a> <span class="term-entry-note">· ${escapeHtml(p.category)}</span>\n${escapeHtml(summaryLine)}`;
      });
      appendLine(
        `<span class="term-entry-note">SER project index (${projects.length} projects):</span>\n${blocks.join('\n')}`,
        'term-entry-out',
        true,
      );
      return;
    }

    if (firstNorm === 'bench' || firstNorm === 'benchmarks') {
      printBenchmarks();
      return;
    }

    if (firstNorm === 'research') {
      scrollToTarget('research');
      appendLine(
        '• UCSB ArchLab (Mar 2026–present): Undergraduate researcher working on memory-efficient machine learning systems and reproducible PyTorch evaluation tooling.',
      );
      return;
    }

    if (firstNorm === 'stats') {
      const featCount = projects.filter((p) => p.featuredId).length;
      const otherCount = projects.length - featCount;
      appendLine(
        `SER website index: ${projects.length} projects (${featCount} featured, ${otherCount} more) + ${SITE_DOCS.length} site guides · ${vocab.size} unique BM25 terms.\nSER production engine: Simple English Wikipedia hybrid ONNX (BAAI/bge-small-en-v1.5) + Qdrant/bm25 RRF (114 ms p50 on 476,536 cloud chunks; 27.26 ms local i5-9400) · LiteParse + OCRia-nano-1 local PDF · 4× INT8 quantization · ≥0.65 pure-dense guardrail.`,
      );
      return;
    }

    if (DESKTOP_ONLY_SER.has(firstNorm)) {
      const html = `<code>ser ${escapeHtml(firstNorm)}</code> runs in the desktop CLI only — not enabled in the website version. <a href="${escapeHtml(serRepoUrl)}" target="_blank" rel="noopener noreferrer">Simple English RAG on GitHub ↗</a>`;
      appendLine(html, 'term-entry-out', true);
      return;
    }

    if (firstNorm === 'ask' || firstNorm === 'search') {
      const { kept, hadFlags } = stripSerFlags(tokens.slice(1));
      const query = kept.join(' ');
      if (!query) {
        appendLine(`Usage: ser ${firstNorm} <query>`);
        return;
      }
      const prefix =
        firstNorm === 'ask' ? "Answer from Parth's project index (no LLM on the web version):" : '';
      runSerSearch(query, prefix);
      if (hadFlags) {
        appendLine('<span class="term-entry-note">flags ignored in the website version</span>', 'term-entry-out', true);
      }
      return;
    }

    const { kept, hadFlags } = stripSerFlags(tokens);
    const query = kept.join(' ');
    if (!query) {
      appendLine('Usage: ser <query> — example: ser rust autograd. Type "ser help" for all commands.');
      return;
    }
    runSerSearch(query);
    if (hadFlags) {
      appendLine('<span class="term-entry-note">flags ignored in the website version</span>', 'term-entry-out', true);
    }
  }

  function findProjectFuzzy(query) {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return (
      projects.find((p) => p.id.toLowerCase() === q || p.name.toLowerCase() === q) ||
      projects.find((p) => p.id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)) ||
      null
    );
  }

  function runCommand(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (userInteracted) runtime.sfx?.playTerminal();
    history.push(trimmed);
    historyIdx = history.length;

    appendLine(`ser@parth:~$ ${trimmed}`, 'term-entry-cmd');

    const [cmdRaw, ...rest] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(' ');

    switch (cmd) {
      case 'help':
        appendLine(
          [
            'Commands:',
            '  ser bench       recorded benchmarks across all builds & research',
            '  ser <query>     search Parth\'s projects with BM25 retrieval',
            '  ser stats       live BM25 index & SER telemetry',
            '  ser projects    list all projects with descriptions',
            '  ser research    UCSB ArchLab research overview',
            '  ser help        list all SER CLI commands (web & desktop)',
            '  open <name>     scroll to a project (e.g. open conduit)',
            '  ls              list projects',
            '  featured        list featured interactive builds',
            '  timeline        experience timeline',
            '  whoami          about Parth',
            '  contact         GitHub & LinkedIn links',
            '  clear           clear output',
          ].join('\n'),
        );
        break;
      case 'bench':
      case 'benchmarks':
      case '/bench':
        printBenchmarks();
        break;

      case 'ls': {
        const listHtml = projects
          .map((p) => `<a href="#${escapeHtml(p.domId)}">${escapeHtml(p.name)}</a> [${escapeHtml(p.category)}]`)
          .join('\n');
        appendLine(listHtml, 'term-entry-out', true);
        break;
      }

      case 'open': {
        if (!arg) {
          appendLine('Usage: open <project name> — e.g. open conduit');
          break;
        }
        const match = findProjectFuzzy(arg);
        if (!match) {
          appendLine(`No project matched "${arg}". Run "ls" to see project names.`);
          break;
        }
        const target = match.domId;
        scrollToTarget(target);
        appendLine(`Scrolled to <a href="#${escapeHtml(target)}">${escapeHtml(match.name)}</a>`, 'term-entry-out', true);
        break;
      }

      case 'whoami':
        appendLine(
          'Parth Mohnot — UC Santa Barbara CS + Applied Math (2024–2028 expected), ArchLab undergraduate researcher, Coding instructor at The Coder School.',
        );
        break;

      case 'research':
      case '/research':
      case 'now':
        scrollToTarget('research');
        appendLine(
          '• UCSB ArchLab (Mar 2026–present): Undergraduate researcher working on memory-efficient machine learning systems and reproducible PyTorch evaluation tooling.',
        );
        break;

      case 'timeline':
        scrollToTarget('timeline');
        appendLine('UCSB ArchLab · The Coder School · UC Santa Barbara.');
        break;

      case 'featured': {
        const feat = projects.filter((p) => p.featuredId);
        const html = feat
          .map((p, i) => `${i + 1}. <a href="#${escapeHtml(p.featuredId)}">${escapeHtml(p.name)}</a>`)
          .join('\n');
        appendLine(html, 'term-entry-out', true);
        break;
      }

      case 'contact':
        appendLine(
          'GitHub: <a href="https://github.com/parm2006" target="_blank" rel="noopener noreferrer">github.com/parm2006</a>\nLinkedIn: <a href="https://www.linkedin.com/in/parthmohnot/" target="_blank" rel="noopener noreferrer">linkedin.com/in/parthmohnot</a>',
          'term-entry-out',
          true,
        );
        break;

      case 'clear':
        log.innerHTML = '';
        break;

      case 'ser':
        handleSerSubcommand(rest);
        break;

      case 'gpa':
      case 'education':
      case 'ucsb':
        runSerSearch('ucsb education gpa');
        break;

      case 'skills':
      case 'stack':
        runSerSearch('skills stack');
        break;

      case 'resume':
      case 'cv':
        runSerSearch('resume pdf');
        break;

      case 'email':
        runSerSearch('contact email');
        break;

      case '/exit':
      case '/quit':
      case 'exit':
      case 'quit':
        appendLine('Nothing to exit — this is the website version of SER.');
        break;

      case '/help':
      case '/projects':
      case '/stats':
      case '/ask':
      case '/search':
      case '/add':
      case '/eval':
      case '/benchmark':
      case '/ingest-wiki':
      case '/download-dump':
      case '/ingest-dump':
      case '/transfer':
        handleSerSubcommand([cmd.slice(1), ...rest]);
        break;

      default:
        runSerSearch(trimmed);
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    userInteracted = true;
    const val = input.value;
    input.value = '';
    syncBlockCursor();
    runCommand(val);
  });

  input.addEventListener('focus', () => {
    wrap?.classList.add('is-focused');
    syncBlockCursor();
  });
  input.addEventListener('blur', () => {
    wrap?.classList.remove('is-focused');
    syncBlockCursor();
  });
  ['input', 'keyup', 'click', 'select', 'scroll'].forEach((evt) => {
    input.addEventListener(evt, syncBlockCursor, { passive: true });
  });

  input.addEventListener('keydown', (e) => {
    userInteracted = true;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIdx > 0) {
        historyIdx -= 1;
        input.value = history[historyIdx] || '';
      }
      syncBlockCursor();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx < history.length - 1) {
        historyIdx += 1;
        input.value = history[historyIdx] || '';
      } else {
        historyIdx = history.length;
        input.value = '';
      }
      syncBlockCursor();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const lower = input.value.toLowerCase();
      const parts = input.value.split(/\s+/);
      if (parts[0].toLowerCase() === 'open' && parts.length > 1) {
        const q = parts.slice(1).join(' ').toLowerCase();
        const hit = projects.find((p) => p.name.toLowerCase().startsWith(q) || p.id.toLowerCase().startsWith(q));
        if (hit) input.value = `open ${hit.id}`;
      } else if (lower.startsWith('ser ') && parts.length <= 2) {
        const hit = commands.find((c) => c.startsWith(lower));
        if (hit) input.value = hit + (hit === 'ser search' || hit === 'ser ask' ? ' ' : '');
      } else if (parts.length <= 1) {
        const q = (parts[0] || '').toLowerCase();
        const hit = commands.find((c) => c.startsWith(q));
        if (hit) input.value = hit + (hit === 'open' || hit === 'ser' ? ' ' : '');
      }
      syncBlockCursor();
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      userInteracted = true;
      const cmd = chip.dataset.cmd;
      input.value = '';
      syncBlockCursor();
      runCommand(cmd);
    });
  });

  syncBlockCursor();

  runtime.serRun = (cmd) => {
    userInteracted = true;
    runCommand(cmd);
  };

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    setTimeout(() => {
      if (!userInteracted) {
        runCommand('ser wireless kvm');
      }
    }, 650);
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
