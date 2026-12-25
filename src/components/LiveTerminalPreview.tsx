import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Terminal as TerminalIcon,
  Maximize2,
  Minimize2,
  Minus,
  Square,
  X,
} from 'lucide-react';
import { DEVICE_OPTIONS, THEMES, getThemeById } from '../data/themes';
import {
  DeviceTarget,
  TerminalConfig,
  TerminalFontFamily,
  ThemePreset,
} from '../types/config';
import {
  build3DIsoBanner,
  buildDepthShadowBanner,
  buildFlatBanner,
  render1DWave,
  render3DCubeFrame,
  renderBatteryBar,
} from '../utils/asciiEngine';

interface LiveTerminalPreviewProps {
  config: TerminalConfig;
  onSelectTheme: (themeId: string) => void;
  onSelectDevice: (device: DeviceTarget) => void;
  heroMode?: boolean;
}

interface TerminalLine {
  id: string;
  text: string;
  color: string;
  bold?: boolean;
  pre?: boolean;
}

const VALID_COMMANDS = new Set([
  'h', 'd', 'n', 'themes', 'theme', 'sysinfo', 'battery', 'menu', 'cube', 'matrix',
  'devhelp', 'ls', 'll', 'clear', 'cls', 'help', 'whoami', 'pwd', 'git', 'python',
  'python3', 'pkg', 'apt', 'brew', 'reload', 'uname', 'echo', 'cat',
  ...THEMES.map((t) => t.code),
]);

const SUGGESTIONS = [
  'sysinfo', 'themes', 'battery', 'menu', 'cube', 'matrix', 'devhelp', 'theme tn', 'git status', 'ls -la', 'clear',
];

const MATRIX_CHARS = '01ABCDEF$#@%&*+=<>';

function getFontStack(family: TerminalFontFamily): string {
  switch (family) {
    case 'fira':
      return '"Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace';
    case 'ibm':
      return '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    case 'system':
      return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    case 'jetbrains':
    default:
      return '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  }
}

function renderHighlightedInput(input: string, enabled: boolean, defaultColor: string): React.ReactNode {
  if (!enabled || !input) {
    return <span style={{ color: defaultColor }}>{input}</span>;
  }
  const tokens = input.split(/(\s+)/);
  let seenCmd = false;
  return tokens.map((tok, idx) => {
    if (!tok) return null;
    if (/^\s+$/.test(tok)) return <span key={idx}>{tok}</span>;
    if (!seenCmd) {
      seenCmd = true;
      const valid = VALID_COMMANDS.has(tok.toLowerCase());
      return (
        <span
          key={idx}
          style={{ color: valid ? '#4ade80' : '#f87171', fontWeight: 700 }}
        >
          {tok}
        </span>
      );
    }
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'")) || tok.startsWith('"') || tok.startsWith("'")) {
      return <span key={idx} style={{ color: '#facc15' }}>{tok}</span>;
    }
    if (tok.startsWith('-') || tok.includes('/') || tok.includes('.')) {
      return <span key={idx} style={{ color: '#fb923c' }}>{tok}</span>;
    }
    return <span key={idx} style={{ color: defaultColor }}>{tok}</span>;
  });
}

