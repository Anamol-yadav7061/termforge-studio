export type LogoPresetId =
  | 'kali'
  | 'termux'
  | 'arch'
  | 'linux'
  | 'windows'
  | 'macos'
  | 'shield'
  | 'skull';

export type WatermarkPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'center';

export type AsciiFrameStyle = 'none' | 'single' | 'double' | 'heavy' | 'ascii';

export interface LogoPreset {
  id: LogoPresetId;
  labelHi: string;
  labelEn: string;
  defaultColor: string;
  tag: string;
}

export const LOGO_PRESETS: LogoPreset[] = [
  { id: 'kali', labelHi: 'काली लिनक्स', labelEn: 'Kali Dragon', defaultColor: '#38bdf8', tag: 'KALI' },
  { id: 'termux', labelHi: 'टर्मक्स >_', labelEn: 'Termux', defaultColor: '#d4d4d4', tag: 'TERMUX' },
  { id: 'arch', labelHi: 'आर्क लिनक्स', labelEn: 'Arch Linux', defaultColor: '#60a5fa', tag: 'ARCH' },
  { id: 'linux', labelHi: 'लिनक्स टक्स', labelEn: 'Linux Tux', defaultColor: '#f5f5f5', tag: 'LINUX' },
  { id: 'windows', labelHi: 'विंडोज़', labelEn: 'Windows', defaultColor: '#38bdf8', tag: 'WIN' },
  { id: 'macos', labelHi: 'मैकओएस', labelEn: 'macOS', defaultColor: '#e5e5e5', tag: 'MAC' },
  { id: 'shield', labelHi: 'बग बाउंटी शील्ड', labelEn: 'Bug Shield', defaultColor: '#f5f5f5', tag: 'SEC' },
  { id: 'skull', labelHi: 'पेंटेस्ट स्कल', labelEn: 'Cyber Skull', defaultColor: '#d4d4d4', tag: 'ROOT' },
];

/**
 * Draws crisp vector logo emblems directly onto any HTMLCanvasElement.
 * Coordinates are normalized around (cx, cy) with bounding box `size × size`.
 */
