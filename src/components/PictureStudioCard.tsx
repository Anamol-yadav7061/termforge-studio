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
  Shield,
  ClipboardPaste,
  FileText,
  ArrowRightToLine,
} from 'lucide-react';
import { AsciiCharset, TerminalConfig, UiLanguage } from '../types/config';
import { convertCanvasToAscii } from '../utils/pngToAscii';
import {
  AsciiFrameStyle,
  LOGO_PRESETS,
  LogoPresetId,
  SAMPLE_PASTED_ART,
  WatermarkPosition,
  cleanPastedAscii,
  drawLogoToCanvas,
} from '../data/asciiLogos';

interface PictureStudioCardProps {
  lang: UiLanguage;
  config: TerminalConfig;
  onChange: (patch: Partial<TerminalConfig>) => void;
}

type StudioMode = 'canvas' | 'logos' | 'paste';
type DrawTool = 'brush' | 'eraser' | 'line' | 'rect' | 'circle' | 'text' | 'symbol';

const CANVAS_W = 560;
const CANVAS_H = 300;

const COLOR_SWATCHES = [
  '#F5F5F5',
  '#D4D4D4',
  '#A3A3A3',
  '#60a5fa',
  '#22d3ee',
  '#facc15',
  '#fb923c',
  '#f87171',
  '#a78bfa',
];

const QUICK_SYMBOLS = ['★', '◆', '⚡', '♥', '>_', '#', '@', '✦', '♛', '▲', '●', '☠'];

const CHARSET_OPTIONS: {
  id: AsciiCharset;
  labelHi: string;
  labelEn: string;
  hintHi: string;
  hintEn: string;
}[] = [
  { id: 'halfblock', labelHi: '▀ HD पिक्सल', labelEn: '▀ HD Pixel', hintHi: 'सबसे साफ़ 2px/अक्षर', hintEn: 'Crispest 2px/cell' },
  { id: 'braille', labelHi: '⣿ HD डॉट', labelEn: '⣿ HD Braille', hintHi: '8 डॉट/अक्षर पोर्ट्रेट', hintEn: '8 dots/cell detail' },
  { id: 'detailed', labelHi: 'A@ डिटेल', labelEn: 'A@ Detail', hintHi: 'गहरा ASCII शेडिंग', hintEn: 'Fine ASCII ramp' },
  { id: 'blocks', labelHi: '█ ब्लॉक', labelEn: '█ Blocks', hintHi: 'सॉफ्ट ब्लॉक शेड', hintEn: 'Shaded blocks' },
  { id: 'hash', labelHi: '# हैश', labelEn: '# Hash', hintHi: 'क्लासिक # आर्ट', hintEn: 'Classic # art' },
  { id: 'hex', labelHi: '0F हेक्स', labelEn: '0F Hex', hintHi: 'हेक्साडेसिमल ग्रिड', hintEn: 'Hex density grid' },
  { id: 'dots', labelHi: '• डॉट्स', labelEn: '• Dots', hintHi: 'मिनिमल डॉट आर्ट', hintEn: 'Clean dot matrix' },
  { id: 'binary', labelHi: '01 बाइनरी', labelEn: '01 Binary', hintHi: '0 और 1 मैट्रिक्स', hintEn: '0/1 matrix art' },
];

const WATERMARK_POSITIONS: { id: WatermarkPosition; labelHi: string; labelEn: string }[] = [
  { id: 'bottom-right', labelHi: 'नीचे दाएँ', labelEn: 'Bottom Right' },
  { id: 'bottom-left', labelHi: 'नीचे बाएँ', labelEn: 'Bottom Left' },
  { id: 'top-right', labelHi: 'ऊपर दाएँ', labelEn: 'Top Right' },
  { id: 'top-left', labelHi: 'ऊपर बाएँ', labelEn: 'Top Left' },
  { id: 'center', labelHi: 'बीच में', labelEn: 'Center' },
];

