import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Eye, Code2 } from 'lucide-react';
import { DEFAULT_PROFILE_README, SOCIAL_LINKS, TECH_STACK } from '../data/profile';
import { ProfileReadmeConfig } from '../types/config';
import { copyToClipboard } from '../utils/clipboard';

function escapeShieldLabel(raw: string): string {
  return encodeURIComponent(raw.replace(/-/g, '--').replace(/_/g, '__'));
}

export const ProfileReadmeBuilder: React.FC = () => {
  const [state, setState] = useState<ProfileReadmeConfig>(DEFAULT_PROFILE_README);
  const [mode, setMode] = useState<'preview' | 'source'>('preview');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const toggleTech = (name: string) => {
    setState((prev) => ({
      ...prev,
      selectedTech: prev.selectedTech.includes(name)
        ? prev.selectedTech.filter((t) => t !== name)
        : [...prev.selectedTech, name],
    }));
  };

  const toggleSocial = (id: string) => {
    setState((prev) => ({
      ...prev,
      selectedSocialIds: prev.selectedSocialIds.includes(id)
        ? prev.selectedSocialIds.filter((s) => s !== id)
        : [...prev.selectedSocialIds, id],
    }));
  };

  const markdown = useMemo(() => {
    const selectedSocials = SOCIAL_LINKS.filter(
      (s) => state.selectedSocialIds.includes(s.id) && s.id !== 'coffee'
    );
    const socialBadges = selectedSocials
      .map((s) => {
        const color = s.accent.replace('#', '');
        const label = escapeShieldLabel(s.name);
        return `[![${s.name}](https://img.shields.io/badge/${label}-${color}?style=for-the-badge)](${s.url})`;
      })
      .join(' ');

    const techBadges = state.selectedTech
      .map((name) => {
        const item = TECH_STACK.find((t) => t.name === name);
        const color = item?.badgeColor || '111827';
        const logo = item?.logo ? `&logo=${item.logo}&logoColor=white` : '';
        return `![${name}](https://img.shields.io/badge/${escapeShieldLabel(name)}-${color}?style=for-the-badge${logo})`;
      })
      .join(' ');

    const statsBlock: string[] = [];
    if (state.showStats) {
      statsBlock.push(
        `![GitHub Stats](https://github-readme-stats.shion.dev/api?username=${state.githubUsername}&theme=dark&hide_border=true&include_all_commits=true)`
      );
    }
    if (state.showStreak) {
      statsBlock.push(
        `![GitHub Streak](https://streak-stats.demolab.com/?user=${state.githubUsername}&theme=dark&hide_border=true)`
      );
    }
    if (state.showTopLangs) {
      statsBlock.push(
        `![Top Languages](https://github-readme-stats.shion.dev/api/top-langs/?username=${state.githubUsername}&theme=dark&hide_border=true&layout=compact)`
      );
    }

    return `# Hi, I'm ${state.displayName}

> ${state.tagline}

## About Me
- **Currently working on:** ${state.workingOn}
- **Looking to collaborate on:** ${state.collaborateOn}
- **Currently learning:** ${state.learning}
- **Ask me about:** ${state.askMeAbout}
- **Fun fact:** ${state.funFact}
- **Reach me:** [${state.email}](mailto:${state.email})

## Connect With Me
${socialBadges}

## Tech Stack
${techBadges}

${statsBlock.length > 0 ? `## GitHub Stats\n\n${statsBlock.join('\n\n')}\n` : ''}
${state.showVisitorCount ? `![Profile Views](https://komarev.com/ghpvc/?username=${state.githubUsername}&color=6b7280)\n` : ''}
${state.showCoffee ? `## Support\n\n[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/${state.coffeeHandle})\n` : ''}
`;
  }, [state]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(markdown);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3
            className="text-xl font-semibold text-[var(--ui-text)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            GitHub Profile README &amp; Badge Builder
          </h3>
          <p className="text-sm text-[var(--ui-muted)] mt-0.5">
            Pre-loaded with Anmol&apos;s profile details and links. Customize any field to generate a clean{' '}
            <span className="font-mono text-[var(--ui-text)]">README.md</span> for your GitHub profile.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="ui-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="ui-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download README.md
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls */}
        <div className="ui-card lg:col-span-5 p-4 rounded-xl space-y-4 max-h-[600px] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--ui-muted)]">Display Name</label>
              <input
                type="text"
                value={state.displayName}
                onChange={(e) => setState((p) => ({ ...p, displayName: e.target.value }))}
                className="ui-input w-full px-2.5 py-1.5 text-xs rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--ui-muted)]">GitHub Username</label>
              <input
                type="text"
                value={state.githubUsername}
                onChange={(e) => setState((p) => ({ ...p, githubUsername: e.target.value }))}
                className="ui-input w-full px-2.5 py-1.5 text-xs font-mono rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[var(--ui-muted)]">Tagline</label>
            <input
              type="text"
              value={state.tagline}
              onChange={(e) => setState((p) => ({ ...p, tagline: e.target.value }))}
              className="ui-input w-full px-2.5 py-1.5 text-xs rounded-lg"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[var(--ui-muted)]">Working On</label>
            <input
              type="text"
              value={state.workingOn}
              onChange={(e) => setState((p) => ({ ...p, workingOn: e.target.value }))}
              className="ui-input w-full px-2.5 py-1.5 text-xs rounded-lg"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[var(--ui-muted)]">Currently Learning</label>
            <input
              type="text"
              value={state.learning}
              onChange={(e) => setState((p) => ({ ...p, learning: e.target.value }))}
              className="ui-input w-full px-2.5 py-1.5 text-xs rounded-lg"
            />
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
            <div className="text-xs font-medium text-[var(--ui-text)]">Include Social Links</div>
            <div className="flex flex-wrap gap-1.5">
              {SOCIAL_LINKS.filter((s) => s.id !== 'coffee').map((s) => {
                const active = state.selectedSocialIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSocial(s.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--ui-active-bg)] border-[var(--ui-text)] text-[var(--ui-active-text)]'
                        : 'bg-transparent border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
            <div className="text-xs font-medium text-[var(--ui-text)]">
              Tech Stack Badges ({state.selectedTech.length})
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {TECH_STACK.slice(0, 32).map((t) => {
                const active = state.selectedTech.includes(t.name);
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => toggleTech(t.name)}
                    className={`px-2 py-1 text-[11px] rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--ui-active-bg)] border-[var(--ui-text)] text-[var(--ui-active-text)] font-medium'
                        : 'bg-transparent border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
            {[
              { key: 'showStats' as const, label: 'GitHub Stats Card' },
              { key: 'showStreak' as const, label: 'Streak Counter Card' },
              { key: 'showTopLangs' as const, label: 'Top Languages Card' },
              { key: 'showVisitorCount' as const, label: 'Profile Visitor Badge' },
              { key: 'showCoffee' as const, label: 'Buy Me a Coffee Button' },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between text-xs text-[var(--ui-text)] cursor-pointer"
              >
                <span>{opt.label}</span>
                <input
                  type="checkbox"
                  checked={state[opt.key]}
                  onChange={(e) => setState((p) => ({ ...p, [opt.key]: e.target.checked }))}
                  className="w-4 h-4 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Right Live Preview / Markdown Source */}
        <div className="ui-card lg:col-span-7 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--ui-border)] bg-[var(--ui-surface)]">
            <span className="text-xs font-mono text-[var(--ui-muted)]">
              {state.githubUsername}/README.md
            </span>
            <div className="ui-surface-muted flex items-center p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'preview'
                    ? 'bg-[var(--ui-surface)] text-[var(--ui-text)]'
                    : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                }`}
              >
                <Eye className="w-3 h-3" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => setMode('source')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'source'
                    ? 'bg-[var(--ui-surface)] text-[var(--ui-text)]'
                    : 'text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                }`}
              >
                <Code2 className="w-3 h-3" />
                Markdown
              </button>
            </div>
          </div>

          <div className="p-5 max-h-[560px] overflow-auto bg-[var(--ui-bg)]">
            {mode === 'preview' ? (
              <div className="space-y-5 text-sm text-[var(--ui-muted)] leading-relaxed">
                <div className="space-y-1">
                  <h4
                    className="text-2xl font-bold text-[var(--ui-text)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Hi, I&apos;m {state.displayName}
                  </h4>
                  <p className="text-[var(--ui-muted)] italic">{state.tagline}</p>
                </div>

                <div className="space-y-1.5 border-t border-[var(--ui-border)] pt-4 text-xs sm:text-sm">
                  <p>
                    <strong className="text-[var(--ui-text)]">Working on:</strong>{' '}
                    {state.workingOn}
                  </p>
                  <p>
                    <strong className="text-[var(--ui-text)]">Collaborate on:</strong>{' '}
                    {state.collaborateOn}
                  </p>
                  <p>
                    <strong className="text-[var(--ui-text)]">Learning:</strong> {state.learning}
                  </p>
                  <p>
                    <strong className="text-[var(--ui-text)]">Ask me about:</strong>{' '}
                    {state.askMeAbout}
                  </p>
                  <p>
                    <strong className="text-[var(--ui-text)]">Email:</strong>{' '}
                    <span className="font-mono text-[var(--ui-text)]">{state.email}</span>
                  </p>
                </div>

                <div className="space-y-2 border-t border-[var(--ui-border)] pt-4">
                  <div className="text-xs font-semibold text-[var(--ui-text)]">Social Links</div>
                  <div className="flex flex-wrap gap-2 text-xs font-mono">
                    {SOCIAL_LINKS.filter(
                      (s) => state.selectedSocialIds.includes(s.id) && s.id !== 'coffee'
                    ).map((s) => (
                      <span
                        key={s.id}
                        className="px-2.5 py-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)]"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[var(--ui-border)] pt-4">
                  <div className="text-xs font-semibold text-[var(--ui-text)]">
                    Selected Tech Stack ({state.selectedTech.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                    {state.selectedTech.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-muted)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {state.showCoffee && (
                  <div className="border-t border-[var(--ui-border)] pt-4 text-xs text-[var(--ui-text)] font-medium">
                    Includes Buy Me a Coffee button → buymeacoffee.com/{state.coffeeHandle}
                  </div>
                )}
              </div>
            ) : (
              <pre className="text-[12px] font-mono text-[var(--ui-text)] leading-relaxed whitespace-pre-wrap">
                {markdown}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
