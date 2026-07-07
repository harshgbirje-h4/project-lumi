/**
 * sttManager.js
 * 
 * Abstraction layer for Speech-to-Text providers.
 * Routes audio data to the active STT provider (e.g., Gemini, Whisper, Vosk).
 */

import { transcribeAudio as geminiTranscribe } from './geminiSTTProvider.js';

// Currently defaults to gemini since that's what we have configured
let activeProvider = "gemini"; 

export async function transcribeAudio(audioData, mimeType) {
  switch (activeProvider) {
    case "gemini":
      return await geminiTranscribe(audioData, mimeType);
    default:
      throw new Error(`Unknown STT provider: ${activeProvider}`);
  }
}
