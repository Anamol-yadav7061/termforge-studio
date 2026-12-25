import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { THEMES } from '../data/themes';
import { ThemeCategory, ThemePreset } from '../types/config';

interface ThemeGridProps {
  activeThemeId: string;
  enabledThemeIds: string[];
  username: string;
  promptSymbol: string;
  onSelectTheme: (themeId: string) => void;
  onToggleThemeEnabled: (themeId: string) => void;
  onSetAllEnabled: (enableAll: boolean) => void;
}

const CATEGORIES: { id: ThemeCategory; label: string }[] = [
  { id: 'all', label: 'All (18)' },
  { id: 'amoled', label: 'AMOLED' },
  { id: 'cyber', label: 'Cyber' },
  { id: 'developer', label: 'Developer' },
  { id: 'minimal', label: 'Minimal' },
];

export const ThemeGrid: React.FC<ThemeGridProps> = ({
  activeThemeId,
  enabledThemeIds,
  username,
  promptSymbol,
  onSelectTheme,
  onToggleThemeEnabled,
  onSetAllEnabled,
}) => {
  const [category, setCategory] = useState<ThemeCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return THEMES.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const renderMiniPrompt = (t: ThemePreset) => {
    const user = username || 'user';
    if (t.promptStyle === 'rounded') {
      return (
        <div className="font-mono text-[10.5px] leading-snug truncate">
          <span style={{ color: t.muted }}>╭─</span>
          <span style={{ color: t.primary }}>{user}</span>
          <span style={{ color: t.muted }}> in </span>
          <span style={{ color: t.accent }}>~/dev</span>
          <div style={{ color: t.secondary }}>╰─❯ _</div>
        </div>
      );
    }
    if (t.promptStyle === 'box') {
      return (
        <div className="font-mono text-[10.5px] leading-snug truncate">
          <span style={{ color: t.primary }}>╔═[{user}{promptSymbol}box]</span>
          <div style={{ color: t.secondary }}>╚═▸ _</div>
        </div>
      );
    }
    if (t.promptStyle === 'slash') {
      return (
        <div className="font-mono text-[10.5px] leading-snug truncate">
          <span style={{ color: t.primary }}>{user}</span>
          <span style={{ color: t.muted }}> // </span>
          <span style={{ color: t.secondary }}>~</span>{' '}
          <span style={{ color: t.accent }}>» _</span>
        </div>
      );
    }
    if (t.promptStyle === 'minimal') {
      return (
        <div className="font-mono text-[10.5px] leading-snug truncate">
          <span style={{ color: t.primary }}>{user}</span>{' '}
          <span style={{ color: t.secondary }}>~</span>{' '}
          <span style={{ color: t.accent }}>❯ _</span>
        </div>
      );
    }
    return (
      <div className="font-mono text-[10.5px] leading-snug truncate">
        <span style={{ color: t.primary }}>┌──(</span>
        <span style={{ color: t.secondary }}>{user}{promptSymbol}os</span>
        <span style={{ color: t.primary }}>)</span>
        <div style={{ color: t.accent }}>└─$ _</div>
      </div>
    );
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100" style={{ fontFamily: 'var(--font-display)' }}>
            Terminal Theme Library
          </h2>
          <p className="text-sm text-slate-400 mt-0.5 tabular-nums">
            {enabledThemeIds.length} of {THEMES.length} styles included in your GitHub repository. Click any card to preview live.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSetAllEnabled(true)}
            className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#141720] hover:bg-[#1c212e] border border-[#262c3d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Include all 18
          </button>
          <button
            type="button"
            onClick={() => onSetAllEnabled(false)}
            className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 bg-[#101217] hover:bg-[#191d28] border border-[#222735] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Core 3 only
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#101217] border border-[#222735] rounded-lg overflow-x-auto max-w-full">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat.id
                  ? 'bg-[#1e2432] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter themes or shortcuts..."
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 bg-[#101217] border border-[#222735] rounded-lg focus:outline-none focus:border-emerald-500/60"
          />
        </div>
      </div>

      {/* Theme Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((t) => {
          const isActive = t.id === activeThemeId;
          const isIncluded = enabledThemeIds.includes(t.id);
          return (
            <div
              key={t.id}
              onClick={() => onSelectTheme(t.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTheme(t.id);
                }
              }}
              className={`group flex flex-col justify-between p-4 rounded-xl border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#141923] border-emerald-500/60'
                  : 'bg-[#101217] border-[#222735] hover:border-[#323a4f]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-100 truncate">
                    {t.name}
                  </div>
                  <div className="text-[11.5px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <span className="font-mono text-slate-300">{t.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.promptStyle}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleThemeEnabled(t.id);
                  }}
                  title={isIncluded ? 'Remove from exported repo' : 'Include in exported repo'}
                  aria-label={isIncluded ? `Exclude ${t.name}` : `Include ${t.name}`}
                  className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isIncluded
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-transparent border-[#2d3548] text-transparent hover:border-slate-500'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mini Terminal Swatch */}
              <div
                className="rounded-lg p-2.5 border border-white/[0.06] mb-3"
                style={{ backgroundColor: t.bg }}
              >
                {renderMiniPrompt(t)}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[t.primary, t.secondary, t.accent, t.cursor].map((hex, i) => (
                    <span
                      key={`${t.id}-${i}`}
                      className="w-3 h-3 rounded-full border border-white/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <span className={`text-[11px] font-medium ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                  {isActive ? 'Active preview' : 'Preview'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
