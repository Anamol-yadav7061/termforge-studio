import React, { useRef, useState } from 'react';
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

  const showStatus = (kind: 'ok' | 'err', text: string) => {
    setStatusMsg({ kind, text });
    window.setTimeout(() => setStatusMsg(null), 2800);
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
        grayscale: config.asciiGrayscale,
      });
      onChange({
        customAsciiArt: result.lines,
        customAsciiColorRows: result.colorRows,
        asciiWidth: width,
        asciiCharset: charset,
        asciiInvert: invert,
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
    const safeName = (config.username || 'termforge').toLowerCase().replace(/[^a-z0-9-_]/g, '');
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
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const candidate = parsed?.config && typeof parsed.config === 'object' ? parsed.config : parsed;
        if (!candidate || typeof candidate !== 'object' || typeof candidate.username !== 'string') {
          showStatus('err', 'Invalid preset file format.');
          return;
        }
        onImportJsonConfig({
          ...config,
          ...candidate,
          infoModules: {
            ...config.infoModules,
            ...(candidate.infoModules || {}),
          },
          customFields: Array.isArray(candidate.customFields)
            ? candidate.customFields
            : config.customFields,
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

  return (
    <aside className="flex flex-col bg-[#0e1117] border border-[#1f2533] rounded-xl overflow-hidden">
      {/* Tab Bar */}
      <div className="grid grid-cols-6 border-b border-[#1f2533] bg-[#0a0c11]">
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
                  ? 'border-emerald-400 text-emerald-300 bg-[#141923]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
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
              <label className="text-xs font-medium text-slate-300">Display Name</label>
              <input
                type="text"
                value={config.username}
                onChange={(e) => onChange({ username: e.target.value })}
                placeholder="Your name"
                maxLength={14}
                className="w-full px-3 py-2 text-sm text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70 font-mono"
              />
              <p className="text-[11px] text-slate-500">
                Updates 3D ASCII banner, prompts, greetings, C++ engine, and README SVGs.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">GitHub User</label>
                <input
                  type="text"
                  value={config.githubUser}
                  onChange={(e) => onChange({ githubUser: e.target.value })}
                  placeholder="username"
                  className="w-full px-2.5 py-2 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Repository Name</label>
                <input
                  type="text"
                  value={config.repoName}
                  onChange={(e) => onChange({ repoName: e.target.value })}
                  placeholder="my-terminal"
                  className="w-full px-2.5 py-2 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Prompt Symbol</label>
              <div className="grid grid-cols-4 gap-1.5">
                {PROMPT_SYMBOLS.map((sym) => {
                  const active = config.promptSymbol === sym.value;
                  return (
                    <button
                      key={sym.value}
                      type="button"
                      onClick={() => onChange({ promptSymbol: sym.value })}
                      className={`py-1.5 px-2 text-xs rounded-lg border font-mono transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                          : 'bg-[#050608] border-[#232a3a] text-slate-300 hover:border-[#374056]'
                      }`}
                    >
                      {sym.value}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">README Tagline</label>
              <input
                type="text"
                value={config.tagline}
                onChange={(e) => onChange({ tagline: e.target.value })}
                className="w-full px-3 py-2 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-300">Show Watermark</label>
                <input
                  type="checkbox"
                  checked={config.showWatermark}
                  onChange={(e) => onChange({ showWatermark: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
              </div>
              {config.showWatermark && (
                <input
                  type="text"
                  value={config.watermark}
                  onChange={(e) => onChange({ watermark: e.target.value })}
                  placeholder="Powered by YourName"
                  className="w-full px-3 py-2 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
                />
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="text-xs font-medium text-slate-300">Time-based Greeting</label>
                <input
                  type="checkbox"
                  checked={config.greetingEnabled}
                  onChange={(e) => onChange({ greetingEnabled: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
              </div>
            </div>
          </>
        )}

        {tab === 'window' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">Terminal Font Family</div>
              <div className="grid grid-cols-2 gap-1.5">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onChange({ fontFamily: f.id })}
                    className={`px-2.5 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                      config.fontFamily === f.id
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#050608] border-[#232a3a] text-slate-300 hover:border-[#343d52]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Font Size</span>
                <span className="font-mono text-emerald-400 tabular-nums">{config.fontSize}px</span>
              </div>
              <input
                type="range"
                min={10.5}
                max={16}
                step={0.5}
                value={config.fontSize}
                onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Line Height</span>
                <span className="font-mono text-emerald-400 tabular-nums">{config.lineHeight.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={1.25}
                max={1.9}
                step={0.05}
                value={config.lineHeight}
                onChange={(e) => onChange({ lineHeight: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="text-xs font-medium text-slate-300">Window Chrome Style</div>
              <div className="grid grid-cols-3 gap-1.5">
                {CHROME_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChange({ chromeStyle: c.id })}
                    className={`py-1.5 px-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                      config.chromeStyle === c.id
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#050608] border-[#232a3a] text-slate-300 hover:border-[#343d52]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="text-xs font-medium text-slate-300">Cursor Style</div>
              <div className="grid grid-cols-3 gap-1.5">
                {CURSOR_OPTIONS.map((cur) => (
                  <button
                    key={cur.id}
                    type="button"
                    onClick={() => onChange({ cursorStyle: cur.id })}
                    className={`py-1.5 px-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                      config.cursorStyle === cur.id
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#050608] border-[#232a3a] text-slate-300 hover:border-[#343d52]'
                    }`}
                  >
                    {cur.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Corner Radius</span>
                <span className="font-mono text-emerald-400 tabular-nums">{config.borderRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={2}
                value={config.borderRadius}
                onChange={(e) => onChange({ borderRadius: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Inner Padding</span>
                <span className="font-mono text-emerald-400 tabular-nums">{config.windowPadding}px</span>
              </div>
              <input
                type="range"
                min={12}
                max={32}
                step={2}
                value={config.windowPadding}
                onChange={(e) => onChange({ windowPadding: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </>
        )}

        {tab === 'animations' && (
          <>
            {/* PNG -> # ASCII Art Converter */}
            <div className="p-3 rounded-lg bg-[#050608] border border-[#1f2533] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-100">PNG → # ASCII आर्ट</div>
                {config.customAsciiArt.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAsciiSourceDataUrl(null);
                      onChange({ customAsciiArt: [], customAsciiColorRows: [], asciiFileName: '' });
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    हटाएँ
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                कोई भी PNG/JPG अपलोड करें — टर्मिनल खुलने पर आपकी फ़ोटो `#` ASCII में दिखेगी (.sh, .py और .cpp में भी)।
              </p>
              <button
                type="button"
                onClick={() => pngInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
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
                  { id: 'hash' as AsciiCharset, label: '# कला' },
                  { id: 'blocks' as AsciiCharset, label: '█ ब्लॉक' },
                  { id: 'detailed' as AsciiCharset, label: '@%#*' },
                  { id: 'binary' as AsciiCharset, label: '01' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (asciiSourceDataUrl) {
                        void regenerateAscii(asciiSourceDataUrl, config.asciiWidth, c.id, config.asciiInvert);
                      } else {
                        onChange({ asciiCharset: c.id });
                      }
                    }}
                    className={`py-1 px-1 text-[10.5px] font-mono rounded border transition-colors cursor-pointer ${
                      config.asciiCharset === c.id
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#0e1117] border-[#232a3a] text-slate-400'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>चौड़ाई (Cols)</span>
                  <span className="font-mono text-emerald-400 tabular-nums">{config.asciiWidth}</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={60}
                  step={2}
                  value={config.asciiWidth}
                  onChange={(e) => {
                    const nextW = Number(e.target.value);
                    if (asciiSourceDataUrl) {
                      void regenerateAscii(asciiSourceDataUrl, nextW, config.asciiCharset, config.asciiInvert);
                    } else {
                      onChange({ asciiWidth: nextW });
                    }
                  }}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between text-[11px] text-slate-400 cursor-pointer">
                <span>चमक उलटें (Invert)</span>
                <input
                  type="checkbox"
                  checked={config.asciiInvert}
                  onChange={(e) => {
                    const nextInv = e.target.checked;
                    if (asciiSourceDataUrl) {
                      void regenerateAscii(asciiSourceDataUrl, config.asciiWidth, config.asciiCharset, nextInv);
                    } else {
                      onChange({ asciiInvert: nextInv });
                    }
                  }}
                  className="accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-300">3D विज़ुअल इफ़ेक्ट</div>
              <div className="space-y-1.5">
                {ANIM_3D_OPTIONS.map((opt) => {
                  const active = config.animation3D === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ animation3D: opt.id })}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/12 border-emerald-500/50 text-slate-100'
                          : 'bg-[#050608] border-[#1f2533] text-slate-300 hover:border-[#343d52]'
                      }`}
                    >
                      <div className="text-xs font-medium">{opt.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="text-xs font-medium text-slate-300">1D Intro Bar</div>
              <div className="space-y-1.5">
                {ANIM_1D_OPTIONS.map((opt) => {
                  const active = config.animation1D === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ animation1D: opt.id })}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500/12 border-emerald-500/50 text-slate-100'
                          : 'bg-[#050608] border-[#1f2533] text-slate-300 hover:border-[#343d52]'
                      }`}
                    >
                      <div className="text-xs font-medium">{opt.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#1f2533]">
              <div className="text-xs font-medium text-slate-300">Playback Speed</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['instant', 'fast', 'cinematic'] as AnimationSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onChange({ animationSpeed: spd })}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg border capitalize transition-colors cursor-pointer ${
                      config.animationSpeed === spd
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#050608] border-[#232a3a] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1f2533]">
              <label className="text-xs font-medium text-slate-300">CRT Scanline Texture</label>
              <input
                type="checkbox"
                checked={config.scanlineEffect}
                onChange={(e) => onChange({ scanlineEffect: e.target.checked })}
                className="accent-emerald-500 w-4 h-4 cursor-pointer"
              />
            </div>
          </>
        )}

        {tab === 'info' && (
          <>
            <div className="p-3 bg-[#050608] border border-[#1f2533] rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">Preview Battery Level</span>
                <span className="font-mono text-emerald-400 tabular-nums">{config.previewBatteryPercent}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={config.previewBatteryPercent}
                onChange={(e) => onChange({ previewBatteryPercent: Number(e.target.value) })}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.previewCharging}
                  onChange={(e) => onChange({ previewCharging: e.target.checked })}
                  className="accent-emerald-500 w-3.5 h-3.5"
                />
                Simulate charging state
              </label>
            </div>

            <div className="space-y-1.5">
              {INFO_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-start justify-between gap-3 py-1.5 px-2 rounded-lg hover:bg-white/[0.03] cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-200">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.infoModules[item.key]}
                    onChange={() => onToggleInfoModule(item.key)}
                    className="accent-emerald-500 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-[#1f2533] space-y-2.5">
              <div className="text-xs font-medium text-slate-200">Custom Info Lines</div>
              {config.customFields.length > 0 && (
                <div className="space-y-1.5">
                  {config.customFields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#050608] border border-[#1f2533] rounded-lg text-xs"
                    >
                      <div className="truncate font-mono">
                        <span className="text-slate-400">{f.label}:</span>{' '}
                        <span className="text-slate-100">{f.value}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveCustomField(f.id)}
                        aria-label={`Remove ${f.label}`}
                        className="text-slate-500 hover:text-rose-400 shrink-0 cursor-pointer"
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
                    className="col-span-2 px-2.5 py-1.5 text-xs font-mono text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
                  />
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder="value (e.g. India)"
                    maxLength={36}
                    className="col-span-3 px-2.5 py-1.5 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer"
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
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-200">Included Platforms (install.sh menu)</div>
              <p className="text-[11px] text-slate-500">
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
                        ? 'bg-[#141923] border-[#2d374e]'
                        : 'bg-[#050608] border-[#1f2533] opacity-70'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100">
                        {dev.num}. {dev.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        {dev.pkgManager} · {dev.batterySource}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleTargetDevice(dev.id)}
                      className="accent-emerald-500 w-4 h-4 mt-0.5 shrink-0 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#1f2533] space-y-2.5">
              <div className="text-xs font-medium text-slate-200">Shell Behavior</div>
              {[
                { key: 'enableSyntaxHighlight' as const, label: 'Green / Red / Yellow live typing syntax' },
                { key: 'enableAutosuggest' as const, label: 'Predictive ghost command suggestions' },
                { key: 'enableAmoledBlack' as const, label: 'Pure #000000 AMOLED Termux UI' },
                { key: 'enableGitDirty' as const, label: 'Show dirty (*) indicator in git repos' },
              ].map((opt) => (
                <label key={opt.key} className="flex items-center justify-between gap-3 text-xs text-slate-300 cursor-pointer">
                  <span>{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={config[opt.key]}
                    onChange={(e) => onChange({ [opt.key]: e.target.checked })}
                    className="accent-emerald-500 w-4 h-4 shrink-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </>
        )}

        {tab === 'presets' && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-200">Import / Export JSON Preset</div>
              <p className="text-[11px] text-slate-500">
                Save your full terminal setup as a portable .json file and reload it anytime on any device.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-100 bg-[#151a25] hover:bg-[#1e2535] border border-[#283145] rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-100 bg-[#151a25] hover:bg-[#1e2535] border border-[#283145] rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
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
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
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

            <div className="pt-3 border-t border-[#1f2533] space-y-2.5">
              <div className="text-xs font-medium text-slate-200">Save Browser Snapshot</div>
              <form onSubmit={handleSavePreset} className="flex gap-2">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name (e.g. Kali Work)"
                  maxLength={28}
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#04140e] bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
              </form>

              <div className="space-y-1.5 pt-1">
                {presets.length === 0 ? (
                  <p className="text-[11px] text-slate-500 py-3 text-center border border-dashed border-[#1f2533] rounded-lg">
                    No saved presets yet. Save your current setup above.
                  </p>
                ) : (
                  presets.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 bg-[#050608] border border-[#1f2533] rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">{p.name}</div>
                        <div className="text-[10.5px] text-slate-500 font-mono truncate">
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
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-md transition-colors cursor-pointer"
                        >
                          <FolderOpen className="w-3 h-3" />
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(p.id)}
                          aria-label={`Delete preset ${p.name}`}
                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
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
