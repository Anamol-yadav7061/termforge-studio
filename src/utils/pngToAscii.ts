import { AsciiCharset, AsciiColorCell } from '../types/config';

const CHAR_RAMPS: Record<AsciiCharset, string> = {
  hash: ' .:-=#',
  blocks: ' ░▒▓█',
  detailed: ' .:-=+*#%@',
  binary: ' 01',
};

export interface AsciiConvertOptions {
  width: number;
  charset: AsciiCharset;
  invert: boolean;
  brightness?: number; // -80 to +80
  contrast?: number;   // -80 to +80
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
 * Converts an HTMLCanvasElement into both monochrome ASCII lines and per-cell RGB data.
 * Runs 100% locally in the browser.
 */
export function convertCanvasToAscii(
  sourceCanvas: HTMLCanvasElement,
  options: AsciiConvertOptions
): AsciiConvertResult {
  const ramp = CHAR_RAMPS[options.charset] || CHAR_RAMPS.hash;
  const targetW = Math.max(20, Math.min(68, Math.round(options.width)));
  const aspect = sourceCanvas.height / Math.max(1, sourceCanvas.width);
  // Terminal characters are roughly twice as tall as wide, so multiply height by 0.48
  const targetH = Math.max(8, Math.min(34, Math.round(targetW * aspect * 0.48)));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { lines: [], colorRows: [] };
  }

  ctx.fillStyle = options.invert ? '#ffffff' : '#000000';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(sourceCanvas, 0, 0, targetW, targetH);

  const pixels = ctx.getImageData(0, 0, targetW, targetH).data;
  const brightnessOffset = Math.max(-100, Math.min(100, options.brightness ?? 0)) * 2.1;
  const contrastVal = Math.max(-200, Math.min(200, options.contrast ?? 10));
  const contrastFactor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));

  const lines: string[] = [];
  const colorRows: AsciiColorCell[][] = [];

  for (let y = 0; y < targetH; y++) {
    let rowText = '';
    const cells: AsciiColorCell[] = [];
    for (let x = 0; x < targetW; x++) {
      const idx = (y * targetW + x) * 4;
      const a = pixels[idx + 3] / 255;

      let r = pixels[idx] * a;
      let g = pixels[idx + 1] * a;
      let b = pixels[idx + 2] * a;

      // Apply brightness and contrast
      r = clampByte(contrastFactor * (r + brightnessOffset - 128) + 128);
      g = clampByte(contrastFactor * (g + brightnessOffset - 128) + 128);
      b = clampByte(contrastFactor * (b + brightnessOffset - 128) + 128);

      if (options.invert) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (options.grayscale) {
        const gray = clampByte(lum);
        r = gray;
        g = gray;
        b = gray;
      }

      const norm = Math.max(0, Math.min(1, lum / 255));
      const charIdx = Math.min(ramp.length - 1, Math.floor(norm * ramp.length));
      const ch = ramp[charIdx];

      rowText += ch;
      cells.push({ ch, r, g, b });
    }

    const trimmed = rowText.replace(/\s+$/, '');
    lines.push(trimmed);
    colorRows.push(cells.slice(0, trimmed.length));
  }

  // Trim blank top and bottom rows while keeping lines and colorRows aligned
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
 * Converts an image data URL (PNG/JPG/WebP) into terminal ASCII lines using Canvas.
 * Runs 100% locally in the browser with zero network uploads.
 */
export function convertImageToAscii(
  dataUrl: string,
  options: AsciiConvertOptions
): Promise<string[]> {
  return convertImageToAsciiFull(dataUrl, options).then((res) => res.lines);
}

/**
 * Converts an image data URL into both monochrome ASCII lines and per-cell RGB colors.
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
