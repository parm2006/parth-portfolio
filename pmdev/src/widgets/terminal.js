import { readProjectsFromDOM, scrollToTarget } from '../nav.js';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'do', 'does', 'for', 'from',
  'how', 'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to',
  'was', 'what', 'when', 'where', 'which', 'who', 'why', 'with',
]);

export function mount(el) {
  const log = el.querySelector('#terminal-log');
  const form = el.querySelector('#terminal-form');
  const input = el.querySelector('#terminal-input');
  const chips = [...el.querySelectorAll('.terminal-chip[data-cmd]')];
  if (!log || !form || !input) return;

  const projects = readProjectsFromDOM();
  const history = [];
  let historyIdx = -1;
  let userInteracted = false;

  const commands = ['help', 'ls', 'open', 'whoami', 'now', 'timeline', 'featured', 'contact', 'clear', 'ser'];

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

  function runSerSearch(query) {
    const qTokens = tokenize(query);
    if (!qTokens.length) {
      appendLine('Usage: ser <keywords> — example: ser rust autograd');
      return;
    }

    const docs = projects.map((p) => {
      const text = `${p.name} ${p.category} ${p.summary}`;
      const tokens = tokenize(text);
      const counts = new Map();
      tokens.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
      return { proj: p, tokens, counts };
    });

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
      appendLine(`No matching project found for "${query}". Try "ls" to list all projects.`);
      return;
    }

    const top = scored.slice(0, 3);
    const lines = top.map((item, i) => {
      const target = item.proj.featuredId || item.proj.domId;
      const snippet = item.proj.summary.slice(0, 118) + (item.proj.summary.length > 118 ? '...' : '');
      return `${i + 1}. <a href="#${target}">${escapeHtml(item.proj.name)}</a> (${escapeHtml(item.proj.category)}, score ${item.score.toFixed(2)}) — ${escapeHtml(snippet)}`;
    });
    appendLine(lines.join('\n'), 'term-entry-out', true);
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
            '  ls              list projects',
            '  open <name>     scroll to a project (e.g. open conduit)',
            '  ser <query>     search Parth\'s projects with SER',
            '  featured        list featured interactive builds',
            '  now             current research & teaching',
            '  timeline        experience timeline',
            '  whoami          about Parth',
            '  contact         GitHub & LinkedIn links',
            '  clear           clear output',
          ].join('\n'),
        );
        break;

      case 'ls': {
        const listHtml = projects
          .map((p) => `<a href="#${p.domId}">${escapeHtml(p.name)}</a> [${escapeHtml(p.category)}]`)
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
        const extra = match.featuredId ? ` · <a href="#${match.featuredId}">Jump to interactive widget ↑</a>` : '';
        appendLine(`Scrolled to <a href="#${target}">${escapeHtml(match.name)}</a>${extra}`, 'term-entry-out', true);
        break;
      }

      case 'whoami':
        appendLine(
          'Parth Mohnot — UC Santa Barbara CS + Applied Math (2024–2028 expected), ArchLab undergraduate researcher (zeroth-order ML), Coding instructor at The Coder School.',
        );
        break;

      case 'now':
        scrollToTarget('now');
        appendLine(
          '• UCSB ArchLab (Mar 2026–present): zeroth-order optimization in PyTorch & Hugging Face (manuscript under peer review).\n• The Coder School (May 2026–present): teaching Python and Scratch.\n• Pilot — Hands-Free Control: refining head/eye tracking and sustained right-eye drag.',
        );
        break;

      case 'timeline':
        scrollToTarget('timeline');
        appendLine('UCSB ArchLab · The Coder School · UC Santa Barbara · LA Metro.');
        break;

      case 'featured': {
        const feat = projects.filter((p) => p.featuredId);
        const html = feat
          .map((p, i) => `${i + 1}. <a href="#${p.featuredId}">${escapeHtml(p.name)}</a>`)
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
        runSerSearch(arg);
        break;

      default:
        appendLine(`Unknown command "${cmd}". Type "help" for commands.`);
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    userInteracted = true;
    const val = input.value;
    input.value = '';
    runCommand(val);
  });

  input.addEventListener('keydown', (e) => {
    userInteracted = true;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIdx > 0) {
        historyIdx -= 1;
        input.value = history[historyIdx] || '';
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx < history.length - 1) {
        historyIdx += 1;
        input.value = history[historyIdx] || '';
      } else {
        historyIdx = history.length;
        input.value = '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.value.split(/\s+/);
      if (parts.length <= 1) {
        const q = (parts[0] || '').toLowerCase();
        const hit = commands.find((c) => c.startsWith(q));
        if (hit) input.value = hit + (hit === 'open' || hit === 'ser' ? ' ' : '');
      } else if (parts[0].toLowerCase() === 'open') {
        const q = parts.slice(1).join(' ').toLowerCase();
        const hit = projects.find((p) => p.name.toLowerCase().startsWith(q) || p.id.toLowerCase().startsWith(q));
        if (hit) input.value = `open ${hit.id}`;
      }
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      userInteracted = true;
      const cmd = chip.dataset.cmd;
      input.value = '';
      runCommand(cmd);
    });
  });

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
