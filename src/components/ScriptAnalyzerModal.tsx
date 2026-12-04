import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Check,
  Brain,
  Layers,
  Heart,
  Flame,
  Volume2,
  FileText
} from 'lucide-react';
import { CharacterVoice, DialogueLine } from '../types';
import { EMOTIONS_CONFIG } from '../data/voiceLibrary';

interface ScriptAnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCharacters: CharacterVoice[];
  onApplyParsedScript: (data: {
    characters: CharacterVoice[];
    lines: DialogueLine[];
    title?: string;
  }) => void;
}

const DEFAULT_SCRIPT_TEMPLATE = `Marcus: Five years, Elena. <sigh> Five years I rotted in that cell while you built an empire with my blueprints!
Elena: Do not pretend you were innocent, Marcus! You made a reckless deal that almost got us all killed!
Marcus: <gasp> A reckless deal?! I did it to keep you safe! And how did you repay me? You locked the door behind you!
Elena: [whisper] I kept you alive. <breath> You think they would have let you walk free if I hadn't made that compromise?
Marcus: I didn't want your compromised pity. I wanted your loyalty!`;

const SPEAKER_COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f97316', // Orange
];

export const ScriptAnalyzerModal: React.FC<ScriptAnalyzerModalProps> = ({
  isOpen,
  onClose,
  currentCharacters,
  onApplyParsedScript,
}) => {
  const [scriptText, setScriptText] = useState(DEFAULT_SCRIPT_TEMPLATE);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAnalyze = async () => {
    if (!scriptText.trim()) return;
    setIsAnalyzing(true);
    setError(null);

    try {
      const res = await fetch('/api/analyze-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptText,
          existingCharacters: currentCharacters.map((c) => ({
            id: c.id,
            name: c.name,
            gender: c.gender,
            tone: c.tone,
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to analyze script');
      }

      const data = await res.json();
      setAnalysisResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error parsing script with AI');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApply = () => {
    if (!analysisResult) return;

    // Build CharacterVoice items
    const characterMap = new Map<string, CharacterVoice>();

    // Seed existing characters
    currentCharacters.forEach((c) => {
      characterMap.set(c.name.toLowerCase(), c);
    });

    const newCharactersList: CharacterVoice[] = [];

    (analysisResult.characters || []).forEach((c: any, index: number) => {
      const key = (c.name || 'Speaker').toLowerCase();
      if (characterMap.has(key)) {
        newCharactersList.push(characterMap.get(key)!);
      } else {
        const newChar: CharacterVoice = {
          id: `char-${Date.now()}-${index}`,
          name: c.name || `Speaker ${index + 1}`,
          color: SPEAKER_COLORS[index % SPEAKER_COLORS.length],
          gender: (c.gender as any) || 'neutral',
          ageGroup: (c.ageBracket as any) || 'adult',
          tone: c.tone || 'Natural Speaker',
          baseVoice: c.suggestedVoice || 'Kore',
          defaultPitch: 0,
          defaultSpeed: 1.0,
          romanceLevel: 0,
          angerLevel: 0,
          styleDescription: c.personality || 'Expressive dialogue voice',
        };
        characterMap.set(key, newChar);
        newCharactersList.push(newChar);
      }
    });

    // If no characters extracted, ensure at least one
    if (newCharactersList.length === 0) {
      newCharactersList.push({
        id: `char-${Date.now()}`,
        name: 'Narrator',
        color: SPEAKER_COLORS[0],
        gender: 'female',
        ageGroup: 'adult',
        tone: 'Warm Storyteller',
        baseVoice: 'Kore',
        defaultPitch: 0,
        defaultSpeed: 1.0,
        romanceLevel: 0,
        angerLevel: 0,
        styleDescription: 'Clear storytelling voice',
      });
    }

    // Build DialogueLine items
    const newLines: DialogueLine[] = (analysisResult.lines || []).map((l: any, i: number) => {
      const speakerKey = (l.speaker || '').toLowerCase();
      const matchedChar = characterMap.get(speakerKey) || newCharactersList[0];

      return {
        id: `line-${Date.now()}-${i}`,
        speakerId: matchedChar.id,
        text: l.text || '',
        emotion: (l.emotion as any) || 'neutral',
        emotionIntensity: l.emotionIntensity ?? 70,
        romanceLevel: l.romanceLevel ?? 0,
        angerLevel: l.angerLevel ?? 0,
        pitchShift: l.pitchShift ?? 0,
        pace: l.pace ?? 1.0,
        deliveryNotes: l.deliveryNotes || '',
      };
    });

    onApplyParsedScript({
      characters: newCharactersList,
      lines: newLines,
      title: analysisResult.title,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-700 w-full max-w-3xl max-h-[92dvh] rounded-2xl flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-zinc-800 flex items-start sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-md flex-shrink-0">
              <Brain className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white">
                AI Script Director & Emotion Detector
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Paste any script: AI detects characters, emotions, pitch, and vocal bursts.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                Script / Dialogue Text
              </label>
              <span className="text-[11px] text-zinc-500">
                Format: "Speaker: Dialogue text..."
              </span>
            </div>
            <textarea
              rows={7}
              placeholder="Paste dialogue with speaker names (e.g. 'Marcus: I never wanted your pity...')..."
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3.5 text-xs text-white placeholder-zinc-500 font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed"
            />
          </div>

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !scriptText.trim()}
            className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition"
          >
            {isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Analyzing Characters, Emotions & Vocal Inflections...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-indigo-300" />
                <span>Analyze Script & Detect Emotions</span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-300">
              {error}
            </div>
          )}

          {/* Analysis Breakdown Preview */}
          {analysisResult && (
            <div className="p-4 bg-zinc-950 rounded-xl border border-indigo-500/40 space-y-4 animate-in fade-in zoom-in-95 duration-200">
              {/* Title & Genre */}
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {analysisResult.title || 'Untitled Scene'}
                  </h4>
                  <span className="text-[11px] text-indigo-400 font-medium">
                    {analysisResult.genre || 'Audio Drama'}
                  </span>
                </div>
                <span className="text-xs text-zinc-400 font-mono">
                  {analysisResult.lines?.length || 0} Lines Parsed
                </span>
              </div>

              {/* Detected Characters */}
              <div>
                <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Detected Characters & Voice Casting
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(analysisResult.characters || []).map((c: any, idx: number) => (
                    <div
                      key={idx}
                      className="bg-zinc-900 p-2.5 rounded-lg border border-zinc-800 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{c.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                            {c.suggestedVoice}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">
                          {c.tone || c.personality}
                        </p>
                      </div>
                      <span className="text-[10px] text-zinc-500 capitalize">
                        {c.gender}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Emotional Breakdown Sample */}
              <div>
                <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                  Line-by-Line Emotion & Tone Detection
                </span>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {(analysisResult.lines || []).map((l: any, i: number) => {
                    const emoConfig = EMOTIONS_CONFIG[l.emotion] || EMOTIONS_CONFIG.neutral;
                    return (
                      <div
                        key={i}
                        className="bg-zinc-900/80 p-2 rounded-lg border border-zinc-800 text-xs flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-bold text-indigo-300">{l.speaker}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded border font-medium flex items-center gap-1 ${emoConfig.bg} ${emoConfig.text} ${emoConfig.border}`}
                            >
                              <span>{emoConfig.icon}</span>
                              <span className="capitalize">{l.emotion}</span>
                              <span>({l.emotionIntensity}%)</span>
                            </span>
                            {l.romanceLevel > 30 && (
                              <span className="text-[10px] text-rose-400 flex items-center gap-0.5">
                                <Heart className="w-2.5 h-2.5" /> {l.romanceLevel}%
                              </span>
                            )}
                            {l.angerLevel > 30 && (
                              <span className="text-[10px] text-red-400 flex items-center gap-0.5">
                                <Flame className="w-2.5 h-2.5" /> {l.angerLevel}%
                              </span>
                            )}
                          </div>
                          <p className="text-zinc-300 text-[11px] line-clamp-1 italic">
                            "{l.text}"
                          </p>
                        </div>
                        <span className="text-[10px] text-zinc-500 font-mono flex-shrink-0">
                          Pitch {l.pitchShift > 0 ? `+${l.pitchShift}` : l.pitchShift}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-zinc-800 bg-zinc-950/70 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            Cancel
          </button>

          {analysisResult && (
            <button
              onClick={handleApply}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs rounded-xl shadow-lg transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply to Timeline ({analysisResult.lines?.length || 0} Lines)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
