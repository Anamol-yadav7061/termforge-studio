import React, { useState } from 'react';
import { Check, Copy, Download, FileText } from 'lucide-react';
import readmeEnRaw from '../../README.md?raw';
import readmeHiRaw from '../../README.hi.md?raw';
import { UiLanguage } from '../types/config';
import { triggerTextDownload } from '../utils/multiFormatExport';

interface HowItWorksSectionProps {
  lang: UiLanguage;
  onSetLang: (lang: UiLanguage) => void;
}

const STEPS = {
  hi: [
    {
      num: '01',
      title: 'भाषा और मोड चुनें',
      desc: 'पूरे इंटरफ़ेस के लिए हिन्दी या English चुनें, और नॉर्मल, हैकर या डेवलपर मोड से तुरंत पूरी थीम बदलें।',
    },
    {
      num: '02',
      title: 'फ़ोटो अपलोड करें या चित्र बनाएँ',
      desc: 'पिक्चर व ड्रॉइंग स्टूडियो हमेशा खुला रहता है — PNG/JPG अपलोड करें या ब्रश, शेप, टेक्स्ट, सिंबल और फ़िल्टर से कैनवास पर बनाएँ।',
    },
    {
      num: '03',
      title: 'लाइव रंगीन व # ASCII प्रीव्यू देखें',
      desc: 'आपकी तस्वीर तुरंत # हैश, ब्लॉक, बाइनरी या रंगीन 24-बिट TrueColor ANSI में बदलकर लाइव टर्मिनल में दिखती है।',
    },
    {
      num: '04',
      title: 'सीधे .sh या .py डाउनलोड करें',
      desc: 'बिना ZIP खोले सीधे अपनी पसंद का फ़ॉर्मेट (.sh, .py, .cpp, .ps1) डाउनलोड करें — या सभी फ़ाइलों वाला वैकल्पिक .zip लें।',
    },
  ],
  en: [
    {
      num: '01',
      title: 'Pick Language & Mode',
      desc: 'Switch seamlessly between English and Hindi, and toggle Normal, Hacker, or Developer mode to restyle the workspace.',
    },
    {
      num: '02',
      title: 'Upload a Photo or Draw',
      desc: 'The Picture & Drawing Studio stays open — upload any PNG/JPG or draw with brush, shapes, text, symbols, and filters.',
    },
    {
      num: '03',
      title: 'Preview Color & # ASCII Art',
      desc: 'Your artwork renders instantly as # Hash, Block, Binary, or 24-bit TrueColor ANSI inside the interactive terminal preview.',
    },
    {
      num: '04',
      title: 'Download .sh or .py Directly',
      desc: 'Grab a ready-to-run .sh, .py, .cpp, or .ps1 script in one click — or download the optional .zip containing everything.',
    },
  ],
};