function getDeviceSampleInfo(device: DeviceTarget) {
  switch (device) {
    case 'termux':
      return {
        device: 'Pixel 8 Pro (arm64)',
        os: 'Android 15',
        kernel: '6.1.75-android15',
        shell: 'zsh 5.9 (termforge_fx)',
        cpu: 'aarch64 (8 cores)',
        memory: '4120 MB / 11680 MB',
        storage: '48G / 232G (21%)',
        ip: '192.168.1.42',
        uptime: '14h 22m',
        tools: 'py 3.12.4   node v22.5.0   git 2.46.0',
      };
    case 'kali':
      return {
        device: 'ThinkPad X1 Carbon',
        os: 'Kali GNU/Linux Rolling 2026',
        kernel: '6.11.2-amd64',
        shell: 'zsh 5.9 (termforge_fx)',
        cpu: 'x86_64 (12 cores)',
        memory: '5840 MB / 16384 MB',
        storage: '112G / 476G (24%)',
        ip: '10.10.14.23',
        uptime: '3h 48m',
        tools: 'py 3.12.6   node v20.17.0   git 2.45.2',
      };
    case 'windows':
      return {
        device: 'Surface Laptop Studio',
        os: 'Windows 11 Pro 24H2',
        kernel: '10.0.26100',
        shell: 'PowerShell 7.4.6',
        cpu: 'x86_64 (14 cores)',
        memory: '8420 MB / 32768 MB',
        storage: '240G / 952G (25%)',
        ip: '192.168.1.18',
        uptime: '9h 05m',
        tools: 'py 3.13.0   node v22.9.0   git 2.47.0',
      };
    case 'macos':
      return {
        device: 'MacBook Pro M3 Pro',
        os: 'macOS Sequoia 15.2',
        kernel: '24.2.0 (arm64)',
        shell: 'zsh 5.9 (termforge_fx)',
        cpu: 'arm64 (11 cores)',
        memory: '9120 MB / 18432 MB',
        storage: '188G / 512G (37%)',
        ip: '192.168.1.64',
        uptime: '2d 6h 14m',
        tools: 'py 3.12.7   node v22.10.0   git 2.47.0',
      };
    default:
      return {
        device: 'Workstation x86_64',
        os: 'Ubuntu 24.04.1 LTS',
        kernel: '6.8.0-49-generic',
        shell: 'zsh 5.9 (termforge_fx)',
        cpu: 'x86_64 (16 cores)',
        memory: '6210 MB / 32016 MB',
        storage: '142G / 512G (28%)',
        ip: '192.168.0.105',
        uptime: '1d 11h 40m',
        tools: 'py 3.12.3   node v22.8.0   git 2.45.2',
      };
  }
}

