/**
 * Core rendering, particle physics, and export helpers for ASCII Particle Art.
 * Pure client-side HTML5 Canvas + TypeScript (zero network uploads).
 */

export const ASCII_RAMP = ' .:-=+*#%@';
export const INTRO_DURATION_MS = 2500;

export type MediaKind = 'photo' | 'video' | 'gif';
export type AsciiColorMode = 'original' | 'white' | 'matrix';

export interface AsciiCell {
  /** Target column index in grid */
  col: number;
  /** Target row index in grid */
  row: number;
  /** Target pixel coordinates inside the display canvas */
  tx: number;
  ty: number;
  /** Random initial scatter coordinates for particle intro */
  sx: number;
  sy: number;
  /** Brightness-mapped ASCII character from ASCII_RAMP */
  ch: string;
  /** Normalized luminance 0..1 */
  lum: number;
  /** Original pixel RGB */
  r: number;
  g: number;
  b: number;
  /** Individual random phase so subtle shimmer feels organic */
  phase: number;
  /** Slight per-particle stagger (0..0.28) during the 2.5s intro */
  stagger: number;
}

export interface AsciiGridMetrics {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  fontSize: number;
  offsetX: number;
  offsetY: number;
  drawW: number;
  drawH: number;
}

/**
 * Character height compensation factor: monospace glyphs are taller than wide.
 * Multiplying the image aspect ratio by ~0.55 prevents vertical stretching.
 */
export const CHAR_ASPECT_CORRECTION = 0.55;

/**
 * Cubic ease-out curve for smooth deceleration into final pixel positions.
 */
export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const inv = 1 - clamped;
  return 1 - inv * inv * inv;
}

/**
 * Picks an ASCII character from " .:-=+*#%@" based on 0..255 luminance.
 */
export function brightnessToChar(lum: number): string {
  const normalized = Math.max(0, Math.min(1, lum / 255));
  const idx = Math.min(ASCII_RAMP.length - 1, Math.floor(normalized * ASCII_RAMP.length));
  return ASCII_RAMP[idx];
}

/**
 * Computes the CSS color string for a cell according to the selected color mode.
 */
export function resolveCellColor(
  r: number,
  g: number,
  b: number,
  lum: number,
  mode: AsciiColorMode,
  shimmerBoost = 1
): string {
  const boost = Math.max(0.75, Math.min(1.2, shimmerBoost));
  if (mode === 'white') {
    const v = Math.min(255, Math.round((70 + lum * 0.72) * boost));
    return `rgb(${v},${v},${v})`;
  }
  if (mode === 'matrix') {
    const green = Math.min(255, Math.round((45 + lum * 0.85) * boost));
    const redBlue = Math.min(120, Math.round(lum * 0.16 * boost));
    return `rgb(${redBlue},${green},${redBlue})`;
  }
  return `rgb(${Math.min(255, Math.round(r * boost))},${Math.min(
    255,
    Math.round(g * boost)
  )},${Math.min(255, Math.round(b * boost))})`;
}

/**
 * Computes grid dimensions & canvas layout keeping original aspect ratio
 * and compensating for monospace character height.
 */
export function computeGridMetrics(
  sourceW: number,
  sourceH: number,
  canvasW: number,
  canvasH: number,
  requestedCols: number
): AsciiGridMetrics {
  const safeSrcW = Math.max(1, sourceW);
  const safeSrcH = Math.max(1, sourceH);
  const aspect = safeSrcH / safeSrcW;

  const cols = Math.max(24, Math.min(160, Math.round(requestedCols)));
  const rows = Math.max(10, Math.min(110, Math.round(cols * aspect * CHAR_ASPECT_CORRECTION)));

  // Character cell visual ratio is ~0.55 wide : 1 tall
  const cellAspect = 0.56;
  const maxCellW = canvasW / cols;
  const maxCellH = canvasH / rows;

  let cellW = maxCellW;
  let cellH = cellW / cellAspect;
  if (cellH > maxCellH) {
    cellH = maxCellH;
    cellW = cellH * cellAspect;
  }

  const drawW = cellW * cols;
  const drawH = cellH * rows;
  const offsetX = (canvasW - drawW) * 0.5;
  const offsetY = (canvasH - drawH) * 0.5;
  const fontSize = Math.max(5, cellH * 0.98);

  return { cols, rows, cellW, cellH, fontSize, offsetX, offsetY, drawW, drawH };
}

/**
 * Downscales any drawable source into a reusable offscreen sampling canvas
 * and extracts its RGBA pixel buffer.
 */
export function sampleSourcePixels(
  sampleCanvas: HTMLCanvasElement,
  sampleCtx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  cols: number,
  rows: number
): Uint8ClampedArray {
  if (sampleCanvas.width !== cols) sampleCanvas.width = cols;
  if (sampleCanvas.height !== rows) sampleCanvas.height = rows;

  sampleCtx.fillStyle = '#000000';
  sampleCtx.fillRect(0, 0, cols, rows);
  sampleCtx.imageSmoothingEnabled = true;
  sampleCtx.imageSmoothingQuality = 'high';
  sampleCtx.drawImage(source, 0, 0, cols, rows);

  return sampleCtx.getImageData(0, 0, cols, rows).data;
}

/**
 * Builds particle cells with randomized starting scatter coordinates across the viewport.
 */