export function drawLogoToCanvas(
  ctx: CanvasRenderingContext2D,
  logoId: LogoPresetId,
  cx: number,
  cy: number,
  size: number,
  color: string,
  opacity = 1
): void {
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.globalAlpha = Math.max(0.08, Math.min(1, opacity));
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (logoId) {
    case 'kali': {
      // Stylized Kali Linux curved dragon emblem (sharp crisp silhouette)
      ctx.beginPath();
      ctx.moveTo(-36, -12);
      ctx.quadraticCurveTo(-24, -44, 16, -40);
      ctx.quadraticCurveTo(38, -37, 42, -16);
      ctx.lineTo(30, -24);
      ctx.lineTo(36, -8);
      ctx.quadraticCurveTo(22, -18, 6, -18);
      ctx.quadraticCurveTo(-8, -18, -6, -6);
      ctx.quadraticCurveTo(-2, 4, 18, 8);
      ctx.quadraticCurveTo(40, 12, 44, 30);
      ctx.quadraticCurveTo(24, 24, 6, 20);
      ctx.quadraticCurveTo(-18, 15, -24, 34);
      ctx.lineTo(-14, 44);
      ctx.quadraticCurveTo(-36, 36, -34, 12);
      ctx.quadraticCurveTo(-32, -2, -18, -6);
      ctx.quadraticCurveTo(-28, -10, -36, -12);
      ctx.closePath();
      ctx.fill();

      // Sharp dragon crest spikes & horn details
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-2, -39);
      ctx.lineTo(8, -50);
      ctx.moveTo(14, -37);
      ctx.lineTo(26, -47);
      ctx.moveTo(-18, -28);
      ctx.lineTo(-28, -36);
      ctx.stroke();

      // Tail swoosh
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-40, 36);
      ctx.quadraticCurveTo(-16, 46, 22, 36);
      ctx.quadraticCurveTo(38, 32, 46, 38);
      ctx.stroke();

      // Eye cutout
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(20, -28, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'termux': {
      // Classic Termux rounded terminal badge with crisp >_ prompt
      ctx.lineWidth = 6.5;
      roundRectPath(ctx, -40, -36, 80, 72, 14);
      ctx.stroke();

      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-22, -14);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-22, 14);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(6, 15);
      ctx.lineTo(26, 15);
      ctx.stroke();
      break;
    }

    case 'arch': {
      // Arch Linux sharp pinnacle emblem
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.quadraticCurveTo(10, -22, 22, 2);
      ctx.quadraticCurveTo(34, 24, 42, 40);
      ctx.quadraticCurveTo(22, 30, 12, 26);
      ctx.quadraticCurveTo(11, 10, 0, 8);
      ctx.quadraticCurveTo(-11, 10, -12, 26);
      ctx.quadraticCurveTo(-22, 30, -42, 40);
      ctx.quadraticCurveTo(-30, 16, -20, -4);
      ctx.quadraticCurveTo(-8, -28, 0, -44);
      ctx.closePath();
      ctx.fill();

      // Subtle notch on left slope
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(-3, -6);
      ctx.stroke();
      break;
    }

    case 'linux': {
      // Minimal Linux penguin (Tux) silhouette
      ctx.beginPath();
      ctx.arc(0, -22, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 10, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner belly cutout
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.ellipse(0, 13, 15, 21, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.beginPath();
      ctx.arc(-6, -25, 3.8, 0, Math.PI * 2);
      ctx.arc(6, -25, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Beak & feet
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.lineTo(8, -16);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-15, 39, 12, 6, -0.15, 0, Math.PI * 2);
      ctx.ellipse(15, 39, 12, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'windows': {
      // 4-pane clean geometric Windows grid
      const g = 4;
      const sz = 34;
      ctx.fillRect(-sz - g / 2, -sz - g / 2, sz, sz);
      ctx.fillRect(g / 2, -sz - g / 2, sz, sz);
      ctx.fillRect(-sz - g / 2, g / 2, sz, sz);
      ctx.fillRect(g / 2, g / 2, sz, sz);
      break;
    }

    case 'macos': {
      // Clean minimalist apple emblem
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(-16, -24, -36, -12, -34, 12);
      ctx.bezierCurveTo(-32, 30, -18, 42, -8, 38);
      ctx.bezierCurveTo(-2, 35, 2, 35, 8, 38);
      ctx.bezierCurveTo(18, 42, 32, 30, 34, 12);
      ctx.bezierCurveTo(36, -12, 16, -24, 0, -14);
      ctx.closePath();
      ctx.fill();

      // Leaf
      ctx.beginPath();
      ctx.moveTo(2, -20);
      ctx.quadraticCurveTo(6, -38, 22, -40);
      ctx.quadraticCurveTo(20, -24, 2, -20);
      ctx.closePath();
      ctx.fill();

      // Crisp bite cutout
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(34, 4, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'shield': {
      // Security / Bug Bounty shield with checkmark
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(0, -42);
      ctx.lineTo(36, -28);
      ctx.lineTo(32, 8);
      ctx.quadraticCurveTo(22, 30, 0, 44);
      ctx.quadraticCurveTo(-22, 30, -32, 8);
      ctx.lineTo(-36, -28);
      ctx.closePath();
      ctx.stroke();

      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-15, 2);
      ctx.lineTo(-4, 14);
      ctx.lineTo(18, -12);
      ctx.stroke();
      break;
    }

    case 'skull': {
      // Crisp pentest skull emblem
      ctx.beginPath();
      ctx.arc(0, -10, 30, Math.PI, 0, false);
      ctx.lineTo(30, 4);
      ctx.quadraticCurveTo(28, 16, 18, 20);
      ctx.lineTo(18, 36);
      ctx.lineTo(-18, 36);
      ctx.lineTo(-18, 20);
      ctx.quadraticCurveTo(-28, 16, -30, 4);
      ctx.closePath();
      ctx.fill();

      // Eyes & nose cutouts
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(-12, -2, 8.5, 0, Math.PI * 2);
      ctx.arc(12, -2, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(-5, 16);
      ctx.lineTo(5, 16);
      ctx.closePath();
      ctx.fill();

      // Teeth slits
      ctx.fillRect(-9, 24, 3.5, 14);
      ctx.fillRect(-1.75, 24, 3.5, 14);
      ctx.fillRect(5.5, 24, 3.5, 14);
      break;
    }
  }

  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Strips ANSI escape sequences from pasted .ans/.txt art so it renders cleanly and safely.
 */
export function stripAnsiCodes(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '').replace(/\r\n?/g, '\n');
}

export function cleanPastedAscii(
  raw: string,
  options: {
    stripAnsi?: boolean;
    trimEdges?: boolean;
    flipHorizontal?: boolean;
    maxWidth?: number;
    frame?: AsciiFrameStyle;
    title?: string;
    watermarkTag?: string;
  } = {}
): string[] {
  const normalized = options.stripAnsi !== false ? stripAnsiCodes(raw) : raw.replace(/\r\n?/g, '\n');
  let lines = normalized.split('\n').map((l) => l.replace(/\t/g, '  ').replace(/\s+$/, ''));

  if (options.trimEdges !== false) {
    while (lines.length > 0 && lines[0].trim() === '') lines.shift();
    while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    if (nonEmpty.length > 0) {
      const minIndent = Math.min(...nonEmpty.map((l) => (l.match(/^ */)?.[0].length ?? 0)));
      if (minIndent > 0) {
        lines = lines.map((l) => l.slice(minIndent));
      }
    }
  }

  const maxW = Math.max(16, Math.min(120, options.maxWidth ?? 96));
  lines = lines.slice(0, 60).map((l) => l.slice(0, maxW));

  if (options.flipHorizontal) {
    const widest = Math.max(...lines.map((l) => l.length), 0);
    lines = lines.map((l) => {
      const padded = l.padEnd(widest, ' ');
      return Array.from(padded)
        .reverse()
        .join('')
        .replace(/\s+$/, '');
    });
  }

  if (lines.length === 0) return [];

  const framed = applyFrameToAscii(lines, options.frame ?? 'none', options.title);
  if (options.watermarkTag && options.watermarkTag.trim()) {
    const tag = options.watermarkTag.trim();
    const maxLen = Math.max(...framed.map((l) => l.length), tag.length + 2);
    framed.push(`${' '.repeat(Math.max(0, maxLen - tag.length))}${tag}`);
  }
  return framed;
}

const FRAME_CHARS: Record<
  Exclude<AsciiFrameStyle, 'none'>,
  { tl: string; tr: string; bl: string; br: string; h: string; v: string }
> = {
  single: { tl: '┌', tr: '┐', bl: '└', br: '┘', h: '─', v: '│' },
  double: { tl: '╔', tr: '╗', bl: '╚', br: '╝', h: '═', v: '║' },
  heavy: { tl: '┏', tr: '┓', bl: '┗', br: '┛', h: '━', v: '┃' },
  ascii: { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|' },
};

export function applyFrameToAscii(
  lines: string[],
  style: AsciiFrameStyle,
  title?: string
): string[] {
  if (style === 'none' || lines.length === 0) return lines;
  const ch = FRAME_CHARS[style];
  const innerW = Math.max(...lines.map((l) => l.length), (title?.trim().length ?? 0) + 4, 10);
  const cleanTitle = title?.trim() ? ` ${title.trim()} ` : '';
  const topFill = Math.max(0, innerW + 2 - cleanTitle.length);
  const leftFill = Math.floor(topFill / 2);
  const rightFill = topFill - leftFill;

  const top = `${ch.tl}${ch.h.repeat(leftFill)}${cleanTitle}${ch.h.repeat(rightFill)}${ch.tr}`;
  const bottom = `${ch.bl}${ch.h.repeat(innerW + 2)}${ch.br}`;
  const body = lines.map((l) => `${ch.v} ${l.padEnd(innerW, ' ')} ${ch.v}`);
  return [top, ...body, bottom];
}

export const SAMPLE_PASTED_ART = `   ██╗  ██╗ █████╗ ██╗     ██╗
   ██║ ██╔╝██╔══██╗██║     ██║
   █████╔╝ ███████║██║     ██║
   ██╔═██╗ ██╔══██║██║     ██║
   ██║  ██╗██║  ██║███████╗██║
   ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚═╝`;
