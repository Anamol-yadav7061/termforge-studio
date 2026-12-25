import { AsciiCharset, AsciiColorCell } from '../types/config';

const CHAR_RAMPS: Record<Exclude<AsciiCharset, 'halfblock' | 'braille'>, string> = {
  hash: ' .:-=+*#',
  blocks: ' ░▒▓█',
  detailed:
    ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/*#MW&8%B@$',
  hex: ' .·:0123456789ABCDEF',
  dots: ' ·∙•●',
  binary: ' 01',
};

export interface AsciiConvertOptions {
  width: number;
  charset: AsciiCharset;
  invert: boolean;
  brightness?: number; // -80 to +80
  contrast?: number;   // -60 to +80
  sharpness?: number;  // 0 to 100
  dither?: boolean;
  grayscale?: boolean;
}

export interface AsciiConvertResult {
  lines: string[];
  colorRows: AsciiColorCell[][];
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/**
 * Applies a fast 3×3 Unsharp Mask convolution kernel directly to an RGBA buffer
 * so facial details, edges, text, and logos stay razor-sharp after downsampling.
 */
function applySharpness(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  strengthPct: number
): Float32Array {
  const out = new Float32Array(w * h * 3);
  const amount = Math.max(0, Math.min(100, strengthPct)) / 100 * 1.4;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const oIdx = (y * w + x) * 3;
      const a = data[idx + 3] / 255;

      const cr = data[idx] * a;
      const cg = data[idx + 1] * a;
      const cb = data[idx + 2] * a;

      if (amount <= 0.01 || x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        out[oIdx] = cr;
        out[oIdx + 1] = cg;
        out[oIdx + 2] = cb;
        continue;
      }

      // Average of 4-connected neighbors
      const n1 = ((y - 1) * w + x) * 4;
      const n2 = ((y + 1) * w + x) * 4;
      const n3 = (y * w + (x - 1)) * 4;
      const n4 = (y * w + (x + 1)) * 4;

      const nr = (data[n1] + data[n2] + data[n3] + data[n4]) * 0.25;
      const ng = (data[n1 + 1] + data[n2 + 1] + data[n3 + 1] + data[n4 + 1]) * 0.25;
      const nb = (data[n1 + 2] + data[n2 + 2] + data[n3 + 2] + data[n4 + 2]) * 0.25;

      out[oIdx] = clampByte(cr + (cr - nr) * amount);
      out[oIdx + 1] = clampByte(cg + (cg - ng) * amount);
      out[oIdx + 2] = clampByte(cb + (cb - nb) * amount);
    }
  }
  return out;
}

function adjustPixel(
  r: number,
  g: number,
  b: number,
  brightnessOffset: number,
  contrastFactor: number,
  invert: boolean,
  grayscale: boolean
): [number, number, number] {
  let nr = clampByte(contrastFactor * (r + brightnessOffset - 128) + 128);
  let ng = clampByte(contrastFactor * (g + brightnessOffset - 128) + 128);
  let nb = clampByte(contrastFactor * (b + brightnessOffset - 128) + 128);

  if (invert) {
    nr = 255 - nr;
    ng = 255 - ng;
    nb = 255 - nb;
  }

  if (grayscale) {
    const gray = clampByte(0.299 * nr + 0.587 * ng + 0.114 * nb);
    return [gray, gray, gray];
  }
  return [nr, ng, nb];
}

function trimBlankRows(lines: string[], colorRows: AsciiColorCell[][]): AsciiConvertResult {
  while (lines.length > 1 && lines[0].trim() === '') {
    lines.shift();
    colorRows.shift();
  }
  while (lines.length > 1 && lines[lines.length - 1].trim() === '') {
    lines.pop();
    colorRows.pop();
  }
  return { lines, colorRows };
}

