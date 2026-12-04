import React from 'react';
import { CharacterVoice } from '../types';
import {
  Users,
  Plus,
  Sparkles,
  BookOpen,
  Volume2,
  Trash2,
  Edit2
} from 'lucide-react';

interface SpeakerManagerProps {
  characters: CharacterVoice[];
  onAddSpeaker: () => void;
  onUpdateSpeaker: (character: CharacterVoice) => void;
  onRemoveSpeaker: (id: string) => void;
  onOpenVoiceLibraryFor: (speakerId: string) => void;
  onOpenVoiceGeneratorFor: (speakerId: string) => void;
}

export const SpeakerManager: React.FC<SpeakerManagerProps> = ({
  characters,
  onAddSpeaker,
  onUpdateSpeaker,
  onRemoveSpeaker,
  onOpenVoiceLibraryFor,
  onOpenVoiceGeneratorFor,
}) => {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState('');

  const startRename = (c: CharacterVoice) => {
    setEditingId(c.id);
    setEditName(c.name);
  };

  const saveRename = (c: CharacterVoice) => {
    if (editName.trim()) {
      onUpdateSpeaker({ ...c, name: editName.trim() });
    }
    setEditingId(null);
  };

  return (
    <div className="bg-zinc-900/60 rounded-2xl border border-zinc-800 p-3.5 sm:p-4 mb-5 sm:mb-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div className="flex items-start sm:items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0">
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white flex flex-wrap items-center gap-2">
              <span>Script Cast & Voice Assignments</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-normal">
                {characters.length} {characters.length === 1 ? 'speaker' : 'speakers'}
              </span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Each character speaks with their tailored voice timbre, pitch range, and default emotion profile.
            </p>
          </div>
        </div>

        {/* Action Buttons: responsive 2-col + full width on mobile, row on tablet/desktop */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenVoiceGeneratorFor('')}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium bg-gradient-to-r from-purple-500/20 to-pink-500/20 hover:from-purple-500/30 hover:to-pink-500/30 text-purple-300 border border-purple-500/40 rounded-lg transition"
            title="Type any voice description to generate a relatable voice persona"
          >
            <Sparkles className="w-3.5 h-3.5 text-pink-400 flex-shrink-0" />
            <span>Generate Relatable Voice</span>
          </button>

          <button
            onClick={() => onOpenVoiceLibraryFor('')}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 rounded-lg transition"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <span>Voice Library</span>
          </button>

          <button
            onClick={onAddSpeaker}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Add Speaker</span>
          </button>
        </div>
      </div>

      {/* Speaker Cards Grid: 1 col mobile, 2 cols tablet, 3 cols desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {characters.map((char) => (
          <div
            key={char.id}
            className="group relative bg-zinc-950/70 hover:bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-xl p-3.5 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              {/* Top row: Avatar, Name, and Quick Actions */}
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-md flex-shrink-0"
                    style={{ backgroundColor: char.color }}
                  >
                    {char.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    {editingId === char.id ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onBlur={() => saveRename(char)}
                        onKeyDown={(e) => e.key === 'Enter' && saveRename(char)}
                        autoFocus
                        className="text-xs font-bold text-white bg-zinc-800 px-2 py-1 rounded border border-indigo-500 outline-none w-full max-w-[160px]"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-bold text-white truncate">
                          {char.name}
                        </span>
                        <button
                          onClick={() => startRename(char)}
                          className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 p-1 text-zinc-400 hover:text-zinc-200 transition flex-shrink-0"
                          title="Rename Speaker"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-medium capitalize">
                        {char.gender}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-medium capitalize">
                        {char.ageGroup}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Remove speaker (if more than 1) */}
                {characters.length > 1 && (
                  <button
                    onClick={() => onRemoveSpeaker(char.id)}
                    className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition flex-shrink-0"
                    title="Remove speaker and reassign lines"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Voice Info Box */}
              <div className="bg-zinc-900/90 rounded-lg p-2.5 border border-zinc-800/80 mb-3">
                <div className="flex items-center justify-between text-xs mb-1 gap-2">
                  <span className="font-semibold text-indigo-300 flex items-center gap-1 truncate">
                    <Volume2 className="w-3 h-3 text-indigo-400 flex-shrink-0" />
                    {char.baseVoice} Base
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono flex-shrink-0">
                    Pitch {char.defaultPitch > 0 ? `+${char.defaultPitch}` : char.defaultPitch}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300 line-clamp-1 font-medium">
                  {char.tone || 'Balanced Studio Voice'}
                </p>
                <p className="text-[10px] text-zinc-500 line-clamp-2 mt-0.5 italic">
                  "{char.styleDescription || 'Natural expressive speaking style'}"
                </p>
              </div>
            </div>

            {/* Quick Actions for this Character */}
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                onClick={() => onOpenVoiceLibraryFor(char.id)}
                className="w-full py-2 sm:py-1.5 px-2 text-[11px] font-medium bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 rounded-md transition text-center flex items-center justify-center gap-1 border border-zinc-700/50"
              >
                <BookOpen className="w-3 h-3 text-indigo-400 flex-shrink-0" />
                <span>Pick Library</span>
              </button>
              <button
                onClick={() => onOpenVoiceGeneratorFor(char.id)}
                className="w-full py-2 sm:py-1.5 px-2 text-[11px] font-medium bg-purple-950/40 hover:bg-purple-900/40 text-purple-300 rounded-md transition text-center flex items-center justify-center gap-1 border border-purple-500/30"
              >
                <Sparkles className="w-3 h-3 text-purple-400 flex-shrink-0" />
                <span>AI Persona</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
