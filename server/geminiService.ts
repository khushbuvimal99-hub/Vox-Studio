import { GoogleGenAI, Type } from '@google/genai';

export const VALID_VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as const;

export interface ServiceResult {
  status: number;
  body: Record<string, unknown>;
}

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

export function getHealthPayload(): ServiceResult {
  return {
    status: 200,
    body: {
      status: 'ok',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      supportedVoices: VALID_VOICES,
    },
  };
}

export async function analyzeScriptPayload(input: {
  scriptText?: unknown;
  existingCharacters?: unknown;
}): Promise<ServiceResult> {
  const { scriptText, existingCharacters } = input || {};
  if (!scriptText || typeof scriptText !== 'string' || !scriptText.trim()) {
    return { status: 400, body: { error: 'scriptText is required' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your environment variables.',
      },
    };
  }

  const prompt = `You are an expert audio drama director and screenplay dialogue sound engineer.
Analyze the following script and extract:
1. All distinct characters (speakers), with inferred gender ("female" | "male" | "neutral"), age bracket ("child" | "youth" | "adult" | "mature"), tone ("warm" | "deep" | "crisp" | "soft" | "energetic" | "gritty"), suggested base voice (must be one of: "Puck", "Charon", "Kore", "Fenrir", "Zephyr"), personality summary.
2. The dialogue lines broken down sequentially in speaking order.
For each line:
- Identify the speaker name.
- Clean dialogue text. Note: you may preserve or enhance vocal burst tags like <gasp>, <breath>, <laugh>, <sigh>, |mhm|, |yeah|, [whisper], [shout] where dramatic emotion calls for it.
- Primary emotion: must be one of ["neutral", "romance", "anger", "joy", "sadness", "suspense", "calm", "sarcastic", "shouting", "whisper"].
- Emotion intensity: integer 0 to 100.
- Romance level: integer 0 to 100 (how tender, intimate, affectionate, or loving).
- Anger level: integer 0 to 100 (how furious, irritated, sharp, or seething).
- Pitch shift: integer from -10 (very deep) to +10 (very high), default 0.
- Pace: number from 0.7 to 1.4 (speech speed multiplier).
- Delivery style notes: e.g. "Trembling voice, holding back tears", "Smoldering passionate whisper", "Exploding in rage".

Existing known characters (if any): ${JSON.stringify(existingCharacters || [])}

Script to analyze:
"""
${scriptText}
"""`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'A suggested title for this scene or script' },
          genre: { type: Type.STRING, description: 'Genre of the script, e.g. Drama, Romance, Thriller, Sci-Fi, Comedy' },
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                gender: { type: Type.STRING },
                ageBracket: { type: Type.STRING },
                tone: { type: Type.STRING },
                suggestedVoice: { type: Type.STRING },
                personality: { type: Type.STRING },
              },
              required: ['name', 'gender', 'suggestedVoice'],
            },
          },
          lines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                text: { type: Type.STRING },
                emotion: { type: Type.STRING },
                emotionIntensity: { type: Type.INTEGER },
                romanceLevel: { type: Type.INTEGER },
                angerLevel: { type: Type.INTEGER },
                pitchShift: { type: Type.INTEGER },
                pace: { type: Type.NUMBER },
                deliveryNotes: { type: Type.STRING },
              },
              required: ['speaker', 'text', 'emotion', 'emotionIntensity', 'pitchShift'],
            },
          },
        },
        required: ['title', 'characters', 'lines'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}');
  return { status: 200, body: parsed };
}

