import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Mail,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { OWNER_PROFILE, SOCIAL_LINKS, TECH_CATEGORIES, TECH_STACK } from '../data/profile';
import { UiStrings } from '../data/i18n';
import { DeviceTarget, TechItem, TerminalConfig, UiLanguage, UiTheme } from '../types/config';
import { copyToClipboard } from '../utils/clipboard';
import { LiveTerminalPreview } from './LiveTerminalPreview';

export interface SkillLevel {
  id: string;
  name: string;
  category: string;
  level: number;
}

export const DEFAULT_SKILLS: SkillLevel[] = [
  { id: 'python', name: 'Python', category: 'Language & Scripting', level: 90 },
  { id: 'javascript', name: 'JavaScript', category: 'Web & Automation', level: 88 },
  { id: 'html-css', name: 'HTML5 / TypeScript', category: 'Frontend', level: 85 },
  { id: 'bash', name: 'Bash Script & Termux', category: 'Linux & Shell', level: 92 },
  { id: 'java', name: 'Java', category: 'Apps & OOP', level: 76 },
  { id: 'cpp', name: 'C++', category: 'Performance & FX Engines', level: 78 },
  { id: 'security', name: 'Web Security & Bug Bounty', category: 'Ethical Hacking', level: 86 },
  { id: 'php-sql', name: 'PHP / APIs / FastAPI', category: 'Backend', level: 80 },
];