export const LiveTerminalPreview: React.FC<LiveTerminalPreviewProps> = ({
  config,
  onSelectTheme,
  onSelectDevice,
  heroMode = false,
}) => {
  const theme: ThemePreset = useMemo(
    () => getThemeById(config.defaultThemeId),
    [config.defaultThemeId]
  );
  const deviceMeta = useMemo(
    () => DEVICE_OPTIONS.find((d) => d.id === config.defaultPreviewDevice) || DEVICE_OPTIONS[0],
    [config.defaultPreviewDevice]
  );
  const sampleInfo = useMemo(
    () => getDeviceSampleInfo(config.defaultPreviewDevice),
    [config.defaultPreviewDevice]
  );

  const fontStack = useMemo(() => getFontStack(config.fontFamily), [config.fontFamily]);

  const [input, setInput] = useState('');
  const [history, setHistory] = useState<TerminalLine[]>([]);
  const [cubeAngle, setCubeAngle] = useState(0);
  const [wavePhase, setWavePhase] = useState(0);
  const [matrixFrame, setMatrixFrame] = useState<string[]>([]);
  const [progressPct, setProgressPct] = useState(100);
  const [glitchTick, setGlitchTick] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const buildMatrixRows = (rows: number, cols = 58) => {
    const out: string[] = [];
    for (let r = 0; r < rows; r++) {
      let line = '';
      for (let c = 0; c < cols; c++) {
        const roll = Math.random();
        if (roll < 0.14) {
          line += MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
        } else if (roll < 0.18) {
          line += '·';
        } else {
          line += ' ';
        }
      }
      out.push(line);
    }
    return out;
  };

  useEffect(() => {
    const needsLoop =
      config.animation3D === 'wire-cube' ||
      config.animation3D === 'matrix-3d' ||
      config.animation1D === 'plasma-wave';
    if (!needsLoop) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const intervalMs =
      config.animationSpeed === 'instant' ? 140 : config.animationSpeed === 'fast' ? 85 : 130;

    const id = window.setInterval(() => {
      if (config.animation3D === 'wire-cube') {
        setCubeAngle((a) => a + 0.16);
      }
      if (config.animation3D === 'matrix-3d') {
        setMatrixFrame(buildMatrixRows(Math.min(config.matrixRows, 9), 58));
      }
      if (config.animation1D === 'plasma-wave') {
        setWavePhase((p) => p + 0.45);
      }
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [config.animation3D, config.animation1D, config.animationSpeed, config.matrixRows]);

  useEffect(() => {
    setMatrixFrame(buildMatrixRows(Math.min(config.matrixRows, 9), 58));
    if (config.animationSpeed === 'instant') {
      setProgressPct(100);
      setGlitchTick(0);
      return;
    }

    setProgressPct(15);
    setGlitchTick(4);
    const t1 = window.setTimeout(() => { setProgressPct(48); setGlitchTick(2); }, 110);
    const t2 = window.setTimeout(() => { setProgressPct(82); setGlitchTick(1); }, 230);
    const t3 = window.setTimeout(() => { setProgressPct(100); setGlitchTick(0); }, 360);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [replayNonce, config.defaultThemeId, config.animation1D, config.animation3D, config.animationSpeed, config.matrixRows]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const bannerLines = useMemo(() => {
    if (config.customAsciiArt.length > 0) return config.customAsciiArt;
    if (config.animation3D === 'iso-bevel') return build3DIsoBanner(config.username);
    if (config.animation3D === 'depth-shadow') return buildDepthShadowBanner(config.username);
    return buildFlatBanner(config.username);
  }, [config.username, config.animation3D, config.customAsciiArt]);

  const cubeLines = useMemo(() => render3DCubeFrame(cubeAngle * 0.65, cubeAngle, 34, 9), [cubeAngle]);
  const waveString = useMemo(() => render1DWave(wavePhase, 46), [wavePhase]);

  const ghostSuggestion = useMemo(() => {
    if (!config.enableAutosuggest) return '';
    if (!input) return 'sysinfo';
    const match = SUGGESTIONS.find((s) => s.startsWith(input.toLowerCase()) && s !== input.toLowerCase());
    return match ? match.slice(input.length) : '';
  }, [input, config.enableAutosuggest]);

  const greetingText = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 5) return 'Good night';
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const infoRows = useMemo(() => {
    const rows: { k: string; v: string; highlight?: string }[] = [
      { k: 'user', v: config.username || 'user' },
    ];
    if (config.infoModules.battery) {
      rows.push({
        k: 'battery',
        v: renderBatteryBar(config.previewBatteryPercent, config.previewCharging, 10),
        highlight: config.previewBatteryPercent <= 20 ? '#fb7185' : theme.accent,
      });
    }
    if (config.infoModules.device) rows.push({ k: 'device', v: sampleInfo.device });
    if (config.infoModules.os) rows.push({ k: 'os', v: sampleInfo.os });
    if (!heroMode) {
      if (config.infoModules.kernel) rows.push({ k: 'kernel', v: sampleInfo.kernel });
      if (config.infoModules.shell) rows.push({ k: 'shell', v: sampleInfo.shell });
      if (config.infoModules.cpu) rows.push({ k: 'cpu', v: sampleInfo.cpu });
      if (config.infoModules.memory) rows.push({ k: 'memory', v: sampleInfo.memory });
      if (config.infoModules.storage) rows.push({ k: 'storage', v: sampleInfo.storage });
      if (config.infoModules.ip) rows.push({ k: 'ip', v: sampleInfo.ip });
      if (config.infoModules.uptime) rows.push({ k: 'uptime', v: sampleInfo.uptime });
      if (config.infoModules.tools) rows.push({ k: 'tools', v: sampleInfo.tools });
    } else {
      if (config.infoModules.memory) rows.push({ k: 'memory', v: sampleInfo.memory });
      if (config.infoModules.tools) rows.push({ k: 'tools', v: sampleInfo.tools });
    }
    for (const f of config.customFields) {
      if (f.label.trim() && f.value.trim()) {
        rows.push({ k: f.label.trim().toLowerCase(), v: f.value.trim(), highlight: theme.secondary });
      }
    }
    return rows;
  }, [config, sampleInfo, theme.accent, theme.secondary, heroMode]);

  const appendLines = (lines: Omit<TerminalLine, 'id'>[]) => {
    const stamp = Date.now();
    setHistory((prev) => [
      ...prev.slice(-40),
      ...lines.map((l, idx) => ({ ...l, id: `${stamp}-${idx}` })),
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    const promptPrefix = `${config.username || 'user'}${config.promptSymbol}${deviceMeta.hostLabel}`;
    if (!trimmed) return;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts[1]?.toLowerCase();

    if (cmd === 'clear' || cmd === 'cls') {
      setHistory([]);
      setInput('');
      return;
    }

    const baseLine = { text: `${promptPrefix} $ ${trimmed}`, color: theme.primary, bold: true };

    const directTheme = THEMES.find((t) => t.code === cmd);
    if (directTheme) {
      onSelectTheme(directTheme.id);
      appendLines([
        baseLine,
        { text: `[+] Switched to ${directTheme.name} (${directTheme.code})`, color: directTheme.primary },
      ]);
      setInput('');
      setReplayNonce((n) => n + 1);
      return;
    }

    if (cmd === 'theme' && arg) {
      const target = THEMES.find((t) => t.code === arg || t.id === arg);
      if (target) {
        onSelectTheme(target.id);
        appendLines([
          baseLine,
          { text: `[+] Applied theme: ${target.name}`, color: target.primary },
        ]);
        setReplayNonce((n) => n + 1);
      } else {
        appendLines([baseLine, { text: `Theme not found: "${arg}". Type "themes" to list all.`, color: '#fb7185' }]);
      }
      setInput('');
      return;
    }

    if (cmd === 'themes') {
      const lines: Omit<TerminalLine, 'id'>[] = [
        baseLine,
        { text: `Installed themes (${THEMES.filter((t) => config.enabledThemeIds.includes(t.id)).length}):`, color: theme.fg, bold: true },
      ];
      THEMES.filter((t) => config.enabledThemeIds.includes(t.id)).forEach((t, i) => {
        lines.push({
          text: `  ${String(i + 1).padStart(2, ' ')}) ${t.code.padEnd(3, ' ')}  ${t.name.padEnd(18, ' ')} (${t.promptStyle})`,
          color: t.id === theme.id ? t.primary : theme.muted,
          pre: true,
        });
      });
      lines.push({ text: `Type any shortcut (e.g. "h", "d", "tn") to switch.`, color: theme.accent });
      appendLines(lines);
    } else if (cmd === 'menu') {
      appendLines([
        baseLine,
        { text: 'Select your device platform (install.sh interactive prompt):', color: theme.secondary, bold: true },
        { text: '  1) Termux (Android)        4) Windows (PowerShell / WSL)', color: theme.fg, pre: true },
        { text: '  2) Linux (Ubuntu/Arch)     5) macOS (Homebrew)', color: theme.fg, pre: true },
        { text: '  3) Kali Linux              0) Auto-detect', color: theme.fg, pre: true },
      ]);
    } else if (cmd === 'battery') {
      appendLines([
        baseLine,
        { text: `  battery   ${renderBatteryBar(config.previewBatteryPercent, config.previewCharging, 12)}`, color: theme.accent, pre: true },
      ]);
    } else if (cmd === 'sysinfo') {
      appendLines([
        baseLine,
        ...infoRows.map((r) => ({
          text: `  ${r.k.padEnd(10, ' ')} ${r.v}`,
          color: r.highlight || theme.fg,
          pre: true,
        })),
      ]);
    } else if (cmd === 'cube') {
      const frame = render3DCubeFrame(0.65, 0.9, 30, 8);
      appendLines([baseLine, ...frame.map((f) => ({ text: f, color: theme.primary, pre: true }))]);
    } else if (cmd === 'matrix') {
      appendLines([
        baseLine,
        ...buildMatrixRows(5, 50).map((f) => ({ text: f, color: theme.matrixHexBright, pre: true })),
      ]);
    } else if (cmd === 'devhelp' || cmd === 'help') {
      appendLines([
        baseLine,
        { text: '  themes       list all enabled styles', color: theme.fg, pre: true },
        { text: '  h / d / n    switch Hacker / Dev / Normal', color: theme.fg, pre: true },
        { text: '  menu         preview 1/2/3/4/5 OS selector', color: theme.fg, pre: true },
        { text: '  battery      live ASCII battery percentage bar', color: theme.fg, pre: true },
        { text: '  sysinfo      show full customizable device card', color: theme.fg, pre: true },
        { text: '  cube         render 3D wireframe cube snapshot', color: theme.fg, pre: true },
        { text: '  matrix       render depth-layered matrix burst', color: theme.fg, pre: true },
        { text: '  clear        clear command output log', color: theme.fg, pre: true },
      ]);
    } else if (cmd === 'ls' || cmd === 'll') {
      appendLines([
        baseLine,
        { text: 'README.md   install.sh   install.ps1   assets/   config/   src/   zsh/', color: theme.accent, pre: true },
      ]);
    } else if (cmd === 'whoami') {
      appendLines([baseLine, { text: config.username || 'user', color: theme.fg }]);
    } else if (cmd === 'pwd') {
      appendLines([baseLine, { text: `/home/${(config.username || 'user').toLowerCase()}/${config.repoName}`, color: theme.fg }]);
    } else {
      appendLines([
        baseLine,
        { text: `command not found: ${cmd} (try "help", "themes", "menu", or "sysinfo")`, color: '#fb7185' },
      ]);
    }
    setInput('');
  };

  const renderCursor = () => {
    if (config.cursorStyle === 'beam') {
      return (
        <span
          className="inline-block w-[2px] h-[1.15em] align-middle ml-[1px]"
          style={{ backgroundColor: theme.cursor }}
        />
      );
    }
    if (config.cursorStyle === 'underline') {
      return (
        <span
          className="inline-block w-[0.65em] h-[2px] align-bottom ml-[1px] mb-[1px]"
          style={{ backgroundColor: theme.cursor }}
        />
      );
    }
    return (
      <span
        className="inline-block w-[0.58em] h-[1.12em] align-middle ml-[1px]"
        style={{ backgroundColor: theme.cursor }}
      />
    );
  };

  const renderCommandInput = () => (
    <div className="relative flex-1 min-w-[140px] flex items-center">
      <div className="pointer-events-none whitespace-pre" style={{ fontFamily: fontStack }}>
        {renderHighlightedInput(input, config.enableSyntaxHighlight, theme.fg)}
        {renderCursor()}
        {ghostSuggestion && (
          <span style={{ color: theme.muted, opacity: 0.65 }}>{ghostSuggestion}</span>
        )}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            runCommand(input);
          } else if ((e.key === 'Tab' || e.key === 'ArrowRight') && ghostSuggestion) {
            e.preventDefault();
            setInput((prev) => prev + ghostSuggestion);
          }
        }}
        aria-label="Interactive terminal command input"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        className="absolute inset-0 w-full h-full opacity-0 cursor-text"
      />
    </div>
  );

  const renderPrompt = () => {
    const user = config.username || 'user';
    const sym = config.promptSymbol || '@';
    const host = deviceMeta.hostLabel;
    const path = `~/${config.repoName}`;

    if (theme.promptStyle === 'rounded') {
      return (
        <div>
          <div>
            <span style={{ color: theme.muted }}>╭─</span>
            <span style={{ color: theme.primary, fontWeight: 700 }}>{user}</span>
            <span style={{ color: theme.muted }}> at </span>
            <span style={{ color: theme.secondary }}>{host}</span>
            <span style={{ color: theme.muted }}> in </span>
            <span style={{ color: theme.accent }}>{path}</span>
            <span style={{ color: theme.muted }}> (main)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{ color: theme.muted }}>╰─</span>
            <span style={{ color: theme.accent, fontWeight: 700 }}>❯</span>
            {renderCommandInput()}
          </div>
        </div>
      );
    }

    if (theme.promptStyle === 'box') {
      return (
        <div>
          <div style={{ color: theme.primary }}>
            ╔═[<b>{user}{sym}{host}</b>]═[<span style={{ color: theme.fg }}>{path}</span>]
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{ color: theme.primary }}>╚═</span>
            <span style={{ color: theme.secondary, fontWeight: 700 }}>▸</span>
            {renderCommandInput()}
          </div>
        </div>
      );
    }

    if (theme.promptStyle === 'slash') {
      return (
        <div className="flex items-center flex-wrap gap-1.5">
          <span style={{ color: theme.primary, fontWeight: 700 }}>{user}</span>
          <span style={{ color: theme.muted }}>//</span>
          <span style={{ color: theme.secondary }}>{path}</span>
          <span style={{ color: theme.accent, fontWeight: 700 }}>»</span>
          {renderCommandInput()}
        </div>
      );
    }

    if (theme.promptStyle === 'minimal') {
      return (
        <div className="flex items-center flex-wrap gap-1.5">
          <span style={{ color: theme.primary, fontWeight: 700 }}>{user}</span>
          <span style={{ color: theme.secondary }}>{path}</span>
          <span style={{ color: theme.accent, fontWeight: 700 }}>❯</span>
          {renderCommandInput()}
        </div>
      );
    }

    return (
      <div>
        <div style={{ color: theme.primary }}>
          ┌──(<b style={{ color: theme.secondary }}>{user}{sym}{host}</b>)-[<b style={{ color: theme.fg }}>{path}</b>]
        </div>
        <div className="flex items-center gap-1.5">
          <span style={{ color: theme.primary }}>└─</span>
          <span style={{ color: theme.accent, fontWeight: 700 }}>{theme.id === 'hacker' ? '#' : '$'}</span>
          {renderCommandInput()}
        </div>
      </div>
    );
  };

  const renderWindowChrome = () => {
    if (config.chromeStyle === 'minimal') return null;

    if (config.chromeStyle === 'windows') {
      return (
        <div className="flex items-center justify-between px-3.5 py-2 bg-[#14171f] border-b border-white/[0.06]">
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300 truncate">
            <TerminalIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{deviceMeta.shortName} · {config.username || 'user'}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-400 shrink-0">
            <Minus className="w-3.5 h-3.5" />
            <Square className="w-3 h-3" />
            <X className="w-3.5 h-3.5" />
          </div>
        </div>
      );
    }

    if (config.chromeStyle === 'termux') {
      return (
        <div className="flex items-center justify-between px-3.5 py-2 bg-[#090b10] border-b border-white/[0.06] text-[11px] font-mono text-slate-400">
          <span className="text-emerald-400">TERMUX</span>
          <span className="truncate">{config.username || 'user'}@{deviceMeta.hostLabel}</span>
          <span>{theme.code}</span>
        </div>
      );
    }

    if (config.chromeStyle === 'linux') {
      return (
        <div className="flex items-center justify-between px-3.5 py-2 bg-[#12161e] border-b border-white/[0.06]">
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300 truncate">
            <TerminalIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{config.username || 'user'}@{deviceMeta.hostLabel}: ~</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-4 h-4 rounded-full bg-white/[0.06] flex items-center justify-center text-slate-400">
              <Minus className="w-2.5 h-2.5" />
            </span>
            <span className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300">
              <X className="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      );
    }

    // Default macOS chrome
    return (
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0e1117] border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]/90" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]/90" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]/90" />
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 truncate max-w-[60%]">
          <TerminalIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {config.username || 'user'}@{deviceMeta.hostLabel} — {theme.name} ({theme.code})
          </span>
        </div>
        <div className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
          {deviceMeta.shell}
        </div>
      </div>
    );
  };

  const progressFilled = Math.round((progressPct / 100) * 20);
  const progressBar = '█'.repeat(progressFilled) + '░'.repeat(20 - progressFilled);

  return (
    <div className="flex flex-col gap-3 h-full">
      {!heroMode && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#0e1117] border border-[#1f2533] rounded-lg overflow-x-auto max-w-full">
            {DEVICE_OPTIONS.map((dev) => {
              const active = dev.id === config.defaultPreviewDevice;
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => onSelectDevice(dev.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1c2331] text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {dev.num}. {dev.shortName}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReplayNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#12161f] hover:bg-[#1a202e] border border-[#242c3e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" />
              Replay FX
            </button>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#12161f] hover:bg-[#1a202e] border border-[#242c3e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Collapse preview height' : 'Expand preview height'}
              className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-200 bg-[#12161f] hover:bg-[#1a202e] border border-[#242c3e] rounded-lg transition-colors cursor-pointer"
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Terminal Frame (with optional subtle 3D mouse tilt on hero) */}
      <div
        className={heroMode ? 'tilt-3d-shell h-full' : ''}
        onMouseMove={(e) => {
          if (!heroMode) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          setTilt({ rx: Number((-py * 6).toFixed(2)), ry: Number((px * 7).toFixed(2)) });
        }}
        onMouseLeave={() => {
          if (heroMode) setTilt({ rx: 0, ry: 0 });
        }}
      >
        <div
          onClick={() => inputRef.current?.focus()}
          className={`overflow-hidden border border-[#232a3a] transition-colors cursor-text flex flex-col ${
            heroMode ? 'tilt-3d-inner h-full min-h-[380px]' : ''
          }`}
          style={{
            backgroundColor: theme.bg,
            borderRadius: `${config.borderRadius}px`,
            transform: heroMode ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` : undefined,
          }}
        >
        {renderWindowChrome()}

        {/* Viewport */}
        <div
          ref={scrollRef}
          className={`relative overflow-y-auto overflow-x-auto flex-1 ${
            heroMode
              ? 'max-h-[460px]'
              : expanded
                ? 'min-h-[540px] max-h-[720px]'
                : 'min-h-[420px] max-h-[500px]'
          } ${config.scanlineEffect ? 'terminal-scanlines' : ''}`}
          style={{
            color: theme.fg,
            fontFamily: fontStack,
            fontSize: `${config.fontSize}px`,
            lineHeight: config.lineHeight,
            padding: `${config.windowPadding}px`,
          }}
        >
          {config.animation3D === 'matrix-3d' && (
            <pre
              className="text-[10px] leading-[1.15] mb-3 select-none overflow-hidden opacity-85"
              style={{ color: theme.matrixHexBright }}
            >
              {matrixFrame.join('\n')}
            </pre>
          )}

          {config.animation3D === 'wire-cube' && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-3">
              <pre
                className="text-[10.5px] leading-[1.12] select-none shrink-0"
                style={{ color: theme.primary }}
              >
                {cubeLines.join('\n')}
              </pre>
              <div className="flex flex-col gap-1">
                <span className="text-base font-bold tracking-widest" style={{ color: theme.primary }}>
                  {(config.username || 'TERM').toUpperCase()}
                </span>
                <span className="text-[11px]" style={{ color: theme.secondary }}>
                  {config.tagline}
                </span>
                <span className="text-[11px]" style={{ color: theme.muted }}>
                  3D wireframe projection · C++ z-buffer engine
                </span>
              </div>
            </div>
          )}

          {config.customAsciiArt.length > 0 ? (
            config.asciiColorMode && config.customAsciiColorRows.length > 0 ? (
              <pre
                className="text-[7px] sm:text-[8.5px] leading-[1.08] mb-3 select-none font-bold overflow-x-auto"
                style={{
                  transform: glitchTick > 0 ? `translateX(${glitchTick % 2 === 0 ? 3 : -3}px)` : 'none',
                  transition: 'transform 80ms ease',
                }}
              >
                {config.customAsciiColorRows.map((row, ri) => (
                  <div key={ri}>
                    {row.map((cell, ci) =>
                      cell.ch === ' ' ? (
                        <span key={ci}> </span>
                      ) : (
                        <span key={ci} style={{ color: `rgb(${cell.r},${cell.g},${cell.b})` }}>
                          {cell.ch}
                        </span>
                      )
                    )}
                  </div>
                ))}
              </pre>
            ) : (
              <pre
                className="text-[7px] sm:text-[8.5px] leading-[1.08] mb-3 select-none font-bold overflow-x-auto"
                style={{
                  transform: glitchTick > 0 ? `translateX(${glitchTick % 2 === 0 ? 3 : -3}px)` : 'none',
                  transition: 'transform 80ms ease',
                }}
              >
                {config.customAsciiArt.map((line, i) => (
                  <div
                    key={i}
                    style={{
                      color:
                        i < config.customAsciiArt.length * 0.35
                          ? theme.primary
                          : i < config.customAsciiArt.length * 0.7
                            ? theme.accent
                            : theme.secondary,
                    }}
                  >
                    {line}
                  </div>
                ))}
              </pre>
            )
          ) : (
            config.animation3D !== 'wire-cube' &&
            config.animation3D !== 'none' && (
              <pre
                className="text-[9px] sm:text-[10.5px] leading-[1.12] mb-2 select-none font-bold"
                style={{
                  transform: glitchTick > 0 ? `translateX(${glitchTick % 2 === 0 ? 3 : -3}px)` : 'none',
                  transition: 'transform 80ms ease',
                }}
              >
                {bannerLines.map((line, i) => (
                  <div
                    key={i}
                    style={{
                      color: i < 2 ? theme.primary : i < 4 ? theme.accent : theme.secondary,
                    }}
                  >
                    {line}
                  </div>
                ))}
              </pre>
            )
          )}

          <div className="flex flex-wrap items-center gap-3 mb-2 text-[0.92em]">
            <span className="font-bold tracking-wider" style={{ color: theme.primary }}>
              [ {theme.name.toUpperCase()} ]
            </span>
            <span style={{ color: theme.muted }}>
              shortcut: {theme.code} · {deviceMeta.shortName}
            </span>
          </div>

          {config.animation1D === 'plasma-wave' && (
            <div className="tracking-tight mb-3 select-none" style={{ color: theme.accent }}>
              {waveString}
            </div>
          )}
          {config.animation1D === 'progress-bar' && (
            <div className="mb-3 select-none" style={{ color: theme.accent }}>
              Initializing {theme.code} [{progressBar}] {progressPct}%
            </div>
          )}
          {config.animation1D === 'glitch-sweep' && (
            <div
              className="h-[2px] w-full max-w-[380px] mb-3 select-none"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${theme.primary} 35%, ${theme.secondary} 65%, transparent 100%)`,
                opacity: glitchTick > 0 ? 1 : 0.65,
              }}
            />
          )}
          {config.animation1D === 'typewriter' && (
            <div className="mb-3" style={{ color: theme.secondary }}>
              [+] User identified: {config.username || 'user'} · Status: Ready
            </div>
          )}

          {config.greetingEnabled && (
            <div className="mb-2">
              <span className="font-bold" style={{ color: theme.fg }}>
                {greetingText}, {config.username || 'user'}.
              </span>{' '}
              {config.infoModules.datetime && (
                <span style={{ color: theme.muted }}>
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
            </div>
          )}

          <div className={`grid gap-x-6 gap-y-0.5 mb-3 ${heroMode ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {infoRows.map((row) => (
              <div key={`${row.k}-${row.v}`} className="flex items-baseline gap-2 truncate text-[0.92em]">
                <span className="w-[74px] shrink-0" style={{ color: theme.muted }}>
                  {row.k}
                </span>
                <span
                  className="truncate tabular-nums"
                  style={{ color: row.highlight || theme.fg }}
                >
                  {row.v}
                </span>
              </div>
            ))}
          </div>

          {config.showWatermark && config.watermark && (
            <div className="text-[0.88em] mb-3" style={{ color: theme.muted }}>
              {config.watermark}
            </div>
          )}

          {history.length > 0 && (
            <div className="pt-2 mb-2 border-t border-white/[0.06] space-y-0.5">
              {history.map((line) => (
                <div
                  key={line.id}
                  className={line.pre ? 'whitespace-pre overflow-x-auto' : 'whitespace-pre-wrap'}
                  style={{ color: line.color, fontWeight: line.bold ? 600 : 400 }}
                >
                  {line.text}
                </div>
              ))}
            </div>
          )}

          <div className="pt-1">{renderPrompt()}</div>
        </div>
      </div>
      </div>

      {!heroMode && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 mr-1">Try typing:</span>
          {['menu', 'themes', 'battery', 'sysinfo', 'cube', 'matrix', 'h', 'd', 'n'].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className="px-2.5 py-1 font-mono text-[11.5px] text-slate-300 bg-[#0e1117] hover:bg-[#171c27] border border-[#202636] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
