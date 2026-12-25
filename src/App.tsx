import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Download, FileCode2 } from 'lucide-react';
import { DEFAULT_CONFIG, THEMES } from './data/themes';
import { COPY } from './data/i18n';
import { OWNER_PROFILE } from './data/profile';
import {
  DeviceTarget,
  InfoModules,
  SavedPreset,
  SiteMode,
  TerminalConfig,
  UiLanguage,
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
import { HowItWorksSection } from './components/HowItWorksSection';
import { ScrollReveal } from './components/ScrollReveal';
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
const STORAGE_MODE = 'termforge_site_mode_v1';
const STORAGE_PHOTO = 'anmol_profile_photo_v1';

function loadSavedConfig(): TerminalConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<TerminalConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      infoModules: {
        ...DEFAULT_CONFIG.infoModules,
        ...(parsed.infoModules || {}),
      },
      enabledThemeIds:
        Array.isArray(parsed.enabledThemeIds) && parsed.enabledThemeIds.length > 0
          ? parsed.enabledThemeIds
          : DEFAULT_CONFIG.enabledThemeIds,
      targetDevices:
        Array.isArray(parsed.targetDevices) && parsed.targetDevices.length > 0
          ? parsed.targetDevices
          : DEFAULT_CONFIG.targetDevices,
      customFields: Array.isArray(parsed.customFields)
        ? parsed.customFields
        : DEFAULT_CONFIG.customFields,
      customAsciiColorRows: Array.isArray(parsed.customAsciiColorRows)
        ? parsed.customAsciiColorRows
        : DEFAULT_CONFIG.customAsciiColorRows,
    };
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

function loadSavedMode(): SiteMode {
  try {
    const raw = localStorage.getItem(STORAGE_MODE);
    if (raw === 'hacker' || raw === 'dev' || raw === 'normal') return raw;
    return 'normal';
  } catch {
    return 'normal';
  }
}

function loadSavedPhoto(): string | null {
  try {
    return localStorage.getItem(STORAGE_PHOTO);
  } catch {
    return null;
  }
}

type StudioTab = 'builder' | 'themes' | 'repo' | 'readme';

