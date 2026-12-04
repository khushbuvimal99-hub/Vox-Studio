import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Download,
  FolderOpen,
  Volume2,
  Users,
  Film,
  CheckCircle2,
  AlertCircle,
  Archive,
  ChevronDown
} from 'lucide-react';
import { SAMPLE_SCRIPTS } from '../data/sampleScripts';

interface HeaderProps {
  hasApiKey: boolean;
  totalLines: number;
  generatedCount: number;
  totalSpeakers: number;
  estimatedDuration: number;
  onOpenScriptAnalyzer: () => void;
  onOpenVoiceGenerator: () => void;
  onOpenVoiceLibrary: () => void;
  onLoadSample: (sampleId: string) => void;
  onGenerateAll: () => void;
  isGeneratingAll: boolean;
  onDownloadMaster: () => void;
  hasAudioToDownload: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  hasApiKey,
  totalLines,
  generatedCount,
  totalSpeakers,
  estimatedDuration,
  onOpenScriptAnalyzer,
  onLoadSample,
  onGenerateAll,
  isGeneratingAll,
  onDownloadMaster,
  hasAudioToDownload,
}) => {
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSamplesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDownloadProjectZip = async () => {
    setIsDownloadingZip(true);
    try {
      const res = await fetch('/api/download-project');
      if (!res.ok) throw new Error('ZIP export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'voxscript-studio-project.zip';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 150);
    } catch (err) {
      console.error('Failed to download project ZIP:', err);
    } finally {
      setIsDownloadingZip(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/92 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3">
          {/* Top Row on Mobile/Tablet: Brand + Compact Stats */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <img
                src="/assets/aistudio/Vox_icon_2c8e86b3.png"
                alt="Vox"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover shadow-lg shadow-purple-500/20 ring-1 ring-white/15 flex-shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                  <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
                    Studio Pro
                  </span>
                  {hasApiKey ? (
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3 flex-shrink-0" />
                      <span className="hidden xs:inline">Gemini 3.8 TTS</span>
                      <span className="xs:hidden">TTS Active</span>
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full"
                      title="Configure GEMINI_API_KEY in Secrets or .env"
                    >
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      <span>Set API Key</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                  Multi-Speaker Script Voice Studio with Emotion & Tone Controls
                </p>
              </div>
            </div>

            {/* Compact Stats Badge on Tablet (sm to xl) */}
            <div className="hidden sm:flex xl:hidden items-center gap-2.5 bg-zinc-900/80 px-2.5 py-1.5 rounded-lg border border-zinc-800 text-[11px] text-zinc-400 flex-shrink-0">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3 text-indigo-400" /> {totalSpeakers}
              </span>
              <span className="text-zinc-700">|</span>
              <span className="flex items-center gap-1">
                <Film className="w-3 h-3 text-purple-400" /> {totalLines}
              </span>
              <span className="text-zinc-700">|</span>
              <span className={generatedCount === totalLines && totalLines > 0 ? 'text-emerald-400 font-medium' : ''}>
                {generatedCount}/{totalLines} ({Math.round(estimatedDuration)}s)
              </span>
            </div>
          </div>

          {/* Desktop Stats Bar */}
          <div className="hidden xl:flex items-center gap-4 bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-zinc-800 text-xs text-zinc-400 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>{totalSpeakers} {totalSpeakers === 1 ? 'Speaker' : 'Speakers'}</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div className="flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-purple-400" />
              <span>{totalLines} {totalLines === 1 ? 'Line' : 'Lines'}</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-rose-400" />
              <span className={generatedCount === totalLines && totalLines > 0 ? 'text-emerald-400 font-medium' : ''}>
                {generatedCount}/{totalLines} Voiced (~{Math.round(estimatedDuration)}s)
              </span>
            </div>
          </div>

          {/* Action Buttons: Clean 2-col grid on mobile, flexible row on tablet/desktop */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Sample Scripts Selector (Touch-friendly click menu) */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setSamplesOpen((prev) => !prev)}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-lg border border-zinc-700 transition"
                title="Load a pre-written multi-speaker sample script"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span>Samples</span>
                <ChevronDown className={`w-3 h-3 text-zinc-400 transition-transform ${samplesOpen ? 'rotate-180' : ''}`} />
              </button>

              {samplesOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-72 max-w-[calc(100vw-1.5rem)] p-1.5 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-50">
                  <div className="text-[10px] font-semibold text-zinc-400 px-2.5 py-1 uppercase tracking-wider">
                    Select a Dialogue Scene
                  </div>
                  {SAMPLE_SCRIPTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onLoadSample(s.id);
                        setSamplesOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-2 hover:bg-zinc-800 rounded-lg text-xs text-zinc-200 transition group/item"
                    >
                      <div className="font-medium text-white group-hover/item:text-indigo-300 transition">
                        {s.title}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        {s.category}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* AI Script & Emotion Director */}
            <button
              type="button"
              onClick={onOpenScriptAnalyzer}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 rounded-lg transition"
              title="Parse script, detect emotions, and auto-cast characters with Gemini"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse flex-shrink-0" />
              <span className="truncate">AI Director</span>
            </button>

            {/* Generate All Lines Button */}
            <button
              type="button"
              onClick={onGenerateAll}
              disabled={isGeneratingAll || totalLines === 0}
              className="col-span-2 sm:col-span-1 w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white rounded-lg shadow-sm transition"
            >
              {isGeneratingAll ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Synthesizing ({generatedCount}/{totalLines})...</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Generate All Voices</span>
                </>
              )}
            </button>

            {/* Download Master Audio */}
            <button
              type="button"
              onClick={onDownloadMaster}
              disabled={!hasAudioToDownload}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-lg shadow-sm transition"
              title="Export complete scene stitched with custom gap as broadcast WAV"
            >
              <Download className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="hidden md:inline">Export WAV</span>
              <span className="md:hidden">WAV</span>
            </button>

            {/* Download Project ZIP */}
            <button
              type="button"
              onClick={handleDownloadProjectZip}
              disabled={isDownloadingZip}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-lg transition"
              title="Download full project source code as a .zip file"
            >
              <Archive className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
              <span>{isDownloadingZip ? 'Zipping...' : 'Project ZIP'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
