import React, { useEffect, useRef, useState } from 'react';
import {
  User,
  Sparkles,
  BatteryCharging,
  MonitorSmartphone,
  SlidersHorizontal,
  Save,
  Plus,
  Trash2,
  Download,
  Upload,
  FolderOpen,
  Check,
  AlertCircle,
  ImagePlus,
} from 'lucide-react';
import { DEVICE_OPTIONS, PROMPT_SYMBOLS } from '../data/themes';
import {
  AnimationSpeed,
  AnimationStyle1D,
  AnimationStyle3D,
  AsciiCharset,
  DeviceTarget,
  InfoModules,
  SavedPreset,
  TerminalChromeStyle,
  TerminalConfig,
  TerminalCursorStyle,
  TerminalFontFamily,
} from '../types/config';
import { convertImageToAsciiFull } from '../utils/pngToAscii';

interface CustomizerPanelProps {
  config: TerminalConfig;
  presets: SavedPreset[];
  onChange: (patch: Partial<TerminalConfig>) => void;
  onToggleInfoModule: (key: keyof InfoModules) => void;
  onToggleTargetDevice: (device: DeviceTarget) => void;
  onAddCustomField: (label: string, value: string) => void;
  onRemoveCustomField: (id: string) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
  onImportJsonConfig: (incoming: TerminalConfig) => void;
}

type PanelTab = 'identity' | 'window' | 'animations' | 'info' | 'platforms' | 'presets';

const INFO_LABELS: { key: keyof InfoModules; label: string; desc: string }[] = [
  { key: 'battery', label: 'Battery % & Status', desc: 'ASCII gauge bar across Termux, Linux, Windows, macOS' },
  { key: 'device', label: 'Device Model', desc: 'Hardware model or CPU architecture' },
  { key: 'os', label: 'OS Version', desc: 'Android, Ubuntu, Kali, Windows 11, macOS' },
  { key: 'kernel', label: 'Kernel', desc: 'System kernel release version' },
  { key: 'shell', label: 'Shell Engine', desc: 'zsh / PowerShell + renderer info' },
  { key: 'cpu', label: 'CPU Cores', desc: 'Architecture & logical core count' },
  { key: 'memory', label: 'Memory (RAM)', desc: 'Used vs total RAM in MB' },
  { key: 'storage', label: 'Storage', desc: 'Disk usage for home partition' },
  { key: 'ip', label: 'Local IP', desc: 'Current LAN / interface address' },
  { key: 'uptime', label: 'Uptime', desc: 'Time since last system boot' },
  { key: 'datetime', label: 'Date & Time', desc: 'Shown beside the greeting line' },
  { key: 'tools', label: 'Dev Tools', desc: 'Python, Node.js, and Git versions' },
];

const ANIM_3D_OPTIONS: { id: AnimationStyle3D; label: string; desc: string }[] = [
  { id: 'iso-bevel', label: '3D Isometric Bevel', desc: 'Layered █▓▒░ extruded name art' },
  { id: 'depth-shadow', label: '3D Depth Shadow', desc: 'Sharp two-plane drop shadow banner' },
  { id: 'wire-cube', label: '3D Wireframe Cube', desc: 'Rotating z-buffer ASCII cube projection' },
  { id: 'matrix-3d', label: '3D Depth Matrix Rain', desc: 'Multi-layer bright & dim character rain' },
  { id: 'none', label: 'Clean Flat Banner', desc: 'Classic minimal 5-row block letters' },
];

const ANIM_1D_OPTIONS: { id: AnimationStyle1D; label: string; desc: string }[] = [
  { id: 'plasma-wave', label: '1D Plasma Wave', desc: 'Animated single-line sine wave bar' },
  { id: 'progress-bar', label: 'Progress Sweep', desc: 'Linear loading gauge bar (0→100%)' },
  { id: 'glitch-sweep', label: 'Glitch Scanline', desc: 'Horizontal chromatic gradient beam' },
  { id: 'typewriter', label: 'Typewriter Line', desc: 'Single-line typed status intro' },
  { id: 'none', label: 'None', desc: 'Skip 1D intro bar completely' },
];

const FONT_OPTIONS: { id: TerminalFontFamily; label: string }[] = [
  { id: 'jetbrains', label: 'JetBrains Mono' },
  { id: 'fira', label: 'Fira Code' },
  { id: 'ibm', label: 'IBM Plex Mono' },
  { id: 'system', label: 'System Mono' },
];

