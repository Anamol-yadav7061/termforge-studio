import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Mail,
  Search,
  Upload,
  Trash2,
} from 'lucide-react';
import { OWNER_PROFILE, SOCIAL_LINKS, TECH_CATEGORIES, TECH_STACK } from '../data/profile';
import { UiStrings } from '../data/i18n';
import { DeviceTarget, SiteMode, TechItem, TerminalConfig, UiLanguage } from '../types/config';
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
  siteMode: SiteMode;
  strings: UiStrings;
  config: TerminalConfig;
  profilePhoto: string | null;
  onSetLang: (lang: UiLanguage) => void;
  onSetSiteMode: (mode: SiteMode) => void;
  onUploadPhoto: (dataUrl: string) => void;
  onRemovePhoto: () => void;
  onSelectTheme: (id: string) => void;
  onSelectDevice: (device: DeviceTarget) => void;
  onJumpToStudio: () => void;
  onJumpToLinks: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang,
  siteMode,
  strings,
  config,
  profilePhoto,
  onSetLang,
  onSetSiteMode,
  onUploadPhoto,
  onRemovePhoto,
  onSelectTheme,
  onSelectDevice,
  onJumpToStudio,
  onJumpToLinks,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError(lang === 'hi' ? 'कृपया PNG या JPG फ़ाइल चुनें।' : 'Please select a PNG or JPG image.');
      return;
    }
    if (file.size > 3.5 * 1024 * 1024) {
      setPhotoError(lang === 'hi' ? 'फ़ाइल का आकार 3.5 MB से कम रखें।' : 'Please keep image size under 3.5 MB.');
      return;
    }
    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const modeOptions: { id: SiteMode; label: string }[] = [
    { id: 'normal', label: strings.modes.normal },
    { id: 'hacker', label: strings.modes.hacker },
    { id: 'dev', label: strings.modes.dev },
  ];

  return (
    <section className="pt-8 sm:pt-12 pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left: Profile Identity + PNG Photo Upload + CTAs */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Eyebrow + Site Mode & Language Switchers */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div
                className="inline-flex items-center p-0.5 bg-[#0e1117] border border-[#1f2533] rounded-lg overflow-x-auto max-w-full"
                role="group"
                aria-label="Site mode switcher"
              >
                {modeOptions.map((m) => {
                  const active = siteMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSetSiteMode(m.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1b2230] text-slate-50'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      style={active ? { color: 'var(--site-accent)' } : undefined}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center p-0.5 bg-[#0e1117] border border-[#1f2533] rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => onSetLang('hi')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'hi' ? 'bg-[#1e2534] text-slate-100' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() => onSetLang('en')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    lang === 'en' ? 'bg-[#1e2534] text-slate-100' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <p
              className="text-xs sm:text-sm font-medium"
              style={{ color: 'var(--site-accent)' }}
            >
              {strings.hero.eyebrow}
            </p>

            {/* Avatar / PNG Upload Row + Name */}
            <div className="flex items-center gap-5">
              <div className="relative group shrink-0">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={OWNER_PROFILE.fullName}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border bg-[#0e1117]"
                    style={{ borderColor: 'var(--site-accent-border)' }}
                  />
                ) : (
                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#242c3d] bg-[#0e1117] flex items-center justify-center text-2xl sm:text-3xl font-bold tracking-tight"
                    style={{ fontFamily: 'var(--font-display)', color: 'var(--site-accent)' }}
                  >
                    AKY
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title={lang === 'hi' ? 'PNG या JPG फ़ोटो अपलोड करें' : 'Upload PNG/JPG profile photo'}
                  aria-label="Upload profile photo"
                  className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg bg-[#141923] hover:bg-[#1f2737] text-slate-200 border border-[#2a3347] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" style={{ color: 'var(--site-accent)' }} />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <h1
                  className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-50 text-balance leading-[1.12]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {strings.hero.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="font-medium cursor-pointer hover:opacity-80 transition-opacity"
                    style={{ color: 'var(--site-accent)' }}
                  >
                    {profilePhoto
                      ? lang === 'hi' ? 'फ़ोटो बदलें (PNG/JPG)' : 'Change photo (PNG/JPG)'
                      : lang === 'hi' ? 'PNG फ़ोटो अपलोड करें' : 'Upload PNG photo'}
                  </button>
                  {profilePhoto && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={onRemovePhoto}
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        {lang === 'hi' ? 'हटाएँ' : 'Remove'}
                      </button>
                    </>
                  )}
                </div>
                {photoError && (
                  <p className="text-xs text-rose-400">{photoError}</p>
                )}
              </div>
            </div>

            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              {strings.hero.lead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onJumpToStudio}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#04100b] hover:opacity-90 rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'var(--site-accent)' }}
            >
              {strings.hero.primaryCta}
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJumpToLinks}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-100 bg-[#0e1117] hover:bg-[#171c27] border border-[#242c3e] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {strings.hero.secondaryCta}
            </button>
          </div>
        </div>

        {/* Right: Matching-height Live Terminal Showcase */}
        <div className="lg:col-span-6 flex flex-col">
          <LiveTerminalPreview
            config={config}
            onSelectTheme={onSelectTheme}
            onSelectDevice={onSelectDevice}
            heroMode
          />
        </div>
      </div>

      {/* Full-width Focus Strip below Hero Split */}
      <div className="mt-8 pt-6 border-t border-[#1a202c] grid grid-cols-2 lg:grid-cols-4 gap-6">
        {strings.hero.stats.map((st) => (
          <div key={st.value} className="space-y-1">
            <div
              className="text-2xl font-bold text-slate-100 tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {st.value}
            </div>
            <div className="text-xs text-slate-400">{st.label}</div>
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
  <section id="about" className="py-12 border-t border-[#1a202c] space-y-6">
    <div className="max-w-2xl">
      <h2
        className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {strings.about.heading}
      </h2>
      <p className="text-sm text-slate-400 mt-1.5">{strings.about.subheading}</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6 pt-2">
      {OWNER_PROFILE.aboutItems.map((item, idx) => (
        <div key={item.id} className="border-t border-[#1f2533] pt-4 space-y-1.5">
          <div
            className="text-xs font-mono tabular-nums"
            style={{ color: 'var(--site-accent)' }}
          >
            0{idx + 1}. {lang === 'hi' ? item.labelHi : item.labelEn}
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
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
    <section id="stack" className="py-12 border-t border-[#1a202c] space-y-10">
      {/* Read-only Skill Proficiency Bars (Python, JS, Java, C++, Security...) */}
      <div className="space-y-5">
        <div>
          <h2
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {strings.stack.skillsHeading}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {strings.stack.skillsSubheading}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5 p-5 sm:p-6 rounded-xl bg-[#0e1117] border border-[#1f2533]">
          {skills.map((skill) => (
            <div key={skill.id} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-slate-100">{skill.name}</span>
                  <span className="text-xs text-slate-500 ml-2">{skill.category}</span>
                </div>
                <span
                  className="text-xs font-mono font-semibold tabular-nums shrink-0"
                  style={{ color: 'var(--site-accent)' }}
                >
                  {skill.level}%
                </span>
              </div>
              <div className="h-2 w-full bg-[#1a202e] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${skill.level}%`, backgroundColor: 'var(--site-accent)' }}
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
              className="text-xl sm:text-2xl font-bold tracking-tight text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {strings.stack.heading}
            </h3>
            <p className="text-sm text-slate-400 mt-1">{strings.stack.subheading}</p>
          </div>
          <div className="text-xs text-slate-400 tabular-nums shrink-0">
            {filtered.length} {strings.stack.showingLabel}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#0e1117] border border-[#1f2533] rounded-lg overflow-x-auto max-w-full">
            {TECH_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#1c2331] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'hi' ? cat.labelHi : cat.labelEn}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.stack.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 bg-[#0e1117] border border-[#1f2533] rounded-lg focus:outline-none focus:border-emerald-500/60"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-[#0e1117] border border-[#1f2533] space-y-3">
            <p className="text-sm text-slate-400">{strings.stack.emptyText}</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setCategory('all'); }}
              className="px-4 py-1.5 text-xs font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg cursor-pointer"
            >
              {strings.stack.resetFilter}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#0e1117] border border-[#1f2533]"
              >
                <span className="text-sm font-medium text-slate-100 truncate">{item.name}</span>
                <span className="text-[11px] font-mono text-slate-500 capitalize shrink-0">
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
}

export const LinksSection: React.FC<LinksSectionProps> = ({ strings }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [failedStats, setFailedStats] = useState<Record<string, boolean>>({});

  const handleCopyEmail = async () => {
    await navigator.clipboard.writeText(OWNER_PROFILE.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const statCards = [
    {
      id: 'stats',
      alt: 'Anmol GitHub Stats',
      src: `https://github-readme-stats.shion.dev/api?username=${OWNER_PROFILE.githubUsername}&theme=dark&hide_border=true&include_all_commits=true&bg_color=0e1117`,
    },
    {
      id: 'streak',
      alt: 'Anmol GitHub Streak',
      src: `https://streak-stats.demolab.com/?user=${OWNER_PROFILE.githubUsername}&theme=dark&hide_border=true&background=0e1117`,
    },
    {
      id: 'langs',
      alt: 'Anmol Top Languages',
      src: `https://github-readme-stats.shion.dev/api/top-langs/?username=${OWNER_PROFILE.githubUsername}&theme=dark&hide_border=true&layout=compact&bg_color=0e1117`,
    },
  ];

  return (
    <section id="links" className="py-12 border-t border-[#1a202c] space-y-10">
      {/* Social, Contact & Support Links */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {strings.links.heading}
            </h2>
            <p className="text-sm text-slate-400 mt-1.5">{strings.links.subheading}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-100 bg-[#0e1117] hover:bg-[#171c27] border border-[#242c3e] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {copiedEmail ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                {strings.links.copiedEmail}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-emerald-400" />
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
              className="group flex items-center justify-between gap-3 p-4 rounded-xl bg-[#0e1117] hover:bg-[#141923] border border-[#1f2533] hover:border-[#2e384e] transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  {link.id === 'email' && <Mail className="w-4 h-4 text-emerald-400 shrink-0" />}
                  {link.id === 'coffee' && <Coffee className="w-4 h-4 text-amber-300 shrink-0" />}
                  <span className="text-sm font-semibold text-slate-100 truncate">
                    {link.name}
                  </span>
                </div>
                <div className="text-xs font-mono text-slate-400 truncate">
                  {link.handle}
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 shrink-0 transition-colors" />
            </a>
          ))}
        </div>

        <p className="text-xs text-slate-500">{strings.links.supportNote}</p>
      </div>

      {/* GitHub Stats Cards with Graceful Fallback */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3
            className="text-lg font-semibold text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {strings.links.statsHeading}
          </h3>
          <a
            href={`https://github.com/${OWNER_PROFILE.githubUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-emerald-400 hover:text-emerald-300"
          >
            @{OWNER_PROFILE.githubUsername} ↗
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {statCards.map((card) =>
            failedStats[card.id] ? (
              <div
                key={card.id}
                className="flex flex-col items-center justify-center p-6 rounded-xl bg-[#0e1117] border border-[#1f2533] text-center gap-2 min-h-[140px]"
              >
                <span className="text-sm font-semibold text-slate-200">{card.alt}</span>
                <span className="text-xs text-slate-500">{strings.links.statsFallback}</span>
              </div>
            ) : (
              <div
                key={card.id}
                className="rounded-xl overflow-hidden bg-[#0e1117] border border-[#1f2533] flex items-center justify-center p-2 min-h-[140px]"
              >
                <img
                  src={card.src}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() =>
                    setFailedStats((prev) => ({ ...prev, [card.id]: true }))
                  }
                  className="max-w-full h-auto rounded-lg"
                />
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
};