interface HeroSectionProps {
  lang: UiLanguage;
  uiTheme: UiTheme;
  strings: UiStrings;
  config: TerminalConfig;
  onSetLang: (lang: UiLanguage) => void;
  onSetUiTheme: (theme: UiTheme) => void;
  onSelectTheme: (id: string) => void;
  onSelectDevice: (device: DeviceTarget) => void;
  onJumpToStudio: () => void;
  onJumpToLinks: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang,
  uiTheme,
  strings,
  config,
  onSetLang,
  onSetUiTheme,
  onSelectTheme,
  onSelectDevice,
  onJumpToStudio,
  onJumpToLinks,
}) => {
  const [logoMissing, setLogoMissing] = useState(false);
  const logoSrc = `${import.meta.env.BASE_URL}logo.png`;

  return (
    <section className="pt-8 sm:pt-12 pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left: Profile Identity + Controls */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Dark/Light Toggle & Language Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center p-0.5 ui-card rounded-lg shrink-0"
                role="group"
                aria-label="Theme switcher"
              >
                <button
                  type="button"
                  onClick={() => onSetUiTheme('dark')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    uiTheme === 'dark'
                      ? 'bg-[var(--ui-active-bg)] text-[var(--ui-active-text)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  {strings.theme.dark}
                </button>
                <button
                  type="button"
                  onClick={() => onSetUiTheme('light')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    uiTheme === 'light'
                      ? 'bg-[var(--ui-active-bg)] text-[var(--ui-active-text)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  {strings.theme.light}
                </button>
              </div>

              <div className="inline-flex items-center p-0.5 ui-card rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => onSetLang('hi')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'hi'
                      ? 'bg-[var(--ui-active-bg)] text-[var(--ui-active-text)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() => onSetLang('en')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'en'
                      ? 'bg-[var(--ui-active-bg)] text-[var(--ui-active-text)]'
                      : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <p className="text-xs sm:text-sm font-medium text-[var(--ui-muted)]">
              {strings.hero.eyebrow}
            </p>

            {/* Auto-detected Profile Photo (logo.png) + Name */}
            <div className="flex items-center gap-5">
              <div className="shrink-0">
                {!logoMissing ? (
                  <img
                    src={logoSrc}
                    alt={OWNER_PROFILE.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setLogoMissing(true)}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-[var(--border)] bg-[var(--surface)]"
                  />
                ) : (
                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl ui-card flex items-center justify-center text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    AKY
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-1.5">
                <h1
                  className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)] text-balance leading-[1.12]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {strings.hero.title}
                </h1>
                <a
                  href={`https://github.com/${OWNER_PROFILE.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  @{OWNER_PROFILE.githubUsername}
                </a>
              </div>
            </div>

            <p className="text-base text-[var(--ui-muted)] leading-relaxed max-w-xl">
              {strings.hero.lead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onJumpToStudio}
              className="ui-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
            >
              {strings.hero.primaryCta}
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJumpToLinks}
              className="ui-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {strings.hero.secondaryCta}
            </button>
          </div>
        </div>

        {/* Right: Calm, Static Live Terminal Showcase */}
        <div className="lg:col-span-6 flex flex-col min-w-0">
          <LiveTerminalPreview
            config={config}
            onSelectTheme={onSelectTheme}
            onSelectDevice={onSelectDevice}
            heroMode
          />
        </div>
      </div>

      {/* Full-width Focus Strip */}
      <div className="mt-8 pt-6 border-t border-[var(--ui-border)] grid grid-cols-2 lg:grid-cols-4 gap-6">
        {strings.hero.stats.map((st) => (
          <div key={`${st.value}-${st.label}`} className="space-y-1">
            <div
              className="text-2xl font-bold text-[var(--ui-text)] tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {st.value}
            </div>
            <div className="text-xs text-[var(--ui-muted)]">{st.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
};

interface AboutSectionProps {
  lang: UiLanguage;
  strings: UiStrings;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ lang, strings }) => (
  <section id="about" className="py-12 border-t border-[var(--ui-border)] space-y-6">
    <div className="max-w-2xl">
      <h2
        className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ui-text)]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {strings.about.heading}
      </h2>
      <p className="text-sm text-[var(--ui-muted)] mt-1.5">{strings.about.subheading}</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6 pt-2">
      {OWNER_PROFILE.aboutItems.map((item, idx) => (
        <div key={item.id} className="border-t border-[var(--ui-border)] pt-4 space-y-1.5">
          <div className="text-xs font-mono text-[var(--ui-muted)] tabular-nums">
            0{idx + 1}. {lang === 'hi' ? item.labelHi : item.labelEn}
          </div>
          <p className="text-sm text-[var(--ui-text)] leading-relaxed">
            {lang === 'hi' ? item.textHi : item.textEn}
          </p>
        </div>
      ))}
    </div>
  </section>
);

interface TechStackSectionProps {
  lang: UiLanguage;
  strings: UiStrings;
  skills: SkillLevel[];
}

export const TechStackSection: React.FC<TechStackSectionProps> = ({
  lang,
  strings,
  skills,
}) => {
  const [category, setCategory] = useState<'all' | TechItem['category']>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return TECH_STACK.filter((item) => {
      if (category === 'all' && !query.trim() && !item.featured) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (query.trim()) {
        return item.name.toLowerCase().includes(query.toLowerCase());
      }
      return true;
    });
  }, [category, query]);

  return (
    <section id="stack" className="py-12 border-t border-[var(--ui-border)] space-y-10">
      {/* Skill Proficiency Bars */}
      <div className="space-y-5">
        <div>
          <h2
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ui-text)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {strings.stack.skillsHeading}
          </h2>
          <p className="text-sm text-[var(--ui-muted)] mt-1">
            {strings.stack.skillsSubheading}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5 p-5 sm:p-6 rounded-xl ui-card">
          {skills.map((skill) => (
            <div key={skill.id} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0 truncate">
                  <span className="text-sm font-semibold text-[var(--ui-text)]">{skill.name}</span>
                  <span className="text-xs text-[var(--ui-subtle)] ml-2">{skill.category}</span>
                </div>
                <span className="text-xs font-mono font-semibold text-[var(--ui-text)] tabular-nums shrink-0">
                  {skill.level}%
                </span>
              </div>
              <div className="h-2 w-full bg-[var(--ui-surface-2)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--ui-text)] rounded-full"
                  style={{ width: `${skill.level}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Curated Tech Stack Explorer */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h3
              className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--ui-text)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {strings.stack.heading}
            </h3>
            <p className="text-sm text-[var(--ui-muted)] mt-1">{strings.stack.subheading}</p>
          </div>
          <div className="text-xs text-[var(--ui-muted)] tabular-nums shrink-0">
            {filtered.length} {strings.stack.showingLabel}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 ui-card rounded-lg overflow-x-auto max-w-full">
            {TECH_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat.id
                    ? 'bg-[var(--ui-active-bg)] text-[var(--ui-active-text)]'
                    : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                }`}
              >
                {lang === 'hi' ? cat.labelHi : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-[var(--ui-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.stack.searchPlaceholder}
              className="ui-input w-full pl-9 pr-3 py-2 text-xs rounded-lg"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center rounded-xl ui-card space-y-3">
            <p className="text-sm text-[var(--ui-muted)]">{strings.stack.emptyText}</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
              className="ui-btn-secondary px-4 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
            >
              {strings.stack.resetFilter}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg ui-card min-w-0"
              >
                <span className="text-sm font-medium text-[var(--ui-text)] truncate">{item.name}</span>
                <span className="text-[11px] font-mono text-[var(--ui-subtle)] capitalize shrink-0">
                  {item.category}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

interface LinksSectionProps {
  strings: UiStrings;
  uiTheme: UiTheme;
}

export const LinksSection: React.FC<LinksSectionProps> = ({ strings, uiTheme }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [failedStats, setFailedStats] = useState<Record<string, boolean>>({});
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(OWNER_PROFILE.email);
    if (!ok) return;
    setCopiedEmail(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const isDark = uiTheme === 'dark';
  const statBg = isDark ? '0A0A0A' : 'FFFFFF';
  const statTitle = isDark ? 'F5F5F5' : '171717';
  const statText = isDark ? 'A3A3A3' : '525252';
  const statAccent = isDark ? 'D4D4D4' : '262626';

  const statCards = [
    {
      id: 'stats',
      alt: 'Anmol GitHub Stats',
      src: `https://github-readme-stats.shion.dev/api?username=${OWNER_PROFILE.githubUsername}&hide_border=true&include_all_commits=true&bg_color=${statBg}&title_color=${statTitle}&text_color=${statText}&icon_color=${statAccent}`,
    },
    {
      id: 'streak',
      alt: 'Anmol GitHub Streak',
      src: `https://streak-stats.demolab.com/?user=${OWNER_PROFILE.githubUsername}&hide_border=true&background=${statBg}&ring=${statAccent}&fire=${statTitle}&currStreakLabel=${statTitle}&sideLabels=${statText}&currStreakNum=${statTitle}&sideNums=${statTitle}&dates=${statText}`,
    },
    {
      id: 'langs',
      alt: 'Anmol Top Languages',
      src: `https://github-readme-stats.shion.dev/api/top-langs/?username=${OWNER_PROFILE.githubUsername}&hide_border=true&layout=compact&bg_color=${statBg}&title_color=${statTitle}&text_color=${statText}`,
    },
  ];

  return (
    <section id="links" className="py-12 border-t border-[var(--ui-border)] space-y-10">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ui-text)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {strings.links.heading}
            </h2>
            <p className="text-sm text-[var(--ui-muted)] mt-1.5">{strings.links.subheading}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="ui-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {copiedEmail ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {strings.links.copiedEmail}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                {strings.links.copyEmail}
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SOCIAL_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target={link.isEmail ? undefined : '_blank'}
              rel={link.isEmail ? undefined : 'noopener noreferrer'}
              className="group ui-card hover:bg-[var(--ui-surface-2)] flex items-center justify-between gap-3 p-4 rounded-xl transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  {link.id === 'email' && <Mail className="w-4 h-4 text-[var(--ui-text)] shrink-0" />}
                  {link.id === 'coffee' && <Coffee className="w-4 h-4 text-[var(--ui-text)] shrink-0" />}
                  <span className="text-sm font-semibold text-[var(--ui-text)] truncate">
                    {link.name}
                  </span>
                </div>
                <div className="text-xs font-mono text-[var(--ui-muted)] truncate">
                  {link.handle}
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[var(--ui-subtle)] group-hover:text-[var(--ui-text)] shrink-0 transition-colors" />
            </a>
          ))}
        </div>

        <p className="text-xs text-[var(--ui-subtle)]">{strings.links.supportNote}</p>
      </div>

      {/* GitHub Stats Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3
            className="text-lg font-semibold text-[var(--ui-text)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {strings.links.statsHeading}
          </h3>
          <a
            href={`https://github.com/${OWNER_PROFILE.githubUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-[var(--ui-muted)] hover:text-[var(--ui-text)]"
          >
            @{OWNER_PROFILE.githubUsername} ↗
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {statCards.map((card) =>
            failedStats[card.id] ? (
              <div
                key={card.id}
                className="ui-card flex flex-col items-center justify-center p-6 rounded-xl text-center gap-2 min-h-[140px]"
              >
                <span className="text-sm font-semibold text-[var(--ui-text)]">{card.alt}</span>
                <span className="text-xs text-[var(--ui-muted)]">{strings.links.statsFallback}</span>
              </div>
            ) : (
              <div
                key={card.id}
                className="rounded-xl overflow-hidden bg-[var(--bg-tertiary)] border border-[var(--border)] flex items-center justify-center p-2 min-h-[140px]"
              >
                <img
                  src={card.src}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() =>
                    setFailedStats((prev) => ({ ...prev, [card.id]: true }))
                  }
                  className="max-w-full h-auto rounded-lg grayscale"
                />
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
};
