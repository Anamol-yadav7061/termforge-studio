import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Brush,
  Eraser,
  Minus,
  Square,
  Circle,
  Type,
  Sparkles,
  Upload,
  Download,
  Undo2,
  Redo2,
  Trash2,
  FlipHorizontal2,
  FlipVertical2,
  RotateCw,
  Palette,
  RotateCcw,
} from 'lucide-react';
import { AsciiCharset, TerminalConfig, UiLanguage } from '../types/config';
import { convertCanvasToAscii } from '../utils/pngToAscii';

interface PictureStudioCardProps {
  lang: UiLanguage;
  config: TerminalConfig;
  onChange: (patch: Partial<TerminalConfig>) => void;
}

type DrawTool = 'brush' | 'eraser' | 'line' | 'rect' | 'circle' | 'text' | 'symbol';

const CANVAS_W = 480;
const CANVAS_H = 260;

const COLOR_SWATCHES = [
  '#22ff66',
  '#00e5ff',
  '#ffffff',
  '#facc15',
  '#ff4d6d',
  '#a855f7',
  '#fb923c',
  '#60a5fa',
];

const QUICK_SYMBOLS = ['★', '◆', '⚡', '♥', '>_', '#', '@', '✦', '♛', '▲', '●', '☠'];

const CHARSET_OPTIONS: { id: AsciiCharset; labelHi: string; labelEn: string }[] = [
  { id: 'hash', labelHi: '# हैश', labelEn: '# Hash' },
  { id: 'blocks', labelHi: '█ ब्लॉक', labelEn: '█ Block' },
  { id: 'detailed', labelHi: '@%#* डिटेल', labelEn: '@%#* Detail' },
  { id: 'binary', labelHi: '01 बाइनरी', labelEn: '01 Binary' },
];