export function buildParticleCells(
  pixels: Uint8ClampedArray,
  metrics: AsciiGridMetrics,
  canvasW: number,
  canvasH: number
): AsciiCell[] {
  const cells: AsciiCell[] = [];
  const { cols, rows, cellW, cellH, offsetX, offsetY } = metrics;
  const margin = 40;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = (row * cols + col) * 4;
      const alpha = pixels[idx + 3] / 255;
      const r = pixels[idx] * alpha;
      const g = pixels[idx + 1] * alpha;
      const b = pixels[idx + 2] * alpha;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const ch = brightnessToChar(lum);

      // Skip pitch-black spaces for faster particle physics & crisper dark background
      if (ch === ' ') continue;

      const tx = offsetX + col * cellW + cellW * 0.5;
      const ty = offsetY + row * cellH + cellH * 0.5;

      // Scatter outward in a full 360° field so particles fly smoothly inward
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.45 + Math.random() * 0.65;
      const sx = Math.max(
        -margin,
        Math.min(canvasW + margin, canvasW * 0.5 + Math.cos(angle) * canvasW * spread)
      );
      const sy = Math.max(
        -margin,
        Math.min(canvasH + margin, canvasH * 0.5 + Math.sin(angle) * canvasH * spread)
      );

      cells.push({
        col,
        row,
        tx,
        ty,
        sx,
        sy,
        ch,
        lum: lum / 255,
        r,
        g,
        b,
        phase: Math.random() * Math.PI * 2,
        stagger: Math.random() * 0.26,
      });
    }
  }

  return cells;
}

/**
 * Draws a frame of ASCII characters directly from RGBA pixels (fast path for
 * looping video & animated GIF playback after the particle intro completes).
 */
export function renderAsciiGridDirect(
  ctx: CanvasRenderingContext2D,
  pixels: Uint8ClampedArray,
  metrics: AsciiGridMetrics,
  canvasW: number,
  canvasH: number,
  colorMode: AsciiColorMode
): void {
  const { cols, rows, cellW, cellH, fontSize, offsetX, offsetY } = metrics;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let row = 0; row < rows; row++) {
    const ty = offsetY + row * cellH + cellH * 0.5;
    for (let col = 0; col < cols; col++) {
      const idx = (row * cols + col) * 4;
      const alpha = pixels[idx + 3] / 255;
      const r = pixels[idx] * alpha;
      const g = pixels[idx + 1] * alpha;
      const b = pixels[idx + 2] * alpha;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const ch = brightnessToChar(lum);
      if (ch === ' ') continue;

      ctx.fillStyle = resolveCellColor(r, g, b, lum, colorMode);
      ctx.fillText(ch, offsetX + col * cellW + cellW * 0.5, ty);
    }
  }
}

/**
 * Draws the flying-particle assembly intro (ease-out over ~2.5s), and when
 * progress >= 1 keeps still photos alive with a very subtle shimmer.
 */
export function renderParticleFrame(
  ctx: CanvasRenderingContext2D,
  cells: AsciiCell[],
  metrics: AsciiGridMetrics,
  canvasW: number,
  canvasH: number,
  colorMode: AsciiColorMode,
  elapsedMs: number,
  enableShimmer: boolean
): { settled: boolean } {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.font = `700 ${metrics.fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const rawT = Math.max(0, Math.min(1, elapsedMs / INTRO_DURATION_MS));
  const settled = rawT >= 1;

  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    // Stagger start/end slightly so particles stream in gracefully rather than as one block
    const localT = settled ? 1 : Math.max(0, Math.min(1, (rawT - c.stagger) / (1 - c.stagger)));
    const eased = easeOutCubic(localT);

    const x = c.sx + (c.tx - c.sx) * eased;
    const y = c.sy + (c.ty - c.sy) * eased;

    const shimmerBoost =
      settled && enableShimmer
        ? 0.94 + Math.sin(elapsedMs * 0.0028 + c.phase) * 0.08
        : 1;

    ctx.fillStyle = resolveCellColor(c.r, c.g, c.b, c.lum * 255, colorMode, shimmerBoost);
    ctx.globalAlpha = settled ? 1 : 0.35 + 0.65 * eased;
    ctx.fillText(c.ch, x, y);
  }
  ctx.globalAlpha = 1;

  return { settled };
}

/**
 * Picks the best supported WebM MIME type for canvas recording, or null if unsupported.
 */
export function getSupportedWebmMimeType(): string | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }
  if (typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
    return null;
  }
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported?.(mime)) {
      return mime;
    }
  }
  return null;
}

/**
 * Detects media type from file MIME type or extension.
 */
export function detectMediaKind(file: File): MediaKind | null {
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();

  if (type === 'image/gif' || name.endsWith('.gif')) return 'gif';
  if (
    type === 'image/jpeg' ||
    type === 'image/jpg' ||
    type === 'image/png' ||
    type === 'image/webp' ||
    /\.(jpe?g|png|webp)$/.test(name)
  ) {
    return 'photo';
  }
  if (
    type === 'video/mp4' ||
    type === 'video/webm' ||
    /\.(mp4|webm)$/.test(name)
  ) {
    return 'video';
  }
  return null;
}

/**
 * Returns recommended initial column detail based on viewport width so mobile stays silky smooth.
 */
export function getDefaultColumnsForViewport(): number {
  if (typeof window === 'undefined') return 88;
  const w = window.innerWidth;
  if (w < 480) return 46;
  if (w < 768) return 64;
  return 96;
}
