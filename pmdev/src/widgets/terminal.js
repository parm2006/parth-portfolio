import { readProjectsFromDOM, scrollToTarget } from '../nav.js';
import { runtime } from '../runtime.js';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'do', 'does', 'for', 'from',
  'how', 'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to',
  'was', 'what', 'when', 'where', 'which', 'who', 'why', 'with',
]);

const SER_COMMAND_DOCS = [
  { cmd: 'ser <question> [--hybrid] [--rerank]', desc: 'Ask/search using SER retrieval over project index', web: true },
  { cmd: 'ser bench | /bench', desc: 'Print verified system & ML benchmark table', web: true },
  { cmd: 'ser ask <question> | /ask', desc: 'Project index retrieval (local Ollama RAG on desktop)', web: true },
  { cmd: 'ser search <query> | /search', desc: 'Keyword BM25 search over indexed items', web: true },
  { cmd: 'ser projects | /projects', desc: 'List all indexed projects with short descriptions', web: true },
  { cmd: 'ser research | /research', desc: 'UCSB ArchLab Top-K MeZO telemetry & summary', web: true },
  { cmd: 'ser stats | /stats', desc: 'Show live BM25 index & 476k-chunk SER telemetry', web: true },
  { cmd: 'ser help | --help | -h | /help', desc: 'Show this SER command table', web: true },
  { cmd: '/exit, /quit', desc: 'Exit REPL (stays open in web terminal)', web: true },
  { cmd: 'ser add <target> | /add', desc: 'Ingest file, folder, PDF, URL, or Wikipedia title', web: false },
  { cmd: 'ser ingest-wiki <title> | /ingest-wiki', desc: 'Crawl and index a live Wikipedia article by title', web: false },
  { cmd: 'ser download-dump | /download-dump', desc: 'Download Simple Wikipedia compressed dump (339 MB)', web: false },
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

const SER_FLAG_SET = new Set(['--hybrid', '-h', '--hyb', '--rerank', '-r', '--re-rank']);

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

  const docs = projects.map((p) => {
    const text = `${p.name} ${p.category} ${p.summary}`;
    const tokens = tokenize(text);
    const counts = new Map();
    tokens.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    return { proj: p, tokens, counts };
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
      return;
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
        return { proj: d.proj, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);

    if (!scored.length) {
      appendLine(`No matching project found for "${query}". Try "ser bench", "ser projects", or "ser help".`);
      return;
    }

    const top = scored.slice(0, 2);
    const blocks = top.map((item) => {
      const target = item.proj.featuredId || item.proj.domId;
      const summaryLine = item.proj.short || formatConciseSummary(item.proj.summary);
      return `<a href="#${escapeHtml(target)}">${escapeHtml(item.proj.name)}</a> <span class="term-entry-note">· ${escapeHtml(item.proj.category)}</span>\n${escapeHtml(summaryLine)}`;
    });

    const elapsedMs = Math.max(0.01, performance.now() - t0).toFixed(2);
    const telemetryLine = `<span class="term-entry-note">BM25 index · ${docs.length} docs · ${vocab.size} terms · ${elapsedMs} ms</span>`;
    const body = `${blocks.join('\n')}\n${telemetryLine}`;
    const outputHtml = prefixLine
      ? `<span class="term-entry-note">${escapeHtml(prefixLine)}</span>\n${body}`
      : body;
    appendLine(outputHtml, 'term-entry-out', true);
  }

  function printBenchmarks() {
    const rows = [
      ['Pilot', '83.6 µs/frame smoothing · -88.5% dwell RMS error · -99.6% jitter'],
      ['Conduit', '60 FPS DXGI+MFT (791 → 65 ms startup) · 1.19 GiB/s AES-GCM · 3.3 µs cursor'],
      ['NN-Rust', '96.69% MNIST accuracy · 3.87× faster vs NumPy · 152/152 finite-diff tests'],
      ['SER', '476k+ chunks · 48.9 ms p50 ONNX+BM25 RRF (+6.2% recall) · 4× INT8 RAM'],
      ['WinDirStat AI', '2.0 ms v1 JSON IPC (20-child cap) · 372k paths/s safety classifier'],
      ['UCSB ArchLab', '65.6% SST-2 @ 95.2% activation sparsity · 2,703 LibriSpeech utterances'],
    ]
      .map(
        ([name, metric]) =>
          `<span class="term-help-cmd">${escapeHtml(name)}</span><span class="term-help-desc">${escapeHtml(metric)}</span>`,
      )
      .join('');
    appendLine(
      `Verified benchmarks (measured hardware & suite runs):<div class="term-help-grid">${rows}</div>`,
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
    const html = `SER website commands:<div class="term-help-grid">${rows}</div><span class="term-entry-note">Desktop-only CLI commands (add, ingest-wiki, dump, transfer, eval) are available in <a href="${escapeHtml(serRepoUrl)}" target="_blank" rel="noopener noreferrer">SimpleEnglishRag on GitHub ↗</a>.</span>`;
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
        '• UCSB ArchLab (Mar 2026–present): Top-K MeZO zeroth-order optimization on Llama & Whisper-Tiny (manuscript under peer review; 65.6% SST-2 accuracy at 95.2% sparsity, 2,703 LibriSpeech utterances).',
      );
      return;
    }

    if (firstNorm === 'stats') {
      const featCount = projects.filter((p) => p.featuredId).length;
      const otherCount = projects.length - featCount;
      appendLine(
        `SER website index: ${projects.length} projects (${featCount} featured, ${otherCount} more) · ${vocab.size} unique BM25 terms.\nSER production engine: 476k+ Wikipedia chunks · 48.9 ms p50 ONNX+BM25 RRF (+6.2% recall) · 4× Qdrant INT8 RAM reduction.`,
      );
      return;
    }

    if (DESKTOP_ONLY_SER.has(firstNorm)) {
      const html = `<code>ser ${escapeHtml(firstNorm)}</code> runs in the desktop CLI only — not enabled in the website version. <a href="${escapeHtml(serRepoUrl)}" target="_blank" rel="noopener noreferrer">SimpleEnglishRag on GitHub ↗</a>`;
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
            '  ser bench       verified benchmarks across all builds & research',
            '  ser <query>     search Parth\'s projects with BM25 retrieval',
            '  ser stats       live BM25 index & 476k-chunk SER telemetry',
            '  ser projects    list all projects with descriptions',
            '  ser research    UCSB ArchLab Top-K MeZO telemetry',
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
          'Parth Mohnot — UC Santa Barbara CS + Applied Math (2024–2028 expected), ArchLab undergraduate researcher (zeroth-order ML), Coding instructor at The Coder School.',
        );
        break;

      case 'research':
      case '/research':
      case 'now':
        scrollToTarget('research');
        appendLine(
          '• UCSB ArchLab (Mar 2026–present): Top-K MeZO zeroth-order optimization on Llama & Whisper-Tiny (manuscript under peer review; 65.6% SST-2 accuracy at 95.2% sparsity, 2,703 LibriSpeech utterances).',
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
        appendLine(`Unknown command "${cmd}". Type "help" or "ser help" for commands.`);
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
