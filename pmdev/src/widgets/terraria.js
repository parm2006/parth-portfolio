const PALETTE = [
  { name: 'Dirt Block', hex: '#976B4B' },
  { name: 'Stone Block', hex: '#7A7D85' },
  { name: 'Wood', hex: '#A5754A' },
  { name: 'Grass Block', hex: '#4FA84B' },
  { name: 'Gold Brick', hex: '#E8B838' },
  { name: 'Obsidian', hex: '#382B4B' },
  { name: 'Sapphire Gemspark', hex: '#3A82F6' },
  { name: 'Ruby Gemspark', hex: '#DC3B46' },
  { name: 'Topaz Gemspark', hex: '#F39C38' },
  { name: 'Emerald Gemspark', hex: '#2EC46B' },
  { name: 'Diamond Gemspark', hex: '#E8F3FF' },
  { name: 'Cobalt Brick', hex: '#2957A4' },
  { name: 'Snow Block', hex: '#D6E4F0' },
  { name: 'Sandstone', hex: '#D8BD7A' },
  { name: 'Hellstone Brick', hex: '#8F3122' },
  { name: 'Ash Block', hex: '#43464E' },
];

const SPRITES = {
  slime: {
    label: 'Blue Slime',
    colors: { '.': '#0E1C11', b: '#3A82F6', c: '#7AC4FF', w: '#FFFFFF', d: '#1F4B99' },
    rows: [
      '............',
      '............',
      '....bbbb....',
      '..bbccccbb..',
      '.bcwwwccccb.',
      '.bcwbbccccb.',
      'bccccccbbccb',
      'bccccccddccb',
      'bbbbddddbbbb',
      '.dddddddddd.',
      '............',
      '............',
    ],
  },
  heart: {
    label: 'Heart Crystal',
    colors: { '.': '#0E1C11', r: '#DC3B46', p: '#FF7D85', w: '#FFE3E6', d: '#8A1C24' },
    rows: [
      '............',
      '..rr....rr..',
      '.rppr..rppr.',
      'rpwprrrprddr',
      'rpwwrrrrrddr',
      'rprrrrrrrddr',
      '.rrrrrrrrdd.',
      '..rrrrrrdd..',
      '...rrrrdd...',
      '....rrdd....',
      '.....dd.....',
      '............',
    ],
  },
  torch: {
    label: 'Campfire Torch',
    colors: { '.': '#0E1C11', y: '#F7C948', o: '#FF5A36', w: '#FFF2B2', m: '#976B4B', d: '#63432B' },
    rows: [
      '.....y......',
      '....ywy.....',
      '...ywwwy....',
      '...yowoy....',
      '....ooo.....',
      '....mmm.....',
      '....mmd.....',
      '....mmd.....',
      '....mmd.....',
      '....mmd.....',
      '....ddd.....',
      '............',
    ],
  },
  pickaxe: {
    label: 'Gold Pickaxe',
    colors: { '.': '#0E1C11', g: '#E8B838', h: '#FFF099', w: '#A5754A', d: '#734E2E' },
    rows: [
      '.....hhhh...',
      '...hhggggg..',
      '..hgg...ggg.',
      '..g......gg.',
      '........w.g.',
      '.......wd...',
      '......wd....',
      '.....wd.....',
      '....wd......',
      '...wd.......',
      '..wd........',
      '............',
    ],
  },
};

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_BYTES = 5 * 1024 * 1024;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToLab(r, g, b) {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;
  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  let x = (sr * 0.4124 + sg * 0.3576 + sb * 0.1805) / 0.95047;
  let y = (sr * 0.2126 + sg * 0.7152 + sb * 0.0722) / 1.0;
  let z = (sr * 0.0193 + sg * 0.1192 + sb * 0.9505) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = f(x);
  y = f(y);
  z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const LAB_PALETTE = PALETTE.map((entry) => {
  const [r, g, b] = hexToRgb(entry.hex);
  return { ...entry, rgb: [r, g, b], lab: rgbToLab(r, g, b) };
});

function nearestBlock(r, g, b) {
  const lab = rgbToLab(r, g, b);
  let best = LAB_PALETTE[0];
  let bestD = Infinity;
  for (const cand of LAB_PALETTE) {
    const dL = lab[0] - cand.lab[0];
    const da = lab[1] - cand.lab[1];
    const db = lab[2] - cand.lab[2];
    const d = dL * dL + da * da + db * db;
    if (d < bestD) {
      bestD = d;
      best = cand;
    }
  }
  return best;
}

export function mount(el) {
  const noteEl = el.querySelector('.w-note');
  const root = document.createElement('div');
  root.className = 'terraria-widget';
  root.innerHTML = `
    <style>
      .terraria-widget { display: flex; flex-direction: column; gap: 12px; }
      .tr-grids { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .tr-box {
        padding: 10px;
        border-radius: 10px;
        border: 1px solid rgba(247,201,72,0.3);
        background: #0B160D;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .tr-box span {
        font-family: var(--font-mono);
        font-size: 0.72rem;
        color: #F7C948;
      }
      .tr-canvas {
        width: 100%;
        aspect-ratio: 1;
        image-rendering: pixelated;
        border-radius: 6px;
        background: #071009;
      }
      .tr-upload-btn {
        border-color: rgba(247,201,72,0.55) !important;
        color: #F7C948 !important;
      }
      .tr-upload-status {
        font-family: var(--font-mono);
        font-size: 0.73rem;
        color: #C8C4D8;
      }
      .tr-counts {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .tr-count-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 9px;
        border-radius: 999px;
        border: 1px solid rgba(245,242,235,0.16);
        background: rgba(255,255,255,0.04);
        font-family: var(--font-mono);
        font-size: 0.72rem;
      }
      .tr-swatch { width: 10px; height: 10px; border-radius: 2px; border: 1px solid rgba(255,255,255,0.3); }
      @media (max-width: 520px) { .tr-grids { grid-template-columns: 1fr; } }
    </style>

    <div class="w-controls">
      <button type="button" class="w-btn is-active" data-sprite="slime">Slime</button>
      <button type="button" class="w-btn" data-sprite="heart">Heart</button>
      <button type="button" class="w-btn" data-sprite="torch">Torch</button>
      <button type="button" class="w-btn" data-sprite="pickaxe">Pickaxe</button>
      <label class="w-btn tr-upload-btn">
        <span>Upload image ↑</span>
        <input class="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Upload local image to convert">
      </label>
    </div>

    <div class="tr-upload-status" data-tr-status>Using built-in sprite (12×12).</div>

    <div class="tr-grids">
      <div class="tr-box">
        <span>Source Pixels</span>
        <canvas class="tr-canvas" data-src width="12" height="12"></canvas>
      </div>
      <div class="tr-box">
        <span>Compressed Block Grid (ΔE76)</span>
        <canvas class="tr-canvas" data-dst width="12" height="12"></canvas>
      </div>
    </div>

    <div class="tr-counts" aria-label="Block material counts"></div>
  `;

  if (noteEl) noteEl.before(root);
  else el.append(root);

  const srcCanvas = root.querySelector('[data-src]');
  const dstCanvas = root.querySelector('[data-dst]');
  const countsEl = root.querySelector('.tr-counts');
  const statusEl = root.querySelector('[data-tr-status]');
  const spriteBtns = [...root.querySelectorAll('[data-sprite]')];
  const fileInput = root.querySelector('input[type="file"]');

  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  const dstCtx = dstCanvas.getContext('2d');

  function quantizeFromSource(gridSize) {
    const imgData = srcCtx.getImageData(0, 0, gridSize, gridSize);
    const outData = dstCtx.createImageData(gridSize, gridSize);
    const counts = new Map();

    for (let i = 0; i < imgData.data.length; i += 4) {
      const a = imgData.data[i + 3];
      const r = a < 40 ? 14 : imgData.data[i];
      const g = a < 40 ? 28 : imgData.data[i + 1];
      const b = a < 40 ? 17 : imgData.data[i + 2];

      const block = nearestBlock(r, g, b);
      outData.data[i] = block.rgb[0];
      outData.data[i + 1] = block.rgb[1];
      outData.data[i + 2] = block.rgb[2];
      outData.data[i + 3] = 255;

      counts.set(block.name, (counts.get(block.name) || 0) + 1);
    }

    dstCanvas.width = gridSize;
    dstCanvas.height = gridSize;
    dstCtx.putImageData(outData, 0, 0);

    countsEl.innerHTML = '';
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    sorted.forEach(([name, cnt]) => {
      const entry = PALETTE.find((p) => p.name === name);
      const chip = document.createElement('span');
      chip.className = 'tr-count-chip';
      const sw = document.createElement('span');
      sw.className = 'tr-swatch';
      sw.style.background = entry?.hex || '#fff';
      chip.append(sw, document.createTextNode(`${name} × ${cnt}`));
      countsEl.append(chip);
    });
  }

  function loadSprite(key) {
    const sprite = SPRITES[key];
    if (!sprite) return;
    spriteBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.sprite === key));
    const size = sprite.rows.length;
    srcCanvas.width = size;
    srcCanvas.height = size;
    sprite.rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        srcCtx.fillStyle = sprite.colors[ch] || '#0E1C11';
        srcCtx.fillRect(x, y, 1, 1);
      });
    });
    statusEl.textContent = `Built-in sprite (${size}×${size}) — quantized locally.`;
    quantizeFromSource(size);
  }

  spriteBtns.forEach((btn) => {
    btn.addEventListener('click', () => loadSprite(btn.dataset.sprite));
  });

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      statusEl.textContent = 'Unsupported file type. Use PNG, JPEG, WebP, or GIF.';
      fileInput.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      statusEl.textContent = 'File exceeds 5 MB limit.';
      fileInput.value = '';
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      spriteBtns.forEach((b) => b.classList.remove('is-active'));
      const size = 16;
      srcCanvas.width = size;
      srcCanvas.height = size;
      srcCtx.clearRect(0, 0, size, size);
      srcCtx.drawImage(img, 0, 0, size, size);
      quantizeFromSource(size);
      URL.revokeObjectURL(url);
      statusEl.textContent = `Local preview compressed to 16×16 (${file.name}) — never uploaded.`;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      statusEl.textContent = 'Could not decode image file.';
    };
    img.src = url;
  });

  loadSprite('slime');
}
