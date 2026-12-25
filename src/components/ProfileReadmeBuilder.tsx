import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Eye, Code2 } from 'lucide-react';
import { DEFAULT_PROFILE_README, SOCIAL_LINKS, TECH_STACK } from '../data/profile';
import { ProfileReadmeConfig } from '../types/config';

export const ProfileReadmeBuilder: React.FC = () => {
  const [state, setState] = useState<ProfileReadmeConfig>(DEFAULT_PROFILE_README);
  const [mode, setMode] = useState<'preview' | 'source'>('preview');
  const [copied, setCopied] = useState(false);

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
    const selectedSocials = SOCIAL_LINKS.filter((s) =>
      state.selectedSocialIds.includes(s.id) && s.id !== 'coffee'
    );
    const socialBadges = selectedSocials
      .map((s) => {
        const color = s.accent.replace('#', '');
        const label = encodeURIComponent(s.name);
        return `[![${s.name}](https://img.shields.io/badge/${label}-${color}?style=for-the-badge)](${s.url})`;
      })
      .join(' ');

    const techBadges = state.selectedTech
      .map((name) => {
        const item = TECH_STACK.find((t) => t.name === name);
        const color = item?.badgeColor || '111827';
        const logo = item?.logo ? `&logo=${item.logo}&logoColor=white` : '';
        return `![${name}](https://img.shields.io/badge/${encodeURIComponent(name)}-${color}?style=for-the-badge${logo})`;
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
${state.showVisitorCount ? `![Profile Views](https://komarev.com/ghpvc/?username=${state.githubUsername}&color=10b981)\n` : ''}
${state.showCoffee ? `## Support\n\n[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/${state.coffeeHandle})\n` : ''}
`;
  }, [state]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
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
            className="text-xl font-semibold text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            GitHub Profile README &amp; Badge Builder
          </h3>
          <p className="text-sm text-slate-400 mt-0.5">
            Pre-loaded with Anmol&apos;s profile details and links. Customize any field to generate a clean <span className="font-mono text-slate-300">README.md</span> for your GitHub profile.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-[#12161f] hover:bg-[#1a202e] border border-[#242c3e] rounded-lg transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#04140e] bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download README.md
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-[#0e1117] border border-[#1f2533] space-y-4 max-h-[600px] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-slate-400">Display Name</label>
              <input
                type="text"
                value={state.displayName}
                onChange={(e) => setState((p) => ({ ...p, displayName: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400">GitHub Username</label>
              <input
                type="text"
                value={state.githubUsername}
                onChange={(e) => setState((p) => ({ ...p, githubUsername: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">Tagline</label>
            <input
              type="text"
              value={state.tagline}
              onChange={(e) => setState((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">Working On</label>
            <input
              type="text"
              value={state.workingOn}
              onChange={(e) => setState((p) => ({ ...p, workingOn: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400">Currently Learning</label>
            <input
              type="text"
              value={state.learning}
              onChange={(e) => setState((p) => ({ ...p, learning: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs text-slate-100 bg-[#050608] border border-[#232a3a] rounded-lg focus:outline-none focus:border-emerald-500/70"
            />
          </div>

          <div className="pt-2 border-t border-[#1f2533] space-y-2">
            <div className="text-xs font-medium text-slate-300">Include Social Links</div>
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
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#050608] border-[#232a3a] text-slate-400'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#1f2533] space-y-2">
            <div className="text-xs font-medium text-slate-300">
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
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#050608] border-[#232a3a] text-slate-400'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#1f2533] space-y-2">
            {[
              { key: 'showStats' as const, label: 'GitHub Stats Card' },
              { key: 'showStreak' as const, label: 'Streak Counter Card' },
              { key: 'showTopLangs' as const, label: 'Top Languages Card' },
              { key: 'showVisitorCount' as const, label: 'Profile Visitor Badge' },
              { key: 'showCoffee' as const, label: 'Buy Me a Coffee Button' },
            ].map((opt) => (
              <label key={opt.key} className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>{opt.label}</span>
                <input
                  type="checkbox"
                  checked={state[opt.key]}
                  onChange={(e) => setState((p) => ({ ...p, [opt.key]: e.target.checked }))}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Right Live Preview / Markdown Source */}
        <div className="lg:col-span-7 rounded-xl border border-[#1f2533] overflow-hidden bg-[#0e1117]">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1f2533] bg-[#0a0c11]">
            <span className="text-xs font-mono text-slate-300">
              {state.githubUsername}/README.md
            </span>
            <div className="flex items-center p-0.5 bg-[#050608] border border-[#1f2533] rounded-lg">
              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'preview' ? 'bg-[#1d2433] text-slate-100' : 'text-slate-400'
                }`}
              >
                <Eye className="w-3 h-3" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => setMode('source')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  mode === 'source' ? 'bg-[#1d2433] text-slate-100' : 'text-slate-400'
                }`}
              >
                <Code2 className="w-3 h-3" />
                Markdown
              </button>
            </div>
          </div>

          <div className="p-5 max-h-[560px] overflow-auto bg-[#050608]">
            {mode === 'preview' ? (
              <div className="space-y-5 text-sm text-slate-300 leading-relaxed">
                <div className="space-y-1">
                  <h4
                    className="text-2xl font-bold text-slate-50"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Hi, I&apos;m {state.displayName}
                  </h4>
                  <p className="text-slate-400 italic">{state.tagline}</p>
                </div>

                <div className="space-y-1.5 border-t border-[#1f2533] pt-4 text-xs sm:text-sm">
                  <p><strong className="text-slate-100">Working on:</strong> {state.workingOn}</p>
                  <p><strong className="text-slate-100">Collaborate on:</strong> {state.collaborateOn}</p>
                  <p><strong className="text-slate-100">Learning:</strong> {state.learning}</p>
                  <p><strong className="text-slate-100">Ask me about:</strong> {state.askMeAbout}</p>
                  <p><strong className="text-slate-100">Email:</strong> <span className="text-emerald-400">{state.email}</span></p>
                </div>

                <div className="space-y-2 border-t border-[#1f2533] pt-4">
                  <div className="text-xs font-semibold text-slate-200">Social Links</div>
                  <div className="flex flex-wrap gap-2 text-xs font-mono">
                    {SOCIAL_LINKS.filter((s) => state.selectedSocialIds.includes(s.id) && s.id !== 'coffee').map((s) => (
                      <span key={s.id} className="px-2.5 py-1 rounded bg-[#11151f] border border-[#232a3a] text-slate-200">
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#1f2533] pt-4">
                  <div className="text-xs font-semibold text-slate-200">Selected Tech Stack ({state.selectedTech.length})</div>
                  <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                    {state.selectedTech.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded bg-[#0e1117] border border-[#1f2533] text-emerald-300">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {state.showCoffee && (
                  <div className="border-t border-[#1f2533] pt-4 text-xs text-amber-300 font-medium">
                    Includes Buy Me a Coffee button → buymeacoffee.com/{state.coffeeHandle}
                  </div>
                )}
              </div>
            ) : (
              <pre className="text-[12px] font-mono text-slate-200 leading-relaxed whitespace-pre-wrap">
                {markdown}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