export default function App() {
  const [config, setConfig] = useState<TerminalConfig>(loadSavedConfig);
  const [presets, setPresets] = useState<SavedPreset[]>(loadSavedPresets);
  const [lang, setLang] = useState<UiLanguage>(loadSavedLang);
  const [siteMode, setSiteMode] = useState<SiteMode>(loadSavedMode);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(loadSavedPhoto);
  const [studioTab, setStudioTab] = useState<StudioTab>('builder');
  const [exporting, setExporting] = useState(false);

  const strings = COPY[lang];

  useEffect(() => {
    try {
      // Omit full RGB cell matrix if large to protect browser localStorage quota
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
    try {
      localStorage.setItem(STORAGE_LANG, lang);
    } catch {
      // Ignore quota errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MODE, siteMode);
    } catch {
      // Ignore quota errors
    }
  }, [siteMode]);

  const repoFiles = useMemo(() => generateRepositoryFiles(config), [config]);

  const updateConfig = (patch: Partial<TerminalConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleUploadPhoto = (dataUrl: string) => {
    setProfilePhoto(dataUrl);
    try {
      localStorage.setItem(STORAGE_PHOTO, dataUrl);
    } catch {
      // Keep in memory if localStorage quota is full
    }
  };

  const handleRemovePhoto = () => {
    setProfilePhoto(null);
    try {
      localStorage.removeItem(STORAGE_PHOTO);
    } catch {
      // Ignore
    }
  };

  const handleDownloadFormat = (format: 'sh' | 'py' | 'cpp' | 'ps1') => {
    const safeName = (config.repoName || 'termforge-setup').replace(/[^a-zA-Z0-9_-]/g, '-');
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
    const preset: SavedPreset = {
      id: `${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      config: JSON.parse(JSON.stringify(config)),
    };
    setPresets((prev) => [preset, ...prev]);
  };

  const handleLoadPreset = (preset: SavedPreset) => {
    setConfig({
      ...DEFAULT_CONFIG,
      ...preset.config,
      infoModules: {
        ...DEFAULT_CONFIG.infoModules,
        ...(preset.config.infoModules || {}),
      },
    });
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleQuickDownloadZip = async () => {
    setExporting(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder(config.repoName || 'universal-terminal');
      repoFiles.forEach((f) => {
        if (folder) folder.file(f.path, f.content);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.repoName || 'universal-terminal'}.zip`;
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
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      data-mode={siteMode}
      className="min-h-screen text-slate-100 flex flex-col site-grid-backdrop transition-colors duration-300"
      style={{ backgroundColor: 'var(--site-bg)' }}
    >
      {/* Top Bar Contract: Brand — Nav Links — 1 Primary Action */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b border-[#191f2b]"
        style={{ backgroundColor: 'color-mix(in srgb, var(--site-bg) 90%, transparent)' }}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {OWNER_PROFILE.fullName}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => scrollTo('about')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.about}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('stack')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.stack}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('studio', 'builder')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.studio}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('studio', 'readme')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.readme}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('links')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.nav.links}
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleDownloadFormat('sh')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#04100b] hover:opacity-90 rounded-lg transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--site-accent)' }}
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
          siteMode={siteMode}
          strings={strings}
          config={config}
          profilePhoto={profilePhoto}
          onSetLang={setLang}
          onSetSiteMode={setSiteMode}
          onUploadPhoto={handleUploadPhoto}
          onRemovePhoto={handleRemovePhoto}
          onSelectTheme={(id) => updateConfig({ defaultThemeId: id })}
          onSelectDevice={(dev) => updateConfig({ defaultPreviewDevice: dev })}
          onJumpToStudio={() => scrollTo('studio', 'builder')}
          onJumpToLinks={() => scrollTo('links')}
        />

        <ScrollReveal>
          <AboutSection lang={lang} strings={strings} />
        </ScrollReveal>

        <ScrollReveal delayMs={60}>
          <TechStackSection
            lang={lang}
            strings={strings}
            skills={DEFAULT_SKILLS}
          />
        </ScrollReveal>

        {/* Interactive Terminal Studio & README Center */}
        <ScrollReveal delayMs={80}>
          <section id="studio" className="py-12 border-t border-[#1a202c] space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {strings.studio.heading}
                </h2>
                <p className="text-sm text-slate-400 mt-1.5">{strings.studio.subheading}</p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#0e1117] border border-[#1f2533] rounded-lg overflow-x-auto max-w-full shrink-0">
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
                        ? 'bg-[#1e2534] text-slate-50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    style={studioTab === t.id ? { color: 'var(--site-accent)' } : undefined}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Direct Multi-Format Download Bar (.sh & .py primary, .cpp/.ps1/.zip secondary) */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#0e1117] border border-[#1f2533]">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <FileCode2 className="w-4 h-4 shrink-0" style={{ color: 'var(--site-accent)' }} />
                <span>{strings.studio.quickDownloads}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadFormat('sh')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold text-[#04100b] hover:opacity-90 rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
                  style={{ backgroundColor: 'var(--site-accent)' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {lang === 'hi' ? '.sh डाउनलोड' : 'Download .sh'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadFormat('py')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold text-[#04100b] hover:opacity-90 rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
                  style={{ backgroundColor: 'var(--site-accent)' }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {lang === 'hi' ? '.py डाउनलोड' : 'Download .py'}
                </button>
                {(['cpp', 'ps1'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleDownloadFormat(fmt)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-semibold text-slate-100 bg-[#141923] hover:bg-[#1e2534] border border-[#2a3347] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3 h-3" style={{ color: 'var(--site-accent)' }} />
                    .{fmt}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleQuickDownloadZip}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#141923] hover:bg-[#1e2534] border border-[#2a3347] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3 h-3" style={{ color: 'var(--site-accent)' }} />
                  {exporting ? strings.nav.exporting : strings.nav.downloadZip}
                </button>
              </div>
            </div>

            {/* Always-Open Picture & Drawing Studio Card */}
            <PictureStudioCard
              lang={lang}
              config={config}
              onChange={updateConfig}
            />

            {studioTab === 'builder' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 min-w-0">
                  <LiveTerminalPreview
                    config={config}
                    onSelectTheme={(id) => updateConfig({ defaultThemeId: id })}
                    onSelectDevice={(dev) => updateConfig({ defaultPreviewDevice: dev })}
                  />
                </div>

                <div className="lg:col-span-4 w-full">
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
                    onImportJsonConfig={setConfig}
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
        </ScrollReveal>

        <ScrollReveal delayMs={70}>
          <HowItWorksSection lang={lang} onSetLang={setLang} />
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <LinksSection strings={strings} />
        </ScrollReveal>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#191f2b] py-6 px-4 sm:px-6 mt-auto">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>{strings.footer.note}</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setConfig(DEFAULT_CONFIG);
              }}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              {strings.footer.reset}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('studio', 'repo')}
              className="hover:text-slate-300 transition-colors cursor-pointer"
            >
              {strings.footer.exportRepo}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
