/**
 * Audio Utilities for VoxScript Studio
 * - Base64 WAV decoding & Blob URL creation
 * - Multi-track WAV concatenation with silence insertion
 * - Web Audio API Master Player with sequential playback and audio filters
 */

export function base64ToBlobUrl(base64Data: string, mimeType = 'audio/wav'): string {
  const binaryString = window.atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function base64ToArrayBuffer(base64Data: string): ArrayBuffer {
  const binaryString = window.atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Parses a standard 44-byte WAV header and extracts the raw PCM sample data.
 */
export function extractPcmFromWav(arrayBuffer: ArrayBuffer): {
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  pcmBytes: Uint8Array;
} {
  const view = new DataView(arrayBuffer);

  // Check 'RIFF'
  const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (riff !== 'RIFF') {
    // If not RIFF, return raw as 24kHz 16-bit mono
    return {
      sampleRate: 24000,
      numChannels: 1,
      bitsPerSample: 16,
      pcmBytes: new Uint8Array(arrayBuffer),
    };
  }

  const numChannels = view.getUint16(22, true);
  const sampleRate = view.getUint32(24, true);
  const bitsPerSample = view.getUint16(34, true);

  // Find 'data' chunk
  let pos = 12;
  while (pos < arrayBuffer.byteLength - 8) {
    const chunkId = String.fromCharCode(
      view.getUint8(pos),
      view.getUint8(pos + 1),
      view.getUint8(pos + 2),
      view.getUint8(pos + 3)
    );
    const chunkSize = view.getUint32(pos + 4, true);
    if (chunkId === 'data') {
      const pcmBytes = new Uint8Array(arrayBuffer, pos + 8, Math.min(chunkSize, arrayBuffer.byteLength - pos - 8));
      return { sampleRate, numChannels, bitsPerSample, pcmBytes };
    }
    pos += 8 + chunkSize;
  }

  // Fallback: skip standard 44 bytes
  const pcmBytes = new Uint8Array(arrayBuffer, 44);
  return { sampleRate, numChannels, bitsPerSample, pcmBytes };
}

/**
 * Creates a valid 44-byte RIFF WAV header for raw PCM bytes.
 */
export function createWavFile(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Blob {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataLength = pcmBytes.length;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true); // file size - 8
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataLength, true);

  // Write PCM samples
  const wavBytes = new Uint8Array(buffer);
  wavBytes.set(pcmBytes, 44);

  return new Blob([wavBytes], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Merges multiple WAV base64 strings into a single contiguous WAV file,
 * inserting silence between dialogue turns.
 */
export function concatenateWavs(
  base64WavList: string[],
  silenceBetweenSeconds = 0.4,
  sampleRate = 24000
): Blob | null {
  if (base64WavList.length === 0) return null;

  const pcmList: Uint8Array[] = [];
  let totalPcmLength = 0;

  // Calculate silence bytes (16-bit mono = 2 bytes per sample)
  const bytesPerSample = 2;
  const silenceSamples = Math.floor(sampleRate * silenceBetweenSeconds);
  const silenceBytesLength = silenceSamples * bytesPerSample;
  const silenceBytes = new Uint8Array(silenceBytesLength); // filled with 0s

  for (let i = 0; i < base64WavList.length; i++) {
    const rawBuffer = base64ToArrayBuffer(base64WavList[i]);
    const { pcmBytes, sampleRate: detectedSampleRate } = extractPcmFromWav(rawBuffer);
    if (detectedSampleRate) {
      sampleRate = detectedSampleRate;
    }

    pcmList.push(pcmBytes);
    totalPcmLength += pcmBytes.length;

    // Add silence between clips, except after the last clip
    if (i < base64WavList.length - 1 && silenceBytesLength > 0) {
      pcmList.push(silenceBytes);
      totalPcmLength += silenceBytesLength;
    }
  }

  // Combine all PCM bytes
  const combinedPcm = new Uint8Array(totalPcmLength);
  let currentOffset = 0;
  for (const chunk of pcmList) {
    combinedPcm.set(chunk, currentOffset);
    currentOffset += chunk.length;
  }

  return createWavFile(combinedPcm, sampleRate, 1, 16);
}

/**
 * Triggers a file download in the browser.
 */
export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}
