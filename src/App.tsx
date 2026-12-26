import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Download, FileCode2, Moon, Sun } from 'lucide-react';
import { DEFAULT_CONFIG, THEMES } from './data/themes';
import { COPY } from './data/i18n';
import { OWNER_PROFILE } from './data/profile';
import {
  DeviceTarget,
  InfoModules,
  SavedPreset,
  TerminalConfig,
  UiLanguage,
  UiTheme,
} from './types/config';
import { generateRepositoryFiles } from './utils/repoGenerator';
import {
  generatePythonScript,
  generateStandaloneCpp,
  generateStandaloneSh,
  triggerTextDownload,
} from './utils/multiFormatExport';
import { LiveTerminalPreview } from './components/LiveTerminalPreview';
import { CustomizerPanel } from './components/CustomizerPanel';
import { ThemeGrid } from './components/ThemeGrid';
import { RepoExplorer } from './components/RepoExplorer';
import { ProfileReadmeBuilder } from './components/ProfileReadmeBuilder';
import { PictureStudioCard } from './components/PictureStudioCard';
import { AsciiParticleArt } from './components/AsciiParticleArt';
import { HowItWorksSection } from './components/HowItWorksSection';
import {
  AboutSection,
  DEFAULT_SKILLS,
  HeroSection,
  LinksSection,
  TechStackSection,
} from './components/PortfolioSections';

const STORAGE_CONFIG = 'termforge_studio_config_v3';
const STORAGE_PRESETS = 'termforge_studio_presets_v1';
const STORAGE_LANG = 'termforge_studio_lang_v2';
const STORAGE_UI_THEME = 'termforge_ui_theme_v1';

function sanitizeConfig(raw: Partial<TerminalConfig> | null | undefined): TerminalConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_CONFIG;
  const safeThemeId =
    typeof raw.defaultThemeId === 'string' && THEMES.some((t) => t.id === raw.defaultThemeId)
      ? raw.defaultThemeId
      : DEFAULT_CONFIG.defaultThemeId;
  const num = (val: unknown, fallback: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(min, Math.min(max, val))
      : fallback;

  return {
    ...DEFAULT_CONFIG,
    ...raw,
    defaultThemeId: safeThemeId,
    fontSize: num(raw.fontSize, DEFAULT_CONFIG.fontSize, 10, 18),
    lineHeight: num(raw.lineHeight, DEFAULT_CONFIG.lineHeight, 1.2, 2.1),
    borderRadius: num(raw.borderRadius, DEFAULT_CONFIG.borderRadius, 0, 28),
    windowPadding: num(raw.windowPadding, DEFAULT_CONFIG.windowPadding, 8, 40),
    asciiWidth: num(raw.asciiWidth, DEFAULT_CONFIG.asciiWidth, 20, 100),
    asciiBrightness: num(raw.asciiBrightness, DEFAULT_CONFIG.asciiBrightness, -80, 80),
    asciiContrast: num(raw.asciiContrast, DEFAULT_CONFIG.asciiContrast, -60, 80),
    asciiSharpness: num(raw.asciiSharpness, DEFAULT_CONFIG.asciiSharpness, 0, 100),
    asciiDither:
      typeof raw.asciiDither === 'boolean' ? raw.asciiDither : DEFAULT_CONFIG.asciiDither,
    asciiArtSource: raw.asciiArtSource === 'paste' ? 'paste' : 'canvas',
    matrixRows: num(raw.matrixRows, DEFAULT_CONFIG.matrixRows, 4, 24),
    previewBatteryPercent: num(raw.previewBatteryPercent, DEFAULT_CONFIG.previewBatteryPercent, 1, 100),
    infoModules: {
      ...DEFAULT_CONFIG.infoModules,
      ...(raw.infoModules && typeof raw.infoModules === 'object' ? raw.infoModules : {}),
    },
    enabledThemeIds:
      Array.isArray(raw.enabledThemeIds) && raw.enabledThemeIds.length > 0
        ? raw.enabledThemeIds.filter((id) => THEMES.some((t) => t.id === id))
        : DEFAULT_CONFIG.enabledThemeIds,
    targetDevices:
      Array.isArray(raw.targetDevices) && raw.targetDevices.length > 0
        ? raw.targetDevices
        : DEFAULT_CONFIG.targetDevices,
    customFields: Array.isArray(raw.customFields)
      ? raw.customFields
      : DEFAULT_CONFIG.customFields,
    customAsciiArt: Array.isArray(raw.customAsciiArt)
      ? raw.customAsciiArt.filter((l): l is string => typeof l === 'string')
      : DEFAULT_CONFIG.customAsciiArt,
    customAsciiColorRows: Array.isArray(raw.customAsciiColorRows)
      ? raw.customAsciiColorRows
      : DEFAULT_CONFIG.customAsciiColorRows,
  };
}

