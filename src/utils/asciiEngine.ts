// 5x5 bitmap glyph font for dynamic ASCII & 3D isometric banners (supports A-Z, 0-9, basic punctuation)
export const GLYPHS: Record<string, string[]> = {
  A: [' ### ', '#   #', '#####', '#   #', '#   #'],
  B: ['#### ', '#   #', '#### ', '#   #', '#### '],
  C: [' ####', '#    ', '#    ', '#    ', ' ####'],
  D: ['#### ', '#   #', '#   #', '#   #', '#### '],
  E: ['#####', '#    ', '#### ', '#    ', '#####'],
  F: ['#####', '#    ', '#### ', '#    ', '#    '],
  G: [' ####', '#    ', '#  ##', '#   #', ' ####'],
  H: ['#   #', '#   #', '#####', '#   #', '#   #'],
  I: ['#####', '  #  ', '  #  ', '  #  ', '#####'],
  J: ['  ###', '   # ', '   # ', '#  # ', ' ##  '],
  K: ['#   #', '#  # ', '###  ', '#  # ', '#   #'],
  L: ['#    ', '#    ', '#    ', '#    ', '#####'],
  M: ['#   #', '## ##', '# # #', '#   #', '#   #'],
  N: ['#   #', '##  #', '# # #', '#  ##', '#   #'],
  O: [' ### ', '#   #', '#   #', '#   #', ' ### '],
  P: ['#### ', '#   #', '#### ', '#    ', '#    '],
  Q: [' ### ', '#   #', '# # #', '#  # ', ' ## #'],
  R: ['#### ', '#   #', '#### ', '#  # ', '#   #'],
  S: [' ####', '#    ', ' ### ', '    #', '#### '],
  T: ['#####', '  #  ', '  #  ', '  #  ', '  #  '],
  U: ['#   #', '#   #', '#   #', '#   #', ' ### '],
  V: ['#   #', '#   #', '#   #', ' # # ', '  #  '],
  W: ['#   #', '#   #', '# # #', '## ##', '#   #'],
  X: ['#   #', ' # # ', '  #  ', ' # # ', '#   #'],
  Y: ['#   #', ' # # ', '  #  ', '  #  ', '  #  '],
  Z: ['#####', '   # ', '  #  ', ' #   ', '#####'],
  '0': [' ### ', '#  ##', '# # #', '##  #', ' ### '],
  '1': ['  #  ', ' ##  ', '  #  ', '  #  ', ' ### '],
  '2': [' ### ', '#   #', '  ## ', ' #   ', '#####'],
  '3': ['#### ', '    #', ' ### ', '    #', '#### '],
  '4': ['#  # ', '#  # ', '#####', '   # ', '   # '],
  '5': ['#####', '#    ', '#### ', '    #', '#### '],
  '6': [' ####', '#    ', '#### ', '#   #', ' ### '],
  '7': ['#####', '   # ', '  #  ', ' #   ', ' #   '],
  '8': [' ### ', '#   #', ' ### ', '#   #', ' ### '],
  '9': [' ### ', '#   #', ' ####', '    #', '###  '],
  '-': ['     ', '     ', ' ### ', '     ', '     '],
  '_': ['     ', '     ', '     ', '     ', '#####'],
  '.': ['     ', '     ', '     ', '     ', '  #  '],
  ' ': ['   ', '   ', '   ', '   ', '   '],
};

export function sanitizeBannerName(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-_. ]/g, '');
  if (!cleaned) return 'TERM';
  return cleaned.slice(0, 10);
}

/**
 * Generates classic flat 5-row block ASCII art (like the original ANAMOL banner)
 */
