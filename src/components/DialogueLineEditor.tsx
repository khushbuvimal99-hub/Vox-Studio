import React, { useRef, useState } from 'react';
import { DialogueLine, CharacterVoice, EmotionType } from '../types';
import {
  EMOTIONS_CONFIG,
  VOCAL_BURSTS
} from '../data/voiceLibrary';
import {
  Play,
  Pause,
  Volume2,
  Download,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sliders,
  Heart,
  Flame,
  ArrowUp,
  ArrowDown,
  Copy,
  AlertCircle
} from 'lucide-react';
import { triggerDownload } from '../utils/audioUtils';

interface DialogueLineEditorProps {
  line: DialogueLine;
  index: number;
  totalLines: number;
  characters: CharacterVoice[];
  isPlaying: boolean;
  onPlay: (lineId: string) => void;
  onPause: () => void;
  onUpdateLine: (updated: DialogueLine) => void;
  onDeleteLine: (lineId: string) => void;
  onDuplicateLine: (lineId: string) => void;
  onMoveLine: (lineId: string, direction: 'up' | 'down') => void;
  onGenerateLineAudio: (lineId: string) => void;
}

export const DialogueLineEditor: React.FC<DialogueLineEditorProps> = ({
  line,
  index,
  totalLines,
  characters,
  isPlaying,
  onPlay,
  onPause,
  onUpdateLine,
  onDeleteLine,
  onDuplicateLine,
  onMoveLine,
  onGenerateLineAudio,
}) => {
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const currentSpeaker = characters.find((c) => c.id === line.speakerId) || characters[0];
  const emotionConfig = EMOTIONS_CONFIG[line.emotion] || EMOTIONS_CONFIG.neutral;

  // Insert vocal burst tag at current cursor position
  const insertTag = (tag: string) => {
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = line.text;
    const newText = text.substring(0, start) + ` ${tag} ` + text.substring(end);
    onUpdateLine({ ...line, text: newText });

    setTimeout(() => {
      textarea.focus();
      const newPos = start + tag.length + 2;
      textarea.setSelectionRange(newPos, newPos);
    }, 50);
  };

  const handleDownloadLineWav = () => {
    if (!line.audioBase64) return;
    const blob = new Blob(
      [new Uint8Array(window.atob(line.audioBase64).split('').map((c) => c.charCodeAt(0)))],
      { type: 'audio/wav' }
    );
    const cleanSpeaker = (currentSpeaker?.name || 'speaker').toLowerCase().replace(/\s+/g, '_');
    triggerDownload(blob, `line_${index + 1}_${cleanSpeaker}.wav`);
  };

  return (
    <div
      className={`relative group bg-zinc-900/70 border rounded-2xl p-3.5 sm:p-4 transition-all duration-150 backdrop-blur-sm ${
        isPlaying
          ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-zinc-900/90 shadow-xl'
          : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      {/* Top line header: Responsive stack on very small screens, row on tablet/desktop */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center flex-wrap gap-2 min-w-0">
          <span className="text-xs font-mono font-bold text-zinc-500">
            #{index + 1}
          </span>

          {/* Speaker Selector Pill */}
          <div className="relative min-w-0 max-w-full">
            <select
              value={line.speakerId}
              onChange={(e) => onUpdateLine({ ...line, speakerId: e.target.value })}
              className="appearance-none max-w-[220px] sm:max-w-[260px] truncate pl-7 pr-7 py-1.5 sm:py-1 text-xs font-bold text-white rounded-lg border border-zinc-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-sm"
              style={{ backgroundColor: currentSpeaker?.color ? `${currentSpeaker.color}22` : '#27272a' }}
            >
              {characters.map((c) => (
                <option key={c.id} value={c.id} className="bg-zinc-900 text-white font-normal">
                  {c.name} ({c.baseVoice})
                </option>
              ))}
            </select>
            <div
              className="w-2.5 h-2.5 rounded-full absolute left-2.5 top-2.5 sm:top-2 shadow-sm"
              style={{ backgroundColor: currentSpeaker?.color || '#6366f1' }}
            />
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-2.5 sm:top-2 pointer-events-none" />
          </div>

          {/* Emotion Badge Pill */}
          <button
            onClick={() => setIsControlsOpen(!isControlsOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-medium border transition ${emotionConfig.bg} ${emotionConfig.text} ${emotionConfig.border}`}
            title="Click to adjust emotion, pitch, romance, and anger controls"
          >
            <span>{emotionConfig.icon}</span>
            <span className="capitalize">{line.emotion}</span>
            <span className="text-[10px] opacity-80">({line.emotionIntensity}%)</span>
            {line.pitchShift !== 0 && (
              <span className="text-[10px] font-mono text-zinc-300">
                P:{line.pitchShift > 0 ? `+${line.pitchShift}` : line.pitchShift}
              </span>
            )}
            <Sliders className="w-3 h-3 ml-0.5 opacity-60" />
          </button>
        </div>

        {/* Action icons: Move Up, Move Down, Duplicate, Delete */}
        <div className="flex items-center justify-end gap-1 flex-shrink-0">
          <button
            onClick={() => onMoveLine(line.id, 'up')}
            disabled={index === 0}
            className="p-1.5 sm:p-1 text-zinc-500 hover:text-zinc-300 disabled:opacity-20 transition rounded"
            title="Move Line Up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onMoveLine(line.id, 'down')}
            disabled={index === totalLines - 1}
            className="p-1.5 sm:p-1 text-zinc-500 hover:text-zinc-300 disabled:opacity-20 transition rounded"
            title="Move Line Down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDuplicateLine(line.id)}
            className="p-1.5 sm:p-1 text-zinc-500 hover:text-indigo-400 transition rounded"
            title="Duplicate Line"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDeleteLine(line.id)}
            className="p-1.5 sm:p-1 text-zinc-500 hover:text-red-400 transition rounded"
            title="Delete Line"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dialogue Textarea */}
      <div className="mb-2.5">
        <textarea
          ref={textareaRef}
          rows={2}
          value={line.text}
          onChange={(e) => onUpdateLine({ ...line, text: e.target.value })}
          placeholder="Enter character dialogue..."
          className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl p-3 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans leading-relaxed resize-y"
        />
      </div>

      {/* Vocal Bursts Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap no-scrollbar">
          <span className="text-[10px] text-zinc-500 font-medium mr-0.5 flex-shrink-0">Bursts:</span>
          {VOCAL_BURSTS.map((burst) => (
            <button
              key={burst.tag}
              onClick={() => insertTag(burst.tag)}
              className="flex items-center gap-1 px-2 py-1 sm:py-0.5 rounded-md bg-zinc-800/80 hover:bg-zinc-700 hover:text-white text-zinc-400 text-[11px] font-mono border border-zinc-700/60 transition flex-shrink-0"
              title={`${burst.description} - Click to insert into speech`}
            >
              <span>{burst.icon}</span>
              <span>{burst.tag}</span>
            </button>
          ))}
        </div>

        {/* Toggle Detailed Voice Handles */}
        <button
          onClick={() => setIsControlsOpen(!isControlsOpen)}
          className="self-start sm:self-auto flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 hover:text-indigo-300 transition py-1 sm:py-0 flex-shrink-0"
        >
          <Sliders className="w-3 h-3 text-indigo-400" />
          <span>{isControlsOpen ? 'Hide Voice Handles' : 'Tune Pitch, Romance & Anger'}</span>
          {isControlsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Expanded Emotion, Pitch, Romance, Anger, Pace Handles Drawer */}
      {isControlsOpen && (
        <div className="p-3.5 sm:p-4 bg-zinc-950/80 rounded-xl border border-zinc-800 mb-3 space-y-3.5 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-zinc-800 pb-2">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              Line Voice Modulation Controls
            </span>
            <span className="text-[11px] text-zinc-500">
              Modifies pitch, emotion & delivery style
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Primary Emotion Selector */}
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Primary Emotion
              </label>
              <select
                value={line.emotion}
                onChange={(e) => onUpdateLine({ ...line, emotion: e.target.value as EmotionType })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 sm:py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {Object.entries(EMOTIONS_CONFIG).map(([key, config]) => (
                  <option key={key} value={key} className="bg-zinc-900">
                    {config.icon} {config.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Emotion Intensity Slider */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 mb-1.5">
                <span>Emotion Intensity</span>
                <span className="text-indigo-400 font-mono">{line.emotionIntensity}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={line.emotionIntensity}
                onChange={(e) => onUpdateLine({ ...line, emotionIntensity: Number(e.target.value) })}
                className="w-full accent-indigo-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Pitch Handle */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 mb-1.5">
                <span>Pitch Handle ("Peach")</span>
                <span className="text-purple-400 font-mono">
                  {line.pitchShift > 0 ? `+${line.pitchShift} High` : line.pitchShift < 0 ? `${line.pitchShift} Deep` : '0 Normal'}
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={line.pitchShift}
                onChange={(e) => onUpdateLine({ ...line, pitchShift: Number(e.target.value) })}
                className="w-full accent-purple-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Romance Slider */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 mb-1.5">
                <span className="flex items-center gap-1 text-rose-300">
                  <Heart className="w-3 h-3 text-rose-400" /> Romance Level
                </span>
                <span className="text-rose-400 font-mono">{line.romanceLevel}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={line.romanceLevel}
                onChange={(e) => onUpdateLine({ ...line, romanceLevel: Number(e.target.value) })}
                className="w-full accent-rose-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Anger Slider */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 mb-1.5">
                <span className="flex items-center gap-1 text-red-300">
                  <Flame className="w-3 h-3 text-red-400" /> Anger Level
                </span>
                <span className="text-red-400 font-mono">{line.angerLevel}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={line.angerLevel}
                onChange={(e) => onUpdateLine({ ...line, angerLevel: Number(e.target.value) })}
                className="w-full accent-red-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Speech Pace Slider */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 mb-1.5">
                <span>Pace / Speed</span>
                <span className="text-amber-400 font-mono">{line.pace.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.4"
                step="0.05"
                value={line.pace}
                onChange={(e) => onUpdateLine({ ...line, pace: Number(e.target.value) })}
                className="w-full accent-amber-500 h-2 sm:h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Custom Delivery Notes input */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Custom Delivery Notes / Actor Direction
            </label>
            <input
              type="text"
              placeholder="e.g. Biting sarcasm with a trembling breath, barely suppressing fury..."
              value={line.deliveryNotes || ''}
              onChange={(e) => onUpdateLine({ ...line, deliveryNotes: e.target.value })}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 sm:py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {/* Audio Bar / Generate Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-zinc-800/80">
        <div className="flex items-center flex-wrap gap-2">
          {line.audioBase64 ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => (isPlaying ? onPause() : onPlay(line.id))}
                className={`flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold shadow-sm transition ${
                  isPlaying
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play Line'}</span>
              </button>

              <span className="text-xs text-zinc-400 font-mono">
                {line.durationSeconds ? `${line.durationSeconds}s` : 'Audio Ready'}
              </span>

              {/* Waveform indicator bars */}
              <div className="hidden sm:flex items-center gap-0.5 h-4 px-2">
                {[6, 12, 16, 9, 14, 8, 16, 10, 4].map((h, i) => (
                  <div
                    key={i}
                    className={`w-1 rounded-full transition-all duration-150 ${
                      isPlaying ? 'bg-indigo-400 animate-bounce' : 'bg-zinc-700'
                    }`}
                    style={{
                      height: `${h}px`,
                      animationDelay: isPlaying ? `${i * 70}ms` : '0ms',
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <span className="text-xs text-zinc-500 italic">
              Audio not yet generated for this line
            </span>
          )}

          {line.error && (
            <span className="flex items-center gap-1 text-xs text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-500/30">
              <AlertCircle className="w-3 h-3 flex-shrink-0" /> {line.error}
            </span>
          )}
        </div>

        {/* Generate / Regenerate button & Download WAV */}
        <div className="flex items-center justify-end gap-2">
          {line.audioBase64 && (
            <button
              onClick={handleDownloadLineWav}
              className="p-2 sm:p-1.5 text-zinc-400 hover:text-emerald-400 hover:bg-zinc-800 rounded-lg transition border border-zinc-800 sm:border-transparent"
              title="Download Line Audio (WAV)"
            >
              <Download className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => onGenerateLineAudio(line.id)}
            disabled={line.isGenerating || !line.text.trim()}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-indigo-300 border border-zinc-700 transition shadow-sm"
          >
            {line.isGenerating ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin" />
                <span>Synthesizing...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>{line.audioBase64 ? 'Re-Synthesize' : 'Generate Voice'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
