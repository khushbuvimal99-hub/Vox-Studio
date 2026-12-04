export type GeminiBaseVoice = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type EmotionType =
  | 'neutral'
  | 'romance'
  | 'anger'
  | 'joy'
  | 'sadness'
  | 'suspense'
  | 'calm'
  | 'sarcastic'
  | 'whisper'
  | 'shouting';

export interface CharacterVoice {
  id: string;
  name: string;
  color: string;
  gender: 'female' | 'male' | 'neutral';
  ageGroup: 'child' | 'youth' | 'adult' | 'mature' | 'senior';
  tone: string;
  baseVoice: GeminiBaseVoice;
  defaultPitch: number; // -10 to +10
  defaultSpeed: number; // 0.7 to 1.4
  romanceLevel: number; // 0 to 100
  angerLevel: number; // 0 to 100
  styleDescription: string;
  avatarSeed?: string;
}

export interface DialogueLine {
  id: string;
  speakerId: string;
  text: string;
  emotion: EmotionType;
  emotionIntensity: number; // 0 to 100
  romanceLevel: number; // 0 to 100
  angerLevel: number; // 0 to 100
  pitchShift: number; // -10 to +10
  pace: number; // 0.7 to 1.4
  deliveryNotes?: string;
  // Generated audio state
  audioBase64?: string;
  audioBlobUrl?: string;
  durationSeconds?: number;
  isGenerating?: boolean;
  error?: string;
}

export interface VoiceCatalogItem {
  id: string;
  name: string;
  gender: 'female' | 'male' | 'neutral';
  ageGroup: 'child' | 'youth' | 'adult' | 'mature' | 'senior';
  tone: string;
  tags: string[];
  baseVoice: GeminiBaseVoice;
  pitch: number;
  speed: number;
  romance: number;
  anger: number;
  styleDescription: string;
  sampleQuote: string;
  category: 'Cinematic' | 'Narrative' | 'Drama' | 'Podcast' | 'Casual';
}