export async function generateVoicePersonaPayload(input: {
  description?: unknown;
}): Promise<ServiceResult> {
  const { description } = input || {};
  if (!description || typeof description !== 'string') {
    return { status: 400, body: { error: 'description is required' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your environment variables.',
      },
    };
  }

  const prompt = `A user wants to create a voice persona from this natural language description:
"${description}"

Map this to the best matched Gemini TTS voice base ("Puck" = youthful/energetic male, "Charon" = deep/mature/calm male, "Kore" = warm/melodic/expressive female, "Fenrir" = gritty/intense/baritone male, "Zephyr" = crisp/bright/airy female).
Provide precise vocal attributes: pitch modifier (-10 to 10), speed (0.8 to 1.3), default emotion, romance intensity (0-100), anger intensity (0-100), and a rich descriptive style prompt to guide the TTS speech synthesis.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: 'A catchy name for this voice persona' },
          gender: { type: Type.STRING, description: 'female | male | neutral' },
          ageGroup: { type: Type.STRING, description: 'child | youth | adult | mature | senior' },
          tone: { type: Type.STRING, description: 'e.g. raspy, silky, authoritative, breathy, cheerful, thunderous' },
          baseVoice: { type: Type.STRING, description: 'One of: Puck, Charon, Kore, Fenrir, Zephyr' },
          defaultPitch: { type: Type.INTEGER, description: 'Between -10 and 10' },
          defaultSpeed: { type: Type.NUMBER, description: 'Between 0.8 and 1.3' },
          romanceLevel: { type: Type.INTEGER, description: '0 to 100' },
          angerLevel: { type: Type.INTEGER, description: '0 to 100' },
          styleDescription: { type: Type.STRING, description: 'Detailed style prompt for speechMetadata' },
          sampleText: { type: Type.STRING, description: 'A fitting 1-2 sentence sample line showcasing this voice' },
        },
        required: ['name', 'gender', 'tone', 'baseVoice', 'defaultPitch', 'styleDescription', 'sampleText'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}');
  return { status: 200, body: parsed };
}

export function compileSpeechStyle(params: {
  baseStyle?: string;
  emotion?: string;
  emotionIntensity?: number;
  romanceLevel?: number;
  angerLevel?: number;
  pitchShift?: number;
  pace?: number;
  deliveryNotes?: string;
}) {
  const parts: string[] = [];
  if (params.baseStyle) {
    parts.push(params.baseStyle);
  }

  const intensity = params.emotionIntensity ?? 70;
  if (params.emotion && params.emotion !== 'neutral') {
    if (params.emotion === 'romance') {
      parts.push(`Deeply romantic, affectionate, intimate, with soft breathy delivery (intensity ${intensity}%)`);
    } else if (params.emotion === 'anger') {
      parts.push(`Fierce anger, tense and seething, sharp cutting articulation (intensity ${intensity}%)`);
    } else if (params.emotion === 'joy') {
      parts.push(`Cheerful, radiant, enthusiastic and smiling delivery (intensity ${intensity}%)`);
    } else if (params.emotion === 'sadness') {
      parts.push(`Melancholic, tearful, heavy-hearted, gentle sighing undertone (intensity ${intensity}%)`);
    } else if (params.emotion === 'suspense') {
      parts.push(`Tense, guarded, hushed anticipation, cautious breath (intensity ${intensity}%)`);
    } else if (params.emotion === 'sarcastic') {
      parts.push(`Dry wit, playful cynicism, slightly mocking tone`);
    } else if (params.emotion === 'whisper') {
      parts.push(`Soft intimate whisper, very close to the microphone`);
    } else if (params.emotion === 'shouting') {
      parts.push(`Loud, projecting voice, intense vocal volume`);
    } else {
      parts.push(`${params.emotion} tone with ${intensity}% emotional intensity`);
    }
  }

  if ((params.romanceLevel ?? 0) > 30 && params.emotion !== 'romance') {
    parts.push(`Subtle romantic warmth and tenderness (level ${params.romanceLevel}%)`);
  }
  if ((params.angerLevel ?? 0) > 30 && params.emotion !== 'anger') {
    parts.push(`Underlying edge of irritation and anger (level ${params.angerLevel}%)`);
  }

  if (params.pitchShift && params.pitchShift !== 0) {
    if (params.pitchShift > 4) {
      parts.push('High pitch, youthful and light timbre');
    } else if (params.pitchShift > 0) {
      parts.push('Slightly higher melodic pitch');
    } else if (params.pitchShift < -4) {
      parts.push('Very deep, low, rumbling chest resonance');
    } else {
      parts.push('Slightly lowered, rich baritone register');
    }
  }

  if (params.pace) {
    if (params.pace < 0.85) {
      parts.push('Deliberate, slow, measured cadence');
    } else if (params.pace > 1.15) {
      parts.push('Rapid, urgent, brisk tempo');
    }
  }

  if (params.deliveryNotes) {
    parts.push(params.deliveryNotes);
  }

  return parts.join('. ');
}

export async function generateTtsPayload(input: {
  text?: unknown;
  voiceName?: string;
  speaker?: string;
  emotion?: string;
  emotionIntensity?: number;
  romanceLevel?: number;
  angerLevel?: number;
  pitchShift?: number;
  pace?: number;
  deliveryNotes?: string;
  baseStyle?: string;
}): Promise<ServiceResult> {
  const {
    text,
    voiceName = 'Kore',
    speaker = 'Speaker',
    emotion = 'neutral',
    emotionIntensity = 70,
    romanceLevel = 0,
    angerLevel = 0,
    pitchShift = 0,
    pace = 1.0,
    deliveryNotes = '',
    baseStyle = '',
  } = input || {};

  if (!text || typeof text !== 'string' || !text.trim()) {
    return { status: 400, body: { error: 'text is required' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your environment variables.',
      },
    };
  }

  const chosenVoice = VALID_VOICES.includes(voiceName as any) ? voiceName : 'Kore';

  const compiledStyle = compileSpeechStyle({
    baseStyle,
    emotion,
    emotionIntensity,
    romanceLevel,
    angerLevel,
    pitchShift,
    pace,
    deliveryNotes,
  });

  let base64Audio: string | undefined;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim(),
              speechMetadata: {
                speaker: speaker || 'Speaker',
                style: compiledStyle || 'Natural expressive voice',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: chosenVoice },
          },
        },
      },
    });

    base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (ttsError: any) {
    console.warn('gemini-3.8-flash-tts encountered error, trying gemini-3.8-flash-lite-tts:', ttsError?.message);
    const fallbackResponse = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim(),
              speechMetadata: {
                style: compiledStyle || 'Natural expressive voice',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: chosenVoice },
          },
        },
      },
    });

    base64Audio = fallbackResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  }

  if (!base64Audio) {
    return {
      status: 502,
      body: {
        error: 'Model did not return any audio data. Please try again with different text.',
      },
    };
  }

  const byteLength = Math.floor((base64Audio.length * 3) / 4);
  const estimatedDurationSec = Math.max(0.5, Number((byteLength / 48000).toFixed(2)));

  return {
    status: 200,
    body: {
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      durationSeconds: estimatedDurationSec,
      voiceUsed: chosenVoice,
      compiledStyle,
    },
  };
}