const CHROME_OPTIONS: { id: TerminalChromeStyle; label: string }[] = [
  { id: 'macos', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
  { id: 'termux', label: 'Termux' },
  { id: 'minimal', label: 'Minimal' },
];

const CURSOR_OPTIONS: { id: TerminalCursorStyle; label: string }[] = [
  { id: 'block', label: 'Block █' },
  { id: 'beam', label: 'Beam │' },
  { id: 'underline', label: 'Line _' },
];

export const CustomizerPanel: React.FC<CustomizerPanelProps> = ({
  config,
  presets,
  onChange,
  onToggleInfoModule,
  onToggleTargetDevice,
  onAddCustomField,
  onRemoveCustomField,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onImportJsonConfig,
}) => {
  const [tab, setTab] = useState<PanelTab>('identity');
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [presetName, setPresetName] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [asciiSourceDataUrl, setAsciiSourceDataUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pngInputRef = useRef<HTMLInputElement>(null);
  const statusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    };
  }, []);

  const showStatus = (kind: 'ok' | 'err', text: string) => {
    setStatusMsg({ kind, text });
    if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusMsg(null), 2800);
  };

  const regenerateAscii = async (
    dataUrl: string,
    width: number,
    charset: AsciiCharset,
    invert: boolean,
    fileName?: string
  ) => {
    try {
      const result = await convertImageToAsciiFull(dataUrl, {
        width,
        charset,
        invert,
        brightness: config.asciiBrightness,
        contrast: config.asciiContrast,
        sharpness: config.asciiSharpness,
        dither: config.asciiDither,
        grayscale: config.asciiGrayscale,
      });
      onChange({
        customAsciiArt: result.lines,
        customAsciiColorRows: result.colorRows,
        asciiWidth: width,
        asciiCharset: charset,
        asciiInvert: invert,
        asciiArtSource: 'canvas',
        asciiFileName: fileName ?? config.asciiFileName,
      });
    } catch {
      showStatus('err', 'PNG से # आर्ट बनाने में समस्या आई।');
    }
  };

  const handlePngUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showStatus('err', 'कृपया PNG या JPG फ़ाइल चुनें।');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      showStatus('err', 'फ़ाइल पढ़ने में समस्या आई।');
    };
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        setAsciiSourceDataUrl(reader.result);
        await regenerateAscii(
          reader.result,
          config.asciiWidth,
          config.asciiCharset,
          config.asciiInvert,
          file.name
        );
        showStatus('ok', `"${file.name}" # ASCII में बदल गई!`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newValue.trim()) return;
    onAddCustomField(newLabel.trim(), newValue.trim());
    setNewLabel('');
    setNewValue('');
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = presetName.trim();
    if (!cleaned) {
      showStatus('err', 'Enter a name for this preset.');
      return;
    }
    onSavePreset(cleaned);
    setPresetName('');
    showStatus('ok', `Saved preset "${cleaned}".`);
  };

  const handleExportJson = () => {
    const payload = {
      format: 'termforge-preset-v1',
      exportedAt: new Date().toISOString(),
      config,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (config.username || 'termforge')
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '');
    a.href = url;
    a.download = `${safeName}-terminal-preset.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showStatus('ok', 'JSON preset downloaded.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => {
      showStatus('err', 'Could not read JSON file.');
      e.target.value = '';
    };
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const candidate =
          parsed?.config && typeof parsed.config === 'object' ? parsed.config : parsed;
        if (
          !candidate ||
          typeof candidate !== 'object' ||
          typeof candidate.username !== 'string'
        ) {
          showStatus('err', 'Invalid preset file format.');
          return;
        }
        onImportJsonConfig({
          ...config,
          ...candidate,
          infoModules: {
            ...config.infoModules,
            ...(candidate.infoModules && typeof candidate.infoModules === 'object'
              ? candidate.infoModules
              : {}),
          },
          customFields: Array.isArray(candidate.customFields)
            ? candidate.customFields
            : config.customFields,
          customAsciiArt: Array.isArray(candidate.customAsciiArt)
            ? candidate.customAsciiArt.filter((l: unknown): l is string => typeof l === 'string')
            : config.customAsciiArt,
          customAsciiColorRows: Array.isArray(candidate.customAsciiColorRows)
            ? candidate.customAsciiColorRows
            : config.customAsciiColorRows,
          enabledThemeIds:
            Array.isArray(candidate.enabledThemeIds) && candidate.enabledThemeIds.length > 0
              ? candidate.enabledThemeIds
              : config.enabledThemeIds,
          targetDevices:
            Array.isArray(candidate.targetDevices) && candidate.targetDevices.length > 0
              ? candidate.targetDevices
              : config.targetDevices,
        });
        showStatus('ok', `Loaded "${file.name}" successfully.`);
      } catch {
        showStatus('err', 'Could not parse JSON file.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const optionClass = (active: boolean) =>
    active
      ? 'bg-[var(--ui-active-bg)] border-[var(--ui-text)] text-[var(--ui-active-text)] font-medium'
      : 'bg-transparent border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-text)] hover:border-[var(--ui-muted)]';

  return (
    <aside className="ui-card flex flex-col rounded-xl overflow-hidden">
      {/* Tab Bar */}
      <div className="grid grid-cols-6 border-b border-[var(--ui-border)] bg-[var(--ui-bg)]">
        {[
          { id: 'identity' as PanelTab, label: 'Name', icon: User },
          { id: 'window' as PanelTab, label: 'UI', icon: SlidersHorizontal },
          { id: 'animations' as PanelTab, label: 'FX', icon: Sparkles },
          { id: 'info' as PanelTab, label: 'Info', icon: BatteryCharging },
          { id: 'platforms' as PanelTab, label: 'OS', icon: MonitorSmartphone },
          { id: 'presets' as PanelTab, label: 'JSON', icon: Save },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1 text-[10.5px] font-medium transition-colors cursor-pointer border-b-2 ${
                active
                  ? 'border-[var(--ui-text)] text-[var(--ui-text)] bg-[var(--ui-surface)]'
                  : 'border-transparent text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-4 space-y-4 max-h-[590px] overflow-y-auto">
        {tab === 'identity' && (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ui-text)]">Display Name</label>
              <input
                type="text"
                value={config.username}
                onChange={(e) => onChange({ username: e.target.value })}
                placeholder="Your name"
                maxLength={14}
                className="ui-input w-full px-3 py-2 text-sm rounded-lg font-mono"
              />
              <p className="text-[11px] text-[var(--ui-subtle)]">
                Updates 3D ASCII banner, prompts, greetings, C++ engine, and README SVGs.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ui-text)]">GitHub User</label>
                <input
                  type="text"
                  value={config.githubUser}
                  onChange={(e) => onChange({ githubUser: e.target.value })}
                  placeholder="username"
                  className="ui-input w-full px-2.5 py-2 text-xs rounded-lg font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--ui-text)]">Repository Name</label>
                <input
                  type="text"
                  value={config.repoName}
                  onChange={(e) => onChange({ repoName: e.target.value })}
                  placeholder="my-terminal"
                  className="ui-input w-full px-2.5 py-2 text-xs rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ui-text)]">Prompt Symbol</label>
              <div className="grid grid-cols-4 gap-1.5">
                {PROMPT_SYMBOLS.map((sym) => (
                  <button
                    key={sym.value}
                    type="button"
                    onClick={() => onChange({ promptSymbol: sym.value })}
                    className={`py-1.5 px-2 text-xs rounded-lg border font-mono transition-colors cursor-pointer ${optionClass(
                      config.promptSymbol === sym.value
                    )}`}
                  >
                    {sym.value}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--ui-text)]">README Tagline</label>
              <input
                type="text"
                value={config.tagline}
                onChange={(e) => onChange({ tagline: e.target.value })}
                className="ui-input w-full px-3 py-2 text-xs rounded-lg"
              />
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[var(--ui-border)]">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-[var(--ui-text)]">Show Watermark</label>
                <input
                  type="checkbox"
                  checked={config.showWatermark}
                  onChange={(e) => onChange({ showWatermark: e.target.checked })}
                  className="w-4 h-4 cursor-pointer"
                />
              </div>
              {config.showWatermark && (
                <input
                  type="text"
                  value={config.watermark}
                  onChange={(e) => onChange({ watermark: e.target.value })}
                  placeholder="Powered by YourName"
                  className="ui-input w-full px-3 py-2 text-xs rounded-lg"
                />
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="text-xs font-medium text-[var(--ui-text)]">
                  Time-based Greeting
                </label>
                <input
                  type="checkbox"
                  checked={config.greetingEnabled}
                  onChange={(e) => onChange({ greetingEnabled: e.target.checked })}
                  className="w-4 h-4 cursor-pointer"
                />
              </div>
            </div>
          </>
        )}

        {tab === 'window' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text)]">Terminal Font Family</div>
              <div className="grid grid-cols-2 gap-1.5">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onChange({ fontFamily: f.id })}
                    className={`px-2.5 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${optionClass(
                      config.fontFamily === f.id
                    )}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ui-border)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ui-text)]">Font Size</span>
                <span className="font-mono text-[var(--ui-muted)] tabular-nums">
                  {config.fontSize}px
                </span>
              </div>
              <input
                type="range"
                min={10.5}
                max={16}
                step={0.5}
                value={config.fontSize}
                onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ui-text)]">Line Height</span>
                <span className="font-mono text-[var(--ui-muted)] tabular-nums">
                  {config.lineHeight.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.25}
                max={1.9}
                step={0.05}
                value={config.lineHeight}
                onChange={(e) => onChange({ lineHeight: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ui-border)]">
              <div className="text-xs font-medium text-[var(--ui-text)]">Window Chrome Style</div>
              <div className="grid grid-cols-3 gap-1.5">
                {CHROME_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChange({ chromeStyle: c.id })}
                    className={`py-1.5 px-2 text-xs rounded-lg border transition-colors cursor-pointer ${optionClass(
                      config.chromeStyle === c.id
                    )}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ui-border)]">
              <div className="text-xs font-medium text-[var(--ui-text)]">Cursor Style</div>
              <div className="grid grid-cols-3 gap-1.5">
                {CURSOR_OPTIONS.map((cur) => (
                  <button
                    key={cur.id}
                    type="button"
                    onClick={() => onChange({ cursorStyle: cur.id })}
                    className={`py-1.5 px-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${optionClass(
                      config.cursorStyle === cur.id
                    )}`}
                  >
                    {cur.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ui-border)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ui-text)]">Corner Radius</span>
                <span className="font-mono text-[var(--ui-muted)] tabular-nums">
                  {config.borderRadius}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={2}
                value={config.borderRadius}
                onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ui-text)]">Inner Padding</span>
                <span className="font-mono text-[var(--ui-muted)] tabular-nums">
                  {config.windowPadding}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={32}
                step={2}
                value={config.windowPadding}
                onChange={(e) => onChange({ windowPadding: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
            </div>
          </>
        )}

        {tab === 'animations' && (
          <>
            {/* Quick PNG -> # ASCII Art section (flat hairline divider, no nested box) */}
            <div className="space-y-2.5 pb-4 border-b border-[var(--ui-border)]">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--ui-text)]">
                  PNG → # ASCII आर्ट
                </div>
                {config.customAsciiArt.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAsciiSourceDataUrl(null);
                      onChange({ customAsciiArt: [], customAsciiColorRows: [], asciiFileName: '' });
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    हटाएँ
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--ui-subtle)]">
                कोई भी PNG/JPG अपलोड करें — टर्मिनल खुलने पर आपकी फ़ोटो `#` ASCII में दिखेगी (.sh, .py और .cpp में भी)।
              </p>
              <button
                type="button"
                onClick={() => pngInputRef.current?.click()}
                className="ui-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {config.asciiFileName ? `बदलें (${config.asciiFileName})` : 'PNG / JPG अपलोड करें'}
              </button>
              <input
                ref={pngInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePngUpload}
                className="hidden"
              />

              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: 'halfblock' as AsciiCharset, label: '▀ HD' },
                  { id: 'braille' as AsciiCharset, label: '⣿ डॉट' },
                  { id: 'hex' as AsciiCharset, label: '0F हेक्स' },
                  { id: 'hash' as AsciiCharset, label: '# कला' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (asciiSourceDataUrl) {
                        void regenerateAscii(
                          asciiSourceDataUrl,
                          config.asciiWidth,
                          c.id,
                          config.asciiInvert
                        );
                      } else {
                        onChange({ asciiCharset: c.id });
                      }
                    }}
                    className={`py-1 px-1 text-[10.5px] font-mono rounded border transition-colors cursor-pointer ${optionClass(
                      config.asciiCharset === c.id
                    )}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
                  <span>चौड़ाई (Cols)</span>
                  <span className="font-mono tabular-nums">{config.asciiWidth}</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={2}
                  value={config.asciiWidth}
                  onChange={(e) => {
                    const nextW = Number(e.target.value);
                    if (asciiSourceDataUrl) {
                      void regenerateAscii(
                        asciiSourceDataUrl,
                        nextW,
                        config.asciiCharset,
                        config.asciiInvert
                      );
                    } else {
                      onChange({ asciiWidth: nextW });
                    }
                  }}
                  className="w-full cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between text-[11px] text-[var(--ui-muted)] cursor-pointer">
                <span>चमक उलटें (Invert)</span>
                <input
                  type="checkbox"
                  checked={config.asciiInvert}
                  onChange={(e) => {
                    const nextInv = e.target.checked;
                    if (asciiSourceDataUrl) {
                      void regenerateAscii(
                        asciiSourceDataUrl,
                        config.asciiWidth,
                        config.asciiCharset,
                        nextInv
                      );
                    } else {
                      onChange({ asciiInvert: nextInv });
                    }
                  }}
                  className="w-3.5 h-3.5 cursor-pointer"
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text)]">3D विज़ुअल इफ़ेक्ट</div>
              <div className="space-y-1.5">
                {ANIM_3D_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ animation3D: opt.id })}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${optionClass(
                      config.animation3D === opt.id
                    )}`}
                  >
                    <div className="text-xs font-medium text-[var(--ui-text)]">{opt.label}</div>
                    <div className="text-[11px] text-[var(--ui-subtle)] mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ui-border)]">
              <div className="text-xs font-medium text-[var(--ui-text)]">1D Intro Bar</div>
              <div className="space-y-1.5">
                {ANIM_1D_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ animation1D: opt.id })}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${optionClass(
                      config.animation1D === opt.id
                    )}`}
                  >
                    <div className="text-xs font-medium text-[var(--ui-text)]">{opt.label}</div>
                    <div className="text-[11px] text-[var(--ui-subtle)] mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--ui-border)]">
              <div className="text-xs font-medium text-[var(--ui-text)]">Playback Speed</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['instant', 'fast', 'cinematic'] as AnimationSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onChange({ animationSpeed: spd })}
                    className={`py-1.5 px-2 text-xs rounded-lg border capitalize transition-colors cursor-pointer ${optionClass(
                      config.animationSpeed === spd
                    )}`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--ui-border)]">
              <label className="text-xs font-medium text-[var(--ui-text)]">
                CRT Scanline Texture
              </label>
              <input
                type="checkbox"
                checked={config.scanlineEffect}
                onChange={(e) => onChange({ scanlineEffect: e.target.checked })}
                className="w-4 h-4 cursor-pointer"
              />
            </div>
          </>
        )}

        {tab === 'info' && (
          <>
            <div className="pb-3 border-b border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ui-text)]">Preview Battery Level</span>
                <span className="font-mono text-[var(--ui-muted)] tabular-nums">
                  {config.previewBatteryPercent}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={config.previewBatteryPercent}
                onChange={(e) => onChange({ previewBatteryPercent: Number(e.target.value) })}
                className="w-full cursor-pointer"
              />
              <label className="flex items-center gap-2 text-xs text-[var(--ui-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.previewCharging}
                  onChange={(e) => onChange({ previewCharging: e.target.checked })}
                  className="w-3.5 h-3.5 cursor-pointer"
                />
                Simulate charging state
              </label>
            </div>

            <div className="space-y-1">
              {INFO_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-start justify-between gap-3 py-1.5 px-2 rounded-lg hover:bg-[var(--ui-surface-2)] cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-[var(--ui-text)]">{item.label}</div>
                    <div className="text-[11px] text-[var(--ui-subtle)]">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.infoModules[item.key]}
                    onChange={() => onToggleInfoModule(item.key)}
                    className="w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
              <div className="text-xs font-medium text-[var(--ui-text)]">Custom Info Lines</div>
              {config.customFields.length > 0 && (
                <div className="space-y-1.5">
                  {config.customFields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 border border-[var(--ui-border)] bg-[var(--ui-bg)] rounded-lg text-xs"
                    >
                      <div className="truncate font-mono">
                        <span className="text-[var(--ui-muted)]">{f.label}:</span>{' '}
                        <span className="text-[var(--ui-text)]">{f.value}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveCustomField(f.id)}
                        aria-label={`Remove ${f.label}`}
                        className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddField} className="space-y-2">
                <div className="grid grid-cols-5 gap-1.5">
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="label"
                    maxLength={14}
                    className="ui-input col-span-2 px-2.5 py-1.5 text-xs font-mono rounded-lg"
                  />
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder="value (e.g. India)"
                    maxLength={36}
                    className="ui-input col-span-3 px-2.5 py-1.5 text-xs rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="ui-btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add custom field
                </button>
              </form>
            </div>
          </>
        )}

        {tab === 'platforms' && (
          <>
            <div className="space-y-1">
              <div className="text-xs font-medium text-[var(--ui-text)]">
                Included Platforms (install.sh menu)
              </div>
              <p className="text-[11px] text-[var(--ui-subtle)]">
                Visitors see an interactive 1 / 2 / 3 / 4 / 5 prompt when running your script.
              </p>
            </div>

            <div className="space-y-2">
              {DEVICE_OPTIONS.map((dev) => {
                const checked = config.targetDevices.includes(dev.id);
                return (
                  <label
                    key={dev.id}
                    className={`flex items-start justify-between gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[var(--ui-active-bg)] border-[var(--ui-text)]'
                        : 'bg-transparent border-[var(--ui-border)] opacity-75'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--ui-text)]">
                        {dev.num}. {dev.name}
                      </div>
                      <div className="text-[11px] text-[var(--ui-muted)] mt-0.5 font-mono">
                        {dev.pkgManager} · {dev.batterySource}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleTargetDevice(dev.id)}
                      className="w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
              <div className="text-xs font-medium text-[var(--ui-text)]">Shell Behavior</div>
              {[
                { key: 'enableSyntaxHighlight' as const, label: 'Green / Red / Yellow live typing syntax' },
                { key: 'enableAutosuggest' as const, label: 'Predictive ghost command suggestions' },
                { key: 'enableAmoledBlack' as const, label: 'Pure #000000 AMOLED Termux UI' },
                { key: 'enableGitDirty' as const, label: 'Show dirty (*) indicator in git repos' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center justify-between gap-3 text-xs text-[var(--ui-text)] cursor-pointer"
                >
                  <span>{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={config[opt.key]}
                    onChange={(e) => onChange({ [opt.key]: e.target.checked })}
                    className="w-4 h-4 shrink-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </>
        )}

        {tab === 'presets' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--ui-text)]">
                Import / Export JSON Preset
              </div>
              <p className="text-[11px] text-[var(--ui-subtle)]">
                Save your full terminal setup as a portable .json file and reload it anytime on any device.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="ui-btn-secondary inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="ui-btn-secondary inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import JSON
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {statusMsg && (
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${
                  statusMsg.kind === 'ok'
                    ? 'bg-[var(--ui-active-bg)] border-[var(--ui-text)] text-[var(--ui-text)]'
                    : 'bg-[var(--surface-hover)] border-[var(--accent)] text-[var(--text-primary)]'
                }`}
              >
                {statusMsg.kind === 'ok' ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{statusMsg.text}</span>
              </div>
            )}

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
              <div className="text-xs font-medium text-[var(--ui-text)]">Save Browser Snapshot</div>
              <form onSubmit={handleSavePreset} className="flex gap-2">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name (e.g. Kali Work)"
                  maxLength={28}
                  className="ui-input flex-1 min-w-0 px-3 py-1.5 text-xs rounded-lg"
                />
                <button
                  type="submit"
                  className="ui-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-opacity shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
              </form>

              <div className="space-y-1.5 pt-1">
                {presets.length === 0 ? (
                  <p className="text-[11px] text-[var(--ui-subtle)] py-3 text-center border border-dashed border-[var(--ui-border)] rounded-lg">
                    No saved presets yet. Save your current setup above.
                  </p>
                ) : (
                  presets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 border border-[var(--ui-border)] bg-[var(--ui-bg)] rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--ui-text)] truncate">
                          {p.name}
                        </div>
                        <div className="text-[10.5px] text-[var(--ui-subtle)] font-mono truncate">
                          {p.config.username} · {p.config.defaultThemeId} · {p.config.chromeStyle}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadPreset(p);
                            showStatus('ok', `Loaded "${p.name}".`);
                          }}
                          className="ui-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer"
                        >
                          <FolderOpen className="w-3 h-3" />
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(p.id)}
                          aria-label={`Delete preset ${p.name}`}
                          className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
