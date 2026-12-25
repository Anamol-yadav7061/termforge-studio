import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  Check,
  Copy,
  Download,
  Eye,
  FileCode2,
  FolderArchive,
  Code2,
  Terminal,
} from 'lucide-react';
import { RepoFile, TerminalConfig } from '../types/config';

interface RepoExplorerProps {
  config: TerminalConfig;
  files: RepoFile[];
}

export const RepoExplorer: React.FC<RepoExplorerProps> = ({ config, files }) => {
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || 'README.md');
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [copiedGit, setCopiedGit] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) || files[0],
    [files, selectedPath]
  );

  const svgDataUri = (svgContent: string) =>
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;

  const bannerSvg = files.find((f) => f.path === 'assets/banner.svg')?.content || '';
  const demoSvg = files.find((f) => f.path === 'assets/demo.svg')?.content || '';
  const preview3DSvg = files.find((f) => f.path === 'assets/preview-3d.svg')?.content || '';

  const gitPushCommands = `git init
git add .
git commit -m "Initial TermForge universal terminal setup"
git branch -M main
git remote add origin https://github.com/${config.githubUser || 'user'}/${config.repoName || 'universal-terminal'}.git
git push -u origin main`;

  const handleCopyFile = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopiedPath(activeFile.path);
    window.setTimeout(() => setCopiedPath(null), 1800);
  };

  const handleCopyGit = async () => {
    await navigator.clipboard.writeText(gitPushCommands);
    setCopiedGit(true);
    window.setTimeout(() => setCopiedGit(false), 1800);
  };

  const handleDownloadSingle = (file: RepoFile) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.path.split('/').pop() || 'file.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      const zip = new JSZip();
      const rootFolder = zip.folder(config.repoName || 'universal-terminal');
      files.forEach((file) => {
        if (rootFolder) {
          rootFolder.file(file.path, file.content);
        }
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
      setDownloadingZip(false);
    }
  };

  const canPreview = activeFile?.path === 'README.md' || activeFile?.language === 'svg';

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100" style={{ fontFamily: 'var(--font-display)' }}>
            GitHub Repository Package
          </h2>
          <p className="text-sm text-slate-400 mt-0.5 tabular-nums">
            {files.length} ready-to-push files including animated README SVGs, universal 1–5 OS installer, C++ renderer, and Windows PowerShell setup.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloadingZip}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#04140e] bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderArchive className="w-4 h-4" />
          {downloadingZip ? 'Packing ZIP...' : 'Download Repository (.zip)'}
        </button>
      </div>

      {/* Main Split Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#222735] rounded-xl overflow-hidden bg-[#101217]">
        {/* File Tree */}
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#222735] bg-[#0c0e13]">
          <div className="px-3.5 py-2.5 border-b border-[#222735] text-xs font-medium text-slate-400 truncate font-mono">
            {config.githubUser || 'user'}/{config.repoName || 'universal-terminal'}
          </div>
          <div className="p-2 flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible max-h-[540px] lg:overflow-y-auto">
            {files.map((file) => {
              const active = file.path === activeFile?.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => {
                    setSelectedPath(file.path);
                    setViewMode(file.path === 'README.md' || file.language === 'svg' ? 'preview' : 'code');
                  }}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1a202e] text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* File Viewer */}
        <div className="lg:col-span-9 flex flex-col min-w-0">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#222735] bg-[#0f1218]">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-slate-100 truncate">
                {activeFile?.path}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {activeFile?.description}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canPreview && (
                <div className="flex items-center p-0.5 bg-[#08090c] border border-[#222735] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                      viewMode === 'preview' ? 'bg-[#1d2433] text-slate-100' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('code')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                      viewMode === 'code' ? 'bg-[#1d2433] text-slate-100' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    Source
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyFile}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-[#151923] hover:bg-[#1e2433] border border-[#262d3f] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedPath === activeFile?.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>

              {activeFile && (
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(activeFile)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-[#151923] hover:bg-[#1e2433] border border-[#262d3f] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save
                </button>
              )}
            </div>
          </div>

          {/* Content Area */}
          <div className="p-4 overflow-auto max-h-[540px] bg-[#08090c]">
            {viewMode === 'preview' && activeFile?.path === 'README.md' ? (
              <div className="space-y-5 max-w-4xl mx-auto">
                <img
                  src={svgDataUri(bannerSvg)}
                  alt={`${config.username} animated banner`}
                  className="w-full rounded-xl border border-white/[0.06]"
                />
                <div className="text-center text-sm text-slate-300 font-medium">
                  {config.tagline}
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-200">Animated Terminal Walkthrough</h3>
                  <img
                    src={svgDataUri(demoSvg)}
                    alt="Animated terminal installation demo"
                    className="w-full rounded-xl border border-white/[0.06]"
                  />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-200">3D Banner & 1D Animation Preview</h3>
                  <img
                    src={svgDataUri(preview3DSvg)}
                    alt="3D isometric banner and 1D wave"
                    className="w-full rounded-xl border border-white/[0.06]"
                  />
                </div>
                <div className="p-4 rounded-xl bg-[#101217] border border-[#222735] space-y-2">
                  <div className="text-xs font-semibold text-slate-200">One-command install (included in README.md)</div>
                  <pre className="text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
{`git clone https://github.com/${config.githubUser}/${config.repoName}.git
cd ${config.repoName}
bash install.sh   # asks 1) Termux  2) Linux  3) Kali  4) Windows  5) macOS`}
                  </pre>
                </div>
              </div>
            ) : viewMode === 'preview' && activeFile?.language === 'svg' ? (
              <div className="flex flex-col items-center justify-center p-2">
                <img
                  src={svgDataUri(activeFile.content)}
                  alt={activeFile.description}
                  className="w-full max-w-4xl rounded-xl border border-white/[0.08]"
                />
              </div>
            ) : (
              <pre className="text-[12px] font-mono text-slate-200 leading-relaxed whitespace-pre overflow-x-auto">
                {activeFile?.content}
              </pre>
            )}
          </div>
        </div>
      </div>

      {/* Push to GitHub quick instructions */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#101217] border border-[#222735] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Terminal className="w-4 h-4 text-emerald-400" />
            Push unzipped folder to your GitHub repository
          </div>
          <pre className="text-xs font-mono text-slate-300 bg-[#08090c] border border-[#222735] rounded-lg p-3 overflow-x-auto leading-relaxed">
            {gitPushCommands}
          </pre>
        </div>
        <button
          type="button"
          onClick={handleCopyGit}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-100 bg-[#181d29] hover:bg-[#22293a] border border-[#2d3549] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
        >
          {copiedGit ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Commands copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy git commands
            </>
          )}
        </button>
      </div>
    </section>
  );
};