/**
 * Converts an HTMLCanvasElement into crystal-clear terminal art supporting:
 * - HD Half-Block (`▀`): 2 vertical TrueColor pixels per character (FG + BG RGB)
 * - HD Braille (`⣿`): 2×4 = 8 sub-pixels per character with optional Floyd–Steinberg dithering
 * - Photographic ASCII (`detailed`), `blocks`, `hash`, `hex`, `dots`, `binary`
 */
export function convertCanvasToAscii(
  sourceCanvas: HTMLCanvasElement,
  options: AsciiConvertOptions
): AsciiConvertResult {
  const targetW = Math.max(20, Math.min(100, Math.round(options.width)));
  const aspect = sourceCanvas.height / Math.max(1, sourceCanvas.width);
  const brightnessOffset = Math.max(-100, Math.min(100, options.brightness ?? 0)) * 2.1;
  const contrastVal = Math.max(-200, Math.min(200, options.contrast ?? 14));
  const contrastFactor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));
  const sharpness = Math.max(0, Math.min(100, options.sharpness ?? 45));
  const useDither = Boolean(options.dither);
  const grayscale = Boolean(options.grayscale);

  // -------------------------------------------------------------------------
  // MODE 1: HD TrueColor Half-Block (`▀` top pixel FG + bottom pixel BG)
  // 2× vertical resolution — literal crisp photo quality inside terminals!
  // -------------------------------------------------------------------------
  if (options.charset === 'halfblock') {
    const sampleW = targetW;
    const rows = Math.max(10, Math.min(48, Math.round(targetW * aspect * 0.5)));
    const sampleH = rows * 2;

    const canvas = document.createElement('canvas');
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { lines: [], colorRows: [] };

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = options.invert ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, sampleW, sampleH);
    ctx.drawImage(sourceCanvas, 0, 0, sampleW, sampleH);

    const sharp = applySharpness(
      ctx.getImageData(0, 0, sampleW, sampleH).data,
      sampleW,
      sampleH,
      sharpness
    );

    const lines: string[] = [];
    const colorRows: AsciiColorCell[][] = [];
    const monoRamp = ' ░▒▓█';

    for (let ry = 0; ry < rows; ry++) {
      let rowText = '';
      const cells: AsciiColorCell[] = [];
      for (let x = 0; x < sampleW; x++) {
        const tIdx = (ry * 2 * sampleW + x) * 3;
        const bIdx = ((ry * 2 + 1) * sampleW + x) * 3;

        const [tr, tg, tb] = adjustPixel(
          sharp[tIdx], sharp[tIdx + 1], sharp[tIdx + 2],
          brightnessOffset, contrastFactor, options.invert, grayscale
        );
        const [br, bg, bb] = adjustPixel(
          sharp[bIdx], sharp[bIdx + 1], sharp[bIdx + 2],
          brightnessOffset, contrastFactor, options.invert, grayscale
        );

        const topLum = 0.299 * tr + 0.587 * tg + 0.114 * tb;
        const botLum = 0.299 * br + 0.587 * bg + 0.114 * bb;
        const avgLum = (topLum + botLum) * 0.5;

        // If both halves are near pitch black, emit a space for clean transparency
        if (topLum < 12 && botLum < 12) {
          rowText += ' ';
          cells.push({ ch: ' ', r: 0, g: 0, b: 0 });
        } else {
          const ch = topLum >= 20 || botLum >= 20 ? '▀' : ' ';
          const monoCh =
            monoRamp[Math.min(monoRamp.length - 1, Math.floor((avgLum / 255) * monoRamp.length))];
          rowText += ch === ' ' ? ' ' : monoCh;
          cells.push({ ch, r: tr, g: tg, b: tb, bgR: br, bgG: bg, bgB: bb });
        }
      }

      // Trim trailing blank cells while preserving exact alignment
      let end = cells.length;
      while (end > 0 && cells[end - 1].ch === ' ') end--;
      const sliced = cells.slice(0, end);
      colorRows.push(sliced);
      lines.push(rowText.slice(0, end).replace(/\s+$/, ''));
    }

    return trimBlankRows(lines, colorRows);
  }

  // -------------------------------------------------------------------------
  // MODE 2: HD 2×4 Braille Dot-Matrix (`U+2800..U+28FF`)
  // 8 sub-pixels per character cell — ultra-crisp portraits, text & logos!
  // -------------------------------------------------------------------------
  if (options.charset === 'braille') {
    const sampleW = targetW * 2;
    const rows = Math.max(10, Math.min(44, Math.round(targetW * aspect * 0.5)));
    const sampleH = rows * 4;

    const canvas = document.createElement('canvas');
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { lines: [], colorRows: [] };

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = options.invert ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, sampleW, sampleH);
    ctx.drawImage(sourceCanvas, 0, 0, sampleW, sampleH);

    const sharp = applySharpness(
      ctx.getImageData(0, 0, sampleW, sampleH).data,
      sampleW,
      sampleH,
      sharpness
    );

    const lumBuf = new Float32Array(sampleW * sampleH);
    const rgbBuf = new Uint8ClampedArray(sampleW * sampleH * 3);

    for (let i = 0; i < sampleW * sampleH; i++) {
      const [r, g, b] = adjustPixel(
        sharp[i * 3], sharp[i * 3 + 1], sharp[i * 3 + 2],
        brightnessOffset, contrastFactor, options.invert, grayscale
      );
      rgbBuf[i * 3] = r;
      rgbBuf[i * 3 + 1] = g;
      rgbBuf[i * 3 + 2] = b;
      lumBuf[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    }

    // Optional Floyd–Steinberg dithering for crisp photographic dot shading
    const threshold = 112;
    if (useDither) {
      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const i = y * sampleW + x;
          const oldVal = lumBuf[i];
          const newVal = oldVal >= threshold ? 255 : 0;
          const err = oldVal - newVal;
          lumBuf[i] = newVal;
          if (x + 1 < sampleW) lumBuf[i + 1] += err * (7 / 16);
          if (y + 1 < sampleH) {
            if (x > 0) lumBuf[i + sampleW - 1] += err * (3 / 16);
            lumBuf[i + sampleW] += err * (5 / 16);
            if (x + 1 < sampleW) lumBuf[i + sampleW + 1] += err * (1 / 16);
          }
        }
      }
    }

    // Standard Unicode Braille dot bit layout: [dx][dy] -> bitmask
    const dotBits: [number, number, number][] = [
      [0, 0, 0x01],
      [0, 1, 0x02],
      [0, 2, 0x04],
      [1, 0, 0x08],
      [1, 1, 0x10],
      [1, 2, 0x20],
      [0, 3, 0x40],
      [1, 3, 0x80],
    ];

    const lines: string[] = [];
    const colorRows: AsciiColorCell[][] = [];

    for (let ry = 0; ry < rows; ry++) {
      let rowText = '';
      const cells: AsciiColorCell[] = [];
      for (let rx = 0; rx < targetW; rx++) {
        let mask = 0;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let litCount = 0;

        for (let d = 0; d < dotBits.length; d++) {
          const [dx, dy, bit] = dotBits[d];
          const px = rx * 2 + dx;
          const py = ry * 4 + dy;
          const pIdx = py * sampleW + px;
          const isLit = useDither ? lumBuf[pIdx] > 127 : lumBuf[pIdx] >= threshold;
          if (isLit) {
            mask |= bit;
            rSum += rgbBuf[pIdx * 3];
            gSum += rgbBuf[pIdx * 3 + 1];
            bSum += rgbBuf[pIdx * 3 + 2];
            litCount++;
          }
        }

        if (mask === 0) {
          rowText += ' ';
          cells.push({ ch: ' ', r: 0, g: 0, b: 0 });
        } else {
          const ch = String.fromCharCode(0x2800 + mask);
          rowText += ch;
          cells.push({
            ch,
            r: Math.round(rSum / litCount),
            g: Math.round(gSum / litCount),
            b: Math.round(bSum / litCount),
          });
        }
      }

      const trimmed = rowText.replace(/\s+$/, '');
      lines.push(trimmed);
      colorRows.push(cells.slice(0, trimmed.length));
    }

    return trimBlankRows(lines, colorRows);
  }

  // -------------------------------------------------------------------------
  // MODE 3: Character-Ramp Modes (detailed / blocks / hash / hex / dots / binary)
  // -------------------------------------------------------------------------
  const ramp = CHAR_RAMPS[options.charset] || CHAR_RAMPS.detailed;
  const targetH = Math.max(10, Math.min(46, Math.round(targetW * aspect * 0.48)));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { lines: [], colorRows: [] };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = options.invert ? '#ffffff' : '#000000';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(sourceCanvas, 0, 0, targetW, targetH);

  const sharp = applySharpness(
    ctx.getImageData(0, 0, targetW, targetH).data,
    targetW,
    targetH,
    sharpness
  );

  const lumBuf = new Float32Array(targetW * targetH);
  const rgbBuf = new Uint8ClampedArray(targetW * targetH * 3);

  for (let i = 0; i < targetW * targetH; i++) {
    const [r, g, b] = adjustPixel(
      sharp[i * 3], sharp[i * 3 + 1], sharp[i * 3 + 2],
      brightnessOffset, contrastFactor, options.invert, grayscale
    );
    rgbBuf[i * 3] = r;
    rgbBuf[i * 3 + 1] = g;
    rgbBuf[i * 3 + 2] = b;
    lumBuf[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  const lines: string[] = [];
  const colorRows: AsciiColorCell[][] = [];
  const maxIdx = ramp.length - 1;

  for (let y = 0; y < targetH; y++) {
    let rowText = '';
    const cells: AsciiColorCell[] = [];
    for (let x = 0; x < targetW; x++) {
      const i = y * targetW + x;
      const lum = Math.max(0, Math.min(255, lumBuf[i]));
      const norm = lum / 255;
      const quant = Math.round(norm * maxIdx);
      const ch = ramp[Math.max(0, Math.min(maxIdx, quant))];

      if (useDither && ramp.length <= 16) {
        const err = lum - (quant / maxIdx) * 255;
        if (x + 1 < targetW) lumBuf[i + 1] += err * (7 / 16) * 0.65;
        if (y + 1 < targetH) {
          if (x > 0) lumBuf[i + targetW - 1] += err * (3 / 16) * 0.65;
          lumBuf[i + targetW] += err * (5 / 16) * 0.65;
          if (x + 1 < targetW) lumBuf[i + targetW + 1] += err * (1 / 16) * 0.65;
        }
      }

      rowText += ch;
      cells.push({
        ch,
        r: rgbBuf[i * 3],
        g: rgbBuf[i * 3 + 1],
        b: rgbBuf[i * 3 + 2],
      });
    }

    const trimmed = rowText.replace(/\s+$/, '');
    lines.push(trimmed);
    colorRows.push(cells.slice(0, trimmed.length));
  }

  return trimBlankRows(lines, colorRows);
}

/**
 * Converts an image data URL (PNG/JPG/WebP) into terminal ASCII lines using Canvas.
 */
export function convertImageToAscii(
  dataUrl: string,
  options: AsciiConvertOptions
): Promise<string[]> {
  return convertImageToAsciiFull(dataUrl, options).then((res) => res.lines);
}

/**
 * Converts an image data URL into both monochrome ASCII lines and per-cell RGB/BG colors.
 */
export function convertImageToAsciiFull(
  dataUrl: string,
  options: AsciiConvertOptions
): Promise<AsciiConvertResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const temp = document.createElement('canvas');
        temp.width = Math.max(1, img.width);
        temp.height = Math.max(1, img.height);
        const ctx = temp.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(convertCanvasToAscii(temp, options));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
}
