import React, { useState } from 'react';
import { CharacterVoice } from '../types';
import {
  Sparkles,
  X,
  Wand2,
  Volume2,
  Play,
  Pause,
  Check,
  Flame,
  Heart,
  Sliders
} from 'lucide-react';
import { base64ToBlobUrl } from '../utils/audioUtils';

interface VoicePersonaGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSpeaker?: CharacterVoice | null;
  onApplyPersona: (persona: {
    name: string;
    gender: 'female' | 'male' | 'neutral';
    ageGroup: 'child' | 'youth' | 'adult' | 'mature' | 'senior';
    tone: string;
    baseVoice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
    defaultPitch: number;
    defaultSpeed: number;
    romanceLevel: number;
    angerLevel: number;
    styleDescription: string;
  }) => void;
}

const INSPIRATION_PROMPTS = [
  'A weary 45-year-old noir detective in the rain, speaking with quiet cynicism and gravel',
  'A sweet, breathless young romantic on her wedding day holding back joyful tears',
  'A fiery pirate captain shouting orders across a stormy deck with intense rage',
  'A calm, velvety British audio narrator reading an atmospheric gothic mystery',
  'An upbeat, fast-talking young tech founder pitching a revolutionary invention',
  'An ancient mystic whisperer who speaks in riddles and soft breaths',
];

export const VoicePersonaGeneratorModal: React.FC<VoicePersonaGeneratorModalProps> = ({
  isOpen,
  onClose,
  targetSpeaker,
  onApplyPersona,
}) => {
  const [description, setDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPersona, setGeneratedPersona] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Audio preview state
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setIsGenerating(true);
    setError(null);
    if (audioRef.current) audioRef.current.pause();
    setIsPreviewPlaying(false);

    try {
      const res = await fetch('/api/generate-voice-persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to craft voice persona');
      }

      const data = await res.json();
      setGeneratedPersona(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error communicating with AI model');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewSample = async () => {
    if (!generatedPersona) return;
    if (isPreviewPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPreviewPlaying(false);
      return;
    }

    setIsPreviewPlaying(true);
    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: generatedPersona.sampleText || 'Testing this generated voice persona.',
          voiceName: generatedPersona.baseVoice,
          speaker: generatedPersona.name,
          pitchShift: generatedPersona.defaultPitch,
          pace: generatedPersona.defaultSpeed,
          baseStyle: generatedPersona.styleDescription,
          romanceLevel: generatedPersona.romanceLevel,
          angerLevel: generatedPersona.angerLevel,
        }),
      });

      if (!res.ok) throw new Error('Preview synthesis failed');

      const data = await res.json();
      const url = base64ToBlobUrl(data.audioBase64);
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => setIsPreviewPlaying(false);
      audio.onerror = () => setIsPreviewPlaying(false);

      await audio.play();
    } catch (err: any) {
      console.error(err);
      setIsPreviewPlaying(false);
    }
  };

  const handleApply = () => {
    if (!generatedPersona) return;
    if (audioRef.current) audioRef.current.pause();
    onApplyPersona({
      name: generatedPersona.name || 'Custom Persona',
      gender: generatedPersona.gender || 'neutral',
      ageGroup: generatedPersona.ageGroup || 'adult',
      tone: generatedPersona.tone || 'Custom Timbre',
      baseVoice: generatedPersona.baseVoice || 'Kore',
      defaultPitch: generatedPersona.defaultPitch ?? 0,
      defaultSpeed: generatedPersona.defaultSpeed ?? 1.0,
      romanceLevel: generatedPersona.romanceLevel ?? 0,
      angerLevel: generatedPersona.angerLevel ?? 0,
      styleDescription: generatedPersona.styleDescription || '',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-700 w-full max-w-2xl max-h-[92dvh] rounded-2xl flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-zinc-800 flex items-start sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-md flex-shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Generate Relatable Voice by Description
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Describe the character or voice you imagine, and AI will match it.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              onClose();
            }}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Describe the Voice / Character Persona
            </label>
            <textarea
              rows={3}
              placeholder="e.g. A weary 45-year-old Scottish detective with a deep gravelly tone, speaking slowly with smoldering cynicism..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          {/* Inspiration Chips */}
          <div>
            <span className="text-[11px] font-medium text-zinc-400 block mb-1.5">
              Or pick an inspiration preset:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {INSPIRATION_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => setDescription(prompt)}
                  className="text-[11px] px-2.5 py-1 bg-zinc-800/80 hover:bg-zinc-800 hover:border-purple-500/50 text-zinc-300 border border-zinc-700/60 rounded-lg transition text-left"
                >
                  {prompt.length > 55 ? `${prompt.substring(0, 52)}...` : prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !description.trim()}
            className="w-full py-2.5 px-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 transition"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Designing Relatable Voice Profile...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Generate Relatable Voice</span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-300">
              {error}
            </div>
          )}

          {/* Generated Result Preview */}
          {generatedPersona && (
            <div className="p-4 bg-zinc-950 rounded-xl border border-purple-500/40 shadow-inner space-y-3 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">
                      {generatedPersona.name}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-900/60 text-purple-300 font-semibold border border-purple-700">
                      {generatedPersona.baseVoice} Base
                    </span>
                  </div>
                  <p className="text-xs text-pink-400 font-medium mt-0.5">
                    {generatedPersona.tone}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                  <span className="capitalize px-2 py-0.5 bg-zinc-900 rounded border border-zinc-800">
                    {generatedPersona.gender}
                  </span>
                  <span className="capitalize px-2 py-0.5 bg-zinc-900 rounded border border-zinc-800">
                    {generatedPersona.ageGroup}
                  </span>
                </div>
              </div>

              {/* Attributes badges: Pitch, Speed, Romance, Anger */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">Pitch Shift</span>
                  <span className="font-semibold text-white">
                    {generatedPersona.defaultPitch > 0 ? `+${generatedPersona.defaultPitch}` : generatedPersona.defaultPitch}
                  </span>
                </div>
                <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">Pace / Speed</span>
                  <span className="font-semibold text-white">
                    {generatedPersona.defaultSpeed}x
                  </span>
                </div>
                <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-500 block">Romance</span>
                    <span className="font-semibold text-rose-300">
                      {generatedPersona.romanceLevel}%
                    </span>
                  </div>
                  <Heart className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-500 block">Anger Edge</span>
                    <span className="font-semibold text-red-300">
                      {generatedPersona.angerLevel}%
                    </span>
                  </div>
                  <Flame className="w-3.5 h-3.5 text-red-400" />
                </div>
              </div>

              <div className="text-xs text-zinc-300 leading-relaxed bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
                <span className="font-semibold text-zinc-400 text-[10px] uppercase block mb-1">
                  Style Guidance
                </span>
                {generatedPersona.styleDescription}
              </div>

              {/* Sample Quote & Listen */}
              <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-zinc-300 italic">
                  "{generatedPersona.sampleText}"
                </div>
                <button
                  onClick={handlePreviewSample}
                  className={`flex-shrink-0 flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition ${
                    isPreviewPlaying
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-purple-300 border border-purple-500/40'
                  }`}
                >
                  {isPreviewPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Test Speech</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-zinc-800 bg-zinc-950/70 flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              onClose();
            }}
            className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            Cancel
          </button>

          {generatedPersona && (
            <button
              onClick={handleApply}
              className="flex items-center gap-1.5 px-4 py-2 sm:py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs rounded-lg shadow-sm transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {targetSpeaker ? `Assign to "${targetSpeaker.name}"` : 'Add as New Speaker'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
