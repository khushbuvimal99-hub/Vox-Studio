import React, { useState } from 'react';
import { VoiceCatalogItem, CharacterVoice } from '../types';
import { VOICE_CATALOG } from '../data/voiceLibrary';
import {
  X,
  Search,
  Volume2,
  Check,
  Play,
  Pause,
  Sliders,
  Sparkles
} from 'lucide-react';
import { base64ToBlobUrl } from '../utils/audioUtils';

interface VoiceLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetSpeaker?: CharacterVoice | null;
  onSelectVoice: (voiceItem: VoiceCatalogItem) => void;
}

export const VoiceLibraryModal: React.FC<VoiceLibraryModalProps> = ({
  isOpen,
  onClose,
  targetSpeaker,
  onSelectVoice,
}) => {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [ageFilter, setAgeFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Preview audio state
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  if (!isOpen) return null;

  const filteredVoices = VOICE_CATALOG.filter((v) => {
    if (genderFilter !== 'all' && v.gender !== genderFilter) return false;
    if (ageFilter !== 'all' && v.ageGroup !== ageFilter) return false;
    if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = v.name.toLowerCase().includes(q);
      const matchTone = v.tone.toLowerCase().includes(q);
      const matchStyle = v.styleDescription.toLowerCase().includes(q);
      const matchTags = v.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchTone && !matchStyle && !matchTags) return false;
    }
    return true;
  });

  const handlePlayPreview = async (item: VoiceCatalogItem) => {
    // If already playing this one, toggle
    if (previewingId === item.id && isPlayingAudio && audioRef.current) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    setPreviewingId(item.id);
    setIsPlayingAudio(true);

    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: item.sampleQuote,
          voiceName: item.baseVoice,
          speaker: item.name,
          pitchShift: item.pitch,
          pace: item.speed,
          baseStyle: item.styleDescription,
          romanceLevel: item.romance,
          angerLevel: item.anger,
        }),
      });

      if (!res.ok) {
        throw new Error('Preview synthesis failed');
      }

      const data = await res.json();
      const audioUrl = base64ToBlobUrl(data.audioBase64);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setIsPlayingAudio(false);
        setPreviewingId(null);
      };

      audio.onerror = () => {
        setIsPlayingAudio(false);
        setPreviewingId(null);
      };

      await audio.play();
    } catch (err) {
      console.error(err);
      setIsPlayingAudio(false);
      setPreviewingId(null);
    }
  };

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlayingAudio(false);
    setPreviewingId(null);
  };

  const handleSelect = (voice: VoiceCatalogItem) => {
    stopPreview();
    onSelectVoice(voice);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-700 w-full max-w-4xl max-h-[92dvh] rounded-2xl flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-zinc-800 flex items-start sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-indigo-400 flex-shrink-0" />
              <span className="truncate">Voice Library & Persona Catalog</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {targetSpeaker
                ? `Selecting a voice for "${targetSpeaker.name}"`
                : 'Browse voices filtered by gender, age bracket, tone, and genre'}
            </p>
          </div>
          <button
            onClick={() => {
              stopPreview();
              onClose();
            }}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="p-3 sm:p-4 border-b border-zinc-800 bg-zinc-950/60 space-y-2.5 sm:space-y-3">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name, tone, tag, or style..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3 text-xs">
            {/* Gender filter */}
            <div className="flex flex-wrap items-center gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
              <span className="text-[11px] text-zinc-500 px-1.5 font-medium">Gender:</span>
              {(['all', 'female', 'male', 'neutral'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setGenderFilter(g)}
                  className={`px-2 py-0.5 rounded capitalize text-[11px] font-medium transition ${
                    genderFilter === g
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Age filter */}
            <div className="flex flex-wrap items-center gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
              <span className="text-[11px] text-zinc-500 px-1.5 font-medium">Age:</span>
              {(['all', 'youth', 'adult', 'mature', 'senior'] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => setAgeFilter(a)}
                  className={`px-2 py-0.5 rounded capitalize text-[11px] font-medium transition ${
                    ageFilter === a
                      ? 'bg-purple-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>

            {/* Category filter */}
            <div className="flex flex-wrap items-center gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
              <span className="text-[11px] text-zinc-500 px-1.5 font-medium">Genre:</span>
              {(['all', 'Narrative', 'Cinematic', 'Drama', 'Podcast', 'Casual'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCategoryFilter(c)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                    categoryFilter === c
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Voices Grid */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredVoices.map((voice) => {
            const isPlayingThis = previewingId === voice.id && isPlayingAudio;
            const isSelected = targetSpeaker?.baseVoice === voice.baseVoice && targetSpeaker?.name === voice.name;

            return (
              <div
                key={voice.id}
                className={`bg-zinc-950/80 border rounded-xl p-4 transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/50 bg-indigo-950/20'
                    : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div>
                  {/* Top: Name, Gender & Age badges, Category */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{voice.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-indigo-300 font-semibold border border-zinc-700">
                          {voice.baseVoice} Base
                        </span>
                      </div>
                      <p className="text-xs text-indigo-400 font-medium mt-0.5">{voice.tone}</p>
                    </div>

                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-400 border border-zinc-800 font-medium">
                      {voice.category}
                    </span>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300 capitalize">
                      {voice.gender}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300 capitalize">
                      {voice.ageGroup}
                    </span>
                    {voice.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-[10px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Description & Sample Quote */}
                  <p className="text-xs text-zinc-300 line-clamp-2 mb-2 leading-relaxed">
                    {voice.styleDescription}
                  </p>

                  <div className="bg-zinc-900/90 rounded-lg p-2.5 border border-zinc-800/70 mb-3 text-[11px] text-zinc-400 italic">
                    "{voice.sampleQuote}"
                  </div>
                </div>

                {/* Bottom Row: Preview Audio button & Cast button */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-850">
                  <button
                    onClick={() => handlePlayPreview(voice)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition flex-1 justify-center ${
                      isPlayingThis
                        ? 'bg-rose-600/30 text-rose-300 border-rose-500/50'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700'
                    }`}
                  >
                    {isPlayingThis ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                        <span>Playing Sample...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Preview Voice</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleSelect(voice)}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Cast Voice</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-zinc-800 bg-zinc-950/70 flex items-center justify-between text-xs text-zinc-400">
          <span>Showing {filteredVoices.length} voices</span>
          <button
            onClick={() => {
              stopPreview();
              onClose();
            }}
            className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
