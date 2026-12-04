import React, { useState } from 'react';
import {
  Play,
  Pause,
  Square,
  Download,
  Sliders,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { DialogueLine, CharacterVoice } from '../types';

interface MasterPlayerBarProps {
  lines: DialogueLine[];
  characters: CharacterVoice[];
  isMasterPlaying: boolean;
  currentPlayingLineId: string | null;
  onPlayMaster: () => void;
  onPauseMaster: () => void;
  onStopMaster: () => void;
  onDownloadMasterWav: () => void;
  speakerGapSeconds: number;
  onUpdateSpeakerGap: (gap: number) => void;
  masterSpeed: number;
  onUpdateMasterSpeed: (speed: number) => void;
  isStitchingAudio: boolean;
}

export const MasterPlayerBar: React.FC<MasterPlayerBarProps> = ({
  lines,
  characters,
  isMasterPlaying,
  currentPlayingLineId,
  onPlayMaster,
  onPauseMaster,
  onStopMaster,
  onDownloadMasterWav,
  speakerGapSeconds,
  onUpdateSpeakerGap,
  masterSpeed,
  onUpdateMasterSpeed,
  isStitchingAudio,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const voicedLines = lines.filter((l) => Boolean(l.audioBase64));
  const totalDuration =
    voicedLines.reduce((acc, curr) => acc + (curr.durationSeconds || 2), 0) +
    Math.max(0, voicedLines.length - 1) * speakerGapSeconds;

  const currentLineIndex = lines.findIndex((l) => l.id === currentPlayingLineId);
  const currentLine = lines[currentLineIndex];
  const currentSpeaker = characters.find((c) => c.id === currentLine?.speakerId);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 border-t border-zinc-800 backdrop-blur-xl shadow-2xl">
      {/* Collapsible Audio Engine & DSP Controls Drawer */}
      {isExpanded && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3.5 sm:py-4 border-b border-zinc-800/80 bg-zinc-900/70 animate-in slide-in-from-bottom-2 duration-150">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 text-xs">
            {/* Speaker Pause / Gap */}
            <div>
              <div className="flex items-center justify-between font-semibold text-zinc-300 mb-1.5">
                <span>Inter-Speaker Pause</span>
                <span className="text-indigo-400 font-mono">{speakerGapSeconds.toFixed(2)}s</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.5"
                step="0.05"
                value={speakerGapSeconds}
                onChange={(e) => onUpdateSpeakerGap(Number(e.target.value))}
                className="w-full accent-indigo-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Natural breathing space inserted between different speakers.
              </p>
            </div>

            {/* Master Playback Speed */}
            <div>
              <div className="flex items-center justify-between font-semibold text-zinc-300 mb-1.5">
                <span>Master Playback Speed</span>
                <span className="text-purple-400 font-mono">{masterSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.5"
                step="0.05"
                value={masterSpeed}
                onChange={(e) => onUpdateMasterSpeed(Number(e.target.value))}
                className="w-full accent-purple-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Real-time pitch-preserved speed multiplier for the master player.
              </p>
            </div>

            {/* Format Info */}
            <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800 flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                  Master Audio Spec
                </span>
                <p className="text-xs text-white font-medium mt-0.5">
                  24,000 Hz • 16-Bit Mono • Uncompressed WAV
                </p>
              </div>
              <span className="text-[10px] text-emerald-400 font-medium mt-1">
                Broadcast & Podcast Standard Ready
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Playback Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* Playback Controls */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            onClick={isMasterPlaying ? onPauseMaster : onPlayMaster}
            disabled={voicedLines.length === 0}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-40 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition transform active:scale-95 flex-shrink-0"
            title={isMasterPlaying ? 'Pause Master Scene' : 'Play Complete Scene in Sequence'}
          >
            {isMasterPlaying ? <Pause className="w-4 h-4 sm:w-5 sm:h-5" /> : <Play className="w-4 h-4 sm:w-5 sm:h-5 ml-0.5" />}
          </button>

          {isMasterPlaying && (
            <button
              onClick={onStopMaster}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition flex-shrink-0"
              title="Stop Playback"
            >
              <Square className="w-4 h-4" />
            </button>
          )}

          {/* Current track indicator */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                <span className="hidden sm:inline">Master Scene Timeline</span>
                <span className="sm:hidden">Master Player</span>
                {isMasterPlaying && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping flex-shrink-0" />
                )}
              </span>
              <span className="text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono flex-shrink-0">
                {voicedLines.length}/{lines.length}
              </span>
            </div>

            <div className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 truncate">
              {isMasterPlaying && currentLine ? (
                <span className="text-indigo-300 font-medium">
                  #{currentLineIndex + 1} {currentSpeaker?.name}: "{currentLine.text}"
                </span>
              ) : voicedLines.length > 0 ? (
                <span>Ready (~{Math.round(totalDuration)}s audio)</span>
              ) : (
                <span>Generate lines to play</span>
              )}
            </div>
          </div>
        </div>

        {/* Right side: Gap toggle & Download Master WAV */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-lg transition"
            title="Adjust Pause Gap & Playback Speed"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden md:inline">Pause & Timing ({speakerGapSeconds}s)</span>
            <span className="md:hidden font-mono text-[11px]">{speakerGapSeconds}s</span>
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          {/* Export Master WAV Button */}
          <button
            onClick={onDownloadMasterWav}
            disabled={voicedLines.length === 0 || isStitchingAudio}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl shadow-lg shadow-emerald-600/20 transition transform active:scale-95"
          >
            {isStitchingAudio ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="hidden sm:inline">Stitching WAV...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 flex-shrink-0" />
                <span className="hidden md:inline">Download Master Audio (WAV)</span>
                <span className="md:hidden">WAV</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