export function buildFlatBanner(rawName: string): string[] {
  const name = sanitizeBannerName(rawName);
  const rows = ['', '', '', '', ''];
  for (let i = 0; i < name.length; i++) {
    const ch = name[i];
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    for (let r = 0; r < 5; r++) {
      rows[r] += glyph[r].replace(/#/g, '█') + (i < name.length - 1 ? '  ' : '');
    }
  }
  return rows;
}

/**
 * Generates a 3D isometric extruded bevel banner with front, right, and bottom shade planes
 */
export function build3DIsoBanner(rawName: string): string[] {
  const name = sanitizeBannerName(rawName);
  const raw: string[] = ['', '', '', '', ''];
  for (let i = 0; i < name.length; i++) {
    const ch = name[i];
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    for (let r = 0; r < 5; r++) {
      raw[r] += glyph[r] + (i < name.length - 1 ? '  ' : '');
    }
  }
  const h = raw.length;
  const w = raw[0].length;
  const outW = w + 3;
  const outH = h + 2;
  const grid: string[][] = Array.from({ length: outH }, () => Array(outW).fill(' '));

  // Backmost extrusion (depth 2)
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (raw[r][c] === '#') {
        grid[r + 2][c + 2] = '░';
      }
    }
  }
  // Middle extrusion (depth 1)
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (raw[r][c] === '#') {
        grid[r + 1][c + 1] = '▒';
      }
    }
  }
  // Front solid face
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (raw[r][c] === '#') {
        grid[r][c] = '█';
      }
    }
  }
  return grid.map((line) => line.join('').replace(/\s+$/, ''));
}

/**
 * Generates a crisp 2-layer depth shadow banner
 */
export function buildDepthShadowBanner(rawName: string): string[] {
  const name = sanitizeBannerName(rawName);
  const raw: string[] = ['', '', '', '', ''];
  for (let i = 0; i < name.length; i++) {
    const glyph = GLYPHS[name[i]] ?? GLYPHS[' '];
    for (let r = 0; r < 5; r++) {
      raw[r] += glyph[r] + (i < name.length - 1 ? '  ' : '');
    }
  }
  const h = raw.length;
  const w = raw[0].length;
  const grid: string[][] = Array.from({ length: h + 1 }, () => Array(w + 1).fill(' '));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (raw[r][c] === '#') grid[r + 1][c + 1] = '▓';
    }
  }
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (raw[r][c] === '#') grid[r][c] = '█';
    }
  }
  return grid.map((line) => line.join('').replace(/\s+$/, ''));
}

/**
 * Renders a single frame of a rotating 3D ASCII wireframe cube using X/Y/Z projection
 */
export function render3DCubeFrame(angleX: number, angleY: number, width = 34, height = 11): string[] {
  const vertices: [number, number, number][] = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ];
  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const cosX = Math.cos(angleX);
  const sinX = Math.sin(angleX);
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);

  const zBuf = Array.from({ length: height }, () => Array(width).fill(-999));
  const canvas = Array.from({ length: height }, () => Array(width).fill(' '));
  const depthChars = ['·', ':', '▒', '▓', '█'];

  const project = ([x, y, z]: [number, number, number]) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX + 3.8;
    const scale = 1 / z2;
    const px = Math.round(width / 2 + x1 * scale * width * 0.68);
    const py = Math.round(height / 2 + y2 * scale * height * 0.92);
    return { px, py, z: z2 };
  };

  const proj = vertices.map(project);

  for (const [a, b] of edges) {
    const p1 = proj[a];
    const p2 = proj[b];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(p1.px + (p2.px - p1.px) * t);
      const py = Math.round(p1.py + (p2.py - p1.py) * t);
      const z = p1.z + (p2.z - p1.z) * t;
      if (px >= 0 && px < width && py >= 0 && py < height) {
        if (-z > zBuf[py][px]) {
          zBuf[py][px] = -z;
          const norm = Math.max(0, Math.min(1, (5.4 - z) / 2.8));
          const charIdx = Math.min(depthChars.length - 1, Math.floor(norm * depthChars.length));
          canvas[py][px] = i === 0 || i === steps ? '◆' : depthChars[charIdx];
        }
      }
    }
  }
  return canvas.map((row) => row.join(''));
}

/**
 * Generates a 1D plasma/sine wave bar string
 */
export function render1DWave(phase: number, width = 44): string {
  const levels = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
  let out = '';
  for (let i = 0; i < width; i++) {
    const v =
      (Math.sin(i * 0.34 + phase) + Math.cos(i * 0.16 - phase * 0.7) + 2) / 4;
    const idx = Math.max(0, Math.min(levels.length - 1, Math.floor(v * levels.length)));
    out += levels[idx];
  }
  return out;
}

/**
 * Formats an ASCII battery gauge bar
 */
export function renderBatteryBar(percent: number, charging: boolean, width = 10): string {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = Math.round((clamped / 100) * width);
  const bar = '█'.repeat(filled) + '░'.repeat(Math.max(0, width - filled));
  const state = charging ? '⚡ Charging' : 'Discharging';
  return `[${bar}] ${clamped}% (${state})`;
}