export const PictureStudioCard: React.FC<PictureStudioCardProps> = ({
  lang,
  config,
  onChange,
}) => {
  const isHi = lang === 'hi';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const snapshotBeforeShapeRef = useRef<ImageData | null>(null);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const drawingRef = useRef<boolean>(false);

  const [tool, setTool] = useState<DrawTool>('brush');
  const [brushColor, setBrushColor] = useState('#22ff66');
  const [brushSize, setBrushSize] = useState(8);
  const [stampText, setStampText] = useState(config.username || 'ANMOL');
  const [stampSymbol, setStampSymbol] = useState('⚡');
  const [stampSize, setStampSize] = useState(42);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncHistoryFlags = () => {
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
  };

  const pushSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const nextHistory = historyRef.current.slice(0, historyIdxRef.current + 1);
    nextHistory.push(snap);
    if (nextHistory.length > 22) {
      nextHistory.shift();
    }
    historyRef.current = nextHistory;
    historyIdxRef.current = nextHistory.length - 1;
    syncHistoryFlags();
  }, []);

  const syncToAscii = useCallback(
    (
      overrideOpts?: Partial<{
        width: number;
        charset: AsciiCharset;
        invert: boolean;
        brightness: number;
        contrast: number;
        grayscale: boolean;
      }>
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const result = convertCanvasToAscii(canvas, {
        width: overrideOpts?.width ?? config.asciiWidth,
        charset: overrideOpts?.charset ?? config.asciiCharset,
        invert: overrideOpts?.invert ?? config.asciiInvert,
        brightness: overrideOpts?.brightness ?? config.asciiBrightness,
        contrast: overrideOpts?.contrast ?? config.asciiContrast,
        grayscale: overrideOpts?.grayscale ?? config.asciiGrayscale,
      });

      const nonEmpty = result.lines.some((line) => line.trim().length > 0);
      if (nonEmpty) {
        onChange({
          customAsciiArt: result.lines,
          customAsciiColorRows: result.colorRows,
        });
      }
    },
    [
      config.asciiWidth,
      config.asciiCharset,
      config.asciiInvert,
      config.asciiBrightness,
      config.asciiContrast,
      config.asciiGrayscale,
      onChange,
    ]
  );

  // Initialize crisp AMOLED canvas background on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pushSnapshot();
  }, [pushSnapshot]);

  // Re-convert whenever filters or charset change (if user has drawn or uploaded)
  useEffect(() => {
    if (!hasContent) return;
    syncToAscii();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.asciiWidth,
    config.asciiCharset,
    config.asciiInvert,
    config.asciiBrightness,
    config.asciiContrast,
    config.asciiGrayscale,
  ]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);

    if (tool === 'text' || tool === 'symbol') {
      const value = tool === 'text' ? stampText.trim() : stampSymbol;
      if (!value) return;
      ctx.save();
      ctx.fillStyle = brushColor;
      ctx.font = `700 ${stampSize}px "Bricolage Grotesque", "Noto Sans Devanagari", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, x, y);
      ctx.restore();
      setHasContent(true);
      pushSnapshot();
      syncToAscii();
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    startPtRef.current = { x, y };

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      snapshotBeforeShapeRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    ctx.strokeStyle = tool === 'eraser' ? '#000000' : brushColor;
    // Draw a dot for single click
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);

    if (tool === 'brush' || tool === 'eraser') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = brushSize;
      ctx.strokeStyle = tool === 'eraser' ? '#000000' : brushColor;
      ctx.beginPath();
      const prev = startPtRef.current || { x, y };
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
      startPtRef.current = { x, y };
      return;
    }

    const base = snapshotBeforeShapeRef.current;
    const start = startPtRef.current;
    if (!base || !start) return;
    ctx.putImageData(base, 0, 0);
    ctx.save();
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = Math.max(2, Math.round(brushSize * 0.65));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (tool === 'line') {
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (tool === 'rect') {
      ctx.strokeRect(start.x, start.y, x - start.x, y - start.y);
    } else if (tool === 'circle') {
      const rx = Math.abs(x - start.x) / 2;
      const ry = Math.abs(y - start.y) / 2;
      const cx = (start.x + x) / 2;
      const cy = (start.y + y) / 2;
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    startPtRef.current = null;
    snapshotBeforeShapeRef.current = null;
    if (e && canvasRef.current?.hasPointerCapture(e.pointerId)) {
      canvasRef.current.releasePointerCapture(e.pointerId);
    }
    setHasContent(true);
    pushSnapshot();
    syncToAscii();
  };

  const handleUndo = () => {
    if (historyIdxRef.current <= 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyIdxRef.current -= 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryFlags();
    syncToAscii();
  };

  const handleRedo = () => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyIdxRef.current += 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryFlags();
    syncToAscii();
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasContent(false);
    pushSnapshot();
    onChange({
      customAsciiArt: [],
      customAsciiColorRows: [],
      asciiFileName: '',
    });
  };

  const handleTransform = (kind: 'flipH' | 'flipV' | 'rotate90') => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    const copyCtx = copy.getContext('2d');
    if (!copyCtx) return;
    copyCtx.drawImage(canvas, 0, 0);

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (kind === 'flipH') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(copy, 0, 0);
    } else if (kind === 'flipV') {
      ctx.translate(0, canvas.height);
      ctx.scale(1, -1);
      ctx.drawImage(copy, 0, 0);
    } else {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      const scale = Math.min(canvas.width / canvas.height, canvas.height / canvas.width);
      ctx.scale(scale, scale);
      ctx.drawImage(copy, -canvas.width / 2, -canvas.height / 2);
    }
    ctx.restore();
    setHasContent(true);
    pushSnapshot();
    syncToAscii();
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(isHi ? 'कृपया PNG, JPG या WebP फ़ोटो चुनें।' : 'Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg(isHi ? 'फ़ोटो का आकार 6 MB से कम रखें।' : 'Please keep image size under 6 MB.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        const dx = (canvas.width - drawW) / 2;
        const dy = (canvas.height - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        setHasContent(true);
        onChange({ asciiFileName: file.name });
        pushSnapshot();
        syncToAscii();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Bake active filters into downloaded PNG
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    const filterParts = [
      `brightness(${100 + config.asciiBrightness}%)`,
      `contrast(${100 + config.asciiContrast}%)`,
    ];
    if (config.asciiGrayscale) filterParts.push('grayscale(100%)');
    if (config.asciiInvert) filterParts.push('invert(100%)');
    ctx.filter = filterParts.join(' ');
    ctx.drawImage(canvas, 0, 0);

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `${(config.username || 'termforge').toLowerCase().replace(/[^a-z0-9]/g, '')}-picture.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const toolsList: { id: DrawTool; icon: React.ReactNode; labelHi: string; labelEn: string }[] = [
    { id: 'brush', icon: <Brush className="w-3.5 h-3.5" />, labelHi: 'ब्रश', labelEn: 'Brush' },
    { id: 'eraser', icon: <Eraser className="w-3.5 h-3.5" />, labelHi: 'इरेज़र', labelEn: 'Eraser' },
    { id: 'line', icon: <Minus className="w-3.5 h-3.5" />, labelHi: 'लाइन', labelEn: 'Line' },
    { id: 'rect', icon: <Square className="w-3.5 h-3.5" />, labelHi: 'बॉक्स', labelEn: 'Box' },
    { id: 'circle', icon: <Circle className="w-3.5 h-3.5" />, labelHi: 'सर्कल', labelEn: 'Circle' },
    { id: 'text', icon: <Type className="w-3.5 h-3.5" />, labelHi: 'टेक्स्ट', labelEn: 'Text' },
    { id: 'symbol', icon: <Sparkles className="w-3.5 h-3.5" />, labelHi: 'सिंबल', labelEn: 'Symbol' },
  ];

  const cssFilter = [
    `brightness(${100 + config.asciiBrightness}%)`,
    `contrast(${100 + config.asciiContrast}%)`,
    config.asciiGrayscale ? 'grayscale(100%)' : '',
    config.asciiInvert ? 'invert(100%)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="p-5 sm:p-6 rounded-xl bg-[#0e1117] border border-[#1f2533] space-y-5">
      {/* Top Heading + Primary Upload / Save Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h3
            className="text-lg font-bold text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isHi ? 'पिक्चर व ड्रॉइंग स्टूडियो (फ़ोटो या कैनवास से टर्मिनल आर्ट)' : 'Picture & Drawing Studio (Photo or Canvas to Terminal Art)'}
          </h3>
          <p className="text-xs text-slate-400">
            {isHi
              ? 'अपनी PNG/JPG फ़ोटो अपलोड करें या सीधे नीचे कैनवास पर चित्र बनाएँ — यह तुरंत टर्मिनल प्रीव्यू, .sh और .py फ़ाइल में जुड़ जाएगा।'
              : 'Upload any PNG/JPG photo or draw directly on the canvas below — it updates your live terminal preview, .sh, and .py exports instantly.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUploadFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#04100b] hover:opacity-90 rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
            style={{ backgroundColor: 'var(--site-accent)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            {isHi ? 'फ़ोटो अपलोड करें' : 'Upload Photo'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#141923] hover:bg-[#1e2534] border border-[#2a3347] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" style={{ color: 'var(--site-accent)' }} />
            {isHi ? 'PNG सेव करें' : 'Save PNG'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs text-rose-400">{errorMsg}</p>
      )}

      {/* Main 2-Column Workspace: Canvas Left + Controls Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Drawing Canvas */}
        <div className="lg:col-span-7 space-y-3">
          {/* Drawing Tool Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {toolsList.map((t) => {
                const active = tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1a2232] text-slate-50'
                        : 'bg-[#12161f] text-slate-400 border-[#202736] hover:text-slate-200'
                    }`}
                    style={active ? { borderColor: 'var(--site-accent)', color: 'var(--site-accent)' } : undefined}
                  >
                    {t.icon}
                    {isHi ? t.labelHi : t.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                title={isHi ? 'वापस जाएँ' : 'Undo'}
                aria-label="Undo"
                className="p-1.5 rounded-lg bg-[#12161f] hover:bg-[#1c2331] disabled:opacity-35 text-slate-300 border border-[#202736] cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                title={isHi ? 'आगे जाएँ' : 'Redo'}
                aria-label="Redo"
                className="p-1.5 rounded-lg bg-[#12161f] hover:bg-[#1c2331] disabled:opacity-35 text-slate-300 border border-[#202736] cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleTransform('flipH')}
                title={isHi ? 'आड़ा पलटें' : 'Flip Horizontal'}
                aria-label="Flip Horizontal"
                className="p-1.5 rounded-lg bg-[#12161f] hover:bg-[#1c2331] text-slate-300 border border-[#202736] cursor-pointer"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleTransform('flipV')}
                title={isHi ? 'खड़ा पलटें' : 'Flip Vertical'}
                aria-label="Flip Vertical"
                className="p-1.5 rounded-lg bg-[#12161f] hover:bg-[#1c2331] text-slate-300 border border-[#202736] cursor-pointer"
              >
                <FlipVertical2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleTransform('rotate90')}
                title={isHi ? '90° घुमाएँ' : 'Rotate 90 degrees'}
                aria-label="Rotate 90 degrees"
                className="p-1.5 rounded-lg bg-[#12161f] hover:bg-[#1c2331] text-slate-300 border border-[#202736] cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClearCanvas}
                title={isHi ? 'कैनवास साफ़ करें' : 'Clear canvas'}
                aria-label="Clear canvas"
                className="p-1.5 rounded-lg bg-[#12161f] hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-[#202736] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Canvas Surface */}
          <div className="rounded-xl overflow-hidden border border-[#242c3e] bg-black relative">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              onPointerLeave={finishStroke}
              style={{ filter: cssFilter }}
              className="w-full h-auto block cursor-crosshair touch-none select-none"
            />
            {!hasContent && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-500 text-center px-4">
                {isHi
                  ? 'यहाँ माउस या उंगली से चित्र बनाएँ, या ऊपर से फ़ोटो अपलोड करें'
                  : 'Draw here with mouse or touch, or upload a photo above'}
              </div>
            )}
          </div>

          {/* Conditional Text / Symbol Stamp Controls */}
          {(tool === 'text' || tool === 'symbol') && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              {tool === 'text' ? (
                <input
                  type="text"
                  value={stampText}
                  onChange={(e) => setStampText(e.target.value)}
                  placeholder={isHi ? 'कैनवास पर लिखने के लिए टेक्स्ट...' : 'Text to stamp on canvas...'}
                  className="flex-1 min-w-[160px] px-3 py-1.5 bg-[#12161f] border border-[#242c3e] rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500/60"
                />
              ) : (
                <div className="flex flex-wrap items-center gap-1">
                  {QUICK_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => setStampSymbol(sym)}
                      className={`w-8 h-8 rounded-lg border text-sm font-mono cursor-pointer transition-colors ${
                        stampSymbol === sym
                          ? 'bg-[#1c2331] text-slate-50'
                          : 'bg-[#12161f] text-slate-300 border-[#202736] hover:bg-[#1a202e]'
                      }`}
                      style={stampSymbol === sym ? { borderColor: 'var(--site-accent)' } : undefined}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 text-slate-400 shrink-0 tabular-nums">
                <span>{isHi ? 'साइज़' : 'Size'}: {stampSize}px</span>
                <input
                  type="range"
                  min={18}
                  max={92}
                  value={stampSize}
                  onChange={(e) => setStampSize(Number(e.target.value))}
                  className="w-24 accent-emerald-500"
                />
              </label>
              <span className="text-slate-500 w-full sm:w-auto">
                {isHi ? 'कैनवास पर कहीं भी क्लिक करके चिपकाएँ' : 'Click anywhere on canvas to stamp'}
              </span>
            </div>
          )}
        </div>

        {/* Right: Color, Brush, Filters & ASCII Output Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Brush Color & Size */}
          <div className="space-y-2.5 pb-4 border-b border-[#1c2331]">
            <div className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" style={{ color: 'var(--site-accent)' }} />
                {isHi ? 'रंग व ब्रश साइज़' : 'Color & Brush Size'}
              </span>
              <span className="font-mono text-slate-400 tabular-nums">{brushSize}px</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setBrushColor(hex);
                    if (tool === 'eraser') setTool('brush');
                  }}
                  aria-label={`Color ${hex}`}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    brushColor === hex ? 'scale-110 ring-2 ring-white/80' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                value={brushColor}
                onChange={(e) => {
                  setBrushColor(e.target.value);
                  if (tool === 'eraser') setTool('brush');
                }}
                aria-label="Custom brush color"
                className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
              />
            </div>
            <input
              type="range"
              min={2}
              max={32}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Real-Time Image Filters */}
          <div className="space-y-2.5 pb-4 border-b border-[#1c2331]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">
                {isHi ? 'फ़िल्टर (ब्राइटनेस / कॉन्ट्रास्ट / इनवर्ट)' : 'Filters (Brightness / Contrast / Invert)'}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    asciiBrightness: 0,
                    asciiContrast: 10,
                    asciiInvert: false,
                    asciiGrayscale: false,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {isHi ? 'रीसेट' : 'Reset'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-400 tabular-nums">
              <label className="space-y-1">
                <span className="flex justify-between">
                  <span>{isHi ? 'ब्राइटनेस' : 'Brightness'}</span>
                  <span>{config.asciiBrightness}</span>
                </span>
                <input
                  type="range"
                  min={-80}
                  max={80}
                  value={config.asciiBrightness}
                  onChange={(e) => onChange({ asciiBrightness: Number(e.target.value) })}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between">
                  <span>{isHi ? 'कॉन्ट्रास्ट' : 'Contrast'}</span>
                  <span>{config.asciiContrast}</span>
                </span>
                <input
                  type="range"
                  min={-60}
                  max={80}
                  value={config.asciiContrast}
                  onChange={(e) => onChange({ asciiContrast: Number(e.target.value) })}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onChange({ asciiInvert: !config.asciiInvert })}
                className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer transition-colors ${
                  config.asciiInvert
                    ? 'bg-[#1c2331] text-slate-50 border-slate-500'
                    : 'bg-[#12161f] text-slate-400 border-[#202736] hover:text-slate-200'
                }`}
              >
                {isHi ? 'इनवर्ट' : 'Invert'}
              </button>
              <button
                type="button"
                onClick={() => onChange({ asciiGrayscale: !config.asciiGrayscale })}
                className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer transition-colors ${
                  config.asciiGrayscale
                    ? 'bg-[#1c2331] text-slate-50 border-slate-500'
                    : 'bg-[#12161f] text-slate-400 border-[#202736] hover:text-slate-200'
                }`}
              >
                {isHi ? 'ब्लैक एंड व्हाइट' : 'Grayscale'}
              </button>
            </div>
          </div>

          {/* ASCII Output Format & TrueColor Mode */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                {isHi ? 'ASCII आउटपुट स्टाइल' : 'ASCII Output Style'}
              </span>
              <button
                type="button"
                onClick={() => onChange({ asciiColorMode: !config.asciiColorMode })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                  config.asciiColorMode
                    ? 'bg-[#1a2232] text-slate-50'
                    : 'bg-[#12161f] text-slate-400 border-[#202736]'
                }`}
                style={
                  config.asciiColorMode
                    ? { borderColor: 'var(--site-accent)', color: 'var(--site-accent)' }
                    : undefined
                }
              >
                {config.asciiColorMode
                  ? isHi ? 'रंगीन मोड चालू' : 'Color Mode: ON'
                  : isHi ? 'मोनोक्रोम मोड' : 'Monochrome Mode'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
              {CHARSET_OPTIONS.map((opt) => {
                const active = config.asciiCharset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ asciiCharset: opt.id })}
                    className={`px-2.5 py-1.5 text-xs font-mono rounded-lg border cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1c2331] text-slate-50'
                        : 'bg-[#12161f] text-slate-400 border-[#202736] hover:text-slate-200'
                    }`}
                    style={active ? { borderColor: 'var(--site-accent)', color: 'var(--site-accent)' } : undefined}
                  >
                    {isHi ? opt.labelHi : opt.labelEn}
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1 text-[11px] text-slate-400 tabular-nums">
              <span className="flex justify-between">
                <span>{isHi ? 'टर्मिनल चौड़ाई (कॉलम)' : 'Terminal ASCII Width (cols)'}</span>
                <span>{config.asciiWidth}</span>
              </span>
              <input
                type="range"
                min={20}
                max={68}
                value={config.asciiWidth}
                onChange={(e) => onChange({ asciiWidth: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </label>

            {config.customAsciiArt.length > 0 && (
              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <span className="text-slate-400 truncate">
                  {config.asciiFileName
                    ? `${isHi ? 'लागू:' : 'Active:'} ${config.asciiFileName}`
                    : isHi ? 'आपकी ड्रॉइंग टर्मिनल पर लागू है' : 'Custom drawing applied to terminal'}
                </span>
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="text-rose-400 hover:text-rose-300 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isHi ? 'हटाएँ' : 'Remove'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