function safeFileName(name: string, fallback = 'termforge-setup'): string {
  const cleaned = (name || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function loadSavedConfig(): TerminalConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<TerminalConfig>;
    return sanitizeConfig(parsed);
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedLang(): UiLanguage {
  try {
    const raw = localStorage.getItem(STORAGE_LANG);
    return raw === 'en' ? 'en' : 'hi';
  } catch {
    return 'hi';
  }
}

function loadSavedUiTheme(): UiTheme {
  try {
    const raw = localStorage.getItem(STORAGE_UI_THEME);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

type StudioTab = 'builder' | 'themes' | 'repo' | 'readme';

export default function App() {
  const [config, setConfig] = useState<TerminalConfig>(loadSavedConfig);
  const [presets, setPresets] = useState<SavedPreset[]>(loadSavedPresets);
  const [lang, setLang] = useState<UiLanguage>(loadSavedLang);
  const [uiTheme, setUiTheme] = useState<UiTheme>(loadSavedUiTheme);
  const [studioTab, setStudioTab] = useState<StudioTab>('builder');
  const [exporting, setExporting] = useState(false);

  const strings = COPY[lang];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', uiTheme);
    document.documentElement.classList.toggle('dark', uiTheme === 'dark');
    try {
      localStorage.setItem(STORAGE_UI_THEME, uiTheme);
    } catch {
      // Ignore quota errors
    }
  }, [uiTheme]);

  useEffect(() => {
    try {
      const toStore: TerminalConfig = {
        ...config,
        customAsciiColorRows: [],
      };
      localStorage.setItem(STORAGE_CONFIG, JSON.stringify(toStore));
    } catch {
      // Ignore quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS, JSON.stringify(presets));
    } catch {
      // Ignore quota errors
    }
  }, [presets]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_LANG, lang);
    } catch {
      // Ignore quota errors
    }
  }, [lang]);

  const repoFiles = useMemo(() => generateRepositoryFiles(config), [config]);

  const updateConfig = (patch: Partial<TerminalConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleDownloadFormat = (format: 'sh' | 'py' | 'cpp' | 'ps1') => {
    const safeName = safeFileName(config.repoName);
    if (format === 'sh') {
      triggerTextDownload(`${safeName}.sh`, generateStandaloneSh(config), 'text/x-shellscript');
    } else if (format === 'py') {
      triggerTextDownload(`${safeName}.py`, generatePythonScript(config), 'text/x-python');
    } else if (format === 'cpp') {
      triggerTextDownload(`${safeName}.cpp`, generateStandaloneCpp(config), 'text/x-c++src');
    } else {
      const psFile = repoFiles.find((f) => f.path === 'install.ps1');
      if (psFile) {
        triggerTextDownload(`${safeName}.ps1`, psFile.content, 'text/plain');
      }
    }
  };

  const handleToggleInfoModule = (key: keyof InfoModules) => {
    setConfig((prev) => ({
      ...prev,
      infoModules: {
        ...prev.infoModules,
        [key]: !prev.infoModules[key],
      },
    }));
  };

  const handleToggleTargetDevice = (device: DeviceTarget) => {
    setConfig((prev) => {
      const exists = prev.targetDevices.includes(device);
      if (exists && prev.targetDevices.length === 1) return prev;
      return {
        ...prev,
        targetDevices: exists
          ? prev.targetDevices.filter((d) => d !== device)
          : [...prev.targetDevices, device],
      };
    });
  };

  const handleToggleThemeEnabled = (themeId: string) => {
    setConfig((prev) => {
      const exists = prev.enabledThemeIds.includes(themeId);
      if (exists && prev.enabledThemeIds.length === 1) return prev;
      return {
        ...prev,
        enabledThemeIds: exists
          ? prev.enabledThemeIds.filter((id) => id !== themeId)
          : [...prev.enabledThemeIds, themeId],
      };
    });
  };

  const handleSetAllThemes = (enableAll: boolean) => {
    setConfig((prev) => ({
      ...prev,
      enabledThemeIds: enableAll
        ? THEMES.map((t) => t.id)
        : ['hacker', 'dev', 'normal'],
    }));
  };

  const handleAddCustomField = (label: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      customFields: [
        ...prev.customFields,
        { id: `${Date.now()}`, label, value },
      ],
    }));
  };

  const handleRemoveCustomField = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((f) => f.id !== id),
    }));
  };

  const handleSavePreset = (name: string) => {
    const slimConfig: TerminalConfig = {
      ...config,
      customAsciiColorRows: [],
    };
    const preset: SavedPreset = {
      id: `${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      config: JSON.parse(JSON.stringify(slimConfig)),
    };
    setPresets((prev) => [preset, ...prev]);
  };

  const handleLoadPreset = (preset: SavedPreset) => {
    setConfig(sanitizeConfig(preset.config));
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleQuickDownloadZip = async () => {
    setExporting(true);
    try {
      const folderName = safeFileName(config.repoName, 'universal-terminal');
      const zip = new JSZip();
      const folder = zip.folder(folderName);
      repoFiles.forEach((f) => {
        if (folder) folder.file(f.path, f.content);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const scrollTo = (id: string, tab?: StudioTab) => {
    if (tab) setStudioTab(tab);
    const el = document.getElementById(id);
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (el) el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-text)]">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-secondary)]/95 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {OWNER_PROFILE.fullName}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => scrollTo('about')}
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.about}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('stack')}
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.stack}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('studio', 'builder')}
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.studio}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('studio', 'readme')}
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.readme}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('links')}
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.links}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUiTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={uiTheme === 'dark' ? strings.theme.light : strings.theme.dark}
              title={uiTheme === 'dark' ? strings.theme.light : strings.theme.dark}
              className="ui-btn-secondary inline-flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer shrink-0"
            >
              {uiTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadFormat('sh')}
              className="ui-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {strings.nav.downloadSh}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 pb-16">
        <HeroSection
          lang={lang}
          uiTheme={uiTheme}
          strings={strings}
          config={config}
          onSetLang={setLang}
          onSetUiTheme={setUiTheme}
          onSelectTheme={(id) => updateConfig({ defaultThemeId: id })}
          onSelectDevice={(dev) => updateConfig({ defaultPreviewDevice: dev })}
          onJumpToStudio={() => scrollTo('studio', 'builder')}
          onJumpToLinks={() => scrollTo('links')}
        />

        <AboutSection lang={lang} strings={strings} />

        <TechStackSection
          lang={lang}
          strings={strings}
          skills={DEFAULT_SKILLS}
        />

        {/* Interactive Terminal & Picture Studio */}
        <section id="studio" className="py-12 border-t border-[var(--ui-border)] space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ui-text)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {strings.studio.heading}
              </h2>
              <p className="text-sm text-[var(--ui-muted)] mt-1.5">{strings.studio.subheading}</p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 ui-card rounded-lg overflow-x-auto max-w-full shrink-0">
              {[
                { id: 'builder' as StudioTab, label: strings.studio.tabBuilder },
                { id: 'themes' as StudioTab, label: strings.studio.tabThemes },
                { id: 'repo' as StudioTab, label: strings.studio.tabRepo },
                { id: 'readme' as StudioTab, label: strings.studio.tabProfileReadme },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStudioTab(t.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    studioTab === t.id
                      ? 'bg-[var(--ui-active-bg)] text-[var(--ui-active-text)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Direct Multi-Format Download Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-xl ui-card">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ui-muted)]">
              <FileCode2 className="w-4 h-4 shrink-0 text-[var(--ui-text)]" />
              <span>{strings.studio.quickDownloads}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadFormat('sh')}
                className="ui-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'hi' ? '.sh डाउनलोड' : 'Download .sh'}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFormat('py')}
                className="ui-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'hi' ? '.py डाउनलोड' : 'Download .py'}
              </button>
              {(['cpp', 'ps1'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleDownloadFormat(fmt)}
                  className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  .{fmt}
                </button>
              ))}
              <button
                type="button"
                onClick={handleQuickDownloadZip}
                disabled={exporting}
                className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3 h-3" />
                {exporting ? strings.nav.exporting : strings.nav.downloadZip}
              </button>
            </div>
          </div>

          {/* Always-Open Picture & Drawing Studio */}
          <PictureStudioCard
            lang={lang}
            config={config}
            onChange={updateConfig}
          />

          {/* ASCII Particle Art (Photo / Video / GIF with Flying-Particle Intro) */}
          <AsciiParticleArt lang={lang} />

          {studioTab === 'builder' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 min-w-0">
                <LiveTerminalPreview
                  config={config}
                  onSelectTheme={(id) => updateConfig({ defaultThemeId: id })}
                  onSelectDevice={(dev) => updateConfig({ defaultPreviewDevice: dev })}
                />
              </div>

              <div className="lg:col-span-4 w-full min-w-0">
                <CustomizerPanel
                  config={config}
                  presets={presets}
                  onChange={updateConfig}
                  onToggleInfoModule={handleToggleInfoModule}
                  onToggleTargetDevice={handleToggleTargetDevice}
                  onAddCustomField={handleAddCustomField}
                  onRemoveCustomField={handleRemoveCustomField}
                  onSavePreset={handleSavePreset}
                  onLoadPreset={handleLoadPreset}
                  onDeletePreset={handleDeletePreset}
                  onImportJsonConfig={(incoming) => setConfig(sanitizeConfig(incoming))}
                />
              </div>
            </div>
          )}

          {studioTab === 'themes' && (
            <ThemeGrid
              activeThemeId={config.defaultThemeId}
              enabledThemeIds={config.enabledThemeIds}
              username={config.username}
              promptSymbol={config.promptSymbol}
              onSelectTheme={(id) => {
                updateConfig({ defaultThemeId: id });
                setStudioTab('builder');
              }}
              onToggleThemeEnabled={handleToggleThemeEnabled}
              onSetAllEnabled={handleSetAllThemes}
            />
          )}

          {studioTab === 'repo' && (
            <RepoExplorer config={config} files={repoFiles} />
          )}

          {studioTab === 'readme' && <ProfileReadmeBuilder />}
        </section>

        <HowItWorksSection lang={lang} onSetLang={setLang} />

        <LinksSection strings={strings} uiTheme={uiTheme} />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg-secondary)] py-6 px-4 sm:px-6 mt-auto">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
          <span>{strings.footer.note}</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setConfig(DEFAULT_CONFIG)}
              className="hover:text-[var(--ui-text)] transition-colors cursor-pointer"
            >
              {strings.footer.reset}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('studio', 'repo')}
              className="hover:text-[var(--ui-text)] transition-colors cursor-pointer"
            >
              {strings.footer.exportRepo}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