const FRAME_OPTIONS: { id: AsciiFrameStyle; labelHi: string; labelEn: string }[] = [
  { id: 'none', labelHi: 'कोई नहीं', labelEn: 'None' },
  { id: 'single', labelHi: '┌─ सिंगल', labelEn: '┌─ Single' },
  { id: 'double', labelHi: '╔═ डबल', labelEn: '╔═ Double' },
  { id: 'heavy', labelHi: '┏━ बोल्ड', labelEn: '┏━ Heavy' },
  { id: 'ascii', labelHi: '+- सादा', labelEn: '+- ASCII' },
];

export const PictureStudioCard: React.FC<PictureStudioCardProps> = ({
  lang,
  config,
  onChange,
}) => {
  const isHi = lang === 'hi';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const txtFileRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const snapshotBeforeShapeRef = useRef<ImageData | null>(null);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const drawingRef = useRef<boolean>(false);

  const [mode, setMode] = useState<StudioMode>('canvas');
  const [tool, setTool] = useState<DrawTool>('brush');
  const [brushColor, setBrushColor] = useState('#F5F5F5');
  const [brushSize, setBrushSize] = useState(8);
  const [stampText, setStampText] = useState(config.username || 'ANMOL');
  const [stampSymbol, setStampSymbol] = useState('⚡');
  const [stampSize, setStampSize] = useState(44);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Logo & Watermark controls
  const [selectedLogo, setSelectedLogo] = useState<LogoPresetId>('kali');
  const [logoColor, setLogoColor] = useState('#38bdf8');
  const [watermarkPos, setWatermarkPos] = useState<WatermarkPosition>('bottom-right');
  const [watermarkSize, setWatermarkSize] = useState(72);
  const [watermarkOpacity, setWatermarkOpacity] = useState(75);
  const [watermarkLabel, setWatermarkLabel] = useState('Termux');

  // Paste / .txt ASCII Art controls
  const [rawPaste, setRawPaste] = useState<string>('');
  const [pasteStripAnsi, setPasteStripAnsi] = useState(true);
  const [pasteTrim, setPasteTrim] = useState(true);
  const [pasteFlipH, setPasteFlipH] = useState(false);
  const [pasteMaxW, setPasteMaxW] = useState(72);
  const [pasteFrame, setPasteFrame] = useState<AsciiFrameStyle>('none');
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteWatermarkTag, setPasteWatermarkTag] = useState('');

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

  const syncToAscii = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const result = convertCanvasToAscii(canvas, {
      width: config.asciiWidth,
      charset: config.asciiCharset,
      invert: config.asciiInvert,
      brightness: config.asciiBrightness,
      contrast: config.asciiContrast,
      sharpness: config.asciiSharpness,
      dither: config.asciiDither,
      grayscale: config.asciiGrayscale,
    });

    const nonEmpty = result.lines.some((line) => line.trim().length > 0);
    if (nonEmpty) {
      onChange({
        customAsciiArt: result.lines,
        customAsciiColorRows: result.colorRows,
        asciiArtSource: 'canvas',
      });
    } else {
      setHasContent(false);
      onChange({
        customAsciiArt: [],
        customAsciiColorRows: [],
        asciiFileName: '',
        asciiArtSource: 'canvas',
      });
    }
  }, [
    config.asciiWidth,
    config.asciiCharset,
    config.asciiInvert,
    config.asciiBrightness,
    config.asciiContrast,
    config.asciiSharpness,
    config.asciiDither,
    config.asciiGrayscale,
    onChange,
  ]);

  // Initialize crisp #000000 canvas on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    pushSnapshot();
  }, [pushSnapshot]);

  // Re-convert whenever clarity/filter settings change (when in canvas mode)
  useEffect(() => {
    if (!hasContent || config.asciiArtSource === 'paste') return;
    syncToAscii();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.asciiWidth,
    config.asciiCharset,
    config.asciiInvert,
    config.asciiBrightness,
    config.asciiContrast,
    config.asciiSharpness,
    config.asciiDither,
    config.asciiGrayscale,
  ]);

  const flashInfo = (msg: string) => {
    setErrorMsg(null);
    setInfoMsg(msg);
  };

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

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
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
    setErrorMsg(null);
    setInfoMsg(null);
    pushSnapshot();
    onChange({
      customAsciiArt: [],
      customAsciiColorRows: [],
      asciiFileName: '',
      asciiArtSource: 'canvas',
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
      setErrorMsg(
        isHi ? 'कृपया PNG, JPG या WebP फ़ोटो चुनें।' : 'Please select a PNG, JPG, or WebP image.'
      );
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg(
        isHi ? 'फ़ोटो का आकार 8 MB से कम रखें।' : 'Please keep image size under 8 MB.'
      );
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setErrorMsg(isHi ? 'फ़ाइल पढ़ने में समस्या आई।' : 'Failed to read image file.');
    };
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onerror = () => {
        setErrorMsg(
          isHi
            ? 'यह फ़ोटो लोड नहीं हो सकी। दूसरी PNG/JPG चुनें।'
            : 'Could not decode image. Please try another PNG/JPG.'
        );
      };
      img.onload = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const ratio = Math.min(canvas.width / img.width, canvas.height / img.height);
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        const dx = (canvas.width - drawW) / 2;
        const dy = (canvas.height - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        setHasContent(true);
        onChange({ asciiFileName: file.name, asciiArtSource: 'canvas' });
        pushSnapshot();
        syncToAscii();
        flashInfo(
          isHi
            ? `"${file.name}" HD मोड में लोड हो गई — नीचे साफ़-साफ़ टर्मिनल प्रीव्यू देखें।`
            : `Loaded "${file.name}" in HD mode — see the crisp preview below.`
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Logo & Watermark handlers
  const handleLoadLogoAsArt = (logoId: LogoPresetId, customHex?: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const preset = LOGO_PRESETS.find((l) => l.id === logoId);
    const fillHex = customHex || preset?.defaultColor || logoColor;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawLogoToCanvas(ctx, logoId, canvas.width / 2, canvas.height / 2, 220, fillHex, 1);

    setHasContent(true);
    setSelectedLogo(logoId);
    setLogoColor(fillHex);
    onChange({
      asciiFileName: `${logoId}-logo`,
      asciiArtSource: 'canvas',
    });
    pushSnapshot();
    syncToAscii();
    flashInfo(
      isHi
        ? `${preset?.labelHi || logoId} लोगो मुख्य आर्ट के रूप में लग गया!`
        : `${preset?.labelEn || logoId} logo loaded as main art!`
    );
  };

  const handleStampLogoWatermark = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pad = Math.round(watermarkSize * 0.62) + 14;
    let cx = canvas.width - pad;
    let cy = canvas.height - pad;
    if (watermarkPos === 'bottom-left') {
      cx = pad;
      cy = canvas.height - pad;
    } else if (watermarkPos === 'top-right') {
      cx = canvas.width - pad;
      cy = pad;
    } else if (watermarkPos === 'top-left') {
      cx = pad;
      cy = pad;
    } else if (watermarkPos === 'center') {
      cx = canvas.width / 2;
      cy = canvas.height / 2;
    }

    drawLogoToCanvas(
      ctx,
      selectedLogo,
      cx,
      cy,
      watermarkSize,
      logoColor,
      watermarkOpacity / 100
    );

    if (watermarkLabel.trim()) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.2, watermarkOpacity / 100);
      ctx.fillStyle = logoColor;
      ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(watermarkLabel.trim(), cx, Math.min(canvas.height - 8, cy + watermarkSize * 0.56));
      ctx.restore();
    }

    setHasContent(true);
    onChange({ asciiArtSource: 'canvas' });
    pushSnapshot();
    syncToAscii();
    flashInfo(
      isHi
        ? 'वॉटरमार्क लोगो कैनवास पर जुड़ गया!'
        : 'Watermark logo stamped onto canvas!'
    );
  };

  // Paste / .txt file handlers
  const applyPastedText = useCallback(
    (sourceText: string, fileLabel?: string) => {
      const cleaned = cleanPastedAscii(sourceText, {
        stripAnsi: pasteStripAnsi,
        trimEdges: pasteTrim,
        flipHorizontal: pasteFlipH,
        maxWidth: pasteMaxW,
        frame: pasteFrame,
        title: pasteTitle,
        watermarkTag: pasteWatermarkTag,
      });
      if (cleaned.length === 0) {
        onChange({ customAsciiArt: [], customAsciiColorRows: [], asciiFileName: '' });
        return;
      }
      onChange({
        customAsciiArt: cleaned,
        customAsciiColorRows: [],
        asciiArtSource: 'paste',
        asciiFileName: fileLabel ?? (config.asciiFileName || 'custom-paste.txt'),
      });
    },
    [
      pasteStripAnsi,
      pasteTrim,
      pasteFlipH,
      pasteMaxW,
      pasteFrame,
      pasteTitle,
      pasteWatermarkTag,
      config.asciiFileName,
      onChange,
    ]
  );

  // Re-apply pasted text automatically whenever its formatting options change
  useEffect(() => {
    if (mode !== 'paste' || !rawPaste.trim()) return;
    applyPastedText(rawPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pasteStripAnsi,
    pasteTrim,
    pasteFlipH,
    pasteMaxW,
    pasteFrame,
    pasteTitle,
    pasteWatermarkTag,
  ]);

  const handleImportTxtFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setErrorMsg(
        isHi ? 'टेक्स्ट फ़ाइल का आकार 512 KB से कम रखें।' : 'Please keep text files under 512 KB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setErrorMsg(isHi ? 'टेक्स्ट फ़ाइल पढ़ने में समस्या आई।' : 'Failed to read text file.');
    };
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawPaste(content);
      setMode('paste');
      applyPastedText(content, file.name);
      flashInfo(
        isHi
          ? `"${file.name}" लोड हो गई — इसे नीचे कस्टमाइज़ करें या टर्मिनल में देखें।`
          : `Imported "${file.name}" — customize below or preview in terminal.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSendPasteToCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const cleaned = cleanPastedAscii(rawPaste, {
      stripAnsi: pasteStripAnsi,
      trimEdges: pasteTrim,
      flipHorizontal: pasteFlipH,
      maxWidth: pasteMaxW,
      frame: pasteFrame,
      title: pasteTitle,
      watermarkTag: pasteWatermarkTag,
    });
    if (cleaned.length === 0) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const maxCols = Math.max(...cleaned.map((l) => l.length), 1);
    const fontSize = Math.max(
      7,
      Math.min(20, Math.floor(Math.min((canvas.width - 28) / (maxCols * 0.62), (canvas.height - 28) / (cleaned.length * 1.15))))
    );
    ctx.fillStyle = brushColor;
    ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = 'top';
    const lineH = fontSize * 1.15;
    const blockH = cleaned.length * lineH;
    const blockW = maxCols * fontSize * 0.6;
    const startX = Math.max(12, (canvas.width - blockW) / 2);
    const startY = Math.max(12, (canvas.height - blockH) / 2);
    cleaned.forEach((line, idx) => {
      ctx.fillText(line, startX, startY + idx * lineH);
    });

    setHasContent(true);
    setMode('canvas');
    pushSnapshot();
    syncToAscii();
    flashInfo(
      isHi
        ? 'पेस्ट किया गया डिज़ाइन कैनवास पर आ गया — अब इस पर ब्रश या लोगो वॉटरमार्क लगाएँ!'
        : 'Sent design to canvas — now draw or stamp logos over it!'
    );
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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
    a.download = `${(config.username || 'termforge')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')}-picture.png`;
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
    <div className="ui-card p-5 sm:p-6 rounded-xl space-y-5">
      {/* Top Heading + Primary Upload / Save Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div className="space-y-1 max-w-2xl">
          <h3
            className="text-lg font-bold text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isHi
              ? 'HD पिक्चर, लोगो वॉटरमार्क व पेस्ट स्टूडियो'
              : 'HD Picture, Logo Watermark & Paste Studio'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {isHi
              ? 'अपनी फ़ोटो को HD पिक्सल ब्लॉक (▀) या HD डॉट मैट्रिक्स (⣿) में एकदम साफ़ बनाएँ, Kali/Termux लोगो वॉटरमार्क लगाएँ, या खुद का डिज़ाइन पेस्ट / .txt फ़ाइल से जोड़ें।'
              : 'Render sharp HD photos with TrueColor half-blocks (▀) or 8-dot Braille (⣿), stamp Kali/Termux watermark logos, or paste/import any .txt ASCII art.'}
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
          <input
            ref={txtFileRef}
            type="file"
            accept=".txt,.ans,.asc,.nfo,text/plain"
            onChange={handleImportTxtFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {isHi ? 'फ़ोटो अपलोड करें' : 'Upload Photo'}
          </button>
          <button
            type="button"
            onClick={() => txtFileRef.current?.click()}
            className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {isHi ? '.TXT आर्ट खोलें' : 'Open .TXT Art'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isHi ? 'PNG सेव करें' : 'Save PNG'}
          </button>
        </div>
      </div>

      {/* Mode Switcher: Draw/Photo | Logos & Watermarks | Paste / .TXT */}
      <div className="inline-flex items-center gap-1 p-1 ui-surface-muted rounded-lg overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => setMode('canvas')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'canvas'
              ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          <Brush className="w-3.5 h-3.5" />
          {isHi ? 'फ़ोटो व ड्रॉइंग कैनवास' : 'Photo & Canvas'}
        </button>
        <button
          type="button"
          onClick={() => setMode('logos')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'logos'
              ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          {isHi ? 'Kali / Termux लोगो व वॉटरमार्क' : 'Kali / Termux Logos'}
        </button>
        <button
          type="button"
          onClick={() => setMode('paste')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'paste'
              ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          {isHi ? 'पेस्ट / .TXT कस्टमाइज़र' : 'Paste / .TXT Art'}
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs font-medium text-[var(--text-primary)] border border-[var(--accent)] bg-[var(--surface-hover)] px-3 py-2 rounded-lg">
          {errorMsg}
        </p>
      )}
      {infoMsg && !errorMsg && (
        <p className="text-xs text-[var(--text-secondary)]">{infoMsg}</p>
      )}

      {/* Main 2-Column Workspace: Left Active Area + Right HD Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Canvas (always mounted so photos & logos persist across mode switches) */}
        <div className="lg:col-span-7 space-y-3">
          {mode === 'canvas' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {toolsList.map((t) => {
                  const active = tool === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTool(t.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)]'
                          : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                      }`}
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
                  className="ui-btn-secondary p-1.5 rounded-lg disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title={isHi ? 'आगे जाएँ' : 'Redo'}
                  aria-label="Redo"
                  className="ui-btn-secondary p-1.5 rounded-lg disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleTransform('flipH')}
                  title={isHi ? 'आड़ा पलटें' : 'Flip Horizontal'}
                  aria-label="Flip Horizontal"
                  className="ui-btn-secondary p-1.5 rounded-lg cursor-pointer"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleTransform('flipV')}
                  title={isHi ? 'खड़ा पलटें' : 'Flip Vertical'}
                  aria-label="Flip Vertical"
                  className="ui-btn-secondary p-1.5 rounded-lg cursor-pointer"
                >
                  <FlipVertical2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleTransform('rotate90')}
                  title={isHi ? '90° घुमाएँ' : 'Rotate 90 degrees'}
                  aria-label="Rotate 90 degrees"
                  className="ui-btn-secondary p-1.5 rounded-lg cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  title={isHi ? 'कैनवास साफ़ करें' : 'Clear canvas'}
                  aria-label="Clear canvas"
                  className="ui-btn-secondary p-1.5 rounded-lg hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Logos & Watermark Controls Panel */}
          {mode === 'logos' && (
            <div className="space-y-4 p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {isHi
                    ? 'लोगो चुनें (मुख्य आर्ट या फ़ोटो के अंदर वॉटरमार्क)'
                    : 'Choose Logo (Main Art or Watermark Stamp)'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LOGO_PRESETS.map((logo) => {
                    const active = selectedLogo === logo.id;
                    return (
                      <button
                        key={logo.id}
                        type="button"
                        onClick={() => {
                          setSelectedLogo(logo.id);
                          setLogoColor(logo.defaultColor);
                          setWatermarkLabel(logo.tag);
                        }}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--surface-hover)] border-[var(--accent)] text-[var(--text-primary)]'
                            : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">
                          {isHi ? logo.labelHi : logo.labelEn}
                        </div>
                        <div className="text-[10px] font-mono opacity-75">{logo.tag}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 text-[var(--text-secondary)]">
                  <span>{isHi ? 'वॉटरमार्क की जगह' : 'Watermark Position'}</span>
                  <select
                    value={watermarkPos}
                    onChange={(e) => setWatermarkPos(e.target.value as WatermarkPosition)}
                    className="ui-input w-full px-2.5 py-1.5 text-xs rounded-lg cursor-pointer"
                  >
                    {WATERMARK_POSITIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isHi ? p.labelHi : p.labelEn}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[var(--text-secondary)]">
                  <span>{isHi ? 'लोगो के नीचे टेक्स्ट (वैकल्पिक)' : 'Label under watermark'}</span>
                  <input
                    type="text"
                    value={watermarkLabel}
                    onChange={(e) => setWatermarkLabel(e.target.value)}
                    placeholder="Kali / Termux / @name"
                    maxLength={18}
                    className="ui-input w-full px-2.5 py-1.5 text-xs font-mono rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px] text-[var(--text-secondary)] tabular-nums">
                <label className="space-y-1">
                  <span className="flex justify-between">
                    <span>{isHi ? 'वॉटरमार्क साइज़' : 'Watermark Size'}</span>
                    <span>{watermarkSize}px</span>
                  </span>
                  <input
                    type="range"
                    min={34}
                    max={180}
                    value={watermarkSize}
                    onChange={(e) => setWatermarkSize(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="flex justify-between">
                    <span>{isHi ? 'पारदर्शिता (Opacity)' : 'Opacity'}</span>
                    <span>{watermarkOpacity}%</span>
                  </span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] mr-2">
                  <span>{isHi ? 'रंग:' : 'Color:'}</span>
                  <input
                    type="color"
                    value={logoColor}
                    onChange={(e) => setLogoColor(e.target.value)}
                    className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleLoadLogoAsArt(selectedLogo, logoColor)}
                  className="ui-btn-primary px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {isHi ? 'मुख्य आर्ट बनाएँ' : 'Load as Main Art'}
                </button>
                <button
                  type="button"
                  onClick={handleStampLogoWatermark}
                  className="ui-btn-secondary px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {isHi ? 'फ़ोटो पर वॉटरमार्क लगाएँ' : 'Stamp as Watermark'}
                </button>
              </div>
            </div>
          )}

          {/* Paste / .TXT ASCII Art Editor Panel */}
          {mode === 'paste' && (
            <div className="space-y-3 p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {isHi
                    ? 'अपना ASCII / ब्लॉक / बॉक्स डिज़ाइन यहाँ पेस्ट करें'
                    : 'Paste Your Custom ASCII / Unicode / .TXT Design'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRawPaste(SAMPLE_PASTED_ART);
                      applyPastedText(SAMPLE_PASTED_ART, 'sample-kali.txt');
                    }}
                    className="ui-btn-secondary px-2.5 py-1 text-[11px] rounded-md cursor-pointer"
                  >
                    {isHi ? 'सैंपल लोड करें' : 'Load Sample'}
                  </button>
                  <button
                    type="button"
                    onClick={() => txtFileRef.current?.click()}
                    className="ui-btn-secondary px-2.5 py-1 text-[11px] rounded-md cursor-pointer"
                  >
                    {isHi ? '.TXT अपलोड' : 'Upload .TXT'}
                  </button>
                </div>
              </div>

              <textarea
                value={rawPaste}
                onChange={(e) => {
                  setRawPaste(e.target.value);
                  applyPastedText(e.target.value);
                }}
                placeholder={
                  isHi
                    ? 'कोई भी ASCII, Braille, ब्लॉक या .txt डिज़ाइन यहाँ पेस्ट करें...\nयह तुरंत नीचे लाइव टर्मिनल में दिख जाएगा!'
                    : 'Paste any ASCII, Braille, block, or .txt art here...\nIt updates your live terminal preview and exports instantly!'
                }
                rows={8}
                className="ui-input w-full p-3 text-[11px] font-mono leading-[1.15] rounded-lg resize-y whitespace-pre"
                spellCheck={false}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 text-[var(--text-secondary)]">
                  <span>{isHi ? 'बॉर्डर फ्रेम' : 'Border Frame'}</span>
                  <select
                    value={pasteFrame}
                    onChange={(e) => setPasteFrame(e.target.value as AsciiFrameStyle)}
                    className="ui-input w-full px-2.5 py-1.5 text-xs rounded-lg cursor-pointer"
                  >
                    {FRAME_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {isHi ? f.labelHi : f.labelEn}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-[var(--text-secondary)]">
                  <span>{isHi ? 'फ्रेम हेडिंग (वैकल्पिक)' : 'Frame Title (optional)'}</span>
                  <input
                    type="text"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                    placeholder="KALI LINUX / TERMUX"
                    maxLength={28}
                    className="ui-input w-full px-2.5 py-1.5 text-xs font-mono rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 text-[var(--text-secondary)]">
                  <span>{isHi ? 'नीचे वॉटरमार्क टेक्स्ट' : 'Watermark Footer Tag'}</span>
                  <input
                    type="text"
                    value={pasteWatermarkTag}
                    onChange={(e) => setPasteWatermarkTag(e.target.value)}
                    placeholder="by @Anmol / Termux"
                    maxLength={32}
                    className="ui-input w-full px-2.5 py-1.5 text-xs font-mono rounded-lg"
                  />
                </label>
                <label className="space-y-1 text-[var(--text-secondary)] tabular-nums">
                  <span className="flex justify-between">
                    <span>{isHi ? 'अधिकतम चौड़ाई' : 'Max Width'}</span>
                    <span>{pasteMaxW} cols</span>
                  </span>
                  <input
                    type="range"
                    min={24}
                    max={110}
                    value={pasteMaxW}
                    onChange={(e) => setPasteMaxW(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pasteStripAnsi}
                      onChange={(e) => setPasteStripAnsi(e.target.checked)}
                    />
                    <span>{isHi ? 'ANSI साफ़ करें' : 'Strip ANSI'}</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pasteTrim}
                      onChange={(e) => setPasteTrim(e.target.checked)}
                    />
                    <span>{isHi ? 'किनारे काटें' : 'Trim Edges'}</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pasteFlipH}
                      onChange={(e) => setPasteFlipH(e.target.checked)}
                    />
                    <span>{isHi ? 'पलटें (Flip)' : 'Flip H'}</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleSendPasteToCanvas}
                  disabled={!rawPaste.trim()}
                  className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <ArrowRightToLine className="w-3.5 h-3.5" />
                  {isHi ? 'कैनवास पर भेजें' : 'Send to Canvas'}
                </button>
              </div>
            </div>
          )}

          {/* Live Canvas (always visible so users can watch logos/drawings/photos live) */}
          <div
            className={`rounded-xl overflow-hidden border border-[var(--border)] bg-black relative ${
              mode === 'paste' ? 'hidden' : 'block'
            }`}
          >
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
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#A3A3A3] text-center px-4">
                {isHi
                  ? 'यहाँ माउस/उंगली से चित्र बनाएँ, ऊपर से फ़ोटो अपलोड करें या Kali/Termux लोगो चुनें'
                  : 'Draw here, upload a photo above, or pick a Kali / Termux logo'}
              </div>
            )}
          </div>

          {/* Conditional Text / Symbol Stamp Controls */}
          {mode === 'canvas' && (tool === 'text' || tool === 'symbol') && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              {tool === 'text' ? (
                <input
                  type="text"
                  value={stampText}
                  onChange={(e) => setStampText(e.target.value)}
                  placeholder={
                    isHi ? 'कैनवास पर लिखने के लिए टेक्स्ट...' : 'Text to stamp on canvas...'
                  }
                  className="ui-input flex-1 min-w-[160px] px-3 py-1.5 rounded-lg"
                />
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_SYMBOLS.map((sym) => {
                    const active = stampSymbol === sym;
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setStampSymbol(sym)}
                        className={`w-8 h-8 rounded-lg border text-sm font-mono cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)]'
                            : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              )}
              <label className="flex items-center gap-2 text-[var(--text-secondary)] shrink-0 tabular-nums">
                <span>
                  {isHi ? 'साइज़' : 'Size'}: {stampSize}px
                </span>
                <input
                  type="range"
                  min={18}
                  max={92}
                  value={stampSize}
                  onChange={(e) => setStampSize(Number(e.target.value))}
                  className="w-24 cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>

        {/* Right: Color, Brush, Clarity Filters & HD Output Modes */}
        <div className="lg:col-span-5 space-y-4">
          {/* Brush Color & Size */}
          <div className="space-y-2.5 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--text-primary)]">
              <span className="inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                {isHi ? 'रंग व ब्रश साइज़' : 'Color & Brush Size'}
              </span>
              <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                {brushSize}px
              </span>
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
                  className={`w-6 h-6 rounded-full cursor-pointer border border-black/20 dark:border-white/25 ${
                    brushColor === hex
                      ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]'
                      : ''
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
              className="w-full cursor-pointer"
            />
          </div>

          {/* HD Output Style Selector */}
          <div className="space-y-2.5 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                {isHi ? 'HD क्लैरिटी स्टाइल (8 मोड)' : 'HD Clarity Style (8 Modes)'}
              </span>
              <button
                type="button"
                onClick={() => onChange({ asciiColorMode: !config.asciiColorMode })}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  config.asciiColorMode
                    ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)]'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                }`}
              >
                {config.asciiColorMode
                  ? isHi
                    ? 'रंगीन: चालू'
                    : 'Color: ON'
                  : isHi
                  ? 'मोनोक्रोम'
                  : 'Monochrome'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {CHARSET_OPTIONS.map((opt) => {
                const active = config.asciiCharset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ asciiCharset: opt.id, asciiArtSource: 'canvas' })}
                    className={`px-2.5 py-1.5 text-left rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)]'
                        : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold whitespace-nowrap truncate">
                      {isHi ? opt.labelHi : opt.labelEn}
                    </div>
                    <div className="text-[10px] opacity-75 truncate">
                      {isHi ? opt.hintHi : opt.hintEn}
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1 text-[11px] text-[var(--text-secondary)] tabular-nums pt-1">
              <span className="flex justify-between">
                <span>
                  {isHi ? 'रिज़ॉल्यूशन / चौड़ाई (कॉलम)' : 'HD Resolution / Width (cols)'}
                </span>
                <span className="font-mono text-[var(--text-primary)]">{config.asciiWidth}</span>
              </span>
              <input
                type="range"
                min={20}
                max={100}
                step={2}
                value={config.asciiWidth}
                onChange={(e) => onChange({ asciiWidth: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </label>
          </div>

          {/* Sharpness, Brightness, Contrast & Dithering */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                {isHi ? 'शार्पनेस व फ़िल्टर' : 'Sharpness & Filters'}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    asciiBrightness: 0,
                    asciiContrast: 14,
                    asciiSharpness: 45,
                    asciiDither: true,
                    asciiInvert: false,
                    asciiGrayscale: false,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {isHi ? 'रीसेट' : 'Reset'}
              </button>
            </div>

            <div className="space-y-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
              <label className="block space-y-1">
                <span className="flex justify-between">
                  <span>{isHi ? 'शार्पनेस (साफ़ किनारा)' : 'Sharpness (Crisp Edges)'}</span>
                  <span>{config.asciiSharpness}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.asciiSharpness}
                  onChange={(e) => onChange({ asciiSharpness: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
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
                    className="w-full cursor-pointer"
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
                    className="w-full cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onChange({ asciiDither: !config.asciiDither })}
                className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  config.asciiDither
                    ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)] font-medium'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isHi ? 'HD डिदर' : 'HD Dither'}
              </button>
              <button
                type="button"
                onClick={() => onChange({ asciiInvert: !config.asciiInvert })}
                className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  config.asciiInvert
                    ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)] font-medium'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isHi ? 'इनवर्ट' : 'Invert'}
              </button>
              <button
                type="button"
                onClick={() => onChange({ asciiGrayscale: !config.asciiGrayscale })}
                className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  config.asciiGrayscale
                    ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border-[var(--accent)] font-medium'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isHi ? 'ब्लैक एंड व्हाइट' : 'Grayscale'}
              </button>
            </div>

            {config.customAsciiArt.length > 0 && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-xs">
                <span className="text-[var(--text-secondary)] truncate">
                  {config.asciiFileName
                    ? `${isHi ? 'लागू:' : 'Active:'} ${config.asciiFileName}`
                    : isHi
                    ? 'आपकी डिज़ाइन टर्मिनल पर लागू है'
                    : 'Custom artwork active in terminal'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRawPaste('');
                    handleClearCanvas();
                  }}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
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
