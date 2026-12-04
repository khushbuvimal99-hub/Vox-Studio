import React, { useState, useEffect, useRef } from 'react';
import {
  CharacterVoice,
  DialogueLine,
  VoiceCatalogItem,
  EmotionType,
} from './types';
import { Header } from './components/Header';
import { SpeakerManager } from './components/SpeakerManager';
import { DialogueLineEditor } from './components/DialogueLineEditor';
import { MasterPlayerBar } from './components/MasterPlayerBar';
import { VoiceLibraryModal } from './components/VoiceLibraryModal';
import { VoicePersonaGeneratorModal } from './components/VoicePersonaGeneratorModal';
import { ScriptAnalyzerModal } from './components/ScriptAnalyzerModal';
import { RawScriptEditor } from './components/RawScriptEditor';
import { SAMPLE_SCRIPTS } from './data/sampleScripts';
import {
  concatenateWavs,
  triggerDownload,
  base64ToBlobUrl,
} from './utils/audioUtils';
import {
  Plus,
  Sparkles,
  FileText,
  Volume2,
  Sliders,
  Layers,
  HelpCircle,
  Mic,
  RotateCcw
} from 'lucide-react';

const INITIAL_CHARACTERS: CharacterVoice[] = [
  {
    id: 'char-marcus',
    name: 'Marcus Stone',
    color: '#6366f1',
    gender: 'male',
    ageGroup: 'mature',
    tone: 'Deep & Gritty Baritone',
    baseVoice: 'Fenrir',
    defaultPitch: -4,
    defaultSpeed: 0.95,
    romanceLevel: 10,
    angerLevel: 75,
    styleDescription: 'Weathered baritone with an intense, gravelly edge and burning conviction.',
  },
  {
    id: 'char-elena',
    name: 'Elena Vance',
    color: '#ec4899',
    gender: 'female',
    ageGroup: 'adult',
    tone: 'Warm & Melodic',
    baseVoice: 'Kore',
    defaultPitch: 1,
    defaultSpeed: 1.0,
    romanceLevel: 30,
    angerLevel: 60,
    styleDescription: 'Intelligent, passionate lead capable of razor-sharp fury and vulnerable whispers.',
  },
];

const INITIAL_LINES: DialogueLine[] = [
  {
    id: 'line-1',
    speakerId: 'char-marcus',
    text: 'Five years, Elena. <sigh> Five years I rotted in that prison while you built an empire with my blueprints!',
    emotion: 'anger',
    emotionIntensity: 85,
    romanceLevel: 10,
    angerLevel: 85,
    pitchShift: -3,
    pace: 0.95,
    deliveryNotes: 'Smoldering rage, weary sigh of betrayal',
  },
  {
    id: 'line-2',
    speakerId: 'char-elena',
    text: 'Do not pretend you were innocent, Marcus! You made a reckless deal that almost got us all killed!',
    emotion: 'anger',
    emotionIntensity: 90,
    romanceLevel: 0,
    angerLevel: 90,
    pitchShift: 1,
    pace: 1.05,
    deliveryNotes: 'Sharp cutting retort, high vocal tension',
  },
  {
    id: 'line-3',
    speakerId: 'char-marcus',
    text: '<gasp> A reckless deal?! I did it to keep you safe! And how did you repay me? You locked the door behind you!',
    emotion: 'anger',
    emotionIntensity: 95,
    romanceLevel: 20,
    angerLevel: 95,
    pitchShift: -2,
    pace: 1.0,
    deliveryNotes: 'Disbelief and heartbreak bursting through fury',
  },
  {
    id: 'line-4',
    speakerId: 'char-elena',
    text: '[whisper] I kept you alive. <breath> You think they would have let you walk free if I hadn\'t made that compromise?',
    emotion: 'whisper',
    emotionIntensity: 80,
    romanceLevel: 45,
    angerLevel: 20,
    pitchShift: 0,
    pace: 0.9,
    deliveryNotes: 'Intimate breathy whisper, holding back tears',
  },
  {
    id: 'line-5',
    speakerId: 'char-marcus',
    text: 'I didn\'t want your compromised pity. I wanted your loyalty!',
    emotion: 'shouting',
    emotionIntensity: 90,
    romanceLevel: 15,
    angerLevel: 90,
    pitchShift: -4,
    pace: 1.05,
    deliveryNotes: 'Raw emotional climax, final resolute confrontation',
  },
];