const COMMANDS = [
  { id: 'sh', label: 'Bash (.sh)', cmd: 'chmod +x universal-terminal.sh && bash universal-terminal.sh' },
  { id: 'py', label: 'Python (.py)', cmd: 'python3 universal-terminal.py' },
  { id: 'cpp', label: 'C++17 (.cpp)', cmd: 'g++ -O3 -std=c++17 universal-terminal.cpp -o termforge && ./termforge' },
  { id: 'ps1', label: 'PowerShell (.ps1)', cmd: 'powershell -ExecutionPolicy Bypass -File .\\universal-terminal.ps1' },
];

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({
  lang,
  onSetLang,
}) => {
  const isHi = lang === 'hi';
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [readmePreviewLang, setReadmePreviewLang] = useState<UiLanguage>(lang);

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const activeReadmeText = readmePreviewLang === 'en' ? readmeEnRaw : readmeHiRaw;
  const activeReadmeFile = readmePreviewLang === 'en' ? 'README.md' : 'README.hi.md';

  return (
    <section id="guide" className="py-12 border-t border-[#1a202c] space-y-8">
      {/* Header + Synced Language Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <h2
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isHi ? 'यह कैसे काम करता है और README.md गाइड' : 'How It Works & README.md Guide'}
          </h2>
          <p className="text-sm text-slate-400">
            {isHi
              ? 'नीचे एनिमेटेड डेमो और चरण-दर-चरण गाइड देखें, तथा जानें कि GitHub पर English व हिन्दी दोनों README.md कैसे काम करते हैं।'
              : 'Watch the animated walkthrough below and learn how both English and Hindi README.md editions work together on GitHub.'}
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 bg-[#0e1117] border border-[#1f2533] rounded-lg shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onSetLang('en')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              lang === 'en' ? 'bg-[#1e2534] text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onSetLang('hi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              lang === 'hi' ? 'bg-[#1e2534] text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Live Animated Walkthrough SVG */}
      <div className="rounded-xl overflow-hidden border border-[#1f2533] bg-[#050608]">
        <img
          src={`${import.meta.env.BASE_URL}docs/workflow-demo.svg`}
          alt={isHi ? 'TermForge Studio एनिमेटेड डेमो' : 'TermForge Studio Animated Workflow Demo'}
          className="w-full h-auto block"
          loading="lazy"
        />
      </div>

      {/* 4-Step Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
        {STEPS[lang].map((step) => (
          <div key={step.num} className="border-t border-[#1f2533] pt-4 space-y-1.5">
            <div
              className="text-xs font-mono tabular-nums"
              style={{ color: 'var(--site-accent)' }}
            >
              {step.num}. {step.title}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>

      {/* Run Commands + Bilingual GitHub README Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        {/* Left: Copyable Terminal Commands */}
        <div className="lg:col-span-5 space-y-3">
          <h3
            className="text-base font-semibold text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isHi ? 'डाउनलोड की गई फ़ाइलें चलाने के कमांड' : 'Run Downloaded Scripts'}
          </h3>
          <div className="divide-y divide-[#1a202c] border border-[#1f2533] rounded-xl bg-[#0e1117] overflow-hidden">
            {COMMANDS.map((item) => (
              <div key={item.id} className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.cmd)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        {isHi ? 'कॉपी' : 'Copied'}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        {isHi ? 'कॉपी' : 'Copy'}
                      </>
                    )}
                  </button>
                </div>
                <code className="block text-[11.5px] font-mono text-slate-200 overflow-x-auto whitespace-nowrap">
                  {item.cmd}
                </code>
              </div>
            ))}
          </div>
        </div>

        {/* Right: How Bilingual README.md Works on GitHub */}
        <div className="lg:col-span-7 p-5 rounded-xl bg-[#0e1117] border border-[#1f2533] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--site-accent)' }} />
              <h3
                className="text-base font-semibold text-slate-100"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isHi ? 'GitHub पर द्विभाषी README.md कैसे काम करता है' : 'How Bilingual README.md Works on GitHub'}
              </h3>
            </div>

            <div className="inline-flex items-center p-0.5 bg-[#050608] border border-[#1f2533] rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setReadmePreviewLang('en')}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-md cursor-pointer whitespace-nowrap ${
                  readmePreviewLang === 'en' ? 'bg-[#1e2534] text-slate-100' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                README.md (EN)
              </button>
              <button
                type="button"
                onClick={() => setReadmePreviewLang('hi')}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-md cursor-pointer whitespace-nowrap ${
                  readmePreviewLang === 'hi' ? 'bg-[#1e2534] text-slate-100' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                README.hi.md (हिन्दी)
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            {isHi
              ? 'GitHub रिपॉज़िटरी खुलते ही मुख्य पेज पर README.md (English) दिखता है। सबसे ऊपर दिए गए "हिन्दी (Hindi)" लिंक पर क्लिक करते ही यूज़र सीधे README.hi.md (शुद्ध हिन्दी) में पढ़ सकते हैं।'
              : 'GitHub displays README.md (English) by default on your repo homepage. Clicking "हिन्दी (Hindi)" at the top switches readers directly to README.hi.md (pure Hindi) with the same animated demo.'}
          </p>

          <pre className="p-3.5 rounded-lg bg-[#050608] border border-[#1a202c] text-[11px] font-mono text-slate-300 max-h-[168px] overflow-auto whitespace-pre-wrap leading-relaxed">
            {activeReadmeText.slice(0, 950)}
            {activeReadmeText.length > 950 ? '\n…' : ''}
          </pre>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerTextDownload('README.md', readmeEnRaw, 'text/markdown;charset=utf-8')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#04100b] hover:opacity-90 rounded-lg transition-opacity whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'var(--site-accent)' }}
            >
              <Download className="w-3.5 h-3.5" />
              README.md (English)
            </button>
            <button
              type="button"
              onClick={() => triggerTextDownload('README.hi.md', readmeHiRaw, 'text/markdown;charset=utf-8')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-[#141923] hover:bg-[#1e2534] border border-[#2a3347] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" style={{ color: 'var(--site-accent)' }} />
              README.hi.md (हिन्दी)
            </button>
            <button
              type="button"
              onClick={() => handleCopy('readme-raw', activeReadmeText)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#141923] hover:bg-[#1e2534] border border-[#2a3347] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedId === 'readme-raw' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {isHi ? `${activeReadmeFile} कॉपी हो गया` : `Copied ${activeReadmeFile}`}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {isHi ? `${activeReadmeFile} कॉपी करें` : `Copy ${activeReadmeFile}`}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