export default function App() {
  const [characters, setCharacters] = useState<CharacterVoice[]>(INITIAL_CHARACTERS);
  const [lines, setLines] = useState<DialogueLine[]>(INITIAL_LINES);
  const [hasApiKey, setHasApiKey] = useState(true);

  // View state
  const [isRawEditorOpen, setIsRawEditorOpen] = useState(false);

  // Modals state
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [isAnalyzerOpen, setIsAnalyzerOpen] = useState(false);
  const [targetSpeakerId, setTargetSpeakerId] = useState<string>('');

  // Audio Playback state
  const [playingLineId, setPlayingLineId] = useState<string | null>(null);
  const [isMasterPlaying, setIsMasterPlaying] = useState(false);
  const [speakerGapSeconds, setSpeakerGapSeconds] = useState(0.4);
  const [masterSpeed, setMasterSpeed] = useState(1.0);
  const [isStitchingAudio, setIsStitchingAudio] = useState(false);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);

  // References
  const lineAudioRef = useRef<HTMLAudioElement | null>(null);
  const masterQueueIndexRef = useRef<number>(0);
  const masterAudioRef = useRef<HTMLAudioElement | null>(null);
  const masterTimeoutRef = useRef<any>(null);

  // Check health on startup
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setHasApiKey(Boolean(data.hasApiKey));
      })
      .catch((err) => {
        console.warn('Health check failed:', err);
      });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (lineAudioRef.current) lineAudioRef.current.pause();
      if (masterAudioRef.current) masterAudioRef.current.pause();
      if (masterTimeoutRef.current) clearTimeout(masterTimeoutRef.current);
    };
  }, []);

  // Calculate statistics
  const generatedCount = lines.filter((l) => Boolean(l.audioBase64)).length;
  const estimatedDuration = lines.reduce(
    (acc, curr) => acc + (curr.durationSeconds || 2),
    0
  );

  // --- Speaker Management Handlers ---
  const handleAddSpeaker = () => {
    const id = `char-${Date.now()}`;
    const colors = ['#06b6d4', '#f59e0b', '#8b5cf6', '#10b981', '#f97316'];
    const newChar: CharacterVoice = {
      id,
      name: `Speaker ${characters.length + 1}`,
      color: colors[characters.length % colors.length],
      gender: 'female',
      ageGroup: 'youth',
      tone: 'Bright & Articulate',
      baseVoice: 'Zephyr',
      defaultPitch: 2,
      defaultSpeed: 1.0,
      romanceLevel: 20,
      angerLevel: 0,
      styleDescription: 'Clear, engaging, and expressive voice.',
    };
    setCharacters((prev) => [...prev, newChar]);
  };

  const handleUpdateSpeaker = (updated: CharacterVoice) => {
    setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleRemoveSpeaker = (id: string) => {
    if (characters.length <= 1) return;
    const remaining = characters.filter((c) => c.id !== id);
    setCharacters(remaining);
    // Reassign lines that belonged to removed speaker
    setLines((prev) =>
      prev.map((l) => (l.speakerId === id ? { ...l, speakerId: remaining[0].id } : l))
    );
  };

  // Open modals targeted to specific character
  const handleOpenVoiceLibraryFor = (speakerId: string) => {
    setTargetSpeakerId(speakerId);
    setIsLibraryOpen(true);
  };

  const handleOpenVoiceGeneratorFor = (speakerId: string) => {
    setTargetSpeakerId(speakerId);
    setIsGeneratorOpen(true);
  };

  const handleSelectVoiceFromLibrary = (voice: VoiceCatalogItem) => {
    if (targetSpeakerId) {
      setCharacters((prev) =>
        prev.map((c) =>
          c.id === targetSpeakerId
            ? {
                ...c,
                baseVoice: voice.baseVoice,
                tone: voice.tone,
                gender: voice.gender,
                ageGroup: voice.ageGroup,
                defaultPitch: voice.pitch,
                defaultSpeed: voice.speed,
                romanceLevel: voice.romance,
                angerLevel: voice.anger,
                styleDescription: voice.styleDescription,
              }
            : c
        )
      );
    } else {
      // Add as new speaker
      const id = `char-${Date.now()}`;
      const newChar: CharacterVoice = {
        id,
        name: voice.name,
        color: '#8b5cf6',
        gender: voice.gender,
        ageGroup: voice.ageGroup,
        tone: voice.tone,
        baseVoice: voice.baseVoice,
        defaultPitch: voice.pitch,
        defaultSpeed: voice.speed,
        romanceLevel: voice.romance,
        angerLevel: voice.anger,
        styleDescription: voice.styleDescription,
      };
      setCharacters((prev) => [...prev, newChar]);
    }
  };

  const handleApplyGeneratedPersona = (persona: any) => {
    if (targetSpeakerId) {
      setCharacters((prev) =>
        prev.map((c) =>
          c.id === targetSpeakerId
            ? {
                ...c,
                ...persona,
              }
            : c
        )
      );
    } else {
      // Add as new speaker
      const id = `char-${Date.now()}`;
      const newChar: CharacterVoice = {
        id,
        name: persona.name,
        color: '#f43f5e',
        gender: persona.gender,
        ageGroup: persona.ageGroup,
        tone: persona.tone,
        baseVoice: persona.baseVoice,
        defaultPitch: persona.defaultPitch,
        defaultSpeed: persona.defaultSpeed,
        romanceLevel: persona.romanceLevel,
        angerLevel: persona.angerLevel,
        styleDescription: persona.styleDescription,
      };
      setCharacters((prev) => [...prev, newChar]);
    }
  };

  // --- Line Handlers ---
  const handleAddLine = () => {
    const newLine: DialogueLine = {
      id: `line-${Date.now()}`,
      speakerId: characters[0].id,
      text: '',
      emotion: 'neutral',
      emotionIntensity: 60,
      romanceLevel: 0,
      angerLevel: 0,
      pitchShift: characters[0].defaultPitch || 0,
      pace: characters[0].defaultSpeed || 1.0,
      deliveryNotes: '',
    };
    setLines((prev) => [...prev, newLine]);
  };

  const handleUpdateLine = (updated: DialogueLine) => {
    setLines((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleDeleteLine = (lineId: string) => {
    if (playingLineId === lineId) {
      handlePauseLine();
    }
    setLines((prev) => prev.filter((l) => l.id !== lineId));
  };

  const handleDuplicateLine = (lineId: string) => {
    const target = lines.find((l) => l.id === lineId);
    if (!target) return;
    const duplicated: DialogueLine = {
      ...target,
      id: `line-${Date.now()}`,
      audioBase64: undefined,
      audioBlobUrl: undefined,
      isGenerating: false,
    };
    const index = lines.findIndex((l) => l.id === lineId);
    const updated = [...lines];
    updated.splice(index + 1, 0, duplicated);
    setLines(updated);
  };

  const handleMoveLine = (lineId: string, direction: 'up' | 'down') => {
    const index = lines.findIndex((l) => l.id === lineId);
    if (index < 0) return;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= lines.length) return;
    const updated = [...lines];
    const [moved] = updated.splice(index, 1);
    updated.splice(newIndex, 0, moved);
    setLines(updated);
  };

  // --- Audio Generation Logic ---
  const generateSingleLineAudio = async (
    lineId: string,
    overrideLines?: DialogueLine[]
  ): Promise<boolean> => {
    const currentList = overrideLines || lines;
    const line = currentList.find((l) => l.id === lineId);
    if (!line || !line.text.trim()) return false;

    const speaker = characters.find((c) => c.id === line.speakerId) || characters[0];

    // Set line generating
    setLines((prev) =>
      prev.map((l) => (l.id === lineId ? { ...l, isGenerating: true, error: undefined } : l))
    );

    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: line.text,
          voiceName: speaker.baseVoice,
          speaker: speaker.name,
          emotion: line.emotion,
          emotionIntensity: line.emotionIntensity,
          romanceLevel: line.romanceLevel,
          angerLevel: line.angerLevel,
          pitchShift: line.pitchShift,
          pace: line.pace,
          deliveryNotes: line.deliveryNotes,
          baseStyle: speaker.styleDescription,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to synthesize speech');
      }

      const data = await res.json();
      const blobUrl = base64ToBlobUrl(data.audioBase64);

      setLines((prev) =>
        prev.map((l) =>
          l.id === lineId
            ? {
                ...l,
                audioBase64: data.audioBase64,
                audioBlobUrl: blobUrl,
                durationSeconds: data.durationSeconds,
                isGenerating: false,
                error: undefined,
              }
            : l
        )
      );
      return true;
    } catch (err: any) {
      console.error(err);
      setLines((prev) =>
        prev.map((l) =>
          l.id === lineId
            ? {
                ...l,
                isGenerating: false,
                error: err.message || 'Synthesis error',
              }
            : l
        )
      );
      return false;
    }
  };

  // Generate All Voiced Lines
  const handleGenerateAll = async () => {
    setIsGeneratingAll(true);
    handleStopMaster();

    for (const line of lines) {
      if (line.text.trim()) {
        await generateSingleLineAudio(line.id);
      }
    }

    setIsGeneratingAll(false);
  };

  // --- Audio Playback Handlers ---
  const handlePlayLine = (lineId: string) => {
    handleStopMaster();

    const line = lines.find((l) => l.id === lineId);
    if (!line?.audioBase64) return;

    if (lineAudioRef.current) {
      lineAudioRef.current.pause();
    }

    const url = line.audioBlobUrl || base64ToBlobUrl(line.audioBase64);
    const audio = new Audio(url);
    lineAudioRef.current = audio;
    setPlayingLineId(lineId);

    audio.onended = () => {
      setPlayingLineId(null);
    };

    audio.onerror = () => {
      setPlayingLineId(null);
    };

    audio.play().catch((err) => {
      console.error(err);
      setPlayingLineId(null);
    });
  };

  const handlePauseLine = () => {
    if (lineAudioRef.current) {
      lineAudioRef.current.pause();
    }
    setPlayingLineId(null);
  };

  // Master Sequential Timeline Player
  const handlePlayMaster = () => {
    if (lineAudioRef.current) lineAudioRef.current.pause();
    setPlayingLineId(null);

    const voiced = lines.filter((l) => Boolean(l.audioBase64));
    if (voiced.length === 0) return;

    setIsMasterPlaying(true);
    masterQueueIndexRef.current = 0;
    playNextMasterItem(voiced, 0);
  };

  const playNextMasterItem = (voicedLines: DialogueLine[], index: number) => {
    if (index >= voicedLines.length) {
      setIsMasterPlaying(false);
      setPlayingLineId(null);
      return;
    }

    const targetLine = voicedLines[index];
    setPlayingLineId(targetLine.id);

    const url = targetLine.audioBlobUrl || base64ToBlobUrl(targetLine.audioBase64!);
    const audio = new Audio(url);
    audio.playbackRate = masterSpeed;
    masterAudioRef.current = audio;

    audio.onended = () => {
      // Insert silence gap before next speaker
      masterTimeoutRef.current = setTimeout(() => {
        playNextMasterItem(voicedLines, index + 1);
      }, speakerGapSeconds * 1000);
    };

    audio.onerror = () => {
      setIsMasterPlaying(false);
      setPlayingLineId(null);
    };

    audio.play().catch((err) => {
      console.error(err);
      setIsMasterPlaying(false);
      setPlayingLineId(null);
    });
  };

  const handlePauseMaster = () => {
    if (masterAudioRef.current) {
      masterAudioRef.current.pause();
    }
    if (masterTimeoutRef.current) {
      clearTimeout(masterTimeoutRef.current);
    }
    setIsMasterPlaying(false);
    setPlayingLineId(null);
  };

  const handleStopMaster = () => {
    if (masterAudioRef.current) {
      masterAudioRef.current.pause();
    }
    if (masterTimeoutRef.current) {
      clearTimeout(masterTimeoutRef.current);
    }
    setIsMasterPlaying(false);
    setPlayingLineId(null);
  };

  // Download Stitched Master WAV
  const handleDownloadMasterWav = () => {
    const voicedLines = lines.filter((l) => Boolean(l.audioBase64));
    if (voicedLines.length === 0) return;

    setIsStitchingAudio(true);
    try {
      const base64List = voicedLines.map((l) => l.audioBase64!);
      const masterBlob = concatenateWavs(base64List, speakerGapSeconds);
      if (masterBlob) {
        triggerDownload(masterBlob, 'voxscript_master_scene.wav');
      }
    } catch (err) {
      console.error('Failed to stitch WAVs:', err);
    } finally {
      setIsStitchingAudio(false);
    }
  };

  // Load a Pre-configured Sample Script
  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_SCRIPTS.find((s) => s.id === sampleId);
    if (!sample) return;

    handleStopMaster();

    // Auto-parse dialogue lines from text
    const parsedLines: DialogueLine[] = [];
    const detectedNames = new Set<string>();

    const textLines = sample.text.split('\n').filter((l) => l.trim());
    textLines.forEach((raw) => {
      const match = raw.match(/^([A-Za-z0-9\s]+):\s*(.+)$/);
      if (match) {
        const speakerName = match[1].trim();
        detectedNames.add(speakerName);
      }
    });

    // Create or match characters
    const sampleCharacters: CharacterVoice[] = Array.from(detectedNames).map(
      (name, i) => {
        const existing = characters.find(
          (c) => c.name.toLowerCase() === name.toLowerCase()
        );
        if (existing) return existing;

        const baseVoices: ('Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr')[] = [
          'Kore',
          'Fenrir',
          'Zephyr',
          'Puck',
          'Charon',
        ];
        const colors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];

        return {
          id: `char-sample-${Date.now()}-${i}`,
          name,
          color: colors[i % colors.length],
          gender: i % 2 === 0 ? 'female' : 'male',
          ageGroup: 'adult',
          tone: 'Expressive Lead',
          baseVoice: baseVoices[i % baseVoices.length],
          defaultPitch: 0,
          defaultSpeed: 1.0,
          romanceLevel: 20,
          angerLevel: 20,
          styleDescription: 'Natural, expressive delivery.',
        };
      }
    );

    // If no names matched, use default
    const finalCharacters = sampleCharacters.length > 0 ? sampleCharacters : characters;

    textLines.forEach((raw, i) => {
      const match = raw.match(/^([A-Za-z0-9\s]+):\s*(.+)$/);
      const speakerName = match ? match[1].trim() : finalCharacters[0].name;
      const speechText = match ? match[2].trim() : raw.trim();

      const matchedChar =
        finalCharacters.find((c) => c.name.toLowerCase() === speakerName.toLowerCase()) ||
        finalCharacters[0];

      // Inferred emotion presets
      let emo: EmotionType = 'neutral';
      let romance = 0;
      let anger = 0;
      let pitch = matchedChar.defaultPitch;

      if (speechText.includes('[whisper]')) emo = 'whisper';
      else if (speechText.includes('<gasp>')) emo = 'suspense';
      else if (speechText.includes('!')) {
        emo = 'anger';
        anger = 70;
      } else if (sample.id === 'romantic-confession') {
        emo = 'romance';
        romance = 85;
      }

      parsedLines.push({
        id: `line-sample-${Date.now()}-${i}`,
        speakerId: matchedChar.id,
        text: speechText,
        emotion: emo,
        emotionIntensity: 75,
        romanceLevel: romance,
        angerLevel: anger,
        pitchShift: pitch,
        pace: matchedChar.defaultSpeed,
        deliveryNotes: '',
      });
    });

    setCharacters(finalCharacters);
    setLines(parsedLines);
  };

  // Sync from Raw Screenplay Editor back to timeline
  const handleSyncBackToTimeline = (rawText: string) => {
    handleStopMaster();

    const textLines = rawText.split('\n').filter((l) => l.trim());
    const parsedLines: DialogueLine[] = [];

    textLines.forEach((raw, i) => {
      const match = raw.match(/^([A-Za-z0-9\s]+):\s*(.+)$/);
      let speakerName = characters[0].name;
      let dialogueText = raw.trim();

      if (match) {
        speakerName = match[1].trim();
        dialogueText = match[2].trim();
      }

      let matchedChar = characters.find(
        (c) => c.name.toLowerCase() === speakerName.toLowerCase()
      );

      if (!matchedChar) {
        // Create new character
        const newChar: CharacterVoice = {
          id: `char-new-${Date.now()}-${i}`,
          name: speakerName,
          color: '#06b6d4',
          gender: 'neutral',
          ageGroup: 'adult',
          tone: 'Narrative Tone',
          baseVoice: 'Kore',
          defaultPitch: 0,
          defaultSpeed: 1.0,
          romanceLevel: 0,
          angerLevel: 0,
          styleDescription: 'Natural speech.',
        };
        setCharacters((prev) => [...prev, newChar]);
        matchedChar = newChar;
      }

      parsedLines.push({
        id: `line-${Date.now()}-${i}`,
        speakerId: matchedChar.id,
        text: dialogueText,
        emotion: 'neutral',
        emotionIntensity: 70,
        romanceLevel: 0,
        angerLevel: 0,
        pitchShift: matchedChar.defaultPitch,
        pace: matchedChar.defaultSpeed,
      });
    });

    if (parsedLines.length > 0) {
      setLines(parsedLines);
    }
    setIsRawEditorOpen(false);
  };

  const targetSpeaker = characters.find((c) => c.id === targetSpeakerId) || null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans pb-32 sm:pb-28">
      {/* Top Navigation & Actions */}
      <Header
        hasApiKey={hasApiKey}
        totalLines={lines.length}
        generatedCount={generatedCount}
        totalSpeakers={characters.length}
        estimatedDuration={estimatedDuration}
        onOpenScriptAnalyzer={() => setIsAnalyzerOpen(true)}
        onOpenVoiceGenerator={() => {
          setTargetSpeakerId('');
          setIsGeneratorOpen(true);
        }}
        onOpenVoiceLibrary={() => {
          setTargetSpeakerId('');
          setIsLibraryOpen(true);
        }}
        onLoadSample={handleLoadSample}
        onGenerateAll={handleGenerateAll}
        isGeneratingAll={isGeneratingAll}
        onDownloadMaster={handleDownloadMasterWav}
        hasAudioToDownload={generatedCount > 0}
      />

      {/* Main Studio Body */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 flex-1 w-full">
        {/* Cast & Speaker Management */}
        <SpeakerManager
          characters={characters}
          onAddSpeaker={handleAddSpeaker}
          onUpdateSpeaker={handleUpdateSpeaker}
          onRemoveSpeaker={handleRemoveSpeaker}
          onOpenVoiceLibraryFor={handleOpenVoiceLibraryFor}
          onOpenVoiceGeneratorFor={handleOpenVoiceGeneratorFor}
        />

        {/* Studio View Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />
              <span>Dialogue Timeline & Voice Modulations</span>
            </h2>
            <span className="text-xs text-zinc-400 flex-shrink-0">
              ({lines.length} {lines.length === 1 ? 'turn' : 'turns'})
            </span>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <button
              onClick={() => setIsRawEditorOpen(!isRawEditorOpen)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-lg transition"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
              <span className="truncate">{isRawEditorOpen ? 'Interactive Blocks' : 'Raw Screenplay'}</span>
            </button>

            <button
              onClick={handleAddLine}
              className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Add Line</span>
            </button>
          </div>
        </div>

        {/* View Switch: Raw Screenplay vs Timeline Blocks */}
        {isRawEditorOpen ? (
          <RawScriptEditor
            characters={characters}
            lines={lines}
            onSyncBackToTimeline={handleSyncBackToTimeline}
            onCancel={() => setIsRawEditorOpen(false)}
          />
        ) : (
          <div className="space-y-3.5">
            {lines.map((line, index) => (
              <DialogueLineEditor
                key={line.id}
                line={line}
                index={index}
                totalLines={lines.length}
                characters={characters}
                isPlaying={playingLineId === line.id}
                onPlay={handlePlayLine}
                onPause={handlePauseLine}
                onUpdateLine={handleUpdateLine}
                onDeleteLine={handleDeleteLine}
                onDuplicateLine={handleDuplicateLine}
                onMoveLine={handleMoveLine}
                onGenerateLineAudio={(id) => generateSingleLineAudio(id)}
              />
            ))}

            {/* Bottom Add Line Action Card */}
            <button
              onClick={handleAddLine}
              className="w-full py-4 rounded-2xl border-2 border-dashed border-zinc-800 hover:border-indigo-500/60 hover:bg-indigo-500/5 text-zinc-400 hover:text-indigo-300 text-xs font-semibold flex items-center justify-center gap-2 transition group"
            >
              <Plus className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition" />
              <span>Add New Dialogue Line</span>
            </button>
          </div>
        )}
      </main>

      {/* Floating Master Player & Stitched WAV Export Bar */}
      <MasterPlayerBar
        lines={lines}
        characters={characters}
        isMasterPlaying={isMasterPlaying}
        currentPlayingLineId={playingLineId}
        onPlayMaster={handlePlayMaster}
        onPauseMaster={handlePauseMaster}
        onStopMaster={handleStopMaster}
        onDownloadMasterWav={handleDownloadMasterWav}
        speakerGapSeconds={speakerGapSeconds}
        onUpdateSpeakerGap={setSpeakerGapSeconds}
        masterSpeed={masterSpeed}
        onUpdateMasterSpeed={setMasterSpeed}
        isStitchingAudio={isStitchingAudio}
      />

      {/* Modals */}
      <VoiceLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        targetSpeaker={targetSpeaker}
        onSelectVoice={handleSelectVoiceFromLibrary}
      />

      <VoicePersonaGeneratorModal
        isOpen={isGeneratorOpen}
        onClose={() => setIsGeneratorOpen(false)}
        targetSpeaker={targetSpeaker}
        onApplyPersona={handleApplyGeneratedPersona}
      />

      <ScriptAnalyzerModal
        isOpen={isAnalyzerOpen}
        onClose={() => setIsAnalyzerOpen(false)}
        currentCharacters={characters}
        onApplyParsedScript={({ characters: newChars, lines: newLines }) => {
          handleStopMaster();
          setCharacters(newChars);
          setLines(newLines);
        }}
      />
    </div>
  );
}
